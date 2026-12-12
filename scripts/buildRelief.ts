/**
 * Builds the chart's relief, the pictures of the sea floor and the land it is drawn with, into `public/world/relief/`:
 *
 *   node scripts/buildRelief.ts <folder to keep the downloaded elevations in>
 *
 * The elevations are NOAA's ETOPO1 (public domain), one point to a minute of arc, fetched in bands from an ERDDAP
 * server into the folder given and kept there, so a second run fetches nothing. They are too large for the repo
 * (about 800 MB), and only this script reads them.
 *
 * Two pictures are made of the whole chart, both in the chart's own Mercator so a tile is drawn with no bending:
 *
 * - the sea, tinted by depth and lightly modelled by light; land is painted as the shallowest water;
 * - the land, tinted by height and fully modelled; sea is painted as the lowest land.
 *
 * The chart lays the land picture over the sea picture through the shape of its own coastline (Natural Earth's), so
 * the coast stays sharp at any zoom and where the two sources disagree about it neither shows a gap.
 *
 * Each picture is written once whole, at 15 pixels to a degree (`base`), which also serves the globe, and as tiles at
 * 30 and 60 pixels to a degree. Where there is land or water shallower than 200 metres there are tiles at 120 and
 * 240 too, from NOAA's ETOPO 2022 (public domain), a cell to 15 seconds of arc, fetched in five-degree blocks into
 * `fine/` in the same folder (about 5 GB). `--fetch` only fetches. A tile carries a pixel of its neighbours round its edge, so tiles drawn side by side
 * show no seam. The pictures are encoded as WebP by a browser (Playwright's).
 */
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from '../src/sim/world/extent.ts'
import { LAND, SEA, exaggeration, lit } from './reliefLook.ts'

const SOURCE = 'https://upwell.pfeg.noaa.gov/erddap/griddap/etopo360.dods'
const USER_AGENT = 'ShipDataResearch/1.0 (generic research client)'
/** Points to a degree in the source. */
const NATIVE = 60
const BAND_DEGREES = 5
const TILE = 512
const GUTTER = 1
const BASE_PIXELS_PER_DEGREE = 15
const TILE_LEVELS = [30, 60]
/** Levels made from the finer elevations, and only where there is land or shallow water. */
const FINE_LEVELS = [120, 240]
const QUALITY = 0.82
const RADIANS = Math.PI / 180

const mercator = (lat: number): number => Math.log(Math.tan(Math.PI / 4 + (lat * RADIANS) / 2))
const latitudeOf = (y: number): number => (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / RADIANS
const MERCATOR_NORTH = mercator(CHART_NORTH)
const MERCATOR_SOUTH = mercator(CHART_SOUTH)

interface Grid {
  south: number
  west: number
  /** Degrees between points. */
  step: number
  rows: number
  cols: number
  data: Int16Array
}

/** The coarse elevations are fetched in pieces this many degrees of longitude wide, several at once. */
const PIECE_DEGREES = 10
const PIECES_AT_ONCE = 6

/** The values of an OPeNDAP answer: a text header, "Data:", the count of values twice, then each value in four bytes. */
function dodsValues(bytes: Buffer, file: string, expected: number, read: (bytes: Buffer, at: number) => number): Int32Array {
  const start = bytes.indexOf('Data:\n') + 6
  const count = bytes.readUInt32BE(start)
  if (count !== expected) throw new Error(`${file}: ${count} values, not ${expected}`)
  const values = new Int32Array(count)
  for (let index = 0; index < count; index++) values[index] = read(bytes, start + 8 + index * 4)
  return values
}

/** Fetches a file once, trying again a few times if the server fails. */
async function fetchOnce(url: string, file: string, expected: number): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    if (existsSync(file) && statSync(file).size >= expected) return
    try {
      const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } })
      if (!response.ok) throw new Error(`the server answered ${response.status}`)
      const bytes = Buffer.from(await response.arrayBuffer())
      if (bytes.length < expected) throw new Error(`${bytes.length} bytes`)
      writeFileSync(file, bytes)
      return
    } catch (error) {
      if (attempt === 5) throw new Error(`${file}: ${String(error)}`, { cause: error })
      await new Promise(resolve => setTimeout(resolve, 20_000 * attempt))
    }
  }
}

