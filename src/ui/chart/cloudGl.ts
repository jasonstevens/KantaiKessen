/**
 * The cloud's shader: the weather drawn as cloud seen from orbit, on the globe, through the morph and on the flat
 * chart alike (`globeGl.ts` draws it, after the land and before the night).
 *
 * Where cloud is and how much of the sky it covers come from the weather alone (`cloudMaths.ts`, whose maths the
 * functions here are, line for line, and whose tests hold the picture to the weather). The rest is its look: three
 * textures (smooth lumps, cells and streaks along the wind) mixed by kind, so trade cumulus is a field of puffs at
 * the cells' centres, a deck a sheet cracked along the cells' walls and streaked along the wind, cold air behind a
 * front open cells, convective cloud heaped lumps with bright cores where it rains, cirrus drawn out along the wind,
 * and a tropical storm two spiral arms streaked along the spiral round a solid core and its eye. Each puff is lit on
 * its sunward side and thick cloud shaded by what stands sunward of it; a shadow falls on the sea, warm light at the
 * day's edge, dim cloud under the moon, and fog as a flat grey sheet on the sea. The detail drifts with the wind; the
 * cover stays the weather's.
 */
export const CLOUD_MAIN_GLSL = `
uniform vec2 uChart;
uniform vec2 uLatitudes;
uniform vec3 uGrid;
uniform vec2 uGridSize;
uniform sampler2D uFields0;
uniform sampler2D uFields1;
uniform sampler2D uKinds0;
uniform sampler2D uKinds1;
uniform sampler2D uFlow0;
uniform sampler2D uFlow1;
uniform sampler2D uLand;
uniform bool uHasLand;
uniform vec4 uLandRect;
uniform float uHourMix;
uniform vec2 uOrigin;
uniform vec4 uDrift;
uniform vec4 uOffsets;
uniform vec2 uSun;
uniform vec2 uMoon;
uniform float uMoonLight;
uniform float uThin;
// The storms: their eyes in chart longitude and Mercator ordinate, their latitude and hemisphere; and their eyes',
// strongest winds' and cloud's radii in nautical miles.
uniform vec4 uStorm[STORMS_DRAWN];
uniform vec4 uStormSize[STORMS_DRAWN];
uniform int uStorms;
// The lows with cold fronts: their centres in chart longitude and latitude, their spreads and hemispheres; and how
// grown their fronts are and where their tails break up.
uniform vec4 uFront[FRONTS_DRAWN];
uniform vec2 uFrontGrown[FRONTS_DRAWN];
uniform int uFronts;
out vec4 colour;

// The weather's grid at a place in grid units, on a cubic B-spline through its sixteen nearest points, read as four
// of the GPU's own blends of four: cloudMaths.ts's readGrid.
vec4 readGrid(sampler2D grid, vec2 at) {
  vec2 g = clamp(at, vec2(0.0), uGridSize - 1.0);
  vec2 base = floor(g);
  vec2 t = g - base;
  vec2 t2 = t * t;
  vec2 t3 = t2 * t;
  vec2 w0 = (1.0 - t) * (1.0 - t) * (1.0 - t) / 6.0;
  vec2 w1 = (3.0 * t3 - 6.0 * t2 + 4.0) / 6.0;
  vec2 w2 = (-3.0 * t3 + 3.0 * t2 + 3.0 * t + 1.0) / 6.0;
  vec2 w3 = t3 / 6.0;
  vec2 g0 = w0 + w1;
  vec2 g1 = w2 + w3;
  vec2 low = (base - 1.0 + w1 / g0 + 0.5) / uGridSize;
  vec2 high = (base + 1.0 + w3 / g1 + 0.5) / uGridSize;
  return clamp(g0.y * (g0.x * texture(grid, low) + g1.x * texture(grid, vec2(high.x, low.y))) + g1.y * (g0.x * texture(grid, vec2(low.x, high.y)) + g1.x * texture(grid, high)), 0.0, 1.0);
}

// A body overhead at (degrees east of the frame's centre, latitude), seen from here: its direction east, north and up.
vec3 towards(vec2 body, float dLon, float lat) {
  float d = (body.x - dLon) * RADIANS;
  float phi = lat * RADIANS;
  float delta = body.y * RADIANS;
  return vec3(cos(delta) * sin(d), cos(phi) * sin(delta) - sin(phi) * cos(delta) * cos(d), sin(phi) * sin(delta) + cos(phi) * cos(delta) * cos(d));
}

// A storm's texture: score, in its reach, core, eye's wall, fibres and what its eye leaves: cloudMaths.ts's stormTexture.
struct Storm { float z; float inStorm; float core; float wall; float fibre; float clear; };

Storm stormTexture(vec2 p, float lat, float footprint) {
  Storm s = Storm(0.0, 0.0, 0.0, 0.0, 0.0, 1.0);
  float c = cos(lat * RADIANS);
  for (int index = 0; index < STORMS_DRAWN; index++) {
    if (index >= uStorms) break;
    vec4 storm = uStorm[index];
    vec4 size = uStormSize[index];
    vec2 local = vec2(p.x - storm.x, -(p.y - storm.y)) * c * 60.0;
    float nmi = length(local);
    if (nmi >= size.z) continue;
    if (size.x > 0.0) {
      float outside = smoothstep(0.8 * size.x, 1.1 * size.x, nmi);
      s.clear = min(s.clear, outside);
      s.wall = max(s.wall, outside * (1.0 - smoothstep(1.1 * size.x, 2.4 * size.x, nmi)));
    }
    float inStorm = 1.0 - smoothstep(0.7 * size.z, size.z, nmi);
    if (inStorm <= s.inStorm) continue;
    float turns = log(max(nmi, 0.4 * size.y) / size.y);
    float around = atan(local.y, local.x) * storm.w;
    float spiral = around + SPIRAL_TURN * turns;
    float bendy = fbm((p - storm.xy) * 1.7 + 30.0, footprint, 0.6, 3, 71).x;
    float arm = abs(fract(spiral / 3.14159265 + 0.16 * bendy) * 2.0 - 1.0);
    float other = (around < 0.0 ? around + 6.2831853 : around) + SPIRAL_TURN * turns;
    float blend = abs(around) / 3.14159265;
    float sa = 0.0;
    float sb = 0.0;
    float sw = 1.0;
    float sv = 0.0;
    for (int octave = 0; octave < 3; octave++) {
      float f = exp2(float(octave));
      sa += sw * (valueNoise(vec2(spiral * 6.4, turns * 2.2) * f + 17.0, STORM_SEED + octave) - 0.5);
      sb += sw * (valueNoise(vec2(other * 6.4, turns * 2.2) * f + 17.0, STORM_SEED + octave) - 0.5);
      sv += sw * sw;
      sw *= 0.7;
    }
    float fibre = ((1.0 - blend) * sa + blend * sb) / length(vec2(1.0 - blend, blend)) / sqrt(sv * OCTAVE_VARIANCE);
    float core = 1.0 - smoothstep(2.5 * size.y, 7.0 * size.y, nmi);
    float armShare = 1.0 - 0.9 * core;
    s.z = (0.75 * armShare * score(arm) + 0.7 * fibre) / length(vec2(0.75 * armShare, 0.7));
    s.inStorm = inStorm;
    s.core = core;
    s.fibre = fibre;
  }
  return s;
}

// The cold fronts' bands at a place, as the war lays them, finer than the grid: weather.ts's coldFront, and
// cloudMaths.ts's frontCloud.
float frontCloud(float lon, float lat) {
  float cosLat = cos(lat * RADIANS);
  float clear = 1.0;
  for (int i = 0; i < FRONTS_DRAWN; i++) {
    if (i >= uFronts) break;
    vec4 f = uFront[i];
    float x = (lon - f.x) * cosLat / f.z;
    float y = f.w * (lat - f.y) / f.z;
    if (y >= 0.45 || y <= -3.3 || abs(x) > 4.5) continue;
    float slope = -0.78 - 0.62 * y;
    float off = (x - (0.58 - 0.78 * y - 0.31 * y * y)) * f.z / sqrt(1.0 + slope * slope);
    vec2 grown = uFrontGrown[i];
    float along = clamp(-y / 3.1, 0.0, 1.0);
    float reach = y * f.z;
    float clump = clamp(0.5 + 0.32 * (sin(reach * 1.7 + grown.y) + 0.6 * sin(reach * 3.9 + 2.3 * grown.y)), 0.0, 1.0);
    float strength = (1.0 - 0.75 * pow(along, 1.2) * (1.0 - clump)) * (1.0 - smoothstep(2.2, 3.1, -y)) * (1.0 - smoothstep(-0.15, 0.4, y)) * grown.x;
    float width = FRONT_WIDTH * (1.4 - 0.8 * along) * (off > 0.0 ? 0.8 : 1.3);
    float band = exp(-(off * off) / (2.0 * width * width)) * strength;
    clear *= 1.0 - 0.95 * smoothstep(0.0, 0.8, band);
  }
  return 1.0 - clear;
}

// One drifting layer's textures: lumps and how much of them is shown, puffs, rings, streaks; the lumps a little
// towards the light, for shading; the puffs' way to their centres and distance, for lighting; and the shadow's puffs.
struct Layer { float zf; float seenF; float zp; float zr; float zs; float zfLight; vec2 puffWay; float puffD; float zpShadow; };

Layer layerTextures(vec2 p, float footprint, vec2 wind, float perKnot, float seconds, vec2 offset, vec2 along, bvec3 wanted, vec2 lightFlat, vec2 shadowShift, bool shadow) {
  Layer l = Layer(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, vec2(0.0), 0.5, 0.0);
  vec2 at = p + vec2(-wind.x, wind.y) * perKnot * seconds + offset;
  vec2 pw = at + (vec2(valueNoise(at / WARP_SPAN + vec2(3.1, 7.7), WARP_SEED), valueNoise(at / WARP_SPAN + vec2(11.9, 5.3), WARP_SEED + 1)) - 0.5) * 2.0 * WARP_DEGREES;
  vec2 lumps = fbm(pw, footprint, 0.72, OCTAVES, CLOUD_SEED);
  l.zf = lumps.x;
  l.seenF = lumps.y;
  l.zfLight = fbm(pw + lightFlat * 0.1, max(footprint, 0.03), 0.72, 5, CLOUD_SEED).x;
  vec2 jitter = (vec2(valueNoise(at / 0.7 + 1.7, JITTER_SEED), valueNoise(at / 0.7 + 8.2, JITTER_SEED + 1)) - 0.5) * 0.5;
  if (wanted.x) {
    vec2 q = (pw + jitter) / PUFF;
    vec4 puff = cells(q, false);
    l.zp = puffScore(puff.x, valueNoise(q * 0.5 + 3.3, PUFF_SIZE_SEED));
    l.puffWay = puff.yz;
    l.puffD = puff.x;
    l.zpShadow = l.zp;
    if (shadow) {
      vec2 qs = (pw + shadowShift + jitter) / PUFF;
      l.zpShadow = puffScore(cells(qs, false).x, valueNoise(qs * 0.5 + 3.3, PUFF_SIZE_SEED));
    }
  }
  if (wanted.y) l.zr = -score(evenly(cells((pw + 2.0 * jitter) / RING, true).x));
  if (wanted.z) l.zs = streak(pw, footprint, along);
  return l;
}

void main() {
  float dLon;
  float lat;
  float dMercator;
  bool on = placeOf(dLon, lat, dMercator);
  float offset = dLon < uChart.x ? dLon + 360.0 : dLon;
  // The place in chart longitude and Mercator degrees, and how many of them a pixel covers.
  vec2 p = vec2(offset + uOrigin.x, dMercator + uOrigin.y);
  float footprint = max(max(length(dFdx(p)), length(dFdy(p))), 1e-7);
  if (!on || offset > uChart.y || lat < uLatitudes.x || lat > uLatitudes.y) {
    colour = vec4(0.0);
    return;
  }
  float cosLat = cos(lat * RADIANS);
  // Every field read once an hour, at the place, and the two hours mixed.
  vec2 g = vec2((offset - uGrid.x) / uGrid.z, (uGrid.y - lat) / uGrid.z);
  vec4 fields = mix(readGrid(uFields0, g), readGrid(uFields1, g), uHourMix);
  vec4 kinds = mix(readGrid(uKinds0, g), readGrid(uKinds1, g), uHourMix);
  // The cold fronts' bands over the rest, as the war adds them: a front's cloud, a deck with towers in it.
  float front = uFronts > 0 ? frontCloud(p.x, lat) : 0.0;
  float gridCloud = fields.r;
  fields.r = 1.0 - (1.0 - gridCloud) * (1.0 - front);
  if (front > 0.0) kinds = mix(kinds, FRONTAL_SHARES, (fields.r - gridCloud) / max(fields.r, 1e-3));
  vec4 flow = mix(readGrid(uFlow0, g), readGrid(uFlow1, g), uHourMix);
  vec2 wind = flow.xy * 255.0 - 128.0;
  float open = flow.z;
  float rain = fields.g;
  float fogShare = fields.b;

  // The sun and the moon from here; the puffs are lit from whichever lights them.
  vec3 sun = towards(uSun, dLon, lat);
  vec3 moon = towards(uMoon, dLon, lat);
  float sunHeight = asin(clamp(sun.z, -1.0, 1.0)) / RADIANS;
  float day = smoothstep(-4.0, 3.0, sunHeight);
  float moonLit = uMoonLight * smoothstep(-1.0, 6.0, asin(clamp(moon.z, -1.0, 1.0)) / RADIANS);
  vec2 sunFlat = length(sun.xy) > 1e-4 ? normalize(vec2(sun.x, -sun.y)) : vec2(1.0, 0.0);
  vec2 moonFlat = length(moon.xy) > 1e-4 ? normalize(vec2(moon.x, -moon.y)) : vec2(1.0, 0.0);
  vec2 lightFlat = day > 0.05 ? sunFlat : moonFlat;

  // Where the cloud that shades this place is: towards the sun, further the lower it is.
  float low = sqrt(max(1.0 - sun.z * sun.z, 0.0)) / max(sun.z, 0.2);
  vec2 shadowShift = sunFlat * min(0.5, 0.06 * low) / cosLat;
  float shadowC = 0.0;
  if (day > 0.0) {
    vec2 sg = g + vec2(shadowShift.x, shadowShift.y * cosLat) / uGrid.z;
    shadowC = mix(readGrid(uFields0, sg).r, readGrid(uFields1, sg).r, uHourMix);
  }

  Storm storm = stormTexture(p, lat, footprint);
  float c = fields.r * storm.clear;
  if (c < 0.002 && fogShare < 0.002 && shadowC < 0.002) {
    colour = vec4(0.0);
    return;
  }

  float speed = length(wind);
  vec2 along = speed > 0.5 ? vec2(wind.x, -wind.y) / speed : vec2(1.0, 0.0);
  float edge = edgeWidth(footprint);
  float perKnot = 1.0 / 3600.0 / 60.0 / cosLat;
  float cumulus = kinds.r * (1.0 - open);
  float rings = kinds.r * open;
  float deck = kinds.g;
  float towers = kinds.b;
  float cirrus = kinds.a;
  float seenP = shownAt(PUFF, footprint, PUFF_PIXELS);
  float seenR = shownAt(RING, footprint, RING_PIXELS);
  bvec3 wanted = bvec3(seenP > 0.0 && cumulus + deck + towers > 0.004, seenR > 0.0 && rings > 0.004, deck + cirrus > 0.004);
  bool shadow = shadowC > 0.002;

  // The layer shown, and the next only while it fades in.
  vec2 weights = uDrift.zw;
  Layer a = layerTextures(p, footprint, wind, perKnot, uDrift.x, uOffsets.xy, along, wanted, lightFlat, shadowShift, shadow);
  Layer b = a;
  if (weights.y > 0.0) b = layerTextures(p, footprint, wind, perKnot, uDrift.y, uOffsets.zw, along, wanted, lightFlat, shadowShift, shadow);
  float zf = blendLayers(a.zf, b.zf, weights);
  float zp = blendLayers(a.zp, b.zp, weights);
  float zr = blendLayers(a.zr, b.zr, weights);
  float zs = blendLayers(a.zs, b.zs, weights);
  float zfLight = blendLayers(a.zfLight, b.zfLight, weights);
  float zpShadow = blendLayers(a.zpShadow, b.zpShadow, weights);
  vec2 puffWay = (weights.x * a.puffWay + weights.y * b.puffWay) / (weights.x + weights.y);
  float puffD = (weights.x * a.puffD + weights.y * b.puffD) / (weights.x + weights.y);
  float seenF = a.seenF;

  // Each kind's score: cloudMaths.ts's kindScores and kindCover.
  float zCumulus = (0.75 * seenP * zp + 0.8 * zf) / length(vec2(0.75 * seenP, 0.8));
  float zRings = (0.95 * seenR * zr + 0.4 * zf) / length(vec2(0.95 * seenR, 0.4));
  float zDeck = (0.6 * seenP * zp + 0.6 * zf + 0.45 * zs) / length(vec3(0.6 * seenP, 0.6, 0.45));
  float zTowers = (zf + 0.3 * seenP * zp) / length(vec2(1.0, 0.3 * seenP));
  float zCirrus = (zs + 0.6 * zf) / length(vec2(1.0, 0.6));
  float stormNorm = length(vec2(1.0 - storm.inStorm, storm.inStorm));
  float stormEdge = edge + (max(edge, 0.16) - edge) * storm.inStorm;
  float cloud = 0.0;
  float depth = 0.0;
  float n;
  float shown;
  #define KIND(share, zKind, seenKind) if (share > 0.004) { n = normalCdf((zKind * (1.0 - storm.inStorm) + storm.z * storm.inStorm) / stormNorm * NORMAL_SCALE); shown = max(seenKind, storm.inStorm); cloud += share * (c + (cover(c, n, stormEdge) - c) * shown); depth += share * (c + (deep(c, n, edge) - c) * shown); }
  KIND(cumulus, zCumulus, max(seenP, seenF))
  KIND(rings, zRings, max(seenR, seenF))
  KIND(deck, zDeck, seenF)
  KIND(towers, zTowers, seenF)
  float cirrusCover = 0.0;
  if (cirrus > 0.004) {
    n = normalCdf((zCirrus * (1.0 - storm.inStorm) + storm.z * storm.inStorm) / stormNorm * NORMAL_SCALE);
    cirrusCover = cirrus * (c + (cover(c, n, min(0.9, edge * 2.5)) - c) * max(seenF, storm.inStorm));
    cloud += cirrusCover;
    depth += cirrus * 0.35 * c;
  }
  float thin = cirrusCover / max(cloud, 1e-4);

  // Light: a puff lit on its side towards the light, thick cloud shaded by what stands that way of it, rain's towers
  // brightest, a storm's fibres and core.
  float lumps = clamp((zfLight - zf) * 0.3, -0.3, 0.14) * shownAt(OCTAVE_BASE / 16.0, max(footprint, 0.03), FINE_PIXELS);
  float puffLight = -dot(puffWay, lightFlat) * seenP * clamp(1.0 - puffD / 0.6, 0.0, 1.0);
  float shade = cumulus * (0.3 * puffLight + 0.9 * lumps) + rings * 0.4 * lumps + deck * (0.8 * lumps + 0.03 * zs + 0.1 * puffLight) + towers * 1.3 * lumps;
  float rainCore = rain * smoothstep(0.4, 0.9, depth);
  float lit = clamp(1.0 + shade * (1.0 - 0.8 * storm.inStorm) + 0.05 * rainCore * (1.0 - storm.inStorm) + storm.inStorm * (0.045 * storm.fibre + 0.05 * storm.core - 0.03), 0.62, 1.12);
  vec3 body = mix(vec3(0.60, 0.67, 0.78), vec3(1.0), smoothstep(0.62, 1.0, lit)) * min(lit, 1.06);
  float warm = (1.0 - smoothstep(1.0, 14.0, sunHeight)) * day;
  vec3 sunColour = mix(vec3(1.0), vec3(1.0, 0.74, 0.52), warm * 0.85) * day;
  vec3 moonColour = vec3(0.55, 0.62, 0.78) * 0.62 * moonLit;
  vec3 light = (sunColour + moonColour) * body + vec3(0.04, 0.05, 0.08);
  // By night without much moon the cloud is hardly to be seen.
  float seen = mix(0.3, 1.0, clamp(max(day, moonLit * 1.6), 0.0, 1.0));
  float albedo = mix(0.86, 1.0, depth);
  vec3 cloudColour = max(light * albedo * mix(vec3(1.0), vec3(0.94, 0.97, 1.0), thin) - vec3(0.10, 0.09, 0.07) * storm.wall * (day + moonLit), 0.0);
  float opacity = mix(mix(0.6, 1.0, depth), 0.5, thin);
  // Where the sky is mostly clear, its few puffs are fainter, so the chart reads through the scatter.
  float sparse = mix(0.35, 1.0, smoothstep(0.1, 0.55, c));
  float cloudAlpha = clamp(cloud * opacity, 0.0, 1.0) * CLOUD_OPACITY * sparse * uThin * seen;

  // Fog on the sea alone, a flat grey sheet.
  float fogCover = 0.0;
  if (fogShare > 0.0) {
    vec2 fa = fbm(p + vec2(-wind.x, wind.y) * perKnot * uDrift.x + uOffsets.xy + 50.0, footprint, 0.5, 5, FOG_SEED);
    vec2 fb = fa;
    if (weights.y > 0.0) fb = fbm(p + vec2(-wind.x, wind.y) * perKnot * uDrift.y + uOffsets.zw + 50.0, footprint, 0.5, 5, FOG_SEED);
    fogCover = fogShare + (cover(fogShare, normalCdf(blendLayers(fa.x, fb.x, weights) * NORMAL_SCALE), min(0.9, edge * 3.0 + 0.2)) - fogShare) * fa.y;
  }
  float sea = 1.0;
  if (uHasLand && fogShare > 0.0) {
    vec2 landAt = vec2((offset - uLandRect.x) / uLandRect.z, (uLandRect.y - lat) / uLandRect.w);
    sea = 1.0 - texture(uLand, landAt).a;
  }
  float fogAlpha = fogCover * sea * 0.62 * mix(0.45, 1.0, uThin) * seen;
  vec3 fogColour = (sunColour + moonColour) * 0.8 + vec3(0.04, 0.05, 0.08);

  // The cloud's shadow on the sea and land by day: the puffs' own, a little off from them, and the mass's.
  float shadowAlpha = 0.0;
  if (shadow) {
    float ns = normalCdf((0.6 * seenP * zpShadow + 0.95 * zfLight) / length(vec2(0.6 * seenP, 0.95)) * NORMAL_SCALE);
    shadowAlpha = (shadowC + (cover(shadowC, ns, 0.2) - shadowC) * max(seenP, seenF)) * (1.0 - 0.6 * cirrus) * 0.3 * day * uThin;
  }

  // The shadow under the fog under the cloud, premultiplied.
  vec4 result = vec4(vec3(0.0, 0.01, 0.03) * shadowAlpha, shadowAlpha);
  result = vec4(fogColour * fogAlpha, fogAlpha) + result * (1.0 - fogAlpha);
  result = vec4(cloudColour * cloudAlpha, cloudAlpha) + result * (1.0 - cloudAlpha);
  colour = result;
}
`
