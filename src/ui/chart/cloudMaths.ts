import type { WeatherChart } from '../../sim/chartView.ts'
import { CLOUD_KINDS as WEATHER_KINDS, type CloudKind as WeatherKind, FRONT_WIDTH, type FrontLow, coldFront } from '../../sim/world/weather.ts'

/**
 * The weather's cloud as it is drawn: how much of each place the picture covers with cloud and fog, worked out as the
 * cloud's shader does it (`cloudGl.ts`, whose GLSL is made from the pieces here, line for line). It is here in
 * TypeScript so the picture can be checked against the weather off the GPU: the simulation's figures decide where
 * cloud is and how much of the sky it covers, and the noise only decides its shape.
 *
 * Each place's cloud figure c (0 to 1) is a threshold on a noise that is spread evenly from 0 to 1: the place is
 * cloud where the noise is below c, so over an area of even cloud the share covered is c. Clear sky (c = 0) is never
 * drawn, overcast (c = 1) always is. The noise is made of three textures, each a normal score (spread as the normal
 * distribution is): smooth lumps (octaves of value noise), cells (how far a place is from the nearest of a scatter of
 * points, made even by its own distribution) and streaks (value noise drawn out along the wind). Each kind of cloud
 * adds them in its own proportions and divides by the length of its weights, so the sum is a normal score again, and
 * the normal distribution's CDF makes it even. Where a texture's detail is smaller than a few pixels it is left out
 * and the place is drawn at its expected cover instead, so the share stays c at every zoom.
 *
 * Places are in chart longitude and Mercator degrees (`chartY`, rising southwards): Mercator is conformal, so the
 * noise's shapes are round on the sphere.
 */

/** The lumps' octaves: the widest's wavelength in Mercator degrees, and how many halvings there are below it. */
export const OCTAVE_BASE = 2.4
export const OCTAVES = 8

/** The variance of one octave of the value noise below, from 0.5, found by sampling a large area. */
export const OCTAVE_VARIANCE = 0.04604
/**
 * The noise's sums are flatter than a normal distribution (fewer far from the middle), so before the CDF they are
 * scaled by this, found by sampling: the share below any threshold is then within about 0.01 of the threshold.
 */
export const NORMAL_SCALE = 0.97

/** Each texture's detail is drawn fully while it is at least this many pixels across, and left out below half of it. */
export const FINE_PIXELS = 2.6
export const PUFF_PIXELS = 6
export const RING_PIXELS = 2.4

/** Degrees between the cells of cumulus and of a deck's cracks, and across an open cell of cold air behind a front. */
export const PUFF = 0.3
export const RING = 0.8

/** How far each octave is pushed by the coarser ones, in its own cells for each unit of theirs. */
export const LATTICE_BEND = 2.2

/** The edge between cloud and clear: this much of the noise's range at least, wider as a cell nears a pixel across. */
export const EDGE = 0.03
export const EDGE_PER_PUFF = 0.5

/** How deep inside its edge cloud is at its thickest, in the noise's range. */
export const THICK_DEPTH = 0.22

/** The shapes are bent by a smooth noise this many degrees across, by up to this many degrees. */
export const WARP_SPAN = 4.8
export const WARP_DEGREES = 0.7

/** Each octave turned by its own angle and moved by its own offset, so no two line up along the grid. */
const TURNS = Array.from({ length: OCTAVES }, (_, octave) => (octave * 2.399963 + 0.4) % (2 * Math.PI))
const TURN_COS = TURNS.map(Math.cos)
const TURN_SIN = TURNS.map(Math.sin)
const shiftX = (octave: number): number => 11.3 + 37.21 * octave
const shiftY = (octave: number): number => 7.9 + 53.77 * octave

/* The noise: in TypeScript here, in GLSL in `CLOUD_MATHS_GLSL` below, the same line for line. */

/** A hash of a lattice point to 0 to 1, on 32-bit unsigned integers as the shader has them. */
export function latticeHash(x: number, y: number, seed: number): number {
  let h = (Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177)) >>> 0
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0
  h = (h ^ (h >>> 16)) >>> 0
  return h / 4294967296
}

const ease = (t: number): number => t * t * (3 - 2 * t)
const smoothstep = (from: number, to: number, value: number): number => ease(Math.min(1, Math.max(0, (value - from) / (to - from))))
const fract = (value: number): number => value - Math.floor(value)

/**
 * The noise's lattice: a texture of this many points square, repeating, four to a texel (one in each channel), each
 * a byte from the hash. The shader reads it with the GPU's own interpolation, which is much cheaper than hashing,
 * and reads the cells' points from it whole.
 */
export const NOISE_SIZE = 256
let lattice: Uint8Array | undefined

export function noiseLattice(): Uint8Array {
  if (lattice) return lattice
  lattice = new Uint8Array(NOISE_SIZE * NOISE_SIZE * 4)
  for (let y = 0; y < NOISE_SIZE; y++) for (let x = 0; x < NOISE_SIZE; x++) for (let channel = 0; channel < 4; channel++) lattice[(y * NOISE_SIZE + x) * 4 + channel] = Math.floor(latticeHash(x, y, channel + 1) * 256)
  return lattice
}

/** Where a seed reads the lattice: its channel, and how far across and down it starts. */
const seedChannel = (seed: number): number => seed & 3
const seedShift = (seed: number): [number, number] => [Math.imul(seed, 97) & (NOISE_SIZE - 1), Math.imul(seed, 181) & (NOISE_SIZE - 1)]

