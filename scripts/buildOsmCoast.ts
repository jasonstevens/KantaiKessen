/**
 * Builds the chart's finest coast, and the land mask's finer level, from OpenStreetMap's land polygons for the
 * confined waters and main harbours (`AREAS`; `doc/data/sources.md`, "The OpenStreetMap coast"):
 *
 *   node scripts/buildOsmCoast.ts <directory of land-polygons-split-4326> [<date of the data, YYYY-MM-DD>]
 *   node scripts/buildOsmCoast.ts <directory> <date> --whole
 *
 * The directory holds `land_polygons.shp` from the processed coastline data at osmdata.openstreetmap.de ("Land
 * polygons", WGS84, large polygons split). Writes, under `public/world/osm/`:
 *
 * - tiles of the land in each area (`TILE_DEGREES` square, one file a tile), and `index.json` listing them and the
 *   areas. Unlike GSHHG's tiles they carry their coast as lines of its own: OSM's polygons are split into chunks that
 *   overlap, and the edges along the cuts are not coast.
 * - `land-mask.bin`: the land mask's finer level in the areas (`src/sim/world/landMask.ts`): each area's blocks and
 *   cells worked out again from this coast, and the cells the coast passes through cut into 8 by 8 cells of 1/1920°.
 * - the licence's notice (`README.TXT`, `LICENCE.TXT`).
 *
 * Inside an area everything is from OpenStreetMap and outside it nothing is (the OSMF's Collective Database
 * guideline), so GSHHG's files stay under their own licence. The chart blends the two only as it draws them.
 *
 * Where a wartime coast has been traced (`WARTIME`, made by `scripts/wartime/`), OpenStreetMap's land is cut away
 * inside its coverage and the wartime coast's tiles, in files of their own under `public/world/wartime/` (public
 * domain), draw it there; the land mask's finer level is worked out from both.
 *
 * Where OpenStreetMap's coastline closes a harbour's mouth and maps the harbour inside as a water area, so its land
 * polygons fill the harbour (`WATERS`, fetched by `scripts/fetchOsmWater.ts`), the water is cut out of the land, the
 * line across the mouth is left out of the coast, and the water's shores and islands are coast instead.
 *
 * With `--whole`, works out the tiles the whole chart would need at this level and reports their count and size, so
 * the cost of having it everywhere can be measured; nothing is written.
 */
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { geoArea } from 'd3-geo'
import polygonClipping, { type MultiPolygon as ClipMultiPolygon, type Ring as ClipRing } from 'polygon-clipping'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from '../src/sim/world/extent.ts'
import { BLOCKS_PER_DEGREE, CELLS_PER_BLOCK, FINE_PER_CELL, type FineArea, createLandMask, isLand, packFineLevel } from '../src/sim/world/landMask.ts'

type Ring = number[]
type Polygon = Ring[]

interface Box {
  west: number
  east: number
  south: number
  north: number
}

/**
 * The areas, each a box in chart longitude on the land mask's grid of blocks (1/12°). Their edges are kept in open
 * water where they can be, and where they cross a coast the chart blends the two coasts (`BLEND_DEGREES`).
 */
const AREAS: (Box & { name: string })[] = [
  { name: 'Balboa', west: 280.333333, east: 280.583333, south: 8.75, north: 9.0 },
  { name: 'Bali and Lombok Straits', west: 114.333333, east: 116.25, south: -9.0, north: -7.916667 },
  { name: 'Cavite, Manila Bay and Subic Bay', west: 120.166667, east: 121.083333, south: 14.25, north: 14.916667 },
  { name: 'Kure, Hashirajima and the Inland Sea', west: 130.833333, east: 135.5, south: 33.416667, north: 34.833333 },
  { name: 'Leyte Gulf and Surigao Strait', west: 124.916667, east: 126.0, south: 9.75, north: 11.333333 },
  { name: 'Maizuru', west: 135.166667, east: 135.5, south: 35.416667, north: 35.666667 },
  { name: 'Makassar Strait and Balikpapan', west: 116.25, east: 119.666667, south: -5.666667, north: 1.25 },
  { name: 'Oahu and Pearl Harbor', west: 201.666667, east: 202.416667, south: 21.166667, north: 21.75 },
  { name: 'Pago Pago', west: 189.166667, east: 189.416667, south: -14.416667, north: -14.166667 },
  { name: 'Puget Sound', west: 237.166667, east: 237.833333, south: 47.166667, north: 48.166667 },
  { name: 'Rabaul', west: 151.916667, east: 152.5, south: -4.5, north: -4.0 },
  { name: 'San Diego', west: 242.666667, east: 242.916667, south: 32.583333, north: 32.833333 },
  { name: 'San Francisco Bay', west: 237.416667, east: 237.833333, south: 37.583333, north: 38.166667 },
  { name: 'Sasebo', west: 129.5, east: 129.916667, south: 32.916667, north: 33.333333 },
  { name: 'Singapore and the Johor Strait', west: 103.5, east: 104.166667, south: 1.083333, north: 1.583333 },
  { name: 'Sunda Strait', west: 104.916667, east: 106.25, south: -6.916667, north: -5.416667 },
  { name: 'Surabaya and its approaches', west: 112.5, east: 113.25, south: -7.416667, north: -6.75 },
  { name: 'Sydney Harbour', west: 151.083333, east: 151.416667, south: -33.916667, north: -33.75 },
  { name: 'Tarakan', west: 117.416667, east: 117.916667, south: 3.0, north: 3.583333 },
  { name: 'The Solomons', west: 155.416667, east: 160.916667, south: -10.0, north: -5.833333 },
  { name: 'Tokyo Bay and Yokosuka', west: 139.5, east: 140.166667, south: 34.916667, north: 35.75 },
  { name: 'Trincomalee', west: 81.083333, east: 81.333333, south: 8.416667, north: 8.666667 },
  { name: 'Truk', west: 151.25, east: 152.25, south: 7.0, north: 7.833333 },
]
/**
 * The wartime coast's places, each a file `scripts/wartime/assemble.py` wrote: its land, its coast, its coverage (the
 * area inside which it replaces OpenStreetMap's) and its cut (where OpenStreetMap's land is cut away).
 */
const WARTIME = [
  'scripts/wartime/kure-1945.geojson',
  'scripts/wartime/yokosuka-1945.geojson',
]
/**
 * OpenStreetMap's waters its coastline closes off as land, each a file `scripts/fetchOsmWater.ts` wrote: Port Jackson,
 * whose coastline runs across the Heads.
 */
const WATERS = [
  'scripts/osm/port-jackson.geojson',
]
/** How far inside an area's edge the chart blends GSHHG's coast into this one, in degrees. */
const BLEND_DEGREES = 0.02
/** The tiles' size in degrees. */
const TILE_DEGREES = 0.25
/** Tiles overlap by this much, so no hairline of sea shows between two tiles of land. */
const TILE_OVERLAP = 0.002
/** Points are whole hundred-thousandths of a degree (about a metre), as in GSHHG's tiles. */
const GRID = 1e5
/** The longest an edge may be, in degrees, so a tile's 16-bit steps can hold it. */
const MAX_EDGE = 0.25

