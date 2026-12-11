import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from '../../sim/world/extent.ts'
import { MORPH_STEPS } from './globeMaths.ts'
import { type ChartView, viewFrame } from './projection.ts'

/**
 * The pictures laid on the sphere (the relief of land and sea, and the weather's haze) on the globe and through the
 * morph, drawn by WebGL at the canvas's full resolution on every frame. WebGL is a requirement of the game: there is
 * no other way to draw them.
 *
 * Each picture is in the chart's own Mercator. A fragment shader works out, for every pixel, the place under it
 * (`globeMaths.ts`, which it follows line for line) and reads the picture there. The result is laid on the chart's 2D
 * canvas where the picture belongs in its order, so the land's relief still goes through the shape of the land and
 * the night still falls over relief and haze alike.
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
  box?: { left: number; top: number; right: number; bottom: number }
}

const VERTEX = `#version 300 es
uniform vec4 uQuad;
uniform vec2 uSize;
void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vec2 at = mix(uQuad.xy, uQuad.zw, corner);
  gl_Position = vec4(at.x / uSize.x * 2.0 - 1.0, 1.0 - at.y / uSize.y * 2.0, 0.0, 1.0);
}`

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uRatio;
uniform float uK;
uniform vec2 uCentre;
uniform float uBlend;
uniform float uCosHorizon;
uniform vec2 uTurn;
uniform vec2 uChart;
uniform vec2 uLatitudes;
uniform vec4 uRect;
uniform vec4 uInner;
uniform bool uChartOnly;
uniform sampler2D uPicture;
out vec4 colour;

const float PI = 3.14159265358979;
const float RADIANS = PI / 180.0;
const float MERCATOR_LIMIT = 85.0 * RADIANS;

float mercator(float phi) { return log(tan(PI / 4.0 + phi / 2.0)); }
float height(float phi) { return (1.0 - uBlend) * mercator(clamp(phi, -MERCATOR_LIMIT, MERCATOR_LIMIT)) + uBlend * sin(phi); }

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uRatio;
  vec2 css = uSize / uRatio;
  float x = uCentre.x + (pixel.x - css.x / 2.0) / uK;
  float y = -(uCentre.y + (pixel.y - css.y / 2.0) / uK);
  float lambda;
  float phi;
  if (uBlend >= 1.0) {
    float flat2 = x * x + y * y;
    if (flat2 > 1.0) discard;
    phi = asin(y);
    lambda = atan(x, sqrt(1.0 - flat2));
  } else {
    float flat1 = 1.0 - uBlend;
    if (y <= height(-PI / 2.0) || y >= height(PI / 2.0)) discard;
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
    if (reach > flat1 * fold + c * sin(fold)) discard;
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
  if (cos(phi) * cos(lambda) < uCosHorizon) discard;
  float cosPhi = cos(phi);
  vec3 p = vec3(cos(lambda) * cosPhi, sin(lambda) * cosPhi, sin(phi));
  float dLon = atan(p.y, p.x * uTurn.x + p.z * uTurn.y) / RADIANS;
  float sinLat = clamp(p.z * uTurn.x - p.x * uTurn.y, -1.0, 1.0);
  float lat = asin(sinLat) / RADIANS;
  // East of the frame's centre, within the chart's run of longitude, so the date line is no seam.
  float offset = dLon < uChart.x ? dLon + 360.0 : dLon;
  float mercatorY = -0.5 * log((1.0 + sinLat) / (1.0 - sinLat)) / RADIANS;
  if (uChartOnly && (offset > uChart.y || lat < uLatitudes.x || lat > uLatitudes.y)) discard;
  vec2 at = vec2((offset - uRect.x) / uRect.z, (mercatorY - uRect.y) / uRect.w);
  if (!uChartOnly && (at.x < 0.0 || at.y < 0.0 || at.x > 1.0 || at.y > 1.0)) discard;
  colour = texture(uPicture, uInner.xy + at * uInner.zw);
}`

const UNIFORMS = ['uQuad', 'uSize', 'uRatio', 'uK', 'uCentre', 'uBlend', 'uCosHorizon', 'uTurn', 'uChart', 'uLatitudes', 'uRect', 'uInner', 'uChartOnly', 'uPicture'] as const
type Uniform = (typeof UNIFORMS)[number]

/** Pictures kept on the GPU; the least lately drawn go first. */
const TEXTURES_KEPT = 320