/** Value noise, 0 to 1, a unit across: the lattice eased between its points. */
export function valueNoise(x: number, y: number, seed: number): number {
  const [sx, sy] = seedShift(seed)
  const channel = seedChannel(seed)
  const table = noiseLattice()
  const bx = Math.floor(x)
  const by = Math.floor(y)
  const fx = ease(x - bx)
  const fy = ease(y - by)
  const x0 = (((bx + sx) % NOISE_SIZE) + NOISE_SIZE) % NOISE_SIZE
  const y0 = (((by + sy) % NOISE_SIZE) + NOISE_SIZE) % NOISE_SIZE
  const x1 = (x0 + 1) % NOISE_SIZE
  const y1 = (y0 + 1) % NOISE_SIZE
  const at = (col: number, row: number): number => ((table[(row * NOISE_SIZE + col) * 4 + channel] as number) + 0.5) / 256
  const top = at(x0, y0) + (at(x1, y0) - at(x0, y0)) * fx
  return top + (at(x0, y1) + (at(x1, y1) - at(x0, y1)) * fx - top) * fy
}

/** How much of a texture whose detail is `size` degrees across is drawn where a pixel covers `footprint` degrees. */
export function shownAt(size: number, footprint: number, pixels: number): number {
  return Math.min(1, Math.max(0, (size / (pixels * footprint)) * 2 - 1))
}

/** A normal score as a share, 0 to 1, by the hyperbolic tangent, to about a thousandth. */
export function normalCdf(z: number): number {
  return 0.5 * (1 + Math.tanh(0.7978845608 * (z + 0.044715 * z * z * z)))
}

/** A share, 0 to 1, as a normal score: the normal distribution's inverse CDF, to about a two-thousandth (Abramowitz and Stegun 26.2.23). */
export function score(u: number): number {
  const v = Math.min(0.999, Math.max(0.001, u))
  const tail = Math.min(v, 1 - v)
  const t = Math.sqrt(-2 * Math.log(tail))
  const z = t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t)
  return v < 0.5 ? -z : z
}

/**
 * Smooth lumps as a normal score: `count` octaves from `OCTAVE_BASE` degrees, the first two weaker and from the third
 * each `gain` times as strong as the last, each pushed by the two before it; and how much of their detail is shown (0 where all of it is finer than a pixel).
 */
export function fbm(x: number, y: number, footprint: number, gain: number, count: number, seed: number): { z: number; seen: number } {
  let sum = 0
  let variance = 0
  let whole = 0
  let p1 = 0
  let p2 = 0
  // The two widest octaves weaker, so the weather's own patches of cloud and clear, not the noise's, are what is seen at that size.
  let w = 0.6
  for (let octave = 0; octave < count; octave++) {
    const length = OCTAVE_BASE / 2 ** octave
    const show = shownAt(length, footprint, FINE_PIXELS)
    whole += w * w
    if (show > 0) {
      const qx = (TURN_COS[octave]! * x - TURN_SIN[octave]! * y) / length + shiftX(octave) + LATTICE_BEND * p1
      const qy = (TURN_SIN[octave]! * x + TURN_COS[octave]! * y) / length + shiftY(octave) + LATTICE_BEND * p2
      const v = valueNoise(qx, qy, seed + octave) - 0.5
      sum += w * show * v
      variance += w * w * show * show
      p2 = p1
      p1 = v
    }
    w = octave === 0 ? 0.85 : octave === 1 ? 1 : w * gain
  }
  if (variance <= 0) return { z: 0, seen: 0 }
  return { z: sum / Math.sqrt(variance * OCTAVE_VARIANCE), seen: Math.sqrt(variance / whole) }
}

/** Streaks drawn out this many times along one way, five octaves from `STREAK_BASE` degrees across. */
export const STREAK_STRETCH = 6
export const STREAK_BASE = 0.6

/** Streaks along one of the four fixed ways, as a normal score. */
export function streakOne(x: number, y: number, footprint: number, way: readonly [number, number], seed: number): number {
  const qx = (x * way[0] + y * way[1]) / STREAK_STRETCH
  const qy = -x * way[1] + y * way[0]
  let sum = 0
  let variance = 0
  let w = 1
  let last = 0
  for (let octave = 0; octave < 5; octave++) {
    const length = STREAK_BASE / 2 ** octave
    const show = shownAt(length, footprint, FINE_PIXELS)
    if (show <= 0) break
    // Each octave pushed across by the last, so the lattice's straight edges come out curved.
    const v = valueNoise(qx / length + 5.1 * octave, qy / length + 3.7 + LATTICE_BEND * last, seed + octave) - 0.5
    sum += w * show * v
    last = v
    variance += w * w * show * show
    w *= 0.8
  }
  return variance > 0 ? sum / Math.sqrt(variance * OCTAVE_VARIANCE) : 0
}

/**
 * Streaks along the wind. Turning the noise to each place's own wind would turn it about the chart's origin, far
 * away, so where the wind veers the noise would sweep round fast and draw rings; instead it is read along the two of
 * four fixed ways (east, north-east, north, north-west) either side of the wind, and the two blended by how near the
 * wind is to each, so their spread stays the noise's own.
 */
export function streak(x: number, y: number, footprint: number, along: readonly [number, number]): number {
  let angle = Math.atan2(along[1], along[0])
  if (angle < 0) angle += Math.PI
  const k = Math.min(3.999999, (angle / Math.PI) * 4)
  const first = Math.floor(k)
  const t = k - first
  const a = first * (Math.PI / 4)
  const b = (first + 1) * (Math.PI / 4)
  return ((1 - t) * streakOne(x, y, footprint, [Math.cos(a), Math.sin(a)], 60 + 7 * first) + t * streakOne(x, y, footprint, [Math.cos(b), Math.sin(b)], 60 + 7 * ((first + 1) % 4))) / Math.hypot(1 - t, t)
}

/**
 * Cells: the nearest of a scatter of points, one to each unit square of `q` (from the lattice's own bytes, the first
 * two channels or, `second`, the last two): its distance, the way to it, and a figure of its own, 0 to 1.
 */
