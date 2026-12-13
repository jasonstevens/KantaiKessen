import type { BaseView } from '../../sim/view.ts'
import { chartLon, fromChartLon } from '../../sim/world/extent.ts'
import type { Position } from '../../sim/world/geometry.ts'
import { type Land, osmPlaceWeight } from './land.ts'

/**
 * Where the ships lying at a base are drawn close in (`doc/interface.md`, "Ships in port"): each in the water the
 * chart draws about the base, alongside the shore where there is room, the biggest nearest the base, none over
 * another or over the land. The record has no berths, so this is for the eye only; it is worked out once for a base,
 * its ships and the land loaded there, on a grid of the water within a few miles of it.
 */

export interface Berth {
  position: Position
  /** Her heading, degrees from north. */
  heading: number
}

export interface Harbour {
  /** The water nearest the base, from which its ships are laid out. */
  head: Position
  /** A berth for each of the base's ships, in the order given. */
  berths: Berth[]
}

/** The grid's cell, in metres. */
const CELL_M = 12
/** How far from the base the grid reaches each way, in metres. */
const REACH_M = 6000
/** The water kept clear between two ships side by side, and between one's bow and the next's stern, in metres. */
const SIDE_GAP_M = 40
const END_GAP_M = 60
/** How much a metre clear of the shore counts against a berth, as against a metre further from the base by water: ships lie alongside. */
const CLEAR_WEIGHT = 2
const METRES_PER_DEGREE = 111_195
/** How far a harbour's berths can reach from its base, in degrees of latitude. */
export const HARBOUR_DEGREES = REACH_M / METRES_PER_DEGREE

interface Grid {
  size: number
  /** 1 where the chart draws land. */
  land: Uint8Array
  /** The middle's chart longitude and latitude, and metres to a degree of each. */
  lon: number
  lat: number
  eastPerDegree: number
}

/** Marks the cells whose centres lie inside a list of polygons (each ring a flat list), polygon by polygon, even-odd within each. */
function fill(grid: Grid, polygons: readonly (readonly (readonly number[])[])[], into: Uint8Array): void {
  const { size } = grid
  const half = (size * CELL_M) / 2
  const xOf = (lon: number): number => ((lon - grid.lon) * grid.eastPerDegree + half) / CELL_M
  const yOf = (lat: number): number => (half - (lat - grid.lat) * METRES_PER_DEGREE) / CELL_M
  for (const polygon of polygons) {
    const outer = polygon[0]
    if (!outer) continue
    let top = Infinity
    let bottom = -Infinity
    let left = Infinity
    let right = -Infinity
    for (let index = 0; index < outer.length; index += 2) {
      const x = xOf(outer[index] as number)
      const y = yOf(outer[index + 1] as number)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
      left = Math.min(left, x)
      right = Math.max(right, x)
    }
    if (bottom < 0 || top > size || right < 0 || left > size) continue
    const firstRow = Math.max(0, Math.floor(top - 0.5))
    const lastRow = Math.min(size - 1, Math.ceil(bottom - 0.5))
    const crossings: number[][] = Array.from({ length: lastRow - firstRow + 1 }, () => [])
    for (const ring of polygon) {
      for (let index = 0; index < ring.length; index += 2) {
        const next = (index + 2) % ring.length
        const x1 = xOf(ring[index] as number)
        const y1 = yOf(ring[index + 1] as number)
        const x2 = xOf(ring[next] as number)
        const y2 = yOf(ring[next + 1] as number)
        const from = Math.max(firstRow, Math.floor(Math.min(y1, y2) - 0.5))
        const to = Math.min(lastRow, Math.ceil(Math.max(y1, y2) - 0.5))
        for (let row = from; row <= to; row++) {
          const y = row + 0.5
          if (y1 > y !== y2 > y) (crossings[row - firstRow] as number[]).push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1))
        }
      }
    }
    for (let row = firstRow; row <= lastRow; row++) {
      const list = (crossings[row - firstRow] as number[]).sort((a, b) => a - b)
      for (let pair = 0; pair + 1 < list.length; pair += 2) {
        const from = Math.max(0, Math.ceil((list[pair] as number) - 0.5))
        const to = Math.min(size - 1, Math.floor((list[pair + 1] as number) - 0.5))
        for (let col = from; col <= to; col++) into[row * size + col] = 1
      }
    }
  }
}

