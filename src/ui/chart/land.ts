import type { MultiLineString, MultiPolygon } from 'geojson'
import { geoDistance } from 'd3-geo'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from '../../sim/world/extent.ts'

/**
 * The chart's land, from GSHHG (`doc/data/sources.md`, built by `scripts/buildLand.ts`): the whole chart at low
 * resolution in one file, and three finer levels in tiles, each tile loaded the first time it is looked at.
 */

interface LandShapes {
  polygons: number[][][]
  coastlines: number[][]
}

/** A piece of land as GeoJSON in chart longitude: its polygons to fill and its coastlines to draw. */
export interface LandPiece {
  fill: MultiPolygon
  coast: MultiLineString
}

export type CoastLevelName = 'i' | 'h' | 'f'

/** A tile of one of the finer levels: its level, its own box (without the overlap its polygons reach into) and its middle. */
export interface LandTile extends LandPiece {
  level: CoastLevelName
  box: { west: number; east: number; south: number; north: number }
  centre: [number, number]
}

/**
 * The finer levels, coarsest first, and the zoom (pixels to a degree) from which each is drawn: where a pixel is
 * larger than the level's own smoothing (GSHHG's 1 km, 200 m and full), so the coast never steps visibly from one
 * level to the next. Below the first, the whole chart at low resolution (5 km) is drawn.
 */
export const COAST_LEVELS: readonly { name: CoastLevelName; fromScale: number }[] = [
  { name: 'i', fromScale: 24 },
  { name: 'h', fromScale: 96 },
  { name: 'f', fromScale: 480 },
]

/** The most tiles of a level kept once loaded; the least recently drawn go first. */
const TILES_KEPT = 240

/** A tile's points are on a grid of this many to a degree, the same in every tile. */
const GRID = 1e5

interface CoastIndex {
  levels: { name: CoastLevelName; tileDegrees: number; tiles: string[] }[]
}

type TileSlot = { tile: LandTile; used: number } | 'loading' | 'missing'

/** The finer levels' tiles: which there are, those loaded, and the loading of those wanted. */
export class FineLand {
  private readonly levels = new Map<CoastLevelName, { tileDegrees: number; tiles: Set<string> }>()
  private readonly slots = new Map<string, TileSlot>()
  private readonly base: string
  private readonly onArrival: () => void
  private uses = 0

  constructor(index: CoastIndex, base: string, onArrival: () => void) {
    for (const level of index.levels) this.levels.set(level.name, { tileDegrees: level.tileDegrees, tiles: new Set(level.tiles) })
    this.base = base
    this.onArrival = onArrival
  }

  /** The finest level drawn at a zoom, or undefined below the first. */
  static levelAt(scale: number): CoastLevelName | undefined {
    let found: CoastLevelName | undefined
    for (const level of COAST_LEVELS) if (scale >= level.fromScale) found = level.name
    return found
  }

  /** The keys of a level's tiles within an arc (degrees) of a place, in chart longitude. */
  private tilesNear(name: CoastLevelName, centre: [number, number], reach: number): string[] {
    const level = this.levels.get(name)
    if (!level) return []
    const degrees = level.tileDegrees
    // A tile's corner is this far from its middle, near enough, and its polygons reach the overlap further.
    const half = degrees * 0.75
    const latFrom = Math.max(CHART_SOUTH, centre[1] - reach - half)
    const latTo = Math.min(CHART_NORTH, centre[1] + reach + half)
    const widest = Math.max(Math.abs(latFrom), Math.abs(latTo))
    const lonReach = widest >= 89 ? 180 : Math.min(180, (reach + half) / Math.cos(widest * (Math.PI / 180)))
    const firstRow = Math.max(0, Math.floor((CHART_NORTH - latTo) / degrees))
    const lastRow = Math.floor((CHART_NORTH - latFrom) / degrees)
    const firstCol = Math.max(0, Math.floor((centre[0] - lonReach - CHART_WEST) / degrees))
    const lastCol = Math.min(Math.ceil((CHART_EAST - CHART_WEST) / degrees) - 1, Math.floor((centre[0] + lonReach - CHART_WEST) / degrees))
    const keys: string[] = []
    const radians = (reach + half) * (Math.PI / 180)
    for (let row = firstRow; row <= lastRow; row++) {
      for (let col = firstCol; col <= lastCol; col++) {
        const key = `${col}-${row}`
        if (!level.tiles.has(key)) continue
        const middle: [number, number] = [CHART_WEST + (col + 0.5) * degrees, CHART_NORTH - (row + 0.5) * degrees]
        if (geoDistance(middle, centre) <= radians) keys.push(key)
      }
    }
    return keys
  }

