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
 * - `land-mask.bin`: the land mask the simulation routes and grounds by. A cell is land if its centre is inside a
 *   polygon or a coastline passes through it, so no track can cross land between two cells. It is built from the
 *   1:50m data: at five nautical miles a cell, the 1:10m coast's extra islets close straits (Sunda, Malacca) that
 *   the coarser coast leaves open. It moves to the 1:10m data with the finer masks (`doc/build-order.md`).
 *
 * Polygons and coastlines are in chart longitude (60 to 250), as flat lists of longitude then latitude. Rings are
 * wound as d3-geo reads them (the land on the inside of an outer ring, a hole the other way), which the chart's
 * globe needs to cut land at the horizon, and no edge is longer than a quarter of a degree, so the straight edges
 * clipping leaves along a tile's side follow its parallel or meridian on the globe too.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { geoArea } from 'd3-geo'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from '../src/sim/world/extent.ts'
import { MASK_CELLS_PER_DEGREE, MASK_COLS, MASK_ROWS, emptyLandMask, setLandCell } from '../src/sim/world/landMask.ts'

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
    const box: Box = { west, east: west + TILE_DEGREES, south: north - TILE_DEGREES, north }
    // The overlap never reaches across the date line, where a tile's native longitude would wrap.
    const grown: Box = {
      west: box.west === 180 ? 180 : box.west - TILE_OVERLAP,
      east: box.east === 180 ? 180 : box.east + TILE_OVERLAP,
      south: box.south - TILE_OVERLAP,
      north: box.north + TILE_OVERLAP,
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

// The land mask, from the 1:50m data.
const mask = emptyLandMask()

// Cells whose centre is inside a polygon, by even-odd crossings along each row of cell centres.
for (const rings of CHART_BOXES.flatMap(box => clipPolygons(coarsePolygons, box))) {
  const bounds = boundsOf(rings[0] as Ring)
  const firstRow = Math.max(0, Math.floor((CHART_NORTH - bounds.north) * MASK_CELLS_PER_DEGREE))
  const lastRow = Math.min(MASK_ROWS - 1, Math.floor((CHART_NORTH - bounds.south) * MASK_CELLS_PER_DEGREE))
  for (let row = firstRow; row <= lastRow; row++) {
    const lat = CHART_NORTH - (row + 0.5) / MASK_CELLS_PER_DEGREE
    const crossings: number[] = []
    for (const ring of rings) {
      for (let index = 0; index < ring.length; index++) {
        const [x1, y1] = ring[index] as Point
        const [x2, y2] = ring[(index + 1) % ring.length] as Point
        if ((y1 > lat) !== (y2 > lat)) crossings.push(x1 + ((lat - y1) / (y2 - y1)) * (x2 - x1))
      }
    }
    crossings.sort((a, b) => a - b)
    for (let pair = 0; pair + 1 < crossings.length; pair += 2) {
      const firstCol = Math.ceil(((crossings[pair] as number) - CHART_WEST) * MASK_CELLS_PER_DEGREE - 0.5)
      const lastCol = Math.floor(((crossings[pair + 1] as number) - CHART_WEST) * MASK_CELLS_PER_DEGREE - 0.5)
      for (let col = Math.max(0, firstCol); col <= Math.min(MASK_COLS - 1, lastCol); col++) setLandCell(mask, col, row)
    }
  }
}

// Every cell a coastline passes through, so thin land and diagonal coasts leave no gap.
const SUBSTEP = 1 / (MASK_CELLS_PER_DEGREE * 8)
for (const line of clipLines(coarseLines, CHART_BOX)) {
  for (let index = 0; index + 1 < line.length; index++) {
    const [x1, y1] = line[index] as Point
    const [x2, y2] = line[index + 1] as Point
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / SUBSTEP))
    for (let step = 0; step <= steps; step++) {
      const x = x1 + ((x2 - x1) * step) / steps
      const lat = y1 + ((y2 - y1) * step) / steps
      if (x < CHART_WEST || x >= CHART_EAST || lat <= CHART_SOUTH || lat > CHART_NORTH) continue
      setLandCell(mask, Math.floor((x - CHART_WEST) * MASK_CELLS_PER_DEGREE), Math.min(MASK_ROWS - 1, Math.floor((CHART_NORTH - lat) * MASK_CELLS_PER_DEGREE)))
    }
  }
}
writeFileSync('public/world/land-mask.bin', mask.bits)

let landCells = 0
for (const byte of mask.bits) for (let bit = 0; bit < 8; bit++) if (byte & (1 << bit)) landCells++
console.log(`1:50m: ${coarse.polygons.length} polygons. 1:10m: ${Object.keys(tiles).length} tiles, ${finePoints} points. `
  + `Mask: ${landCells} of ${MASK_COLS * MASK_ROWS} cells land`)
