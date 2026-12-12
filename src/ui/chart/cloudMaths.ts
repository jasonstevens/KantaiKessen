import type { WeatherChart } from '../../sim/chartView.ts'
import { CLOUD_KINDS as WEATHER_KINDS, type CloudKind as WeatherKind } from '../../sim/world/weather.ts'

/**
 * The weather's cloud as it is drawn: how much of each place the picture covers with cloud and fog, worked out as the
 * cloud's shader does it (`cloudGl.ts`, whose GLSL is made from the pieces here, line for line). It is here in
 * TypeScript so the picture can be checked against the weather off the GPU: the simulation's figures decide where
 * cloud is and how much of the sky it covers, and the noise only decides its shape.
 *
 * Each place's cloud figure c (0 to 1) is a threshold on a noise that is spread evenly from 0 to 1: the place is
 * cloud where the noise is below c, so over an area of even cloud the share covered is c. Clear sky (c = 0) is never
 * drawn, overcast (c = 1) always is. The noise is a sum of octaves of value noise, made even by the normal
 * distribution's CDF; where its finer octaves are smaller than a pixel they are left out and the place is drawn at
 * its expected cover instead, so the share stays c at every zoom.
 *
 * Places are in chart longitude and Mercator degrees (`chartY`, rising southwards): Mercator is conformal, so the
 * noise's shapes are round on the sphere.
 */

/** The octaves' wavelengths, in Mercator degrees: the first and how many halvings there are below it. */
export const OCTAVE_BASE = 2.4
export const OCTAVES = 9

/** The variance of one octave of the value noise below, from 0.5, found by sampling a large area. */
export const OCTAVE_VARIANCE = 0.04604
/**
 * The noise's sums are flatter than a normal distribution (fewer far from the middle), so before the CDF they are
 * scaled by this, found by sampling: the share below any threshold is then within about 0.01 of the threshold.
 */
export const NORMAL_SCALE = 0.97

/**
 * How each kind of cloud weights the octaves, from the widest: a deck smooth and wide, the trade cumulus small and
 * many, convective cloud between, cirrus wide and drawn out along the wind (`CIRRUS_STRETCH`). Fog is smooth.
 */
export const KIND_WEIGHTS = {
  cumulus: [0.3, 0.55, 0.85, 1, 0.55, 0.3, 0.16, 0.09, 0.05],
  deck: [0.45, 1, 0.5, 0.26, 0.14, 0.08, 0.045, 0.025, 0.015],
  convective: [0.4, 0.9, 1, 0.5, 0.27, 0.15, 0.08, 0.045, 0.025],
  cirrus: [0.6, 1, 0.55, 0.3, 0.17, 0.1, 0.055, 0.03, 0.02],
  fog: [0.2, 0.6, 1, 0.45, 0.2, 0.09, 0.04, 0.02, 0.01],
} as const

export type CloudKind = 'cumulus' | 'deck' | 'convective' | 'cirrus'
export const CLOUD_KINDS: readonly CloudKind[] = ['cumulus', 'deck', 'convective', 'cirrus']

/** Cirrus is drawn out along the wind this many times as long as it is wide. */
export const CIRRUS_STRETCH = 3

/** The shapes are bent by a smooth noise this many degrees across, by up to this many degrees. */
export const WARP_SPAN = 4.8
export const WARP_DEGREES = 0.7

/** An octave is drawn fully while its wavelength is at least this many pixels, and left out below half of it. */
export const OCTAVE_PIXELS = 8

/** How far each octave is pushed by the coarser ones, in its own cells for each unit of theirs. */
export const LATTICE_BEND = 2.2

/** The edge between cloud and clear: this much of the noise's range at least, wider where the noise changes fast across a pixel. */
export const EDGE = 0.1
const EDGE_PER_PIXEL = 1.6

/** How deep inside its edge cloud is at its thickest, in the noise's range. */
export const THICK_DEPTH = 0.3

/** Each octave turned by its own angle and moved by its own offset, so no two line up along the grid. */
const TURNS = Array.from({ length: OCTAVES }, (_, octave) => (octave * 2.399963 + 0.4) % (2 * Math.PI))
const SHIFTS = Array.from({ length: OCTAVES }, (_, octave) => [((octave * 37.21) % 97) + 11.3, ((octave * 53.77) % 89) + 7.9] as const)

