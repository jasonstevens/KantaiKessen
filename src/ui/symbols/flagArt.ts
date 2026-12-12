import type { Side } from '../../sim/unit/taskForce.ts'

/**
 * The flags and the chart's base badges as plain shapes, so one drawing serves both the interface's SVG (`Flag.tsx`)
 * and the chart's canvas (`drawArt`).
 */

/** The flags there are: each navy flies one, and each side stands under one. */
export type FlagName = 'balkenkreuz' | 'netherlands' | 'risingSun' | 'unitedStates' | 'whiteEnsign'

interface Paint {
  fill?: string
  stroke?: string
  strokeWidth?: number
}

/** One shape of a drawing, in the drawing's own units. */
export type ArtShape =
  | ({ kind: 'rect'; x?: number; y?: number; width: number; height: number; rx?: number } & Paint)
  | ({ kind: 'circle'; cx: number; cy: number; r: number } & Paint)
  | ({ kind: 'path'; d: string; rotate?: { angle: number; cx: number; cy: number } } & Paint)
  /** Its shapes drawn only inside a box. */
  | { kind: 'clip'; x: number; y: number; width: number; height: number; shapes: ArtShape[] }

/** Every flag is drawn 60 by 40, so flags in a list line up whatever their own proportions were. */
export const FLAG_WIDTH = 60
export const FLAG_HEIGHT = 40
/** A badge is drawn 40 by 40. */
export const BADGE_SIZE = 40

const RED = '#b5202f'
const WHITE = '#f3f1ea'
const BLUE = '#2a3560'
const BLACK = '#161616'

/** The ensign's sun, a half of the hoist across and set towards it, and its sixteen rays, each as wide as the gap beside it. */
const SUN = { x: 25, y: 20, radius: 10 }
const RAYS = Array.from({ length: 16 }, (_, ray) => {
  const at = (degrees: number): string => {
    const angle = (degrees * Math.PI) / 180
    return `${(SUN.x + 90 * Math.cos(angle)).toFixed(2)} ${(SUN.y + 90 * Math.sin(angle)).toFixed(2)}`
  }
  return `M${SUN.x} ${SUN.y}L${at(ray * 22.5 - 5.625)}L${at(ray * 22.5 + 5.625)}Z`
}).join('')

/** A five-pointed star, point up, its inner points two fifths of the way out. */
function star(x: number, y: number, radius: number): string {
  return Array.from({ length: 10 }, (_, point) => {
    const angle = (point * 36 - 90) * (Math.PI / 180)
    const reach = point % 2 === 0 ? radius : radius * 0.4
    return `${point === 0 ? 'M' : 'L'}${(x + reach * Math.cos(angle)).toFixed(2)} ${(y + reach * Math.sin(angle)).toFixed(2)}`
  }).join('') + 'Z'
}

/** The canton of the 48-star flag: seven stripes deep and two fifths of the fly, its stars in six rows of eight. */
const STRIPE = FLAG_HEIGHT / 13
const CANTON = { width: 24, height: STRIPE * 7 }
const STARS = Array.from({ length: 48 }, (_, each) => star(((each % 8) + 0.5) * (CANTON.width / 8), (Math.floor(each / 8) + 0.5) * (CANTON.height / 6), 1.25)).join('')

/** The Union Flag as the White Ensign's canton, in a box of its own. */
const UNION = { width: 28, height: 18 }
const SALTIRE = `M0 0L${UNION.width} ${UNION.height}M${UNION.width} 0L0 ${UNION.height}`
const CROSS = `M${UNION.width / 2} 0V${UNION.height}M0 ${UNION.height / 2}H${UNION.width}`

const FIELD = { kind: 'rect', width: FLAG_WIDTH, height: FLAG_HEIGHT, fill: WHITE } as const

/** The flags, each to be cut to its 60 by 40. */
export const FLAG_ART: Record<FlagName, ArtShape[]> = {
  // The Wehrmacht's straight-armed cross, black edged in white on a grey field, standing in for the Kriegsmarine's war
  // ensign of 1938-45, which bore the swastika (`doc/simulation/what-ifs.md`).
  balkenkreuz: [
    { kind: 'rect', width: FLAG_WIDTH, height: FLAG_HEIGHT, fill: '#8a8d8f' },
    { kind: 'rect', x: 18, y: 8, width: 24, height: 24, fill: WHITE },
    { kind: 'rect', x: 26, y: 8, width: 8, height: 24, fill: BLACK },
    { kind: 'rect', x: 18, y: 16, width: 24, height: 8, fill: BLACK },
  ],
  netherlands: [
    FIELD,
    { kind: 'rect', width: FLAG_WIDTH, height: FLAG_HEIGHT / 3, fill: '#ae1c28' },
    { kind: 'rect', y: (FLAG_HEIGHT * 2) / 3, width: FLAG_WIDTH, height: FLAG_HEIGHT / 3, fill: '#21468b' },
  ],
  // Its rays run past the flag's edge, to be cut there.
  risingSun: [
    FIELD,
    { kind: 'path', d: RAYS, fill: RED },
    { kind: 'circle', cx: SUN.x, cy: SUN.y, r: SUN.radius, fill: RED },
  ],
  unitedStates: [
    FIELD,
    ...Array.from({ length: 7 }, (_, stripe): ArtShape => ({ kind: 'rect', y: stripe * 2 * STRIPE, width: FLAG_WIDTH, height: STRIPE, fill: RED })),
    { kind: 'rect', width: CANTON.width, height: CANTON.height, fill: BLUE },
    { kind: 'path', d: STARS, fill: WHITE },
  ],
  whiteEnsign: [
    FIELD,
    { kind: 'clip', x: 0, y: 0, width: UNION.width, height: UNION.height, shapes: [
      { kind: 'rect', width: UNION.width, height: UNION.height, fill: '#1f2d5c' },
      { kind: 'path', d: SALTIRE, stroke: WHITE, strokeWidth: 3.6 },
      { kind: 'path', d: SALTIRE, stroke: RED, strokeWidth: 1.2 },
      { kind: 'path', d: CROSS, stroke: WHITE, strokeWidth: 6 },
      { kind: 'path', d: CROSS, stroke: RED, strokeWidth: 3.6 },
    ] },
    { kind: 'path', d: `M${FLAG_WIDTH / 2 - 2.2} 0h4.4V${FLAG_HEIGHT}h-4.4ZM0 ${FLAG_HEIGHT / 2 - 2.2}H${FLAG_WIDTH}v4.4H0Z`, fill: RED },
  ],
}

