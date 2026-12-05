/**
 * Traces the ship type silhouettes from their source drawings and writes `src/ui/symbols/shipSilhouettes.ts`:
 *
 *   node scripts/traceSilhouettes.ts [folder for check images]
 *
 * Each source (`art/silhouettes/`, listed with its origin in `art/silhouettes/README.md`) is a public-domain side
 * profile of a real ship. The profile is cut out of its sheet, everything the drawing's outline encloses is filled,
 * and the filled shape's edge becomes a path, all ships to one scale by their real lengths. Runs in a browser
 * (Playwright's) for its image decoding.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import type { ShipType } from '../src/sim/data/schema.ts'

interface Source {
  /** The real ship or class drawn, and its length overall in metres, which sets the scale. */
  ship: string
  lengthM: number
  file: string
  /** The side profile's place on the sheet: left, top, width, height. */
  crop: [number, number, number, number]
  /** The drawing has its bow to the left. */
  flip?: boolean
  /** How far from the paper's tone a pixel must be to count as drawn, 0 to 255. */
  delta: number
  /** Only tones darker than the paper count as drawn, for sheets with marks lighter than it. */
  darkOnly?: boolean
  /** The sheet is a photograph unevenly lit: the paper's tone is taken column by column from above and below the ship. */
  unevenPaper?: boolean
  /** Gaps in the drawing narrower than twice this many pixels are closed before filling: stippled shading, broken outlines. */
  close?: number
  /** The same, done once the ship is on its own, for sheets whose grid lines would otherwise be closed into it. */
  closeShape?: number
  /** The sheet's grain is smoothed over this many pixels each way before anything else. */
  blur?: number
  /** Drawn marks thinner than this many pixels each way are dropped before filling: grid dots and the like. */
  open?: number
  /** The cut's bottom edge counts as drawn, for a line drawing cut at the waterline, whose hull is open there. */
  floor?: boolean
  /** Path units to a metre, for a craft too small to draw at the ships' scale. */
  unitsPerMetre?: number
}

/** One per line, in name order. */
const SOURCES: Record<ShipType, Source> = {
  armedMerchantCruiser: { ship: 'Sangamon class', lengthM: 169, file: 'sangamon.png', crop: [12, 4, 604, 134], delta: 40, darkOnly: true },
  battlecruiser: { ship: 'Kongo class', lengthM: 222, file: 'kongo.png', crop: [10, 30, 1795, 395], delta: 90, darkOnly: true },
  battleship: { ship: 'Kongo class', lengthM: 222, file: 'kongo.png', crop: [10, 30, 1795, 395], delta: 90, darkOnly: true },
  cargoShip: { ship: 'Sangamon class', lengthM: 169, file: 'sangamon.png', crop: [12, 4, 604, 134], delta: 40, darkOnly: true },
  destroyer: { ship: 'Fubuki class', lengthM: 118.4, file: 'fubuki.jpg', crop: [190, 70, 736, 154], delta: 22, darkOnly: true, open: 1, closeShape: 3 },
  escort: { ship: 'Fubuki class', lengthM: 118.4, file: 'fubuki.jpg', crop: [190, 70, 736, 154], delta: 22, darkOnly: true, open: 1, closeShape: 3 },
  escortCarrier: { ship: 'Sangamon class', lengthM: 169, file: 'sangamon.png', crop: [12, 4, 604, 134], delta: 40, darkOnly: true },
  fleetCarrier: { ship: 'Shokaku class', lengthM: 257.5, file: 'shokaku.jpg', crop: [16, 25, 1284, 160], delta: 60, darkOnly: true, close: 5 },
  heavyCruiser: { ship: 'Takao class', lengthM: 203.8, file: 'takao.jpg', crop: [80, 84, 1622, 322], delta: 22, darkOnly: true, open: 1, closeShape: 3 },
  lightCarrier: { ship: 'Ryujo', lengthM: 180, file: 'ryujo.jpg', crop: [0, 12, 1920, 306], delta: 30, unevenPaper: true, blur: 2, open: 2 },
  lightCruiser: { ship: 'Sendai class', lengthM: 163, file: 'sendai.jpg', crop: [70, 84, 1250, 242], delta: 22, darkOnly: true, open: 1, closeShape: 3 },
  minelayer: { ship: 'Sendai class', lengthM: 163, file: 'sendai.jpg', crop: [70, 84, 1250, 242], delta: 22, darkOnly: true, open: 1, closeShape: 3 },
  oiler: { ship: 'Sangamon class', lengthM: 169, file: 'sangamon.png', crop: [12, 4, 604, 134], delta: 40, darkOnly: true },
  repairShip: { ship: 'Sangamon class', lengthM: 169, file: 'sangamon.png', crop: [12, 4, 604, 134], delta: 40, darkOnly: true },
  seaplaneCarrier: { ship: 'Ryujo', lengthM: 180, file: 'ryujo.jpg', crop: [0, 12, 1920, 306], delta: 30, unevenPaper: true, blur: 2, open: 2 },
  seaplaneTender: { ship: 'Ryujo', lengthM: 180, file: 'ryujo.jpg', crop: [0, 12, 1920, 306], delta: 30, unevenPaper: true, blur: 2, open: 2 },
  submarine: { ship: 'Fubuki class', lengthM: 118.4, file: 'fubuki.jpg', crop: [190, 70, 736, 154], delta: 22, darkOnly: true, open: 1, closeShape: 3 },
  tender: { ship: 'Sangamon class', lengthM: 169, file: 'sangamon.png', crop: [12, 4, 604, 134], delta: 40, darkOnly: true },
  transport: { ship: 'Sangamon class', lengthM: 169, file: 'sangamon.png', crop: [12, 4, 604, 134], delta: 40, darkOnly: true },
}