const [directory, date = 'unknown', flag] = process.argv.slice(2)
if (!directory) {
  console.error('Usage: node scripts/buildOsmCoast.ts <directory of land-polygons-split-4326> <date> [--whole]')
  process.exit(1)
}
const whole = flag === '--whole'
const started = Date.now()

// Areas must lie on the grid of blocks, so the mask's regional cut is whole blocks.
for (const area of AREAS) {
  for (const value of [area.west, area.east, area.south, area.north]) {
    if (Math.abs(value * BLOCKS_PER_DEGREE - Math.round(value * BLOCKS_PER_DEGREE)) > 1e-4) throw new Error(`${area.name} is not on the grid of blocks`)
  }
}
const snapped = (value: number): number => Math.round(value * BLOCKS_PER_DEGREE) / BLOCKS_PER_DEGREE
for (const area of AREAS) {
  area.west = snapped(area.west)
  area.east = snapped(area.east)
  area.south = snapped(area.south)
  area.north = snapped(area.north)
}

const CHART_BOX: Box = { west: CHART_WEST, east: CHART_EAST, south: CHART_SOUTH, north: CHART_NORTH }
const wanted: Box[] = whole ? [CHART_BOX] : AREAS

// ---------------------------------------------------------------------------------------------------------------
// The shapefile: a header of 100 bytes, then records of a big-endian header (number, length in 16-bit words) and a
// little-endian polygon: its type (5), its box, its parts and points, each point two doubles.

function chartX(lon: number): number {
  return lon < CHART_WEST - 1e-9 ? lon + 360 : lon
}

function overlaps(box: Box, other: Box): boolean {
  return box.west < other.east && box.east > other.west && box.south < other.north && box.north > other.south
}

interface Chunk {
  rings: Polygon
  bounds: Box
}

/** Reads the records in the boxes wanted, handing each to `onChunk`. */
function readChunks(onChunk: (chunk: Chunk) => void): void {
  const path = join(directory as string, 'land_polygons.shp')
  if (!existsSync(path)) throw new Error(`No ${path}`)
  const file = openSync(path, 'r')
  const head = Buffer.alloc(100)
  readSync(file, head, 0, 100, 0)
  const length = head.readInt32BE(24) * 2
  let kept = 0
  const recordHead = Buffer.alloc(8 + 36)
  let body = Buffer.alloc(1 << 20)
  let records = 0
  for (let at = 100; at < length;) {
    readSync(file, recordHead, 0, 44, at)
    const contentBytes = recordHead.readInt32BE(4) * 2
    const type = recordHead.readInt32LE(8)
    const next = at + 8 + contentBytes
    records++
    if (type !== 5) {
      at = next
      continue
    }
    const xmin = recordHead.readDoubleLE(12)
    const ymin = recordHead.readDoubleLE(20)
    const xmax = recordHead.readDoubleLE(28)
    const ymax = recordHead.readDoubleLE(36)
    // In chart longitude; a chunk is never across the date line, the data being split there.
    const west = chartX(xmin)
    const bounds: Box = { west, east: west + (xmax - xmin), south: ymin, north: ymax }
    if (!wanted.some(box => overlaps(box, bounds))) {
      at = next
      continue
    }
    if (body.length < contentBytes) body = Buffer.alloc(contentBytes * 2)
    readSync(file, body, 0, contentBytes, at + 8)
    const parts = body.readInt32LE(36)
    const points = body.readInt32LE(40)
    const starts: number[] = []
    for (let part = 0; part < parts; part++) starts.push(body.readInt32LE(44 + part * 4))
    starts.push(points)
    const shift = west - xmin
    const rings: Polygon = []
    for (let part = 0; part < parts; part++) {
      const ring: Ring = []
      for (let point = starts[part] as number; point < (starts[part + 1] as number); point++) {
        const offset = 44 + parts * 4 + point * 16
        ring.push(body.readDoubleLE(offset) + shift, body.readDoubleLE(offset + 8))
      }
      // A shapefile closes each ring by repeating its first point.
      if (ring.length >= 4 && ring[0] === ring[ring.length - 2] && ring[1] === ring[ring.length - 1]) ring.length -= 2
      if (ring.length >= 6) rings.push(ring)
    }
    // Outer rings first: a shapefile's outer rings are clockwise, its holes the other way; a record may hold several outers.
    if (rings.length > 0) {
      kept++
      onChunk({ rings, bounds })
    }
    at = next
  }
  closeSync(file)
  console.log(`${records} records read, ${kept} in the boxes wanted`)
}

/** Twice the signed area of a ring in its own degrees: positive anticlockwise. */
function signedArea(ring: Ring): number {
  let sum = 0
  for (let index = 0, last = ring.length - 2; index < ring.length; last = index, index += 2) sum += (ring[last] as number) * (ring[index + 1] as number) - (ring[index] as number) * (ring[last + 1] as number)
  return sum
}

/** A record's rings as polygons, each outer ring with the holes inside it. */
function polygonsOf(chunk: Chunk): Polygon[] {
  const outers: Polygon[] = []
  const holes: Ring[] = []
  for (const ring of chunk.rings) {
    if (signedArea(ring) < 0) outers.push([ring])
    else holes.push(ring)
  }
  for (const hole of holes) {
    const owner = outers.find(polygon => inRing(polygon[0] as Ring, hole[0] as number, hole[1] as number)) ?? outers[0]
    owner?.push(hole)
  }
  return outers
}

function inRing(ring: Ring, x: number, y: number): boolean {
  let inside = false
  for (let index = 0, last = ring.length - 2; index < ring.length; last = index, index += 2) {
    const x1 = ring[index] as number
    const y1 = ring[index + 1] as number
    const x2 = ring[last] as number
    const y2 = ring[last + 1] as number
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside
  }
  return inside
}