/** A sakura's petal, notched at its tip, reaching up from the flower's middle; the five are turned about (20, 20.5). */
const PETAL = 'M20 20.5C14.6 17.4 13.2 11.6 16.9 6.2L20 9.3L23.1 6.2C26.8 11.6 25.4 17.4 20 20.5Z'
const BADGE_FIELD = (fill: string): ArtShape => ({ kind: 'rect', width: BADGE_SIZE, height: BADGE_SIZE, rx: 9, fill })
/** A dark edge just inside the badge, so it stands off the sea and the land alike. */
const BADGE_EDGE: ArtShape = { kind: 'rect', x: 1.5, y: 1.5, width: 37, height: 37, rx: 8, stroke: 'rgba(0, 0, 0, 0.6)', strokeWidth: 3 }

/** The chart's badge for a side's base: Japan's a white sakura on red, the Allies' a white star on dark blue. */
export const BADGE_ART: Record<Side, ArtShape[]> = {
  allies: [BADGE_FIELD(BLUE), { kind: 'path', d: star(20, 21, 15), fill: WHITE }, BADGE_EDGE],
  japan: [
    BADGE_FIELD(RED),
    ...[0, 72, 144, 216, 288].map((angle): ArtShape => ({ kind: 'path', d: PETAL, rotate: { angle, cx: 20, cy: 20.5 }, fill: WHITE })),
    { kind: 'circle', cx: 20, cy: 20.5, r: 2.4, fill: RED },
    BADGE_EDGE,
  ],
}

/** The edge of a flag flown on the chart, heavier than a flag's in a list so it holds against the sea. */
export const CHART_FLAG_EDGE: ArtShape = { kind: 'rect', x: 1.5, y: 1.5, width: FLAG_WIDTH - 3, height: FLAG_HEIGHT - 3, stroke: 'rgba(0, 0, 0, 0.6)', strokeWidth: 3 }

/** A path's outline, made once. */
const paths = new Map<string, Path2D>()

function pathOf(d: string): Path2D {
  let path = paths.get(d)
  if (!path) {
    path = new Path2D(d)
    paths.set(d, path)
  }
  return path
}

function paint(context: CanvasRenderingContext2D, shape: Paint, outline: () => void, path?: Path2D): void {
  if (shape.fill) {
    context.fillStyle = shape.fill
    if (path) context.fill(path)
    else {
      context.beginPath()
      outline()
      context.fill()
    }
  }
  if (shape.stroke) {
    context.strokeStyle = shape.stroke
    context.lineWidth = shape.strokeWidth ?? 1
    if (path) context.stroke(path)
    else {
      context.beginPath()
      outline()
      context.stroke()
    }
  }
}

/** Draws a drawing on a canvas, its units already scaled and placed by the context's transform. */
export function drawArt(context: CanvasRenderingContext2D, shapes: readonly ArtShape[]): void {
  for (const shape of shapes) {
    switch (shape.kind) {
      case 'circle':
        paint(context, shape, () => context.arc(shape.cx, shape.cy, shape.r, 0, Math.PI * 2))
        break
      case 'clip':
        context.save()
        context.beginPath()
        context.rect(shape.x, shape.y, shape.width, shape.height)
        context.clip()
        drawArt(context, shape.shapes)
        context.restore()
        break
      case 'path':
        if (shape.rotate) {
          context.save()
          context.translate(shape.rotate.cx, shape.rotate.cy)
          context.rotate((shape.rotate.angle * Math.PI) / 180)
          context.translate(-shape.rotate.cx, -shape.rotate.cy)
          paint(context, shape, () => undefined, pathOf(shape.d))
          context.restore()
        } else {
          paint(context, shape, () => undefined, pathOf(shape.d))
        }
        break
      case 'rect':
        paint(context, shape, () => context.roundRect(shape.x ?? 0, shape.y ?? 0, shape.width, shape.height, shape.rx ?? 0))
        break
    }
  }
}
