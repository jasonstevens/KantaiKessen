/**
 * Draws a ship from overhead as a finished picture, from a record of her parts (`record.ts`): each part has a
 * height, so it throws a shadow on whatever lies below it and its edges catch or lose the sun; decks carry their
 * surface (planking, a stained flight deck, steel).
 *
 * A ship is drawn in her own space: x from the stern (0) to the bow (100), y to starboard, a unit being one
 * hundredth of her length.
 */
import type { Decor, Part, Point, ShipColours, ShipRecord, Surface } from './record.ts'

/** Where the sun is, in the ship's own space, and how large she is drawn. */
interface Env {
  /** Pixels to a unit. */
  scale: number
  toSun: Point
  /** The way shadows fall. */
  cast: Point
  /** A shadow's length for each unit of height. */
  perUnit: number
}

type Draw = (context: CanvasRenderingContext2D, env: Env) => void

/** One thing to draw: its outline and the heights of its foot and top, in units. */
export interface Item {
  poly: Point[]
  z0: number
  z1: number
  casts: boolean
  receives: boolean
  draw: Draw
  decor: Decor[]
}

export interface DrawOptions {
  /** What a traced ship's plan doesn't show: deck lines, wires, catapult tracks. */
  extras: boolean
  aircraft: boolean
}

function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Shapes, all as lists of points.

function rectOf([x0, x1, y0, y1]: readonly [number, number, number, number]): Point[] {
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
}

function circleOf([cx, cy, r]: readonly [number, number, number], sides = 22): Point[] {
  const points: Point[] = []
  for (let i = 0; i < sides; i++) points.push([cx + r * Math.cos((2 * Math.PI * i) / sides), cy + r * Math.sin((2 * Math.PI * i) / sides)])
  return points
}

/** An oval filling a box: a superellipse, squarer than an ellipse and rounder than a rectangle. */
function ovalOf([x0, x1, y0, y1]: readonly [number, number, number, number], sides = 28): Point[] {
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  const rx = (x1 - x0) / 2
  const ry = (y1 - y0) / 2
  const points: Point[] = []
  for (let i = 0; i < sides; i++) {
    const a = (2 * Math.PI * i) / sides
    const c = Math.cos(a)
    const s = Math.sin(a)
    points.push([cx + rx * Math.sign(c) * Math.abs(c) ** 0.7, cy + ry * Math.sign(s) * Math.abs(s) ** 0.7])
  }
  return points
}

function capsuleOf([x0, x1, y0, y1]: readonly [number, number, number, number], sides = 9): Point[] {
  // One wider than it is long has its rounds at her sides instead of its ends.
  if (y1 - y0 > x1 - x0) return capsuleOf([y0, y1, x0, x1], sides).map(([y, x]): Point => [x, y]).reverse()
  const r = (y1 - y0) / 2
  const cy = (y0 + y1) / 2
  const points: Point[] = []
  for (let i = 0; i <= sides; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / sides
    points.push([x1 - r + r * Math.cos(a), cy + r * Math.sin(a)])
  }
  for (let i = 0; i <= sides; i++) {
    const a = Math.PI / 2 + (Math.PI * i) / sides
    points.push([x0 + r + r * Math.cos(a), cy + r * Math.sin(a)])
  }
  return points
}

const mirrored = (poly: readonly Point[]): Point[] => poly.map(([x, y]): Point => [x, -y]).reverse()

/** A shape that is the same on both sides, from its starboard half: points from one end to the other, y at or over 0. */
const bothSides = (half: readonly Point[]): Point[] => [...half, ...half.filter(([, y]) => y > 0).map(([x, y]): Point => [x, -y]).reverse()]

/** The stretch of a half outline (x rising) from `from` to `to`, cut straight across at each. */
function cutHalf(half: readonly Point[], from: number, to: number): Point[] {
  const at = (x: number): Point => {
    for (let i = 1; i < half.length; i++) {
      const [x0, y0] = half[i - 1]!
      const [x1, y1] = half[i]!
      if (x >= x0 && x <= x1) return [x, x1 === x0 ? Math.max(y0, y1) : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)]
    }
    return [x, 0]
  }
  return [at(from), ...half.filter(([x]) => x > from && x < to), at(to)]
}

function centre(poly: readonly Point[]): Point {
  let x = 0
  let y = 0
  for (const point of poly) {
    x += point[0]
    y += point[1]
  }
  return [x / poly.length, y / poly.length]
}

function inset(poly: readonly Point[], by: number): Point[] {
  const [cx, cy] = centre(poly)
  return poly.map(([x, y]): Point => {
    const d = Math.hypot(x - cx, y - cy) || 1
    return [x - ((x - cx) / d) * by, y - ((y - cy) / d) * by]
  })
}

