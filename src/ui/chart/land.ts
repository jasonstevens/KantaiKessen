import type { MultiLineString, MultiPolygon } from 'geojson'
import { geoDistance } from 'd3-geo'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from '../../sim/world/extent.ts'
import { type Box, CURVE_INFLUENCE_DEGREES, CURVE_INFLUENCE_EAST_DEGREES, clipRingToBox, curveRing } from './coastCurve.ts'
import { MAX_SCALE } from './projection.ts'

/**
 * The chart's land, from GSHHG (`doc/data/sources.md`, built by `scripts/buildLand.ts`): the whole chart at low
 * resolution in one file, and three finer levels in tiles, each tile loaded the first time it is looked at. In the
 * confined waters and main harbours, OpenStreetMap's coast over GSHHG's full level close in (`scripts/buildOsmCoast.ts`;
 * `doc/interface.md`, "The OpenStreetMap coast"), blended into it at the areas' edges and as the zoom comes in.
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

export type CoastLevelName = 'i' | 'h' | 'f' | 'o'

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
export const COAST_LEVELS: readonly { name: Exclude<CoastLevelName, 'o'>; fromScale: number }[] = [
  { name: 'i', fromScale: 24 },
  { name: 'h', fromScale: 96 },
  { name: 'f', fromScale: 480 },
]

/** The most tiles of a level kept once loaded; the least recently drawn go first. */
const TILES_KEPT = 240

/** A tile's points are on a grid of this many to a degree, the same in every tile. */
const GRID = 1e5

/**
 * The full level is drawn curved through its corners (`coastCurve.ts`), in steps as fine as the zoom wants: a step
 * for each fourfold zoom from the level's first, the curves drawn in straight steps no further than a quarter of a
 * pixel off them at the closest zoom of the step. Each step cuts a tile into pieces half the size of the step
 * before's, so close in only the pieces in view are curved and drawn, not the whole of a tile two degrees across.
 */
const CURVE_FROM = 480
const CURVE_STEPS = 5
const CURVE_TOLERANCE_PIXELS = 0.25
/**
 * How far a curved piece's land reaches past its side, in degrees, at the first step and halved at each after: a few
 * pixels, so no hairline of sea shows between two pieces. Its coast is cut at its side.
 */
const CURVE_OVERLAP = 0.01
/** The most curved pieces kept once made; the least recently drawn go first. */
const PIECES_KEPT = 600

/** The step of the curving a zoom wants (`CURVE_STEPS`). */
export function curveStep(scale: number): number {
  return Math.max(0, Math.min(CURVE_STEPS - 1, Math.floor(Math.log(scale / CURVE_FROM) / Math.log(4))))
}

/** The furthest, in degrees, the straight steps a curve is drawn in stray from it at a step: a fraction of a pixel at its closest zoom. */
export function curveTolerance(step: number): number {
  return CURVE_TOLERANCE_PIXELS / Math.min(MAX_SCALE, CURVE_FROM * 4 ** (step + 1))
}

export interface CoastIndex {
  /** How far, in degrees, each tile's polygons reach past its side. */
  overlap: number
  levels: { name: CoastLevelName; tileDegrees: number; tiles: string[] }[]
}

/** An area of OpenStreetMap's coast: a box in chart longitude. */
export interface OsmArea extends Box {
  name: string
}

/** OpenStreetMap's coast's index (`public/world/osm/index.json`). */
export interface OsmIndex {
  tileDegrees: number
  /** How far, in degrees, its tiles' polygons reach past their side, never past their area's. */
  overlap: number
  /** How far inside an area's edge, in degrees of arc, the chart blends GSHHG's coast into OpenStreetMap's. */
  blend: number
  areas: OsmArea[]
  tiles: string[]
}

/**
 * The wartime coast's index (`public/world/wartime/index.json`): where it was traced from wartime maps, its tiles
 * draw the coast inside OpenStreetMap's, which is cut away there. Its tiles share OpenStreetMap's grid and are drawn
 * with them, as one.
 */