/** Runs jobs a few at a time. */
async function inParallel<T>(jobs: T[], atOnce: number, run: (job: T) => Promise<void>): Promise<void> {
  const queue = [...jobs]
  await Promise.all(Array.from({ length: atOnce }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) await run(job)
  }))
}

/**
 * The coarse elevations of the whole chart, fetched in bands five degrees high, each in pieces ten degrees wide, and
 * kept as `band<band>-<west>.dods`: a piece holds its points from its west edge to just short of its east edge, the
 * last to the chart's east edge itself.
 */
async function fetchBands(folder: string): Promise<Grid> {
  mkdirSync(folder, { recursive: true })
  const cols = (CHART_EAST - CHART_WEST) * NATIVE + 1
  const rows = (CHART_NORTH - CHART_SOUTH) * NATIVE + 1
  const data = new Int16Array(rows * cols)
  const bands = (CHART_NORTH - CHART_SOUTH) / BAND_DEGREES
  const pieces: { band: number; south: number; north: number; bandRows: number; west: number; pieceCols: number; file: string }[] = []
  for (let band = 0; band < bands; band++) {
    const south = CHART_SOUTH + band * BAND_DEGREES
    const last = band === bands - 1
    const north = last ? CHART_NORTH : south + BAND_DEGREES - 1 / NATIVE
    const bandRows = BAND_DEGREES * NATIVE + (last ? 1 : 0)
    for (let west = CHART_WEST; west < CHART_EAST; west += PIECE_DEGREES) {
      const pieceCols = west + PIECE_DEGREES >= CHART_EAST ? (CHART_EAST - west) * NATIVE + 1 : PIECE_DEGREES * NATIVE
      pieces.push({ band, south, north, bandRows, west, pieceCols, file: join(folder, `band${String(band).padStart(2, '0')}-${west}.dods`) })
    }
  }
  const missing = pieces.filter(piece => !existsSync(piece.file) || statSync(piece.file).size < piece.bandRows * piece.pieceCols * 4)
  console.log(`${pieces.length} pieces of coarse elevations, ${missing.length} to fetch`)
  let done = 0
  await inParallel(missing, PIECES_AT_ONCE, async piece => {
    const east = piece.west + (piece.pieceCols - 1) / NATIVE
    await fetchOnce(`${SOURCE}?altitude%5B(${piece.south}):1:(${piece.north.toFixed(5)})%5D%5B(${piece.west}):1:(${east.toFixed(5)})%5D`, piece.file, piece.bandRows * piece.pieceCols * 4)
    done++
    if (done % 20 === 0) console.log(`fetched ${done} of ${missing.length}`)
  })
  for (const piece of pieces) {
    // Each 16-bit value in four bytes.
    const values = dodsValues(readFileSync(piece.file), piece.file, piece.bandRows * piece.pieceCols, (bytes, at) => bytes.readInt32BE(at))
    const firstCol = (piece.west - CHART_WEST) * NATIVE
    for (let row = 0; row < piece.bandRows; row++) {
      const into = (piece.band * BAND_DEGREES * NATIVE + row) * cols + firstCol
      for (let col = 0; col < piece.pieceCols; col++) data[into + col] = values[row * piece.pieceCols + col] as number
    }
  }
  return { south: CHART_SOUTH, west: CHART_WEST, step: 1 / NATIVE, rows, cols, data }
}