export function cells(qx: number, qy: number, second: boolean): { d: number; wx: number; wy: number; own: number } {
  const table = noiseLattice()
  const bx = Math.floor(qx)
  const by = Math.floor(qy)
  const fx = qx - bx
  const fy = qy - by
  let best = 9
  let wx = 0
  let wy = 0
  let own = 0.5
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const at = ((((by + j) & (NOISE_SIZE - 1)) * NOISE_SIZE) + ((bx + i) & (NOISE_SIZE - 1))) * 4
      const r = (channel: number): number => (table[at + channel] as number) / 255
      const vx = i + (second ? r(2) : r(0)) - fx
      const vy = j + (second ? r(3) : r(1)) - fy
      const d = vx * vx + vy * vy
      if (d < best) {
        best = d
        wx = vx
        wy = vy
        own = second ? r(0) : r(2)
      }
    }
  }
  return { d: Math.sqrt(best), wx, wy, own }
}

/**
 * The cells' distances made even: the share of places nearer their point than each of 33 distances from 0 to 1.2
 * cells, found from the same points.
 */
export const CELL_CDF: readonly number[] = (() => {
  const counts = new Float64Array(33)
  let total = 0
  for (let sample = 0; sample < 80000; sample++) {
    const { d } = cells(latticeHash(sample, 1, 7) * 200 + 20, latticeHash(sample, 2, 7) * 200 + 20, (sample & 1) === 1)
    counts[Math.min(32, Math.ceil((d / 1.2) * 32))]!++
    total++
  }
  const table: number[] = []
  let run = 0
  for (let index = 0; index < 33; index++) {
    run += counts[index] as number
    table.push(Math.round((run / total) * 1e5) / 1e5)
  }
  return table
})()

/** A cell's distance as an even share, 0 to 1. */
export function evenly(d: number): number {
  const x = Math.min(0.9999, Math.max(0, d / 1.2)) * 32
  const index = Math.floor(x)
  return (CELL_CDF[index] as number) + ((CELL_CDF[index + 1] as number) - (CELL_CDF[index] as number)) * (x - index)
}

/**
 * A cell's score for puffs: low near its point, and lower where a smooth noise over a few cells (`size`, value noise
 * 0 to 1) is low, so puffs vary in size from place to place. The noise is smooth, not a figure for each cell, which
 * would change at the cells' straight walls and draw them.
 */
export const PUFF_SIZE_SEED = 46
export function puffScore(d: number, size: number): number {
  return (score(evenly(d)) + (1.2 * (size - 0.5)) / Math.sqrt(OCTAVE_VARIANCE)) / Math.hypot(1, 1.2)
}

/** Two layers' scores, faded one into the other as the cloud drifts (`drift`), made one again with the same spread. */
export function blendLayers(a: number, b: number, weightA: number, weightB: number): number {
  return (weightA * a + weightB * b) / Math.max(1e-6, Math.hypot(weightA, weightB))
}

/**
 * Where the edge's ramp is centred, in the noise's range, for cloud c: at c itself, but near clear and overcast moved
 * so that its mean over noise spread evenly from 0 to 1 is still exactly c, with no cloud at all for c = 0 and all
 * cloud for c = 1. (Near clear the ramp is cut by 0, and the part left has area c: (m + edge / 2)² / (2 edge) = c.)
 */
export function edgeCentre(c: number, edge: number): number {
  if (c < edge / 2) return Math.sqrt(2 * edge * Math.max(c, 0)) - edge / 2
  if (c > 1 - edge / 2) return 1 - Math.sqrt(2 * edge * Math.max(1 - c, 0)) + edge / 2
  return c
}

/** Whether cloud covers a place, 0 to 1: cloud c over noise n (even from 0 to 1), with an edge `edge` wide. Its mean over n is c. */
export function cover(c: number, n: number, edge: number): number {
  return Math.min(1, Math.max(0, (edgeCentre(c, edge) - n) / edge + 0.5))
}

/** How far inside the cloud's edge a place is, 0 at the edge to 1 at `THICK_DEPTH` in. */
export function deep(c: number, n: number, edge: number): number {
  return Math.min(1, Math.max(0, (edgeCentre(c, edge) - n) / THICK_DEPTH))
}

/** The edge's width where a pixel covers `footprint` degrees: wider as the cells near a pixel across. */
export function edgeWidth(footprint: number): number {
  return Math.min(0.9, EDGE + (EDGE_PER_PUFF * footprint) / PUFF)
}

/* The weather's grid, as the shader reads it. */

/** The weather's fields packed for the GPU, a texel to each point of the grid, row by row from the north. */
export interface CloudFields {
  /** Cloud, rain (255 where it rains), fog (255 in fog), and how thick the rain or fog is from how far one sees in it. */
  fields: Uint8Array
  /** The share of each kind of cloud: cumulus, deck, convective, cirrus, summing to 255. */
  kinds: Uint8Array
  /** The wind, east and north, in knots from 128; and the share of the cumulus that is cold air's open cells. */
  flow: Uint8Array
}

/**
 * How each kind of cloud the weather names is drawn, as shares of the four the shader draws: cumulus, a deck of low
 * cloud, heaped convective cloud and thin cirrus. A front's cloud is a deck with towers in it, showers broken cumulus
 * with some towers, a typhoon's convective cloud (drawn round its eye besides). One per line, in name order.
 */
export const KIND_SHARES: Record<WeatherKind, [number, number, number, number]> = {
  cirrus: [0, 0, 0, 1],
  clear: [1, 0, 0, 0],
  convective: [0.25, 0, 0.75, 0],
  cumulus: [1, 0, 0, 0],
  deck: [0, 1, 0, 0],
  fog: [0, 1, 0, 0],
  frontal: [0, 0.7, 0.3, 0],
  showers: [0.6, 0, 0.4, 0],
  typhoon: [0, 0.25, 0.75, 0],
}

/** The cloud's shader draws this many lows' cold fronts at most. */
export const FRONTS_DRAWN = 24

/** A low with a cold front, where it is at this moment. */
export type FrontPlace = FrontLow

/**
 * The cold fronts' bands at a place (chart longitude and latitude), as the war adds them over the rest (`coldFront`):
 * the weather's grid leaves them out, and the shader works them out at each pixel, so the line is as fine as the war's.
 */