/** A hull's half breadth at x, through its traced points. */
export function halfBreadth(points: readonly Point[], x: number): number {
  const first = points[0]
  const last = points[points.length - 1]
  if (!first || !last || x < first[0] || x >= last[0]) return 0
  let i = 0
  while (points[i + 1]![0] < x) i++
  const [x0, y0] = points[i]!
  const [x1, y1] = points[i + 1]!
  const before = points[i - 1] ?? points[i]!
  const after = points[i + 2] ?? points[i + 1]!
  const m0 = (y1 - before[1]) / (x1 - before[0] || 1)
  const m1 = (after[1] - y0) / (after[0] - x0 || 1)
  const h = x1 - x0
  // Two points at one station: a stern cut square across.
  if (h === 0) return y1
  const t = (x - x0) / h
  // The last half hundredth to a point on her centre line is the round of a bluff bow or stern.
  if (h <= 0.51 && i === 0 && y0 === 0) return y1 * Math.sqrt(t)
  if (h <= 0.51 && i === points.length - 2 && y1 === 0) return y0 * Math.sqrt(1 - t)
  const t2 = t * t
  const t3 = t2 * t
  const y = (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m1
  // Close to her ends, where the points crowd, the curve is held between its two points, or it would swing past them.
  return x < 2 || x > 98 ? Math.max(Math.min(y0, y1), Math.min(Math.max(y0, y1), y)) : Math.max(0, y)
}

/** A hull's outline between two stations, drawn in from its side by `by`. */
function hullOutline(points: readonly Point[], from = 0, to = 100, by = 0): Point[] {
  // Every half hundredth, closer at her ends, where a round bow or stern turns within one, and at the record's own
  // stations between, so a square stern or a round stem isn't cut across.
  const stations = points.map(([x]) => x).filter(x => x > from && x < to)
  for (let x = from; x < to - 1e-6; x += x < 1.95 || x >= 97.95 ? 0.1 : 0.5) stations.push(x)
  stations.push(to)
  stations.sort((a, b) => a - b)
  const side = stations.filter((x, i) => i === 0 || x - stations[i - 1]! > 1e-6).map((x): Point => [x, Math.max(0, halfBreadth(points, x) - by)])
  return [...side.map(([x, y]): Point => [x, -y]), ...side.reverse()]
}

// Colour.

export function shade(hex: string, by: number): string {
  const n = parseInt(hex.slice(1), 16)
  const mix = (c: number): number => Math.max(0, Math.min(255, Math.round(by >= 0 ? c + (255 - c) * by : c * (1 + by))))
  return `#${((1 << 24) | (mix(n >> 16) << 16) | (mix((n >> 8) & 255) << 8) | mix(n & 255)).toString(16).slice(1)}`
}

let noise: HTMLCanvasElement | undefined
function noisePattern(context: CanvasRenderingContext2D): CanvasPattern | string {
  if (!noise) {
    noise = document.createElement('canvas')
    noise.width = noise.height = 256
    const g = noise.getContext('2d')!
    const image = g.createImageData(256, 256)
    const random = seeded(7)
    for (let i = 0; i < image.data.length; i += 4) {
      const light = random() < 0.5
      image.data[i] = image.data[i + 1] = image.data[i + 2] = light ? 255 : 0
      image.data[i + 3] = random() * 46
    }
    g.putImageData(image, 0, 0)
  }
  return context.createPattern(noise, 'repeat') ?? 'rgba(0, 0, 0, 0)'
}

// Drawing.

function trace(context: CanvasRenderingContext2D, poly: readonly Point[], dx = 0, dy = 0): void {
  context.beginPath()
  poly.forEach(([x, y], i) => {
    if (i === 0) context.moveTo(x + dx, y + dy)
    else context.lineTo(x + dx, y + dy)
  })
  context.closePath()
}

/** Grain over whatever is clipped, in screen pixels so it doesn't swim with the ship's size. */
function grain(context: CanvasRenderingContext2D, alpha: number): void {
  context.save()
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.globalAlpha = alpha
  context.fillStyle = noisePattern(context)
  context.fillRect(0, 0, context.canvas.width, context.canvas.height)
  context.restore()
}

/** A part's edges, lit where they face the sun and dark where they face away. */
function bevel(context: CanvasRenderingContext2D, env: Env, poly: readonly Point[], strength = 1): void {
  const [cx, cy] = centre(poly)
  context.save()
  trace(context, poly)
  context.clip()
  // At a small size the edge stays a thin line: at its full pixel width it would cover the part.
  context.lineWidth = Math.min(0.45, Math.max(0.22, 2.4 / env.scale))
  // Square ends: round ones overlap at each corner, and a finely traced outline then prints as a row of dots.
  context.lineCap = 'butt'
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!
    const b = poly[(i + 1) % poly.length]!
    let nx = b[1] - a[1]
    let ny = a[0] - b[0]
    const length = Math.hypot(nx, ny)
    if (length === 0) continue
    nx /= length
    ny /= length
    if (nx * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) < 0) {
      nx = -nx
      ny = -ny
    }
    const lit = nx * env.toSun[0] + ny * env.toSun[1]
    context.strokeStyle = lit > 0 ? `rgba(255, 255, 255, ${0.5 * lit * strength})` : `rgba(0, 0, 0, ${-0.55 * lit * strength})`
    context.beginPath()
    context.moveTo(a[0], a[1])
    context.lineTo(b[0], b[1])
    context.stroke()
  }
  context.restore()
}

/** The same outline twice, the second moved: filled by the even-odd rule, what only one of them covers. */
function twice(context: CanvasRenderingContext2D, poly: readonly Point[], dx: number, dy: number): void {
  context.beginPath()
  for (const [mx, my] of [[0, 0], [dx, dy]] as const) {
    poly.forEach(([x, y], i) => {
      if (i === 0) context.moveTo(x + mx, y + my)
      else context.lineTo(x + mx, y + my)
    })
    context.closePath()
  }
}