export interface WartimeIndex {
  tileDegrees: number
  tiles: string[]
}

/**
 * The zooms over which OpenStreetMap's coast comes in over GSHHG's, blended from none at the first to all at the
 * second: from where GSHHG's and OpenStreetMap's coasts differ by a pixel or two, so the blend is gentle, to before
 * ships are drawn to scale (`BATTLE_SCALE`), so they lie in the harbours as they are drawn.
 */
export const OSM_FROM = 700
export const OSM_FULL = 1400

/** How much of OpenStreetMap's coast is drawn at a zoom, from 0 to 1. */
export function osmZoomWeight(scale: number): number {
  return Math.max(0, Math.min(1, Math.log(scale / OSM_FROM) / Math.log(OSM_FULL / OSM_FROM)))
}

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

/**
 * How much of OpenStreetMap's coast is drawn at a place, in chart longitude, from 0 to 1: 1 within its areas, rising
 * across a band inside each edge (`blend`, degrees of arc), 0 outside. The globe's shaders work it out the same way
 * (`globeGl.ts`).
 */
export function osmPlaceWeight(areas: readonly Box[], blend: number, lon: number, lat: number): number {
  let most = 0
  const across = Math.cos(lat * (Math.PI / 180))
  for (const area of areas) {
    const x = (Math.min(lon - area.west, area.east - lon) * across) / blend
    const y = Math.min(lat - area.south, area.north - lat) / blend
    if (x <= 0 || y <= 0) continue
    most = Math.max(most, smooth(x) * smooth(y))
  }
  return most
}

/** Whether a box lies wholly inside an area's part where only OpenStreetMap's coast is drawn. */
function insideOsm(areas: readonly Box[], blend: number, box: Box): boolean {
  return areas.some(area => {
    const across = Math.cos(Math.max(Math.abs(box.south), Math.abs(box.north)) * (Math.PI / 180))
    return box.west >= area.west + blend / across && box.east <= area.east - blend / across && box.south >= area.south + blend && box.north <= area.north - blend
  })
}

/** OpenStreetMap's coast in view, with how much of it is drawn at the zoom. */
export interface OsmInView {
  tiles: LandTile[]
  zoomWeight: number
  areas: readonly OsmArea[]
  blend: number
}

/** A tile's polygons as its file has them: each ring a flat list of longitude then latitude, with the outer ring's bounds. */
interface TileRings {
  polygons: number[][][]
  bounds: Box[]
}

type TileSlot = { tile: LandTile; rings: TileRings; used: number } | 'loading' | 'missing'

/** OpenStreetMap's tiles that wholly lie in one of its areas' boxes, or touch one: by key. */
type OsmSlot = { tile: LandTile; rings: TileRings; used: number } | 'loading' | 'missing'

/** The finer levels' tiles: which there are, those loaded, and the loading of those wanted. */
export class FineLand {
  private readonly levels = new Map<CoastLevelName, { tileDegrees: number; tiles: Set<string> }>()
  private readonly slots = new Map<string, TileSlot>()
  /** The full level's tiles curved, in pieces by step: undefined where a piece has no land. */
  private readonly pieces = new Map<string, { piece: LandTile | undefined; used: number }>()
  private readonly base: string
  private readonly onArrival: () => void
  private readonly overlap: number
  private uses = 0
  /** OpenStreetMap's coast: its index, and its tiles loaded or asked for. */
  readonly osm: OsmIndex | undefined
  private readonly osmTiles: Set<string>
  /** The wartime coast's tiles, each loaded with OpenStreetMap's tile of the same key. */
  private readonly wartimeTiles: Set<string>
  private readonly osmSlots = new Map<string, OsmSlot>()