function boundsOf(ring: Ring): Box {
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

function reversed(ring: Ring): Ring {
  const out: Ring = new Array<number>(ring.length)
  for (let index = 0; index < ring.length; index += 2) {
    out[ring.length - 2 - index] = ring[index] as number
    out[ring.length - 1 - index] = ring[index + 1] as number
  }
  return out
}

/** Wound as d3-geo reads them: the outer ring round its inside, holes the other way (`scripts/buildLand.ts`). */
function windPolygon(polygon: Polygon): Polygon {
  return polygon.map((ring, index) => {
    const points: [number, number][] = []
    for (let at = 0; at < ring.length; at += 2) points.push([ring[at] as number, ring[at + 1] as number])
    points.push([ring[0] as number, ring[1] as number])
    const small = geoArea({ type: 'Polygon', coordinates: [points] }) < 2 * Math.PI
    return small === (index === 0) ? ring : reversed(ring)
  })
}

/** Clips a ring to one side of a line of constant longitude (axis 0) or latitude (axis 1) (Sutherland-Hodgman). */
function clipRing(ring: Ring, axis: 0 | 1, limit: number, keepAbove: boolean): Ring {
  const output: Ring = []
  if (ring.length === 0) return output
  let previousX = ring[ring.length - 2] as number
  let previousY = ring[ring.length - 1] as number
  let previousIn = keepAbove ? (axis === 0 ? previousX : previousY) >= limit : (axis === 0 ? previousX : previousY) <= limit
  for (let index = 0; index < ring.length; index += 2) {
    const x = ring[index] as number
    const y = ring[index + 1] as number
    const value = axis === 0 ? x : y
    const isIn = keepAbove ? value >= limit : value <= limit
    if (isIn !== previousIn) {
      const fraction = (limit - (axis === 0 ? previousX : previousY)) / (value - (axis === 0 ? previousX : previousY))
      if (axis === 0) output.push(limit, previousY + (y - previousY) * fraction)
      else output.push(previousX + (x - previousX) * fraction, limit)
    }
    if (isIn) output.push(x, y)
    previousX = x
    previousY = y
    previousIn = isIn
  }
  return output
}

function clipPolygon(polygon: Polygon, box: Box): Polygon | undefined {
  const kept: Polygon = []
  for (const [index, ring] of polygon.entries()) {
    const bounds = boundsOf(ring)
    let result = ring
    if (bounds.west < box.west || bounds.east > box.east || bounds.south < box.south || bounds.north > box.north) {
      result = clipRing(result, 0, box.west, true)
      result = clipRing(result, 0, box.east, false)
      result = clipRing(result, 1, box.south, true)
      result = clipRing(result, 1, box.north, false)
    }
    if (result.length >= 6) kept.push(result)
    else if (index === 0) return undefined
  }
  return kept.length > 0 ? kept : undefined
}

/** A line's segments within a box (Liang-Barsky), as runs. */
function clipLine(line: Ring, box: Box, into: Ring[]): void {
  let run: Ring | undefined
  for (let index = 0; index + 3 < line.length; index += 2) {
    const x1 = line[index] as number
    const y1 = line[index + 1] as number
    const x2 = line[index + 2] as number
    const y2 = line[index + 3] as number
    const dx = x2 - x1
    const dy = y2 - y1
    let t0 = 0
    let t1 = 1
    let inside = true
    for (const [p, q] of [[-dx, x1 - box.west], [dx, box.east - x1], [-dy, y1 - box.south], [dy, box.north - y1]] as const) {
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
    if (!run || t0 !== 0) {
      run = [x1 + dx * t0, y1 + dy * t0]
      into.push(run)
    }
    run.push(x1 + dx * t1, y1 + dy * t1)
    if (t1 !== 1) run = undefined
  }
}

/**
 * A record's coast: its rings' edges as runs, leaving out those along the record's own box, where the data was cut
 * into chunks (land on both sides). An edge of real coast exactly along a chunk's box is lost with them: a pixel's
 * line, rarely.
 */
function coastOfChunk(chunk: Chunk): Ring[] {
  const { west, east, south, north } = chunk.bounds
  const onCut = (x1: number, y1: number, x2: number, y2: number): boolean =>
    (x1 === x2 && (Math.abs(x1 - west) < 1e-9 || Math.abs(x1 - east) < 1e-9)) || (y1 === y2 && (Math.abs(y1 - south) < 1e-9 || Math.abs(y1 - north) < 1e-9))
  const runs: Ring[] = []
  for (const ring of chunk.rings) {
    const count = ring.length / 2
    let start = 0
    for (let index = 0; index < count; index++) {
      const next = (index + 1) % count
      if (onCut(ring[index * 2] as number, ring[index * 2 + 1] as number, ring[next * 2] as number, ring[next * 2 + 1] as number)) {
        start = next
        break
      }
    }
    let run: Ring = []
    for (let step = 0; step < count; step++) {
      const index = (start + step) % count
      const next = (index + 1) % count
      const x1 = ring[index * 2] as number
      const y1 = ring[index * 2 + 1] as number
      const x2 = ring[next * 2] as number
      const y2 = ring[next * 2 + 1] as number
      if (onCut(x1, y1, x2, y2)) {
        if (run.length >= 4) runs.push(run)
        run = []
        continue
      }
      if (run.length === 0) run.push(x1, y1)
      run.push(x2, y2)
    }
    if (run.length >= 4) runs.push(run)
  }
  return runs
}

function densify(ring: Ring, closed: boolean): Ring {
  const dense: Ring = []
  const last = closed ? ring.length : ring.length - 2
  for (let index = 0; index < last; index += 2) {
    const x1 = ring[index] as number
    const y1 = ring[index + 1] as number
    const x2 = ring[(index + 2) % ring.length] as number
    const y2 = ring[(index + 3) % ring.length] as number
    dense.push(x1, y1)
    const pieces = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / MAX_EDGE)
    for (let piece = 1; piece < pieces; piece++) dense.push(x1 + ((x2 - x1) * piece) / pieces, y1 + ((y2 - y1) * piece) / pieces)
  }
  if (!closed) dense.push(ring[ring.length - 2] as number, ring[ring.length - 1] as number)
  return dense
}

/** A ring or line rounded to the grid, without the repeats rounding leaves. */
function rounded(ring: Ring, closed: boolean): Ring {
  const out: Ring = []
  for (let index = 0; index < ring.length; index += 2) {
    const x = Math.round((ring[index] as number) * GRID)
    const y = Math.round((ring[index + 1] as number) * GRID)
    if (out.length >= 2 && out[out.length - 2] === x && out[out.length - 1] === y) continue
    out.push(x, y)
  }
  if (closed) while (out.length >= 4 && out[0] === out[out.length - 2] && out[1] === out[out.length - 1]) out.length -= 2
  return out.length >= (closed ? 6 : 4) ? out : []
}

// ---------------------------------------------------------------------------------------------------------------

function tileBox(col: number, row: number): Box {
  const west = CHART_WEST + col * TILE_DEGREES
  const north = CHART_NORTH - row * TILE_DEGREES
  return { west, east: west + TILE_DEGREES, south: north - TILE_DEGREES, north }
}

function intersect(a: Box, b: Box): Box | undefined {
  const box = { west: Math.max(a.west, b.west), east: Math.min(a.east, b.east), south: Math.max(a.south, b.south), north: Math.min(a.north, b.north) }
  return box.west < box.east && box.south < box.north ? box : undefined
}

if (whole) {
  // Each chunk's share of every tile it reaches, counted as the tile files would hold it, then dropped.
  const tileKeys = new Set<string>()
  let points = 0
  let bytes = 0
  readChunks(chunk => {
    const polygons = polygonsOf(chunk).map(windPolygon)
    const coast = coastOfChunk(chunk)
    const firstCol = Math.floor((chunk.bounds.west - CHART_WEST) / TILE_DEGREES)
    const lastCol = Math.floor((chunk.bounds.east - CHART_WEST) / TILE_DEGREES)
    const firstRow = Math.floor((CHART_NORTH - chunk.bounds.north) / TILE_DEGREES)
    const lastRow = Math.floor((CHART_NORTH - chunk.bounds.south) / TILE_DEGREES)
    for (let row = Math.max(0, firstRow); row <= lastRow; row++) {
      for (let col = Math.max(0, firstCol); col <= lastCol; col++) {
        const own = intersect(tileBox(col, row), CHART_BOX)
        if (!own) continue
        const grown = { west: own.west - TILE_OVERLAP, east: own.east + TILE_OVERLAP, south: own.south - TILE_OVERLAP, north: own.north + TILE_OVERLAP }
        let any = false
        for (const polygon of polygons) {
          const clipped = clipPolygon(polygon, grown)
          if (!clipped) continue
          const rings = clipped.map(ring => rounded(densify(ring, true), true)).filter(ring => ring.length > 0)
          if (rings.length === 0) continue
          any = true
          bytes += 4
          for (const ring of rings) {
            points += ring.length / 2
            bytes += 4 + 4 + (ring.length / 2) * 4
          }
        }
        for (const line of coast) {
          const runs: Ring[] = []
          clipLine(line, own, runs)
          for (const run of runs) {
            const kept = rounded(densify(run, false), false)
            if (kept.length === 0) continue
            any = true
            points += kept.length / 2
            bytes += 4 + 4 + (kept.length / 2) * 4
          }
        }
        if (any) tileKeys.add(`${col}-${row}`)
      }
    }
  })
  bytes += tileKeys.size * 12
  console.log(`The whole chart: ${tileKeys.size} tiles of ${TILE_DEGREES}°, ${points} points, ${(bytes / 1e6).toFixed(1)} MB uncompressed, in ${((Date.now() - started) / 1000).toFixed(0)} s`)
  process.exit(0)
}

const chunks: Chunk[] = []
readChunks(chunk => chunks.push(chunk))
console.log(`Read in ${((Date.now() - started) / 1000).toFixed(0)} s`)

// ---------------------------------------------------------------------------------------------------------------
// The wartime coast.

interface WartimePlace {
  name: string
  sources: string[]
  land: { rings: Polygon; bounds: Box }[]
  coast: Ring[]
  /** The coverage's outer ring (it has no holes). */
  coverage: Ring
  coverageBounds: Box
  cut: ClipMultiPolygon
  cutBounds: Box
}

type GeoPolygon = number[][][]

function flatRing(ring: number[][]): Ring {
  const flat: Ring = []
  for (const point of ring) flat.push(chartX(point[0] as number), point[1] as number)
  // GeoJSON closes each ring by repeating its first point.
  if (flat.length >= 4 && flat[0] === flat[flat.length - 2] && flat[1] === flat[flat.length - 1]) flat.length -= 2
  return flat
}

function pairs(ring: Ring): ClipRing {
  const out: ClipRing = []
  for (let index = 0; index < ring.length; index += 2) out.push([ring[index] as number, ring[index + 1] as number])
  return out
}

function readWartime(path: string): WartimePlace {
  const file = JSON.parse(readFileSync(path, 'utf8')) as { name: string; sources: string[]; features: { properties: { kind: string }; geometry: { type: string; coordinates: unknown } }[] }
  const geometry = (kind: string): { type: string; coordinates: unknown } => {
    const found = file.features.find(feature => feature.properties.kind === kind)
    if (!found) throw new Error(`${path} has no ${kind}`)
    return found.geometry
  }
  const polygonsOfGeometry = (found: { type: string; coordinates: unknown }): GeoPolygon[] =>
    found.type === 'Polygon' ? [found.coordinates as GeoPolygon] : (found.coordinates as GeoPolygon[])
  const land = polygonsOfGeometry(geometry('land')).map(polygon => {
    const rings = windPolygon(polygon.map(flatRing).filter(ring => ring.length >= 6))
    return { rings, bounds: boundsOf(rings[0] as Ring) }
  })
  const coast = (geometry('coast').coordinates as number[][][]).map(line => {
    const flat: Ring = []
    for (const point of line) flat.push(chartX(point[0] as number), point[1] as number)
    return flat
  })
  const coverages = polygonsOfGeometry(geometry('coverage'))
  if (coverages.length !== 1 || (coverages[0] as GeoPolygon).length !== 1) throw new Error(`${path}: the coverage must be one polygon without holes`)
  const coverage = flatRing((coverages[0] as GeoPolygon)[0] as number[][])
  const cut = polygonsOfGeometry(geometry('cut')).map(polygon => polygon.map(ring => pairs(flatRing(ring))))
  return { name: file.name, sources: file.sources, land, coast, coverage, coverageBounds: boundsOf(coverage), cut, cutBounds: boundsOf(flatRing((polygonsOfGeometry(geometry('cut'))[0] as GeoPolygon)[0] as number[][])) }
}

const wartime = whole ? [] : WARTIME.map(readWartime)
for (const place of wartime) console.log(`${place.name}: ${place.land.length} polygons, ${place.coast.length} coast lines`)

interface Water {
  name: string
  polygons: { rings: Polygon; bounds: Box }[]
  clip: ClipMultiPolygon
  bounds: Box
}

function readWater(path: string): Water {
  const file = JSON.parse(readFileSync(path, 'utf8')) as { features: { properties: { name: string }; geometry: { type: string; coordinates: GeoPolygon[] } }[] }
  const feature = file.features[0]
  if (!feature || feature.geometry.type !== 'MultiPolygon') throw new Error(`${path}: not one MultiPolygon`)
  const polygons = feature.geometry.coordinates.map(polygon => polygon.map(flatRing).filter(ring => ring.length >= 6)).map(rings => ({ rings, bounds: boundsOf(rings[0] as Ring) }))
  const bounds = polygons.map(polygon => polygon.bounds).reduce((all, box) => ({ west: Math.min(all.west, box.west), east: Math.max(all.east, box.east), south: Math.min(all.south, box.south), north: Math.max(all.north, box.north) }))
  return { name: feature.properties.name, polygons, clip: polygons.map(polygon => polygon.rings.map(pairs)), bounds }
}

const waters = whole ? [] : WATERS.map(readWater)
for (const water of waters) console.log(`${water.name}: ${water.polygons.length} polygons, ${water.polygons.reduce((sum, polygon) => sum + polygon.rings.length - 1, 0)} islands`)

/** Whether a place, in chart longitude, is in one of the waters (not on an island in it). */
function inWater(x: number, y: number): boolean {
  return waters.some(water => inPolygonList(water.polygons, x, y))
}

/** Whether an edge of OpenStreetMap's coast runs along a water's edge, as the line across a harbour's mouth does. */
function closesWater(x1: number, y1: number, x2: number, y2: number): boolean {
  const length = Math.hypot(x2 - x1, y2 - y1)
  if (length === 0) return false
  const nudge = 2e-6
  const x = (x1 + x2) / 2
  const y = (y1 + y2) / 2
  const nx = (-(y2 - y1) / length) * nudge
  const ny = ((x2 - x1) / length) * nudge
  return inWater(x + nx, y + ny) || inWater(x - nx, y - ny)
}

/**
 * The coast along the waters' shores and round their islands: each edge of a water whose other side is in
 * OpenStreetMap's land, as runs. The line across a harbour's mouth, with sea beyond it, is left out.
 */
function waterShores(box: Box, land: readonly { rings: Polygon; bounds: Box }[]): Ring[] {
  const runs: Ring[] = []
  const nudge = 2e-6
  for (const water of waters) {
    if (!overlaps(water.bounds, box)) continue
    for (const { rings } of water.polygons) {
      for (const ring of rings) {
        let run: Ring | undefined
        for (let at = 0; at < ring.length; at += 2) {
          const x1 = ring[at] as number
          const y1 = ring[at + 1] as number
          const x2 = ring[(at + 2) % ring.length] as number
          const y2 = ring[(at + 3) % ring.length] as number
          const length = Math.hypot(x2 - x1, y2 - y1)
          const x = (x1 + x2) / 2
          const y = (y1 + y2) / 2
          const nx = length === 0 ? 0 : (-(y2 - y1) / length) * nudge
          const ny = length === 0 ? 0 : ((x2 - x1) / length) * nudge
          // The side away from the water.
          const [ox, oy] = inWater(x + nx, y + ny) ? [x - nx, y - ny] : [x + nx, y + ny]
          if (length > 0 && inPolygonList(land, ox, oy)) {
            if (!run) {
              run = [x1, y1]
              runs.push(run)
            }
            run.push(x2, y2)
          } else run = undefined
        }
      }
    }
  }
  const clipped: Ring[] = []
  for (const run of runs) {
    const inBox: Ring[] = []
    clipLine(run, box, inBox)
    for (const piece of inBox) outsideCoverage(piece, clipped)
  }
  return clipped.filter(run => run.length >= 4)
}

/** OpenStreetMap's polygon less the waters and the wartime coast's cuts it reaches. */
function cutAway(polygon: Polygon): Polygon[] {
  const bounds = boundsOf(polygon[0] as Ring)
  const reached = [...wartime.filter(place => overlaps(place.cutBounds, bounds)).map(place => place.cut), ...waters.filter(water => overlaps(water.bounds, bounds)).map(water => water.clip)]
  if (reached.length === 0) return [polygon]
  const left = polygonClipping.difference(polygon.map(pairs), ...reached)
  return left.map(rings => windPolygon(rings.map(ring => {
    const flat: Ring = []
    for (const [x, y] of ring) flat.push(x, y)
    if (flat.length >= 4 && flat[0] === flat[flat.length - 2] && flat[1] === flat[flat.length - 1]) flat.length -= 2
    return flat
  }).filter(ring => ring.length >= 6)))
}

/** Whether a place, in chart longitude, is inside a wartime coverage. */
function inCoverage(x: number, y: number): boolean {
  return wartime.some(place => x >= place.coverageBounds.west && x <= place.coverageBounds.east && y >= place.coverageBounds.south && y <= place.coverageBounds.north && inRing(place.coverage, x, y))
}

/** Where two segments cross, as a fraction along the first, or undefined. */
function crossing(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, x4: number, y4: number): number | undefined {
  const denominator = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3)
  if (denominator === 0) return undefined
  const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / denominator
  const u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / denominator
  return t > 0 && t < 1 && u >= 0 && u <= 1 ? t : undefined
}