  /**
   * The tiles to draw for a view at a zoom, within an arc (degrees) of its centre in chart longitude: the level the
   * zoom wants once all its tiles there have loaded (those not yet loaded are asked for), until then the finest level
   * whose tiles there all have. Undefined where none has, or below the first level: the whole chart's land is drawn.
   */
  inView(scale: number, centre: [number, number], reach: number): { level: CoastLevelName; tiles: LandTile[] } | undefined {
    const wanted = FineLand.levelAt(scale)
    if (!wanted) return undefined
    const order = COAST_LEVELS.map(level => level.name)
    const wantedAt = order.indexOf(wanted)
    for (let at = wantedAt; at >= 0; at--) {
      const name = order[at] as CoastLevelName
      const tiles: LandTile[] = []
      let complete = true
      for (const key of this.tilesNear(name, centre, reach)) {
        const slot = this.slot(name, key, at === wantedAt)
        if (slot === 'missing') continue
        if (slot === 'loading' || slot === undefined) {
          complete = false
          continue
        }
        slot.used = ++this.uses
        tiles.push(slot.tile)
      }
      if (complete) return { level: name, tiles }
    }
    return undefined
  }

  /** A tile's slot, asking for it if it is wanted and not yet asked for. */
  private slot(level: CoastLevelName, key: string, ask: boolean): TileSlot | undefined {
    const id = `${level}/${key}`
    const slot = this.slots.get(id)
    if (slot || !ask) return slot
    this.slots.set(id, 'loading')
    const [col, row] = key.split('-').map(Number) as [number, number]
    const degrees = this.levels.get(level)?.tileDegrees ?? 1
    void fetch(`${this.base}world/coast/${id}.bin`)
      .then(response => {
        if (!response.ok) throw new Error(`${response.status}`)
        return response.arrayBuffer()
      })
      .then(bytes => {
        this.slots.set(id, { tile: readTile(bytes, level, degrees, col, row), used: ++this.uses })
        this.forget(level)
        this.onArrival()
      }, () => {
        // Drawn without it, from the level above, rather than asked for again on every frame.
        this.slots.set(id, 'missing')
        this.onArrival()
      })
    return 'loading'
  }

  /** Lets the least recently drawn tiles of a level go once more than `TILES_KEPT` are loaded. */
  private forget(level: CoastLevelName): void {
    const loaded: [string, number][] = []
    for (const [id, slot] of this.slots) if (typeof slot === 'object' && id.startsWith(`${level}/`)) loaded.push([id, slot.used])
    if (loaded.length <= TILES_KEPT) return
    loaded.sort((a, b) => a[1] - b[1])
    for (const [id] of loaded.slice(0, loaded.length - TILES_KEPT)) this.slots.delete(id)
  }

  /** The finest loaded tile with a place, in chart longitude, inside its own box. */
  tileAt(lon: number, lat: number): LandTile | undefined {
    for (const name of ['f', 'h', 'i'] as const) {
      const level = this.levels.get(name)
      if (!level) continue
      const col = Math.floor((lon - CHART_WEST) / level.tileDegrees)
      const row = Math.floor((CHART_NORTH - lat) / level.tileDegrees)
      const slot = this.slots.get(`${name}/${col}-${row}`)
      if (typeof slot === 'object') return slot.tile
    }
    return undefined
  }
}

