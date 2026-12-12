import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from '../../sim/world/extent.ts'

/**
 * The coast at GSHHG's full resolution curved through its corners for the chart, so close in it reads as a shore,
 * not as the source's straight edges and its 3-second grid (`doc/interface.md`, "The coast curved close in"). Each
 * corner is rounded by a quadratic curve from a point on the edge before it to a point on the edge after it, the
 * corner its control point, so the line keeps its direction where one curve meets the next or a straight stretch.
 * How far along each edge the curve starts is as much as it can be (half the edge, so two corners' curves meet at its
 * middle), short of moving the line more than `CURVE_CUT_METRES` off the corner or reaching more than
 * `CURVE_REACH_METRES` along it: a gentle bend is curved over its whole length, a quay's square corner only at the
 * corner, and a straight edge stays straight between its corners. Drawing only: the land mask is the source's.
 *
 * What is curved at a place depends only on the source's points within three reaches of it (`CURVE_INFLUENCE_DEGREES`,
 * `CURVE_INFLUENCE_EAST_DEGREES`), which is what lets each
 * tile, or piece of one, be curved on its own and still meet its neighbours exactly (`land.ts`).
 */

/** The furthest a curve passes from the corner it rounds, in metres. */
export const CURVE_CUT_METRES = 40
/**
 * The furthest along an edge a corner's curve reaches, in metres; less towards the poles, never more than
 * `CURVE_REACH_EAST_METRES` in a degree of longitude's worth of metres at the equator, so a tile's file reaches far
 * enough past its side for every curve near it however short its degrees of longitude (`land.ts`).
 */
export const CURVE_REACH_METRES = 230
const CURVE_REACH_EAST_METRES = 468
/** A degree of arc on the globe, in metres. */
const METRES_PER_DEGREE = 111_195
const CUT = CURVE_CUT_METRES / METRES_PER_DEGREE
const REACH = CURVE_REACH_METRES / METRES_PER_DEGREE
const REACH_EAST = CURVE_REACH_EAST_METRES / METRES_PER_DEGREE
/** How far north or south of a place, in degrees, the curve there can be changed by the points round it. */
export const CURVE_INFLUENCE_DEGREES = (3 * CURVE_REACH_METRES) / METRES_PER_DEGREE
/** How far east or west of a place, in degrees of longitude, the curve there can be changed by the points round it, at any latitude. */
export const CURVE_INFLUENCE_EAST_DEGREES = 3 * REACH_EAST
/** The most points a corner's curve is drawn with. */
const MOST_STEPS = 24

/** Whether a point lies on the chart's edge, where clipping cut the land: a corner there is not coast and stays sharp. */
function onChartEdge(x: number, y: number): boolean {
  return x === CHART_WEST || x === CHART_EAST || y === CHART_NORTH || y === CHART_SOUTH
}

/**
 * A ring curved through its corners: a flat list of longitude then latitude, closed without its first point repeated,
 * as is the ring given. `tolerance` is the furthest, in degrees of arc, the straight steps the curve is drawn in may
 * stray from the curve itself: a fraction of a pixel at the closest zoom it is drawn at.
 */