/** A line's parts outside every wartime coverage, as runs. */
function outsideCoverage(line: Ring, into: Ring[]): void {
  const bounds = boundsOf(line)
  const reached = wartime.filter(place => overlaps(place.coverageBounds, bounds))
  if (reached.length === 0) {
    into.push(line)
    return
  }
  let run: Ring | undefined
  for (let index = 0; index + 3 < line.length; index += 2) {
    const x1 = line[index] as number
    const y1 = line[index + 1] as number
    const x2 = line[index + 2] as number
    const y2 = line[index + 3] as number
    const cuts = [0, 1]
    for (const place of reached) {
      const ring = place.coverage
      for (let at = 0, last = ring.length - 2; at < ring.length; last = at, at += 2) {
        const t = crossing(x1, y1, x2, y2, ring[last] as number, ring[last + 1] as number, ring[at] as number, ring[at + 1] as number)
        if (t !== undefined) cuts.push(t)
      }
    }
    cuts.sort((a, b) => a - b)
    for (let piece = 0; piece + 1 < cuts.length; piece++) {
      const from = cuts[piece] as number
      const to = cuts[piece + 1] as number
      if (to - from < 1e-12) continue
      const middle = (from + to) / 2
      if (inCoverage(x1 + (x2 - x1) * middle, y1 + (y2 - y1) * middle)) {
        run = undefined
        continue
      }
      if (!run || from !== 0) {
        run = [x1 + (x2 - x1) * from, y1 + (y2 - y1) * from]
        into.push(run)
      }
      run.push(x1 + (x2 - x1) * to, y1 + (y2 - y1) * to)
      if (to !== 1) run = undefined
    }
  }
}