/** Reads a tile's file (`tileFile` in `scripts/buildLand.ts`): its polygons, and its coast worked out from their rings. */
export function readTile(bytes: ArrayBuffer, level: CoastLevelName, degrees: number, col: number, row: number): LandTile {
  const view = new DataView(bytes)
  if (view.getUint32(0, true) !== 0x31434b4b) throw new Error('This is not a coast tile.')
  const polygonCount = view.getUint32(4, true)
  let at = 8
  const ringCounts: number[] = []
  for (let polygon = 0; polygon < polygonCount; polygon++, at += 4) ringCounts.push(view.getUint32(at, true))
  const rings = ringCounts.reduce((sum, count) => sum + count, 0)
  const pointCounts: number[] = []
  for (let ring = 0; ring < rings; ring++, at += 4) pointCounts.push(view.getUint32(at, true))
  const west = CHART_WEST + col * degrees
  const north = CHART_NORTH - row * degrees
  const box = { west, east: Math.min(CHART_EAST, west + degrees), south: Math.max(CHART_SOUTH, north - degrees), north }
  const fill: [number, number][][][] = []
  const coast: [number, number][][] = []
  let ring = 0
  for (const count of ringCounts) {
    const polygon: [number, number][][] = []
    for (let index = 0; index < count; index++, ring++) {
      const points = pointCounts[ring] as number
      const xs = new Int32Array(points)
      const ys = new Int32Array(points)
      xs[0] = view.getInt32(at, true)
      ys[0] = view.getInt32(at + 4, true)
      at += 8
      for (let point = 1; point < points; point++, at += 4) {
        xs[point] = (xs[point - 1] as number) + view.getInt16(at, true)
        ys[point] = (ys[point - 1] as number) + view.getInt16(at + 2, true)
      }
      const closed: [number, number][] = []
      for (let point = 0; point < points; point++) closed.push([(xs[point] as number) / GRID, (ys[point] as number) / GRID])
      closed.push(closed[0] as [number, number])
      polygon.push(closed)
      coastOfRing(xs, ys, box, coast)
    }
    fill.push(polygon)
  }
  return {
    fill: { type: 'MultiPolygon', coordinates: fill },
    coast: { type: 'MultiLineString', coordinates: coast },
    level,
    box,
    centre: [(box.west + box.east) / 2, (box.north + box.south) / 2],
  }
}

/**
 * A ring's coast within a tile's own box: each edge cut to the box, so the coast of two tiles meets at their common
 * side without a gap or a stroke drawn twice (both cut the same edge at the same place), leaving out the edges
 * clipping left along the chart's edges, which aren't coast. The ring is on the tiles' grid.
 */
function coastOfRing(xs: Int32Array, ys: Int32Array, box: LandTile['box'], into: [number, number][][]): void {
  const west = box.west * GRID
  const east = box.east * GRID
  const south = box.south * GRID
  const north = box.north * GRID
  const chartWest = CHART_WEST * GRID
  const chartEast = CHART_EAST * GRID
  const chartNorth = CHART_NORTH * GRID
  const chartSouth = CHART_SOUTH * GRID
  let run: [number, number][] | undefined
  const count = xs.length
  for (let index = 0; index < count; index++) {
    const next = (index + 1) % count
    const x1 = xs[index] as number
    const y1 = ys[index] as number
    const x2 = xs[next] as number
    const y2 = ys[next] as number
    if ((x1 === x2 && (x1 === chartWest || x1 === chartEast)) || (y1 === y2 && (y1 === chartNorth || y1 === chartSouth))) {
      run = undefined
      continue
    }
    // Liang-Barsky: the part of the edge from t0 to t1 lies in the box.
    const dx = x2 - x1
    const dy = y2 - y1
    let t0 = 0
    let t1 = 1
    let inside = true
    for (const [p, q] of [[-dx, x1 - west], [dx, east - x1], [-dy, y1 - south], [dy, north - y1]] as const) {
      if (p === 0) {
        if (q < 0) inside = false
        continue
      }
      const t = q / p
      if (p < 0) {
        if (t > t1) inside = false
        else if (t > t0) t0 = t
      } else if (t < t0) inside = false
      else if (t < t1) t1 = t
    }
    if (!inside || t1 <= t0) {
      run = undefined
      continue
    }
    const from: [number, number] = t0 === 0 ? [x1 / GRID, y1 / GRID] : [(x1 + dx * t0) / GRID, (y1 + dy * t0) / GRID]
    const to: [number, number] = t1 === 1 ? [x2 / GRID, y2 / GRID] : [(x1 + dx * t1) / GRID, (y1 + dy * t1) / GRID]
    if (!run || t0 !== 0) {
      run = [from]
      into.push(run)
    }
    run.push(to)
    if (t1 !== 1) run = undefined
  }
}