const FINE_SOURCE = 'https://oceanwatch.pifsc.noaa.gov/erddap/griddap/ETOPO_2022_v1_15s.dods'
/** Cells to a degree in the finer source, each value the height at its cell's middle. */
const FINE = 240
const BLOCK_DEGREES = 5
const BLOCK = BLOCK_DEGREES * FINE
/** The blocks reach a little past the chart's east edge where its width is not a whole count of them. */
const BLOCK_COLS = Math.ceil((CHART_EAST - CHART_WEST) / BLOCK_DEGREES)
const BLOCK_ROWS = Math.ceil((CHART_NORTH - CHART_SOUTH) / BLOCK_DEGREES)
/** The finer pictures are made only where there is land or water shallower than this, in metres: the deep sea has no such detail to show. */
const FINE_ABOVE = -200
const FETCHES_AT_ONCE = 6

/** Whether any of the coarse grid within these bounds, and a tenth of a degree round them, is land or shallows. */
function shallowIn(grid: Grid, south: number, north: number, west: number, east: number): boolean {
  const row0 = Math.max(0, Math.floor((south - 0.1 - grid.south) / grid.step))
  const row1 = Math.min(grid.rows - 1, Math.ceil((north + 0.1 - grid.south) / grid.step))
  const col0 = Math.max(0, Math.floor((west - 0.1 - grid.west) / grid.step))
  const col1 = Math.min(grid.cols - 1, Math.ceil((east + 0.1 - grid.west) / grid.step))
  for (let row = row0; row <= row1; row++) {
    for (let col = col0; col <= col1; col++) if ((grid.data[row * grid.cols + col] as number) > FINE_ABOVE) return true
  }
  return false
}

/** The finer elevations, in blocks of five degrees, held only where the coarse grid shows land or shallows. */
interface Fine {
  blocks: (Int16Array | undefined)[]
}

async function fetchFine(folder: string, coarse: Grid): Promise<Fine> {
  mkdirSync(folder, { recursive: true })
  const wanted: { at: number; file: string; south: number; west: number }[] = []
  for (let row = 0; row < BLOCK_ROWS; row++) {
    for (let col = 0; col < BLOCK_COLS; col++) {
      const south = CHART_SOUTH + row * BLOCK_DEGREES
      const west = CHART_WEST + col * BLOCK_DEGREES
      if (shallowIn(coarse, south, south + BLOCK_DEGREES, west, west + BLOCK_DEGREES)) wanted.push({ at: row * BLOCK_COLS + col, file: join(folder, `block${south}_${west}.dods`), south, west })
    }
  }
  const expected = BLOCK * BLOCK * 4
  const missing = wanted.filter(block => !existsSync(block.file) || statSync(block.file).size < expected)
  console.log(`${wanted.length} blocks of finer elevations, ${missing.length} to fetch`)
  let done = 0
  const fetchOne = async (block: (typeof wanted)[number]): Promise<void> => {
    const half = 0.5 / FINE
    const range = (from: number): string => `%5B(${(from + half).toFixed(5)}):1:(${(from + BLOCK_DEGREES - half).toFixed(5)})%5D`
    for (let attempt = 1; ; attempt++) {
      if (existsSync(block.file) && statSync(block.file).size >= expected) break
      try {
        const response = await fetch(`${FINE_SOURCE}?z${range(block.south)}${range(block.west)}`, { headers: { 'User-Agent': USER_AGENT } })
        if (!response.ok) throw new Error(`the server answered ${response.status}`)
        const bytes = Buffer.from(await response.arrayBuffer())
        if (bytes.length < expected) throw new Error(`${bytes.length} bytes`)
        writeFileSync(block.file, bytes)
        break
      } catch (error) {
        if (attempt === 5) throw new Error(`${block.file}: ${String(error)}`, { cause: error })
        await new Promise(resolve => setTimeout(resolve, 20_000 * attempt))
      }
    }
    done++
    if (done % 10 === 0) console.log(`fetched ${done} of ${missing.length}`)
  }
  // `--reverse` works from the end of the list, so a second run of the script can fetch alongside the first.
  const queue = process.argv.includes('--reverse') ? missing.toReversed() : [...missing]
  await Promise.all(Array.from({ length: FETCHES_AT_ONCE }, async () => {
    for (let block = queue.shift(); block; block = queue.shift()) await fetchOne(block)
  }))
  const blocks: (Int16Array | undefined)[] = new Array<Int16Array | undefined>(BLOCK_ROWS * BLOCK_COLS).fill(undefined)
  for (const block of wanted) {
    // As the coarse bands, but each value a 32-bit float.
    const bytes = readFileSync(block.file)
    const start = bytes.indexOf('Data:\n') + 6
    const count = bytes.readUInt32BE(start)
    if (count !== BLOCK * BLOCK) throw new Error(`${block.file}: ${count} values, not ${BLOCK * BLOCK}`)
    const data = new Int16Array(count)
    for (let index = 0; index < count; index++) data[index] = Math.round(bytes.readFloatBE(start + 8 + index * 4))
    blocks[block.at] = data
  }
  return { blocks }
}

