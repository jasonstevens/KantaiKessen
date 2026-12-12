/**
 * Builds the chart's land from Natural Earth (public domain, naturalearthdata.com):
 *
 *   node scripts/buildLand.ts <directory of Natural Earth GeoJSON>
 *
 * The directory holds `ne_50m_land`, `ne_50m_coastline`, `ne_10m_land`, `ne_10m_coastline`, `ne_10m_minor_islands`
 * and `ne_10m_minor_islands_coastline`, each `.geojson`. Writes, under `public/world/`:
 *
 * - `land.json`: the whole chart at 1:50m, for when most of the Pacific is on screen.
 * - `land-10m.json`: the chart at 1:10m with the minor islands, cut into ten-degree tiles so only those on screen
 *   are drawn.
 * - `land-mask.bin`: the land mask the simulation routes and grounds by (`src/sim/world/landMask.ts`), from the
 *   1:10m data. A cell is land if its centre is inside a polygon or a coastline passes through it, so no track can
 *   cross land between two cells; water not joined by sea to the Pacific is written in as land too, so no ship can
 *   go there though the chart draws it as sea.
 *
 * Polygons and coastlines are in chart longitude (15 to 294), as flat lists of longitude then latitude. Rings are
 * wound as d3-geo reads them (the land on the inside of an outer ring, a hole the other way), which the chart's
 * globe needs to cut land at the horizon, and no edge is longer than a quarter of a degree, so the straight edges
 * clipping leaves along a tile's side follow its parallel or meridian on the globe too.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { geoArea } from 'd3-geo'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from '../src/sim/world/extent.ts'
import { readData } from '../src/sim/data/readData.ts'
import { CELLS_PER_DEGREE, CELL_COLS, CELL_ROWS, createLandMask, packLandMask } from '../src/sim/world/landMask.ts'

type Point = [number, number]
type Ring = Point[]

interface Geometry {
  type: string
  coordinates: unknown
}

interface Box {
  west: number
  east: number
  south: number
  north: number
}

const directory = process.argv[2]
if (!directory) {
  console.error('Usage: node scripts/buildLand.ts <directory of Natural Earth GeoJSON>')
  process.exit(1)
}

function readGeometries(name: string): Geometry[] {
  const collection = JSON.parse(readFileSync(join(directory as string, `${name}.geojson`), 'utf8')) as { features: { geometry: Geometry }[] }
  return collection.features.map(feature => feature.geometry)
}

/** Every polygon of some files, each its rings (the outer first), in native longitude. */
function readPolygons(...names: string[]): Ring[][] {
  return names.flatMap(readGeometries).flatMap(geometry =>
    geometry.type === 'Polygon' ? [geometry.coordinates as Ring[]] : geometry.coordinates as Ring[][])
}

/** Every line of some files, in chart longitude: a line across the date line jumps 360° in native longitude only. */
function readLines(...names: string[]): Ring[] {
  return names.flatMap(readGeometries)
    .flatMap(geometry => geometry.type === 'LineString' ? [geometry.coordinates as Ring] : geometry.coordinates as Ring[])
    .map(line => line.map(([lon, lat]): Point => [lon < 0 ? lon + 360 : lon, lat]))
}

/** Clips a ring to one side of a line of constant longitude or latitude (Sutherland-Hodgman). */
function clipRing(ring: Ring, axis: 0 | 1, limit: number, keepAbove: boolean): Ring {
  const inside = (point: Point) => (keepAbove ? point[axis] >= limit : point[axis] <= limit)
  const output: Ring = []
  for (let index = 0; index < ring.length; index++) {
    const current = ring[index] as Point
    const previous = ring[(index + ring.length - 1) % ring.length] as Point
    if (inside(current) !== inside(previous)) {
      const fraction = (limit - previous[axis]) / (current[axis] - previous[axis])
      const crossing: Point = [previous[0] + (current[0] - previous[0]) * fraction, previous[1] + (current[1] - previous[1]) * fraction]
      crossing[axis] = limit
      output.push(crossing)
    }
    if (inside(current)) output.push(current)
  }
  return output
}

function boundsOf(ring: Ring): Box {
  const box = { west: Infinity, east: -Infinity, south: Infinity, north: -Infinity }
  for (const [lon, lat] of ring) {
    box.west = Math.min(box.west, lon)
    box.east = Math.max(box.east, lon)
    box.south = Math.min(box.south, lat)
    box.north = Math.max(box.north, lat)
  }
  return box
}

/**
 * The polygons that fall in a box of chart longitude, clipped to it. The box is on one side of the date line, so it
 * is one box of native longitude: east of 180° the chart's longitude is the native one plus 360.
 */
