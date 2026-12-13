import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from '../../sim/world/extent.ts'
import type { Position } from '../../sim/world/geometry.ts'
import { CLOUD_MAIN_GLSL } from './cloudGl.ts'
import { CLOUD_MATHS_GLSL, type CloudDrift, type CloudFields, type FrontPlace, NOISE_SIZE, STORMS_DRAWN, type StormPlace, cloudThinning, frontsInView, noiseLattice } from './cloudMaths.ts'
import { DUSK_FROM, DUSK_TO, MASK_GUTTER, MASK_TILE, MORPH_STEPS, NIGHT_COLOUR, NIGHT_DARKNESS, maskGrid, maskLevel, maskRect } from './globeMaths.ts'
import type { LandPiece } from './land.ts'
import { type LandMesh, landMesh } from './landMesh.ts'
import { type ChartView, chartY, placement, projector, viewFrame } from './projection.ts'
import { POLE_CAPS } from './poles.ts'
import { type CanvasBox, boxOnCanvas, globeBox, sphereBounds } from './sphereBoxes.ts'

/**
 * The chart's terrain on the graphics card, at the canvas's full resolution on every frame. WebGL is a requirement of
 * the game: there is no other way to draw what is drawn here.
 *
 * On the globe and through the morph it is the whole of the terrain: the relief of the sea, the land (its relief laid
 * through the land's shape) and its coast, the weather's cloud and the night over them, in that order. On the flat
 * chart, whose sea and land the 2D canvas draws, it is the cloud and the night. The result is laid on the chart's 2D canvas in one
 * piece, where the terrain belongs in its order.
 *
 * Each picture is in the chart's own Mercator. A fragment shader works out, for every pixel, the place under it
 * (`globeMaths.ts`, which it follows line for line) and reads the picture there. The land's shape is pictures too,
 * drawn on the card from the coast's polygons (GSHHG's) in tiles as fine as the zoom needs; the coast is drawn over it as
 * lines, projected point by point as the 2D canvas would.
 */
export interface SpherePicture {
  source: HTMLImageElement | HTMLCanvasElement
  /** Changes when the source's pixels do, for it to be sent to the GPU again; a picture that never changes has one. */
  version: string
  /** Where the picture lies: chart longitude and Mercator degrees (`chartY`) of its north-west corner, and its size in them. */
  rect: { west: number; top: number; width: number; height: number }
  /** The part of the source that is the rect, in its pixels, where it has an edge round it; undefined for all of it. */
  inner?: { x: number; y: number; width: number; height: number }
  /** Cut to the chart's extent; otherwise to the rect. */
  chartOnly: boolean
  /** Mipmapped, for a picture seen much smaller than its own pixels. */
  mipmap: boolean
  /** The part of the canvas it can fall on, in CSS pixels; undefined for all of it. */
  box?: CanvasBox
}

/** The land as the sphere shows it. */
export interface SphereLand {
  /** Its flat colour, under its relief or alone until the relief has loaded: red, green and blue from 0 to 1. */
  colour: readonly [number, number, number]
  /** Its relief, laid through its shape. */
  pictures: readonly SpherePicture[]
  /** Which level of the coast its shape is drawn from (`land.ts`), and that level's pieces in view, whose coast is drawn too. */
  scale: string
  pieces: readonly LandPiece[]
  coastColour: readonly [number, number, number]
  /**
   * OpenStreetMap's coast in view, over GSHHG's: its pieces, how much of it the zoom draws (0 to 1), and its areas
   * (chart longitude) with the band inside their edges, in degrees, over which it is blended into GSHHG's (`land.ts`).
   */
  osm?: { pieces: readonly LandPiece[]; zoomWeight: number; areas: readonly { west: number; east: number; south: number; north: number }[]; blend: number }
}

/** The most areas of OpenStreetMap's coast the shaders take. */
const OSM_AREAS = 32

/** How much of OpenStreetMap's coast is drawn at a place, as `osmPlaceWeight` in `land.ts` works it out. */
const OSM_WEIGHT = `
uniform vec4 uAreas[${OSM_AREAS}];
uniform int uAreaCount;
uniform float uAreaBlend;
float osmWeight(float lon, float lat) {
  float most = 0.0;
  float across = cos(lat * 3.14159265358979 / 180.0);
  for (int index = 0; index < ${OSM_AREAS}; index++) {
    if (index >= uAreaCount) break;
    vec4 area = uAreas[index];
    float x = min(lon - area.x, area.z - lon) * across / uAreaBlend;
    float y = min(lat - area.y, area.w - lat) / uAreaBlend;
    if (x <= 0.0 || y <= 0.0) continue;
    most = max(most, smoothstep(0.0, 1.0, x) * smoothstep(0.0, 1.0, y));
  }
  return most;
}
`

/** The weather for the cloud's shader (`cloudGl.ts`): the hour's grid and the next's, and the light on it. */
export interface SphereWeather {
  /** The grid's north-west point in chart longitude and latitude, its spacing in degrees, and its size. */
  grid: { west: number; north: number; step: number; cols: number; rows: number }
  /** This hour's weather and the next's, each with a key that changes when it does. */
  now: { key: string; packed: CloudFields }
  next: { key: string; packed: CloudFields }
  /** How far the war is from this hour to the next, 0 to 1. */
  hourMix: number
  drift: CloudDrift
  /** Where the sun and the moon are overhead, and how bright the moon is, 0 to 1. */
  sun: Position
  moon: Position
  moonLight: number
  /** The land's cover, for fog to lie on the sea alone: a picture with the land opaque, its north-west corner in chart longitude and latitude, and its size in degrees. */
  land: { source: HTMLCanvasElement; west: number; north: number; width: number; height: number } | undefined
  /** The tropical storms, where they are at this moment, for their bands and eyes. */
  storms: readonly StormPlace[]
  /** The lows' cold fronts, where they are at this moment, for their bands. */
  fronts: readonly FrontPlace[]
}

/** What the sphere's shader draws, each over the last: sea and the polar caps, land and coast, cloud, night. */
export interface SphereScene {
  sea: readonly SpherePicture[]
  land: SphereLand | undefined
  weather: SphereWeather | undefined
  /** The polar caps' pictures, in `POLE_CAPS`' order (`poles.ts`); none until they have come. */
  poles: readonly HTMLImageElement[]
  /** Where the sun is overhead, for the night side to be shaded; undefined for no night. */
  sun: Position | undefined
  /** Where the pointer is on the canvas and how far round it the cloud is cleared, in CSS pixels; undefined to clear none. */
  clearAround?: { x: number; y: number; radius: number } | undefined
}

const QUAD_VERTEX = `#version 300 es
uniform vec4 uQuad;
uniform vec2 uSize;
void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vec2 at = mix(uQuad.xy, uQuad.zw, corner);
  gl_Position = vec4(at.x / uSize.x * 2.0 - 1.0, 1.0 - at.y / uSize.y * 2.0, 0.0, 1.0);
}`

/** What every program on the sphere shares: the view, and the inverse and forward projections' pieces. */
const SPHERE_COMMON = `
uniform vec2 uSize;
uniform float uRatio;
uniform float uK;
uniform vec2 uCentre;
uniform float uBlend;
uniform float uCosHorizon;
uniform float uTurn;

const float PI = 3.14159265358979;
const float RADIANS = PI / 180.0;
const float MERCATOR_LIMIT = 85.0 * RADIANS;

float mercator(float phi) { return log(tan(PI / 4.0 + phi / 2.0)); }
`

