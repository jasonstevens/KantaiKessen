"""Puts a place's traced sheets together into the wartime coast the game draws there (`doc/data/sources.md`, "The
wartime coast"):

    python -I scripts/wartime/assemble.py scripts/wartime/<place>.json <directory of the traced sheets>

The directory holds each sheet's trace as `sheet.py` wrote it (`<sheet>.geojson`). Writes the place's `output`
(a GeoJSON file beside the config): its land, its coast, its coverage (the area inside which this coast replaces
OpenStreetMap's, `scripts/buildOsmCoast.ts`) and its cut (the coverage less a band 3 m inside its edge where this
coast has land: OpenStreetMap's land is cut away there, so the two overlap that much where both are land). The config says, all in WGS 84:

- `sheets`: the traces, the first taking precedence where they overlap, each with `keep`, the box of it used (so
  where two sheets overlap each can keep its half, away from its own edge).
- `drop`: points on islets to leave out (soundings, rock symbols and the like the trace took for land), each with why.
- `move`: islands the sheet has out of place, each a point on it and the shift (metres east, north) that puts its
  outline where the island is.
- `land` and `water`: polygons written in as land or water (a dock a label hid, a channel), each with why.
- `include`: polygons the coverage is kept to, where the sheets beat today's coast (shores changed since), each with
  why; without it the coverage is the whole of the sheets.
- `exclude`: polygons left out of the coverage, so the coverage's edge crosses the shore only where the wartime coast
  and today's agree (the join), each with why.
"""
import json
import math
import os
import sys

from shapely import affinity
from shapely.geometry import MultiPolygon, Point, Polygon, box, mapping, shape
from shapely.ops import unary_union

config_path, traces = sys.argv[1], sys.argv[2]
config = json.load(open(config_path))
here = os.path.dirname(os.path.abspath(config_path))


def metres(lat: float) -> tuple[float, float]:
    """Metres in a degree of longitude and of latitude at a latitude."""
    return 111320 * math.cos(math.radians(lat)), 110950


def polygons(geometry) -> list[Polygon]:
    if geometry.is_empty:
        return []
    return [part for part in getattr(geometry, 'geoms', [geometry]) if part.geom_type == 'Polygon' and not part.is_empty]


land_parts, coverage_parts, sources = [], [], []
for sheet in config['sheets']:
    features = json.load(open(os.path.join(traces, f"{sheet['trace']}.geojson")))['features']
    land = unary_union([shape(f['geometry']) for f in features if f['properties']['kind'] == 'land'])
    coverage = unary_union([shape(f['geometry']) for f in features if f['properties']['kind'] == 'coverage'])
    kept = coverage.intersection(box(*sheet['keep'])) if 'keep' in sheet else coverage
    if coverage_parts:
        kept = kept.difference(unary_union(coverage_parts))
    land_parts.append(land.intersection(kept))
    coverage_parts.append(kept)
    sources.append(sheet['source'])
land = unary_union(land_parts)
coverage = unary_union(coverage_parts)

# Islets that are print, not land.
dropped = 0
for entry in config.get('drop', []):
    point = Point(entry['at'])
    hit = [part for part in polygons(land) if part.distance(point) < 2e-5]
    if not hit:
        raise SystemExit(f"Nothing to drop at {entry['at']} ({entry['why']})")
    land = unary_union([part for part in polygons(land) if part not in hit])
    dropped += len(hit)

# Islands out of place on the sheet, moved where they are.
for entry in config.get('move', []):
    point = Point(entry['at'])
    hit = [part for part in polygons(land) if part.contains(point)]
    if len(hit) != 1:
        raise SystemExit(f"No one island at {entry['at']} ({entry['name']})")
    east, north = metres(point.y)
    moved = affinity.translate(hit[0], entry['shift_m'][0] / east, entry['shift_m'][1] / north)
    land = unary_union([part for part in polygons(land) if part is not hit[0]] + [moved])

for entry in config.get('land', []):
    land = unary_union([land, Polygon(entry['polygon'])])
for entry in config.get('water', []):
    land = land.difference(Polygon(entry['polygon']))

if 'include' in config:
    coverage = coverage.intersection(unary_union([Polygon(entry['polygon']) for entry in config['include']]))
for entry in config.get('exclude', []):
    coverage = coverage.difference(Polygon(entry['polygon']))
coverage = max(polygons(coverage), key=lambda part: part.area) if len(polygons(coverage)) > 1 else coverage
# Simplifying the trace leaves slivers under a pixel between its land and the sheet's edge: within 3 m of the
# coverage's edge, land 3 m from land is land.
east, north = metres(coverage.centroid.y)
edge_band = coverage.difference(coverage.buffer(-3 / north, join_style='mitre'))
land = unary_union([land, edge_band.intersection(land.buffer(3 / north, join_style='mitre'))])
land = MultiPolygon(polygons(land.intersection(coverage).buffer(0)))

# The coast: the land's edges, less those along the coverage's edge (land both sides there).
edge = coverage.boundary.buffer(1e-7)
coast = land.boundary.difference(edge)
lines = [list(line.coords) for line in getattr(coast, 'geoms', [coast]) if line.length > 0]

# Where OpenStreetMap's land is cut away: the coverage, less a band 3 m inside its edge where this coast has land, so
# the two lands overlap there and no hairline of sea shows between them.
band = coverage.difference(coverage.buffer(-3 / north, join_style='mitre'))
cut = coverage.difference(band.intersection(land.buffer(1e-7)))
cut = max(polygons(cut), key=lambda part: part.area)

rounded = lambda value: round(value, 6)
out = {
    'type': 'FeatureCollection',
    'name': config['name'],
    'sources': sources,
    'features': [
        {'type': 'Feature', 'properties': {'kind': 'land'}, 'geometry': json.loads(json.dumps(mapping(land)), parse_float=lambda text: rounded(float(text)))},
        {'type': 'Feature', 'properties': {'kind': 'coast'}, 'geometry': {'type': 'MultiLineString', 'coordinates': [[[rounded(x), rounded(y)] for x, y in line] for line in lines]}},
        {'type': 'Feature', 'properties': {'kind': 'coverage'}, 'geometry': json.loads(json.dumps(mapping(coverage)), parse_float=lambda text: rounded(float(text)))},
        {'type': 'Feature', 'properties': {'kind': 'cut'}, 'geometry': json.loads(json.dumps(mapping(cut)), parse_float=lambda text: rounded(float(text)))},
    ],
}
json.dump(out, open(os.path.join(here, config['output']), 'w'), separators=(',', ':'))
print(f"{config['name']}: {len(polygons(land))} polygons, {len(lines)} coast lines, {dropped} islets dropped; "
      f"coverage {coverage.area * east * north / 1e6:.1f} km2, land {land.area * east * north / 1e6:.1f} km2")