function inPolygonList(list: readonly { rings: Polygon; bounds: Box }[], x: number, y: number): boolean {
  return list.some(({ rings, bounds }) => x >= bounds.west && x <= bounds.east && y >= bounds.south && y <= bounds.north && inRing(rings[0] as Ring, x, y) && !rings.slice(1).some(hole => inRing(hole, x, y)))
}

/**
 * The coast along a coverage's edge where it parts land from sea: where OpenStreetMap's land, just outside, meets the
 * wartime coast's sea just inside, or the other way about (the join's tapers). Sampled every metre or so.
 */
function joinStrokes(place: WartimePlace, osm: readonly { rings: Polygon; bounds: Box }[]): Ring[] {
  const ring = place.coverage
  const anticlockwise = signedArea(ring) > 0
  const nudge = 2e-6
  const step = 1e-5
  const strokes: Ring[] = []
  let run: Ring | undefined
  for (let at = 0; at < ring.length; at += 2) {
    const x1 = ring[at] as number
    const y1 = ring[at + 1] as number
    const x2 = ring[(at + 2) % ring.length] as number
    const y2 = ring[(at + 3) % ring.length] as number
    const length = Math.hypot(x2 - x1, y2 - y1)
    if (length === 0) continue
    // The inside is on the left of an anticlockwise ring.
    const inX = ((anticlockwise ? -1 : 1) * (y2 - y1)) / length
    const inY = ((anticlockwise ? 1 : -1) * (x2 - x1)) / length
    const pieces = Math.max(1, Math.ceil(length / step))
    // A run is its first point, the ring's corners it passes and its last point: the edge between is straight.
    for (let piece = 0; piece < pieces; piece++) {
      const x = x1 + ((x2 - x1) * piece) / pieces
      const y = y1 + ((y2 - y1) * piece) / pieces
      const outside = inPolygonList(osm, x - inX * nudge, y - inY * nudge)
      const inside = inPolygonList(place.land, x + inX * nudge, y + inY * nudge)
      if (outside !== inside) {
        if (!run) {
          run = [x, y]
          strokes.push(run)
        } else if (piece === 0) run.push(x, y)
      } else if (run) {
        run.push(x, y)
        run = undefined
      }
    }
  }
  run?.push(ring[0] as number, ring[1] as number)
  return strokes.filter(stroke => stroke.length >= 4)
}

/**
 * Each area's land, clipped to it, and its coast; or for `--whole`, the chart's. OpenStreetMap's is cut away inside
 * the wartime coast's coverages, whose own land and coast are kept apart, `wartime`.
 */
interface AreaLand {
  box: Box
  polygons: { rings: Polygon; bounds: Box }[]
  coast: Ring[]
  wartime: { polygons: { rings: Polygon; bounds: Box }[]; coast: Ring[] }
}