/** The ships drawn on the interface's buttons, which stand for a function and not a type of ship. One per line, in name order. */
const ICON_SOURCES = {
  enterprise: { ship: 'USS Enterprise (CV-6)', lengthM: 246.7, file: 'enterprise.png', crop: [112, 0, 2040, 332], delta: 60, darkOnly: true, close: 2, floor: true },
  landingCraft: { ship: 'Type A landing craft', lengthM: 14.3, unitsPerMetre: 7, file: 'landing-craft.jpg', crop: [10, 8, 880, 176], delta: 22, darkOnly: true, open: 1, closeShape: 3 },
  nagato: { ship: 'Nagato class', lengthM: 221, file: '../plans/nagato-oni-41-42-profile.jpg', crop: [40, 0, 5010, 1024], delta: 22, darkOnly: true, open: 2, closeShape: 6 },
} satisfies Record<string, Source>

/** Path units to a metre. */
const UNITS_PER_METRE = 0.5

interface Traced {
  path: string
  width: number
  height: number
  check: string
}

/** Runs in the browser: the image, cut, filled and traced. */
async function trace(dataUrl: string, source: Source, unitsPerMetre: number): Promise<Traced> {
  const image = new Image()
  image.src = dataUrl
  await image.decode()
  const [left, top, width, height] = source.crop
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  if (source.flip) {
    context.translate(width, 0)
    context.scale(-1, 1)
  }
  context.drawImage(image, -left, -top)
  const pixels = context.getImageData(0, 0, width, height).data
  const tone = new Float32Array(width * height)
  for (let i = 0; i < tone.length; i++) tone[i] = 0.299 * pixels[i * 4]! + 0.587 * pixels[i * 4 + 1]! + 0.114 * pixels[i * 4 + 2]!

  if (source.blur) {
    const smooth = new Float32Array(tone.length)
    const r = source.blur
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0
        let count = 0
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            const nx = x + dx
            const ny = y + dy
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
            sum += tone[ny * width + nx]!
            count++
          }
        }
        smooth[y * width + x] = sum / count
      }
    }
    tone.set(smooth)
  }

  // The paper's tone: the median along the top edge, which no profile reaches.
  const edge = Array.from(tone.subarray(0, width * 3)).sort((a, b) => a - b)
  const paper = edge[edge.length >> 1]!
  const band = 6
  const columnMedian = (x: number, fromY: number): number => {
    const values: number[] = []
    for (let y = fromY; y < fromY + band; y++) for (let dx = -8; dx <= 8; dx++) values.push(tone[y * width + Math.min(width - 1, Math.max(0, x + dx))]!)
    values.sort((a, b) => a - b)
    return values[values.length >> 1]!
  }
  let ink: Uint8Array = new Uint8Array(width * height)
  for (let x = 0; x < width; x++) {
    const above = source.unevenPaper ? columnMedian(x, 0) : paper
    const below = source.unevenPaper ? columnMedian(x, height - band) : paper
    for (let y = 0; y < height; y++) {
      const i = y * width + x
      const local = above + ((below - above) * y) / (height - 1)
      ink[i] = (source.darkOnly ? local - tone[i]! : Math.abs(local - tone[i]!)) > source.delta ? 1 : 0
    }
  }

  const at = (grid: Uint8Array, x: number, y: number): number => (x < 0 || y < 0 || x >= width || y >= height ? 0 : grid[y * width + x]!)
  const morph = (grid: Uint8Array, radius: number, erode: boolean): Uint8Array => {
    const out = new Uint8Array(grid.length)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let value = erode ? 1 : 0
        for (let dy = -radius; dy <= radius && value === (erode ? 1 : 0); dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            if (at(grid, x + dx, y + dy) !== (erode ? 1 : 0)) {
              value = erode ? 0 : 1
              break
            }
          }
        }
        out[y * width + x] = value
      }
    }
    return out
  }

  // Everything the paper can't reach from the sheet's edge is the ship.
  const fill = (grid: Uint8Array): Uint8Array => {
    const outside = new Uint8Array(grid.length)
    const stack: number[] = []
    const visit = (x: number, y: number): void => {
      if (x < 0 || y < 0 || x >= width || y >= height) return
      const i = y * width + x
      if (grid[i] || outside[i]) return
      outside[i] = 1
      stack.push(i)
    }
    for (let x = 0; x < width; x++) {
      visit(x, 0)
      visit(x, height - 1)
    }
    for (let y = 0; y < height; y++) {
      visit(0, y)
      visit(width - 1, y)
    }
    while (stack.length > 0) {
      const i = stack.pop()!
      const x = i % width
      const y = (i - x) / width
      visit(x + 1, y)
      visit(x - 1, y)
      visit(x, y + 1)
      visit(x, y - 1)
    }
    return outside.map(value => 1 - value)
  }
  if (source.close) ink = morph(morph(ink, source.close, false), source.close, true)
  if (source.floor) ink.fill(1, ink.length - width * 2)
  let solid: Uint8Array = fill(ink)
  if (source.open) solid = morph(morph(solid, source.open, true), source.open, false)

  // Only the largest piece, with whatever is all but touching it: specks and stray marks go.
  const label = new Int32Array(solid.length)
  const sizes: number[] = [0]
  for (let start = 0; start < solid.length; start++) {
    if (!solid[start] || label[start]) continue
    const id = sizes.length
    let size = 0
    const stack = [start]
    label[start] = id
    while (stack.length > 0) {
      const i = stack.pop()!
      size++
      const x = i % width
      const y = (i - x) / width
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          const n = ny * width + nx
          if (solid[n] && !label[n]) {
            label[n] = id
            stack.push(n)
          }
        }
      }
    }
    sizes.push(size)
  }
  const largest = sizes.indexOf(Math.max(...sizes))
  ink = new Uint8Array(solid.length)
  for (let i = 0; i < solid.length; i++) ink[i] = label[i] === largest ? 1 : 0
  solid = ink
  if (source.closeShape) solid = fill(morph(morph(solid, source.closeShape, false), source.closeShape, true))

  let minX = width
  let maxX = 0
  let minY = height
  let maxY = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!solid[y * width + x]) continue
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x + 1)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y + 1)
    }
  }

  // The edge of the shape, as loops along the pixels' sides with the shape on the right.
  const next = new Map<number, number[]>()
  const key = (x: number, y: number): number => y * (width + 1) + x
  const edgeFrom = (x1: number, y1: number, x2: number, y2: number): void => {
    const from = key(x1, y1)
    const list = next.get(from)
    if (list) list.push(key(x2, y2))
    else next.set(from, [key(x2, y2)])
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!solid[y * width + x]) continue
      if (!at(solid, x, y - 1)) edgeFrom(x, y, x + 1, y)
      if (!at(solid, x + 1, y)) edgeFrom(x + 1, y, x + 1, y + 1)
      if (!at(solid, x, y + 1)) edgeFrom(x + 1, y + 1, x, y + 1)
      if (!at(solid, x - 1, y)) edgeFrom(x, y + 1, x, y)
    }
  }
  const loops: [number, number][][] = []
  for (const [start, list] of next) {
    while (list.length > 0) {
      const loop: [number, number][] = []
      let current = start
      for (;;) {
        loop.push([current % (width + 1), Math.floor(current / (width + 1))])
        const options = next.get(current)
        if (!options || options.length === 0) break
        current = options.pop()!
        if (current === start) break
      }
      loops.push(loop)
    }
  }

  // Simplified: points nearer than a tolerance to the line between their neighbours kept are dropped.
  const tolerance = Math.max(0.6, (maxX - minX) / 900)
  const simplify = (points: [number, number][]): [number, number][] => {
    const keep = new Uint8Array(points.length)
    keep[0] = 1
    keep[points.length - 1] = 1
    const stack: [number, number][] = [[0, points.length - 1]]
    while (stack.length > 0) {
      const [first, last] = stack.pop()!
      const [ax, ay] = points[first]!
      const [bx, by] = points[last]!
      const length = Math.hypot(bx - ax, by - ay) || 1
      let worst = 0
      let index = -1
      for (let i = first + 1; i < last; i++) {
        const [px, py] = points[i]!
        const distance = length === 1 && ax === bx && ay === by ? Math.hypot(px - ax, py - ay) : Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / length
        if (distance > worst) {
          worst = distance
          index = i
        }
      }
      if (worst > tolerance && index > 0) {
        keep[index] = 1
        stack.push([first, index], [index, last])
      }
    }
    return points.filter((_, i) => keep[i])
  }

  const scale = (source.lengthM * unitsPerMetre) / (maxX - minX)
  const round = (value: number): number => Math.round(value * 10) / 10
  let path = ''
  for (const loop of loops) {
    if (loop.length < 12) continue
    // Split at the point furthest from the first, so each half simplifies as an open line.
    let far = 0
    let farDistance = 0
    for (let i = 1; i < loop.length; i++) {
      const distance = Math.hypot(loop[i]![0] - loop[0]![0], loop[i]![1] - loop[0]![1])
      if (distance > farDistance) {
        farDistance = distance
        far = i
      }
    }
    const points = [...simplify(loop.slice(0, far + 1)), ...simplify([...loop.slice(far), loop[0]!]).slice(1, -1)]
    if (points.length < 3) continue
    path += `M${points.map(([x, y]) => `${round((x - minX) * scale)},${round((y - minY) * scale)}`).join('L')}Z`
  }

  // A check image: the sheet as cut, with the shape over it in red.
  const overlay = context.getImageData(0, 0, width, height)
  for (let i = 0; i < solid.length; i++) {
    if (!solid[i]) continue
    overlay.data[i * 4] = 255
    overlay.data[i * 4 + 1] = Math.round(overlay.data[i * 4 + 1]! * 0.35)
    overlay.data[i * 4 + 2] = Math.round(overlay.data[i * 4 + 2]! * 0.35)
  }
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.putImageData(overlay, 0, 0)
  return { path, width: round((maxX - minX) * scale), height: round((maxY - minY) * scale), check: canvas.toDataURL('image/png') }
}

