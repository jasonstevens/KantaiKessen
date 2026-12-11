import type { Side } from '../../sim/unit/taskForce.ts'

/**
 * The staff mark on the chart's canvas, beside the name of a task force the staff runs: the same drawing as
 * `symbols/StaffMark.tsx`, whose colours and shapes these are, in its space of 24 by 24.
 */
const CLOTH = '#232a35'
const GOLD = '#d9a441'
const BRIGHT = '#f3d089'
const SILVER = '#e3e7ea'
const STAR = 'M12 0.8L13.3 4.2L17 4.3L14.1 6.6L15.1 10.2L12 8.1L8.9 10.2L9.9 6.6L7 4.3L10.7 4.2Z'
const RINGS = 'M1 12.8H23V15.4H1ZM1 16.6H23V19.2H1ZM1 20.4H23V22.5H1Z'
const STRIPES = 'M1 6.5H23V11.3H1ZM1 12.7H23V17.5H1Z'

/** Draws the mark with its top left corner at a place, so many pixels square. */
export function drawStaffMark(context: CanvasRenderingContext2D, side: Side, x: number, y: number, size: number): void {
  context.save()
  context.translate(x, y)
  context.scale(size / 24, size / 24)
  context.beginPath()
  context.roundRect(0.5, 0.5, 23, 23, 3)
  context.fillStyle = CLOTH
  context.fill()
  context.lineWidth = 1.4
  context.strokeStyle = GOLD
  context.stroke()
  context.fillStyle = GOLD
  context.fill(new Path2D(side === 'japan' ? STRIPES : RINGS))
  if (side === 'japan') {
    context.fillStyle = SILVER
    for (const centre of [7.5, 16.5]) {
      for (let petal = 0; petal < 5; petal++) {
        const angle = ((petal * 72 - 90) * Math.PI) / 180
        context.beginPath()
        context.arc(centre + Math.cos(angle) * 2.4, 12 + Math.sin(angle) * 2.4, 2, 0, Math.PI * 2)
        context.fill()
      }
    }
  } else {
    context.fillStyle = BRIGHT
    context.fill(new Path2D(STAR))
  }
  context.restore()
}