export function frontCloud(fronts: readonly FrontPlace[], lon: number, lat: number): number {
  let clear = 1
  for (const front of fronts.slice(0, FRONTS_DRAWN)) clear *= 1 - coldFront(front, lat, lon).cloud
  return 1 - clear
}

/**
 * The fronts that may show in a view: those whose band (within four and a half spreads of the low's centre) comes
 * within the view's half-diagonal of its centre, so the shader loops over only those (its cost grows with them).
 */
export function frontsInView(fronts: readonly FrontPlace[], camera: { lat: number; lon: number; scale: number }, size: { width: number; height: number }): FrontPlace[] {
  const reach = Math.min(180, Math.hypot(size.width, size.height) / 2 / camera.scale)
  const radians = Math.PI / 180
  const near = fronts.filter(front => {
    const cos = Math.sin(front.lat * radians) * Math.sin(camera.lat * radians) + Math.cos(front.lat * radians) * Math.cos(camera.lat * radians) * Math.cos((front.lon - camera.lon) * radians)
    return Math.acos(Math.max(-1, Math.min(1, cos))) / radians < reach + 4.6 * front.size
  })
  return near.slice(0, FRONTS_DRAWN)
}

/** How a cold front's band is drawn: a deck with more heaped convection in it than a shield, so its edges are lumpy. */
export const FRONT_BAND_SHARES: [number, number, number, number] = [0, 0.45, 0.55, 0]

/** A grid's cloud and kinds with the fronts' bands added over them: the band's share of the cloud is a front's. */
export function withFront(cloud: number, kinds: readonly number[], front: number): { cloud: number; kinds: number[] } {
  const total = 1 - (1 - cloud) * (1 - front)
  const share = front > 0 ? (total - cloud) / Math.max(total, 1e-3) : 0
  return { cloud: total, kinds: kinds.map((each, kind) => each + ((FRONT_BAND_SHARES[kind] as number) - each) * share) }
}

/** Packs the weather's grid for the cloud's shader. */
export function cloudFields(weather: WeatherChart): CloudFields {
  const count = weather.cols * weather.rows
  const fields = new Uint8Array(count * 4)
  const kinds = new Uint8Array(count * 4)
  const flow = new Uint8Array(count * 4)
  for (let at = 0; at < count; at++) {
    const wet = weather.wet[at] as number
    const seeing = (weather.visibility[at] as number) / 10
    fields[at * 4] = weather.cloud[at] as number
    fields[at * 4 + 1] = wet === 1 ? 255 : 0
    fields[at * 4 + 2] = wet === 2 ? 255 : 0
    fields[at * 4 + 3] = wet ? Math.round(255 * (0.5 + 0.5 * smoothstep(6, 1, seeing))) : 0
    const shares = KIND_SHARES[WEATHER_KINDS[weather.kind[at] as number] ?? 'cumulus']
    let given = 0
    for (let kind = 0; kind < 3; kind++) {
      const share = Math.round((shares[kind] as number) * 255)
      kinds[at * 4 + kind] = share
      given += share
    }
    kinds[at * 4 + 3] = Math.max(0, 255 - given)
    const knots = weather.windKnots[at] as number
    const toward = (((weather.windFrom[at] as number) * 2 + 180) * Math.PI) / 180
    flow[at * 4] = Math.max(0, Math.min(255, Math.round(128 + knots * Math.sin(toward))))
    flow[at * 4 + 1] = Math.max(0, Math.min(255, Math.round(128 + knots * Math.cos(toward))))
    flow[at * 4 + 2] = weather.open[at] as number
    flow[at * 4 + 3] = 255
  }
  return { fields, kinds, flow }
}

/** A cubic B-spline's weights for the four points about a place a fraction t past the second. */
function splineWeights(t: number): [number, number, number, number] {
  const t2 = t * t
  const t3 = t2 * t
  return [(1 - t) ** 3 / 6, (3 * t3 - 6 * t2 + 4) / 6, (-3 * t3 + 3 * t2 + 3 * t + 1) / 6, t3 / 6]
}

/**
 * Reads a packed grid at a place in grid units (column, row) on a cubic B-spline through its sixteen nearest points,
 * as the GPU reads it (by four of its own bilinear reads): smooth in value and slope everywhere, so nothing drawn
 * from it shows the grid's squares.
 */
export function readGrid(data: Uint8Array, cols: number, rows: number, col: number, row: number, channel: number): number {
  const x = Math.min(cols - 1, Math.max(0, col))
  const y = Math.min(rows - 1, Math.max(0, row))
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const wx = splineWeights(x - x0)
  const wy = splineWeights(y - y0)
  const at = (c: number, r: number): number => (data[(Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, c))) * 4 + channel] as number) / 255
  let sum = 0
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) sum += (wx[i] as number) * (wy[j] as number) * at(x0 - 1 + i, y0 - 1 + j)
  // The weights sum to one, less rounding.
  return Math.min(1, Math.max(0, sum))
}

/**
 * The layers the detail drifts in: how far each has drifted, in seconds, how much each is shown, and their offsets.
 * The first is the layer shown; the second is the next, shown only while the first fades into it.
 */
export interface CloudDrift {
  seconds: [number, number]
  weights: [number, number]
  /** Each layer's noise is moved by its own offset, in degrees. */
  offsets: [[number, number], [number, number]]
}

/** Each layer is shown for this long, the last `DRIFT_FADE` of it fading into the next, which starts afresh. */
export const DRIFT_SECONDS = 4 * 3600
export const DRIFT_FADE = 3600

/** The layers' drift at a time of the war. Worked out in double precision, as the war's time is too large for the GPU. */
export function cloudDrift(time: number): CloudDrift {
  const layer = Math.floor(time / DRIFT_SECONDS)
  const into = time - layer * DRIFT_SECONDS
  const offset = (index: number): [number, number] => [latticeHash(index, 1, 91) * 400, latticeHash(index, 2, 91) * 400]
  // Layer k is drifted from a fade's length before its time begins.
  const fading = into - (DRIFT_SECONDS - DRIFT_FADE)
  const next = fading > 0 ? smoothstep(0, DRIFT_FADE, fading) : 0
  return { seconds: [into + DRIFT_FADE, Math.max(0, fading)], weights: [1 - next, next], offsets: [offset(layer), offset(layer + 1)] }
}

