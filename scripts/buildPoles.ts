/**
 * Builds the globe's polar caps, the scenery north and south of the chart's limits, into `public/world/poles/`:
 *
 *   node scripts/buildPoles.ts <folder to keep the downloaded elevations in> <Natural Earth folder>
 *
 * The elevations are the same as the chart's (NOAA's ETOPO1, public domain, from the same ERDDAP server), taken at
 * every fifteenth point, a quarter of a degree apart, from a degree inside each limit to the pole, all the way round:
 * about 1.2 MB, kept in the folder given so a second run fetches nothing. The land is Natural Earth's 1:50m land
 * (`ne_50m_land.geojson` in the folder given), the chart's own coast at that scale.
 *
 * Each cap is one picture in a polar azimuthal equidistant projection (`src/ui/chart/poles.ts`), painted as the chart
 * is (`reliefLook.ts`) with the coast drawn on it, and then:
 *
 * - the sea is pack ice, coming in over the first three degrees past the limit, so the cap meets the chart with no
 *   seam;
 * - in the south, all the land is ice, and so are the ice shelves, which Natural Earth's land leaves out but the
 *   elevations, of the ice's surface, have above the sea.
 *
 * The pictures are encoded as WebP by a browser (Playwright's).
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { POLE_CAPS, type PoleCap } from '../src/ui/chart/poles.ts'
import { type Colour, LAND, type Look, SEA, exaggeration, lit, ramp } from './reliefLook.ts'

const SOURCE = 'https://upwell.pfeg.noaa.gov/erddap/griddap/etopo360.dods'
const USER_AGENT = 'ShipDataResearch/1.0 (generic research client)'
/** Points to a degree taken from the source, every fifteenth of its sixty. */
const PER_DEGREE = 4
const STRIDE = 60 / PER_DEGREE
/** The pictures' pixels to a degree from the pole: three to each point of the elevations along a meridian. */
const PIXELS_PER_DEGREE = 12
/** The land's shape is found on a grid this fine, in points to a degree, and a pixel's share of land from 3 by 3 of them. */
const LAND_PER_DEGREE = 24
const SUBSAMPLES = 3
/** The chart's whole picture, which the caps meet, is painted at this many pixels to a degree. */
const CHART_PIXELS_PER_DEGREE = 15
const QUALITY = 0.82
const RADIANS = Math.PI / 180
/** The pack ice comes in over this many degrees past the limit, to this share. */
const PACK_ICE_DEGREES = 3
const PACK_ICE_SHARE = 0.85
const PACK_ICE = hex('#dde6eb')
const COAST: Colour = [0x6f, 0x6a, 0x45]
/** Antarctica's ice, by height. */
const ICE: Look = { colour: ramp([[0, '#e3e9ed'], [1500, '#edf1f4'], [4000, '#f6f8fa']]), relief: 0.3 }

function hex(text: string): Colour {
  return [parseInt(text.slice(1, 3), 16), parseInt(text.slice(3, 5), 16), parseInt(text.slice(5, 7), 16)]
}

/** A cap's elevations: rows from its southern edge northward, a column to each quarter degree east of Greenwich. */
interface Heights {
  south: number
  rows: number
  data: Int32Array
}

const COLS = 360 * PER_DEGREE

/** The degrees of latitude a cap's elevations run over: from a degree inside the limit to the pole. */
function band(cap: PoleCap): { south: number; north: number } {
  return cap.sign > 0 ? { south: cap.limit - 1, north: 90 } : { south: -90, north: cap.limit + 1 }
}

async function fetchHeights(folder: string, cap: PoleCap): Promise<Heights> {
  const { south, north } = band(cap)
  const rows = (north - south) * PER_DEGREE + 1
  const file = join(folder, cap.sign > 0 ? 'north.dods' : 'south.dods')
  const expected = rows * COLS
  if (!existsSync(file) || statSync(file).size < expected * 4) {
    const east = 360 - 1 / PER_DEGREE
    const url = `${SOURCE}?altitude%5B(${south}):${STRIDE}:(${north})%5D%5B(0):${STRIDE}:(${east})%5D`
    for (let attempt = 1; ; attempt++) {
      try {
        const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } })
        if (!response.ok) throw new Error(`the server answered ${response.status}`)
        writeFileSync(file, Buffer.from(await response.arrayBuffer()))
        break
      } catch (error) {
        if (attempt === 5) throw new Error(`${file}: ${String(error)}`, { cause: error })
        await new Promise(resolve => setTimeout(resolve, 20_000 * attempt))
      }
    }
  }
  // An OPeNDAP answer: a text header, "Data:", the count of values twice, then each 16-bit value in four bytes.
  const bytes = readFileSync(file)
  const start = bytes.indexOf('Data:\n') + 6
  const count = bytes.readUInt32BE(start)
  if (count !== expected) throw new Error(`${file}: ${count} values, not ${expected}`)
  const data = new Int32Array(count)
  for (let index = 0; index < count; index++) data[index] = bytes.readInt32BE(start + 8 + index * 4)
  return { south, rows, data }
}

