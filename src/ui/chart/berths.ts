import { HARBOUR_REACH_M } from '../../sim/data/berths.ts'
import type { BerthKind } from '../../sim/data/schema.ts'
import type { BaseView, FlotillaView, ShipView } from '../../sim/view.ts'
import { chartLon, fromChartLon } from '../../sim/world/extent.ts'
import type { Position } from '../../sim/world/geometry.ts'
import { type Land, osmPlaceWeight } from './land.ts'

/**
 * Where the ships lying at a base are drawn close in (`doc/interface.md`, "Ships in port"). A ship the scenario gives
 * a berth lies in it; the rest take a free berth of the base's that fits them, then a mooring in its open water,
 * bows all one way, clear of its fairways, of the land and of each other. Its flotillas' craft lie in rows at its
 * boat berths or along the shore. Worked out once for a base, what lies there and the land loaded about it, on a grid
 * of the water within a few miles of it.
 */

export interface Berth {
  position: Position
  /** Her heading, degrees from north. */
  heading: number
  /** The berth she lies at, by name: none at a mooring. */
  at?: string
}

/** A dock drawn as a basin: the chart's coast has the docks as land. */
export interface Dock extends Berth {
  kind: 'dryDock' | 'floatingDock'
  lengthM: number
  widthM: number
}

export interface Harbour {
  /** The water nearest the base, from which its ships are laid out. */
  head: Position
  /** A berth for each of the base's ships, in the order given. */
  berths: Berth[]
  /** Where each of its wrecks lies, in the order given. */
  wrecks: Berth[]
  /** Its docks, to draw. */
  docks: Dock[]
  /** Where each craft of each of its flotillas lies, by flotilla. */
  craft: Map<number, Berth[]>
}

/** The grid's cell, in metres. */
const CELL_M = 12
/** How far from the base the grid reaches each way, in metres. */
const REACH_M = HARBOUR_REACH_M
/** Ships side by side at a berth: the fenders between them, in metres. */
const FENDER_M = 2
/** Water kept round a ship at a mooring, past her side and past each end, in metres, and as a share of her length. */
const MOORING_SIDE_M = 50
const MOORING_END_SHARE = 0.4
/** How much of a hull at a berth is let lie over the land the chart draws: her side is on the quay, and the grid is coarse. */
const ALONGSIDE_INSET_M = 10
/** Water kept round a ship at a berth, so moorings keep off her. */
const BERTH_GAP_M = 20
/** Half the width of a fairway kept clear of moorings, in metres. */
const FAIRWAY_HALF_M = 110
/** Craft lie this many to a row, side by side, and this far apart. */
const CRAFT_PER_ROW = 10
const CRAFT_GAP_M = 1.5
/** How much a metre clear of the shore counts against a place for craft, as against a metre further from the base by water: they lie at the shore. */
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

/** The way ships at moorings lie where the base's record doesn't say: into the prevailing wind by latitude, near enough. */
export function prevailingHeading(lat: number): number {
  if (lat >= 30) return 315
  if (lat >= 0) return 60
  if (lat > -30) return 120
  return 270
}

/**
 * A base's ships' berths, its wrecks' and its flotillas' craft, worked out again when what lies there or the land
 * loaded about it changes. The ships' are the same whichever flotillas are given.
 */
export function harbourOf(base: BaseView, land: Land, flotillas: readonly FlotillaView[] = []): Harbour {
  const lon = chartLon(base.position.lon)
  const lat = base.position.lat
  const { near, key } = landNear(land, lon, lat)
  const lying = flotillas.filter(flotilla => flotilla.base === base.id && flotilla.taskForceId === undefined)
  const ships = base.ships.map(ship => `${ship.id}${ship.berth ? `@${ship.berth.name}/${ship.berth.slot ?? ''}` : ''}${ship.laidUp ? '!' : ''}`).join(',')
  const wrecks = (base.harbour?.wrecks ?? []).map(wreck => wreck.name).join(',')
  const id = `${base.id}:${key}:${ships}:${wrecks}:${lying.map(flotilla => `${flotilla.id}x${flotilla.count}`).join(',')}`
  const known = harbours.get(id)
  if (known) return known
  const made = layOut(base, lying, landGrid(land, near, lon, lat))
  if (harbours.size > 64) harbours.clear()
  harbours.set(id, made)
  return made
}

