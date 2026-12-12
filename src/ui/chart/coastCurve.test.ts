import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CHART_NORTH, CHART_WEST } from '../../sim/world/extent.ts'
import { CURVE_CUT_METRES, curveRing } from './coastCurve.ts'
import { curveStep, curveTolerance, curvedPiece, readTileRings } from './land.ts'

const METRES = 111_195
const index = JSON.parse(readFileSync('public/world/coast/index.json', 'utf8')) as { overlap: number; levels: { name: string; tiles: string[] }[] }
const fullTiles = new Set(index.levels.find(level => level.name === 'f')?.tiles)

function tile(key: string): ReturnType<typeof readTileRings> {
  const bytes = readFileSync(`public/world/coast/f/${key}.bin`)
  return readTileRings(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer)
}

function tileBox(key: string): { west: number; east: number; south: number; north: number } {
  const [col, row] = key.split('-').map(Number) as [number, number]
  const west = CHART_WEST + col * 2
  const north = CHART_NORTH - row * 2
  return { west, east: west + 2, south: north - 2, north }
}

/** The distance in metres from a point to a closed ring's line, near the equator's scale where `across` is 1. */
function toLine(ring: readonly number[], x: number, y: number, across = 1): number {
  let best = Infinity
  for (let at = 0; at < ring.length; at += 2) {
    const ax = (ring[at] as number) * across
    const ay = ring[at + 1] as number
    const bx = (ring[(at + 2) % ring.length] as number) * across
    const by = ring[(at + 3) % ring.length] as number
    const dx = bx - ax
    const dy = by - ay
    const length = dx * dx + dy * dy
    const t = length > 0 ? Math.max(0, Math.min(1, ((x * across - ax) * dx + (y - ay) * dy) / length)) : 0
    best = Math.min(best, Math.hypot(x * across - ax - t * dx, y - ay - t * dy))
  }
  return best * METRES
}

/** The largest turn, in degrees, from one straight step of a ring to the next. */
function sharpest(ring: readonly number[]): number {
  let worst = 0
  const count = ring.length / 2
  for (let at = 0; at < count; at++) {
    const [x0, y0, x1, y1, x2, y2] = [0, 1, 2].flatMap(k => [ring[((at + k) % count) * 2] as number, ring[((at + k) % count) * 2 + 1] as number]) as [number, number, number, number, number, number]
    const turn = Math.abs(Math.atan2((x1 - x0) * (y2 - y1) - (y1 - y0) * (x2 - x1), (x1 - x0) * (x2 - x1) + (y1 - y0) * (y2 - y1)))
    worst = Math.max(worst, turn * (180 / Math.PI))
  }
  return worst
}

/** An octagon on a 3-second grid, like the source's small islands: 300 m edges, flat, upright and at 45°. */
const STEP = 1 / 1200
const OCTAGON = [0, 0, 4, 0, 7, 3, 7, 7, 4, 10, 0, 10, -3, 7, -3, 3].map(value => value * STEP)

describe('the coast curved through its corners', () => {
  it('rounds a small island\'s corners into curves close to its line, an island still', () => {
    const tolerance = curveTolerance(4)
    const curved = curveRing(OCTAGON, tolerance)
    expect(sharpest(OCTAGON)).toBeCloseTo(45)
    expect(sharpest(curved)).toBeLessThan(6)
    for (let at = 0; at < curved.length; at += 2) expect(toLine(OCTAGON, curved[at] as number, curved[at + 1] as number)).toBeLessThan(CURVE_CUT_METRES)
    const area = (ring: readonly number[]): number => {
      let sum = 0
      for (let at = 0, last = ring.length - 2; at < ring.length; last = at, at += 2) sum += (ring[last] as number) * (ring[at + 1] as number) - (ring[at] as number) * (ring[last + 1] as number)
      return Math.abs(sum / 2)
    }
    expect(area(curved) / area(OCTAGON)).toBeGreaterThan(0.95)
  })

  it('keeps a straight shore straight and a square corner\'s curve short', () => {
    // A quay: a kilometre each way, with points along it, and a square corner.
    const quay = [0, 0, 0.003, 0, 0.006, 0, 0.009, 0, 0.009, 0.003, 0.009, 0.006, 0.009, 0.009, 0, 0.009]
    const curved = curveRing(quay, curveTolerance(4))
    for (let at = 0; at < curved.length; at += 2) {
      const x = curved[at] as number
      const y = curved[at + 1] as number
      // Away from the corners, the shore is where it was.
      if (x > 0.002 && x < 0.007) expect(y === 0 || y === 0.009).toBe(true)
    }
  })

  it('leaves a corner on the chart\'s edge sharp, where clipping cut the land', () => {
    const cut = [CHART_WEST, 10, CHART_WEST + 0.01, 10.002, CHART_WEST + 0.012, 10.01, CHART_WEST, 10.012]
    const curved = curveRing(cut, curveTolerance(4))
    expect(curved.slice(0, 2)).toEqual([CHART_WEST, 10])
    expect(curved.slice(-2)).toEqual([CHART_WEST, 10.012])
  })

  it('takes a step for each fourfold zoom from the full level\'s first', () => {
    expect(curveStep(480)).toBe(0)
    expect(curveStep(1919)).toBe(0)
    expect(curveStep(1920)).toBe(1)
    expect(curveStep(200000)).toBe(4)
    expect(curveTolerance(4)).toBeLessThan(curveTolerance(0))
  })
})