/* The noise: in TypeScript here, in GLSL in `CLOUD_NOISE_GLSL` below, the same line for line. */

/** A hash of a lattice point to 0 to 1, on 32-bit unsigned integers as the shader has them. */
export function latticeHash(x: number, y: number, seed: number): number {
  let h = (Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177)) >>> 0
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0
  h = (h ^ (h >>> 16)) >>> 0
  return h / 4294967296
}

const ease = (t: number): number => t * t * (3 - 2 * t)

/**
 * The noise's lattice: a texture of this many points square, repeating, four to a texel (one in each channel), each
 * a byte from the hash. The shader reads it with the GPU's own interpolation, which is much cheaper than hashing.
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
  const [shiftX, shiftY] = seedShift(seed)
  const channel = seedChannel(seed)
  const table = noiseLattice()
  const bx = Math.floor(x)
  const by = Math.floor(y)
  const fx = ease(x - bx)
  const fy = ease(y - by)
  const x0 = (((bx + shiftX) % NOISE_SIZE) + NOISE_SIZE) % NOISE_SIZE
  const y0 = (((by + shiftY) % NOISE_SIZE) + NOISE_SIZE) % NOISE_SIZE
  const x1 = (x0 + 1) % NOISE_SIZE
  const y1 = (y0 + 1) % NOISE_SIZE
  const at = (col: number, row: number): number => ((table[(row * NOISE_SIZE + col) * 4 + channel] as number) + 0.5) / 256
  const top = at(x0, y0) + (at(x1, y0) - at(x0, y0)) * fx
  return top + (at(x0, y1) + (at(x1, y1) - at(x0, y1)) * fx - top) * fy
}

/** How much of an octave of this wavelength is drawn where a pixel covers this many degrees. */
export function octaveShown(wavelength: number, footprint: number): number {
  return Math.min(1, Math.max(0, wavelength / (OCTAVE_PIXELS * footprint) * 2 - 1))
}

/** An octave's wavelength. */
export const wavelength = (octave: number): number => OCTAVE_BASE / 2 ** octave

/** The octaves at a place (each less 0.5), and how much of each is shown; `stretch` draws the place out along `along` (a unit vector). */
export function octaves(x: number, y: number, footprint: number, seed: number, stretch = 1, along: readonly [number, number] = [1, 0]): { values: number[]; shown: number[] } {
  const values: number[] = []
  const shown: number[] = []
  // Across and along the stretch.
  const u = x * along[0] + y * along[1]
  const v = -x * along[1] + y * along[0]
  const sx = u / stretch
  const sy = v
  for (let octave = 0; octave < OCTAVES; octave++) {
    const length = wavelength(octave)
    const show = octaveShown(length, footprint)
    shown.push(show)
    if (show <= 0) {
      values.push(0)
      continue
    }
    const turn = TURNS[octave] as number
    const shift = SHIFTS[octave] as readonly [number, number]
    // Each octave is pushed about by the two coarser ones, by up to about a cell of its own, so the lattice's
    // straight edges come out curved, never as squares.
    const qx = (Math.cos(turn) * sx - Math.sin(turn) * sy) / length + shift[0] + LATTICE_BEND * (values[octave - 1] ?? 0)
    const qy = (Math.sin(turn) * sx + Math.cos(turn) * sy) / length + shift[1] + LATTICE_BEND * (values[octave - 2] ?? 0)
    values.push(valueNoise(qx, qy, seed + octave) - 0.5)
  }
  return { values, shown }
}

/**
 * Cirrus's octaves, drawn out along the wind. Turning the noise to each place's own wind would turn it about the
 * chart's origin, far away, so where the wind veers the noise would sweep round fast and draw rings; instead it is
 * read along the two of four fixed ways (east, north-east, north, north-west) either side of the wind, and the two
 * blended by how near the wind is to each, so their spread stays the noise's own.
 */