/** The place under the pixel, as `globeMaths.ts`'s `sphereAt` finds it. */
const PLACE_OF = `
float height(float phi) { return (1.0 - uBlend) * mercator(clamp(phi, -MERCATOR_LIMIT, MERCATOR_LIMIT)) + uBlend * sin(phi); }

// The place under the pixel: degrees east of the frame's centre, latitude, and Mercator degrees south of the centre.
bool placeOf(out float dLon, out float lat, out float dMercator) {
  vec2 pixel = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uRatio;
  vec2 css = uSize / uRatio;
  float x = uCentre.x + (pixel.x - css.x / 2.0) / uK;
  float y = -(uCentre.y + (pixel.y - css.y / 2.0) / uK);
  float lambda;
  float phi;
  if (uBlend >= 1.0) {
    float flat2 = x * x + y * y;
    if (flat2 > 1.0) return false;
    phi = asin(y);
    lambda = atan(x, sqrt(1.0 - flat2));
  } else if (uBlend <= 0.0) {
    lambda = x;
    phi = 2.0 * atan(exp(y)) - PI / 2.0;
    if (abs(lambda) > PI) return false;
  } else {
    float flat1 = 1.0 - uBlend;
    if (y <= height(-PI / 2.0) || y >= height(PI / 2.0)) return false;
    float low = -PI / 2.0;
    float high = PI / 2.0;
    for (int step = 0; step < ${MORPH_STEPS}; step++) {
      float middle = (low + high) / 2.0;
      if (height(middle) < y) low = middle; else high = middle;
    }
    phi = (low + high) / 2.0;
    for (int step = 0; step < 2; step++) {
      float slope = flat1 * (abs(phi) < MERCATOR_LIMIT ? 1.0 / cos(phi) : 0.0) + uBlend * cos(phi);
      phi -= (height(phi) - y) / slope;
    }
    float c = uBlend * cos(phi);
    float fold = c > flat1 ? acos(-flat1 / c) : PI;
    float reach = abs(x);
    if (reach > flat1 * fold + c * sin(fold)) return false;
    low = 0.0;
    high = fold;
    for (int step = 0; step < ${MORPH_STEPS}; step++) {
      float middle = (low + high) / 2.0;
      if (flat1 * middle + c * sin(middle) < reach) low = middle; else high = middle;
    }
    lambda = (low + high) / 2.0;
    for (int step = 0; step < 2; step++) lambda -= (flat1 * lambda + c * sin(lambda) - reach) / max(1e-6, flat1 + c * cos(lambda));
    lambda *= sign(x);
  }
  if (cos(phi) * cos(lambda) < uCosHorizon) return false;
  float cosPhi = cos(phi);
  vec3 p = vec3(cos(lambda) * cosPhi, sin(lambda) * cosPhi, sin(phi));
  float ct = cos(uTurn);
  float st = sin(uTurn);
  dLon = atan(p.y, p.x * ct - p.z * st) / RADIANS;
  float sinLat = clamp(p.z * ct + p.x * st, -1.0, 1.0);
  lat = asin(sinLat) / RADIANS;
  float halfPhi = sin(phi / 2.0);
  float halfLambda = sin(lambda / 2.0);
  float rise = p.z * ct - (2.0 * halfPhi * halfPhi + 2.0 * cosPhi * halfLambda * halfLambda) * st;
  dMercator = -atanh(rise / (1.0 - sinLat * st)) / RADIANS;
  return true;
}

`

const SPHERE_FRAGMENT = `#version 300 es
precision highp float;
${SPHERE_COMMON}
uniform vec2 uChart;
uniform vec2 uLatitudes;
uniform vec4 uRect;
uniform vec4 uInner;
uniform bool uChartOnly;
uniform int uMode;
uniform float uOsmZoom;
uniform vec2 uSun;
uniform sampler2D uPicture;
uniform sampler2D uNorthCap;
uniform sampler2D uSouthCap;
uniform vec2 uCapRadii;
uniform float uLonOrigin;
uniform float uCapAlpha;
out vec4 colour;

${PLACE_OF}
void main() {
  float dLon;
  float lat;
  float dMercator;
  if (!placeOf(dLon, lat, dMercator)) discard;
  // East of the frame's centre, within the chart's run of longitude, so the date line is no seam.
  float offset = dLon < uChart.x ? dLon + 360.0 : dLon;
  bool beyond = lat < uLatitudes.x || lat > uLatitudes.y;
  bool outside = offset > uChart.y || beyond;
  if (uMode == 3) {
    // The polar caps (poles.ts): beyond the chart's limits, all the way round, each read from its pole's picture.
    float lon = (dLon + uLonOrigin) * RADIANS;
    float north = (90.0 - lat) / uCapRadii.x;
    float south = (90.0 + lat) / uCapRadii.y;
    vec4 northRead = texture(uNorthCap, vec2(0.5 + 0.5 * north * sin(lon), 0.5 + 0.5 * north * cos(lon)));
    vec4 southRead = texture(uSouthCap, vec2(0.5 + 0.5 * south * sin(lon), 0.5 - 0.5 * south * cos(lon)));
    if (!beyond) discard;
    colour = (lat > 0.0 ? northRead : southRead) * uCapAlpha;
    return;
  }
  if (uMode == 2) {
    // The night: as globeMaths.ts's nightDepth, from the sun's height here, over the chart and the polar caps.
    if (beyond ? uCapAlpha <= 0.0 : offset > uChart.y) discard;
    float sinHeight = sin(lat * RADIANS) * sin(uSun.y * RADIANS) + cos(lat * RADIANS) * cos(uSun.y * RADIANS) * cos((dLon - uSun.x) * RADIANS);
    float below = -asin(clamp(sinHeight, -1.0, 1.0)) / RADIANS;
    float depth = 1.0 - pow(${(1 - NIGHT_DARKNESS).toFixed(6)}, clamp((below - ${DUSK_FROM.toFixed(6)}) / ${(DUSK_TO - DUSK_FROM).toFixed(6)}, 0.0, 1.0));
    colour = vec4(vec3(${NIGHT_COLOUR.map(part => (part / 255).toFixed(6)).join(', ')}) * depth, depth);
    return;
  }
  if (uChartOnly && outside) discard;
  vec2 at = vec2((offset - uRect.x) / uRect.z, (dMercator - uRect.y) / uRect.w);
  if (!uChartOnly && (at.x < 0.0 || at.y < 0.0 || at.x > 1.0 || at.y > 1.0)) discard;
  vec4 read = texture(uPicture, uInner.xy + at * uInner.zw);
  // The land's shape is written as coverage into what is drawn's alpha alone: GSHHG's alone in its red, blended with
  // OpenStreetMap's in its green, mixed as the zoom draws OpenStreetMap's.
  colour = uMode == 1 ? vec4(0.0, 0.0, 0.0, mix(read.r, read.g, uOsmZoom)) : read;
}`

