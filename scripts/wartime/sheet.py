"""Georeferences one map sheet from its printed graticule and traces its coast from the colour of its sea
(`doc/data/sources.md`, "The wartime coast"):

    python -I scripts/wartime/sheet.py scripts/wartime/sheets/<sheet>.json <the sheet's scan> <directory for results>

Needs numpy, opencv-python-headless, pillow, pyproj, scipy and shapely. The config gives the scan's neat-line
corners in pixels (top left, top right, bottom right, bottom left), the sheet's printed bounds on its own datum
(`lon`, `lat`, `datum`), the printed graticule's step in minutes, and `shift_m`: the correction, metres east and
north, measured on shore that hasn't changed since (the datum shift alone leaves it). Then the trace's own fixes, in
the scan's pixels: `force_land` and `force_water` polygons, `fill_water` and `unknown` boxes.

Writes `<sheet>.geojson` (its land and coverage in WGS 84), `<sheet>_report.json` (the fit's residuals),
`<sheet>_water.png` (the water mask), `<sheet>_overlay.jpg` (the scan with the water tinted) and `<sheet>_grid.json`
(pixels and where they fall, to find a place on the scan).
"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2
from PIL import Image
from pyproj import Transformer
from shapely.geometry import Polygon, MultiPolygon, mapping, box
from shapely.ops import unary_union
from shapely import affinity
from watermask import water_mask
Image.MAX_IMAGE_PIXELS = None
cfg = json.load(open(sys.argv[1])); image, work = sys.argv[2], sys.argv[3]
name = cfg['name']
rgb = np.asarray(Image.open(image).convert('RGB'))
H, Wd = rgb.shape[:2]
C = np.array(cfg['corners'], float)            # TL TR BR BL pixel
lon0, lon1 = cfg['lon']; lat0, lat1 = cfg['lat']  # sheet datum (Tokyo) degrees
datum = cfg.get('datum', 'EPSG:4301')

# ---- GCPs: corners + printed graticule crosses near where the corners predict them
gcps = [(C[0][0], C[0][1], lon0, lat1), (C[1][0], C[1][1], lon1, lat1), (C[2][0], C[2][1], lon1, lat0), (C[3][0], C[3][1], lon0, lat0)]
gray = 255 - cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
arm = cfg.get('arm', 45); step = cfg.get('step', 1) / 60
T = np.zeros((2 * arm + 1, 2 * arm + 1), np.float32); T[arm, :] = 1; T[:, arm] = 1
def bil(u, v):
    top = C[0] + (C[1] - C[0]) * u; bot = C[3] + (C[2] - C[3]) * u
    return top + (bot - top) * v
crosses = []
go = cfg.get('grid_origin_lon', 0.0)
for lo in np.arange(go + math.ceil((lon0 - go) / step - 1e-6) * step, lon1 + 1e-9, step):
    for la in np.arange(math.ceil(lat0 / step - 1e-6) * step, lat1 + 1e-9, step):
        u = (lo - lon0) / (lon1 - lon0); v = (lat1 - la) / (lat1 - lat0)
        if min(u, v) < 0.03 or max(u, v) > 0.97: continue
        px, py = bil(u, v); R = cfg.get('search', 25)
        x0, y0 = int(px) - R - arm, int(py) - R - arm
        if x0 < 0 or y0 < 0: continue
        win = gray[y0:y0 + 2 * (R + arm) + 1, x0:x0 + 2 * (R + arm) + 1]
        win = win - np.median(win)
        m = cv2.matchTemplate(win, T, cv2.TM_CCOEFF_NORMED)
        _, mx, _, loc = cv2.minMaxLoc(m)
        cx, cy = x0 + loc[0] + arm, y0 + loc[1] + arm
        if mx >= cfg.get('min_score', 0.3) and math.hypot(cx - px, cy - py) <= cfg.get('max_shift', 8):
            crosses.append((cx, cy, lo, la))
gcps += crosses
if not cfg.get('corners_gcp', True): gcps = gcps[4:]
G = np.array(gcps, float)
# local metric frame (sheet datum) for fitting/residuals
clat = (lat0 + lat1) / 2; clon = (lon0 + lon1) / 2
mlat = 111132.954 - 559.822 * math.cos(2 * math.radians(clat)); mlon = 111412.84 * math.cos(math.radians(clat))
E = (G[:, 2] - clon) * mlon; N = (G[:, 3] - clat) * mlat
def terms(x, y, order):
    x = (x - Wd / 2) / 1000; y = (y - H / 2) / 1000
    t = [np.ones_like(x), x, y]
    if order == 'bilinear': t += [x * y]
    elif order >= 2: t += [x * x, x * y, y * y]
    return np.stack(t, 1)
order = cfg.get('order', 2) if len(G) >= 10 else ('bilinear' if len(G) >= 4 else 1)
A = terms(G[:, 0], G[:, 1], order)
ce, *_ = np.linalg.lstsq(A, E, rcond=None); cn, *_ = np.linalg.lstsq(A, N, rcond=None)
res = np.hypot(A @ ce - E, A @ cn - N)
# drop outliers one at a time (worst first) until all residuals are under tol
G_ok = np.ones(len(G), bool); tol = cfg.get('gcp_tol_m', 10)
while True:
    ce, *_ = np.linalg.lstsq(A[G_ok], E[G_ok], rcond=None); cn, *_ = np.linalg.lstsq(A[G_ok], N[G_ok], rcond=None)
    res = np.hypot(A @ ce - E, A @ cn - N)
    r2 = np.where(G_ok, res, -1)
    if r2.max() <= tol or G_ok.sum() <= max(A.shape[1] + 3, 6): break
    G_ok[np.argmax(r2)] = False
# leave-one-out check
loo = []
for i in np.where(G_ok)[0]:
    k = G_ok.copy(); k[i] = False
    if k.sum() < A.shape[1] + 1: break
    e2, *_ = np.linalg.lstsq(A[k], E[k], rcond=None); n2, *_ = np.linalg.lstsq(A[k], N[k], rcond=None)
    loo.append(math.hypot(A[i] @ e2 - E[i], A[i] @ n2 - N[i]))
mpp = math.hypot(*(np.array([ce[1], cn[1]]) / 1000))
toW = Transformer.from_crs(datum, 'EPSG:4326', always_xy=True)
def px2wgs(xy):
    xy = np.asarray(xy, float)
    A_ = terms(xy[:, 0], xy[:, 1], order)
    lo = clon + (A_ @ ce) / mlon; la = clat + (A_ @ cn) / mlat
    X, Y = toW.transform(lo, la)
    sE, sN = cfg.get('shift_m', [0, 0])   # empirical correction measured on unmoved features
    X = np.asarray(X) + sE / (111320 * math.cos(math.radians(clat))); Y = np.asarray(Y) + sN / 110950
    return np.stack([X, Y], 1)
report = dict(name=name, shift_m=cfg.get('shift_m', [0, 0]), gcps=int(G_ok.sum()), crosses_found=len(crosses), order=order,
              rms_m=float(np.sqrt(np.mean(res[G_ok] ** 2))), max_m=float(res[G_ok].max()),
              loo_rms_m=float(np.sqrt(np.mean(np.square(loo)))) if loo else None, metres_per_pixel=mpp)
print(json.dumps(report))

# ---- water mask inside the neat line
mask = water_mask(rgb, **cfg.get('mask_kw', {}))
for poly in cfg.get('force_land', []):
    cv2.fillPoly(mask, [np.array(poly, np.int32)], 0)
for poly in cfg.get('force_water', []):
    cv2.fillPoly(mask, [np.array(poly, np.int32)], 1)
for r in cfg.get('fill_water', []):
    x0, y0, x1, y1 = r; mask[y0:y1, x0:x1] = 1
neat = np.zeros((H, Wd), np.uint8); cv2.fillPoly(neat, [C.astype(np.int32)], 1)
inset = cfg.get('inset', 4)
neat = cv2.erode(neat, np.ones((2 * inset + 1, 2 * inset + 1), np.uint8))
for r in cfg.get('unknown', []):
    x0, y0, x1, y1 = r; neat[y0:y1, x0:x1] = 0
for poly in cfg.get('unknown_poly', []):
    cv2.fillPoly(neat, [np.array(poly, np.int32)], 0)
# the neat-line strip itself carries no information: fill it from the nearest traced pixel so adjacent sheets meet
full = np.zeros((H, Wd), np.uint8); cv2.fillPoly(full, [C.astype(np.int32)], 1)
for r in cfg.get('unknown', []):
    x0, y0, x1, y1 = r; full[y0:y1, x0:x1] = 0
for poly in cfg.get('unknown_poly', []):
    cv2.fillPoly(full, [np.array(poly, np.int32)], 0)
from scipy.ndimage import distance_transform_edt
_, (iy, ix) = distance_transform_edt(neat == 0, return_indices=True)
lw = (1 - mask)[iy, ix]
land = (lw & full).astype(np.uint8)
neat = full
Image.fromarray((mask * 255).astype(np.uint8)).save(f'{work}/{name}_water.png')
# overlay preview
o = rgb.copy(); o[(land == 0) & (neat == 1)] = (o[(land == 0) & (neat == 1)] * 0.5 + np.array([0, 60, 255]) * 0.5).astype(np.uint8)
im = Image.fromarray(o); im.thumbnail((2400, 2400)); im.save(f'{work}/{name}_overlay.jpg', quality=85)

# ---- vectorise
cs, hier = cv2.findContours(land, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
polys = []
if hier is not None:
    hier = hier[0]
    for i, c in enumerate(cs):
        if hier[i][3] != -1 or len(c) < 4: continue
        shell = c[:, 0, :].astype(float) + 0.5
        holes = []
        j = hier[i][2]
        while j != -1:
            if len(cs[j]) >= 4 and cv2.contourArea(cs[j]) > cfg.get('min_hole', 300): holes.append(cs[j][:, 0, :].astype(float) + 0.5)
            j = hier[j][0]
        # contours run through the edge pixels' centres: grown half a pixel, the polygon covers the pixels themselves
        p = Polygon(shell, holes).buffer(0).buffer(0.5, join_style='mitre')
        if p.area >= cfg.get('min_area_px', 40): polys.append(p.simplify(cfg.get('simplify_px', 0.8)))
def tx(p):
    def ring(r): return px2wgs(np.array(r.coords))
    return Polygon(ring(p.exterior), [ring(h) for h in p.interiors])
out = []
for p in polys:
    for q in (p.geoms if hasattr(p, 'geoms') else [p]):
        if q.is_empty or q.geom_type != 'Polygon': continue
        out.append(tx(q).buffer(0))
landW = unary_union(out)
# coverage polygon (where this sheet says anything about land/water)
ncs, _ = cv2.findContours(full, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
# densified before the transform, which bends the sheet's straight edges as it does the land's
cov = unary_union([Polygon(px2wgs(np.array(Polygon(c[:, 0, :].astype(float) + 0.5).buffer(0.5, join_style='mitre').segmentize(2).exterior.coords))).buffer(0) for c in ncs if len(c) >= 3])
gj = dict(type='FeatureCollection', features=[
    dict(type='Feature', properties=dict(kind='land', sheet=name, source=cfg.get('source', '')), geometry=mapping(landW)),
    dict(type='Feature', properties=dict(kind='coverage', sheet=name), geometry=mapping(cov))])
json.dump(gj, open(f'{work}/{name}.geojson', 'w'))
json.dump(report, open(f'{work}/{name}_report.json', 'w'), indent=1)
# a grid of pixels and where they fall, for finding a place on the scan
gx, gy = np.meshgrid(np.linspace(0, Wd, 41), np.linspace(0, H, 41))
gp = np.stack([gx.ravel(), gy.ravel()], 1)
json.dump(dict(pixels=gp.tolist(), wgs84=px2wgs(gp).tolist()), open(f'{work}/{name}_grid.json', 'w'))