export interface Land {
  /** The whole chart at low resolution. */
  coarse: LandPiece | undefined
  /** The finer levels' tiles; undefined until their index has loaded. */
  fine: FineLand | undefined
}

function points(flat: number[], close: boolean): [number, number][] {
  const list: [number, number][] = []
  for (let index = 0; index + 1 < flat.length; index += 2) list.push([flat[index] as number, flat[index + 1] as number])
  if (close && list[0]) list.push(list[0])
  return list
}

function toPiece(shapes: LandShapes): LandPiece {
  return {
    fill: { type: 'MultiPolygon', coordinates: shapes.polygons.map(rings => rings.map(ring => points(ring, true))) },
    coast: { type: 'MultiLineString', coordinates: shapes.coastlines.map(line => points(line, false)) },
  }
}

export async function loadCoarseLand(): Promise<LandPiece> {
  const response = await fetch(`${import.meta.env.BASE_URL}world/land.json`)
  return toPiece(await response.json() as LandShapes)
}

/** The finer levels' index; their tiles load as they are first looked at, each arrival calling `onArrival`. */
export async function loadFineLand(onArrival: () => void): Promise<FineLand> {
  const response = await fetch(`${import.meta.env.BASE_URL}world/coast/index.json`)
  return new FineLand(await response.json() as CoastIndex, import.meta.env.BASE_URL, onArrival)
}

function inRing(ring: readonly (readonly number[])[], lon: number, lat: number): boolean {
  let inside = false
  for (let index = 0, last = ring.length - 1; index < ring.length; last = index++) {
    const [x1, y1] = ring[index] as [number, number]
    const [x2, y2] = ring[last] as [number, number]
    if (y1 > lat !== y2 > lat && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) inside = !inside
  }
  return inside
}

function inPiece(piece: LandPiece, lon: number, lat: number): boolean {
  return piece.fill.coordinates.some(rings => rings[0] !== undefined && inRing(rings[0], lon, lat) && !rings.slice(1).some(hole => inRing(hole, lon, lat)))
}

/** The land a place, in chart longitude, is judged by: the finest tile loaded there, else the whole chart's; and a key that changes when it does. */
export function drawnLandAt(land: Land, lon: number, lat: number): { piece: LandPiece | undefined; key: string } {
  const tile = land.fine?.tileAt(lon, lat)
  if (tile) return { piece: tile, key: `${tile.level}/${tile.box.west},${tile.box.north}` }
  return { piece: land.coarse, key: land.coarse ? 'coarse' : 'none' }
}

/** Whether a place, in chart longitude, is on the land as the chart draws it: the finest tile loaded there, else the whole chart's. */
export function isDrawnLand(land: Land, lon: number, lat: number): boolean {
  const { piece } = drawnLandAt(land, lon, lat)
  return piece ? inPiece(piece, lon, lat) : false
}
