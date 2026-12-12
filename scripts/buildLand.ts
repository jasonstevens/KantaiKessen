/**
 * Builds the chart's land from GSHHG, the Global Self-consistent, Hierarchical, High-resolution Geography database
 * (Wessel and Smith, version 2.3.7, LGPL 3 or later; `doc/data/sources.md`):
 *
 *   node scripts/buildLand.ts <directory of GSHHG's native binaries>
 *
 * The directory holds `gshhs_l.b`, `gshhs_i.b`, `gshhs_h.b` and `gshhs_f.b` from `gshhg-bin-2.3.7.zip`, with its
 * `LICENSE.TXT` and `COPYING.LESSERv3`, and the GNU General Public License 3 as `COPYINGv3` (from gnu.org, which the
 * zip leaves out). Writes, under `public/world/`:
 *
 * - `land.json`: the whole chart at GSHHG's low resolution (5 km), for when most of the Pacific is on screen.
 * - `coast/`: the chart at GSHHG's intermediate (1 km), high (200 m) and full resolution, each in tiles of its own
 *   size (`COAST_LEVELS`), one file a tile, so only the tiles looked at are loaded; `coast/index.json` lists them.
 *   The licence's files go with them, and a `README.TXT` saying what was changed, as the licence asks.
 * - `land-mask.bin`: the land mask the simulation routes and grounds by (`src/sim/world/landMask.ts`), from the full
 *   resolution. A cell is land if its centre is inside a polygon or a coast passes through it, so no track can cross
 *   land between two cells; water not joined by sea to the Pacific is written in as land too, so no ship can go there
 *   though the chart draws it as sea.
 *
 * The land is GSHHG's level 1, its shores with the ocean; of its lakes only the Caspian is cut out, the one lake the
 * chart drew as water before. Antarctica (levels 5 and 6) is south of the chart.
 *
 * Polygons are in chart longitude (15 to 294), as flat lists of longitude then latitude. Rings are wound as d3-geo
 * reads them (the land on the inside of an outer ring, a hole the other way), which the chart's globe needs to cut
 * land at the horizon, and no edge is longer than a quarter of a degree, so the straight edges clipping leaves along
 * a tile's side follow its parallel or meridian on the globe too.
 */
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { geoArea } from 'd3-geo'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from '../src/sim/world/extent.ts'
import { readData } from '../src/sim/data/readData.ts'
import { CELLS_PER_DEGREE, CELL_COLS, CELL_ROWS, createLandMask, packLandMask } from '../src/sim/world/landMask.ts'

/** A ring as a flat list: longitude, latitude, longitude, ... with no point repeated at its end. */
type Ring = number[]
/** A polygon's rings, the outer first. */
type Polygon = Ring[]

interface Box {
  west: number
  east: number
  south: number
  north: number
}

const directory = process.argv[2]
if (!directory) {
  console.error('Usage: node scripts/buildLand.ts <directory of GSHHG binaries>')
  process.exit(1)
}

/** The tiled levels: GSHHG's resolution, the tiles' size in degrees, and the places each file's points are rounded to. */
const COAST_LEVELS = [
  { name: 'i', file: 'gshhs_i.b', tileDegrees: 10, title: 'intermediate (1 km)' },
  { name: 'h', file: 'gshhs_h.b', tileDegrees: 5, title: 'high (200 m)' },
  { name: 'f', file: 'gshhs_f.b', tileDegrees: 2, title: 'full (about 100 m)' },
] as const
/** Points in a tile's file are whole hundred-thousandths of a degree (about a metre), the same grid in every tile. */
const GRID = 1e5
/** Tiles overlap by this much, so no hairline of sea shows between two tiles of land. */
const TILE_OVERLAP = 0.02
const SOURCE = 'GSHHG 2.3.7, the Global Self-consistent, Hierarchical, High-resolution Geography database, by Paul Wessel and Walter H. F. Smith (University of Hawaii and NOAA), under the GNU Lesser General Public License 3 or later; clipped to the chart and cut into tiles'