/** The weather's cloud (`cloudGl.ts`). */
const CLOUD_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
${SPHERE_COMMON}
${PLACE_OF}
${CLOUD_MATHS_GLSL}
${CLOUD_MAIN_GLSL}`

/**
 * The cloud is drawn at a share of the canvas's resolution (a CSS pixel on a screen of two device pixels to one),
 * then laid over the terrain smoothly enlarged: its edges are soft at that scale, and it costs a quarter as much.
 */
const CLOUD_SHRINK = 2

/**
 * The cloud cleared round the pointer, for what is under it to be seen without the weather put away: within this
 * share of the radius the cloud, its fog and its shadows are faded to `CLEAR_LEFT`, and across the rest they come
 * back, gently (the user, 13 December 2026: "the edge needs to be a bit wider so it's less sharp", then "The edges
 * need to be a little softer"). The radius, on the screen, is the player's grown with the zoom (`clearingGrowth`).
 */
const CLEAR_CORE = 0.1
const CLEAR_LEFT = 0.15

/** The terrain kept from the last draw, laid down as it was: pixel for pixel, as it is the canvas's size. */
const TERRAIN_LAY_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uTerrain;
out vec4 colour;
void main() { colour = texelFetch(uTerrain, ivec2(gl_FragCoord.xy), 0); }`

const CLOUD_LAY_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uCloud;
uniform vec2 uSmall;
/** Where the cloud is cleared, in the canvas's device pixels from its bottom left, and the radii; an outer of 0 for none. */
uniform vec4 uClear;
out vec4 colour;
void main() {
  colour = texture(uCloud, gl_FragCoord.xy / (${CLOUD_SHRINK.toFixed(1)} * uSmall));
  // Premultiplied, so the whole of it is faded together.
  if (uClear.w > 0.0) colour *= mix(${CLEAR_LEFT.toFixed(2)}, 1.0, smoothstep(uClear.z, uClear.w, distance(gl_FragCoord.xy, uClear.xy)));
}`

/** The land, drawn with its relief on a canvas of its own, laid down through its shape. */
const COMPOSITE_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uLand;
out vec4 colour;
void main() {
  vec4 land = texelFetch(uLand, ivec2(gl_FragCoord.xy), 0);
  colour = vec4(land.rgb * land.a, land.a);
}`

/**
 * A tile of the land's shape: the polygons' triangles counted by their winding in the stencil, then covered. GSHHG's
 * land is covered first, writing 1 in red and in green as much as OpenStreetMap's coast doesn't take its place there;
 * then OpenStreetMap's, adding to green as much as it does (`OSM_WEIGHT`).
 */
const FILL_VERTEX = `#version 300 es
in vec2 aPoint;
uniform vec2 uOffset;
uniform float uScale;
uniform bool uCover;
void main() {
  if (uCover) {
    gl_Position = vec4(float(gl_VertexID & 1) * 2.0 - 1.0, float(gl_VertexID >> 1) * 2.0 - 1.0, 0.0, 1.0);
    return;
  }
  vec2 at = (aPoint + uOffset) * uScale;
  gl_Position = vec4(at * 2.0 - 1.0, 0.0, 1.0);
}`

const FILL_FRAGMENT = `#version 300 es
precision highp float;
uniform int uPass;
uniform vec3 uTile;
${OSM_WEIGHT}
out vec4 colour;
void main() {
  // The texel's place: its tile's north-west corner in chart longitude and Mercator degrees, and texels to a degree.
  float lon = uTile.x + gl_FragCoord.x / uTile.z;
  float y = uTile.y + gl_FragCoord.y / uTile.z;
  float lat = (2.0 * atan(exp(-y * 3.14159265358979 / 180.0)) - 3.14159265358979 / 2.0) * 180.0 / 3.14159265358979;
  float weight = uAreaCount > 0 ? osmWeight(lon, lat) : 0.0;
  colour = uPass == 0 ? vec4(1.0, 1.0 - weight, 0.0, 1.0) : vec4(0.0, weight, 0.0, 1.0);
}`

/**
 * The coast: each segment of it a quad a line's width across, its ends projected as d3-geo's projection would (a
 * straight line between them), the part over the horizon cut away pixel by pixel.
 */
const COAST_VERTEX = `#version 300 es
precision highp float;
${SPHERE_COMMON}
in vec4 aSegment;
uniform vec3 uOrigin;
uniform float uHalf;
/** The piece's origin's chart longitude, and which coast it is: 0 the only one, 1 GSHHG's under OpenStreetMap's, 2 OpenStreetMap's. */
uniform float uOriginLon;
uniform int uCoastPass;
uniform float uOsmZoom;
${OSM_WEIGHT}
out float vAcross;
out float vCos;
out float vWeight;

// A point from the piece's origin, turned to face the frame's centre; precise close in from the small offsets.
vec3 turned(vec2 from) {
  float dLon = mod((from.x + uOrigin.x) * RADIANS + PI, 2.0 * PI) - PI;
  float lat = (from.y + uOrigin.y) * RADIANS;
  float dLat = (from.y + uOrigin.z) * RADIANS;
  float cosLat = cos(lat);
  float half1 = sin(dLon / 2.0);
  return vec3(cosLat * cos(dLon) * cos(uTurn) + sin(lat) * sin(uTurn), cosLat * sin(dLon), sin(dLat) + cosLat * sin(uTurn) * 2.0 * half1 * half1);
}

vec2 pixelOf(vec3 p) {
  vec2 raw = p.yz;
  if (uBlend < 1.0) {
    float phi = asin(clamp(p.z, -1.0, 1.0));
    vec2 flat2 = vec2(atan(p.y, p.x), mercator(clamp(phi, -MERCATOR_LIMIT, MERCATOR_LIMIT)));
    raw = mix(flat2, raw, uBlend);
  }
  vec2 css = uSize / uRatio;
  return (css / 2.0 + uK * (vec2(raw.x, -raw.y) - uCentre)) * uRatio;
}

void main() {
  vec3 a = turned(aSegment.xy);
  vec3 b = turned(aSegment.zw);
  // Through the morph a segment can straddle the flat part's seam, where it would be drawn across the chart.
  if (uBlend < 1.0 && abs(atan(a.y, a.x) - atan(b.y, b.x)) > PI) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec2 from = pixelOf(a);
  vec2 to = pixelOf(b);
  float along = float(gl_VertexID & 1);
  float side = (gl_VertexID >> 1) == 0 ? -1.0 : 1.0;
  vec2 run = to - from;
  float length1 = length(run);
  vec2 ahead = length1 > 0.0 ? run / length1 : vec2(1.0, 0.0);
  vec2 normal = vec2(-ahead.y, ahead.x);
  float reach = uHalf + 1.0;
  vec2 at = mix(from, to, along) + ahead * (along * 2.0 - 1.0) * uHalf + normal * side * reach;
  vAcross = side * reach;
  vCos = mix(a.x, b.x, along);
  vec2 end = mix(aSegment.xy, aSegment.zw, along);
  float osm = uCoastPass == 0 ? 0.0 : uOsmZoom * osmWeight(end.x + uOriginLon, end.y + uOrigin.y);
  vWeight = uCoastPass == 0 ? 1.0 : uCoastPass == 1 ? 1.0 - osm : osm;
  gl_Position = vec4(at.x / uSize.x * 2.0 - 1.0, 1.0 - at.y / uSize.y * 2.0, 0.0, 1.0);
}`

const COAST_FRAGMENT = `#version 300 es
precision highp float;
uniform float uCosHorizon;
uniform float uHalf;
uniform vec3 uColour;
in float vAcross;
in float vCos;
in float vWeight;
out vec4 colour;
void main() {
  if (vCos < uCosHorizon || vWeight <= 0.0) discard;
  float cover = clamp(uHalf + 0.5 - abs(vAcross), 0.0, 1.0) * vWeight;
  colour = vec4(uColour * cover, cover);
}`