const root = join(import.meta.dirname, '..')
const checks = process.argv[2]
const browser = await chromium.launch()
const page = await browser.newPage()
const entries: string[] = []
const iconEntries: string[] = []
for (const [type, source, into] of [...Object.entries(SOURCES).map(([type, source]) => [type, source, entries] as const), ...Object.entries(ICON_SOURCES).map(([type, source]) => [type, source as Source, iconEntries] as const)]) {
  const bytes = readFileSync(join(root, 'art/silhouettes', source.file))
  const dataUrl = `data:image/${source.file.endsWith('.png') ? 'png' : 'jpeg'};base64,${bytes.toString('base64')}`
  const traced = await page.evaluate(`(${trace.toString()})(${JSON.stringify(dataUrl)}, ${JSON.stringify(source)}, ${source.unitsPerMetre ?? UNITS_PER_METRE})`) as Traced
  if (checks) writeFileSync(join(checks, `trace-${type}.png`), Buffer.from(traced.check.split(',')[1]!, 'base64'))
  into.push(`  ${type}: { ship: ${JSON.stringify(source.ship)}, width: ${traced.width}, height: ${traced.height}, path: '${traced.path}' },`)
  console.log(`${type}: ${source.ship}, ${traced.width} by ${traced.height}, ${traced.path.length} characters`)
}
await browser.close()

writeFileSync(join(root, 'src/ui/symbols/shipSilhouettes.ts'), `// Written by scripts/traceSilhouettes.ts from the drawings in art/silhouettes/. Don't edit by hand.
import type { ShipType } from '../../sim/data/schema.ts'

/**
 * A silhouette for each type of ship: the side profile of a real ship of that type, bow to the right, traced from a
 * public-domain recognition drawing (\`art/silhouettes/README.md\`). All are to one scale, ${UNITS_PER_METRE} units to a metre, and
 * each sits on its waterline at the bottom of its own box.
 */
export interface Silhouette {
  /** The ship or class drawn. */
  ship: string
  width: number
  height: number
  /** The path, to be filled. */
  path: string
}

/** One per line, in name order. */
export const SILHOUETTES: Record<ShipType, Silhouette> = {
${entries.join('\n')}
}

/**
 * The ships drawn on the interface's buttons, traced the same way; the two ships to the ship types' scale and the landing
 * craft, a fifteenth their length, to a scale of her own.
 */
export const ICON_SILHOUETTES = {
${iconEntries.join('\n')}
} satisfies Record<string, Silhouette>
`)