export function streaks(x: number, y: number, footprint: number, seed: number, along: readonly [number, number]): { values: number[]; shown: number[] } {
  let angle = Math.atan2(along[1], along[0])
  if (angle < 0) angle += Math.PI
  const k = Math.min(3.999999, (angle / Math.PI) * 4)
  const first = Math.floor(k)
  const t = k - first
  const way = (index: number): [number, number] => [Math.cos((index * Math.PI) / 4), Math.sin((index * Math.PI) / 4)]
  const a = octaves(x, y, footprint, seed + 10 * first, CIRRUS_STRETCH, way(first))
  const b = octaves(x, y, footprint, seed + 10 * ((first + 1) % 4), CIRRUS_STRETCH, way(first + 1))
  const norm = Math.hypot(1 - t, t)
  return { values: a.values.map((value, octave) => ((1 - t) * value + t * (b.values[octave] as number)) / norm), shown: a.shown }
}

/** The bend of the shapes at a place: degrees to move where its noise is read. */
export function warpAt(x: number, y: number, seed: number): [number, number] {
  return [(valueNoise(x / WARP_SPAN + 3.1, y / WARP_SPAN + 7.7, seed + 40) - 0.5) * 2 * WARP_DEGREES, (valueNoise(x / WARP_SPAN + 11.9, y / WARP_SPAN + 5.3, seed + 41) - 0.5) * 2 * WARP_DEGREES]
}

/** The normal distribution's CDF, by the hyperbolic tangent, to about a thousandth. */
export function normalCdf(z: number): number {
  return 0.5 * (1 + Math.tanh(0.7978845608 * (z + 0.044715 * z * z * z)))
}

/**
 * A kind's noise at a place, spread evenly from 0 to 1, and how much of its detail is shown (0 where all of it is
 * finer than a pixel). Undefined weights give 0.5 shown not at all.
 */
export function kindNoise(octaveValues: { values: number[]; shown: number[] }, weights: readonly number[]): { z: number; detail: number } {
  let sum = 0
  let variance = 0
  let whole = 0
  for (let octave = 0; octave < OCTAVES; octave++) {
    const weight = (weights[octave] as number) * (octaveValues.shown[octave] as number)
    sum += weight * (octaveValues.values[octave] as number)
    variance += weight * weight
    whole += (weights[octave] as number) ** 2
  }
  if (variance <= 0) return { z: 0, detail: 0 }
  return { z: sum / Math.sqrt(variance * OCTAVE_VARIANCE), detail: Math.sqrt(variance / whole) }
}

/** Two layers' noise, faded one into the other as the cloud drifts (`drift`), made one again with the same spread. */
export function blendLayers(a: number, b: number, weightA: number, weightB: number): number {
  return (weightA * a + weightB * b) / Math.max(1e-6, Math.sqrt(weightA * weightA + weightB * weightB))
}

/**
 * Where the edge's ramp is centred, in the noise's range, for cloud c: at c itself, but near clear and overcast moved
 * so that its mean over noise spread evenly from 0 to 1 is still exactly c, with no cloud at all for c = 0 and all
 * cloud for c = 1. (Near clear the ramp is cut by 0, and the part left has area c: (m + edge / 2)² / (2 edge) = c.)
 */
export function edgeCentre(c: number, edge: number): number {
  if (c < edge / 2) return Math.sqrt(2 * edge * c) - edge / 2
  if (c > 1 - edge / 2) return 1 - Math.sqrt(2 * edge * (1 - c)) + edge / 2
  return c
}

/** Whether cloud covers a place, 0 to 1: cloud c over noise n (even from 0 to 1), with an edge `edge` wide. Its mean over n is c. */
export function cover(c: number, n: number, edge: number): number {
  return Math.min(1, Math.max(0, (edgeCentre(c, edge) - n) / edge + 0.5))
}

/** How far inside the cloud's edge a place is, 0 at the edge to 1 at `THICK_DEPTH` in. */
export function depthInside(c: number, n: number, edge: number): number {
  return Math.min(1, Math.max(0, (edgeCentre(c, edge) - n) / THICK_DEPTH))
}

/** The edge's width where a pixel covers `footprint` degrees: wider where the finest octave shown is near a pixel across. */
export function edgeWidth(footprint: number): number {
  let finest = wavelength(0)
  for (let octave = 0; octave < OCTAVES; octave++) if (octaveShown(wavelength(octave), footprint) > 0) finest = wavelength(octave)
  return Math.min(0.9, EDGE + (EDGE_PER_PIXEL * footprint) / finest)
}

/* The weather's grid, as the shader reads it. */