interface Program {
  program: WebGLProgram
  uniforms: Map<string, WebGLUniformLocation | null>
}

/** A piece of land's triangles and segments on the GPU. */
interface MeshBuffers {
  fill: WebGLVertexArrayObject
  fillCount: number
  coast: WebGLVertexArrayObject
  coastCount: number
}

/** The land's shape at a level, kept on the GPU: tiles by scale, level, column and row. */
const MASK_TILES_KEPT = 64
/** The samples a texel of the land's shape is drawn with, for its edge to be smooth. */
const MASK_SAMPLES = 4

interface Renderer {
  canvas: HTMLCanvasElement
  gl: WebGL2RenderingContext
  /** Undefined while the context is lost. */
  programs: { sphere: Program; composite: Program; fill: Program; coast: Program; cloud: Program; cloudLay: Program; terrainLay: Program } | undefined
  textures: Map<HTMLImageElement | HTMLCanvasElement, { texture: WebGLTexture; version: string }>
  /** The weather's grids on the GPU, by their key and what each holds. */
  grids: Map<string, WebGLTexture>
  meshes: WeakMap<LandMesh, MeshBuffers>
  masks: Map<string, WebGLTexture>
  /** The canvas-sized target the land is drawn on before it is laid through its shape. */
  land: { texture: WebGLTexture; framebuffer: WebGLFramebuffer; width: number; height: number } | undefined
  /** The cloud's noise lattice (`cloudMaths.ts`). */
  noise: WebGLTexture | undefined
  /** The smaller target the cloud is drawn on. */
  cloud: { texture: WebGLTexture; framebuffer: WebGLFramebuffer; width: number; height: number } | undefined
  /** What the picture on the cloud's target was drawn for (`cloudKey`): while that is the same, it is used again. */
  cloudDrawn: string | undefined
  /** The sea, the caps, the land and the coast as last drawn, the canvas's size, and what they were drawn for (`terrainKey`). */
  terrain: { texture: WebGLTexture; framebuffer: WebGLFramebuffer; width: number; height: number } | undefined
  terrainDrawn: string | undefined
  /** Where a tile of the land's shape is drawn, and the framebuffer it is resolved through into its texture. */
  maskTarget: { framebuffer: WebGLFramebuffer; resolve: WebGLFramebuffer } | undefined
}

let renderer: Renderer | undefined
/** Set once WebGL has been asked for and could not be had. */
let missing = false
const restoredListeners = new Set<() => void>()

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type) as WebGLShader
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`The terrain's shader did not compile: ${gl.getShaderInfoLog(shader)}`)
  return shader
}

function linkProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string): Program {
  const program = gl.createProgram()
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertex))
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment))
  gl.bindAttribLocation(program, 0, 'aPoint')
  gl.bindAttribLocation(program, 0, 'aSegment')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`The terrain's shader did not link: ${gl.getProgramInfoLog(program)}`)
  return { program, uniforms: new Map() }
}

function uniform(gl: WebGL2RenderingContext, program: Program, name: string): WebGLUniformLocation | null {
  if (!program.uniforms.has(name)) program.uniforms.set(name, gl.getUniformLocation(program.program, name))
  return program.uniforms.get(name) ?? null
}

function link(made: Renderer): void {
  const { gl } = made
  made.programs = {
    sphere: linkProgram(gl, QUAD_VERTEX, SPHERE_FRAGMENT),
    composite: linkProgram(gl, QUAD_VERTEX, COMPOSITE_FRAGMENT),
    fill: linkProgram(gl, FILL_VERTEX, FILL_FRAGMENT),
    coast: linkProgram(gl, COAST_VERTEX, COAST_FRAGMENT),
    cloud: linkProgram(gl, QUAD_VERTEX, CLOUD_FRAGMENT),
    cloudLay: linkProgram(gl, QUAD_VERTEX, CLOUD_LAY_FRAGMENT),
    terrainLay: linkProgram(gl, QUAD_VERTEX, TERRAIN_LAY_FRAGMENT),
  }
  gl.enable(gl.BLEND)
  // The pictures are premultiplied, so each is laid over the last as a 2D canvas would.
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
}

function rendererOf(): Renderer | undefined {
  if (renderer || missing) return renderer
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false })
  if (!gl) {
    missing = true
    return undefined
  }
  const made: Renderer = { canvas, gl, programs: undefined, textures: new Map(), grids: new Map(), meshes: new WeakMap(), masks: new Map(), land: undefined, cloud: undefined, cloudDrawn: undefined, terrain: undefined, terrainDrawn: undefined, noise: undefined, maskTarget: undefined }
  try {
    link(made)
  } catch (error) {
    console.error(error)
    missing = true
    return undefined
  }
  canvas.addEventListener('webglcontextlost', event => {
    // Asked to be given back, and until then nothing is drawn. Everything on the GPU went with it.
    event.preventDefault()
    made.programs = undefined
    made.textures.clear()
    made.grids.clear()
    made.meshes = new WeakMap()
    made.masks.clear()
    made.land = undefined
    made.cloud = undefined
    made.cloudDrawn = undefined
    made.terrain = undefined
    made.terrainDrawn = undefined
    made.noise = undefined
    made.maskTarget = undefined
  })
  canvas.addEventListener('webglcontextrestored', () => {
    link(made)
    for (const listener of restoredListeners) listener()
  })
  renderer = made
  return made
}

/** Whether the browser can't give the chart WebGL 2, so its terrain can't be drawn. Asks for it the first time. */
export function webglMissing(): boolean {
  rendererOf()
  return missing
}

/** Calls back when WebGL, lost, is given back, for the chart to be drawn again. Returns the way to stop. */
export function onWebglRestored(listener: () => void): () => void {
  restoredListeners.add(listener)
  return () => restoredListeners.delete(listener)
}

function textureOf(made: Renderer, picture: SpherePicture): WebGLTexture {
  const { gl, textures } = made
  const kept = textures.get(picture.source)
  if (kept) {
    // Drawn again: moved to the end, the last to be let go.
    textures.delete(picture.source)
    textures.set(picture.source, kept)
    if (kept.version === picture.version) {
      gl.bindTexture(gl.TEXTURE_2D, kept.texture)
      return kept.texture
    }
  }
  const texture = kept?.texture ?? gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture.source)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  if (picture.mipmap) gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, picture.mipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
  textures.set(picture.source, { texture, version: picture.version })
  return texture
}

/** A polar cap's picture on the GPU, bound to the active texture unit. */
function capTexture(made: Renderer, source: HTMLImageElement): void {
  textureOf(made, { source, version: 'cap', rect: { west: 0, top: 0, width: 0, height: 0 }, chartOnly: false, mipmap: true })
}

/** The weather's grids kept on the GPU: this hour's and the next's, each three textures, and the last hour's. */
const GRIDS_KEPT = 9

/** A grid of the weather on the GPU, a texel to a point, bound to the active texture unit; sent the first time it is drawn. */
function gridTexture(made: Renderer, key: string, data: Uint8Array, cols: number, rows: number): void {
  const { gl, grids } = made
  const kept = grids.get(key)
  if (kept) {
    grids.delete(key)
    grids.set(key, kept)
    gl.bindTexture(gl.TEXTURE_2D, kept)
    return
  }
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  grids.set(key, texture)
  for (const [oldest, old] of grids) {
    if (grids.size <= GRIDS_KEPT) break
    gl.deleteTexture(old)
    grids.delete(oldest)
  }
}