/** A knot carries the cloud this many Mercator degrees a second at a latitude, east and south. */
export function driftPerKnot(lat: number): number {
  return 1 / 3600 / 60 / Math.cos((lat * Math.PI) / 180)
}

export interface CloudPlace {
  /** Chart longitude and Mercator ordinate. */
  x: number
  y: number
  lat: number
  /** Degrees a pixel covers there. */
  footprint: number
}

export interface CloudCover {
  /** The share of the place drawn as cloud, 0 to 1. */
  cloud: number
  /** The share drawn as fog. */
  fog: number
  /** How far inside the cloud it is, 0 to 1, for its brightness. */
  depth: number
}

/** The noise's seeds: the lumps', the warp's, the cells' jitter, a storm's bands and the fog's. */
export const CLOUD_SEED = 17
export const WARP_SEED = 57
export const JITTER_SEED = 44
export const STORM_SEED = 50
export const FOG_SEED = 59

/** A tropical storm as the cloud's shader takes it. */
export interface StormPlace {
  /** Its eye in chart longitude and Mercator ordinate, and its latitude. */
  x: number
  y: number
  lat: number
  /** In nautical miles: its eye (0 for none), its strongest wind and its cloud. */
  eyeNmi: number
  maxWindNmi: number
  cloudNmi: number
  /** 1 in the north, -1 in the south. */
  hemisphere: number
}

/** The cloud's shader draws this many storms at most. */
export const STORMS_DRAWN = 8
/** How fast a storm's two arms wind: radians of turn for each e-fold out from its strongest wind. */
export const SPIRAL_TURN = 1.25

/** A storm's texture at a place: its score, how much the place is in it, its core, its eye's wall, and its fibres. */
export interface StormTexture {
  z: number
  inStorm: number
  core: number
  wall: number
  fibre: number
  /** What the eye leaves of the cloud: 0 in it. */
  clear: number
}

/**
 * A storm's arms as two spiral bands that widen outwards, streaked along the spiral, a solid core, and its eye: the
 * score that takes the place of the kinds' own within its cloud's reach. The bands only move the cloud about; how
 * much of the sky is cloud is still the weather's.
 */
export function stormTexture(x: number, y: number, lat: number, footprint: number, storms: readonly StormPlace[]): StormTexture {
  const out: StormTexture = { z: 0, inStorm: 0, core: 0, wall: 0, fibre: 0, clear: 1 }
  const cos = Math.cos((lat * Math.PI) / 180)
  for (const storm of storms.slice(0, STORMS_DRAWN)) {
    const lx = (x - storm.x) * cos * 60
    const ly = -(y - storm.y) * cos * 60
    const nmi = Math.hypot(lx, ly)
    if (nmi >= storm.cloudNmi) continue
    if (storm.eyeNmi > 0) {
      const outside = smoothstep(0.8 * storm.eyeNmi, 1.1 * storm.eyeNmi, nmi)
      out.clear = Math.min(out.clear, outside)
      out.wall = Math.max(out.wall, outside * (1 - smoothstep(1.1 * storm.eyeNmi, 2.4 * storm.eyeNmi, nmi)))
    }
    const inStorm = 1 - smoothstep(0.7 * storm.cloudNmi, storm.cloudNmi, nmi)
    if (inStorm <= out.inStorm) continue
    const turns = Math.log(Math.max(nmi, 0.4 * storm.maxWindNmi) / storm.maxWindNmi)
    const around = Math.atan2(ly, lx) * storm.hemisphere
    const spiral = around + SPIRAL_TURN * turns
    const bendy = fbm((x - storm.x) * 1.7 + 30, (y - storm.y) * 1.7 + 30, footprint, 0.6, 3, 71).z
    const arm = Math.abs(fract(spiral / Math.PI + 0.16 * bendy) * 2 - 1)
    const other = (around < 0 ? around + 2 * Math.PI : around) + SPIRAL_TURN * turns
    const blend = Math.abs(around) / Math.PI
    let sa = 0
    let sb = 0
    let sw = 1
    let sv = 0
    for (let octave = 0; octave < 3; octave++) {
      const f = 2 ** octave
      sa += sw * (valueNoise(spiral * 6.4 * f + 17, turns * 2.2 * f + 17, STORM_SEED + octave) - 0.5)
      sb += sw * (valueNoise(other * 6.4 * f + 17, turns * 2.2 * f + 17, STORM_SEED + octave) - 0.5)
      sv += sw * sw
      sw *= 0.7
    }
    const fibre = ((1 - blend) * sa + blend * sb) / Math.hypot(1 - blend, blend) / Math.sqrt(sv * OCTAVE_VARIANCE)
    const core = 1 - smoothstep(2.5 * storm.maxWindNmi, 7 * storm.maxWindNmi, nmi)
    const armShare = 1 - 0.9 * core
    out.z = (0.75 * armShare * score(arm) + 0.7 * fibre) / Math.hypot(0.75 * armShare, 0.7)
    out.inStorm = inStorm
    out.core = core
    out.fibre = fibre
  }
  return out
}

/** The textures of one drifting layer at a place. */
export interface LayerTextures {
  zf: number
  seenF: number
  zp: number
  zr: number
  zs: number
}

/** What a place's weather asks of the textures: which are needed. */
interface Wanted {
  puffs: boolean
  rings: boolean
  streaks: boolean
}