/** The weather's fields packed for the GPU, a texel to each point of the grid, row by row from the north. */
export interface CloudFields {
  /** Cloud, rain (255 where it rains), fog (255 in fog), and how thick the rain or fog is from how far one sees in it. */
  fields: Uint8Array
  /** The share of each kind of cloud: cumulus, deck, convective, cirrus, summing to 255. */
  kinds: Uint8Array
  /** The wind, east and north, in knots from 128. */
  flow: Uint8Array
}

const smooth = (from: number, to: number, value: number): number => ease(Math.min(1, Math.max(0, (value - from) / (to - from))))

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
    fields[at * 4 + 3] = wet ? Math.round(255 * (0.5 + 0.5 * smooth(6, 1, seeing))) : 0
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
 * as the GPU reads it: smooth in value and slope everywhere, so nothing drawn from it shows the grid's squares.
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

/** The two layers the detail drifts in: how far each has drifted, in seconds, how much each is shown, and their offsets. */
export interface CloudDrift {
  seconds: [number, number]
  weights: [number, number]
  /** Each layer's noise is moved by its own offset, in degrees, new each time it starts again. */
  offsets: [[number, number], [number, number]]
}

/** Each layer drifts for this long before it starts again from where it was, faded out and in again. */
export const DRIFT_SECONDS = 4 * 3600