/** Pictures kept on the GPU; the least lately drawn go first. */
const TEXTURES_KEPT = 320

function letGo(made: Renderer, drawn: number): void {
  // The pictures just drawn are the last in the map, so only older ones go.
  for (const [source, kept] of made.textures) {
    if (made.textures.size <= Math.max(TEXTURES_KEPT, drawn)) break
    made.gl.deleteTexture(kept.texture)
    made.textures.delete(source)
  }
}

function meshBuffers(made: Renderer, mesh: LandMesh): MeshBuffers {
  const kept = made.meshes.get(mesh)
  if (kept) return kept
  const { gl } = made
  const vertexArray = (data: Float32Array, size: number, divisor: number): WebGLVertexArrayObject => {
    const array = gl.createVertexArray()
    gl.bindVertexArray(array)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0)
    gl.vertexAttribDivisor(0, divisor)
    gl.bindVertexArray(null)
    return array
  }
  const made1 = { fill: vertexArray(mesh.fill, 2, 0), fillCount: mesh.fill.length / 2, coast: vertexArray(mesh.coast, 4, 1), coastCount: mesh.coast.length / 4 }
  made.meshes.set(mesh, made1)
  return made1
}

function maskTargetOf(made: Renderer): NonNullable<Renderer['maskTarget']> {
  if (made.maskTarget) return made.maskTarget
  const { gl } = made
  const framebuffer = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
  const colour = gl.createRenderbuffer()
  gl.bindRenderbuffer(gl.RENDERBUFFER, colour)
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MASK_SAMPLES, gl.RG8, MASK_TILE, MASK_TILE)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, colour)
  const stencil = gl.createRenderbuffer()
  gl.bindRenderbuffer(gl.RENDERBUFFER, stencil)
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MASK_SAMPLES, gl.DEPTH24_STENCIL8, MASK_TILE, MASK_TILE)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, stencil)
  made.maskTarget = { framebuffer, resolve: gl.createFramebuffer() }
  return made.maskTarget
}

/**
 * A tile of the land's shape, drawn the first time it is wanted: coverage from 0 to 1, GSHHG's alone in red and
 * blended with OpenStreetMap's in green.
 */
function maskTile(made: Renderer, land: SphereLand, level: number, col: number, row: number): WebGLTexture {
  const rect = maskRect(level, col, row)
  const perDegree = 2 ** level
  // The texture's own corner, a gutter outside the tile's.
  const west = rect.west - MASK_GUTTER / perDegree
  const top = rect.top - MASK_GUTTER / perDegree
  const side = MASK_TILE / perDegree
  // The pieces over it name it too: the coast's tiles arrive as they load, and it is drawn again as each comes.
  const over = (mesh: LandMesh): boolean => mesh.fill.length > 0 && mesh.box.east >= west && mesh.box.west <= west + side && mesh.box.bottom >= top && mesh.box.top <= top + side
  const meshes = land.pieces.map(landMesh).filter(over)
  const osmMeshes = (land.osm?.pieces ?? []).map(landMesh).filter(over)
  const key = `${land.scale}/${level}/${col}/${row}/${meshes.map(mesh => mesh.serial).join(',')}/${osmMeshes.map(mesh => mesh.serial).join(',')}`
  const { gl, masks } = made
  const kept = masks.get(key)
  if (kept) {
    masks.delete(key)
    masks.set(key, kept)
    return kept
  }
  const programs = made.programs!
  const target = maskTargetOf(made)
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer)
  gl.viewport(0, 0, MASK_TILE, MASK_TILE)
  gl.disable(gl.BLEND)
  gl.clearColor(0, 0, 0, 0)
  gl.clearStencil(0)
  gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT)
  const fill = programs.fill
  gl.useProgram(fill.program)
  gl.uniform1f(uniform(gl, fill, 'uScale'), perDegree / MASK_TILE)
  gl.uniform3f(uniform(gl, fill, 'uTile'), west, top, perDegree)
  setAreas(gl, fill, osmMeshes.length > 0 ? land.osm : undefined)
  gl.blendFunc(gl.ONE, gl.ONE)
  const pass = (list: readonly LandMesh[], which: number): void => {
    gl.clear(gl.STENCIL_BUFFER_BIT)
    gl.uniform1i(uniform(gl, fill, 'uCover'), 0)
    // Counted by winding, as a canvas fills: up for a triangle one way round, down for the other.
    gl.disable(gl.BLEND)
    gl.enable(gl.STENCIL_TEST)
    gl.colorMask(false, false, false, false)
    gl.stencilFunc(gl.ALWAYS, 0, 0xff)
    gl.stencilOpSeparate(gl.FRONT, gl.KEEP, gl.KEEP, gl.INCR_WRAP)
    gl.stencilOpSeparate(gl.BACK, gl.KEEP, gl.KEEP, gl.DECR_WRAP)
    for (const mesh of list) {
      const buffers = meshBuffers(made, mesh)
      gl.uniform2f(uniform(gl, fill, 'uOffset'), mesh.origin.lon - west, mesh.origin.mercatorY - top)
      gl.bindVertexArray(buffers.fill)
      gl.drawArrays(gl.TRIANGLES, 0, buffers.fillCount)
    }
    gl.bindVertexArray(null)
    gl.colorMask(true, true, true, true)
    gl.enable(gl.BLEND)
    gl.stencilFunc(gl.NOTEQUAL, 0, 0xff)
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP)
    gl.uniform1i(uniform(gl, fill, 'uCover'), 1)
    gl.uniform1i(uniform(gl, fill, 'uPass'), which)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    gl.disable(gl.STENCIL_TEST)
  }
  pass(meshes, 0)
  if (osmMeshes.length > 0) pass(osmMeshes, 1)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.disable(gl.BLEND)

  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texStorage2D(gl.TEXTURE_2D, Math.log2(MASK_TILE) + 1, gl.RG8, MASK_TILE, MASK_TILE)
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, target.framebuffer)
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target.resolve)
  gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
  gl.blitFramebuffer(0, 0, MASK_TILE, MASK_TILE, 0, 0, MASK_TILE, MASK_TILE, gl.COLOR_BUFFER_BIT, gl.NEAREST)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.enable(gl.BLEND)
  masks.set(key, texture)
  for (const [oldest, old] of masks) {
    if (masks.size <= MASK_TILES_KEPT) break
    gl.deleteTexture(old)
    masks.delete(oldest)
  }
  return texture
}

/** Gives a program the areas of OpenStreetMap's coast, or none. */
function setAreas(gl: WebGL2RenderingContext, program: Program, osm: SphereLand['osm']): void {
  const areas = osm?.areas.slice(0, OSM_AREAS) ?? []
  gl.uniform1i(uniform(gl, program, 'uAreaCount'), areas.length)
  gl.uniform1f(uniform(gl, program, 'uAreaBlend'), osm?.blend ?? 1)
  if (areas.length > 0) gl.uniform4fv(uniform(gl, program, 'uAreas'), areas.flatMap(area => [area.west, area.south, area.east, area.north]))
}

