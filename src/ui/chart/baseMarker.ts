import type { Side } from '../../sim/unit/taskForce.ts'
import type { BaseView } from '../../sim/view.ts'
import { NAVY_FLAGS, SIDE_FLAGS } from '../symbols/Flag.tsx'
import { type ArtShape, BADGE_ART, BADGE_SIZE, CHART_FLAG_EDGE, FLAG_ART, FLAG_HEIGHT, FLAG_WIDTH, type FlagName } from '../symbols/flagArt.ts'
import { type ChartView, zoomOverOpening } from './projection.ts'

/**
 * A base's marker on the chart: a fleet base flies its navy's flag, every other base has its side's badge. Each is
 * its size at the chart's opening zoom, and grows as the chart closes in (`markerGrowth`).
 */
const FLAG_WIDE = 21
const BADGE_WIDE: Record<Exclude<BaseView['port'], 'fleetBase'>, number> = {
  anchorage: 10,
  harbour: 12,
}
/** An anchorage's badge is drawn a little faint, as the least of the places. */
const ANCHORAGE_OPACITY = 0.75

/** The flags as flown on the chart, with a heavier edge than in a list so they hold against the sea. */
const CHART_FLAGS: Record<FlagName, readonly ArtShape[]> = {
  balkenkreuz: [...FLAG_ART.balkenkreuz, CHART_FLAG_EDGE],
  netherlands: [...FLAG_ART.netherlands, CHART_FLAG_EDGE],
  risingSun: [...FLAG_ART.risingSun, CHART_FLAG_EDGE],
  unitedStates: [...FLAG_ART.unitedStates, CHART_FLAG_EDGE],
  whiteEnsign: [...FLAG_ART.whiteEnsign, CHART_FLAG_EDGE],
}

/** How much a marker grows, at most: twice its opening size. */
const MOST_GROWTH = 2
/** How quickly it gets there: 1.6 times at 1.8 times the opening zoom, about 1.8 at three times. */
const GROWTH_RATE = 1.875

/** How many times its opening size a marker is drawn at a zoom: never smaller, easing up towards twice. */
export function markerGrowth(zoom: number): number {
  if (zoom <= 1) return 1
  return MOST_GROWTH - (MOST_GROWTH - 1) / (1 + GROWTH_RATE * (zoom - 1))
}

export interface BaseMarker {
  /** The flag it flies, or the side whose badge it is. */
  name: FlagName | Side
  /** Its size on the canvas, in pixels, centred on the base. */
  width: number
  height: number
  opacity: number
  /** A flag is square-cornered; a badge's corners are rounded, by this many pixels. */
  corner: number
  /** What to draw, in its own units, and how many of them to a pixel. */
  art: readonly ArtShape[]
  units: number
  /** A flag, cut to its box: its rays and stripes run past it. */
  flag: boolean
}

export function baseMarker(view: ChartView, base: Pick<BaseView, 'navy' | 'port' | 'side'>): BaseMarker {
  const growth = markerGrowth(zoomOverOpening(view))
  if (base.port === 'fleetBase') {
    const width = FLAG_WIDE * growth
    const name = base.navy === undefined ? SIDE_FLAGS[base.side] : NAVY_FLAGS[base.navy]
    return { name, width, height: (width * FLAG_HEIGHT) / FLAG_WIDTH, opacity: 1, corner: 0, art: CHART_FLAGS[name], units: FLAG_WIDTH / width, flag: true }
  }
  const width = BADGE_WIDE[base.port] * growth
  return { name: base.side, width, height: width, opacity: base.port === 'anchorage' ? ANCHORAGE_OPACITY : 1, corner: (width * 9) / BADGE_SIZE, art: BADGE_ART[base.side], units: BADGE_SIZE / width, flag: false }
}

/** The lines drawn round a marker: white where the viewing side has ships there, yellow round the selection. */
export interface MarkerOutline {
  kind: 'inPort' | 'selected'
  /** How far outside the marker's edge the line is drawn, in pixels. */
  gap: number
}

const IN_PORT_GAP = 1.5
const SELECTED_GAP = 4
/** How wide the lines round a marker are drawn, in pixels. */
export const OUTLINE_WIDTH = 1.5
/** The room between the outermost line that can be drawn round a marker and its base's name, in pixels. */
const NAME_GAP = 3

/** The lines round a base's marker, innermost first. */
export function markerOutlines(base: Pick<BaseView, 'ships'>, selected: boolean): MarkerOutline[] {
  return [...(base.ships.length > 0 ? [{ kind: 'inPort' as const, gap: IN_PORT_GAP }] : []), ...(selected ? [{ kind: 'selected' as const, gap: SELECTED_GAP }] : [])]
}

/**
 * How far right of a base's centre its name starts, in pixels. Always clear of the selection's ring, the outermost
 * line that can be drawn round a marker, so the name doesn't move when the base is selected or ships come and go.
 */
export function baseNameOffset(marker: Pick<BaseMarker, 'width'>): number {
  return marker.width / 2 + SELECTED_GAP + OUTLINE_WIDTH / 2 + NAME_GAP
}

/** How far beyond a marker's edge a click still picks its base, in pixels. */
const PICK_SLACK = 2

/** How far a point is from a base's marker centred at (x, y), or undefined if it is not on it. */
export function markerDistance(marker: Pick<BaseMarker, 'height' | 'width'>, x: number, y: number, pointerX: number, pointerY: number): number | undefined {
  if (Math.abs(pointerX - x) > marker.width / 2 + PICK_SLACK || Math.abs(pointerY - y) > marker.height / 2 + PICK_SLACK) return undefined
  return Math.hypot(pointerX - x, pointerY - y)
}