/** A flat top in one paint, brighter toward the sun, with grain and lit edges. */
function flat(context: CanvasRenderingContext2D, env: Env, poly: readonly Point[], colour: string, options: { surface?: () => void; wall?: number | undefined; grain?: number; bevel?: number } = {}): void {
  const [cx, cy] = centre(poly)
  const reach = 6
  const gradient = context.createLinearGradient(cx - env.toSun[0] * reach, cy - env.toSun[1] * reach, cx + env.toSun[0] * reach, cy + env.toSun[1] * reach)
  gradient.addColorStop(0, shade(colour, -0.1))
  gradient.addColorStop(1, shade(colour, 0.1))
  trace(context, poly)
  context.fillStyle = gradient
  context.fill()
  context.save()
  context.clip()
  options.surface?.()
  if (options.wall) {
    // A screen round the edge shades the floor inside it on the sun's side: all of the floor that the same
    // outline, moved down-sun by the screen's shadow, doesn't cover.
    const shadow = options.wall * env.perUnit
    twice(context, poly, env.cast[0] * shadow, env.cast[1] * shadow)
    context.fillStyle = 'rgba(0, 0, 0, 0.4)'
    context.fill('evenodd')
  }
  grain(context, options.grain ?? 0.5)
  context.restore()
  bevel(context, env, poly, options.bevel ?? 1)
}

interface Box {
  x0: number
  x1: number
  y0: number
  y1: number
}

/** Lines across whatever is clipped, never closer than a couple of pixels. */
function ruled(context: CanvasRenderingContext2D, env: Env, box: Box, pitch: number, along: boolean, style: string, width: number): void {
  const step = Math.max(pitch, 2.2 / env.scale)
  context.strokeStyle = style
  context.lineWidth = Math.max(width, 0.7 / env.scale)
  context.beginPath()
  if (along) {
    for (let y = box.y0; y <= box.y1; y += step) {
      context.moveTo(box.x0, y)
      context.lineTo(box.x1, y)
    }
  } else {
    for (let x = box.x0; x <= box.x1; x += step) {
      context.moveTo(x, box.y0)
      context.lineTo(x, box.y1)
    }
  }
  context.stroke()
}

function boxOf(poly: readonly Point[]): Box {
  const xs = poly.map(point => point[0])
  const ys = poly.map(point => point[1])
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}

/** One per line, in name order. */
const SURFACES: Record<Surface, (context: CanvasRenderingContext2D, env: Env, poly: readonly Point[]) => void> = {
  // A carrier's planks run across her, with the steel tie-down strips between them.
  flight(context, env, poly) {
    const box = boxOf(poly)
    ruled(context, env, box, 0.3, false, 'rgba(8, 14, 20, 0.2)', 0.04)
    ruled(context, env, box, 1.8, false, 'rgba(190, 205, 215, 0.13)', 0.07)
    // Wear down the middle, where aircraft land and are run forward.
    const wear = context.createLinearGradient(0, box.y0, 0, box.y1)
    wear.addColorStop(0, 'rgba(0, 0, 0, 0.1)')
    wear.addColorStop(0.5, 'rgba(210, 215, 215, 0.09)')
    wear.addColorStop(1, 'rgba(0, 0, 0, 0.1)')
    context.fillStyle = wear
    context.fillRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0)
  },
  // Linoleum is laid in sheets fore and aft, held down by brass strips along their seams.
  linoleum(context, env, poly) {
    ruled(context, env, boxOf(poly), 0.9, true, 'rgba(214, 178, 106, 0.32)', 0.04)
  },
  // Planks run fore and aft, with butts scattered along them.
  planking(context, env, poly) {
    const box = boxOf(poly)
    ruled(context, env, box, 0.2, true, 'rgba(52, 38, 18, 0.26)', 0.035)
    if (env.scale < 6) return
    const random = seeded(11)
    context.strokeStyle = 'rgba(52, 38, 18, 0.3)'
    context.lineWidth = Math.max(0.035, 0.7 / env.scale)
    context.beginPath()
    for (let i = 0; i < 900; i++) {
      const x = box.x0 + random() * (box.x1 - box.x0)
      const y = box.y0 + Math.floor((random() * (box.y1 - box.y0)) / 0.2) * 0.2
      context.moveTo(x, y)
      context.lineTo(x, y + 0.2)
    }
    context.stroke()
  },
  steel() {},
}