/** The tiles of the land's shape over the view, at the level its zoom wants, made if they aren't yet. */
function maskTilesInView(made: Renderer, view: ChartView, land: SphereLand, ratio: number): { texture: WebGLTexture; rect: SpherePicture['rect']; box: CanvasBox | undefined }[] {
  const level = maskLevel(placement(view).k * (Math.PI / 180) * ratio)
  const { span, cols, rows } = maskGrid(level)
  const { west, east, south, north } = sphereBounds(view)
  const top = chartY(CHART_NORTH)
  const project = projector(view)
  const whole = view.blend >= 1 ? globeBox(view) : undefined
  const tiles = []
  for (let row = Math.max(0, Math.floor((chartY(north) - top) / span)); row <= Math.min(rows - 1, Math.floor((chartY(south) - top) / span)); row++) {
    for (let col = Math.max(0, Math.floor((west - CHART_WEST) / span)); col <= Math.min(cols - 1, Math.floor((east - CHART_WEST) / span)); col++) {
      const rect = maskRect(level, col, row)
      const box = boxOnCanvas(view, project, rect.west, rect.top, span) ?? whole
      if (box === 'none') continue
      tiles.push({ texture: maskTile(made, land, level, col, row), rect, box })
    }
  }
  return tiles
}

function landTarget(made: Renderer, width: number, height: number): NonNullable<Renderer['land']> {
  if (made.land && made.land.width === width && made.land.height === height) return made.land
  made.land = target(made, made.land, width, height)
  return made.land
}

function terrainTarget(made: Renderer, width: number, height: number): NonNullable<Renderer['terrain']> {
  if (made.terrain && made.terrain.width === width && made.terrain.height === height) return made.terrain
  made.terrain = target(made, made.terrain, width, height)
  made.terrainDrawn = undefined
  return made.terrain
}

function cloudTarget(made: Renderer, width: number, height: number): NonNullable<Renderer['cloud']> {
  if (made.cloud && made.cloud.width === width && made.cloud.height === height) return made.cloud
  made.cloud = target(made, made.cloud, width, height)
  made.cloudDrawn = undefined
  const { gl } = made
  gl.bindTexture(gl.TEXTURE_2D, made.cloud.texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return made.cloud
}

/** A texture to draw on, in place of an old one. */
function target(made: Renderer, old: Renderer['land'], width: number, height: number): NonNullable<Renderer['land']> {
  const { gl } = made
  if (old) {
    gl.deleteTexture(old.texture)
    gl.deleteFramebuffer(old.framebuffer)
  }
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height)
  const framebuffer = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  return { texture, framebuffer, width, height }
}

/**
 * Paints the terrain as the view shows it, each part over the last, and lays the result over the 2D canvas with its
 * present compositing. Nothing is drawn without WebGL, or while it is lost.
 */