interface Renderer {
  canvas: HTMLCanvasElement
  gl: WebGL2RenderingContext
  program: WebGLProgram | undefined
  uniforms: Record<Uniform, WebGLUniformLocation | null>
  textures: Map<HTMLImageElement | HTMLCanvasElement, { texture: WebGLTexture; version: string }>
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

function link(made: Renderer): void {
  const { gl } = made
  const program = gl.createProgram()
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`The terrain's shader did not link: ${gl.getProgramInfoLog(program)}`)
  made.program = program
  for (const name of UNIFORMS) made.uniforms[name] = gl.getUniformLocation(program, name)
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
  const made: Renderer = { canvas, gl, program: undefined, uniforms: Object.fromEntries(UNIFORMS.map(name => [name, null])) as Renderer['uniforms'], textures: new Map() }
  try {
    link(made)
  } catch (error) {
    console.error(error)
    missing = true
    return undefined
  }
  canvas.addEventListener('webglcontextlost', event => {
    // Asked to be given back, and until then nothing is drawn.
    event.preventDefault()
    made.program = undefined
    made.textures.clear()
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

function letGo(made: Renderer, drawn: number): void {
  // The pictures just drawn are the last in the map, so only older ones go.
  for (const [source, kept] of made.textures) {
    if (made.textures.size <= Math.max(TEXTURES_KEPT, drawn)) break
    made.gl.deleteTexture(kept.texture)
    made.textures.delete(source)
  }
}

/**
 * Lays pictures on the sphere as the view shows it (on the globe or mid-morph), one over the other in the order
 * given, and the result over the 2D canvas with its present compositing. Nothing is drawn without WebGL, or while it
 * is lost.
 */
export function layOnSphere(context: CanvasRenderingContext2D, view: ChartView, pictures: readonly SpherePicture[]): void {
  const made = rendererOf()
  if (!made?.program || made.gl.isContextLost() || pictures.length === 0) return
  const { gl, canvas, uniforms } = made
  const width = context.canvas.width
  const height = context.canvas.height
  // Sized only when it changes: setting a canvas's size makes it anew.
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  gl.viewport(0, 0, width, height)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.useProgram(made.program)
  const frame = viewFrame(view)
  const delta = -frame.rotateLat * (Math.PI / 180)
  gl.uniform2f(uniforms.uSize, width, height)
  gl.uniform1f(uniforms.uRatio, width / view.size.width)
  gl.uniform1f(uniforms.uK, frame.k)
  gl.uniform2f(uniforms.uCentre, frame.centre[0], frame.centre[1])
  gl.uniform1f(uniforms.uBlend, frame.blend)
  gl.uniform1f(uniforms.uCosHorizon, frame.horizon === undefined ? -2 : Math.cos(frame.horizon * (Math.PI / 180)))
  gl.uniform2f(uniforms.uTurn, Math.cos(delta), Math.sin(delta))
  gl.uniform2f(uniforms.uChart, CHART_WEST - frame.rotateLon, CHART_EAST - frame.rotateLon)
  gl.uniform2f(uniforms.uLatitudes, CHART_SOUTH, CHART_NORTH)
  gl.uniform1i(uniforms.uPicture, 0)
  gl.activeTexture(gl.TEXTURE0)
  const ratio = width / view.size.width
  for (const picture of pictures) {
    textureOf(made, picture)
    const { rect } = picture
    // The picture's western edge relative to the frame's centre, worked out here in double precision.
    gl.uniform4f(uniforms.uRect, rect.west - frame.rotateLon, rect.top, rect.width, rect.height)
    const sourceWidth = picture.source instanceof HTMLImageElement ? picture.source.naturalWidth : picture.source.width
    const sourceHeight = picture.source instanceof HTMLImageElement ? picture.source.naturalHeight : picture.source.height
    const inner = picture.inner ?? { x: 0, y: 0, width: sourceWidth, height: sourceHeight }
    gl.uniform4f(uniforms.uInner, inner.x / sourceWidth, inner.y / sourceHeight, inner.width / sourceWidth, inner.height / sourceHeight)
    gl.uniform1i(uniforms.uChartOnly, picture.chartOnly ? 1 : 0)
    const box = picture.box ?? { left: 0, top: 0, right: view.size.width, bottom: view.size.height }
    gl.uniform4f(uniforms.uQuad, Math.max(0, box.left * ratio), Math.max(0, box.top * ratio), Math.min(width, box.right * ratio), Math.min(height, box.bottom * ratio))
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  letGo(made, pictures.length)
  context.save()
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.drawImage(canvas, 0, 0)
  context.restore()
}