function landIn(box: Box): AreaLand {
  const polygons: { rings: Polygon; bounds: Box }[] = []
  /** OpenStreetMap's land before the cut, for the join's strokes. */
  const whole: { rings: Polygon; bounds: Box }[] = []
  const coast: Ring[] = []
  const seen = new Set<string>()
  for (const chunk of chunks) {
    if (!overlaps(box, chunk.bounds)) continue
    for (const polygon of polygonsOf(chunk)) {
      const clipped = clipPolygon(polygon, box)
      if (!clipped) continue
      whole.push({ rings: windPolygon(clipped), bounds: boundsOf(clipped[0] as Ring) })
      for (const left of cutAway(clipped)) if (left.length > 0) polygons.push({ rings: windPolygon(left), bounds: boundsOf(left[0] as Ring) })
    }
    for (const line of coastOfChunk(chunk)) {
      const clippedRuns: Ring[] = []
      clipLine(line, box, clippedRuns)
      const runs: Ring[] = []
      for (const run of clippedRuns) outsideCoverage(run, runs)
      for (const run of runs) {
        // Where two chunks overlap their coast is the same: each segment is kept once.
        let kept: Ring = []
        for (let index = 0; index + 3 < run.length; index += 2) {
          const key = `${Math.round((run[index] as number) * GRID)},${Math.round((run[index + 1] as number) * GRID)},${Math.round((run[index + 2] as number) * GRID)},${Math.round((run[index + 3] as number) * GRID)}`
          if (seen.has(key) || closesWater(run[index] as number, run[index + 1] as number, run[index + 2] as number, run[index + 3] as number)) {
            if (kept.length >= 4) coast.push(kept)
            kept = []
            continue
          }
          seen.add(key)
          if (kept.length === 0) kept.push(run[index] as number, run[index + 1] as number)
          kept.push(run[index + 2] as number, run[index + 3] as number)
        }
        if (kept.length >= 4) coast.push(kept)
      }
    }
  }
  coast.push(...waterShores(box, whole))
  const war: AreaLand['wartime'] = { polygons: [], coast: [] }
  for (const place of wartime) {
    if (!(place.coverageBounds.west >= box.west && place.coverageBounds.east <= box.east && place.coverageBounds.south >= box.south && place.coverageBounds.north <= box.north)) {
      if (overlaps(place.coverageBounds, box)) throw new Error(`${place.name} reaches past the edge of an area`)
      continue
    }
    war.polygons.push(...place.land)
    war.coast.push(...place.coast)
    coast.push(...joinStrokes(place, whole))
  }
  return { box, polygons, coast, wartime: war }
}

/**
 * A tile's file, little-endian: "KKO1", its polygon count, each polygon's ring count, each ring's point count, then
 * each ring's first point as two 32-bit integers and its other points as 16-bit steps from the point before; then its
 * coast's line count, each line's point count and its points the same way. All in hundred-thousandths of a degree.
 */
function tileFile(polygons: Ring[][], lines: Ring[]): Uint8Array {
  const rings = polygons.flat()
  const points = (list: Ring[]): number => list.reduce((sum, ring) => sum + ring.length / 2, 0)
  const size = 8 + 4 * polygons.length + 4 * rings.length + 4 * rings.length + 4 * points(rings) + 4 + 4 * lines.length + 4 * lines.length + 4 * points(lines)
  const bytes = new Uint8Array(size)
  const view = new DataView(bytes.buffer)
  let at = 0
  view.setUint32(at, 0x314f4b4b, true)
  view.setUint32(at + 4, polygons.length, true)
  at += 8
  for (const polygon of polygons) {
    view.setUint32(at, polygon.length, true)
    at += 4
  }
  for (const ring of rings) {
    view.setUint32(at, ring.length / 2, true)
    at += 4
  }
  const write = (list: Ring[]): void => {
    for (const ring of list) {
      view.setInt32(at, ring[0] as number, true)
      view.setInt32(at + 4, ring[1] as number, true)
      at += 8
      for (let index = 2; index < ring.length; index += 2) {
        const dx = (ring[index] as number) - (ring[index - 2] as number)
        const dy = (ring[index + 1] as number) - (ring[index - 1] as number)
        if (Math.abs(dx) > 32767 || Math.abs(dy) > 32767) throw new Error('A step too long for a tile file')
        view.setInt16(at, dx, true)
        view.setInt16(at + 2, dy, true)
        at += 4
      }
    }
  }
  write(rings)
  view.setUint32(at, lines.length, true)
  at += 4
  for (const line of lines) {
    view.setUint32(at, line.length / 2, true)
    at += 4
  }
  write(lines)
  if (at !== size) throw new Error('A tile file came out the wrong size')
  return bytes
}

const outDirectory = 'public/world/osm'
const wartimeDirectory = 'public/world/wartime'
rmSync(outDirectory, { recursive: true, force: true })
mkdirSync(join(outDirectory, 'o'), { recursive: true })
rmSync(wartimeDirectory, { recursive: true, force: true })
if (wartime.length > 0) mkdirSync(join(wartimeDirectory, 'o'), { recursive: true })

type TileSet = Map<string, { polygons: Ring[][]; lines: Ring[] }>

/** Adds an area's land and coast to a set of tiles. */
function addTiles(tiles: TileSet, box: Box, polygons: readonly { rings: Polygon; bounds: Box }[], coast: readonly Ring[]): void {
  const firstCol = Math.floor((box.west - CHART_WEST) / TILE_DEGREES + 1e-9)
  const lastCol = Math.ceil((box.east - CHART_WEST) / TILE_DEGREES - 1e-9) - 1
  const firstRow = Math.floor((CHART_NORTH - box.north) / TILE_DEGREES + 1e-9)
  const lastRow = Math.ceil((CHART_NORTH - box.south) / TILE_DEGREES - 1e-9) - 1
  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) {
      const own = intersect(tileBox(col, row), box)
      if (!own) continue
      // Reaching a little past the tile's side, never past the area's.
      const grown = intersect({ west: own.west - TILE_OVERLAP, east: own.east + TILE_OVERLAP, south: own.south - TILE_OVERLAP, north: own.north + TILE_OVERLAP }, box) as Box
      const kept: Ring[][] = []
      for (const { rings, bounds } of polygons) {
        if (!overlaps(bounds, grown) && !(bounds.west >= grown.west && bounds.east <= grown.east && bounds.south >= grown.south && bounds.north <= grown.north)) continue
        const clipped = clipPolygon(rings, grown)
        if (!clipped) continue
        const rounds = clipped.map(ring => rounded(densify(ring, true), true)).filter(ring => ring.length > 0)
        if (rounds.length > 0 && (rounds[0] as Ring).length > 0) kept.push(rounds)
      }
      // The coast only within the tile's own box, so two tiles' coasts meet without a stroke drawn twice.
      const lines: Ring[] = []
      for (const line of coast) {
        const runs: Ring[] = []
        clipLine(line, own, runs)
        for (const run of runs) {
          const points = rounded(densify(run, false), false)
          if (points.length > 0) lines.push(points)
        }
      }
      if (kept.length === 0 && lines.length === 0) continue
      const key = `${col}-${row}`
      const tile = tiles.get(key) ?? { polygons: [], lines: [] }
      tile.polygons.push(...kept)
      tile.lines.push(...lines)
      tiles.set(key, tile)
    }
  }
}