function clipPolygons(polygons: { rings: Ring[]; bounds: Box }[], box: Box): Ring[][] {
  const shift = box.west >= 180 ? 360 : 0
  const west = box.west - shift
  const east = box.east - shift
  const clipped: Ring[][] = []
  for (const { rings, bounds } of polygons) {
    if (bounds.east < west || bounds.west > east || bounds.north < box.south || bounds.south > box.north) continue
    const inside = bounds.west >= west && bounds.east <= east && bounds.south >= box.south && bounds.north <= box.north
    const kept = rings.map(ring => {
      let result = ring
      if (!inside) {
        result = clipRing(result, 0, west, true)
        result = clipRing(result, 0, east, false)
        result = clipRing(result, 1, box.south, true)
        result = clipRing(result, 1, box.north, false)
      }
      return result.map(([lon, lat]): Point => [lon + shift, lat])
    }).filter(ring => ring.length >= 3)
    if (kept.length > 0 && (rings[0] as Ring).length >= 3 && kept[0] && kept[0].length >= 3) clipped.push(kept)
  }
  return clipped
}

/** The runs of each line that lie in a box of chart longitude, each run carried one point past the box's edge. */
function clipLines(lines: Ring[], box: Box): Ring[] {
  const inside = ([x, lat]: Point) => x >= box.west && x <= box.east && lat >= box.south && lat <= box.north
  const runs: Ring[] = []
  for (const line of lines) {
    let run: Ring = []
    for (let index = 0; index < line.length; index++) {
      const point = line[index] as Point
      if (inside(point)) {
        if (run.length === 0 && index > 0) run.push(line[index - 1] as Point)
        run.push(point)
      } else if (run.length > 0) {
        run.push(point)
        runs.push(run)
        run = []
      }
    }
    if (run.length >= 2) runs.push(run)
  }
  return runs
}

/** A ring or line as a flat list rounded to a number of decimal places, without the repeats rounding leaves. */
function flatten(points: Ring, places: number): number[] {
  const factor = 10 ** places
  const flat: number[] = []
  for (const [x, lat] of points) {
    const roundedX = Math.round(x * factor) / factor
    const roundedLat = Math.round(lat * factor) / factor
    if (flat.length >= 2 && flat[flat.length - 2] === roundedX && flat[flat.length - 1] === roundedLat) continue
    flat.push(roundedX, roundedLat)
  }
  return flat
}

/** The longest an edge may be, in degrees; longer ones are divided evenly in longitude and latitude. */
const MAX_EDGE = 0.25

function densify(ring: Ring): Ring {
  const dense: Ring = []
  for (let index = 0; index < ring.length; index++) {
    const [x1, y1] = ring[index] as Point
    const [x2, y2] = ring[(index + 1) % ring.length] as Point
    dense.push([x1, y1])
    const pieces = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / MAX_EDGE)
    for (let piece = 1; piece < pieces; piece++) dense.push([x1 + ((x2 - x1) * piece) / pieces, y1 + ((y2 - y1) * piece) / pieces])
  }
  return dense
}

/** Whether a ring, as d3-geo winds it, encloses less than half the globe. */
function enclosesItsInside(ring: Ring): boolean {
  return geoArea({ type: 'Polygon', coordinates: [[...ring, ring[0] as Point]] }) < 2 * Math.PI
}

/** A polygon's rings as flat lists, densified and wound for d3-geo: the outer ring round its inside, holes reversed. */
function flattenPolygon(rings: Ring[], places: number): number[][] {
  return rings.map((ring, index) => {
    const dense = densify(ring)
    const outer = index === 0
    if (enclosesItsInside(dense) !== outer) dense.reverse()
    return flatten(dense, places)
  }).filter(flat => flat.length >= 6)
}

function withBounds(polygons: Ring[][]): { rings: Ring[]; bounds: Box }[] {
  return polygons.map(rings => ({ rings, bounds: boundsOf(rings[0] as Ring) }))
}

/** The chart as its two boxes of chart longitude, one each side of the date line. */
const CHART_BOXES: Box[] = [
  { west: CHART_WEST, east: 180, south: CHART_SOUTH, north: CHART_NORTH },
  { west: 180, east: CHART_EAST, south: CHART_SOUTH, north: CHART_NORTH },
]
const CHART_BOX: Box = { west: CHART_WEST, east: CHART_EAST, south: CHART_SOUTH, north: CHART_NORTH }

mkdirSync('public/world', { recursive: true })