export function paintSphere(context: CanvasRenderingContext2D, view: ChartView, scene: SphereScene): void {
  const made = rendererOf()
  if (!made?.programs || made.gl.isContextLost()) return
  if (scene.sea.length === 0 && !scene.land && !scene.weather && !scene.sun) return
  const { gl, canvas, programs } = made
  const width = context.canvas.width
  const height = context.canvas.height
  // Sized only when it changes: setting a canvas's size makes it anew.
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  const ratio = width / view.size.width
  const frame = viewFrame(view)
  const centreY = chartY(frame.rotateLat)
  const whole: CanvasBox = { left: 0, top: 0, right: view.size.width, bottom: view.size.height }
  const sphereBox = view.blend >= 1 ? globeBox(view) : whole
  // The land's shape is made first: making a tile uses the GPU's targets.
  const masks = scene.land ? maskTilesInView(made, view, scene.land, ratio) : []

  const quad = (program: Program, box: CanvasBox): void => {
    gl.uniform4f(uniform(gl, program, 'uQuad'), Math.max(0, box.left * ratio), Math.max(0, box.top * ratio), Math.min(width, box.right * ratio), Math.min(height, box.bottom * ratio))
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  const startProgram = (program: Program): void => {
    gl.useProgram(program.program)
    gl.uniform2f(uniform(gl, program, 'uSize'), width, height)
    gl.uniform1f(uniform(gl, program, 'uRatio'), ratio)
    gl.uniform1f(uniform(gl, program, 'uK'), frame.k)
    gl.uniform2f(uniform(gl, program, 'uCentre'), frame.centre[0], frame.centre[1])
    gl.uniform1f(uniform(gl, program, 'uBlend'), frame.blend)
    gl.uniform1f(uniform(gl, program, 'uCosHorizon'), frame.horizon === undefined ? -2 : Math.cos(frame.horizon * (Math.PI / 180)))
    gl.uniform1f(uniform(gl, program, 'uTurn'), frame.rotateLat * (Math.PI / 180))
  }
  const { sphere } = programs
  const lay = (pictures: readonly SpherePicture[]): void => {
    gl.uniform1i(uniform(gl, sphere, 'uMode'), 0)
    for (const picture of pictures) {
      textureOf(made, picture)
      const { rect } = picture
      // The picture's corner relative to the frame's centre, worked out here in double precision.
      gl.uniform4f(uniform(gl, sphere, 'uRect'), rect.west - frame.rotateLon, rect.top - centreY, rect.width, rect.height)
      const sourceWidth = picture.source instanceof HTMLImageElement ? picture.source.naturalWidth : picture.source.width
      const sourceHeight = picture.source instanceof HTMLImageElement ? picture.source.naturalHeight : picture.source.height
      const inner = picture.inner ?? { x: 0, y: 0, width: sourceWidth, height: sourceHeight }
      gl.uniform4f(uniform(gl, sphere, 'uInner'), inner.x / sourceWidth, inner.y / sourceHeight, inner.width / sourceWidth, inner.height / sourceHeight)
      gl.uniform1i(uniform(gl, sphere, 'uChartOnly'), picture.chartOnly ? 1 : 0)
      quad(sphere, picture.box ?? whole)
    }
  }

  // The terrain is drawn on a target of its own and kept: drawn again only when what it shows has changed, so a chart
  // drawn again for something else, such as the pointer's clearing, lays down the terrain it already has.
  const terrain = terrainTarget(made, width, height)
  const terrainNow = terrainKey(scene, view, ratio, width, height, masks)
  if (made.terrainDrawn !== terrainNow) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, terrain.framebuffer)
    gl.viewport(0, 0, width, height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.activeTexture(gl.TEXTURE0)
    startProgram(sphere)
    gl.uniform2f(uniform(gl, sphere, 'uChart'), CHART_WEST - frame.rotateLon, CHART_EAST - frame.rotateLon)
    gl.uniform2f(uniform(gl, sphere, 'uLatitudes'), CHART_SOUTH, CHART_NORTH)
    gl.uniform1i(uniform(gl, sphere, 'uPicture'), 0)
    lay(scene.sea)
    const caps = scene.poles.length === POLE_CAPS.length && frame.blend > 0
    // The night falls on the caps where they are drawn.
    gl.uniform1f(uniform(gl, sphere, 'uCapAlpha'), caps ? Math.min(1, frame.blend) : 0)
    if (caps) {
      // On the globe only, and coming in with it through the morph.
      const [north, south] = POLE_CAPS
      gl.activeTexture(gl.TEXTURE1)
      capTexture(made, scene.poles[0] as HTMLImageElement)
      gl.activeTexture(gl.TEXTURE2)
      capTexture(made, scene.poles[1] as HTMLImageElement)
      gl.activeTexture(gl.TEXTURE0)
      gl.uniform1i(uniform(gl, sphere, 'uNorthCap'), 1)
      gl.uniform1i(uniform(gl, sphere, 'uSouthCap'), 2)
      gl.uniform2f(uniform(gl, sphere, 'uCapRadii'), north?.radius ?? 1, south?.radius ?? 1)
      gl.uniform1f(uniform(gl, sphere, 'uLonOrigin'), frame.rotateLon)
      gl.uniform1i(uniform(gl, sphere, 'uMode'), 3)
      quad(sphere, sphereBox)
    }

    const { land } = scene
    if (land) {
      // The land and its relief on a canvas of their own, opaque, with the land's shape then written as its alpha.
      const target = landTarget(made, width, height)
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer)
      gl.clearColor(land.colour[0], land.colour[1], land.colour[2], 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE)
      lay(land.pictures)
      gl.disable(gl.BLEND)
      gl.colorMask(false, false, false, true)
      gl.uniform1i(uniform(gl, sphere, 'uMode'), 1)
      gl.uniform1f(uniform(gl, sphere, 'uOsmZoom'), land.osm?.zoomWeight ?? 0)
      gl.uniform4f(uniform(gl, sphere, 'uInner'), MASK_GUTTER / MASK_TILE, MASK_GUTTER / MASK_TILE, 1 - (2 * MASK_GUTTER) / MASK_TILE, 1 - (2 * MASK_GUTTER) / MASK_TILE)
      gl.uniform1i(uniform(gl, sphere, 'uChartOnly'), 0)
      for (const mask of masks) {
        gl.bindTexture(gl.TEXTURE_2D, mask.texture)
        gl.uniform4f(uniform(gl, sphere, 'uRect'), mask.rect.west - frame.rotateLon, mask.rect.top - centreY, mask.rect.width, mask.rect.height)
        quad(sphere, mask.box ?? whole)
      }
      gl.colorMask(true, true, true, true)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.bindFramebuffer(gl.FRAMEBUFFER, terrain.framebuffer)
      const { composite } = programs
      gl.useProgram(composite.program)
      gl.uniform2f(uniform(gl, composite, 'uSize'), width, height)
      gl.uniform1i(uniform(gl, composite, 'uLand'), 0)
      gl.bindTexture(gl.TEXTURE_2D, target.texture)
      quad(composite, sphereBox)

      // The coast over it, a CSS pixel wide.
      const { coast } = programs
      startProgram(coast)
      gl.uniform1f(uniform(gl, coast, 'uHalf'), ratio / 2)
      gl.uniform3f(uniform(gl, coast, 'uColour'), land.coastColour[0], land.coastColour[1], land.coastColour[2])
      const { osm } = land
      setAreas(gl, coast, osm)
      gl.uniform1f(uniform(gl, coast, 'uOsmZoom'), osm?.zoomWeight ?? 0)
      const strokes = (pieces: readonly LandPiece[], which: number): void => {
        gl.uniform1i(uniform(gl, coast, 'uCoastPass'), which)
        for (const piece of pieces) {
          const mesh = landMesh(piece)
          if (mesh.coast.length === 0) continue
          const buffers = meshBuffers(made, mesh)
          // The piece's origin from the frame's centre in double precision; its longitude the nearer way round.
          const east = ((mesh.origin.lon - frame.rotateLon + 540) % 360) - 180
          gl.uniform3f(uniform(gl, coast, 'uOrigin'), east, mesh.origin.lat, mesh.origin.lat - frame.rotateLat)
          gl.uniform1f(uniform(gl, coast, 'uOriginLon'), mesh.origin.lon)
          gl.bindVertexArray(buffers.coast)
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, buffers.coastCount)
        }
      }
      strokes(land.pieces, osm ? 1 : 0)
      if (osm) strokes(osm.pieces, 2)
      gl.bindVertexArray(null)
      startProgram(sphere)
    }
    made.terrainDrawn = terrainNow
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.viewport(0, 0, width, height)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.activeTexture(gl.TEXTURE0)
  const { terrainLay } = programs
  gl.useProgram(terrainLay.program)
  gl.uniform2f(uniform(gl, terrainLay, 'uSize'), width, height)
  gl.uniform1i(uniform(gl, terrainLay, 'uTerrain'), 0)
  gl.bindTexture(gl.TEXTURE_2D, terrain.texture)
  quad(terrainLay, whole)
  // What the night reads of the sphere's settings, set every draw whether the terrain was drawn or kept.
  startProgram(sphere)
  gl.uniform2f(uniform(gl, sphere, 'uChart'), CHART_WEST - frame.rotateLon, CHART_EAST - frame.rotateLon)
  gl.uniform2f(uniform(gl, sphere, 'uLatitudes'), CHART_SOUTH, CHART_NORTH)
  gl.uniform1i(uniform(gl, sphere, 'uPicture'), 0)
  gl.uniform1f(uniform(gl, sphere, 'uCapAlpha'), scene.poles.length === POLE_CAPS.length && frame.blend > 0 ? Math.min(1, frame.blend) : 0)

  if (scene.weather) {
    // Drawn small on a target of its own, then laid over the terrain. The picture is kept, and drawn again only when
    // what it shows has changed: a chart drawn again for something else, such as the pointer's clearing, uses it.
    const small = cloudTarget(made, Math.ceil(width / CLOUD_SHRINK), Math.ceil(height / CLOUD_SHRINK))
    const key = cloudKey(scene.weather, view, ratio, small)
    if (made.cloudDrawn !== key) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, small.framebuffer)
      gl.viewport(0, 0, small.width, small.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      startProgram(programs.cloud)
      gl.uniform2f(uniform(gl, programs.cloud, 'uSize'), small.width, small.height)
      gl.uniform1f(uniform(gl, programs.cloud, 'uRatio'), ratio / CLOUD_SHRINK)
      drawCloud(made, scene.weather, view, frame, centreY)
      const shrunk = ratio / CLOUD_SHRINK
      gl.uniform4f(uniform(gl, programs.cloud, 'uQuad'), Math.max(0, Math.floor(sphereBox.left * shrunk)), Math.max(0, Math.floor(sphereBox.top * shrunk)), Math.min(small.width, Math.ceil(sphereBox.right * shrunk)), Math.min(small.height, Math.ceil(sphereBox.bottom * shrunk)))
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, width, height)
      made.cloudDrawn = key
    }
    const lay = programs.cloudLay
    gl.useProgram(lay.program)
    gl.uniform2f(uniform(gl, lay, 'uSize'), width, height)
    gl.uniform2f(uniform(gl, lay, 'uSmall'), small.width, small.height)
    gl.uniform1i(uniform(gl, lay, 'uCloud'), 0)
    const clear = scene.clearAround
    if (clear) gl.uniform4f(uniform(gl, lay, 'uClear'), clear.x * ratio, height - clear.y * ratio, clear.radius * CLEAR_CORE * ratio, clear.radius * ratio)
    else gl.uniform4f(uniform(gl, lay, 'uClear'), 0, 0, 0, 0)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, small.texture)
    quad(lay, sphereBox)
    startProgram(sphere)
  }

  if (scene.sun) {
    gl.uniform1i(uniform(gl, sphere, 'uMode'), 2)
    gl.uniform2f(uniform(gl, sphere, 'uSun'), ((scene.sun.lon - frame.rotateLon + 540) % 360) - 180, scene.sun.lat)
    quad(sphere, sphereBox)
  }

  letGo(made, scene.sea.length + (scene.land?.pictures.length ?? 0) + (scene.weather?.land ? 1 : 0) + scene.poles.length)
  context.save()
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.drawImage(canvas, 0, 0)
  context.restore()
}