/** The land's polygons the chart draws about a place, and a key that changes when they do. */
function landNear(land: Land, lon: number, lat: number): { near: ReturnType<NonNullable<Land['fine']>['ringsNear']> | undefined; key: string } {
  const eastPerDegree = METRES_PER_DEGREE * Math.cos(lat * (Math.PI / 180))
  const box = { west: lon - REACH_M / eastPerDegree, east: lon + REACH_M / eastPerDegree, south: lat - REACH_M / METRES_PER_DEGREE, north: lat + REACH_M / METRES_PER_DEGREE }
  if (!land.fine) return { near: undefined, key: land.coarse ? 'coarse' : 'none' }
  const near = land.fine.ringsNear(box)
  return { near, key: near.key }
}

/** The land as the chart draws it about a place: OpenStreetMap's where that coast is drawn more, GSHHG's elsewhere. */
function landGrid(land: Land, near: ReturnType<typeof landNear>['near'], lon: number, lat: number): Grid {
  const size = Math.ceil((2 * REACH_M) / CELL_M)
  const eastPerDegree = METRES_PER_DEGREE * Math.cos(lat * (Math.PI / 180))
  const grid: Grid = { size, land: new Uint8Array(size * size), lon, lat, eastPerDegree }
  if (!near) {
    fill(grid, (land.coarse?.fill.coordinates ?? []).map(rings => rings.map(ring => ring.flat())), grid.land)
    return grid
  }
  if (near.osm.length === 0 && near.unknown.length === 0) {
    fill(grid, near.gshhg, grid.land)
    return grid
  }
  const osm = new Uint8Array(size * size)
  fill(grid, near.osm, osm)
  const gshhg = new Uint8Array(size * size)
  fill(grid, near.gshhg, gshhg)
  for (let row = 0; row < size; row++) {
    const rowLat = lat + ((size / 2 - row - 0.5) * CELL_M) / METRES_PER_DEGREE
    for (let col = 0; col < size; col++) {
      const at = row * size + col
      if (osm[at] === gshhg[at]) {
        grid.land[at] = osm[at] as number
        continue
      }
      const colLon = lon + ((col + 0.5 - size / 2) * CELL_M) / eastPerDegree
      const known = !near.unknown.some(box => colLon >= box.west && colLon < box.east && rowLat >= box.south && rowLat < box.north)
      grid.land[at] = known && osmPlaceWeight(near.areas, near.blend, colLon, rowLat) >= 0.5 ? (osm[at] as number) : (gshhg[at] as number)
    }
  }
  return grid
}

/** Each cell's distance to the nearest land, in cells, near enough (a chamfer of 3 and 4). */
function clearance(grid: Grid): Float32Array {
  const { size } = grid
  const far = 1e9
  const distance = new Float32Array(size * size)
  for (let at = 0; at < distance.length; at++) distance[at] = grid.land[at] ? 0 : far
  const get = (col: number, row: number): number => (col < 0 || row < 0 || col >= size || row >= size ? far : (distance[row * size + col] as number))
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const at = row * size + col
      distance[at] = Math.min(distance[at] as number, get(col - 1, row) + 3, get(col, row - 1) + 3, get(col - 1, row - 1) + 4, get(col + 1, row - 1) + 4)
    }
  }
  for (let row = size - 1; row >= 0; row--) {
    for (let col = size - 1; col >= 0; col--) {
      const at = row * size + col
      distance[at] = Math.min(distance[at] as number, get(col + 1, row) + 3, get(col, row + 1) + 3, get(col + 1, row + 1) + 4, get(col - 1, row + 1) + 4)
    }
  }
  for (let at = 0; at < distance.length; at++) distance[at] = (distance[at] as number) / 3
  return distance
}

const harbours = new Map<string, Harbour>()

/** A base's ships' berths, worked out again when its ships or the land loaded about it change. */
export function harbourOf(base: BaseView, land: Land): Harbour {
  const lon = chartLon(base.position.lon)
  const lat = base.position.lat
  const { near, key } = landNear(land, lon, lat)
  const id = `${base.id}:${key}:${base.ships.map(ship => ship.id).join(',')}`
  const known = harbours.get(id)
  if (known) return known
  const made = layOut(base, landGrid(land, near, lon, lat))
  if (harbours.size > 64) harbours.clear()
  harbours.set(id, made)
  return made
}