/** The same grid at half the detail, each point the mean of four. */
function halved(grid: Grid): Grid {
  const rows = Math.floor(grid.rows / 2)
  const cols = Math.floor(grid.cols / 2)
  const data = new Int16Array(rows * cols)
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const at = row * 2 * grid.cols + col * 2
      data[row * cols + col] = Math.round(((grid.data[at] as number) + (grid.data[at + 1] as number) + (grid.data[at + grid.cols] as number) + (grid.data[at + grid.cols + 1] as number)) / 4)
    }
  }
  return { south: grid.south + grid.step / 2, west: grid.west + grid.step / 2, step: grid.step * 2, rows, cols, data }
}

function heightAt(grid: Grid, lat: number, lon: number): number {
  const row = Math.max(0, Math.min(grid.rows - 1.001, (lat - grid.south) / grid.step))
  const col = Math.max(0, Math.min(grid.cols - 1.001, (lon - grid.west) / grid.step))
  const row0 = Math.floor(row)
  const col0 = Math.floor(col)
  const down = row - row0
  const across = col - col0
  const at = row0 * grid.cols + col0
  const { data } = grid
  return ((data[at] as number) * (1 - across) + (data[at + 1] as number) * across) * (1 - down) + ((data[at + grid.cols] as number) * (1 - across) + (data[at + grid.cols + 1] as number) * across) * down
}

/** The height at a place from the finer elevations, or undefined where they are not held. */
function fineHeightAt(fine: Fine, lat: number, lon: number): number | undefined {
  const row = Math.max(0, Math.min(BLOCK_ROWS * BLOCK - 1.001, (lat - CHART_SOUTH) * FINE - 0.5))
  const col = Math.max(0, Math.min(BLOCK_COLS * BLOCK - 1.001, (lon - CHART_WEST) * FINE - 0.5))
  const row0 = Math.floor(row)
  const col0 = Math.floor(col)
  const cell = (r: number, c: number): number | undefined => fine.blocks[Math.floor(r / BLOCK) * BLOCK_COLS + Math.floor(c / BLOCK)]?.[(r % BLOCK) * BLOCK + (c % BLOCK)]
  const a = cell(row0, col0)
  const b = cell(row0, col0 + 1)
  const c = cell(row0 + 1, col0)
  const d = cell(row0 + 1, col0 + 1)
  if (a === undefined || b === undefined || c === undefined || d === undefined) return undefined
  const down = row - row0
  const across = col - col0
  return (a * (1 - across) + b * across) * (1 - down) + (c * (1 - across) + d * across) * down
}

interface Painted {
  sea: Uint8ClampedArray
  land: Uint8ClampedArray
  /** Whether any of it is above the sea. */
  anyLand: boolean
}