export function curveRing(ring: ArrayLike<number>, tolerance: number): number[] {
  const count = ring.length / 2
  const out: number[] = []
  if (count < 3) {
    for (let index = 0; index < ring.length; index++) out.push(ring[index] as number)
    return out
  }
  const push = (x: number, y: number): void => {
    const at = out.length
    if (at >= 2 && Math.abs((out[at - 2] as number) - x) < 1e-12 && Math.abs((out[at - 1] as number) - y) < 1e-12) return
    out.push(x, y)
  }
  for (let index = 0; index < count; index++) {
    const before = index === 0 ? count - 1 : index - 1
    const after = index === count - 1 ? 0 : index + 1
    const x = ring[index * 2] as number
    const y = ring[index * 2 + 1] as number
    if (onChartEdge(x, y)) {
      push(x, y)
      continue
    }
    const x0 = ring[before * 2] as number
    const y0 = ring[before * 2 + 1] as number
    const x1 = ring[after * 2] as number
    const y1 = ring[after * 2 + 1] as number
    // Lengths and directions on the ground near the corner: a degree of longitude is shorter than one of latitude.
    const across = Math.cos(y * (Math.PI / 180))
    const ax = (x0 - x) * across
    const ay = y0 - y
    const bx = (x1 - x) * across
    const by = y1 - y
    const lengthA = Math.hypot(ax, ay)
    const lengthB = Math.hypot(bx, by)
    if (lengthA === 0 || lengthB === 0) {
      push(x, y)
      continue
    }
    // |uA + uB|, the unit vectors along the two edges from the corner: 0 where the edges run straight on, 2 at a spike.
    const bend = Math.hypot(ax / lengthA + bx / lengthB, ay / lengthA + by / lengthB)
    const most = Math.min(REACH, REACH_EAST * across, bend > 0 ? (4 * CUT) / bend : REACH)
    const reachA = Math.min(lengthA / 2, most)
    const reachB = Math.min(lengthB / 2, most)
    // The curve's second difference, the corner's two reaches added along their edges: how far it bows from its chord.
    const bow = Math.hypot((ax / lengthA) * reachA + (bx / lengthB) * reachB, (ay / lengthA) * reachA + (by / lengthB) * reachB)
    if (bow / 4 <= tolerance) {
      push(x, y)
      continue
    }
    const fromX = x + (x0 - x) * (reachA / lengthA)
    const fromY = y + (y0 - y) * (reachA / lengthA)
    const toX = x + (x1 - x) * (reachB / lengthB)
    const toY = y + (y1 - y) * (reachB / lengthB)
    const steps = Math.min(MOST_STEPS, Math.max(1, Math.ceil(Math.sqrt(bow / (4 * tolerance)))))
    push(fromX, fromY)
    for (let step = 1; step < steps; step++) {
      const t = step / steps
      const a = (1 - t) * (1 - t)
      const b = 2 * (1 - t) * t
      const c = t * t
      push(a * fromX + b * x + c * toX, a * fromY + b * y + c * toY)
    }
    push(toX, toY)
  }
  // The last corner's curve may end where the first one's starts.
  while (out.length >= 4 && Math.abs((out[0] as number) - (out[out.length - 2] as number)) < 1e-12 && Math.abs((out[1] as number) - (out[out.length - 1] as number)) < 1e-12) out.length -= 2
  return out
}

export interface Box {
  west: number
  east: number
  south: number
  north: number
}

/** Clips a ring to one side of a line of constant longitude (axis 0) or latitude (axis 1) (Sutherland-Hodgman), as `scripts/buildLand.ts` does. */
function clipSide(ring: readonly number[], axis: 0 | 1, limit: number, keepAbove: boolean): number[] {
  const output: number[] = []
  if (ring.length === 0) return output
  let previousX = ring[ring.length - 2] as number
  let previousY = ring[ring.length - 1] as number
  let previousValue = axis === 0 ? previousX : previousY
  let previousIn = keepAbove ? previousValue >= limit : previousValue <= limit
  for (let index = 0; index < ring.length; index += 2) {
    const x = ring[index] as number
    const y = ring[index + 1] as number
    const value = axis === 0 ? x : y
    const isIn = keepAbove ? value >= limit : value <= limit
    if (isIn !== previousIn) {
      const fraction = (limit - previousValue) / (value - previousValue)
      if (axis === 0) output.push(limit, previousY + (y - previousY) * fraction)
      else output.push(previousX + (x - previousX) * fraction, limit)
    }
    if (isIn) output.push(x, y)
    previousX = x
    previousY = y
    previousValue = value
    previousIn = isIn
  }
  return output
}

/** A ring clipped to a box; fewer than three points if nothing of it is left. */
export function clipRingToBox(ring: readonly number[], box: Box): number[] {
  // A ring wholly inside needs no clipping.
  let inside = true
  for (let index = 0; index < ring.length && inside; index += 2) {
    const x = ring[index] as number
    const y = ring[index + 1] as number
    if (x < box.west || x > box.east || y < box.south || y > box.north) inside = false
  }
  if (inside) return [...ring]
  const westward = clipSide(ring, 0, box.west, true)
  const eastward = clipSide(westward, 0, box.east, false)
  const southward = clipSide(eastward, 1, box.south, true)
  return clipSide(southward, 1, box.north, false)
}
