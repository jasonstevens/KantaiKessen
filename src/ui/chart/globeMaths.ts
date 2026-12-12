import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from '../../sim/world/extent.ts'
import { type ViewFrame, chartY } from './projection.ts'

/**
 * The chart's projection worked backwards, from a point on the canvas to the place on the sphere under it, as the
 * terrain's shader does it for every pixel (`globeGl.ts`, whose GLSL is this, line for line). It is here in
 * TypeScript so it can be checked against `projection.ts` off the GPU.
 *
 * Longitudes are kept relative to the place the view is rotated to face (`ViewFrame.rotateLon`), so they stay
 * precise close in, where a whole longitude in 32-bit floats would be out by a pixel or more.
 */
const RADIANS = Math.PI / 180
/** Mercator runs to infinity at the poles; the morph clamps it here, as `projection.ts` does. */
const MERCATOR_LIMIT = 85 * RADIANS
/** Halvings of the interval the morph's inverse is found in: finer than a 32-bit float can tell. */
export const MORPH_STEPS = 24

const mercator = (phi: number): number => Math.log(Math.tan(Math.PI / 4 + phi / 2))

/** The rotated longitude and latitude (radians) under a point of the morph's raw plane, or undefined off it. */
function morphInverse(x: number, y: number, blend: number): [number, number] | undefined {
  const flat = 1 - blend
  // The ordinate depends on latitude alone, and rises with it.
  const height = (phi: number): number => flat * mercator(Math.min(MERCATOR_LIMIT, Math.max(-MERCATOR_LIMIT, phi))) + blend * Math.sin(phi)
  if (y <= height(-Math.PI / 2) || y >= height(Math.PI / 2)) return undefined
  let low = -Math.PI / 2
  let high = Math.PI / 2
  for (let step = 0; step < MORPH_STEPS; step++) {
    const middle = (low + high) / 2
    if (height(middle) < y) low = middle
    else high = middle
  }
  let phi = (low + high) / 2
  // Polished by Newton's method, which the halvings have brought close enough to converge at once.
  for (let step = 0; step < 2; step++) {
    const slope = flat * (Math.abs(phi) < MERCATOR_LIMIT ? 1 / Math.cos(phi) : 0) + blend * Math.cos(phi)
    phi -= (height(phi) - y) / slope
  }
  // The abscissa rises with longitude out to where the globe's side folds back over itself, if it does: the near
  // side is the one shown.
  const c = blend * Math.cos(phi)
  const across = (lambda: number): number => flat * lambda + c * Math.sin(lambda)
  const fold = c > flat ? Math.acos(-flat / c) : Math.PI
  const reach = Math.abs(x)
  if (reach > across(fold)) return undefined
  low = 0
  high = fold
  for (let step = 0; step < MORPH_STEPS; step++) {
    const middle = (low + high) / 2
    if (across(middle) < reach) low = middle
    else high = middle
  }
  let lambda = (low + high) / 2
  for (let step = 0; step < 2; step++) lambda -= (across(lambda) - reach) / Math.max(1e-6, flat + c * Math.cos(lambda))
  return [Math.sign(x) * lambda, phi]
}

/**
 * The place under a point of the canvas, given as its offset from the canvas's centre in CSS pixels (down positive):
 * its longitude east of the frame's `rotateLon`, from -180 to 180, its latitude, both in degrees, and its Mercator
 * ordinate (`chartY`, falling as latitude rises) less the frame's centre's, in degrees. Undefined off the globe or over
 * the horizon.
 */
export function sphereAt(frame: ViewFrame, dx: number, dy: number): { dLon: number; lat: number; dMercator: number } | undefined {
  // The point in the projection's raw plane, whose y rises northwards.
  const x = frame.centre[0] + dx / frame.k
  const y = -(frame.centre[1] + dy / frame.k)
  let lambda: number
  let phi: number
  if (frame.blend >= 1) {
    const flat = x * x + y * y
    if (flat > 1) return undefined
    phi = Math.asin(y)
    lambda = Math.atan2(x, Math.sqrt(1 - flat))
  } else if (frame.blend <= 0) {
    lambda = x
    phi = 2 * Math.atan(Math.exp(y)) - Math.PI / 2
    if (Math.abs(lambda) > Math.PI) return undefined
  } else {
    const found = morphInverse(x, y, frame.blend)
    if (!found) return undefined
    ;[lambda, phi] = found
  }
  if (frame.horizon !== undefined && Math.cos(phi) * Math.cos(lambda) < Math.cos(frame.horizon * RADIANS)) return undefined
  // Turned back from facing the frame's centre.
  const cosPhi = Math.cos(phi)
  const px = Math.cos(lambda) * cosPhi
  const py = Math.sin(lambda) * cosPhi
  const pz = Math.sin(phi)
  const turn = frame.rotateLat * RADIANS
  const dLon = Math.atan2(py, px * Math.cos(turn) - pz * Math.sin(turn))
  const sinLat = Math.max(-1, Math.min(1, pz * Math.cos(turn) + px * Math.sin(turn)))
  // How far the place is south of the frame's centre in Mercator, worked out from small quantities so it is as precise
  // close in as the offsets it is made from: 1 - px without taking one from nearly one.
  const sinCentre = Math.sin(turn)
  const fromOne = 2 * Math.sin(phi / 2) ** 2 + 2 * cosPhi * Math.sin(lambda / 2) ** 2
  const rise = pz * Math.cos(turn) - fromOne * sinCentre
  const dMercator = -Math.atanh(rise / (1 - sinLat * sinCentre)) / RADIANS
  return { dLon: dLon / RADIANS, lat: Math.asin(sinLat) / RADIANS, dMercator }
}