function drawDecor(context: CanvasRenderingContext2D, env: Env, part: Decor): void {
  switch (part.kind) {
    case 'chain':
      context.strokeStyle = 'rgba(30, 28, 26, 0.75)'
      context.lineWidth = 0.16
      context.setLineDash([0.22, 0.14])
      context.beginPath()
      context.moveTo(...part.points[0])
      context.lineTo(...part.points[1])
      context.stroke()
      context.setLineDash([])
      break
    case 'dots':
      context.fillStyle = part.light ? 'rgba(206, 208, 204, 0.9)' : 'rgba(48, 50, 52, 0.85)'
      for (const [x, y] of part.at) {
        context.beginPath()
        context.arc(x, y, part.r, 0, 2 * Math.PI)
        context.fill()
      }
      break
    case 'hatch': {
      const [x0, x1, y0, y1] = part.rect
      context.fillStyle = 'rgba(196, 198, 194, 0.9)'
      context.fillRect(x0, y0, x1 - x0, y1 - y0)
      context.strokeStyle = 'rgba(30, 30, 30, 0.6)'
      context.lineWidth = 0.06
      context.strokeRect(x0, y0, x1 - x0, y1 - y0)
      break
    }
    case 'lift': {
      const x = part.x - part.length / 2
      const y = part.y - part.width / 2
      if (part.poly) {
        const outline = (inset: number): void => {
          // Drawn a little within itself, toward the lift's middle, for the inner line.
          context.beginPath()
          part.poly!.forEach(([px, py], i) => {
            const ix = px + Math.sign(part.x - px) * inset
            const iy = py + Math.sign(part.y - py) * inset
            if (i === 0) context.moveTo(ix, iy)
            else context.lineTo(ix, iy)
          })
          context.closePath()
        }
        outline(0)
        context.fillStyle = 'rgba(0, 0, 0, 0.1)'
        context.fill()
        context.lineWidth = 0.12
        context.strokeStyle = 'rgba(6, 10, 14, 0.7)'
        context.stroke()
        outline(0.12)
        context.lineWidth = 0.05
        context.strokeStyle = 'rgba(210, 220, 228, 0.3)'
        context.stroke()
        break
      }
      context.fillStyle = 'rgba(0, 0, 0, 0.1)'
      context.fillRect(x, y, part.length, part.width)
      context.lineWidth = 0.12
      context.strokeStyle = 'rgba(6, 10, 14, 0.7)'
      context.strokeRect(x, y, part.length, part.width)
      context.lineWidth = 0.05
      context.strokeStyle = 'rgba(210, 220, 228, 0.3)'
      context.strokeRect(x + 0.12, y + 0.12, part.length - 0.24, part.width - 0.24)
      break
    }
    case 'line':
      context.strokeStyle = 'rgba(214, 205, 160, 0.42)'
      context.lineWidth = 0.12
      context.beginPath()
      context.moveTo(part.points[0][0], part.points[0][1])
      context.lineTo(part.points[1][0], part.points[1][1])
      context.stroke()
      break
    case 'ring':
      context.strokeStyle = 'rgba(214, 205, 160, 0.42)'
      context.lineWidth = 0.12
      context.beginPath()
      context.arc(part.circle[0], part.circle[1], part.circle[2], 0, Math.PI * 2)
      context.stroke()
      break
    case 'stripes':
      context.strokeStyle = 'rgba(214, 205, 160, 0.42)'
      context.lineWidth = 0.14
      context.setLineDash([1.5, 1.5])
      context.beginPath()
      for (const y of part.y) {
        context.moveTo(part.from, y)
        context.lineTo(part.to, y)
      }
      context.stroke()
      context.setLineDash([])
      break
    case 'track':
      context.strokeStyle = 'rgba(8, 12, 16, 0.6)'
      context.lineWidth = 0.2
      context.beginPath()
      context.moveTo(part.from, part.y)
      context.lineTo(part.to, part.y)
      context.stroke()
      context.strokeStyle = 'rgba(200, 210, 218, 0.35)'
      context.lineWidth = 0.05
      context.stroke()
      break
    case 'wires':
      context.strokeStyle = 'rgba(205, 212, 218, 0.5)'
      context.lineWidth = Math.max(0.05, 0.8 / env.scale)
      context.beginPath()
      for (const x of part.at ?? Array.from({ length: part.count }, (_, i) => part.from + ((part.to - part.from) * i) / (part.count - 1))) {
        context.moveTo(x, -part.halfWidth)
        context.lineTo(x, part.halfWidth)
      }
      context.stroke()
      break
  }
}

/** A gun barrel as a tapering shape from its mount. */
function barrelOf(x: number, y: number, dir: number, length: number, width: number): Point[] {
  const cos = Math.cos((dir * Math.PI) / 180)
  const sin = Math.sin((dir * Math.PI) / 180)
  const at = (along: number, across: number): Point => [x + along * cos - across * sin, y + along * sin + across * cos]
  return [at(0, -width / 2), at(length, -width * 0.32), at(length, width * 0.32), at(0, width / 2)]
}

function drawBarrel(context: CanvasRenderingContext2D, env: Env, poly: readonly Point[], colour: string): void {
  trace(context, poly)
  context.fillStyle = shade(colour, -0.18)
  context.fill()
  bevel(context, env, poly, 1.3)
}

function shapeOf(part: Extract<Part, { kind: 'block' | 'funnel' }>): Point[] {
  if (part.half) return bothSides(part.half)
  if (part.poly) return part.poly
  if (part.rect) return rectOf(part.rect)
  if (part.circle) return circleOf(part.circle)
  if (part.capsule) return capsuleOf(part.capsule)
  if (part.oval) return ovalOf(part.oval)
  throw new Error(`A ${part.kind} with no shape`)
}

/**
 * Every part of a ship as something to draw: its outline, the heights of its foot and its top (in units), whether
 * it throws a shadow and takes one, and how it is painted. Lowest first.
 */
