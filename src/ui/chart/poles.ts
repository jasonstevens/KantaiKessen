import { CHART_NORTH, CHART_SOUTH } from '../../sim/world/extent.ts'

/**
 * The globe's polar caps: scenery from the chart's north and south limits to the poles, all the way round, made by
 * `scripts/buildPoles.ts`. Nothing sails there, and the flat chart never shows them. Each is a picture in a polar
 * azimuthal equidistant projection centred on its pole: a pixel's distance from the middle is its distance from the
 * pole, `radius` degrees at the picture's edge, and Greenwich runs from the middle down the picture.
 */
export interface PoleCap {
  /** 1 for the north, -1 for the south. */
  sign: 1 | -1
  /** The chart's limit the cap starts at. */
  limit: number
  /** Degrees from the pole to the picture's edge: a degree past the limit, for the picture to be read smoothly there. */
  radius: number
  file: string
}

export const POLE_CAPS: readonly PoleCap[] = [
  { sign: 1, limit: CHART_NORTH, radius: 90 - CHART_NORTH + 1, file: 'north.webp' },
  { sign: -1, limit: CHART_SOUTH, radius: 90 + CHART_SOUTH + 1, file: 'south.webp' },
]

/** Where a place falls on its cap's picture, from 0 to 1 across and down. */
export function onCap(cap: PoleCap, lat: number, lon: number): { x: number; y: number } {
  const reach = (90 - cap.sign * lat) / cap.radius
  const angle = lon * (Math.PI / 180)
  return { x: 0.5 + 0.5 * reach * Math.sin(angle), y: 0.5 + 0.5 * cap.sign * reach * Math.cos(angle) }
}
