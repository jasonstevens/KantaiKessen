/** The lengths of arc a scale bar can show, in degrees, longest first: whole degrees, then minutes, then seconds. */
const ARCS: readonly number[] = [
  20, 10, 5, 2, 1,
  30 / 60, 20 / 60, 10 / 60, 5 / 60, 2 / 60, 1 / 60,
  30 / 3600, 20 / 3600, 10 / 3600, 5 / 3600, 2 / 3600, 1 / 3600,
]

/** A degree of arc on the Earth's surface in metres: sixty nautical miles of 1,852 m. */
const METRES_PER_DEGREE = 60 * 1852

export interface ScaleBar {
  /** The bar's length on screen. */
  pixels: number
  /** Its length as arc: "5°", "30′", "10″". */
  arc: string
  /** Its length over the ground: "556 km", "1.9 km", "310 m". */
  distance: string
  /** The same in nautical miles, one to a minute of arc: "300 nmi", "0.5 nmi". */
  nauticalMiles: string
  /** How far along the bar one kilometre is, where the bar is a few kilometres long and so has room to mark it. */
  kilometrePixels: number | undefined
}

/** A kilometre is marked on the bar where it is at least this far from the bar's start and from its end. */
const KILOMETRE_MARK_ROOM = 24

function formatNauticalMiles(miles: number): string {
  if (miles >= 0.999) return `${Math.round(miles).toLocaleString('en-GB')} nmi`
  return `${Number(miles.toFixed(miles < 0.1 ? 3 : 2))} nmi`
}

function formatArc(degrees: number): string {
  if (degrees >= 1) return `${degrees}°`
  const minutes = degrees * 60
  if (minutes >= 0.999) return `${Math.round(minutes)}′`
  return `${Math.round(minutes * 60)}″`
}

function formatDistance(metres: number): string {
  if (metres < 1000) return `${Math.round(metres / 10) * 10} m`
  const km = metres / 1000
  return `${km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString('en-GB')} km`
}

/**
 * The scale bar for a chart drawn at a number of pixels to a degree of arc: the longest round length of arc no
 * wider than `maxPixels`.
 */
export function scaleBar(pixelsPerDegree: number, maxPixels: number): ScaleBar {
  const degrees = ARCS.find(arc => arc * pixelsPerDegree <= maxPixels) ?? (ARCS.at(-1) as number)
  const pixels = degrees * pixelsPerDegree
  const kilometre = (1000 / METRES_PER_DEGREE) * pixelsPerDegree
  return {
    pixels,
    arc: formatArc(degrees),
    distance: formatDistance(degrees * METRES_PER_DEGREE),
    nauticalMiles: formatNauticalMiles(degrees * 60),
    kilometrePixels: kilometre >= KILOMETRE_MARK_ROOM && pixels - kilometre >= KILOMETRE_MARK_ROOM ? kilometre : undefined,
  }
}

/**
 * The zoom as a number to quote: pixels to a degree at the centre of the chart, the unit every zoom threshold in the
 * code is in (`BATTLE_SCALE`, `NIGHT_SCALE`), to three figures.
 */
export function formatZoom(scale: number): string {
  return Number(scale.toPrecision(3)).toLocaleString('en-GB', { maximumFractionDigits: 2 })
}