function layOut(base: BaseView, grid: Grid): Harbour {
  const { size } = grid
  const half = size / 2
  const toPosition = (x: number, y: number): Position => ({
    lat: grid.lat + ((half - y) * CELL_M) / METRES_PER_DEGREE,
    lon: fromChartLon(grid.lon + ((x - half) * CELL_M) / grid.eastPerDegree),
  })
  // The water nearest the base.
  let start = -1
  for (let ring = 0; ring < half && start === -1; ring++) {
    let best = Infinity
    for (let row = Math.floor(half) - ring; row <= Math.floor(half) + ring; row++) {
      for (let col = Math.floor(half) - ring; col <= Math.floor(half) + ring; col++) {
        if (row < 0 || col < 0 || row >= size || col >= size || grid.land[row * size + col]) continue
        const away = Math.hypot(col + 0.5 - half, row + 0.5 - half)
        if (away < best) {
          best = away
          start = row * size + col
        }
      }
    }
  }
  if (start === -1) return { head: base.position, berths: base.ships.map(() => ({ position: base.position, heading: 0 })) }
  const head = toPosition((start % size) + 0.5, Math.floor(start / size) + 0.5)
  // How far each cell of water is from there by water, in cells.
  const byWater = new Int32Array(size * size).fill(-1)
  byWater[start] = 0
  const queue = new Int32Array(size * size)
  let read = 0
  let write = 0
  queue[write++] = start
  while (read < write) {
    const at = queue[read++] as number
    const col = at % size
    const row = (at - col) / size
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const x = col + dx
      const y = row + dy
      if (x < 0 || y < 0 || x >= size || y >= size) continue
      const next = y * size + x
      if (grid.land[next] || (byWater[next] as number) >= 0) continue
      byWater[next] = (byWater[at] as number) + 1
      queue[write++] = next
    }
  }
  const clear = clearance(grid)
  const candidates: number[] = []
  for (let row = 0; row < size; row += 2) for (let col = 0; col < size; col += 2) if ((byWater[row * size + col] as number) >= 0) candidates.push(row * size + col)
  const score = (at: number): number => (byWater[at] as number) + CLEAR_WEIGHT * (clear[at] as number)
  candidates.sort((a, b) => score(a) - score(b))

  const taken = new Uint8Array(size * size)
  /** The cells under a hull and the water kept round it, or undefined if any is land or taken. */
  const footprint = (x: number, y: number, heading: number, lengthM: number, beamM: number): number[] | undefined => {
    const radians = heading * (Math.PI / 180)
    const ax = Math.sin(radians)
    const ay = -Math.cos(radians)
    const halfLength = (lengthM + END_GAP_M) / 2 / CELL_M
    const halfBeam = (beamM + SIDE_GAP_M) / 2 / CELL_M
    const cells: number[] = []
    for (let along = -halfLength; along <= halfLength + 1e-9; along += 0.5) {
      for (let across = -halfBeam; across <= halfBeam + 1e-9; across += 0.5) {
        const col = Math.floor(x + ax * along - ay * across)
        const row = Math.floor(y + ay * along + ax * across)
        if (col < 0 || row < 0 || col >= size || row >= size) return undefined
        const at = row * size + col
        if (grid.land[at] || taken[at]) return undefined
        cells.push(at)
      }
    }
    return cells
  }
  // The biggest first, so they have the berths nearest the base.
  const order = base.ships.map((ship, index) => ({ ship, index })).sort((a, b) => b.ship.lengthM - a.ship.lengthM || a.index - b.index)
  const berths: Berth[] = new Array<Berth>(base.ships.length)
  for (const { ship, index } of order) {
    let placed: Berth | undefined
    for (const at of candidates) {
      if (taken[at]) continue
      const col = at % size
      const row = (at - col) / size
      if ((clear[at] as number) * CELL_M < ship.beamM / 2) continue
      // Along the shore: across the clearance's slope.
      const gx = (clear[row * size + Math.min(size - 1, col + 1)] as number) - (clear[row * size + Math.max(0, col - 1)] as number)
      const gy = (clear[Math.max(0, row - 1) * size + col] as number) - (clear[Math.min(size - 1, row + 1) * size + col] as number)
      const along = gx === 0 && gy === 0 ? 0 : (Math.atan2(-gy, gx) * 180) / Math.PI
      const x = col + 0.5
      const y = row + 0.5
      for (const heading of [along, along + 90, along + 45, along - 45]) {
        const cells = footprint(x, y, heading, ship.lengthM, ship.beamM)
        if (!cells) continue
        for (const cell of cells) taken[cell] = 1
        placed = { position: toPosition(x, y), heading: ((heading % 360) + 360) % 360 }
        break
      }
      if (placed) break
    }
    berths[index] = placed ?? { position: head, heading: 0 }
  }
  return { head, berths }
}
