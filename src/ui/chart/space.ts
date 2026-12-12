import { nextRandom } from '../../sim/core/random.ts'
import { type ChartView, globeRadius } from './projection.ts'

/**
 * What lies behind the globe (the user's pick, 13 December 2026, of the mockup's option C: "Let's go with C."): a very
 * dark sky with a sparse, dim scatter of stars fixed on the screen, and a thin blue line of air round the Earth's
 * edge. Both come in with the globe through the morph; the flat chart has neither.
 */

/** The sky behind the globe, darker than the flat chart's surround. */
export const SPACE = '#05080d'

export interface Star {
  /** Its centre on the canvas, in CSS pixels. */
  x: number
  y: number
  /** In CSS pixels. */
  radius: number
  alpha: number
  /** "r, g, b". */
  colour: string
}

/**
 * The stars are scattered in squares of this many CSS pixels from the canvas's top left, each its own seeded draw, so
 * the same stars stand in the same places every time, and a larger window only adds stars round them.
 */
const TILE = 256
/** As sparse as the mockup's 520 stars across a 1394 by 815 chart. */
const STARS_PER_TILE = 30
const WARM = '255, 226, 196'
const COOL = '196, 214, 255'
const WHITE = '236, 240, 255'

/** The stars inside a canvas of this size, in CSS pixels: the same for the same size, each wholly inside it. */
export function starsIn(width: number, height: number): Star[] {
  const stars: Star[] = []
  for (let row = 0; row * TILE < height; row++) {
    for (let column = 0; column * TILE < width; column++) {
      const random = {}
      const seed = (Math.imul(row + 1, 73856093) ^ Math.imul(column + 1, 19349663)) >>> 0
      const next = () => nextRandom(random, seed, 'stars')
      for (let each = 0; each < STARS_PER_TILE; each++) {
        const x = (column + next()) * TILE
        const y = (row + next()) * TILE
        // Most small and faint, a few brighter; a few slightly warm or cool.
        const magnitude = next() ** 3.2
        const tint = next()
        const radius = 0.35 + magnitude * 0.95
        if (x - radius < 0 || y - radius < 0 || x + radius > width || y + radius > height) continue
        stars.push({ x, y, radius, alpha: 0.1 + magnitude * 0.62, colour: tint > 0.8 ? WARM : tint < 0.25 ? COOL : WHITE })
      }
    }
  }
  return stars
}

/** The stars drawn once for a canvas's size and pixel density, and laid on each frame as they are. */
let layer: { key: string; canvas: HTMLCanvasElement } | undefined

function starLayer(width: number, height: number, pixelRatio: number): HTMLCanvasElement {
  const key = `${width}|${height}|${pixelRatio}`
  if (layer?.key === key) return layer.canvas
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * pixelRatio)
  canvas.height = Math.round(height * pixelRatio)
  const context = canvas.getContext('2d')
  if (context) {
    for (const star of starsIn(width, height)) {
      context.fillStyle = `rgba(${star.colour}, ${star.alpha.toFixed(3)})`
      context.beginPath()
      // Drawn at the device's own pixels, so crisp at any density; never under half a device pixel across.
      context.arc(star.x * pixelRatio, star.y * pixelRatio, Math.max(0.5, star.radius * pixelRatio), 0, Math.PI * 2)
      context.fill()
    }
  }
  layer = { key, canvas }
  return canvas
}

/** The radius the line of air is drawn for, the globe zoomed right out on a 1440 by 900 window. */
const AIR_REFERENCE_RADIUS = 407.5

/**
 * How far the line of air reaches past the Earth's edge, in CSS pixels: about 20 zoomed right out, growing more slowly
 * than the globe as it is zoomed in.
 */
export function airReach(radius: number): number {
  return 22.5 * Math.sqrt(radius / AIR_REFERENCE_RADIUS)
}

/**
 * The sky, the stars and the line of air, faded in with the globe's blend, drawn after the flat chart's surround and
 * before the globe's own picture, which covers the line inside the Earth's edge.
 */
export function drawSpace(context: CanvasRenderingContext2D, view: ChartView, pixelRatio: number): void {
  const { size, blend } = view
  if (blend <= 0) return
  context.save()
  context.globalAlpha = blend
  context.fillStyle = SPACE
  context.fillRect(0, 0, size.width, size.height)
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.drawImage(starLayer(size.width, size.height, pixelRatio), 0, 0)
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  // The line of air, brightest just past the limb and gone within its reach; none once the limb is off the canvas.
  const radius = globeRadius(view)
  const reach = airReach(radius)
  const unit = reach / 22.5
  const x = size.width / 2
  const y = size.height / 2
  const inner = Math.max(0, radius - 2.5 * unit)
  if (inner < Math.hypot(x, y)) {
    const outer = radius + reach
    const air = context.createRadialGradient(x, y, inner, x, y, outer)
    const at = (distance: number) => (distance - inner) / (outer - inner)
    air.addColorStop(0, 'rgba(150, 205, 255, 0)')
    air.addColorStop(at(radius + 0.5 * unit), 'rgba(150, 205, 255, 0.5)')
    air.addColorStop(at(radius + 5.5 * unit), 'rgba(90, 160, 255, 0.18)')
    air.addColorStop(1, 'rgba(90, 160, 255, 0)')
    context.fillStyle = air
    context.beginPath()
    context.arc(x, y, outer, 0, Math.PI * 2)
    context.arc(x, y, inner, 0, Math.PI * 2, true)
    context.fill()
  }
  context.restore()
}