/** One layer's textures at a place, drifted `seconds` on the wind from where it started, and moved by its offset. */
export function layerTextures(x: number, y: number, footprint: number, wind: readonly [number, number], perKnot: number, seconds: number, offset: readonly [number, number], along: readonly [number, number], wanted: Wanted): LayerTextures {
  const px = x - wind[0] * perKnot * seconds + offset[0]
  const py = y + wind[1] * perKnot * seconds + offset[1]
  const wx = px + (valueNoise(px / WARP_SPAN + 3.1, py / WARP_SPAN + 7.7, WARP_SEED) - 0.5) * 2 * WARP_DEGREES
  const wy = py + (valueNoise(px / WARP_SPAN + 11.9, py / WARP_SPAN + 5.3, WARP_SEED + 1) - 0.5) * 2 * WARP_DEGREES
  const lumps = fbm(wx, wy, footprint, 0.72, OCTAVES, CLOUD_SEED)
  const jx = (valueNoise(px / 0.7 + 1.7, py / 0.7 + 1.7, JITTER_SEED) - 0.5) * 0.5
  const jy = (valueNoise(px / 0.7 + 8.2, py / 0.7 + 8.2, JITTER_SEED + 1) - 0.5) * 0.5
  let zp = 0
  if (wanted.puffs) {
    const qx = (wx + jx) / PUFF
    const qy = (wy + jy) / PUFF
    zp = puffScore(cells(qx, qy, false).d, valueNoise(qx * 0.5 + 3.3, qy * 0.5 + 3.3, PUFF_SIZE_SEED))
  }
  let zr = 0
  if (wanted.rings) zr = -score(evenly(cells((wx + 2 * jx) / RING, (wy + 2 * jy) / RING, true).d))
  const zs = wanted.streaks ? streak(wx, wy, footprint, along) : 0
  return { zf: lumps.z, seenF: lumps.seen, zp, zr, zs }
}

/** Each kind's score from the textures, and how much of its detail is shown. */
export function kindScores(t: LayerTextures, seenP: number, seenR: number): { cumulus: number; rings: number; deck: number; towers: number; cirrus: number } {
  return {
    cumulus: (0.75 * seenP * t.zp + 0.8 * t.zf) / Math.hypot(0.75 * seenP, 0.8),
    rings: (0.95 * seenR * t.zr + 0.4 * t.zf) / Math.hypot(0.95 * seenR, 0.4),
    deck: (0.6 * seenP * t.zp + 0.6 * t.zf + 0.45 * t.zs) / Math.hypot(0.6 * seenP, 0.6, 0.45),
    towers: (t.zf + 0.3 * seenP * t.zp) / Math.hypot(1, 0.3 * seenP),
    cirrus: (t.zs + 0.6 * t.zf) / Math.hypot(1, 0.6),
  }
}

/** A kind's cover and depth at a place: its score taken over by the storm's within its reach. */
export function kindCover(c: number, z: number, storm: StormTexture, seen: number, edge: number): [number, number] {
  const n = normalCdf(((z * (1 - storm.inStorm) + storm.z * storm.inStorm) / Math.hypot(1 - storm.inStorm, storm.inStorm)) * NORMAL_SCALE)
  const shown = Math.max(seen, storm.inStorm)
  return [c + (cover(c, n, edge + (Math.max(edge, 0.16) - edge) * storm.inStorm) - c) * shown, c + (deep(c, n, edge) - c) * shown]
}

/**
 * What the picture draws at a place for a weather grid read there: the cloud's cover by kind and the fog's. The
 * shader's main (`cloudGl.ts`) is this.
 */
export function coverAt(given: { cloud: number; fog: number; kinds: readonly number[]; wind: readonly [number, number]; open?: number; front?: number }, at: CloudPlace, drift: CloudDrift, storms: readonly StormPlace[] = []): CloudCover {
  const storm = stormTexture(at.x, at.y, at.lat, at.footprint, storms)
  const fronted = withFront(given.cloud, given.kinds, given.front ?? 0)
  const c = fronted.cloud * storm.clear
  const open = given.open ?? 0
  const [kc, kd, kt, ka] = fronted.kinds as [number, number, number, number]
  const share = { cumulus: kc * (1 - open), rings: kc * open, deck: kd, towers: kt, cirrus: ka }
  const edge = edgeWidth(at.footprint)
  const perKnot = driftPerKnot(at.lat)
  const speed = Math.hypot(given.wind[0], given.wind[1])
  const along: [number, number] = speed > 0.5 ? [given.wind[0] / speed, -given.wind[1] / speed] : [1, 0]
  const seenP = shownAt(PUFF, at.footprint, PUFF_PIXELS)
  const seenR = shownAt(RING, at.footprint, RING_PIXELS)
  const wanted = { puffs: seenP > 0 && share.cumulus + share.deck + share.towers > 0.004, rings: seenR > 0 && share.rings > 0.004, streaks: share.deck + share.cirrus > 0.004 }
  const [wa, wb] = drift.weights
  const a = layerTextures(at.x, at.y, at.footprint, given.wind, perKnot, drift.seconds[0], drift.offsets[0], along, wanted)
  const b = wb > 0 ? layerTextures(at.x, at.y, at.footprint, given.wind, perKnot, drift.seconds[1], drift.offsets[1], along, wanted) : a
  const mixed: LayerTextures = { zf: blendLayers(a.zf, b.zf, wa, wb), seenF: a.seenF, zp: blendLayers(a.zp, b.zp, wa, wb), zr: blendLayers(a.zr, b.zr, wa, wb), zs: blendLayers(a.zs, b.zs, wa, wb) }
  const scores = kindScores(mixed, seenP, seenR)
  const seen = { cumulus: Math.max(seenP, a.seenF), rings: Math.max(seenR, a.seenF), deck: a.seenF, towers: a.seenF, cirrus: a.seenF }
  let cloud = 0
  let depth = 0
  for (const kind of ['cumulus', 'rings', 'deck', 'towers'] as const) {
    if (share[kind] <= 0.004) continue
    const [each, inside] = kindCover(c, scores[kind], storm, seen[kind], edge)
    cloud += share[kind] * each
    depth += share[kind] * inside
  }
  if (share.cirrus > 0.004) {
    cloud += share.cirrus * kindCover(c, scores.cirrus, storm, seen.cirrus, Math.min(0.9, edge * 2.5))[0]
    depth += share.cirrus * 0.35 * c
  }
  let fog = 0
  if (given.fog > 0) {
    const fa = fbm(at.x - given.wind[0] * perKnot * drift.seconds[0] + drift.offsets[0][0] + 50, at.y + given.wind[1] * perKnot * drift.seconds[0] + drift.offsets[0][1] + 50, at.footprint, 0.5, 5, FOG_SEED)
    const fb = wb > 0 ? fbm(at.x - given.wind[0] * perKnot * drift.seconds[1] + drift.offsets[1][0] + 50, at.y + given.wind[1] * perKnot * drift.seconds[1] + drift.offsets[1][1] + 50, at.footprint, 0.5, 5, FOG_SEED) : fa
    const n = normalCdf(blendLayers(fa.z, fb.z, wa, wb) * NORMAL_SCALE)
    fog = given.fog + (cover(given.fog, n, Math.min(0.9, edge * 3 + 0.2)) - given.fog) * fa.seen
  }
  return { cloud, fog, depth }
}