export function build(ship: ShipRecord, paint: ShipColours, options: DrawOptions): Item[] {
  const feet = ship.planLengthFt / 100
  const colours = { ...paint, upperLight: shade(paint.upper, 0.14), boat: '#8d8f8b' }
  const items: Item[] = []
  const decks = new Map<string, Item>()
  const add = (poly: Point[], z0: number, z: number, draw: Draw, more: { casts?: boolean; receives?: boolean } = {}): Item => {
    const item: Item = { poly, z0: z0 / feet, z1: z / feet, casts: more.casts ?? true, receives: more.receives ?? false, draw, decor: [] }
    items.push(item)
    return item
  }

  const hull = hullOutline(ship.hull)
  add(hull, 0, ship.hullZ, (context, env) => {
    trace(context, hull)
    context.fillStyle = shade(paint.side, -0.12)
    context.fill()
    bevel(context, env, hull, 1.6)
  })

  for (const part of ship.parts) {
    if (part.offPlan && !options.extras && part.kind !== 'aircraft') continue
    if (part.kind === 'aircraft' && !options.aircraft) continue
    if ('on' in part) {
      const deck = decks.get(part.on)
      if (!deck) throw new Error(`${ship.name} has a ${part.kind} on a deck called ${part.on}, which she has not`)
      deck.decor.push(part)
      continue
    }
    for (const side of 'mirror' in part && part.mirror ? [1, -1] : [1]) {
      const flip = (poly: Point[]): Point[] => (side === 1 ? poly : mirrored(poly))
      switch (part.kind) {
        case 'aircraft': {
          const span = part.spanM / ((ship.planLengthFt * 0.3048) / 100) / 2
          for (const [x, y] of part.at) {
            const wing: Point[] = [[x + 0.95, y - 0.2], [x + 0.75, y - span], [x + 0.3, y - span], [x + 0.05, y - 0.2], [x + 0.05, y + 0.2], [x + 0.3, y + span], [x + 0.75, y + span], [x + 0.95, y + 0.2]]
            const body: Point[] = [[x + 1.75, y - 0.2], [x + 1.95, y], [x + 1.75, y + 0.2], [x - 0.4, y + 0.22], [x - 1.85, y + 0.07], [x - 1.85, y - 0.07], [x - 0.4, y - 0.22]]
            const tail: Point[] = [[x - 1.3, y - 0.85], [x - 1.7, y - 0.85], [x - 1.8, y], [x - 1.7, y + 0.85], [x - 1.3, y + 0.85], [x - 1.15, y]]
            for (const poly of [tail, wing, body]) {
              add(poly, part.z - 3, part.z, (context, env) => {
                trace(context, poly)
                context.fillStyle = poly === body ? shade(colours.aircraft, 0.08) : colours.aircraft
                context.fill()
                bevel(context, env, poly, 0.7)
              })
            }
          }
          break
        }
        case 'block': {
          const poly = flip(shapeOf(part))
          const colour = colours[part.colour]
          add(poly, part.z0 ?? 0, part.z, (context, env) => flat(context, env, poly, colour, { wall: part.wall === undefined ? undefined : part.wall / feet }), { receives: part.receives === true })
          break
        }
        case 'casemate': {
          // A gun in the ship's side, a deck down: its rounded shield stands in a recess cut into the deck above,
          // flush with it, and its barrel lies along the recess's floor.
          const y = part.y * side
          const barrel = barrelOf(part.x, y, part.dir * side, part.length, 0.17)
          const shield = circleOf([part.x, y, part.r ?? 0.4], 18)
          add(barrel, part.z0 + 2, part.z0 + 3.5, (context, env) => drawBarrel(context, env, barrel, colours.upperLight))
          add(shield, part.z0, part.z, (context, env) => flat(context, env, shield, shade(colours.upperLight, 0.12), { grain: 0.3 }))
          break
        }
        case 'catapult': {
          const poly = rectOf([part.x0, part.x1, part.y - part.width / 2, part.y + part.width / 2])
          add(poly, part.z - 3, part.z, (context, env) => {
            trace(context, poly)
            context.fillStyle = shade(colours.upper, -0.25)
            context.fill()
            context.strokeStyle = shade(colours.upper, 0.3)
            context.lineWidth = Math.max(0.06, 0.8 / env.scale)
            context.stroke()
            context.beginPath()
            for (let x = part.x0 + 0.6; x < part.x1; x += 0.6) {
              context.moveTo(x, part.y - part.width / 2)
              context.lineTo(x, part.y + part.width / 2)
            }
            context.stroke()
          })
          break
        }
        case 'deck': {
          const poly = part.hull ? hullOutline(ship.hull, part.hull.from, part.hull.to, part.hull.inset) : part.half ? bothSides(part.half) : part.poly
          if (!poly) throw new Error(`${ship.name}'s deck ${part.id} has no outline`)
          const colour = part.surface === 'flight' ? paint.flight : part.surface === 'linoleum' ? paint.linoleum : part.surface === 'planking' ? paint.deck : paint.steel
          const item = add(poly, part.z0, part.z, (context, env) => {
            flat(context, env, poly, colour, {
              bevel: 0.7,
              grain: 0.75,
              surface: () => {
                SURFACES[part.surface](context, env, poly)
                for (const decor of item.decor) drawDecor(context, env, decor)
              },
            })
          }, { receives: true })
          decks.set(part.id, item)
          break
        }
        case 'funnel': {
          const poly = flip(shapeOf(part))
          const mouth = typeof part.grating === 'object' ? flip(ovalOf(part.grating.mouth)) : inset(poly, 0.27)
          add(poly, 0, part.z, (context, env) => {
            flat(context, env, poly, part.blackTop ? '#232527' : colours.upper)
            trace(context, mouth)
            const [cx, cy] = centre(mouth)
            const dark = context.createRadialGradient(cx, cy, 0, cx, cy, 3)
            dark.addColorStop(0, '#050506')
            dark.addColorStop(1, '#17181a')
            context.fillStyle = dark
            context.fill()
            const box = boxOf(mouth)
            context.save()
            context.clip()
            if (part.grating === true) ruled(context, env, box, 0.34, false, 'rgba(120, 124, 128, 0.75)', 0.07)
            context.strokeStyle = shade(colours.upper, -0.25)
            context.lineWidth = 0.14
            context.beginPath()
            const uptakes = part.uptakes ?? 1
            for (let i = 1; i < uptakes; i++) {
              const x = box.x0 + ((box.x1 - box.x0) * i) / uptakes
              context.moveTo(x, box.y0)
              context.lineTo(x, box.y1)
            }
            context.stroke()
            context.restore()
            if (typeof part.grating === 'object') {
              // The traced grating: its bars between its cells, and on beyond them at the same spacing, across the
              // whole mouth and cut off by its edge.
              const { columns, rows } = part.grating
              const lines = (cells: [number, number][]): { at: number[]; bar: number } => {
                const gaps = cells.slice(1).map(([from], i) => from - cells[i]![1])
                const bar = Math.max(0.04, gaps.reduce((sum, gap) => sum + gap, 0) / Math.max(1, gaps.length))
                const pitch = (cells[cells.length - 1]![1] - cells[0]![0] + bar) / cells.length
                const at = cells.slice(1).map(([from], i) => (from + cells[i]![1]) / 2)
                for (let next = cells[0]![0] - bar / 2, n = 0; n < 6; next -= pitch, n++) at.push(next)
                for (let next = cells[cells.length - 1]![1] + bar / 2, n = 0; n < 6; next += pitch, n++) at.push(next)
                return { at, bar }
              }
              const across = lines(columns)
              const along = lines(rows)
              const [mx0, mx1, my0, my1] = part.grating.mouth
              context.save()
              trace(context, mouth)
              context.clip()
              context.strokeStyle = 'rgba(170, 174, 178, 1)'
              context.lineCap = 'butt'
              // No finer than a line the screen can show, or the grating is lost in its mouth drawn small.
              context.lineWidth = Math.max(across.bar, 0.9 / env.scale)
              context.beginPath()
              for (const x of across.at) {
                const line = flip([[x, my0 - 1], [x, my1 + 1]])
                context.moveTo(...line[0]!)
                context.lineTo(...line[1]!)
              }
              context.stroke()
              context.lineWidth = Math.max(along.bar, 0.9 / env.scale)
              context.beginPath()
              for (const y of along.at) {
                const line = flip([[mx0 - 1, y], [mx1 + 1, y]])
                context.moveTo(...line[0]!)
                context.lineTo(...line[1]!)
              }
              context.stroke()
              context.restore()
            }
          })
          break
        }
        case 'gun': {
          const barrel = barrelOf(part.x, part.y * side, part.dir * side, part.length, part.r ? part.r * 0.5 : 0.22)
          const mount = circleOf([part.x, part.y * side, part.r ?? 0.42], 14)
          add(barrel, part.z - 2, part.z, (context, env) => drawBarrel(context, env, barrel, colours.upper))
          add(mount, part.z - 6, part.z, (context, env) => flat(context, env, mount, colours.upperLight, { grain: 0.3 }))
          break
        }
        case 'jib': {
          const [x0, y0] = part.from
          const [x1, y1] = part.to
          const poly = barrelOf(x0, y0, (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI, Math.hypot(x1 - x0, y1 - y0), part.width ?? 0.36)
          add(poly, part.z - 2, part.z, (context, env) => drawBarrel(context, env, poly, part.light ? shade(colours.upperLight, 0.35) : colours.upper), { casts: part.casts !== false })
          break
        }
        case 'mast': {
          const pole = circleOf([part.x, part.y, 0.13], 8)
          const platform = circleOf([part.x, part.y, part.platform], 14)
          for (const leg of part.legs) {
            const poly = barrelOf(leg[0], leg[1], (Math.atan2(part.y - leg[1], part.x - leg[0]) * 180) / Math.PI, Math.hypot(part.x - leg[0], part.y - leg[1]), 0.2)
            add(poly, part.platformZ - 30, part.platformZ, (context, env) => drawBarrel(context, env, poly, colours.upper))
          }
          add(platform, part.platformZ - 3, part.platformZ, (context, env) => flat(context, env, platform, colours.upperLight, { grain: 0.3 }))
          add(pole, 0, part.z, context => {
            trace(context, pole)
            context.fillStyle = '#2c2f32'
            context.fill()
          })
          break
        }
        case 'mount': {
          // A shielded twin mount: its gun house, and its barrels out of one face of it.
          const house = flip(rectOf(part.rect))
          const dir = part.dir * side
          const across = Math.abs(Math.sin((dir * Math.PI) / 180)) > 0.5
          for (const [bx, by] of part.barrels) {
            const barrel = barrelOf(bx, by * side, dir, part.length, 0.15)
            add(barrel, part.z - 4, part.z - 2.5, (context, env) => drawBarrel(context, env, barrel, colours.upperLight))
          }
          add(house, part.z - 7, part.z, (context, env) => {
            flat(context, env, house, colours.upperLight, { grain: 0.3 })
            // The roof's ridges, running the way the guns point.
            const box = boxOf(house)
            context.strokeStyle = 'rgba(20, 22, 24, 0.3)'
            context.lineWidth = Math.max(0.05, 0.7 / env.scale)
            context.beginPath()
            for (const t of [0.3, 0.5, 0.7]) {
              if (across) {
                context.moveTo(box.x0 + (box.x1 - box.x0) * t, box.y0 + 0.15)
                context.lineTo(box.x0 + (box.x1 - box.x0) * t, box.y1 - 0.15)
              } else {
                context.moveTo(box.x0 + 0.15, box.y0 + (box.y1 - box.y0) * t)
                context.lineTo(box.x1 - 0.15, box.y0 + (box.y1 - box.y0) * t)
              }
            }
            context.stroke()
          })
          break
        }
        case 'searchlight': {
          // A round platform with its searchlight on it.
          const y = part.y * side
          const platform = circleOf([part.x, y, part.r], 22)
          const drum = circleOf([part.x + 0.05, y, part.r * 0.42], 14)
          add(platform, part.z - 3, part.z, (context, env) => flat(context, env, platform, shade(colours.upperLight, 0.18), { grain: 0.3, wall: 2.5 / feet }), { receives: true })
          add(drum, part.z, part.z + 5, (context, env) => {
            flat(context, env, drum, '#3a3d40', { grain: 0.2 })
            trace(context, circleOf([part.x + 0.05, y, part.r * 0.2], 10))
            context.fillStyle = 'rgba(205, 215, 222, 0.75)'
            context.fill()
          })
          break
        }
        case 'tub': {
          // A round screen with a floor inside it, which the screen shades on the sun's side.
          const y = part.y * side
          const wall = circleOf([part.x, y, part.r], 26)
          const floor = circleOf([part.x, y, part.r - 0.13], 26)
          add(wall, part.z0, part.z, (context, env) => {
            flat(context, env, wall, colours.upperLight, { grain: 0.3 })
            trace(context, floor)
            context.fillStyle = shade(colours.steel, -0.05)
            context.fill()
            context.save()
            context.clip()
            const shadow = ((part.z - part.z0) / feet) * env.perUnit
            twice(context, floor, env.cast[0] * shadow, env.cast[1] * shadow)
            context.fillStyle = 'rgba(0, 0, 0, 0.42)'
            context.fill('evenodd')
            context.restore()
          })
          break
        }
        case 'turret': {
          // The gun house from its traced half outline (x rising, half its width at each), on its barbette, with
          // its guns out of the end it faces.
          // A wing turret's centre line is off hers, by `y`.
          const cy = part.y ?? 0
          const shift = (poly: Point[]): Point[] => poly.map(([x, y]): Point => [x, y + cy])
          // A sloped front plate reaching forward of the gun ports stands lower than the roof, under the bags.
          const ports = part.ports
          const cut = ports !== undefined && ports > part.half[0]![0] && ports < part.half[part.half.length - 1]![0]
          const house = shift(bothSides(cut ? (part.dir === 0 ? cutHalf(part.half, part.half[0]![0], ports) : cutHalf(part.half, ports, part.half[part.half.length - 1]![0])) : part.half))
          if (cut) {
            const plate = shift(bothSides(part.dir === 0 ? cutHalf(part.half, ports, part.half[part.half.length - 1]![0]) : cutHalf(part.half, part.half[0]![0], ports)))
            add(plate, part.barbetteZ, part.barrelZ - 2, (context, env) => flat(context, env, plate, shade(colours.upperLight, -0.06), { bevel: 1.2 }), { receives: true })
          }
          const forward = part.dir === 0
          const first = part.half[0]![0]
          const last = part.half[part.half.length - 1]![0]
          const end = forward ? last : first
          // Where the barrels leave the house: its end, unless a sloped front plate reaches forward of them.
          const face = part.ports ?? end
          const back = forward ? first : last
          const toFace = forward ? 1 : -1
          const length = Math.abs(end - back)
          const widest = Math.max(...part.half.map(point => point[1]))
          const barbette = circleOf([part.barbette[0], cy, part.barbette[1]], 30)
          add(barbette, part.z0 ?? 0, part.barbetteZ, (context, env) => flat(context, env, barbette, shade(colours.upper, -0.12)), { receives: true })
          for (const y of part.barrels.map(each => each + cy)) {
            const barrel = barrelOf(face - toFace * 0.3, y, part.dir, Math.abs(part.muzzle - face) + 0.3, part.barrelWidth ?? 0.36)
            add(barrel, part.barrelZ - 1.5, part.barrelZ + 1, (context, env) => drawBarrel(context, env, barrel, colours.upper))
            // Only heavy guns wear a bag at the root.
            if (part.barrelWidth !== undefined) continue
            const bag = capsuleOf(forward ? [face - 0.45, face + 1.15, y - 0.27, y + 0.27] : [face - 1.15, face + 0.45, y - 0.27, y + 0.27], 5)
            add(bag, part.barrelZ - 2, part.barrelZ + 1.5, (context, env) => {
              trace(context, bag)
              context.fillStyle = colours.bag
              context.fill()
              bevel(context, env, bag, 0.9)
            })
          }
          add(house, part.barbetteZ, part.z, (context, env) => {
            flat(context, env, house, colours.upperLight, { bevel: 1.2 })
            // The roof's plates, kept within the house where it narrows.
            context.save()
            trace(context, house)
            context.clip()
            context.strokeStyle = 'rgba(20, 22, 24, 0.26)'
            context.lineWidth = Math.max(0.05, 0.7 / env.scale)
            context.beginPath()
            for (const t of [0.34, 0.66]) {
              context.moveTo(back + toFace * length * t, cy - widest)
              context.lineTo(back + toFace * length * t, cy + widest)
            }
            context.stroke()
            context.restore()
            // The hoods on the roof as the plan draws them, or a likeness's pair at its sides near the rear.
            const hoods: [number, number, number, number][] = part.hoods
              ? part.hoods.flatMap(([x0, x1, y0, y1]): [number, number, number, number][] => [[x0, x1, cy + y0, cy + y1], [x0, x1, cy - y1, cy - y0]])
              : [cy - widest * 0.82, cy + widest * 0.82].map(y => [back + toFace * length * 0.2 - 0.22, back + toFace * length * 0.2 + 0.22, y - 0.2, y + 0.2])
            for (const box of hoods) {
              const hood = rectOf(box)
              trace(context, hood)
              context.fillStyle = shade(colours.upperLight, 0.1)
              context.fill()
              bevel(context, env, hood, 0.8)
            }
          }, { receives: true })
          break
        }
      }
    }
  }
  return items.sort((a, b) => a.z1 - b.z1)
}

/** The swept shape something throws between two heights: its outline at each, and the sides joining them. */
function sweep(context: CanvasRenderingContext2D, poly: readonly Point[], from: Point, to: Point): void {
  trace(context, poly, from[0], from[1])
  context.fill()
  trace(context, poly, to[0], to[1])
  context.fill()
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!
    const b = poly[(i + 1) % poly.length]!
    context.beginPath()
    context.moveTo(a[0] + from[0], a[1] + from[1])
    context.lineTo(b[0] + from[0], b[1] + from[1])
    context.lineTo(b[0] + to[0], b[1] + to[1])
    context.lineTo(a[0] + to[0], a[1] + to[1])
    context.closePath()
    context.fill()
  }
}