const CHART_BOX: Box = { west: CHART_WEST, east: CHART_EAST, south: CHART_SOUTH, north: CHART_NORTH }

/**
 * GSHHG's polygons of one resolution that touch the chart, in chart longitude: each level 1 polygon (land on the
 * ocean), the Caspian cut out of Eurasia as its hole. The file is big-endian: a header of eleven integers per polygon
 * (id, points, flags, west, east, south, north, area, full area, container, ancestor), then its points in
 * micro-degrees. Points are 0 to 360; a polygon across Greenwich (Eurasia, Africa) has those west of it above 270.
 */
function readGshhg(file: string): Polygon[] {
  const bytes = readFileSync(join(directory as string, file))
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const land = new Map<number, Polygon>()
  const lakes: { container: number; ring: Ring }[] = []
  for (let at = 0; at < bytes.length;) {
    const id = view.getInt32(at)
    const count = view.getInt32(at + 4)
    const flag = view.getInt32(at + 8)
    const container = view.getInt32(at + 36)
    const level = flag & 255
    const greenwich = ((flag >> 16) & 1) === 1
    const south = view.getInt32(at + 20) / 1e6
    const north = view.getInt32(at + 24) / 1e6
    at += 44
    const wanted = (level === 1 || level === 2) && north > CHART_SOUTH && south < CHART_NORTH
    if (wanted) {
      const ring: Ring = new Array<number>(count * 2)
      for (let index = 0; index < count; index++) {
        const x = view.getInt32(at + index * 8) / 1e6
        ring[index * 2] = greenwich && x > 270 ? x - 360 : x
        ring[index * 2 + 1] = view.getInt32(at + index * 8 + 4) / 1e6
      }
      // GSHHG closes each ring by repeating its first point.
      if (ring.length >= 4 && ring[0] === ring[ring.length - 2] && ring[1] === ring[ring.length - 1]) ring.length -= 2
      if (level === 1) land.set(id, [ring])
      else lakes.push({ container, ring })
    }
    at += count * 8
  }
  // The Caspian: the lake round 51°E, 42°N.
  for (const lake of lakes) {
    if (!inRing(lake.ring, 51, 42)) continue
    land.get(lake.container)?.push(lake.ring)
  }
  return [...land.values()].map(windPolygon).filter(polygon => {
    const box = boundsOf(polygon[0] as Ring)
    return box.east > CHART_WEST && box.west < CHART_EAST && box.north > CHART_SOUTH && box.south < CHART_NORTH
  })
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

/** Whether a ring, as d3-geo winds it, encloses less than half the globe. */
function enclosesItsInside(ring: Ring): boolean {
  const points: [number, number][] = []
  for (let index = 0; index < ring.length; index += 2) points.push([ring[index] as number, ring[index + 1] as number])
  points.push([ring[0] as number, ring[1] as number])
  return geoArea({ type: 'Polygon', coordinates: [points] }) < 2 * Math.PI
}

function reversed(ring: Ring): Ring {
  const out: Ring = new Array<number>(ring.length)
  for (let index = 0; index < ring.length; index += 2) {
    out[ring.length - 2 - index] = ring[index] as number
    out[ring.length - 1 - index] = ring[index + 1] as number
  }
  return out
}

/**
 * A polygon wound for d3-geo: the outer ring round its inside, holes the other way. Clipping keeps a ring's way
 * round, so this is done once, before the polygons are cut up.
 */
function windPolygon(polygon: Polygon): Polygon {
  return polygon.map((ring, index) => (enclosesItsInside(ring) === (index === 0) ? ring : reversed(ring)))
}

/** Clips a ring to one side of a line of constant longitude (axis 0) or latitude (axis 1) (Sutherland-Hodgman). */
function clipRing(ring: Ring, axis: 0 | 1, limit: number, keepAbove: boolean): Ring {
  const output: Ring = []
  const count = ring.length / 2
  if (count === 0) return output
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

/** The polygons that fall in a box, clipped to it, each with its outer ring's bounds. */
function clipPolygons(polygons: { rings: Polygon; bounds: Box }[], box: Box): { rings: Polygon; bounds: Box }[] {
  const clipped: { rings: Polygon; bounds: Box }[] = []
  for (const { rings, bounds } of polygons) {
    if (bounds.east < box.west || bounds.west > box.east || bounds.north < box.south || bounds.south > box.north) continue
    if (bounds.west >= box.west && bounds.east <= box.east && bounds.south >= box.south && bounds.north <= box.north) {
      clipped.push({ rings, bounds })
      continue
    }
    const kept: Polygon = []
    for (const [index, ring] of rings.entries()) {
      let result = clipRing(ring, 0, box.west, true)
      result = clipRing(result, 0, box.east, false)
      result = clipRing(result, 1, box.south, true)
      result = clipRing(result, 1, box.north, false)
      if (result.length >= 6) kept.push(result)
      // A polygon whose outer ring clipped away is gone, holes and all.
      else if (index === 0) break
    }
    if (kept[0] !== undefined) clipped.push({ rings: kept, bounds: boundsOf(kept[0]) })
  }
  return clipped
}

/** The longest an edge may be, in degrees; longer ones are divided evenly in longitude and latitude. */
const MAX_EDGE = 0.25

function densify(ring: Ring): Ring {
  const dense: Ring = []
  for (let index = 0; index < ring.length; index += 2) {
    const x1 = ring[index] as number
    const y1 = ring[index + 1] as number
    const x2 = ring[(index + 2) % ring.length] as number
    const y2 = ring[(index + 3) % ring.length] as number
    dense.push(x1, y1)
    const pieces = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / MAX_EDGE)
    for (let piece = 1; piece < pieces; piece++) dense.push(x1 + ((x2 - x1) * piece) / pieces, y1 + ((y2 - y1) * piece) / pieces)
  }
  return dense
}

/** A ring rounded to a grid (points per degree), without the repeats rounding leaves; empty if fewer than three points are left. */
function rounded(ring: Ring, perDegree: number): Ring {
  const out: Ring = []
  for (let index = 0; index < ring.length; index += 2) {
    const x = Math.round((ring[index] as number) * perDegree)
    const y = Math.round((ring[index + 1] as number) * perDegree)
    if (out.length >= 2 && out[out.length - 2] === x && out[out.length - 1] === y) continue
    out.push(x, y)
  }
  while (out.length >= 4 && out[0] === out[out.length - 2] && out[1] === out[out.length - 1]) out.length -= 2
  return out.length >= 6 ? out : []
}

/** Whether an edge of a clipped ring runs along one of the chart's edges: where clipping cut the land, not its coast. */
function onChartEdge(x1: number, y1: number, x2: number, y2: number, perDegree: number): boolean {
  return (x1 === x2 && (x1 === CHART_WEST * perDegree || x1 === CHART_EAST * perDegree))
    || (y1 === y2 && (y1 === CHART_NORTH * perDegree || y1 === CHART_SOUTH * perDegree))
}

/** A ring's coast: its edges in runs, leaving out those along the chart's edges. The ring is on a grid of `perDegree`. */
function coastOf(ring: Ring, perDegree: number): Ring[] {
  const runs: Ring[] = []
  const count = ring.length / 2
  // Start the walk just after an edge along the chart's edge, if there is one, so no run is split at the ring's start.
  let start = 0
  for (let index = 0; index < count; index++) {
    const next = (index + 1) % count
    if (onChartEdge(ring[index * 2] as number, ring[index * 2 + 1] as number, ring[next * 2] as number, ring[next * 2 + 1] as number, perDegree)) {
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
    if (onChartEdge(x1, y1, x2, y2, perDegree)) {
      if (run.length >= 4) runs.push(run)
      run = []
      continue
    }
    if (run.length === 0) run.push(x1, y1)
    run.push(x2, y2)
  }
  if (run.length >= 4) runs.push(run)
  return runs
}

const withBounds = (polygons: Polygon[]): { rings: Polygon; bounds: Box }[] => polygons.map(rings => ({ rings, bounds: boundsOf(rings[0] as Ring) }))

rmSync('public/world/land-10m.json', { force: true })
rmSync('public/world/coast', { recursive: true, force: true })
mkdirSync('public/world/coast', { recursive: true })
for (const file of ['LICENSE.TXT', 'COPYING.LESSERv3', 'COPYINGv3']) copyFileSync(join(directory, file), join('public/world/coast', file))
// The notice the licence asks of a modified copy: what this is, what was done to it, and where the original is.
writeFileSync('public/world/coast/README.TXT', `These files, and public/world/land.json and public/world/land-mask.bin, are a modified copy of
GSHHG 2.3.7 (June 15, 2017), the Global Self-consistent, Hierarchical, High-resolution Geography database,
by Paul Wessel and Walter H. F. Smith (Wessel, P., and W. H. F. Smith, 1996, A global, self-consistent,
hierarchical, high-resolution shoreline database, J. Geophys. Res., 101(B4), 8741-8743), distributed by
the University of Hawaii (https://www.soest.hawaii.edu/pwessel/gshhg/) and NOAA's National Centers for
Environmental Information (https://www.ngdc.noaa.gov/mgg/shorelines/).

GSHHG is distributed under the GNU Lesser General Public License, version 3 or later (COPYING.LESSERv3,
which extends the GNU General Public License, COPYINGv3), with the permission notice in LICENSE.TXT. This
copy is under the same licence.

Modified by Kantai Kessen's scripts/buildLand.ts: the level 1 shorelines (and the Caspian Sea, a level 2
lake) of the low, intermediate, high and full resolutions, clipped to 15E to 66W and 70N to 60S, cut into
tiles, edges longer than a quarter of a degree divided, points rounded to 0.00001 of a degree (0.001 in
land.json), and written in the format that script describes; land-mask.bin is a grid of land and sea
worked out from the full resolution. The game draws the full resolution with its corners rounded into
curves (src/ui/chart/coastCurve.ts), no more than about 40 m from the corner each rounds.
`)

// The whole chart at low resolution, rounded to a thousandth of a degree, its coast drawn from its rings.
const coarsePolygons = clipPolygons(withBounds(readGshhg('gshhs_l.b')), CHART_BOX)
const COARSE_GRID = 1000
const coarseRings = coarsePolygons.map(({ rings }) => rings.map(ring => rounded(densify(ring), COARSE_GRID)).filter(ring => ring.length > 0)).filter(rings => rings.length > 0)
const coarse = {
  source: `${SOURCE.replace('; clipped', ', low resolution (5 km); clipped')}`,
  polygons: coarseRings.map(rings => rings.map(ring => ring.map(value => value / COARSE_GRID))),
  coastlines: coarseRings.flatMap(rings => rings.flatMap(ring => coastOf(ring, COARSE_GRID))).map(line => line.map(value => value / COARSE_GRID)),
}
writeFileSync('public/world/land.json', JSON.stringify(coarse))
console.log(`Low: ${coarse.polygons.length} polygons, ${coarse.polygons.reduce((sum, rings) => sum + rings.reduce((inner, ring) => inner + ring.length / 2, 0), 0)} points`)

/**
 * A tile's file, little-endian: "KKC1", its polygon count, each polygon's ring count, each ring's point count, then
 * each ring's first point as two 32-bit integers and its other points as 16-bit steps from the point before, all in
 * hundred-thousandths of a degree (chart longitude, latitude). No step is longer than a quarter of a degree.
 */
function tileFile(polygons: Ring[][]): Uint8Array {
  const rings = polygons.flat()
  const points = rings.reduce((sum, ring) => sum + ring.length / 2, 0)
  const bytes = new Uint8Array(8 + 4 * polygons.length + 4 * rings.length + 8 * rings.length + 4 * (points - rings.length))
  const view = new DataView(bytes.buffer)
  let at = 0
  view.setUint32(at, 0x31434b4b, true)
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
  for (const ring of rings) {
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
  return bytes
}

/** A tile's core box on a grid of tiles a number of degrees across, and that box grown by the overlap, never past the chart. */
function tileBoxes(degrees: number, col: number, row: number): { box: Box; grown: Box } {
  const west = CHART_WEST + col * degrees
  const north = CHART_NORTH - row * degrees
  const box: Box = { west, east: Math.min(CHART_EAST, west + degrees), south: Math.max(CHART_SOUTH, north - degrees), north }
  const grown: Box = {
    west: Math.max(CHART_WEST, box.west - TILE_OVERLAP),
    east: Math.min(CHART_EAST, box.east + TILE_OVERLAP),
    south: Math.max(CHART_SOUTH, box.south - TILE_OVERLAP),
    north: Math.min(CHART_NORTH, box.north + TILE_OVERLAP),
  }
  return { box, grown }
}

const PARENT_DEGREES = 10
const index: { source: string; licence: string; overlap: number; levels: { name: string; tileDegrees: number; tiles: string[] }[] } = {
  source: SOURCE,
  licence: 'GNU Lesser General Public License 3 or later: LICENSE.TXT and COPYING.LESSERv3 here, and COPYINGv3 (the GNU General Public License it extends)',
  overlap: TILE_OVERLAP,
  levels: [],
}
let fullPolygons: Polygon[] = []
for (const level of COAST_LEVELS) {
  const polygons = withBounds(readGshhg(level.file))
  if (level.name === 'f') fullPolygons = clipPolygons(polygons, CHART_BOX).map(polygon => polygon.rings)
  mkdirSync(`public/world/coast/${level.name}`, { recursive: true })
  const tiles: string[] = []
  let points = 0
  let bytes = 0
  const per = PARENT_DEGREES / level.tileDegrees
  for (let parentRow = 0; parentRow < Math.ceil((CHART_NORTH - CHART_SOUTH) / PARENT_DEGREES); parentRow++) {
    for (let parentCol = 0; parentCol < Math.ceil((CHART_EAST - CHART_WEST) / PARENT_DEGREES); parentCol++) {
      const parent = clipPolygons(polygons, tileBoxes(PARENT_DEGREES, parentCol, parentRow).grown)
      if (parent.length === 0) continue
      for (let row = parentRow * per; row < (parentRow + 1) * per; row++) {
        for (let col = parentCol * per; col < (parentCol + 1) * per; col++) {
          const { box, grown } = tileBoxes(level.tileDegrees, col, row)
          if (box.west >= CHART_EAST || box.north <= CHART_SOUTH) continue
          const kept = clipPolygons(parent, grown)
            .map(({ rings }) => rings.map(ring => rounded(densify(ring), GRID)).filter(ring => ring.length > 0))
            .filter(rings => rings.length > 0)
          if (kept.length === 0) continue
          const file = tileFile(kept)
          writeFileSync(`public/world/coast/${level.name}/${col}-${row}.bin`, file)
          tiles.push(`${col}-${row}`)
          bytes += file.length
          for (const rings of kept) for (const ring of rings) points += ring.length / 2
        }
      }
    }
  }
  tiles.sort((a, b) => {
    const [colA, rowA] = a.split('-').map(Number) as [number, number]
    const [colB, rowB] = b.split('-').map(Number) as [number, number]
    return rowA - rowB || colA - colB
  })
  index.levels.push({ name: level.name, tileDegrees: level.tileDegrees, tiles })
  console.log(`${level.title}: ${tiles.length} tiles of ${level.tileDegrees}°, ${points} points, ${(bytes / 1e6).toFixed(1)} MB`)
}
writeFileSync('public/world/coast/index.json', JSON.stringify(index))

// The land mask, from the full resolution: first a bit for every cell of the chart, then packed into its two levels.
const allCells = new Uint8Array(Math.ceil((CELL_COLS * CELL_ROWS) / 8))

function setCell(col: number, row: number): void {
  const at = row * CELL_COLS + col
  allCells[Math.floor(at / 8)] = (allCells[Math.floor(at / 8)] as number) | (1 << (at % 8))
}

function clearCell(col: number, row: number): void {
  const at = row * CELL_COLS + col
  allCells[Math.floor(at / 8)] = (allCells[Math.floor(at / 8)] as number) & ~(1 << (at % 8))
}

function cellIsSet(col: number, row: number): boolean {
  const at = row * CELL_COLS + col
  return ((allCells[Math.floor(at / 8)] as number) & (1 << (at % 8))) !== 0
}

// Cells whose centre is inside a polygon, by even-odd crossings along each row of cell centres. Each edge adds its
// crossing to the rows it spans, so a continent's million edges aren't tested against every row.
for (const rings of fullPolygons) {
  const bounds = boundsOf(rings[0] as Ring)
  const firstRow = Math.max(0, Math.floor((CHART_NORTH - bounds.north) * CELLS_PER_DEGREE))
  const lastRow = Math.min(CELL_ROWS - 1, Math.floor((CHART_NORTH - bounds.south) * CELLS_PER_DEGREE))
  if (lastRow < firstRow) continue
  const crossings: number[][] = Array.from({ length: lastRow - firstRow + 1 }, () => [])
  for (const ring of rings) {
    for (let at = 0; at < ring.length; at += 2) {
      const x1 = ring[at] as number
      const y1 = ring[at + 1] as number
      const x2 = ring[(at + 2) % ring.length] as number
      const y2 = ring[(at + 3) % ring.length] as number
      const from = Math.max(firstRow, Math.floor((CHART_NORTH - Math.max(y1, y2)) * CELLS_PER_DEGREE - 0.5))
      const to = Math.min(lastRow, Math.ceil((CHART_NORTH - Math.min(y1, y2)) * CELLS_PER_DEGREE - 0.5))
      for (let row = from; row <= to; row++) {
        const lat = CHART_NORTH - (row + 0.5) / CELLS_PER_DEGREE
        if (y1 > lat !== y2 > lat) (crossings[row - firstRow] as number[]).push(x1 + ((lat - y1) / (y2 - y1)) * (x2 - x1))
      }
    }
  }
  for (let row = firstRow; row <= lastRow; row++) {
    const inRow = (crossings[row - firstRow] as number[]).sort((a, b) => a - b)
    for (let pair = 0; pair + 1 < inRow.length; pair += 2) {
      const firstCol = Math.ceil(((inRow[pair] as number) - CHART_WEST) * CELLS_PER_DEGREE - 0.5)
      const lastCol = Math.floor(((inRow[pair + 1] as number) - CHART_WEST) * CELLS_PER_DEGREE - 0.5)
      for (let col = Math.max(0, firstCol); col <= Math.min(CELL_COLS - 1, lastCol); col++) setCell(col, row)
    }
  }
}

// Every cell the coast passes through, so thin land and diagonal coasts leave no gap. The edges clipping left along
// the chart's own edges aren't coast.
const SUBSTEP = 1 / (CELLS_PER_DEGREE * 8)
function markLine(x1: number, y1: number, x2: number, y2: number): void {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / SUBSTEP))
  for (let step = 0; step <= steps; step++) {
    const x = x1 + ((x2 - x1) * step) / steps
    const lat = y1 + ((y2 - y1) * step) / steps
    if (x < CHART_WEST || x >= CHART_EAST || lat <= CHART_SOUTH || lat > CHART_NORTH) continue
    setCell(Math.floor((x - CHART_WEST) * CELLS_PER_DEGREE), Math.min(CELL_ROWS - 1, Math.floor((CHART_NORTH - lat) * CELLS_PER_DEGREE)))
  }
}
for (const rings of fullPolygons) {
  for (const ring of rings) {
    for (let at = 0; at < ring.length; at += 2) {
      const x1 = ring[at] as number
      const y1 = ring[at + 1] as number
      const x2 = ring[(at + 2) % ring.length] as number
      const y2 = ring[(at + 3) % ring.length] as number
      if ((x1 === x2 && (x1 === CHART_WEST || x1 === CHART_EAST)) || (y1 === y2 && (y1 === CHART_NORTH || y1 === CHART_SOUTH))) continue
      markLine(x1, y1, x2, y2)
    }
  }
}

// Harbour entrances narrower than a cell or two, which the coast above closes: each base's recorded entrance
// channel is opened as sea, a cell and a half wide so a ship can follow it corner to corner.
let channels = 0
for (const base of Object.values(readData().bases)) {
  if (!base.channel) continue
  channels++
  for (let at = 0; at + 1 < base.channel.length; at++) {
    const from = base.channel[at] as { lat: number; lon: number }
    const to = base.channel[at + 1] as { lat: number; lon: number }
    const x1 = from.lon < 0 ? from.lon + 360 : from.lon
    const x2 = to.lon < 0 ? to.lon + 360 : to.lon
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(to.lat - from.lat)) / SUBSTEP))
    for (let step = 0; step <= steps; step++) {
      const x = x1 + ((x2 - x1) * step) / steps
      const lat = from.lat + ((to.lat - from.lat) * step) / steps
      for (const dx of [-0.25, 0.25]) {
        for (const dy of [-0.25, 0.25]) {
          const col = Math.floor((x - CHART_WEST) * CELLS_PER_DEGREE + dx)
          const row = Math.floor((CHART_NORTH - lat) * CELLS_PER_DEGREE + dy)
          if (col >= 0 && col < CELL_COLS && row >= 0 && row < CELL_ROWS) clearCell(col, row)
        }
      }
    }
  }
}