/** Reads the packed weather at a place (chart longitude and latitude) for `coverAt`: every field at the one place. */
export function readAt(packed: CloudFields, weather: Pick<WeatherChart, 'west' | 'north' | 'step' | 'cols' | 'rows'>, lon: number, lat: number): { cloud: number; fog: number; rain: number; kinds: number[]; wind: [number, number]; open: number } {
  const col = (lon - weather.west) / weather.step
  const row = (weather.north - lat) / weather.step
  const read = (data: Uint8Array, channel: number): number => readGrid(data, weather.cols, weather.rows, col, row, channel)
  return {
    cloud: read(packed.fields, 0),
    fog: read(packed.fields, 2),
    rain: read(packed.fields, 1),
    kinds: [0, 1, 2, 3].map(channel => read(packed.kinds, channel)),
    wind: [read(packed.flow, 0) * 255 - 128, read(packed.flow, 1) * 255 - 128],
    open: read(packed.flow, 2),
  }
}

/* How the cloud is shown. */

/**
 * Thick cloud is at most this opaque, zoomed out (the user's call for the brief of 13 December 2026, easy to change:
 * thick cloud nearly opaque, as it is seen from orbit; it was 0.7). Thin edges stay see-through.
 */
export const CLOUD_OPACITY = 0.94

/**
 * How much of the cloud's opacity is kept at a zoom (pixels to a degree): all of it zoomed out, less and less closer
 * in, so ships and coast read clearly under a hint of cloud.
 */
export function cloudThinning(scale: number): number {
  const steps: [number, number][] = [[12, 1], [60, 0.7], [300, 0.42], [1500, 0.26], [20000, 0.18]]
  if (scale <= steps[0]![0]) return 1
  for (let index = 1; index < steps.length; index++) {
    const [to, value] = steps[index] as [number, number]
    const [from, before] = steps[index - 1] as [number, number]
    if (scale <= to) return before + (value - before) * (Math.log(scale / from) / Math.log(to / from))
  }
  return steps.at(-1)![1]
}

/* The same in GLSL, for `cloudGl.ts`. */

const float = (value: number): string => (Number.isInteger(value) ? `${value}.0` : String(value))
const vecOf = (values: readonly number[]): string => `float[${values.length}](${values.map(float).join(', ')})`