function heightAt(heights: Heights, lat: number, lon: number): number {
  const row = Math.max(0, Math.min(heights.rows - 1.001, (lat - heights.south) * PER_DEGREE))
  const col = ((lon % 360) + 360) % 360 * PER_DEGREE
  const row0 = Math.floor(row)
  const col0 = Math.floor(col) % COLS
  const col1 = (col0 + 1) % COLS
  const down = row - row0
  const across = col - Math.floor(col)
  const value = (r: number, c: number): number => heights.data[r * COLS + c] as number
  return (value(row0, col0) * (1 - across) + value(row0, col1) * across) * (1 - down) + (value(row0 + 1, col0) * (1 - across) + value(row0 + 1, col1) * across) * down
}

type Ring = [number, number][]

/** The land's polygons' rings from Natural Earth's GeoJSON, each a run of [lon, lat]. */
function landRings(folder: string): Ring[] {
  const json = JSON.parse(readFileSync(join(folder, 'ne_50m_land.geojson'), 'utf8')) as { features: { geometry: { type: string; coordinates: unknown } }[] }
  const rings: Ring[] = []
  for (const { geometry } of json.features) {
    const polygons = (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates) as Ring[][]
    for (const polygon of polygons) rings.push(...polygon)
  }
  return rings
}

/** Whether each point of a grid over a cap's band is land, by the even-odd rule along each row. */
function landGrid(rings: Ring[], south: number, north: number): { south: number; rows: number; cols: number; land: Uint8Array } {
  const rows = (north - south) * LAND_PER_DEGREE
  const cols = 360 * LAND_PER_DEGREE
  const land = new Uint8Array(rows * cols)
  const edges = rings.flatMap(ring => ring.slice(1).map((to, index) => [ring[index] as [number, number], to] as const)).filter(([a, b]) => Math.max(a[1], b[1]) >= south && Math.min(a[1], b[1]) <= north)
  for (let row = 0; row < rows; row++) {
    const lat = south + (row + 0.5) / LAND_PER_DEGREE
    const crossings: number[] = []
    for (const [a, b] of edges) {
      if ((a[1] > lat) === (b[1] > lat)) continue
      crossings.push(a[0] + ((lat - a[1]) / (b[1] - a[1])) * (b[0] - a[0]))
    }
    crossings.sort((x, y) => x - y)
    for (let pair = 0; pair + 1 < crossings.length; pair += 2) {
      const from = Math.max(0, Math.ceil(((crossings[pair] as number) + 180) * LAND_PER_DEGREE - 0.5))
      const to = Math.min(cols - 1, Math.floor(((crossings[pair + 1] as number) + 180) * LAND_PER_DEGREE - 0.5))
      for (let col = from; col <= to; col++) land[row * cols + col] = 1
    }
  }
  return { south, rows, cols, land }
}

