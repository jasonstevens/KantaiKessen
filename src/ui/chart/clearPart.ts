import type { Size } from './projection.ts'

/**
 * What of the chart is in sight round the panels that lie over it (`doc/interface.md`, "The panels after the
 * playing"): where a place asked for is put, and whether it can be seen where it is.
 */

/** A part of the canvas, in its own pixels. */
export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

/** What lies over the chart: the forces list down its left, and the boxes on it. */
export interface Covers {
  /** How much of its left edge the open forces list lies over. */
  list: number
  /** The panel at its right, if one is open. */
  panel?: Box | undefined
  /** What stands on its foot: a sheet, the message log. */
  foot: readonly Box[]
  /** The alerts, which come and go: a place under them is hidden, but the chart is not centred clear of them. */
  alerts?: Box | undefined
}

/** The chart's own buttons, across its top. */
const TOOLBAR = 56
/** A place nearer the edge of what is in sight than this counts as hidden. */
const EDGE = 30
/** Less room than this and the panel is let lie over the place, sooner than put it in a slit. */
const LEAST = { width: 240, height: 160 }

/** The part of the canvas nothing lies over, as one box. */
export function clearPart(size: Size, covers: Covers): Box {
  const left = covers.list
  const right = Math.min(size.width, covers.panel?.left ?? size.width)
  const bottom = Math.min(size.height, ...covers.foot.map(box => box.top))
  return {
    left: right - left < LEAST.width ? 0 : left,
    top: TOOLBAR,
    right: right - left < LEAST.width ? size.width : right,
    bottom: bottom - TOOLBAR < LEAST.height ? size.height : bottom,
  }
}

/** The middle of a box. */
export const middleOf = (box: Box): { x: number; y: number } => ({ x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 })

/** Whether a point on the canvas can be seen, clear of its edges and of everything that lies over it. */
export function inSight(point: { x: number; y: number } | undefined, size: Size, covers: Covers): boolean {
  if (!point) return false
  if (point.x < covers.list + EDGE || point.x > size.width - EDGE || point.y < TOOLBAR || point.y > size.height - EDGE) return false
  return ![covers.panel, covers.alerts, ...covers.foot].some(box => box && point.x > box.left - EDGE && point.x < box.right + EDGE && point.y > box.top - EDGE && point.y < box.bottom + EDGE)
}

/** What lies over a chart's canvas now, as the page has it. */
export function coversOver(canvas: HTMLElement): Covers {
  const origin = canvas.getBoundingClientRect()
  const main = canvas.closest('.main')
  const boxOf = (element: Element | null | undefined): Box | undefined => {
    if (!element) return undefined
    const { left, top, right, bottom } = element.getBoundingClientRect()
    return right > left && bottom > top ? { left: left - origin.left, top: top - origin.top, right: right - origin.left, bottom: bottom - origin.top } : undefined
  }
  return {
    list: Number.parseFloat(getComputedStyle(canvas).getPropertyValue('--forces-over')) || 0,
    panel: boxOf(main?.querySelector('.panel.framed')),
    foot: [boxOf(main?.querySelector('.sheet')), boxOf(main?.parentElement?.querySelector('.log-drawer'))].filter(box => box !== undefined),
    alerts: boxOf(main?.querySelector('.alerts')),
  }
}