/**
 * A longitude east of the frame's centre made one the chart can hold: from the chart's western edge to 360 degrees
 * east of it, so the date line is no seam. Undefined where it is east of the chart.
 */
export function chartOffset(frame: ViewFrame, dLon: number): number | undefined {
  const offset = frame.rotateLon + dLon < CHART_WEST ? dLon + 360 : dLon
  return frame.rotateLon + offset > CHART_EAST ? undefined : offset
}

/**
 * Where a place falls in a picture laid on the chart: 0 to 1 across and down it. The picture's rect is in chart
 * longitude and Mercator degrees (`chartY`); its corner is taken relative to the frame's centre in double precision
 * before the shader sees it, so a place close in is read as precisely as its offsets from the centre.
 */
export function pictureAt(frame: ViewFrame, rect: { west: number; top: number; width: number; height: number }, offset: number, dMercator: number): [number, number] {
  return [(offset - (rect.west - frame.rotateLon)) / rect.width, (dMercator - (rect.top - chartY(frame.rotateLat))) / rect.height]
}

/* The night. */

/** The night side starts to darken where the sun sets, its upper edge on the horizon with refraction, in degrees below. */
export const DUSK_FROM = 0.83
/** And is fully dark where astronomical twilight ends. */
export const DUSK_TO = 18
/**
 * How much of the chart's colour full night takes away, towards `NIGHT_COLOUR`. The 48 thin circles that drew the
 * night before were each to take a 48th of 0.4, but each was rounded to whole levels of colour as it was laid, and
 * together they came to about 0.415 over the chart's colours, measured on it.
 */
export const NIGHT_DARKNESS = 0.415
/** The colour the night darkens towards, 0 to 255. */
export const NIGHT_COLOUR = [4, 10, 24] as const

/** The sun's height in degrees at a place, from the place's latitude, its longitude east of the sun's, and the sun's latitude. */
export function sunHeight(lat: number, eastOfSun: number, sunLat: number): number {
  const sin = Math.sin(lat * RADIANS) * Math.sin(sunLat * RADIANS) + Math.cos(lat * RADIANS) * Math.cos(sunLat * RADIANS) * Math.cos(eastOfSun * RADIANS)
  return Math.asin(Math.max(-1, Math.min(1, sin))) / RADIANS
}

/**
 * How dark the night lies over the chart where the sun is at a height, as the opacity of `NIGHT_COLOUR` laid over it:
 * none by day, deepening smoothly from sunset, as many thin layers each too slight to be seen would, to
 * `NIGHT_DARKNESS` at the end of astronomical twilight. The night's shader (`globeGl.ts`) does the same.
 */
export function nightDepth(sunHeightDegrees: number): number {
  const into = Math.min(1, Math.max(0, (-sunHeightDegrees - DUSK_FROM) / (DUSK_TO - DUSK_FROM)))
  return 1 - (1 - NIGHT_DARKNESS) ** into
}

/* The land's shape, as pictures of the chart in its own Mercator made on the GPU (`globeGl.ts`). */

/** A tile of the land's shape is this many texels square, with a texel's edge of its neighbours' all round. */
export const MASK_TILE = 1024
export const MASK_GUTTER = 1
const MASK_INNER = MASK_TILE - 2 * MASK_GUTTER
const MASK_TOP = chartY(CHART_NORTH)
/** The coarsest and finest levels, as powers of two texels to a degree. */
const MASK_LEVELS = { coarsest: 3, finest: 20 }

/** The level of tiles for a view showing this many of the canvas's own pixels to a degree: a texel to about a pixel. */
export function maskLevel(pixelsPerDegree: number): number {
  return Math.min(MASK_LEVELS.finest, Math.max(MASK_LEVELS.coarsest, Math.round(Math.log2(pixelsPerDegree))))
}

/** A level's tiles: the degrees (of chart longitude, and of Mercator) each covers, and how many cover the chart. */
export function maskGrid(level: number): { span: number; cols: number; rows: number } {
  const span = MASK_INNER / 2 ** level
  return { span, cols: Math.ceil((CHART_EAST - CHART_WEST) / span), rows: Math.ceil((chartY(CHART_SOUTH) - MASK_TOP) / span) }
}

/** The tile of a level a place lies in, by its chart longitude and its Mercator ordinate (`chartY`). */
export function maskTileAt(level: number, lon: number, mercatorY: number): { col: number; row: number } {
  const { span } = maskGrid(level)
  return { col: Math.floor((lon - CHART_WEST) / span), row: Math.floor((mercatorY - MASK_TOP) / span) }
}

/** Where a tile lies, in chart longitude and Mercator degrees, without its edge. */
export function maskRect(level: number, col: number, row: number): { west: number; top: number; width: number; height: number } {
  const { span } = maskGrid(level)
  return { west: CHART_WEST + col * span, top: MASK_TOP + row * span, width: span, height: span }
}