export const CLOUD_MATHS_GLSL = `
const int OCTAVES = ${OCTAVES};
const float OCTAVE_BASE = ${float(OCTAVE_BASE)};
const float OCTAVE_VARIANCE = ${float(OCTAVE_VARIANCE)};
const float NORMAL_SCALE = ${float(NORMAL_SCALE)};
const float FINE_PIXELS = ${float(FINE_PIXELS)};
const float PUFF_PIXELS = ${float(PUFF_PIXELS)};
const float RING_PIXELS = ${float(RING_PIXELS)};
const float PUFF = ${float(PUFF)};
const float RING = ${float(RING)};
const float LATTICE_BEND = ${float(LATTICE_BEND)};
const float EDGE = ${float(EDGE)};
const float EDGE_PER_PUFF = ${float(EDGE_PER_PUFF)};
const float THICK_DEPTH = ${float(THICK_DEPTH)};
const float WARP_SPAN = ${float(WARP_SPAN)};
const float WARP_DEGREES = ${float(WARP_DEGREES)};
const float STREAK_STRETCH = ${float(STREAK_STRETCH)};
const float STREAK_BASE = ${float(STREAK_BASE)};
const int CLOUD_SEED = ${CLOUD_SEED};
const int WARP_SEED = ${WARP_SEED};
const int JITTER_SEED = ${JITTER_SEED};
const int STORM_SEED = ${STORM_SEED};
const int FOG_SEED = ${FOG_SEED};
const int STORMS_DRAWN = ${STORMS_DRAWN};
const int FRONTS_DRAWN = ${FRONTS_DRAWN};
const float FRONT_WIDTH = ${float(FRONT_WIDTH)};
const vec4 FRONTAL_SHARES = vec4(${FRONT_BAND_SHARES.map(float).join(', ')});
const float SPIRAL_TURN = ${float(SPIRAL_TURN)};
const float CLOUD_OPACITY = ${float(CLOUD_OPACITY)};
const float TURN_COS[OCTAVES] = ${vecOf(TURN_COS)};
const float TURN_SIN[OCTAVES] = ${vecOf(TURN_SIN)};
const float CELL_CDF[33] = ${vecOf(CELL_CDF)};

uniform sampler2D uNoise;

float valueNoise(vec2 p, int seed) {
  vec2 base = floor(p);
  vec2 f = p - base;
  f = f * f * (3.0 - 2.0 * f);
  vec2 shift = vec2(float((seed * 97) & ${NOISE_SIZE - 1}), float((seed * 181) & ${NOISE_SIZE - 1}));
  vec2 at = mod(base + shift, ${float(NOISE_SIZE)});
  // The lattice's bytes are read as (byte + 0.5) / 256 by the GPU's own normalising, as in TypeScript.
  return texture(uNoise, (at + 0.5 + f) / ${float(NOISE_SIZE)})[seed & 3] * 255.0 / 256.0 + 0.5 / 256.0;
}

float shownAt(float size, float footprint, float pixels) { return clamp(size / (pixels * footprint) * 2.0 - 1.0, 0.0, 1.0); }

float normalCdf(float z) { return 0.5 * (1.0 + tanh(0.7978845608 * (z + 0.044715 * z * z * z))); }

float score(float u) {
  float v = clamp(u, 0.001, 0.999);
  float t = sqrt(-2.0 * log(min(v, 1.0 - v)));
  float z = t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1.0 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t);
  return v < 0.5 ? -z : z;
}

// Smooth lumps as a normal score, and how much of their detail is shown: cloudMaths.ts's fbm.
vec2 fbm(vec2 p, float footprint, float gain, int count, int seed) {
  float sum = 0.0;
  float variance = 0.0;
  float whole = 0.0;
  float p1 = 0.0;
  float p2 = 0.0;
  float w = 0.6;
  for (int octave = 0; octave < OCTAVES; octave++) {
    if (octave >= count) break;
    float len = OCTAVE_BASE / exp2(float(octave));
    float show = shownAt(len, footprint, FINE_PIXELS);
    whole += w * w;
    if (show > 0.0) {
      vec2 q = vec2(TURN_COS[octave] * p.x - TURN_SIN[octave] * p.y, TURN_SIN[octave] * p.x + TURN_COS[octave] * p.y) / len + vec2(11.3 + 37.21 * float(octave), 7.9 + 53.77 * float(octave)) + LATTICE_BEND * vec2(p1, p2);
      float v = valueNoise(q, seed + octave) - 0.5;
      sum += w * show * v;
      variance += w * w * show * show;
      p2 = p1;
      p1 = v;
    }
    w = octave == 0 ? 0.85 : octave == 1 ? 1.0 : w * gain;
  }
  if (variance <= 0.0) return vec2(0.0);
  return vec2(sum / sqrt(variance * OCTAVE_VARIANCE), sqrt(variance / whole));
}

float streakOne(vec2 p, float footprint, vec2 way, int seed) {
  vec2 q = vec2(dot(p, way) / STREAK_STRETCH, -p.x * way.y + p.y * way.x);
  float sum = 0.0;
  float variance = 0.0;
  float w = 1.0;
  float last = 0.0;
  for (int octave = 0; octave < 5; octave++) {
    float len = STREAK_BASE / exp2(float(octave));
    float show = shownAt(len, footprint, FINE_PIXELS);
    if (show <= 0.0) break;
    float v = valueNoise(q / len + vec2(5.1 * float(octave), 3.7 + LATTICE_BEND * last), seed + octave) - 0.5;
    sum += w * show * v;
    last = v;
    variance += w * w * show * show;
    w *= 0.8;
  }
  return variance > 0.0 ? sum / sqrt(variance * OCTAVE_VARIANCE) : 0.0;
}

// Streaks along the two of four fixed ways either side of the wind, blended: cloudMaths.ts's streak.
float streak(vec2 p, float footprint, vec2 along) {
  float angle = atan(along.y, along.x);
  if (angle < 0.0) angle += 3.14159265;
  float k = min(3.999999, angle / 3.14159265 * 4.0);
  int first = int(floor(k));
  float t = k - float(first);
  float a = float(first) * 0.78539816;
  float b = float(first + 1) * 0.78539816;
  return ((1.0 - t) * streakOne(p, footprint, vec2(cos(a), sin(a)), 60 + 7 * first) + t * streakOne(p, footprint, vec2(cos(b), sin(b)), 60 + 7 * ((first + 1) % 4))) / length(vec2(1.0 - t, t));
}

// Cells: the nearest of one scattered point to each unit square; its distance, the way to it and its own figure.
vec4 cells(vec2 q, bool second) {
  vec2 b = floor(q);
  vec2 f = q - b;
  float best = 9.0;
  vec2 way = vec2(0.0);
  float own = 0.5;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec4 r = texelFetch(uNoise, (ivec2(b) + ivec2(i, j)) & ${NOISE_SIZE - 1}, 0);
      vec2 v = vec2(float(i), float(j)) + (second ? r.ba : r.rg) - f;
      float d = dot(v, v);
      if (d < best) {
        best = d;
        way = v;
        own = second ? r.r : r.b;
      }
    }
  }
  return vec4(sqrt(best), way, own);
}

float evenly(float d) {
  float x = clamp(d / 1.2, 0.0, 0.9999) * 32.0;
  int index = int(floor(x));
  return mix(CELL_CDF[index], CELL_CDF[index + 1], x - float(index));
}

const int PUFF_SIZE_SEED = ${PUFF_SIZE_SEED};
float puffScore(float d, float size) { return (score(evenly(d)) + 1.2 * (size - 0.5) / sqrt(OCTAVE_VARIANCE)) / length(vec2(1.0, 1.2)); }

float blendLayers(float a, float b, vec2 weights) { return (weights.x * a + weights.y * b) / max(1e-6, length(weights)); }

float edgeCentre(float c, float edge) {
  if (c < edge / 2.0) return sqrt(2.0 * edge * max(c, 0.0)) - edge / 2.0;
  if (c > 1.0 - edge / 2.0) return 1.0 - sqrt(2.0 * edge * max(1.0 - c, 0.0)) + edge / 2.0;
  return c;
}

float cover(float c, float n, float edge) { return clamp((edgeCentre(c, edge) - n) / edge + 0.5, 0.0, 1.0); }

float deep(float c, float n, float edge) { return clamp((edgeCentre(c, edge) - n) / THICK_DEPTH, 0.0, 1.0); }

float edgeWidth(float footprint) { return min(0.9, EDGE + EDGE_PER_PUFF * footprint / PUFF); }
`