  constructor(index: CoastIndex, base: string, onArrival: () => void, osm?: OsmIndex, wartime?: WartimeIndex) {
    this.overlap = index.overlap
    for (const level of index.levels) this.levels.set(level.name, { tileDegrees: level.tileDegrees, tiles: new Set(level.tiles) })
    this.base = base
    this.onArrival = onArrival
    this.osm = osm
    this.wartimeTiles = new Set(wartime && osm && wartime.tileDegrees === osm.tileDegrees ? wartime.tiles : [])
    this.osmTiles = new Set([...(osm?.tiles ?? []), ...this.wartimeTiles])
  }

  /** The finest level drawn at a zoom, or undefined below the first. */
  static levelAt(scale: number): Exclude<CoastLevelName, 'o'> | undefined {
    let found: Exclude<CoastLevelName, 'o'> | undefined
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
   * The full level's are its tiles curved, in the pieces of them in view.
   */
  inView(scale: number, centre: [number, number], reach: number): { level: CoastLevelName; tiles: LandTile[]; osm?: OsmInView } | undefined {
    const found = this.gshhgInView(scale, centre, reach)
    if (!found || found.level !== 'f') return found
    const osm = this.osmInView(scale, centre, reach)
    if (!osm) return found
    // Where only OpenStreetMap's coast is drawn, GSHHG's pieces wholly inside it are left out.
    const tiles = osm.zoomWeight >= 1 ? found.tiles.filter(tile => !insideOsm(osm.areas, osm.blend, tile.box)) : found.tiles
    return { level: found.level, tiles, osm }
  }

  /**
   * OpenStreetMap's tiles in view once the zoom is past `OSM_FROM` and all of them there have loaded (those not yet
   * loaded are asked for), so the coast changes once, whole; undefined until then, or where there are none.
   */
  private osmInView(scale: number, centre: [number, number], reach: number): OsmInView | undefined {
    const osm = this.osm
    if (!osm || scale < OSM_FROM) return undefined
    const degrees = osm.tileDegrees
    const half = degrees * 0.75
    const latFrom = Math.max(CHART_SOUTH, centre[1] - reach - half)
    const latTo = Math.min(CHART_NORTH, centre[1] + reach + half)
    const widest = Math.max(Math.abs(latFrom), Math.abs(latTo))
    const lonReach = widest >= 89 ? 180 : Math.min(180, (reach + half) / Math.cos(widest * (Math.PI / 180)))
    const view: Box = { west: centre[0] - lonReach, east: centre[0] + lonReach, south: latFrom, north: latTo }
    if (!osm.areas.some(area => area.west < view.east && area.east > view.west && area.south < view.north && area.north > view.south)) return undefined
    const radians = (reach + half) * (Math.PI / 180)
    const tiles: LandTile[] = []
    let complete = true
    const firstRow = Math.max(0, Math.floor((CHART_NORTH - latTo) / degrees))
    const lastRow = Math.floor((CHART_NORTH - latFrom) / degrees)
    const firstCol = Math.max(0, Math.floor((view.west - CHART_WEST) / degrees))
    const lastCol = Math.floor((view.east - CHART_WEST) / degrees)
    for (let row = firstRow; row <= lastRow; row++) {
      for (let col = firstCol; col <= lastCol; col++) {
        const key = `${col}-${row}`
        if (!this.osmTiles.has(key)) continue
        if (geoDistance([CHART_WEST + (col + 0.5) * degrees, CHART_NORTH - (row + 0.5) * degrees], centre) > radians) continue
        const slot = this.osmSlot(key)
        if (slot === 'missing') continue
        if (slot === 'loading') {
          complete = false
          continue
        }
        slot.used = ++this.uses
        tiles.push(slot.tile)
      }
    }
    if (!complete || tiles.length === 0) return undefined
    return { tiles, zoomWeight: osmZoomWeight(scale), areas: osm.areas, blend: osm.blend }
  }

  /** An OpenStreetMap tile's slot, asking for it the first time. */
  private osmSlot(key: string): OsmSlot {
    const slot = this.osmSlots.get(key)
    if (slot) return slot
    this.osmSlots.set(key, 'loading')
    const [col, row] = key.split('-').map(Number) as [number, number]
    const degrees = this.osm?.tileDegrees ?? 1
    const fetchTile = (directory: string): Promise<ArrayBuffer> => fetch(`${this.base}world/${directory}/o/${key}.bin`).then(response => {
      if (!response.ok) throw new Error(`${response.status}`)
      return response.arrayBuffer()
    })
    const files: Promise<ArrayBuffer>[] = []
    if (this.osm?.tiles.includes(key)) files.push(fetchTile('osm'))
    if (this.wartimeTiles.has(key)) files.push(fetchTile('wartime'))
    void Promise.all(files)
      .then(all => {
        const rings: TileRings = { polygons: [], bounds: [] }
        const lines: number[][] = []
        for (const bytes of all) {
          const tile = readOsmTile(bytes)
          rings.polygons.push(...tile.rings.polygons)
          rings.bounds.push(...tile.rings.bounds)
          lines.push(...tile.lines)
        }
        const box = tileBox(degrees, col, row)
        this.osmSlots.set(key, { tile: osmTile(rings.polygons, lines, box), rings, used: ++this.uses })
        this.forgetOsm()
        this.onArrival()
      }, () => {
        this.osmSlots.set(key, 'missing')
        this.onArrival()
      })
    return 'loading'
  }

  private forgetOsm(): void {
    const loaded: [string, number][] = []
    for (const [key, slot] of this.osmSlots) if (typeof slot === 'object') loaded.push([key, slot.used])
    if (loaded.length <= TILES_KEPT) return
    loaded.sort((a, b) => a[1] - b[1])
    for (const [key] of loaded.slice(0, loaded.length - TILES_KEPT)) this.osmSlots.delete(key)
  }

  /** The loaded OpenStreetMap tile with a place, in chart longitude, inside its own box, where that coast is drawn more than GSHHG's. */
  osmTileAt(lon: number, lat: number): LandTile | undefined {
    const osm = this.osm
    if (!osm || osmPlaceWeight(osm.areas, osm.blend, lon, lat) < 0.5) return undefined
    const slot = this.osmSlots.get(`${Math.floor((lon - CHART_WEST) / osm.tileDegrees)}-${Math.floor((CHART_NORTH - lat) / osm.tileDegrees)}`)
    return typeof slot === 'object' ? slot.tile : undefined
  }

  /**
   * The land's polygons as the chart draws it about a place, for laying ships out in a harbour: OpenStreetMap's tiles
   * loaded over the box where that coast is drawn, and GSHHG's finest loaded tiles over it for the rest, each a list
   * of polygons whose rings are flat lists of chart longitude and latitude; with a key that changes when they do.
   */
  ringsNear(box: Box): { osm: number[][][]; unknown: Box[]; areas: readonly Box[]; blend: number; gshhg: number[][][]; key: string } {
    const osm: number[][][] = []
    // OpenStreetMap's tiles with land in them not loaded yet (asked for here), where GSHHG's land stands in.
    const unknown: Box[] = []
    const keys: string[] = []
    const index = this.osm
    if (index) {
      const degrees = index.tileDegrees
      for (let row = Math.floor((CHART_NORTH - box.north) / degrees); row <= Math.floor((CHART_NORTH - box.south) / degrees); row++) {
        for (let col = Math.floor((box.west - CHART_WEST) / degrees); col <= Math.floor((box.east - CHART_WEST) / degrees); col++) {
          const key = `${col}-${row}`
          if (!this.osmTiles.has(key)) continue
          const slot = this.osmSlot(key)
          if (typeof slot !== 'object') {
            unknown.push(tileBox(degrees, col, row))
            continue
          }
          osm.push(...slot.rings.polygons)
          keys.push(`o${key}`)
        }
      }
    }
    const gshhg: number[][][] = []
    for (const name of ['f', 'h', 'i'] as const) {
      const level = this.levels.get(name)
      if (!level) continue
      let found = false
      for (let row = Math.floor((CHART_NORTH - box.north) / level.tileDegrees); row <= Math.floor((CHART_NORTH - box.south) / level.tileDegrees); row++) {
        for (let col = Math.floor((box.west - CHART_WEST) / level.tileDegrees); col <= Math.floor((box.east - CHART_WEST) / level.tileDegrees); col++) {
          const slot = this.slots.get(`${name}/${col}-${row}`)
          if (typeof slot !== 'object') continue
          gshhg.push(...slot.rings.polygons)
          keys.push(`${name}${col}-${row}`)
          found = true
        }
      }
      if (found) break
    }
    return { osm, unknown, areas: index?.areas ?? [], blend: index?.blend ?? 1, gshhg, key: keys.join(',') }
  }

  /** GSHHG's tiles to draw (`inView`). */
  private gshhgInView(scale: number, centre: [number, number], reach: number): { level: CoastLevelName; tiles: LandTile[] } | undefined {
    const wanted = FineLand.levelAt(scale)
    if (!wanted) return undefined
    const order = COAST_LEVELS.map(level => level.name)
    const wantedAt = order.indexOf(wanted)
    for (let at = wantedAt; at >= 0; at--) {
      const name = order[at] as CoastLevelName
      const loaded: { key: string; slot: Exclude<TileSlot, string> }[] = []
      let complete = true
      for (const key of this.tilesNear(name, centre, reach)) {
        const slot = this.slot(name, key, at === wantedAt)
        if (slot === 'missing') continue
        if (slot === 'loading' || slot === undefined) {
          complete = false
          continue
        }
        slot.used = ++this.uses
        loaded.push({ key, slot })
      }
      if (!complete) continue
      if (name === 'f') return { level: name, tiles: this.curved(loaded, scale, centre, reach) }
      return { level: name, tiles: loaded.map(each => each.slot.tile) }
    }
    return undefined
  }

  /** The pieces of the full level's tiles in view, curved at the step the zoom wants, made the first time they are wanted. */
  private curved(tiles: { key: string; slot: Exclude<TileSlot, string> }[], scale: number, centre: [number, number], reach: number): LandTile[] {
    const step = curveStep(scale)
    const across = 2 ** step
    const shown: LandTile[] = []
    for (const { key, slot } of tiles) {
      const { box } = slot.tile
      const size = (this.levels.get('f')?.tileDegrees ?? 2) / across
      const radians = (reach + size * 0.75) * (Math.PI / 180)
      for (let row = 0; row < across; row++) {
        const north = box.north - row * size
        const south = Math.max(box.south, north - size)
        if (south >= north) break
        for (let col = 0; col < across; col++) {
          const west = box.west + col * size
          const east = Math.min(box.east, west + size)
          if (west >= east) break
          if (step > 0 && geoDistance([(west + east) / 2, (north + south) / 2], centre) > radians) continue
          const id = `${key}/${step}/${col}-${row}`
          let made = this.pieces.get(id)
          if (!made) {
            made = { piece: curvedPiece(slot.rings, { west, east, south, north }, step, this.overlap), used: 0 }
            this.pieces.set(id, made)
          }
          made.used = ++this.uses
          if (made.piece) shown.push(made.piece)
        }
      }
    }
    if (this.pieces.size > PIECES_KEPT) {
      const byUse = [...this.pieces].sort((a, b) => a[1].used - b[1].used)
      for (const [id] of byUse.slice(0, this.pieces.size - PIECES_KEPT)) this.pieces.delete(id)
    }
    return shown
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
        const rings = readTileRings(bytes)
        this.slots.set(id, { tile: landTile(rings.polygons, tileBox(degrees, col, row), level), rings, used: ++this.uses })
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

  /** The finest loaded tile with a place, in chart longitude, inside its own box: GSHHG's own polygons, not curved. */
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

/** A tile's own box on the grid of tiles a number of degrees across. */
function tileBox(degrees: number, col: number, row: number): Box {
  const west = CHART_WEST + col * degrees
  const north = CHART_NORTH - row * degrees
  return { west, east: Math.min(CHART_EAST, west + degrees), south: Math.max(CHART_SOUTH, north - degrees), north }
}

/** Reads a tile's file (`tileFile` in `scripts/buildLand.ts`): its polygons, each ring a flat list in degrees. */
export function readTileRings(bytes: ArrayBuffer): TileRings {
  const view = new DataView(bytes)
  if (view.getUint32(0, true) !== 0x31434b4b) throw new Error('This is not a coast tile.')
  return readRings(view, 4).rings
}

/** A tile's polygons from the count of them at a place in its file, and where they end. */
function readRings(view: DataView, from: number): { rings: TileRings; end: number } {
  const polygonCount = view.getUint32(from, true)
  let at = from + 4
  const ringCounts: number[] = []
  for (let polygon = 0; polygon < polygonCount; polygon++, at += 4) ringCounts.push(view.getUint32(at, true))
  const rings = ringCounts.reduce((sum, count) => sum + count, 0)
  const pointCounts: number[] = []
  for (let ring = 0; ring < rings; ring++, at += 4) pointCounts.push(view.getUint32(at, true))
  const polygons: number[][][] = []
  const bounds: Box[] = []
  let ring = 0
  for (const count of ringCounts) {
    const polygon: number[][] = []
    for (let index = 0; index < count; index++, ring++) {
      const points = pointCounts[ring] as number
      const flat = new Array<number>(points * 2)
      // Added up on the grid in whole numbers, so every tile has a point at exactly the same place.
      let x = view.getInt32(at, true)
      let y = view.getInt32(at + 4, true)
      at += 8
      flat[0] = x / GRID
      flat[1] = y / GRID
      for (let point = 1; point < points; point++, at += 4) {
        x += view.getInt16(at, true)
        y += view.getInt16(at + 2, true)
        flat[point * 2] = x / GRID
        flat[point * 2 + 1] = y / GRID
      }
      polygon.push(flat)
    }
    polygons.push(polygon)
    bounds.push(boundsOf(polygon[0] ?? []))
  }
  return { rings: { polygons, bounds }, end: at }
}

/**
 * Reads an OpenStreetMap tile's file (`tileFile` in `scripts/buildOsmCoast.ts`): its polygons as a GSHHG tile's, then
 * its coast as lines of its own.
 */
export function readOsmTile(bytes: ArrayBuffer): { rings: TileRings; lines: number[][] } {
  const view = new DataView(bytes)
  if (view.getUint32(0, true) !== 0x314f4b4b) throw new Error('This is not an OpenStreetMap coast tile.')
  const { rings, end } = readRings(view, 4)
  const lineCount = view.getUint32(end, true)
  let at = end + 4
  const counts: number[] = []
  for (let line = 0; line < lineCount; line++, at += 4) counts.push(view.getUint32(at, true))
  const lines: number[][] = []
  for (const count of counts) {
    const flat = new Array<number>(count * 2)
    let x = view.getInt32(at, true)
    let y = view.getInt32(at + 4, true)
    at += 8
    flat[0] = x / GRID
    flat[1] = y / GRID
    for (let point = 1; point < count; point++, at += 4) {
      x += view.getInt16(at, true)
      y += view.getInt16(at + 2, true)
      flat[point * 2] = x / GRID
      flat[point * 2 + 1] = y / GRID
    }
    lines.push(flat)
  }
  return { rings, lines }
}

/** Reads a tile's file: its polygons, and its coast worked out from their rings. */
export function readTile(bytes: ArrayBuffer, level: CoastLevelName, degrees: number, col: number, row: number): LandTile {
  return landTile(readTileRings(bytes).polygons, tileBox(degrees, col, row), level)
}

function boundsOf(ring: readonly number[]): Box {
  const box = { west: Infinity, east: -Infinity, south: Infinity, north: -Infinity }
  for (let index = 0; index < ring.length; index += 2) {
    const x = ring[index] as number
    const y = ring[index + 1] as number
    if (x < box.west) box.west = x
    if (x > box.east) box.east = x
    if (y < box.south) box.south = y
    if (y > box.north) box.north = y
  }
  return box
}

/** A box grown by a number of degrees of longitude east and west and of latitude north and south, never past the chart. */
function grown(box: Box, byLon: number, byLat: number): Box {
  return {
    west: Math.max(CHART_WEST, box.west - byLon),
    east: Math.min(CHART_EAST, box.east + byLon),
    south: Math.max(CHART_SOUTH, box.south - byLat),
    north: Math.min(CHART_NORTH, box.north + byLat),
  }
}

/**
 * A piece of a full-level tile curved at a step: its land within a box, reaching a little past it, and its coast
 * within it. Its rings are first cut to the box grown by as far as a curve can be changed by points round it
 * (`CURVE_INFLUENCE_DEGREES`) past the overlap, then curved, then cut to the overlap, so what is drawn is the same as
 * curving GSHHG's whole polygon would give, and two pieces meet exactly. At the first step the piece is the whole
 * tile, whose file reaches `tileOverlap` degrees past its side (`scripts/buildLand.ts`); its own overlap east and west
 * is kept short enough that a curve within it is still that far from where the file was cut, however short a degree
 * of longitude is there. Undefined if the piece has no land.
 */
export function curvedPiece(rings: TileRings, box: Box, step: number, tileOverlap: number): LandTile | undefined {
  const influenceLon = CURVE_INFLUENCE_EAST_DEGREES
  const overlap = CURVE_OVERLAP / 2 ** step
  const overlapLon = Math.min(overlap, tileOverlap - influenceLon - 0.0005)
  const context = grown(box, overlapLon + influenceLon + 0.0005, overlap + CURVE_INFLUENCE_DEGREES + 0.0005)
  const kept = grown(box, overlapLon, overlap)
  const tolerance = curveTolerance(step)
  const polygons: number[][][] = []
  for (const [at, polygon] of rings.polygons.entries()) {
    const bounds = rings.bounds[at] as Box
    if (bounds.east < kept.west || bounds.west > kept.east || bounds.north < kept.south || bounds.south > kept.north) continue
    const curved: number[][] = []
    for (const [index, ring] of polygon.entries()) {
      const near = step === 0 ? ring : clipRingToBox(ring, context)
      const cut = near.length >= 6 ? clipRingToBox(curveRing(near, tolerance), kept) : []
      if (cut.length >= 6) curved.push(cut)
      // A polygon whose outer ring is cut away is gone, holes and all.
      else if (index === 0) break
    }
    if (curved.length > 0) polygons.push(curved)
  }
  return polygons.length > 0 ? landTile(polygons, box, 'f') : undefined
}

/** An OpenStreetMap tile from its polygons to fill and its coast's lines, which the build cut to its box. */
function osmTile(polygons: readonly (readonly number[])[][], lines: readonly number[][], box: Box): LandTile {
  const tile = landTile(polygons, box, 'o', false)
  tile.coast.coordinates = lines.map(line => {
    const points: [number, number][] = []
    for (let index = 0; index + 1 < line.length; index += 2) points.push([line[index] as number, line[index + 1] as number])
    return points
  })
  return tile
}

/** A tile, or a piece of one, from its polygons: their rings to fill, and its coast within its box. */
function landTile(polygons: readonly (readonly number[])[][], box: Box, level: CoastLevelName, coastFromRings = true): LandTile {
  const fill: [number, number][][][] = []
  const coast: [number, number][][] = []
  for (const polygon of polygons) {
    const rings: [number, number][][] = []
    for (const flat of polygon) {
      const closed: [number, number][] = []
      for (let index = 0; index + 1 < flat.length; index += 2) closed.push([flat[index] as number, flat[index + 1] as number])
      if (closed[0]) closed.push(closed[0])
      rings.push(wound(closed, rings.length === 0))
      if (coastFromRings) coastOfRing(flat, box, coast)
    }
    fill.push(rings)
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
 * A ring's coast within a box: each edge cut to the box, so the coast of two tiles or pieces meets at their common
 * side without a gap or a stroke drawn twice (both cut the same edge at the same place), leaving out the edges
 * clipping left along the chart's edges, which aren't coast.
 */
function coastOfRing(ring: readonly number[], box: Box, into: [number, number][][]): void {
  const { west, east, south, north } = box
  let run: [number, number][] | undefined
  const count = ring.length / 2
  for (let index = 0; index < count; index++) {
    const next = (index + 1) % count
    const x1 = ring[index * 2] as number
    const y1 = ring[index * 2 + 1] as number
    const x2 = ring[next * 2] as number
    const y2 = ring[next * 2 + 1] as number
    if ((x1 === x2 && (x1 === CHART_WEST || x1 === CHART_EAST)) || (y1 === y2 && (y1 === CHART_NORTH || y1 === CHART_SOUTH))) {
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
    const from: [number, number] = t0 === 0 ? [x1, y1] : [x1 + dx * t0, y1 + dy * t0]
    const to: [number, number] = t1 === 1 ? [x2, y2] : [x1 + dx * t1, y1 + dy * t1]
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

/**
 * A closed ring wound clockwise, or the other way for a lake's: d3-geo fills the side of a ring to its right. Rounding
 * its points to a grid turns a sliver of an island over now and then, and the whole globe but that island is then land.
 */
function wound(ring: [number, number][], clockwise: boolean): [number, number][] {
  let doubled = 0
  for (let index = 1; index < ring.length; index++) {
    const [x1, y1] = ring[index - 1] as [number, number]
    const [x2, y2] = ring[index] as [number, number]
    doubled += (x2 - x1) * (y2 + y1)
  }
  return doubled !== 0 && doubled > 0 !== clockwise ? ring.reverse() : ring
}

export function toPiece(shapes: LandShapes): LandPiece {
  return {
    fill: { type: 'MultiPolygon', coordinates: shapes.polygons.map(rings => rings.map((ring, index) => wound(points(ring, true), index === 0))) },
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
  const index = await response.json() as CoastIndex
  // OpenStreetMap's coast is drawn where it has come; the chart is whole without it.
  const osm = await fetch(`${import.meta.env.BASE_URL}world/osm/index.json`).then(each => (each.ok ? each.json() as Promise<OsmIndex> : undefined), () => undefined)
  const wartime = await fetch(`${import.meta.env.BASE_URL}world/wartime/index.json`).then(each => (each.ok ? each.json() as Promise<WartimeIndex> : undefined), () => undefined)
  return new FineLand(index, import.meta.env.BASE_URL, onArrival, osm, wartime)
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

/**
 * The land a place, in chart longitude, is judged by: OpenStreetMap's tile there where that coast is drawn more than
 * GSHHG's and it has loaded, else the finest tile loaded there, else the whole chart's; and a key that changes when
 * it does.
 */
export function drawnLandAt(land: Land, lon: number, lat: number): { piece: LandPiece | undefined; key: string } {
  const osm = land.fine?.osmTileAt(lon, lat)
  if (osm) return { piece: osm, key: `o/${osm.box.west},${osm.box.north}` }
  const tile = land.fine?.tileAt(lon, lat)
  if (tile) return { piece: tile, key: `${tile.level}/${tile.box.west},${tile.box.north}` }
  return { piece: land.coarse, key: land.coarse ? 'coarse' : 'none' }
}

/** Whether a place, in chart longitude, is on the land as the chart draws it: the finest tile loaded there, else the whole chart's. */
export function isDrawnLand(land: Land, lon: number, lat: number): boolean {
  const { piece } = drawnLandAt(land, lon, lat)
  return piece ? inPiece(piece, lon, lat) : false
}
