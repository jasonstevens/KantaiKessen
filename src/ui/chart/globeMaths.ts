import { CHART_EAST, CHART_WEST } from '../../sim/world/extent.ts'
import type { ViewFrame } from './projection.ts'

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
 * its longitude east of the frame's `rotateLon`, from -180 to 180, and its latitude, both in degrees. Undefined off
 * the globe or over the horizon.
 */
export function sphereAt(frame: ViewFrame, dx: number, dy: number): { dLon: number; lat: number } | undefined {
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
  const delta = -frame.rotateLat * RADIANS
  const dLon = Math.atan2(py, px * Math.cos(delta) + pz * Math.sin(delta))
  const lat = Math.asin(Math.max(-1, Math.min(1, pz * Math.cos(delta) - px * Math.sin(delta))))
  return { dLon: dLon / RADIANS, lat: lat / RADIANS }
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
 * longitude and Mercator degrees (`chartY`); its western edge is taken relative to the frame's centre in double
 * precision before the shader sees it.
 */
export function pictureAt(frame: ViewFrame, rect: { west: number; top: number; width: number; height: number }, offset: number, mercatorY: number): [number, number] {
  return [(offset - (rect.west - frame.rotateLon)) / rect.width, (mercatorY - rect.top) / rect.height]
}