/** The layers' drift at a time of the war. Worked out in double precision, as the war's time is too large for the GPU. */
export function cloudDrift(time: number): CloudDrift {
  const layer = (start: number): { seconds: number; weight: number; offset: [number, number] } => {
    const into = time + start
    const cycle = Math.floor(into / DRIFT_SECONDS)
    const seconds = into - cycle * DRIFT_SECONDS
    const phase = seconds / DRIFT_SECONDS
    return { seconds, weight: 1 - Math.abs(2 * phase - 1), offset: [latticeHash(cycle, 1, 91) * 400, latticeHash(cycle, 2, 91) * 400] }
  }
  const a = layer(0)
  const b = layer(DRIFT_SECONDS / 2)
  return { seconds: [a.seconds, b.seconds], weights: [a.weight, b.weight], offsets: [a.offset, b.offset] }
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

/**
 * The cloud's figure is read where a place is; its kind, rain and fog are read up to `WARP_DEGREES` times this to one
 * side along a smooth bend (seeded `READ_SEED`), so their edges between the grid's points are never its squares.
 */
export const READ_WARP = 1.3
export const READ_SEED = 83

/** The noise's seed for the cloud and for the fog. */
export const CLOUD_SEED = 17
export const FOG_SEED = 59

/**
 * What the picture draws at a place for a weather grid read there: the cloud's cover by kind and the fog's. The
 * shader's `coverAt` (`CLOUD_COVER_GLSL`) is this.
 */
export function coverAt(given: { cloud: number; fog: number; kinds: readonly number[]; wind: readonly [number, number] }, at: CloudPlace, drift: CloudDrift, storms: readonly StormPlace[] = []): CloudCover {
  const bend = stormBend(at.x, at.y, at.lat, storms)
  const read = { ...given, cloud: given.cloud * bend.clear }
  const place = { ...at, x: bend.x, y: bend.y }
  const edge = edgeWidth(place.footprint)
  const perKnot = driftPerKnot(place.lat)
  const along: [number, number] = Math.hypot(read.wind[0], read.wind[1]) > 0.5 ? [read.wind[0] / Math.hypot(read.wind[0], read.wind[1]), -read.wind[1] / Math.hypot(read.wind[0], read.wind[1])] : [1, 0]
  const layers = [0, 1].map(index => {
    const seconds = drift.seconds[index] as number
    const offset = drift.offsets[index] as [number, number]
    const x = place.x - read.wind[0] * perKnot * seconds + offset[0]
    const y = place.y + read.wind[1] * perKnot * seconds + offset[1]
    const [wx, wy] = warpAt(x, y, CLOUD_SEED)
    const main = octaves(x + wx, y + wy, place.footprint, CLOUD_SEED)
    const cirrus = (read.kinds[3] as number) > 0 ? streaks(x + wx, y + wy, place.footprint, CLOUD_SEED + 20, along) : undefined
    return { main, cirrus, fog: read.fog > 0 ? octaves(x, y, place.footprint, FOG_SEED) : undefined }
  })
  const [wa, wb] = drift.weights
  let cloud = 0
  let depth = 0
  CLOUD_KINDS.forEach((kind, index) => {
    const share = read.kinds[index] as number
    if (share <= 0) return
    const [a, b] = layers.map(layer => kindNoise((kind === 'cirrus' ? layer.cirrus : layer.main) as { values: number[]; shown: number[] }, KIND_WEIGHTS[kind])) as [{ z: number; detail: number }, { z: number; detail: number }]
    const n = normalCdf(blendLayers(a.z, b.z, wa, wb) * NORMAL_SCALE)
    cloud += share * (read.cloud + (cover(read.cloud, n, edge) - read.cloud) * a.detail)
    depth += share * (read.cloud + (depthInside(read.cloud, n, edge) - read.cloud) * a.detail)
  })
  let fog = 0
  if (read.fog > 0) {
    const [a, b] = layers.map(layer => kindNoise(layer.fog as { values: number[]; shown: number[] }, KIND_WEIGHTS.fog)) as [{ z: number; detail: number }, { z: number; detail: number }]
    const n = normalCdf(blendLayers(a.z, b.z, wa, wb) * NORMAL_SCALE)
    fog = read.fog + (cover(read.fog, n, edge * 3) - read.fog) * a.detail
  }
  return { cloud, fog, depth }
}

/** Reads the packed weather at a place (chart longitude and latitude, and its Mercator ordinate `y`) for `coverAt`. */
export function readAt(packed: CloudFields, weather: Pick<WeatherChart, 'west' | 'north' | 'step' | 'cols' | 'rows'>, lon: number, lat: number, y: number): { cloud: number; fog: number; rain: number; kinds: number[]; wind: [number, number] } {
  const col = (lon - weather.west) / weather.step
  const row = (weather.north - lat) / weather.step
  const [bendX, bendY] = warpAt(lon, y, READ_SEED)
  const bentCol = col + (bendX * READ_WARP) / weather.step
  const bentRow = row + (bendY * READ_WARP * Math.cos((lat * Math.PI) / 180)) / weather.step
  const read = (data: Uint8Array, channel: number): number => readGrid(data, weather.cols, weather.rows, col, row, channel)
  const bent = (data: Uint8Array, channel: number): number => readGrid(data, weather.cols, weather.rows, bentCol, bentRow, channel)
  return {
    cloud: read(packed.fields, 0),
    fog: bent(packed.fields, 2),
    rain: bent(packed.fields, 1),
    kinds: [0, 1, 2, 3].map(channel => bent(packed.kinds, channel)),
    wind: [read(packed.flow, 0) * 255 - 128, read(packed.flow, 1) * 255 - 128],
  }
}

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
/** How far a storm's bands wind: the turn, in radians, for each e-fold out from its strongest wind. */
export const SPIRAL_TURN = 1.5
/** The bands wind out to this many times its strongest wind's radius, and unwind by this many times that. */
export const BANDS_OUT = 5
export const UNWIND = 2.6

/**
 * Where a place's detail is read about the storms: turned about each eye by an angle that grows with the log of the
 * distance, so whatever the noise draws is wound into spiral bands, trailing clockwise outwards in the north and
 * anticlockwise in the south; and how much of the cloud its eye leaves, 0 in the eye. The bands only move the detail
 * about; how much of the sky is cloud is still the weather's.
 */
export function stormBend(x: number, y: number, lat: number, storms: readonly StormPlace[]): { x: number; y: number; clear: number } {
  let bentX = x
  let bentY = y
  let clear = 1
  const cos = Math.cos((lat * Math.PI) / 180)
  for (const storm of storms.slice(0, STORMS_DRAWN)) {
    const east = (x - storm.x) * cos * 60
    const north = -(y - storm.y) * cos * 60
    const nmi = Math.hypot(east, north)
    if (nmi >= storm.cloudNmi) continue
    // Wound out to a few times its strongest wind's radius, then unwound gently, so nothing is sheared into rings.
    const bands = BANDS_OUT * storm.maxWindNmi
    const angle = storm.hemisphere * SPIRAL_TURN * Math.log(Math.min(Math.max(nmi, storm.maxWindNmi), bands) / storm.maxWindNmi) * (1 - smoothstep(bands, UNWIND * bands, nmi))
    const turnedEast = east * Math.cos(angle) - north * Math.sin(angle)
    const turnedNorth = east * Math.sin(angle) + north * Math.cos(angle)
    bentX = storm.x + turnedEast / (cos * 60)
    bentY = storm.y - turnedNorth / (cos * 60)
    if (storm.eyeNmi > 0) clear = Math.min(clear, smoothstep(0.85 * storm.eyeNmi, 1.25 * storm.eyeNmi, nmi))
  }
  return { x: bentX, y: bentY, clear }
}

const smoothstep = (from: number, to: number, value: number): number => ease(Math.min(1, Math.max(0, (value - from) / (to - from))))

/* How the cloud is shown. */

/** Cloud is at most this opaque, zoomed out. */
export const CLOUD_OPACITY = 0.7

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
const float OCTAVE_PIXELS = ${float(OCTAVE_PIXELS)};
const float EDGE = ${float(EDGE)};
const float LATTICE_BEND = ${float(LATTICE_BEND)};
const float EDGE_PER_PIXEL = ${float(EDGE_PER_PIXEL)};
const float THICK_DEPTH = ${float(THICK_DEPTH)};
const float WARP_SPAN = ${float(WARP_SPAN)};
const float WARP_DEGREES = ${float(WARP_DEGREES)};
const float CIRRUS_STRETCH = ${float(CIRRUS_STRETCH)};
const int CLOUD_SEED = ${CLOUD_SEED};
const int FOG_SEED = ${FOG_SEED};
const int READ_SEED = ${READ_SEED};
const float READ_WARP = ${float(READ_WARP)};
const int STORMS_DRAWN = ${STORMS_DRAWN};
const float SPIRAL_TURN = ${float(SPIRAL_TURN)};
const float BANDS_OUT = ${float(BANDS_OUT)};
const float UNWIND = ${float(UNWIND)};
const float TURN_COS[OCTAVES] = ${vecOf(TURNS.map(Math.cos))};
const float TURN_SIN[OCTAVES] = ${vecOf(TURNS.map(Math.sin))};
const float SHIFT_X[OCTAVES] = ${vecOf(SHIFTS.map(shift => shift[0]))};
const float SHIFT_Y[OCTAVES] = ${vecOf(SHIFTS.map(shift => shift[1]))};
const float W_CUMULUS[OCTAVES] = ${vecOf(KIND_WEIGHTS.cumulus)};
const float W_DECK[OCTAVES] = ${vecOf(KIND_WEIGHTS.deck)};
const float W_CONVECTIVE[OCTAVES] = ${vecOf(KIND_WEIGHTS.convective)};
const float W_CIRRUS[OCTAVES] = ${vecOf(KIND_WEIGHTS.cirrus)};
const float W_FOG[OCTAVES] = ${vecOf(KIND_WEIGHTS.fog)};

float latticeHash(int x, int y, int seed) {
  uint h = (uint(x) * 374761393u) ^ (uint(y) * 668265263u) ^ (uint(seed) * 1274126177u);
  h = (h ^ (h >> 13u)) * 1274126177u;
  h = h ^ (h >> 16u);
  return float(h) / 4294967296.0;
}

uniform sampler2D uNoise;

float valueNoise(vec2 p, int seed) {
  vec2 base = floor(p);
  vec2 f = p - base;
  f = f * f * (3.0 - 2.0 * f);
  vec2 shift = vec2(float((seed * 97) & ${NOISE_SIZE - 1}), float((seed * 181) & ${NOISE_SIZE - 1}));
  vec2 at = mod(base + shift, ${float(NOISE_SIZE)});
  // The lattice's bytes are read as (byte + 0.5) / 256 by the GPU's own normalising, as below in TypeScript.
  return texture(uNoise, (at + 0.5 + f) / ${float(NOISE_SIZE)})[seed & 3] * 255.0 / 256.0 + 0.5 / 256.0;
}

float wavelength(int octave) { return OCTAVE_BASE / exp2(float(octave)); }

float octaveShown(float length1, float footprint) { return clamp(length1 / (OCTAVE_PIXELS * footprint) * 2.0 - 1.0, 0.0, 1.0); }

void octaves(vec2 p, float footprint, int seed, float stretch, vec2 along, out float values[OCTAVES], out float shown[OCTAVES]) {
  float sx = dot(p, along) / stretch;
  float sy = -p.x * along.y + p.y * along.x;
  for (int octave = 0; octave < OCTAVES; octave++) {
    float length1 = wavelength(octave);
    float show = octaveShown(length1, footprint);
    shown[octave] = show;
    values[octave] = 0.0;
    if (show <= 0.0) continue;
    vec2 bend = vec2(octave > 0 ? values[octave - 1] : 0.0, octave > 1 ? values[octave - 2] : 0.0) * LATTICE_BEND;
    vec2 q = vec2(TURN_COS[octave] * sx - TURN_SIN[octave] * sy, TURN_SIN[octave] * sx + TURN_COS[octave] * sy) / length1 + vec2(SHIFT_X[octave], SHIFT_Y[octave]) + bend;
    values[octave] = valueNoise(q, seed + octave) - 0.5;
  }
}

// Cirrus's octaves along the two of four fixed ways either side of the wind, blended: cloudMaths.ts's streaks.
void streaks(vec2 p, float footprint, int seed, vec2 along, out float values[OCTAVES], out float shown[OCTAVES]) {
  float angle = atan(along.y, along.x);
  if (angle < 0.0) angle += 3.14159265;
  float k = min(3.999999, angle / 3.14159265 * 4.0);
  int first = int(floor(k));
  float t = k - float(first);
  float a = float(first) * 0.78539816;
  float b = float(first + 1) * 0.78539816;
  float other[OCTAVES];
  octaves(p, footprint, seed + 10 * first, CIRRUS_STRETCH, vec2(cos(a), sin(a)), values, shown);
  octaves(p, footprint, seed + 10 * ((first + 1) % 4), CIRRUS_STRETCH, vec2(cos(b), sin(b)), other, shown);
  float norm = length(vec2(1.0 - t, t));
  for (int octave = 0; octave < OCTAVES; octave++) values[octave] = ((1.0 - t) * values[octave] + t * other[octave]) / norm;
}

vec2 warpAt(vec2 p, int seed) {
  return vec2(valueNoise(p / WARP_SPAN + vec2(3.1, 7.7), seed + 40) - 0.5, valueNoise(p / WARP_SPAN + vec2(11.9, 5.3), seed + 41) - 0.5) * 2.0 * WARP_DEGREES;
}

float normalCdf(float z) { return 0.5 * (1.0 + tanh(0.7978845608 * (z + 0.044715 * z * z * z))); }

// A kind's noise: z, and how much of its detail is shown.
vec2 kindNoise(float values[OCTAVES], float shown[OCTAVES], float weights[OCTAVES]) {
  float sum = 0.0;
  float variance = 0.0;
  float whole = 0.0;
  for (int octave = 0; octave < OCTAVES; octave++) {
    float weight = weights[octave] * shown[octave];
    sum += weight * values[octave];
    variance += weight * weight;
    whole += weights[octave] * weights[octave];
  }
  if (variance <= 0.0) return vec2(0.0);
  return vec2(sum / sqrt(variance * OCTAVE_VARIANCE), sqrt(variance / whole));
}

float blendLayers(float a, float b, vec2 weights) { return (weights.x * a + weights.y * b) / max(1e-6, length(weights)); }

float edgeCentre(float c, float edge) {
  if (c < edge / 2.0) return sqrt(2.0 * edge * max(c, 0.0)) - edge / 2.0;
  if (c > 1.0 - edge / 2.0) return 1.0 - sqrt(2.0 * edge * max(1.0 - c, 0.0)) + edge / 2.0;
  return c;
}

float cover(float c, float n, float edge) { return clamp((edgeCentre(c, edge) - n) / edge + 0.5, 0.0, 1.0); }

float depthInside(float c, float n, float edge) { return clamp((edgeCentre(c, edge) - n) / THICK_DEPTH, 0.0, 1.0); }

float edgeWidth(float footprint) {
  float finest = wavelength(0);
  for (int octave = 0; octave < OCTAVES; octave++) if (octaveShown(wavelength(octave), footprint) > 0.0) finest = wavelength(octave);
  return min(0.9, EDGE + EDGE_PER_PIXEL * footprint / finest);
}
`