/** Writes a set of tiles; their keys in order, with their points and bytes. */
function writeTiles(tiles: TileSet, directory: string): { keys: string[]; points: number; bytes: number } {
  const keys = [...tiles.keys()].sort((a, b) => {
    const [colA, rowA] = a.split('-').map(Number) as [number, number]
    const [colB, rowB] = b.split('-').map(Number) as [number, number]
    return rowA - rowB || colA - colB
  })
  let points = 0
  let bytes = 0
  for (const key of keys) {
    const tile = tiles.get(key) as { polygons: Ring[][]; lines: Ring[] }
    const file = tileFile(tile.polygons, tile.lines)
    writeFileSync(join(directory, 'o', `${key}.bin`), file)
    bytes += file.length
    for (const rings of tile.polygons) for (const ring of rings) points += ring.length / 2
    for (const line of tile.lines) points += line.length / 2
  }
  return { keys, points, bytes }
}

const tiles: TileSet = new Map()
const wartimeTiles: TileSet = new Map()
const areaLands: AreaLand[] = []
for (const box of wanted) {
  const land = landIn(box)
  areaLands.push(land)
  addTiles(tiles, box, land.polygons, land.coast)
  addTiles(wartimeTiles, box, land.wartime.polygons, land.wartime.coast)
}
const { keys, points: totalPoints, bytes: totalBytes } = writeTiles(tiles, outDirectory)
const SOURCE = `OpenStreetMap's land polygons (WGS84, split), from the processed coastline data at osmdata.openstreetmap.de, of ${date}; © OpenStreetMap contributors`
const LICENCE = 'Open Database License 1.0 (https://opendatacommons.org/licenses/odbl/1-0/): LICENCE.TXT and README.TXT here; see https://www.openstreetmap.org/copyright'
writeFileSync(join(outDirectory, 'index.json'), JSON.stringify({
  source: SOURCE,
  licence: LICENCE,
  date,
  tileDegrees: TILE_DEGREES,
  overlap: TILE_OVERLAP,
  blend: BLEND_DEGREES,
  areas: AREAS,
  waters: waters.map(water => water.name),
  tiles: keys,
}))
console.log(`Tiles: ${keys.length} of ${TILE_DEGREES}°, ${totalPoints} points, ${(totalBytes / 1e6).toFixed(1)} MB, in ${((Date.now() - started) / 1000).toFixed(0)} s`)

writeFileSync(join(outDirectory, 'LICENCE.TXT'), readFileSync(new URL('./odbl-1.0.txt', import.meta.url), 'utf8'))
writeFileSync(join(outDirectory, 'README.TXT'), `These files, the chart's finest coast in the areas index.json lists, and land-mask.bin, the
land mask's finer level in those areas, are a Derivative Database of OpenStreetMap, made available
here under the Open Database License (ODbL) 1.0, whose text is in LICENCE.TXT
(https://opendatacommons.org/licenses/odbl/1-0/).

© OpenStreetMap contributors. The data is from OpenStreetMap (https://www.openstreetmap.org), under
the ODbL; its copyright and licence: https://www.openstreetmap.org/copyright.

Source: the "land polygons" (WGS84, large polygons split) derived from OpenStreetMap's coastline
by osmdata.openstreetmap.de (https://osmdata.openstreetmap.de/data/land-polygons.html), as of
${date}.

Changed by Kantai Kessen's scripts/buildOsmCoast.ts, which is the method of making these files from
that data (ODbL 4.6 b): the polygons clipped to the areas index.json lists, cut into tiles of
${TILE_DEGREES} degree with longitudes west of 15E given 360 more, edges longer than a quarter of a degree
divided, points rounded to 0.00001 of a degree, and the coast written as lines of its own without
the edges where the data was split into chunks. Where OpenStreetMap's coastline runs across a
harbour's mouth and the harbour inside is mapped as a water area (the "waters" index.json lists,
each OpenStreetMap's multipolygon relation for it, of the date its file in scripts/osm/ gives), the
water is cut out of the land polygons, the coastline across the mouth is left out, and the water's
shores and islands are the coast there. land-mask.bin is a grid of land and sea worked
out from them, in the format src/sim/world/landMask.ts describes. Outside those areas nothing is
from OpenStreetMap.

Where a wartime coast has been traced (../wartime/index.json lists the places and their coverage),
OpenStreetMap's land is cut away inside the coverage and the wartime coast is drawn there from its
own files in ../wartime/, which hold nothing from OpenStreetMap and are not under the ODbL. The coast
these files draw along a coverage's edge, where OpenStreetMap's land meets the wartime coast's sea or
the other way about, is worked out from both. In land-mask.bin the cells inside a coverage are
worked out from the wartime coast, which is in the public domain; the file as a whole is under the
ODbL. Elsewhere in those areas nothing in these files is from any other source.
`)

if (wartime.length > 0) {
  const written = writeTiles(wartimeTiles, wartimeDirectory)
  const sources = [...new Set(wartime.flatMap(place => place.sources))]
  writeFileSync(join(wartimeDirectory, 'index.json'), JSON.stringify({
    sources,
    licence: 'Public domain: traced from maps of the US Army Map Service, scanned by the University of Texas Libraries (README.TXT)',
    tileDegrees: TILE_DEGREES,
    overlap: TILE_OVERLAP,
    places: wartime.map(place => ({ name: place.name, ...place.coverageBounds })),
    tiles: written.keys,
  }))
  writeFileSync(join(wartimeDirectory, 'README.TXT'), `These files are the chart's finest coast as it was in the war, in the places index.json lists:
the land and coast traced from these maps (scripts/wartime/, doc/data/sources.md):

${sources.map(source => `- ${source}`).join('\n')}

The maps were made by the US Army Map Service, an agency of the United States Government, and are
in the public domain. The scanned images are from the University of Texas Libraries
(https://maps.lib.utexas.edu/maps/), whose map collection's FAQ
(https://maps.lib.utexas.edu/maps/faq.html) says of them: "Most of the maps scanned by the
University of Texas Libraries and served from this web site are in the public domain. No
permissions are needed to copy them." Source of the scanned images: University of Texas Libraries.

Nothing in these files is from OpenStreetMap, and they are not under the ODbL: OpenStreetMap's coast
(../osm/) is cut away inside each place's coverage, and these files draw the coast there.
`)
  console.log(`Wartime tiles: ${written.keys.length}, ${written.points} points, ${(written.bytes / 1e6).toFixed(2)} MB`)
}

// ---------------------------------------------------------------------------------------------------------------
// The mask's finer level: for each area, every block's state, every coast block's cells, and every cell the coast
// passes through cut into fine cells. A fine cell is land if its centre is inside a polygon or a coast passes
// through it (as a cell is in `buildLand.ts`); water not joined to the sea beyond the area is written in as land.

const FINE_PER_DEGREE = BLOCKS_PER_DEGREE * CELLS_PER_BLOCK * FINE_PER_CELL
const FINE_PER_BLOCK = CELLS_PER_BLOCK * FINE_PER_CELL
const base = createLandMask(new Uint8Array(readFileSync('public/world/land-mask.bin')))

type AreaMask = FineArea & { cols: number; rows: number }

