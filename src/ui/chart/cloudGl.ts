/**
 * The cloud's shader: the weather drawn as cloud seen from orbit, on the globe, through the morph and on the flat
 * chart alike (`globeGl.ts` draws it, after the land and before the night).
 *
 * Where cloud is and how much of the sky it covers come from the weather alone (`cloudMaths.ts`, whose maths the
 * functions here are, line for line, and whose tests hold the picture to the weather). The rest is its look: the
 * kinds of cloud told apart by their noise (small cumulus, a smooth deck, lumpy convective cloud with bright cores
 * where it rains, cirrus drawn out along the wind), shading from the sun's side, a soft shadow on the sea, warm light
 * at the day's edge, dim cloud under the moon, and fog as a flat grey sheet on the sea. The detail drifts with the
 * wind; the cover stays the weather's.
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
out vec4 colour;

const float CLOUD_OPACITY = 0.7;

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

// Billows: the octaves folded, so the cloud's top is heaped in rounded lumps, 0 to 1, from the octaves shown.
float billow(float values[OCTAVES], float shown[OCTAVES]) {
  float sum = 0.0;
  float weight = 0.0;
  for (int octave = 1; octave < 6; octave++) {
    float w = shown[octave] / float(octave);
    sum += w * (1.0 - 2.0 * abs(values[octave]));
    weight += w;
  }
  return weight > 0.0 ? sum / weight : 0.5;
}

// Where a place's detail is read about the storms, wound into spiral bands, and how much cloud their eyes leave:
// cloudMaths.ts's stormBend.
vec3 stormBend(vec2 p, float lat) {
  vec2 bent = p;
  float clear = 1.0;
  float c = cos(lat * RADIANS);
  for (int index = 0; index < STORMS_DRAWN; index++) {
    if (index >= uStorms) break;
    vec4 storm = uStorm[index];
    vec4 size = uStormSize[index];
    vec2 local = vec2(p.x - storm.x, -(p.y - storm.y)) * c * 60.0;
    float nmi = length(local);
    if (nmi >= size.z) continue;
    float bands = BANDS_OUT * size.y;
    float angle = storm.w * SPIRAL_TURN * log(min(max(nmi, size.y), bands) / size.y) * (1.0 - smoothstep(bands, UNWIND * bands, nmi));
    vec2 turned = vec2(local.x * cos(angle) - local.y * sin(angle), local.x * sin(angle) + local.y * cos(angle));
    bent = vec2(storm.x + turned.x / (c * 60.0), storm.y - turned.y / (c * 60.0));
    if (size.x > 0.0) clear = min(clear, smoothstep(0.85 * size.x, 1.25 * size.x, nmi));
  }
  return vec3(bent, clear);
}

struct Layer {
  float main[OCTAVES];
  float mainShown[OCTAVES];
  float cirrus[OCTAVES];
  float cirrusShown[OCTAVES];
  float fog[OCTAVES];
  float fogShown[OCTAVES];
  vec2 at;
};

Layer layerAt(vec2 p, vec2 wind, float perKnot, float seconds, vec2 offset, float footprint, bool cirrus, bool fog, vec2 along) {
  Layer layer;
  vec2 at = p + vec2(-wind.x, wind.y) * perKnot * seconds + offset;
  layer.at = at;
  vec2 warped = at + warpAt(at, CLOUD_SEED);
  octaves(warped, footprint, CLOUD_SEED, 1.0, vec2(1.0, 0.0), layer.main, layer.mainShown);
  for (int octave = 0; octave < OCTAVES; octave++) {
    layer.cirrus[octave] = 0.0;
    layer.cirrusShown[octave] = 0.0;
    layer.fog[octave] = 0.0;
    layer.fogShown[octave] = 0.0;
  }
  if (cirrus) streaks(warped, footprint, CLOUD_SEED + 20, along, layer.cirrus, layer.cirrusShown);
  if (fog) octaves(at, footprint, FOG_SEED, 1.0, vec2(1.0, 0.0), layer.fog, layer.fogShown);
  return layer;
}

// A kind's cover and depth inside, from both layers: cloudMaths.ts's coverAt, a kind at a time.
vec2 kindCover(float c, vec2 a, vec2 b, vec2 weights, float edge) {
  float n = normalCdf(blendLayers(a.x, b.x, weights) * NORMAL_SCALE);
  return vec2(c + (cover(c, n, edge) - c) * a.y, c + (depthInside(c, n, edge) - c) * a.y);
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
  vec2 g = vec2((offset - uGrid.x) / uGrid.z, (uGrid.y - lat) / uGrid.z);
  // The cloud's figure is read where the place is; its kind, rain and fog a little to one side, along a smooth
  // bend, so their edges between the grid's points are never its squares.
  vec2 bend = warpAt(p, READ_SEED) * READ_WARP;
  vec2 gb = g + vec2(bend.x, bend.y * cos(lat * RADIANS)) / uGrid.z;
  vec4 fields = mix(readGrid(uFields0, gb), readGrid(uFields1, gb), uHourMix);
  vec4 kinds = mix(readGrid(uKinds0, gb), readGrid(uKinds1, gb), uHourMix);
  vec2 wind = mix(readGrid(uFlow0, g), readGrid(uFlow1, g), uHourMix).xy * 255.0 - 128.0;
  vec3 storm = stormBend(p, lat);
  float c = mix(readGrid(uFields0, g).r, readGrid(uFields1, g).r, uHourMix) * storm.z;
  float rain = fields.g;
  float fogShare = fields.b;
  float perKnot = 1.0 / 3600.0 / 60.0 / cos(lat * RADIANS);

  // The sun and the moon from here.
  vec3 sun = towards(uSun, dLon, lat);
  vec3 moon = towards(uMoon, dLon, lat);
  float sunHeight = asin(clamp(sun.z, -1.0, 1.0)) / RADIANS;
  float day = smoothstep(-4.0, 3.0, sunHeight);
  float moonLit = uMoonLight * smoothstep(-1.0, 6.0, asin(clamp(moon.z, -1.0, 1.0)) / RADIANS);

  // Where the cloud that shades this place is: towards the sun, further the lower it is.
  vec2 sunFlat = vec2(sun.x, -sun.y);
  float sunAcross = length(sunFlat);
  vec2 shadowShift = sunAcross > 1e-4 ? sunFlat / sunAcross * min(0.6, 0.05 / max(0.08, tan(max(sunHeight, 0.0) * RADIANS))) / cos(lat * RADIANS) : vec2(0.0);
  vec2 shadowGrid = g + vec2(shadowShift.x, shadowShift.y * cos(lat * RADIANS)) / uGrid.z;
  float shadowCloud = day > 0.0 ? mix(readGrid(uFields0, shadowGrid), readGrid(uFields1, shadowGrid), uHourMix).r : 0.0;

  if (c < 0.002 && fogShare < 0.002 && shadowCloud < 0.002) {
    colour = vec4(0.0);
    return;
  }

  float windSpeed = length(wind);
  vec2 along = windSpeed > 0.5 ? vec2(wind.x, -wind.y) / windSpeed : vec2(1.0, 0.0);
  float edge = edgeWidth(footprint);
  vec2 weights = uDrift.zw;
  bool cirrus = kinds.a > 0.0;
  bool fog = fogShare > 0.0;
  Layer a = layerAt(storm.xy, wind, perKnot, uDrift.x, uOffsets.xy, footprint, cirrus, fog, along);
  Layer b = layerAt(storm.xy, wind, perKnot, uDrift.y, uOffsets.zw, footprint, cirrus, fog, along);

  // Each kind's cover and depth, by its share.
  float cloud = 0.0;
  float depth = 0.0;
  vec2 each;
  if (kinds.r > 0.0) {
    each = kindCover(c, kindNoise(a.main, a.mainShown, W_CUMULUS), kindNoise(b.main, b.mainShown, W_CUMULUS), weights, edge);
    cloud += kinds.r * each.x;
    depth += kinds.r * each.y;
  }
  if (kinds.g > 0.0) {
    each = kindCover(c, kindNoise(a.main, a.mainShown, W_DECK), kindNoise(b.main, b.mainShown, W_DECK), weights, edge);
    cloud += kinds.g * each.x;
    depth += kinds.g * each.y;
  }
  if (kinds.b > 0.0) {
    each = kindCover(c, kindNoise(a.main, a.mainShown, W_CONVECTIVE), kindNoise(b.main, b.mainShown, W_CONVECTIVE), weights, edge);
    cloud += kinds.b * each.x;
    depth += kinds.b * each.y;
  }
  float cirrusCover = 0.0;
  if (cirrus) {
    each = kindCover(c, kindNoise(a.cirrus, a.cirrusShown, W_CIRRUS), kindNoise(b.cirrus, b.cirrusShown, W_CIRRUS), weights, edge);
    cirrusCover = kinds.a * each.x;
    cloud += cirrusCover;
    depth += kinds.a * each.y;
  }
  float fogCover = 0.0;
  if (fog) {
    vec2 fa = kindNoise(a.fog, a.fogShown, W_FOG);
    vec2 fb = kindNoise(b.fog, b.fogShown, W_FOG);
    float n = normalCdf(blendLayers(fa.x, fb.x, weights) * NORMAL_SCALE);
    fogCover = fogShare + (cover(fogShare, n, edge * 3.0) - fogShare) * fa.y;
  }

  // The cloud's top heaped in lumps, faded from one layer to the other as it drifts; where it rains, the deepest
  // of the cloud is the bright tops of the towers.
  float heap = (weights.x * billow(a.main, a.mainShown) + weights.y * billow(b.main, b.mainShown)) / max(1e-6, weights.x + weights.y);
  float rainCore = rain * smoothstep(0.45, 0.95, depth) * (0.6 + 0.4 * heap);

  // Its shading, never from the screen's own derivatives, which the GPU takes over blocks of two pixels by two and
  // so drew the light in squares. The systems are lit on the side towards the sun and shaded on the far side, from
  // how the weather's cloud rises that way, a smooth read of the grid; the lumps are bright on their tops, deeper
  // inside brighter still.
  vec2 sunWay = length(sun.xy) > 1e-4 ? normalize(sun.xy) : vec2(0.0);
  vec2 moonWay = length(moon.xy) > 1e-4 ? normalize(moon.xy) : vec2(0.0);
  float towardsSun = day <= 0.0 ? c : mix(readGrid(uFields0, g + vec2(sunWay.x, -sunWay.y) * 0.6).r, readGrid(uFields1, g + vec2(sunWay.x, -sunWay.y) * 0.6).r, uHourMix);
  float towardsMoon = moonLit <= 0.0 ? c : mix(readGrid(uFields0, g + vec2(moonWay.x, -moonWay.y) * 0.6).r, readGrid(uFields1, g + vec2(moonWay.x, -moonWay.y) * 0.6).r, uHourMix);
  float lumps = (heap - 0.5) * 0.22 * (kinds.r + kinds.b + 0.4 * kinds.g) + (depth - 0.5) * 0.1;
  float lit = clamp(0.97 + 0.9 * (c - towardsSun) * length(sun.xy) + lumps, 0.6, 1.12);
  float moonShade = clamp(0.95 + 0.9 * (c - towardsMoon) * length(moon.xy) + lumps, 0.6, 1.1);

  // Its light: the sun's, warm near the day's edge; the moon's, cold and dim; and a little from the sky.
  float warm = (1.0 - smoothstep(1.0, 14.0, sunHeight)) * day;
  vec3 sunColour = mix(vec3(1.0), vec3(1.0, 0.74, 0.52), warm * 0.85) * day;
  vec3 moonColour = vec3(0.55, 0.62, 0.78) * 0.62 * moonLit;
  vec3 light = sunColour * lit + moonColour * moonShade + vec3(0.04, 0.05, 0.08);
  // By night without much moon the cloud is hardly to be seen.
  float seen = mix(0.3, 1.0, clamp(max(day, moonLit * 1.6), 0.0, 1.0));

  float albedo = (kinds.r * 0.97 + kinds.g * 0.92 + kinds.b + kinds.a) * (0.92 + 0.08 * depth) + rainCore * 0.06;
  vec3 tint = mix(vec3(1.0), vec3(0.93, 0.96, 1.0), cirrusCover / max(cloud, 1e-4));
  vec3 cloudColour = light * albedo * tint;
  float opacity = (kinds.r * 0.92 + kinds.g * 0.95 + kinds.b + kinds.a * 0.55) * (0.72 + 0.28 * depth) + rainCore * 0.2;
  float cloudAlpha = clamp(cloud * opacity, 0.0, 1.0) * CLOUD_OPACITY * uThin * seen;

  // Fog on the sea alone, a flat grey sheet.
  float sea = 1.0;
  if (uHasLand && fog) {
    vec2 landAt = vec2((offset - uLandRect.x) / uLandRect.z, (uLandRect.y - lat) / uLandRect.w);
    sea = 1.0 - texture(uLand, landAt).a;
  }
  float fogAlpha = fogCover * sea * 0.62 * mix(0.45, 1.0, uThin) * seen;
  vec3 fogColour = light * 0.8;

  // The cloud's shadow on the sea and land by day, soft and a little off towards the night side.
  float shadowAlpha = 0.0;
  if (day > 0.0 && shadowCloud > 0.002) {
    vec2 sp = p + shadowShift;
    float shadowFootprint = max(footprint, 0.2);
    float sa[OCTAVES];
    float sas[OCTAVES];
    float sb[OCTAVES];
    float sbs[OCTAVES];
    vec2 atA = sp + vec2(-wind.x, wind.y) * perKnot * uDrift.x + uOffsets.xy;
    vec2 atB = sp + vec2(-wind.x, wind.y) * perKnot * uDrift.y + uOffsets.zw;
    octaves(atA + warpAt(atA, CLOUD_SEED), shadowFootprint, CLOUD_SEED, 1.0, vec2(1.0, 0.0), sa, sas);
    octaves(atB + warpAt(atB, CLOUD_SEED), shadowFootprint, CLOUD_SEED, 1.0, vec2(1.0, 0.0), sb, sbs);
    float shade = 0.0;
    if (kinds.r > 0.0) shade += kinds.r * kindCover(shadowCloud, kindNoise(sa, sas, W_CUMULUS), kindNoise(sb, sbs, W_CUMULUS), weights, 0.3).x;
    if (kinds.g > 0.0) shade += kinds.g * kindCover(shadowCloud, kindNoise(sa, sas, W_DECK), kindNoise(sb, sbs, W_DECK), weights, 0.3).x;
    if (kinds.b > 0.0) shade += kinds.b * kindCover(shadowCloud, kindNoise(sa, sas, W_CONVECTIVE), kindNoise(sb, sbs, W_CONVECTIVE), weights, 0.3).x;
    shade += kinds.a * 0.3 * shadowCloud;
    shadowAlpha = shade * 0.2 * day * uThin;
  }

  // The shadow under the fog under the cloud, premultiplied.
  vec4 result = vec4(vec3(0.0, 0.01, 0.03) * shadowAlpha, shadowAlpha);
  result = vec4(fogColour * fogAlpha, fogAlpha) + result * (1.0 - fogAlpha);
  result = vec4(cloudColour * cloudAlpha, cloudAlpha) + result * (1.0 - cloudAlpha);
  colour = result;
}
`