/** A number for each object, the same while it lives, for a key to tell one picture, piece or texture from another. */
const objectIds = new WeakMap<object, number>()
let nextObjectId = 1
function idOf(object: object): number {
  let id = objectIds.get(object)
  if (id === undefined) {
    id = nextObjectId++
    objectIds.set(object, id)
  }
  return id
}

/**
 * Everything the terrain is drawn from: the view and the canvas, the sea's and the land's pictures (each source and
 * its version, which changes with its pixels), the polar caps, the land's colours, shape tiles and coast pieces. Two
 * draws with the same key draw the same terrain.
 */
function terrainKey(scene: SphereScene, view: ChartView, ratio: number, width: number, height: number, masks: readonly { texture: WebGLTexture; rect: SpherePicture['rect']; box: CanvasBox | undefined }[]): string {
  const pictures = (list: readonly SpherePicture[]) => list.map(picture => [idOf(picture.source), picture.version, picture.rect, picture.inner, picture.chartOnly, picture.mipmap, picture.box])
  const { land } = scene
  return JSON.stringify([
    width, height, ratio, view.camera, view.size, view.blend,
    pictures(scene.sea), scene.poles.map(idOf),
    land && [land.colour, pictures(land.pictures), land.scale, land.pieces.map(idOf), land.coastColour, land.osm && [land.osm.pieces.map(idOf), land.osm.zoomWeight, land.osm.areas, land.osm.blend]],
    masks.map(mask => [idOf(mask.texture), mask.rect, mask.box]),
  ])
}

/**
 * Everything the cloud's picture is drawn from (`drawCloud`): the view, the target's size and the weather at this
 * moment. Two draws with the same key draw the same picture.
 */
function cloudKey(weather: SphereWeather, view: ChartView, ratio: number, small: { width: number; height: number }): string {
  const { land } = weather
  return JSON.stringify([
    small.width, small.height, ratio, view.camera, view.size, view.blend,
    weather.grid, weather.now.key, weather.next.key, weather.hourMix, weather.drift,
    weather.sun, weather.moon, weather.moonLight, weather.storms, weather.fronts,
    land && [land.west, land.north, land.width, land.height],
  ])
}

/** The weather's cloud over the terrain drawn so far (`cloudGl.ts`). */
function drawCloud(made: Renderer, weather: SphereWeather, view: ChartView, frame: ReturnType<typeof viewFrame>, centreY: number): void {
  const { gl } = made
  const cloud = made.programs!.cloud
  const set1 = (name: string, value: number): void => gl.uniform1f(uniform(gl, cloud, name), value)
  const set2 = (name: string, x: number, y: number): void => gl.uniform2f(uniform(gl, cloud, name), x, y)
  const set4 = (name: string, x: number, y: number, z: number, w: number): void => gl.uniform4f(uniform(gl, cloud, name), x, y, z, w)
  const { grid } = weather
  set2('uChart', CHART_WEST - frame.rotateLon, CHART_EAST - frame.rotateLon)
  set2('uLatitudes', CHART_SOUTH, CHART_NORTH)
  gl.uniform3f(uniform(gl, cloud, 'uGrid'), grid.west - frame.rotateLon, grid.north, grid.step)
  set2('uGridSize', grid.cols, grid.rows)
  set2('uOrigin', frame.rotateLon, centreY)
  set1('uHourMix', weather.hourMix)
  const { drift } = weather
  set4('uDrift', drift.seconds[0], drift.seconds[1], drift.weights[0], drift.weights[1])
  set4('uOffsets', drift.offsets[0][0], drift.offsets[0][1], drift.offsets[1][0], drift.offsets[1][1])
  const relative = (place: Position): [number, number] => [((place.lon - frame.rotateLon + 540) % 360) - 180, place.lat]
  set2('uSun', ...relative(weather.sun))
  set2('uMoon', ...relative(weather.moon))
  set1('uMoonLight', weather.moonLight)
  set1('uThin', cloudThinning(view.camera.scale))
  const storms = weather.storms.slice(0, STORMS_DRAWN)
  gl.uniform1i(uniform(gl, cloud, 'uStorms'), storms.length)
  if (storms.length > 0) {
    gl.uniform4fv(uniform(gl, cloud, 'uStorm'), storms.flatMap(storm => [storm.x, storm.y, storm.lat, storm.hemisphere]))
    gl.uniform4fv(uniform(gl, cloud, 'uStormSize'), storms.flatMap(storm => [storm.eyeNmi, storm.maxWindNmi, storm.cloudNmi, 0]))
  }
  const fronts = frontsInView(weather.fronts, view.camera, view.size)
  gl.uniform1i(uniform(gl, cloud, 'uFronts'), fronts.length)
  if (fronts.length > 0) {
    gl.uniform4fv(uniform(gl, cloud, 'uFront'), fronts.flatMap(front => [front.lon, front.lat, front.size, front.hemisphere]))
    gl.uniform2fv(uniform(gl, cloud, 'uFrontGrown'), fronts.flatMap(front => [front.fronts, front.phase]))
  }
  // Each grid on a texture unit of its own, after the terrain's.
  const units: [string, string, Uint8Array][] = [
    ['uFields0', `${weather.now.key}/fields`, weather.now.packed.fields],
    ['uFields1', `${weather.next.key}/fields`, weather.next.packed.fields],
    ['uKinds0', `${weather.now.key}/kinds`, weather.now.packed.kinds],
    ['uKinds1', `${weather.next.key}/kinds`, weather.next.packed.kinds],
    ['uFlow0', `${weather.now.key}/flow`, weather.now.packed.flow],
    ['uFlow1', `${weather.next.key}/flow`, weather.next.packed.flow],
  ]
  units.forEach(([name, key, data], index) => {
    gl.activeTexture(gl.TEXTURE3 + index)
    gridTexture(made, key, data, grid.cols, grid.rows)
    gl.uniform1i(uniform(gl, cloud, name), 3 + index)
  })
  const { land } = weather
  gl.uniform1i(uniform(gl, cloud, 'uHasLand'), land ? 1 : 0)
  gl.activeTexture(gl.TEXTURE3 + units.length)
  if (land) {
    textureOf(made, { source: land.source, version: 'land-cover', rect: { west: 0, top: 0, width: 0, height: 0 }, chartOnly: false, mipmap: false })
    set4('uLandRect', land.west - frame.rotateLon, land.north, land.width, land.height)
  }
  gl.uniform1i(uniform(gl, cloud, 'uLand'), 3 + units.length)
  gl.activeTexture(gl.TEXTURE4 + units.length)
  if (made.noise) {
    gl.bindTexture(gl.TEXTURE_2D, made.noise)
  } else {
    made.noise = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, made.noise)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, NOISE_SIZE, NOISE_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseLattice())
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  }
  gl.uniform1i(uniform(gl, cloud, 'uNoise'), 4 + units.length)
  gl.activeTexture(gl.TEXTURE0)
}