/** Kinds of berth a ship takes when the scenario gives her none: those she is built for first, as a share of a berth's length to make up. */
function preference(ship: ShipView, kind: BerthKind): number | undefined {
  switch (kind) {
    case 'aground':
    case 'boats':
      return undefined
    case 'buoy':
      return ship.type === 'submarine' ? 1 : 0.5
    case 'dryDock':
    case 'floatingDock':
      return ship.laidUp ? 0 : undefined
    case 'nest':
      return ship.type === 'destroyer' || ship.type === 'submarine' || ship.type === 'tender' ? 0 : 0.8
    case 'pier':
      return ship.type === 'submarine' ? 0.6 : 0.2
    case 'quay':
      return ship.type === 'submarine' ? undefined : 0.2
    case 'seaplane':
      return ship.type === 'seaplaneTender' || ship.type === 'seaplaneCarrier' ? 0 : 1
    case 'submarinePier':
      return ship.type === 'submarine' ? 0 : undefined
  }
}

/** Berths a ship lies alongside: the first ship's side is on the berth's position, not her middle. */
const ALONGSIDE: ReadonlySet<BerthKind> = new Set(['boats', 'pier', 'quay', 'submarinePier'])

function layOut(base: BaseView, flotillas: readonly FlotillaView[], grid: Grid): Harbour {
  const { size } = grid
  const half = size / 2
  const harbour = base.harbour
  const toPosition = (x: number, y: number): Position => ({
    lat: grid.lat + ((half - y) * CELL_M) / METRES_PER_DEGREE,
    lon: fromChartLon(grid.lon + ((x - half) * CELL_M) / grid.eastPerDegree),
  })
  const toGrid = (position: Position): [number, number] => [
    half + ((chartLon(position.lon) - grid.lon) * grid.eastPerDegree) / CELL_M,
    half - ((position.lat - grid.lat) * METRES_PER_DEGREE) / CELL_M,
  ]
  const docks: Dock[] = (harbour?.berths ?? []).flatMap((berth): Dock[] => berth.kind === 'dryDock' || berth.kind === 'floatingDock'
    ? [{ kind: berth.kind, position: berth.position, heading: berth.heading, lengthM: berth.lengthM * 1.04, widthM: berth.widthM ?? berth.lengthM / 7 }]
    : [])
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
  if (start === -1) {
    const at = { position: base.position, heading: 0 }
    return { head: base.position, berths: base.ships.map(() => at), wrecks: (harbour?.wrecks ?? []).map(() => at), docks, craft: new Map(flotillas.map(flotilla => [flotilla.id, []])) }
  }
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
  const taken = new Uint8Array(size * size)

  // The fairways: the record's, and the way by water from the base to the edge of the grid nearest it, the sea.
  const fairway = new Uint8Array(size * size)
  const widen = (x: number, y: number): void => {
    const reach = FAIRWAY_HALF_M / CELL_M
    for (let row = Math.max(0, Math.floor(y - reach)); row <= Math.min(size - 1, Math.ceil(y + reach)); row++) {
      for (let col = Math.max(0, Math.floor(x - reach)); col <= Math.min(size - 1, Math.ceil(x + reach)); col++) {
        if (Math.hypot(col + 0.5 - x, row + 0.5 - y) <= reach) fairway[row * size + col] = 1
      }
    }
  }
  for (const line of harbour?.fairways ?? []) {
    for (let index = 0; index + 1 < line.length; index++) {
      const [x1, y1] = toGrid(line[index] as Position)
      const [x2, y2] = toGrid(line[index + 1] as Position)
      const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 2))
      for (let step = 0; step <= steps; step++) widen(x1 + ((x2 - x1) * step) / steps, y1 + ((y2 - y1) * step) / steps)
    }
  }
  let edge = -1
  for (let index = 0; index < size; index++) {
    for (const at of [index, (size - 1) * size + index, index * size, index * size + size - 1]) {
      if ((byWater[at] as number) >= 0 && (edge === -1 || (byWater[at] as number) < (byWater[edge] as number))) edge = at
    }
  }
  for (let at = edge; at !== -1 && at !== start;) {
    const col = at % size
    const row = (at - col) / size
    widen(col + 0.5, row + 0.5)
    let next = -1
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const x = col + dx
      const y = row + dy
      if (x < 0 || y < 0 || x >= size || y >= size) continue
      if ((byWater[y * size + x] as number) === (byWater[at] as number) - 1) next = y * size + x
    }
    at = next
  }

  /**
   * The cells under a hull (its middle at a place on the grid, on a heading) and the water kept round it, or
   * undefined if any is land (or, with `free`, taken or in a fairway). `inset` trims the hull, in metres, for a ship
   * alongside: her side is on the quay.
   */
  const footprint = (x: number, y: number, heading: number, lengthM: number, beamM: number, free: boolean, inset = 0): number[] | undefined => {
    const radians = heading * (Math.PI / 180)
    const ax = Math.sin(radians)
    const ay = -Math.cos(radians)
    const halfLength = Math.max(0, lengthM / 2 - inset) / CELL_M
    const halfBeam = Math.max(0, beamM / 2 - inset) / CELL_M
    const cells: number[] = []
    for (let along = -halfLength; along <= halfLength + 1e-9; along += 0.5) {
      for (let across = -halfBeam; across <= halfBeam + 1e-9; across += 0.5) {
        const col = Math.floor(x + ax * along - ay * across)
        const row = Math.floor(y + ay * along + ax * across)
        if (col < 0 || row < 0 || col >= size || row >= size) return undefined
        const at = row * size + col
        if (grid.land[at] || (free && (taken[at] || fairway[at]))) return undefined
        cells.push(at)
      }
    }
    return cells
  }
  const take = (cells: readonly number[]): void => {
    for (const cell of cells) taken[cell] = 1
  }

  // The berths of the record: who lies in each place of each, the wrecks first, then the ships the scenario put there.
  const berths = harbour?.berths ?? []
  interface Occupant { lengthM: number; beamM: number; ship?: number; wreck?: number }
  const occupants = berths.map(berth => new Array<Occupant | undefined>(berth.abreast ?? 1).fill(undefined))
  const berthIndex = new Map(berths.map((berth, index) => [berth.name, index]))
  ;(harbour?.wrecks ?? []).forEach((wreck, index) => {
    const at = berthIndex.get(wreck.berth)
    const places = at === undefined ? undefined : occupants[at]
    if (places && wreck.slot < places.length && !places[wreck.slot]) places[wreck.slot] = { lengthM: wreck.lengthM, beamM: wreck.beamM, wreck: index }
  })
  const unberthed: number[] = []
  base.ships.forEach((ship, index) => {
    const at = ship.berth ? berthIndex.get(ship.berth.name) : undefined
    const places = at === undefined ? undefined : occupants[at]
    const slot = places && (ship.berth?.slot !== undefined && !places[ship.berth.slot] ? ship.berth.slot : places.findIndex(place => !place))
    if (places && slot !== undefined && slot >= 0 && slot < places.length) places[slot] = { lengthM: ship.lengthM, beamM: ship.beamM, ship: index }
    else unberthed.push(index)
  })
  // The rest, the biggest first (those laid up before them, for the docks), each to the free berth that fits her best.
  unberthed.sort((a, b) => {
    const one = base.ships[a] as ShipView
    const other = base.ships[b] as ShipView
    return Number(!!other.laidUp) - Number(!!one.laidUp) || other.lengthM - one.lengthM || a - b
  })
  const moored: number[] = []
  for (const index of unberthed) {
    const ship = base.ships[index] as ShipView
    let best: { at: number; slot: number; score: number } | undefined
    berths.forEach((berth, at) => {
      const liking = preference(ship, berth.kind)
      if (liking === undefined || berth.lengthM < ship.lengthM) return
      const slot = (occupants[at] as (Occupant | undefined)[]).findIndex(place => !place)
      if (slot < 0) return
      const score = liking + (berth.lengthM - ship.lengthM) / ship.lengthM + slot * 0.3
      if (!best || score < best.score) best = { at, slot, score }
    })
    if (best) (occupants[best.at] as (Occupant | undefined)[])[best.slot] = { lengthM: ship.lengthM, beamM: ship.beamM, ship: index }
    else moored.push(index)
  }
  const shipBerths = new Array<Berth | undefined>(base.ships.length).fill(undefined)
  const wreckBerths = new Array<Berth | undefined>(harbour?.wrecks.length ?? 0).fill(undefined)
  berths.forEach((berth, at) => {
    const places = occupants[at] as (Occupant | undefined)[]
    const out = berth.heading + ((berth.outboard ?? 'starboard') === 'starboard' ? 90 : -90)
    const ox = Math.sin(out * (Math.PI / 180))
    const oy = -Math.cos(out * (Math.PI / 180))
    const [bx, by] = toGrid(berth.position)
    const dock = berth.kind === 'dryDock' || berth.kind === 'floatingDock'
    // Each place's middle out from the berth's position: the empty ones as wide as the one inboard of them.
    let across = 0
    let lastBeam = places.find(place => place)?.beamM ?? 0
    places.forEach((place, slot) => {
      const beam = place?.beamM ?? lastBeam
      across += slot === 0 ? (ALONGSIDE.has(berth.kind) ? beam / 2 + FENDER_M : 0) : lastBeam / 2 + FENDER_M + beam / 2
      lastBeam = beam
      if (!place) return
      const x = bx + (ox * across) / CELL_M
      const y = by + (oy * across) / CELL_M
      const cells = dock ? [] : footprint(x, y, berth.heading, place.lengthM, place.beamM, false, ALONGSIDE_INSET_M)
      if (!cells) {
        // The coast has land where the record has her: she lies elsewhere.
        if (place.ship !== undefined) moored.push(place.ship)
        return
      }
      take(footprint(x, y, berth.heading, place.lengthM + 2 * BERTH_GAP_M, place.beamM + 2 * BERTH_GAP_M, false) ?? cells)
      const lying = { position: toPosition(x, y), heading: berth.heading, at: berth.name }
      if (place.ship !== undefined) shipBerths[place.ship] = lying
      if (place.wreck !== undefined) wreckBerths[place.wreck] = lying
    })
  })
  for (const dock of docks) {
    const [x, y] = toGrid(dock.position)
    for (const cell of footprint(x, y, dock.heading, dock.lengthM, dock.widthM, false) ?? []) taken[cell] = 1
  }

  // Those with no berth at moorings in the open water, the nearest the base by water first, bows the prevailing way.
  const prevailing = harbour?.mooringHeading ?? prevailingHeading(base.position.lat)
  const candidates: number[] = []
  for (let row = 0; row < size; row += 2) for (let col = 0; col < size; col += 2) if ((byWater[row * size + col] as number) >= 0) candidates.push(row * size + col)
  candidates.sort((a, b) => (byWater[a] as number) - (byWater[b] as number))
  moored.sort((a, b) => (base.ships[b] as ShipView).lengthM - (base.ships[a] as ShipView).lengthM || a - b)
  for (const index of moored) {
    const ship = base.ships[index] as ShipView
    const lengthM = ship.lengthM * (1 + 2 * MOORING_END_SHARE)
    const beamM = ship.beamM + 2 * MOORING_SIDE_M
    for (const at of candidates) {
      if (taken[at] || fairway[at] || (clear[at] as number) * CELL_M < beamM / 2) continue
      const x = (at % size) + 0.5
      const y = Math.floor(at / size) + 0.5
      const heading = [0, 30, -30, 60, -60, 90].map(turn => (((prevailing + turn) % 360) + 360) % 360).find(each => footprint(x, y, each, lengthM, beamM, true))
      if (heading === undefined) continue
      take(footprint(x, y, heading, lengthM, beamM, true) as number[])
      shipBerths[index] = { position: toPosition(x, y), heading }
      break
    }
  }

  // The craft: in rows at the boat berths, then along the shore near the base, bows to it.
  const craft = new Map<number, Berth[]>()
  const boats = berths.flatMap((berth, at) => (berth.kind === 'boats' && !(occupants[at] as (Occupant | undefined)[]).some(place => place) ? [berth] : []))
  const spots = candidates.filter(at => (clear[at] as number) * CELL_M < 60).sort((a, b) => (byWater[a] as number) + CLEAR_WEIGHT * (clear[a] as number) - ((byWater[b] as number) + CLEAR_WEIGHT * (clear[b] as number)))
  for (const flotilla of flotillas) {
    const count = Math.min(flotilla.count, 60)
    const lengthM = flotilla.lengthM
    const beamM = flotilla.lengthM / 5
    const laid: Berth[] = []
    /** Lays `count` craft in rows from a row's first craft's middle: side by side along `along`, each row astern of the last. */
    const rows = (x: number, y: number, heading: number, along: number, perRow: number): Berth[] => {
      const sx = Math.sin(along * (Math.PI / 180))
      const sy = -Math.cos(along * (Math.PI / 180))
      const bx = -Math.sin(heading * (Math.PI / 180))
      const by = Math.cos(heading * (Math.PI / 180))
      return Array.from({ length: count - laid.length }, (_, each) => {
        const side = ((each % perRow) * (beamM + CRAFT_GAP_M)) / CELL_M
        const astern = (Math.floor(each / perRow) * (lengthM + CRAFT_GAP_M * 2)) / CELL_M
        return { position: toPosition(x + sx * side + bx * astern, y + sy * side + by * astern), heading }
      })
    }
    while (boats.length > 0 && laid.length < count) {
      const berth = boats.shift() as (typeof boats)[number]
      const perRow = berth.abreast ?? 1
      const [x, y] = toGrid(berth.position)
      const inward = berth.heading + 180
      // The first row's sterns are off the berth's position: they lie bows in to it.
      const sx = x + (Math.sin(inward * (Math.PI / 180)) * (lengthM / 2 + FENDER_M)) / CELL_M
      const sy = y - (Math.cos(inward * (Math.PI / 180)) * (lengthM / 2 + FENDER_M)) / CELL_M
      const along = berth.heading + ((berth.outboard ?? 'starboard') === 'starboard' ? 90 : -90)
      const placed = rows(sx, sy, berth.heading, along, perRow).slice(0, perRow * 2)
      laid.push(...placed)
    }
    if (laid.length < count) {
      const left = count - laid.length
      const perRow = Math.min(CRAFT_PER_ROW, left)
      const rowCount = Math.ceil(left / perRow)
      const width = perRow * (beamM + CRAFT_GAP_M)
      const depth = rowCount * (lengthM + CRAFT_GAP_M * 2)
      for (const at of spots) {
        if (taken[at] || fairway[at]) continue
        const col = at % size
        const row = (at - col) / size
        // Along the shore: across the clearance's slope; the craft's bows to the shore, down the slope.
        const gx = (clear[row * size + Math.min(size - 1, col + 1)] as number) - (clear[row * size + Math.max(0, col - 1)] as number)
        const gy = (clear[Math.max(0, row - 1) * size + col] as number) - (clear[Math.min(size - 1, row + 1) * size + col] as number)
        if (gx === 0 && gy === 0) continue
        const shoreward = (Math.atan2(-gx, -gy) * 180) / Math.PI
        const along = shoreward + 90
        // The block's middle, a little off the shore.
        const away = (depth / 2 + 6) / CELL_M
        const x = col + 0.5 - Math.sin(shoreward * (Math.PI / 180)) * away
        const y = row + 0.5 + Math.cos(shoreward * (Math.PI / 180)) * away
        const cells = footprint(x, y, along, width + 6, depth + 6, true)
        if (!cells) continue
        take(cells)
        // The first row's first craft: at one end of the row nearest the shore.
        const fx = x - Math.sin(along * (Math.PI / 180)) * ((width - beamM) / 2 / CELL_M) + Math.sin(shoreward * (Math.PI / 180)) * ((depth - lengthM) / 2 / CELL_M)
        const fy = y + Math.cos(along * (Math.PI / 180)) * ((width - beamM) / 2 / CELL_M) - Math.cos(shoreward * (Math.PI / 180)) * ((depth - lengthM) / 2 / CELL_M)
        laid.push(...rows(fx, fy, ((shoreward % 360) + 360) % 360, along, perRow))
        break
      }
    }
    craft.set(flotilla.id, laid)
  }

  return {
    head,
    berths: shipBerths.map(each => each ?? { position: head, heading: 0 }),
    wrecks: wreckBerths.map(each => each ?? { position: head, heading: 0 }),
    docks,
    craft,
  }
}