/** A piece of both pictures at a level: `width` by `height` pixels from (`left`, `top`) in the level's own pixels. */
function paint(sample: (lat: number, lon: number) => number, pixelsPerDegree: number, left: number, top: number, width: number, height: number): Painted {
  // The heights, with a pixel more all round for the slopes.
  const wide = width + 2
  const heights = new Float32Array(wide * (height + 2))
  const latitudes = new Float32Array(height + 2)
  for (let y = 0; y < height + 2; y++) {
    const lat = latitudeOf(MERCATOR_NORTH - ((top + y - 0.5) / pixelsPerDegree) * RADIANS)
    latitudes[y] = lat
    for (let x = 0; x < wide; x++) heights[y * wide + x] = sample(lat, CHART_WEST + (left + x - 0.5) / pixelsPerDegree)
  }
  const sea = new Uint8ClampedArray(width * height * 4)
  const land = new Uint8ClampedArray(width * height * 4)
  const stood = exaggeration(pixelsPerDegree)
  let anyLand = false
  for (let y = 0; y < height; y++) {
    const metres = ((111_320 / pixelsPerDegree) * Math.cos((latitudes[y + 1] as number) * RADIANS)) / stood
    for (let x = 0; x < width; x++) {
      const at = (y + 1) * wide + x + 1
      const here = heights[at] as number
      if (here >= 0) anyLand = true
      for (const [look, into, floor, ceiling] of [[SEA, sea, -Infinity, 0], [LAND, land, 0, Infinity]] as const) {
        const level = (value: number): number => Math.max(floor, Math.min(ceiling, value))
        const dx = (level(heights[at + 1] as number) - level(heights[at - 1] as number)) / (2 * metres)
        const dy = (level(heights[at + wide] as number) - level(heights[at - wide] as number)) / (2 * metres)
        const colour = lit(look, level(here), dx, dy)
        const pixel = (y * width + x) * 4
        into[pixel] = colour[0]
        into[pixel + 1] = colour[1]
        into[pixel + 2] = colour[2]
        into[pixel + 3] = 255
      }
    }
  }
  return { sea, land, anyLand }
}

const folder = process.argv[2]
if (!folder) throw new Error('Give the folder to keep the downloaded elevations in')
const out = join(import.meta.dirname, '../public/world/relief')

const grids = new Map<number, Grid>()
let grid = await fetchBands(folder)
const fine = await fetchFine(join(folder, 'fine'), grid)
if (process.argv.includes('--fetch')) process.exit(0)
for (let detail = NATIVE; detail >= BASE_PIXELS_PER_DEGREE; detail /= 2) {
  grids.set(detail, grid)
  grid = halved(grid)
}

rmSync(out, { recursive: true, force: true })
const browser = await chromium.launch()
const page = await browser.newPage()
await page.setContent('<canvas></canvas>')
/** In the page: starts a picture, takes rows of it, and gives it back as WebP in base64. */
await page.evaluate(`
  const canvas = document.querySelector('canvas')
  const context = canvas.getContext('2d')
  window.start = (width, height) => { canvas.width = width; canvas.height = height }
  window.rows = (top, width, base64) => {
    const bytes = Uint8ClampedArray.from(atob(base64), c => c.charCodeAt(0))
    context.putImageData(new ImageData(bytes, width, bytes.length / 4 / width), 0, top)
  }
  window.encoded = quality => canvas.toDataURL('image/webp', quality).split(',')[1]
`)
let written = 0
async function encode(file: string, width: number, height: number, strips: { top: number; pixels: Uint8ClampedArray }[]): Promise<void> {
  await page.evaluate(`start(${width}, ${height})`)
  for (const strip of strips) await page.evaluate(`rows(${strip.top}, ${width}, ${JSON.stringify(Buffer.from(strip.pixels.buffer, strip.pixels.byteOffset, strip.pixels.byteLength).toString('base64'))})`)
  const bytes = Buffer.from(await page.evaluate(`encoded(${QUALITY})`) as string, 'base64')
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, bytes)
  written += bytes.length
}

const sizeAt = (pixelsPerDegree: number): { width: number; height: number } => ({
  width: (CHART_EAST - CHART_WEST) * pixelsPerDegree,
  height: Math.round(((MERCATOR_NORTH - MERCATOR_SOUTH) / RADIANS) * pixelsPerDegree),
})

