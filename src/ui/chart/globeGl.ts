import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from '../../sim/world/extent.ts'
import type { Position } from '../../sim/world/geometry.ts'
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
 * through the land's shape) and its coast, the weather's haze and the night over them, in that order. On the flat
 * chart, whose terrain the 2D canvas draws, it is the night alone. The result is laid on the chart's 2D canvas in one
 * piece, where the terrain belongs in its order.
 *
 * Each picture is in the chart's own Mercator. A fragment shader works out, for every pixel, the place under it
 * (`globeMaths.ts`, which it follows line for line) and reads the picture there. The land's shape is pictures too,
 * drawn on the card from Natural Earth's polygons in tiles as fine as the zoom needs; the coast is drawn over it as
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
  /** Which of Natural Earth's scales its shape is drawn from, and all of that scale's pieces. */
  scale: 'coarse' | 'fine'
  pieces: readonly LandPiece[]
  /** The pieces whose coast is drawn: those in view. */
  coastPieces: readonly LandPiece[]
  coastColour: readonly [number, number, number]
}

/** What the sphere's shader draws, each over the last: sea and the polar caps, land and coast, haze, night. */
export interface SphereScene {
  sea: readonly SpherePicture[]
  land: SphereLand | undefined
  haze: readonly SpherePicture[]
  /** The polar caps' pictures, in `POLE_CAPS`' order (`poles.ts`); none until they have come. */
  poles: readonly HTMLImageElement[]
  /** Where the sun is overhead, for the night side to be shaded; undefined for no night. */
  sun: Position | undefined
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

const SPHERE_FRAGMENT = `#version 300 es
precision highp float;
${SPHERE_COMMON}
uniform vec2 uChart;
uniform vec2 uLatitudes;
uniform vec4 uRect;
uniform vec4 uInner;
uniform bool uChartOnly;
uniform int uMode;
uniform vec2 uSun;
uniform sampler2D uPicture;
uniform sampler2D uNorthCap;
uniform sampler2D uSouthCap;
uniform vec2 uCapRadii;
uniform float uLonOrigin;
uniform float uCapAlpha;
out vec4 colour;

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
  // The land's shape is written as coverage into what is drawn's alpha alone.
  colour = uMode == 1 ? vec4(0.0, 0.0, 0.0, read.r) : read;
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

/** A tile of the land's shape: the polygons' triangles counted by their winding in the stencil, then covered. */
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
out vec4 colour;
void main() { colour = vec4(1.0); }`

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
out float vAcross;
out float vCos;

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
  gl_Position = vec4(at.x / uSize.x * 2.0 - 1.0, 1.0 - at.y / uSize.y * 2.0, 0.0, 1.0);
}`

const COAST_FRAGMENT = `#version 300 es
precision highp float;
uniform float uCosHorizon;
uniform float uHalf;
uniform vec3 uColour;
in float vAcross;
in float vCos;
out vec4 colour;
void main() {
  if (vCos < uCosHorizon) discard;
  float cover = clamp(uHalf + 0.5 - abs(vAcross), 0.0, 1.0);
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
  programs: { sphere: Program; composite: Program; fill: Program; coast: Program } | undefined
  textures: Map<HTMLImageElement | HTMLCanvasElement, { texture: WebGLTexture; version: string }>
  meshes: WeakMap<LandMesh, MeshBuffers>
  masks: Map<string, WebGLTexture>
  /** The canvas-sized target the land is drawn on before it is laid through its shape. */
  land: { texture: WebGLTexture; framebuffer: WebGLFramebuffer; width: number; height: number } | undefined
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
  const made: Renderer = { canvas, gl, programs: undefined, textures: new Map(), meshes: new WeakMap(), masks: new Map(), land: undefined, maskTarget: undefined }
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
    made.meshes = new WeakMap()
    made.masks.clear()
    made.land = undefined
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
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MASK_SAMPLES, gl.R8, MASK_TILE, MASK_TILE)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, colour)
  const stencil = gl.createRenderbuffer()
  gl.bindRenderbuffer(gl.RENDERBUFFER, stencil)
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MASK_SAMPLES, gl.DEPTH24_STENCIL8, MASK_TILE, MASK_TILE)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, stencil)
  made.maskTarget = { framebuffer, resolve: gl.createFramebuffer() }
  return made.maskTarget
}