function areaMask(land: AreaLand): AreaMask {
  const { box } = land
  const blockCol = Math.round((box.west - CHART_WEST) * BLOCKS_PER_DEGREE)
  const blockRow = Math.round((CHART_NORTH - box.north) * BLOCKS_PER_DEGREE)
  const blockCols = Math.round((box.east - box.west) * BLOCKS_PER_DEGREE)
  const blockRows = Math.round((box.north - box.south) * BLOCKS_PER_DEGREE)
  const cols = blockCols * FINE_PER_BLOCK
  const rows = blockRows * FINE_PER_BLOCK
  const fine = new Uint8Array(Math.ceil((cols * rows) / 8))
  const set = (col: number, row: number): void => {
    if (col < 0 || col >= cols || row < 0 || row >= rows) return
    const at = row * cols + col
    fine[at >> 3] = (fine[at >> 3] as number) | (1 << (at & 7))
  }
  // Inside: even-odd crossings along each row of fine centres, polygon by polygon (chunks overlap).
  for (const { rings, bounds } of land.polygons) {
    const firstRow = Math.max(0, Math.floor((box.north - bounds.north) * FINE_PER_DEGREE))
    const lastRow = Math.min(rows - 1, Math.floor((box.north - bounds.south) * FINE_PER_DEGREE))
    if (lastRow < firstRow) continue
    const crossings: number[][] = Array.from({ length: lastRow - firstRow + 1 }, () => [])
    for (const ring of rings) {
      for (let at = 0; at < ring.length; at += 2) {
        const x1 = ring[at] as number
        const y1 = ring[at + 1] as number
        const x2 = ring[(at + 2) % ring.length] as number
        const y2 = ring[(at + 3) % ring.length] as number
        const from = Math.max(firstRow, Math.floor((box.north - Math.max(y1, y2)) * FINE_PER_DEGREE - 0.5))
        const to = Math.min(lastRow, Math.ceil((box.north - Math.min(y1, y2)) * FINE_PER_DEGREE - 0.5))
        for (let row = from; row <= to; row++) {
          const lat = box.north - (row + 0.5) / FINE_PER_DEGREE
          if (y1 > lat !== y2 > lat) (crossings[row - firstRow] as number[]).push(x1 + ((lat - y1) / (y2 - y1)) * (x2 - x1))
        }
      }
    }
    for (let row = firstRow; row <= lastRow; row++) {
      const inRow = (crossings[row - firstRow] as number[]).sort((a, b) => a - b)
      for (let pair = 0; pair + 1 < inRow.length; pair += 2) {
        const firstCol = Math.max(0, Math.ceil(((inRow[pair] as number) - box.west) * FINE_PER_DEGREE - 0.5))
        const lastCol = Math.min(cols - 1, Math.floor(((inRow[pair + 1] as number) - box.west) * FINE_PER_DEGREE - 0.5))
        for (let col = firstCol; col <= lastCol; col++) set(col, row)
      }
    }
  }
  // Every fine cell the coast passes through.
  const step = 1 / (FINE_PER_DEGREE * 4)
  for (const line of land.coast) {
    for (let at = 0; at + 3 < line.length; at += 2) {
      const x1 = line[at] as number
      const y1 = line[at + 1] as number
      const x2 = line[at + 2] as number
      const y2 = line[at + 3] as number
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / step))
      for (let index = 0; index <= steps; index++) {
        const x = x1 + ((x2 - x1) * index) / steps
        const y = y1 + ((y2 - y1) * index) / steps
        set(Math.floor((x - box.west) * FINE_PER_DEGREE), Math.floor((box.north - y) * FINE_PER_DEGREE))
      }
    }
  }
  return { blockCol, blockRow, blockCols, blockRows, fine, cols, rows }
}

const isFine = (mask: AreaMask, col: number, row: number): boolean => {
  const at = row * mask.cols + col
  return ((mask.fine[at >> 3] as number) & (1 << (at & 7))) !== 0
}

/**
 * Writes in as land every fine cell of sea not joined to the sea outside the area: filled side to side from each
 * fine cell on the area's edge whose neighbour outside is sea in GSHHG's mask.
 */
function shutWaters(mask: AreaMask): number {
  const { cols, rows } = mask
  const reached = new Uint8Array(Math.ceil((cols * rows) / 8))
  const isReached = (col: number, row: number): boolean => {
    const at = row * cols + col
    return ((reached[at >> 3] as number) & (1 << (at & 7))) !== 0
  }
  const open = (col: number, row: number): boolean => !isFine(mask, col, row) && !isReached(col, row)
  const stack: number[] = []
  const outsideSea = (fineCol: number, fineRow: number): boolean => {
    const col = mask.blockCol * CELLS_PER_BLOCK + Math.floor(fineCol / FINE_PER_CELL)
    const row = mask.blockRow * CELLS_PER_BLOCK + Math.floor(fineRow / FINE_PER_CELL)
    const lat = CHART_NORTH - (row + 0.5) / (BLOCKS_PER_DEGREE * CELLS_PER_BLOCK)
    const lon = CHART_WEST + (col + 0.5) / (BLOCKS_PER_DEGREE * CELLS_PER_BLOCK)
    return !isLand(base, lat, lon > 180 ? lon - 360 : lon)
  }
  for (let col = 0; col < cols; col++) {
    if (outsideSea(col, -FINE_PER_CELL)) stack.push(col, 0)
    if (outsideSea(col, rows)) stack.push(col, rows - 1)
  }
  for (let row = 0; row < rows; row++) {
    if (outsideSea(-FINE_PER_CELL, row)) stack.push(0, row)
    if (outsideSea(cols, row)) stack.push(cols - 1, row)
  }
  while (stack.length > 0) {
    const row = stack.pop() as number
    const col = stack.pop() as number
    if (!open(col, row)) continue
    let west = col
    while (west > 0 && open(west - 1, row)) west--
    let east = col
    while (east < cols - 1 && open(east + 1, row)) east++
    for (let at = west; at <= east; at++) {
      const cell = row * cols + at
      reached[cell >> 3] = (reached[cell >> 3] as number) | (1 << (cell & 7))
    }
    for (const next of [row - 1, row + 1]) {
      if (next < 0 || next >= rows) continue
      for (let at = west; at <= east; at++) if (open(at, next) && (at === west || !open(at - 1, next))) stack.push(at, next)
    }
  }
  let shut = 0
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (isFine(mask, col, row) || isReached(col, row)) continue
      const at = row * cols + col
      mask.fine[at >> 3] = (mask.fine[at >> 3] as number) | (1 << (at & 7))
      shut++
    }
  }
  return shut
}

const masks: AreaMask[] = []
for (const [index, land] of areaLands.entries()) {
  // OpenStreetMap's land is cut away inside the wartime coverages: the two together are the area's land.
  const mask = areaMask({ ...land, polygons: [...land.polygons, ...land.wartime.polygons], coast: [...land.coast, ...land.wartime.coast] })
  const shut = shutWaters(mask)
  masks.push(mask)
  console.log(`${AREAS[index]?.name}: ${land.polygons.length} polygons, ${land.coast.length} coast lines; ${shut} fine cells of water shut in`)
}
const maskBytes = packFineLevel(masks)
writeFileSync(join(outDirectory, 'land-mask.bin'), maskBytes)
console.log(`Finer mask: ${(maskBytes.length / 1e6).toFixed(2)} MB; done in ${((Date.now() - started) / 1000).toFixed(0)} s`)