// The whole chart, in strips so no one message to the browser is large.
const base = sizeAt(BASE_PIXELS_PER_DEGREE)
const strips: Record<'sea' | 'land', { top: number; pixels: Uint8ClampedArray }[]> = { land: [], sea: [] }
for (let top = 0; top < base.height; top += 256) {
  const baseGrid = grids.get(BASE_PIXELS_PER_DEGREE) as Grid
  const painted = paint((lat, lon) => heightAt(baseGrid, lat, lon), BASE_PIXELS_PER_DEGREE, 0, top, base.width, Math.min(256, base.height - top))
  strips.sea.push({ top, pixels: painted.sea })
  strips.land.push({ top, pixels: painted.land })
}
await encode(join(out, 'sea.webp'), base.width, base.height, strips.sea)
await encode(join(out, 'land.webp'), base.width, base.height, strips.land)
console.log(`base ${base.width} by ${base.height}`)

const coarse = grids.get(NATIVE) as Grid
const levels = []
for (const pixelsPerDegree of [...TILE_LEVELS, ...FINE_LEVELS]) {
  const { width, height } = sizeAt(pixelsPerDegree)
  const cols = Math.ceil(width / TILE)
  const rows = Math.ceil(height / TILE)
  const finer = FINE_LEVELS.includes(pixelsPerDegree)
  const levelGrid = grids.get(pixelsPerDegree)
  // A finer level's pixel is the mean of the finer cells under it, where they are held, and the coarse grid's height where not.
  const spread = finer ? Math.round(FINE / pixelsPerDegree) : 1
  const sample = (lat: number, lon: number): number => {
    if (!finer) return heightAt(levelGrid as Grid, lat, lon)
    let sum = 0
    for (let i = 0; i < spread; i++) {
      for (let j = 0; j < spread; j++) {
        const found = fineHeightAt(fine, lat + ((i + 0.5) / spread - 0.5) / pixelsPerDegree, lon + ((j + 0.5) / spread - 0.5) / pixelsPerDegree)
        if (found === undefined) return heightAt(coarse, lat, lon)
        sum += found
      }
    }
    return sum / (spread * spread)
  }
  const land: string[] = []
  const sea: string[] = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (finer) {
        const north = latitudeOf(MERCATOR_NORTH - ((row * TILE) / pixelsPerDegree) * RADIANS)
        const south = latitudeOf(MERCATOR_NORTH - (((row + 1) * TILE) / pixelsPerDegree) * RADIANS)
        const west = CHART_WEST + (col * TILE) / pixelsPerDegree
        if (!shallowIn(coarse, Math.max(CHART_SOUTH, south), north, west, Math.min(CHART_EAST, west + TILE / pixelsPerDegree))) continue
      }
      const side = TILE + GUTTER * 2
      const painted = paint(sample, pixelsPerDegree, col * TILE - GUTTER, row * TILE - GUTTER, side, side)
      await encode(join(out, 'sea', String(pixelsPerDegree), `${col}-${row}.webp`), side, side, [{ top: 0, pixels: painted.sea }])
      sea.push(`${col}-${row}`)
      if (painted.anyLand) {
        await encode(join(out, 'land', String(pixelsPerDegree), `${col}-${row}.webp`), side, side, [{ top: 0, pixels: painted.land }])
        land.push(`${col}-${row}`)
      }
    }
    console.log(`${pixelsPerDegree} to a degree: row ${row + 1} of ${rows}`)
  }
  // A level with every tile of the sea says nothing of them; one with only some lists them.
  levels.push(finer ? { pixelsPerDegree, cols, rows, land, sea } : { pixelsPerDegree, cols, rows, land })
}
await browser.close()

writeFileSync(join(out, 'index.json'), `${JSON.stringify({ tile: TILE, gutter: GUTTER, base: { pixelsPerDegree: BASE_PIXELS_PER_DEGREE, ...base }, levels })}\n`)
console.log(`${(written / 1e6).toFixed(1)} MB written to public/world/relief`)