/** A tile of the land's shape, drawn the first time it is wanted: coverage from 0 to 1 in a one-channel texture. */
function maskTile(made: Renderer, land: SphereLand, level: number, col: number, row: number): WebGLTexture {
  const key = `${land.scale}/${level}/${col}/${row}`
  const { gl, masks } = made
  const kept = masks.get(key)
  if (kept) {
    masks.delete(key)
    masks.set(key, kept)
    return kept
  }
  const programs = made.programs!
  const target = maskTargetOf(made)
  const rect = maskRect(level, col, row)
  const perDegree = 2 ** level
  // The texture's own corner, a gutter outside the tile's.
  const west = rect.west - MASK_GUTTER / perDegree
  const top = rect.top - MASK_GUTTER / perDegree
  const side = MASK_TILE / perDegree
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer)
  gl.viewport(0, 0, MASK_TILE, MASK_TILE)
  gl.disable(gl.BLEND)
  gl.clearColor(0, 0, 0, 0)
  gl.clearStencil(0)
  gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT)
  gl.useProgram(programs.fill.program)
  gl.uniform1f(uniform(gl, programs.fill, 'uScale'), perDegree / MASK_TILE)
  gl.uniform1i(uniform(gl, programs.fill, 'uCover'), 0)
  // Counted by winding, as a canvas fills: up for a triangle one way round, down for the other.
  gl.enable(gl.STENCIL_TEST)
  gl.colorMask(false, false, false, false)
  gl.stencilFunc(gl.ALWAYS, 0, 0xff)
  gl.stencilOpSeparate(gl.FRONT, gl.KEEP, gl.KEEP, gl.INCR_WRAP)
  gl.stencilOpSeparate(gl.BACK, gl.KEEP, gl.KEEP, gl.DECR_WRAP)
  for (const piece of land.pieces) {
    const mesh = landMesh(piece)
    if (mesh.box.east < west || mesh.box.west > west + side || mesh.box.bottom < top || mesh.box.top > top + side || mesh.fill.length === 0) continue
    const buffers = meshBuffers(made, mesh)
    gl.uniform2f(uniform(gl, programs.fill, 'uOffset'), mesh.origin.lon - west, mesh.origin.mercatorY - top)
    gl.bindVertexArray(buffers.fill)
    gl.drawArrays(gl.TRIANGLES, 0, buffers.fillCount)
  }
  gl.bindVertexArray(null)
  gl.colorMask(true, true, true, true)
  gl.stencilFunc(gl.NOTEQUAL, 0, 0xff)
  gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP)
  gl.uniform1i(uniform(gl, programs.fill, 'uCover'), 1)
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  gl.disable(gl.STENCIL_TEST)

  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texStorage2D(gl.TEXTURE_2D, Math.log2(MASK_TILE) + 1, gl.R8, MASK_TILE, MASK_TILE)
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
  const { gl } = made
  if (made.land) {
    gl.deleteTexture(made.land.texture)
    gl.deleteFramebuffer(made.land.framebuffer)
  }
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height)
  const framebuffer = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  made.land = { texture, framebuffer, width, height }
  return made.land
}

/**
 * Paints the terrain as the view shows it, each part over the last, and lays the result over the 2D canvas with its
 * present compositing. Nothing is drawn without WebGL, or while it is lost.
 */
export function paintSphere(context: CanvasRenderingContext2D, view: ChartView, scene: SphereScene): void {
  const made = rendererOf()
  if (!made?.programs || made.gl.isContextLost()) return
  if (scene.sea.length === 0 && !scene.land && scene.haze.length === 0 && !scene.sun) return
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

  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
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
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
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
    for (const piece of land.coastPieces) {
      const mesh = landMesh(piece)
      if (mesh.coast.length === 0) continue
      const buffers = meshBuffers(made, mesh)
      // The piece's origin from the frame's centre in double precision; its longitude the nearer way round.
      const east = ((mesh.origin.lon - frame.rotateLon + 540) % 360) - 180
      gl.uniform3f(uniform(gl, coast, 'uOrigin'), east, mesh.origin.lat, mesh.origin.lat - frame.rotateLat)
      gl.bindVertexArray(buffers.coast)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, buffers.coastCount)
    }
    gl.bindVertexArray(null)
    startProgram(sphere)
  }

  lay(scene.haze)

  if (scene.sun) {
    gl.uniform1i(uniform(gl, sphere, 'uMode'), 2)
    gl.uniform2f(uniform(gl, sphere, 'uSun'), ((scene.sun.lon - frame.rotateLon + 540) % 360) - 180, scene.sun.lat)
    quad(sphere, sphereBox)
  }

  letGo(made, scene.sea.length + (land?.pictures.length ?? 0) + scene.haze.length + scene.poles.length)
  context.save()
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.drawImage(canvas, 0, 0)
  context.restore()
}