describe('the curved pieces of the full level', () => {
  /** Every point of a set of rings strictly inside a box. */
  const pointsIn = (rings: readonly (readonly number[])[], box: { west: number; east: number; south: number; north: number }): [number, number][] => {
    const found: [number, number][] = []
    for (const ring of rings) {
      for (let at = 0; at < ring.length; at += 2) {
        const x = ring[at] as number
        const y = ring[at + 1] as number
        if (x > box.west && x < box.east && y > box.south && y < box.north) found.push([x, y])
      }
    }
    return found
  }
  /**
   * Whether two sets of points are the same to a billionth of a degree (a micrometre): an edge cut where a piece was
   * cut out can point a few parts in 10^16 another way, which is all that may differ.
   */
  const samePoints = (one: readonly [number, number][], other: readonly [number, number][]): boolean => {
    if (one.length !== other.length) return false
    const cells = new Map<string, [number, number][]>()
    for (const point of other) {
      const key = `${Math.round(point[0] * 1e6)},${Math.round(point[1] * 1e6)}`
      cells.set(key, [...(cells.get(key) ?? []), point])
    }
    return one.every(([x, y]) => {
      for (const dx of [-1, 0, 1]) {
        for (const dy of [-1, 0, 1]) {
          const near = cells.get(`${Math.round(x * 1e6) + dx},${Math.round(y * 1e6) + dy}`) ?? []
          if (near.some(point => Math.abs(point[0] - x) < 1e-9 && Math.abs(point[1] - y) < 1e-9)) return true
        }
      }
      return false
    })
  }
  const ringsOf = (piece: ReturnType<typeof curvedPiece>): number[][] => (piece?.fill.coordinates ?? []).flatMap(polygon => polygon.map(ring => ring.slice(0, -1).flat()))

  // Busy tiles: Riau's islands, the Solomons with the islet the user zoomed in on, and Chukotka near the chart's north.
  for (const key of ['44-34', '72-39', '87-1']) {
    it(`are each the same as curving the whole of tile ${key}, so they meet exactly`, () => {
      expect(fullTiles.has(key)).toBe(true)
      const rings = tile(key)
      const box = tileBox(key)
      for (const step of [1, 3]) {
        const whole = rings.polygons.flat().map(ring => curveRing(ring, curveTolerance(step)))
        const across = 2 ** step
        const size = 2 / across
        // A row of pieces across the tile's middle, and one down it.
        const cells = Array.from({ length: across }, (_, at) => [at, across / 2] as const).concat(Array.from({ length: across }, (_, at) => [across / 2, at] as const))
        for (const [col, row] of cells) {
          const piece = { west: box.west + col * size, east: box.west + (col + 1) * size, north: box.north - row * size, south: box.north - (row + 1) * size }
          const made = curvedPiece(rings, piece, step, index.overlap)
          // Inside the piece's own box: the overlap's edge is where it was cut.
          expect(samePoints(pointsIn(ringsOf(made), piece), pointsIn(whole, piece))).toBe(true)
        }
      }
    })
  }

  it('meet the next tile\'s at their common side exactly', () => {
    for (const [one, other] of [['72-39', '73-39'], ['72-38', '72-39'], ['43-34', '44-34'], ['44-33', '44-34'], ['86-1', '87-1'], ['87-1', '87-2']] as const) {
      if (!fullTiles.has(one) || !fullTiles.has(other)) continue
      const a = curvedPiece(tile(one), tileBox(one), 0, index.overlap)
      const b = curvedPiece(tile(other), tileBox(other), 0, index.overlap)
      const boxA = tileBox(one)
      const boxB = tileBox(other)
      // The band either side of their common side that both draw.
      const band = boxA.east === boxB.west
        ? { west: boxA.east - 0.004, east: boxA.east + 0.004, south: boxA.south, north: boxA.north }
        : { west: boxA.west, east: boxA.east, south: boxA.south - 0.004, north: boxA.south + 0.004 }
      const pointsA = pointsIn(ringsOf(a), band)
      expect(pointsA.length).toBeGreaterThan(0)
      expect(samePoints(pointsA, pointsIn(ringsOf(b), band))).toBe(true)
    }
  })
})