// Water no ship may sail, though the chart draws it as sea (the user's call: "Treat all of the water
// east of the western coast of North America as non-sailable"): every water not joined by sea to the Pacific is
// written into the mask as land, so routing, orders, the data's checks and the AI all keep out of it. That is the
// Caribbean, the Gulf of Mexico, Hudson Bay and the Atlantic off both Americas, which the chart's east edge and the
// isthmus shut off, and the Mediterranean, Black Sea, Baltic and Caspian, which its west edge does. The Indian Ocean,
// the Red Sea, the Persian Gulf and the Atlantic west of the Cape of Good Hope stay open, joined round the Cape, as
// does the approach to Cape Horn south of Tierra del Fuego. Doors close what would otherwise join the two.
const DOORS: { why: string; line: [[number, number], [number, number]] }[] = [
  // The Strait of Magellan's Atlantic mouth, Cabo Vírgenes to Punta Catalina: the strait is open from the Pacific, the Atlantic beyond it is not.
  { why: 'the Strait of Magellan', line: [[-68.45, -52.25], [-68.75, -52.75]] },
  // The Panama Canal, across the isthmus at the Gatún locks: the canal is not a passage a ship can be ordered through.
  { why: 'the Panama Canal', line: [[-80.05, 9.15], [-79.75, 9.40]] },
  // The Suez Canal, across it at Port Tewfik: the Red Sea is open, the Mediterranean is not.
  { why: 'the Suez Canal', line: [[32.45, 29.98], [32.65, 29.98]] },
]
for (const door of DOORS) {
  const [[lon1, lat1], [lon2, lat2]] = door.line
  markLine(lon1 < 0 ? lon1 + 360 : lon1, lat1, lon2 < 0 ? lon2 + 360 : lon2, lat2)
}
// The Pacific's water, filled from mid-ocean a row's run at a time, side to side only (a wall of cells touching at
// their corners holds, as it does for a route).
const PACIFIC: [number, number] = [-160, 0]
const reached = new Uint8Array(Math.ceil((CELL_COLS * CELL_ROWS) / 8))
const isReached = (col: number, row: number): boolean => {
  const at = row * CELL_COLS + col
  return ((reached[Math.floor(at / 8)] as number) & (1 << (at % 8))) !== 0
}
const open = (col: number, row: number): boolean => !cellIsSet(col, row) && !isReached(col, row)
const runs: number[] = [Math.floor((PACIFIC[0] + 360 - CHART_WEST) * CELLS_PER_DEGREE), Math.floor((CHART_NORTH - PACIFIC[1]) * CELLS_PER_DEGREE)]
let pacificCells = 0
while (runs.length > 0) {
  const row = runs.pop() as number
  const col = runs.pop() as number
  if (!open(col, row)) continue
  let west = col
  while (west > 0 && open(west - 1, row)) west--
  let east = col
  while (east < CELL_COLS - 1 && open(east + 1, row)) east++
  for (let at = west; at <= east; at++) {
    const cell = row * CELL_COLS + at
    reached[Math.floor(cell / 8)] = (reached[Math.floor(cell / 8)] as number) | (1 << (cell % 8))
  }
  pacificCells += east - west + 1
  for (const next of [row - 1, row + 1]) {
    if (next < 0 || next >= CELL_ROWS) continue
    for (let at = west; at <= east; at++) {
      if (open(at, next) && (at === west || !open(at - 1, next))) runs.push(at, next)
    }
  }
}
let closedCells = 0
for (let row = 0; row < CELL_ROWS; row++) {
  for (let col = 0; col < CELL_COLS; col++) {
    if (cellIsSet(col, row) || isReached(col, row)) continue
    setCell(col, row)
    closedCells++
  }
}
// What must have come out each way, so a leak through a gap in the coast is caught here.
const sailable = (lon: number, lat: number): boolean => isReached(Math.floor(((lon < 0 ? lon + 360 : lon) - CHART_WEST) * CELLS_PER_DEGREE), Math.floor((CHART_NORTH - lat) * CELLS_PER_DEGREE))
const EXPECTED: [string, number, number, boolean][] = [
  ['the Caribbean', -75, 15, false],
  ['the Gulf of Mexico', -90, 25, false],
  ['Hudson Bay', -85, 60, false],
  ['the Atlantic off the United States', -72, 35, false],
  ['the Atlantic off Argentina', -67, -46, false],
  ['the Mediterranean', 20, 35, false],
  ['the Black Sea', 34, 43, false],
  ['the Baltic', 20, 58, false],
  ['the Caspian', 51, 42, false],
  ['the Pacific off Panama', -79.5, 8.5, true],
  ['the approach to Cape Horn', -66.2, -57, true],
  ['the Atlantic off the Cape of Good Hope', 17, -36, true],
  ['the Indian Ocean', 70, -10, true],
  ['the Red Sea', 38.5, 20, true],
  ['the Persian Gulf', 51, 27, true],
]
const wrong = EXPECTED.filter(([, lon, lat, want]) => sailable(lon, lat) !== want).map(([name, , , want]) => `${name} came out ${want ? 'shut' : 'open'}`)
console.log(`Sailable water: ${pacificCells} cells; ${closedCells} cells of water shut off, through ${DOORS.map(door => door.why).join(', ')}`)

const packed = packLandMask(allCells)
writeFileSync('public/world/land-mask.bin', packed)

if (wrong.length > 0) throw new Error(wrong.join('; '))

const mask = createLandMask(packed)
console.log(`Mask: ${channels} entrance channels opened, ${mask.coastBlocks.length} coast blocks of ${mask.blocks.length}, ${packed.length} bytes`)