/** Paints a cap: a square picture, its pole in the middle. */
function paintCap(cap: PoleCap, heights: Heights, shape: ReturnType<typeof landGrid>): { side: number; pixels: Uint8ClampedArray } {
  const side = 2 * cap.radius * PIXELS_PER_DEGREE
  const pixels = new Uint8ClampedArray(side * side * 4)
  // The distance the chart's whole picture has between its pixels at the limit, and its relief stood up as there.
  const stood = exaggeration(CHART_PIXELS_PER_DEGREE)
  const step = (111_320 / CHART_PIXELS_PER_DEGREE) * Math.cos(cap.limit * RADIANS)
  const isLand = (lat: number, lon: number): number => {
    const row = Math.floor((lat - shape.south) * LAND_PER_DEGREE)
    const col = Math.floor((((lon + 180) % 360 + 360) % 360) * LAND_PER_DEGREE)
    return row < 0 || row >= shape.rows ? 0 : (shape.land[row * shape.cols + col] as number)
  }
  const place = (x: number, y: number): { lat: number; lon: number } => {
    const across = (x / side) * 2 - 1
    const down = ((y / side) * 2 - 1) * cap.sign
    return { lat: cap.sign * (90 - Math.hypot(across, down) * cap.radius), lon: Math.atan2(across, down) / RADIANS }
  }
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const { lat, lon } = place(x + 0.5, y + 0.5)
      if (Math.abs(lat) < Math.abs(cap.limit) - 1) continue
      let share = 0
      for (let i = 0; i < SUBSAMPLES; i++) {
        for (let j = 0; j < SUBSAMPLES; j++) {
          const at = place(x + (i + 0.5) / SUBSAMPLES, y + (j + 0.5) / SUBSAMPLES)
          // Antarctica's ice shelves are not in Natural Earth's land, but they are ice above the sea.
          share += isLand(at.lat, at.lon) || (cap.sign < 0 && heightAt(heights, at.lat, at.lon) > 0) ? 1 : 0
        }
      }
      share /= SUBSAMPLES * SUBSAMPLES
      const here = heightAt(heights, lat, lon)
      const dLat = step / 111_320
      const dLon = step / (111_320 * Math.max(0.02, Math.cos(lat * RADIANS)))
      const rise = (look: 'sea' | 'land', metres: number): number => (look === 'sea' ? Math.min(0, metres) : Math.max(0, metres))
      const colourOf = (kind: 'sea' | 'land'): Colour => {
        const east = ((rise(kind, heightAt(heights, lat, lon + dLon)) - rise(kind, heightAt(heights, lat, lon - dLon))) / (2 * step)) * stood
        const southward = ((rise(kind, heightAt(heights, lat - dLat, lon)) - rise(kind, heightAt(heights, lat + dLat, lon))) / (2 * step)) * stood
        const look = kind === 'sea' ? SEA : cap.sign < 0 ? ICE : LAND
        return lit(look, rise(kind, here), east, southward)
      }
      const sea = colourOf('sea')
      const ice = Math.max(0, Math.min(1, (Math.abs(lat) - Math.abs(cap.limit)) / PACK_ICE_DEGREES)) * PACK_ICE_SHARE
      const water = sea.map((part, index) => part + ((PACK_ICE[index] as number) - part) * ice) as Colour
      const ground = share > 0 ? colourOf('land') : water
      // The coast a pixel wide where the land's edge runs through it.
      const coast = 1 - Math.abs(2 * share - 1)
      const pixel = (y * side + x) * 4
      for (let part = 0; part < 3; part++) {
        const mixed = (water[part] as number) * (1 - share) + (ground[part] as number) * share
        pixels[pixel + part] = mixed + ((COAST[part] as number) - mixed) * coast
      }
      pixels[pixel + 3] = 255
    }
  }
  return { side, pixels }
}

const [folder, naturalEarth] = process.argv.slice(2)
if (!folder || !naturalEarth) throw new Error('Give the folder to keep the downloaded elevations in, and the Natural Earth folder')
mkdirSync(folder, { recursive: true })
const out = join(import.meta.dirname, '../public/world/poles')
mkdirSync(out, { recursive: true })
const rings = landRings(naturalEarth)

const browser = await chromium.launch()
const page = await browser.newPage()
await page.setContent('<canvas></canvas>')
await page.evaluate(`
  const canvas = document.querySelector('canvas')
  const context = canvas.getContext('2d')
  window.picture = (side, base64, quality) => {
    canvas.width = side
    canvas.height = side
    const bytes = Uint8ClampedArray.from(atob(base64), c => c.charCodeAt(0))
    context.putImageData(new ImageData(bytes, side, side), 0, 0)
    return canvas.toDataURL('image/webp', quality).split(',')[1]
  }
`)
let written = 0
for (const cap of POLE_CAPS) {
  const heights = await fetchHeights(folder, cap)
  const { south, north } = band(cap)
  const { side, pixels } = paintCap(cap, heights, landGrid(rings, south, north))
  const base64 = Buffer.from(pixels.buffer, pixels.byteOffset, pixels.byteLength).toString('base64')
  const bytes = Buffer.from(await page.evaluate(`picture(${side}, ${JSON.stringify(base64)}, ${QUALITY})`) as string, 'base64')
  writeFileSync(join(out, cap.file), bytes)
  written += bytes.length
  console.log(`${cap.file}: ${side} by ${side}, ${(bytes.length / 1e3).toFixed(0)} kB`)
}
await browser.close()
console.log(`${(written / 1e6).toFixed(2)} MB written to public/world/poles`)