// The whole chart at 1:50m.
const coarsePolygons = withBounds(readPolygons('ne_50m_land'))
const coarseLines = readLines('ne_50m_coastline')
const coarse = {
  source: 'Natural Earth 1:50m land and coastline (public domain)',
  polygons: CHART_BOXES.flatMap(box => clipPolygons(coarsePolygons, box)).map(rings => flattenPolygon(rings, 3)).filter(rings => rings.length > 0),
  coastlines: clipLines(coarseLines, CHART_BOX).map(line => flatten(line, 3)),
}
writeFileSync('public/world/land.json', JSON.stringify(coarse))

// The chart at 1:10m, in tiles.
const TILE_DEGREES = 10
/** Tiles overlap by this much, so no hairline of sea shows between two tiles of land. */
const TILE_OVERLAP = 0.02
const finePolygons = withBounds(readPolygons('ne_10m_land', 'ne_10m_minor_islands'))
const fineLines = readLines('ne_10m_coastline', 'ne_10m_minor_islands_coastline')
const tiles: Record<string, { polygons: number[][][]; coastlines: number[][] }> = {}
let finePoints = 0
for (let row = 0; row < (CHART_NORTH - CHART_SOUTH) / TILE_DEGREES; row++) {
  for (let col = 0; col < (CHART_EAST - CHART_WEST) / TILE_DEGREES; col++) {
    const west = CHART_WEST + col * TILE_DEGREES
    const north = CHART_NORTH - row * TILE_DEGREES
    // The last column and row stop at the chart's east and south edges, which are not on a tile's.
    const box: Box = { west, east: Math.min(CHART_EAST, west + TILE_DEGREES), south: Math.max(CHART_SOUTH, north - TILE_DEGREES), north }
    // The overlap never reaches across the date line, where a tile's native longitude would wrap, or off the chart.
    const grown: Box = {
      west: box.west === 180 || box.west === CHART_WEST ? box.west : box.west - TILE_OVERLAP,
      east: box.east === 180 || box.east === CHART_EAST ? box.east : box.east + TILE_OVERLAP,
      south: box.south === CHART_SOUTH ? box.south : box.south - TILE_OVERLAP,
      north: box.north === CHART_NORTH ? box.north : box.north + TILE_OVERLAP,
    }
    const polygons = clipPolygons(finePolygons, grown).map(rings => flattenPolygon(rings, 4)).filter(rings => rings.length > 0)
    const coastlines = clipLines(fineLines, box).map(line => flatten(line, 4))
    if (polygons.length === 0 && coastlines.length === 0) continue
    for (const rings of polygons) for (const ring of rings) finePoints += ring.length / 2
    tiles[`${col}-${row}`] = { polygons, coastlines }
  }
}
writeFileSync('public/world/land-10m.json', JSON.stringify({
  source: 'Natural Earth 1:10m land, minor islands and their coastlines (public domain)',
  tileDegrees: TILE_DEGREES,
  tiles,
}))

// The land mask, from the 1:10m data: first a bit for every cell of the chart, then packed into its two levels.
const allCells = new Uint8Array(Math.ceil((CELL_COLS * CELL_ROWS) / 8))

function setCell(col: number, row: number): void {
  const index = row * CELL_COLS + col
  allCells[index >> 3] = (allCells[index >> 3] as number) | (1 << (index & 7))
}