/** Where a ship is drawn: the middle of her length on the canvas in pixels, pixels to a unit, and her heading in degrees. */
export interface Placing {
  x: number
  y: number
  scale: number
  heading: number
}

/** Where the sun is: its bearing and its height, in degrees. */
export interface Sun {
  bearing: number
  height: number
}

/**
 * Draws a ship on a canvas, with her shadow on the water. `scratch` is a canvas of the same size, which the
 * shadows are worked out on.
 */
export function drawShip(context: CanvasRenderingContext2D, scratch: HTMLCanvasElement, ship: ShipRecord, paint: ShipColours, view: Placing, light: Sun, options: DrawOptions): void {
  const turn = ((view.heading - 90) * Math.PI) / 180
  const place = (target: CanvasRenderingContext2D): void => {
    target.setTransform(1, 0, 0, 1, 0, 0)
    target.translate(view.x, view.y)
    target.rotate(turn)
    target.scale(view.scale, view.scale)
    target.translate(-50, 0)
  }
  // The shadow's direction on the canvas, turned into the ship's own space.
  const away: Point = [-Math.sin((light.bearing * Math.PI) / 180), Math.cos((light.bearing * Math.PI) / 180)]
  const cast: Point = [away[0] * Math.cos(turn) + away[1] * Math.sin(turn), -away[0] * Math.sin(turn) + away[1] * Math.cos(turn)]
  const perUnit = 1 / Math.tan((light.height * Math.PI) / 180)
  const env: Env = { scale: view.scale, toSun: [-cast[0], -cast[1]], cast, perUnit }
  const items = build(ship, paint, options)
  const g = scratch.getContext('2d')!
  const { width, height } = context.canvas

  const shadowOn = (receiver: Item | undefined, alpha: number, blur: number): void => {
    const floor = receiver?.z1 ?? 0
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.clearRect(0, 0, width, height)
    place(g)
    g.fillStyle = '#000'
    let any = false
    for (const item of items) {
      if (!item.casts || item === receiver || item.z1 <= floor + 0.01) continue
      const from = Math.max(item.z0 - floor, 0) * perUnit
      const to = (item.z1 - floor) * perUnit
      sweep(g, item.poly, [cast[0] * from, cast[1] * from], [cast[0] * to, cast[1] * to])
      any = true
    }
    if (!any) return
    if (receiver) {
      g.globalCompositeOperation = 'destination-in'
      trace(g, receiver.poly)
      g.fill()
    }
    context.save()
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.globalAlpha = alpha
    if (blur) context.filter = `blur(${blur}px)`
    context.drawImage(scratch, 0, 0)
    context.restore()
  }

  shadowOn(undefined, 0.42, Math.min(3, view.scale * 0.12))
  for (const item of items) {
    place(context)
    item.draw(context, env)
    if (item.receives) shadowOn(item, 0.45, 0)
  }
  context.setTransform(1, 0, 0, 1, 0, 0)
}