// Cells whose centre is inside a polygon, by even-odd crossings along each row of cell centres. Each edge adds its
// crossing to the rows it spans, so a continent's hundred thousand edges aren't tested against every row.
for (const rings of CHART_BOXES.flatMap(box => clipPolygons(finePolygons, box))) {
  const bounds = boundsOf(rings[0] as Ring)
  const firstRow = Math.max(0, Math.floor((CHART_NORTH - bounds.north) * CELLS_PER_DEGREE))
  const lastRow = Math.min(CELL_ROWS - 1, Math.floor((CHART_NORTH - bounds.south) * CELLS_PER_DEGREE))
  if (lastRow < firstRow) continue
  const crossings: number[][] = Array.from({ length: lastRow - firstRow + 1 }, () => [])
  for (const ring of rings) {
    for (let index = 0; index < ring.length; index++) {
      const [x1, y1] = ring[index] as Point
      const [x2, y2] = ring[(index + 1) % ring.length] as Point
      const from = Math.max(firstRow, Math.floor((CHART_NORTH - Math.max(y1, y2)) * CELLS_PER_DEGREE - 0.5))
      const to = Math.min(lastRow, Math.ceil((CHART_NORTH - Math.min(y1, y2)) * CELLS_PER_DEGREE - 0.5))
      for (let row = from; row <= to; row++) {
        const lat = CHART_NORTH - (row + 0.5) / CELLS_PER_DEGREE
        if ((y1 > lat) !== (y2 > lat)) (crossings[row - firstRow] as number[]).push(x1 + ((lat - y1) / (y2 - y1)) * (x2 - x1))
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

// Every cell a coastline passes through, so thin land and diagonal coasts leave no gap.
const SUBSTEP = 1 / (CELLS_PER_DEGREE * 8)
for (const line of clipLines(fineLines, CHART_BOX)) {
  for (let index = 0; index + 1 < line.length; index++) {
    const [x1, y1] = line[index] as Point
    const [x2, y2] = line[index + 1] as Point
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / SUBSTEP))
    for (let step = 0; step <= steps; step++) {
      const x = x1 + ((x2 - x1) * step) / steps
      const lat = y1 + ((y2 - y1) * step) / steps
      if (x < CHART_WEST || x >= CHART_EAST || lat <= CHART_SOUTH || lat > CHART_NORTH) continue
      setCell(Math.floor((x - CHART_WEST) * CELLS_PER_DEGREE), Math.min(CELL_ROWS - 1, Math.floor((CHART_NORTH - lat) * CELLS_PER_DEGREE)))
    }
  }
}
// Harbour entrances narrower than a cell or two, which the coast above closes: each base's recorded entrance
// channel is opened as sea, a cell and a half wide so a ship can follow it corner to corner.
let channels = 0
for (const base of Object.values(readData().bases)) {
  if (!base.channel) continue
  channels++
  for (let index = 0; index + 1 < base.channel.length; index++) {
    const from = base.channel[index] as { lat: number; lon: number }
    const to = base.channel[index + 1] as { lat: number; lon: number }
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
          if (col < 0 || col >= CELL_COLS || row < 0 || row >= CELL_ROWS) continue
          const cell = row * CELL_COLS + col
          allCells[cell >> 3] = (allCells[cell >> 3] as number) & ~(1 << (cell & 7))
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
const DOORS: { why: string; line: [Point, Point] }[] = [
  // The Strait of Magellan's Atlantic mouth, Cabo Vírgenes to Punta Catalina: the strait is open from the Pacific, the Atlantic beyond it is not.
  { why: 'the Strait of Magellan', line: [[-68.45, -52.25], [-68.75, -52.75]] },
  // The Panama Canal, across the isthmus at the Gatún locks: the canal is not a passage a ship can be ordered through.
  { why: 'the Panama Canal', line: [[-80.05, 9.15], [-79.75, 9.40]] },
  // The Suez Canal, across it at Port Tewfik: the Red Sea is open, the Mediterranean is not.
  { why: 'the Suez Canal', line: [[32.45, 29.98], [32.65, 29.98]] },
]
function cellIsSet(col: number, row: number): boolean {
  const index = row * CELL_COLS + col
  return ((allCells[index >> 3] as number) & (1 << (index & 7))) !== 0
}
for (const door of DOORS) {
  const [[lon1, lat1], [lon2, lat2]] = door.line
  const x1 = lon1 < 0 ? lon1 + 360 : lon1
  const x2 = lon2 < 0 ? lon2 + 360 : lon2
  const steps = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(lat2 - lat1)) / SUBSTEP)
  for (let step = 0; step <= steps; step++) {
    const col = Math.floor((x1 + ((x2 - x1) * step) / steps - CHART_WEST) * CELLS_PER_DEGREE)
    const row = Math.floor((CHART_NORTH - (lat1 + ((lat2 - lat1) * step) / steps)) * CELLS_PER_DEGREE)
    if (col >= 0 && col < CELL_COLS && row >= 0 && row < CELL_ROWS) setCell(col, row)
  }
}
// The Pacific's water, filled from mid-ocean a row's run at a time, side to side only (a wall of cells touching at
// their corners holds, as it does for a route).
const PACIFIC: Point = [-160, 0]
const reached = new Uint8Array(Math.ceil((CELL_COLS * CELL_ROWS) / 8))
const isReached = (col: number, row: number): boolean => {
  const index = row * CELL_COLS + col
  return ((reached[index >> 3] as number) & (1 << (index & 7))) !== 0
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
    const index = row * CELL_COLS + at
    reached[index >> 3] = (reached[index >> 3] as number) | (1 << (index & 7))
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
console.log(`1:50m: ${coarse.polygons.length} polygons. 1:10m: ${Object.keys(tiles).length} tiles, ${finePoints} points. `
  + `Mask: ${channels} entrance channels opened, ${mask.coastBlocks.length} coast blocks of ${mask.blocks.length}, ${packed.length} bytes`)
