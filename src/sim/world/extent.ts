/**
 * The chart's extent: 60°E to 110°W across the date line, 70°N to 60°S. "Chart longitude" runs 60 to 250 without a
 * break, so the date line is not a seam: a longitude west of Greenwich has 360 added.
 */
export const CHART_WEST = 60
export const CHART_EAST = 250
export const CHART_NORTH = 70
export const CHART_SOUTH = -60

export function chartLon(lon: number): number {
  return lon < 0 ? lon + 360 : lon
}

export function fromChartLon(lon: number): number {
  return lon > 180 ? lon - 360 : lon
}

export function inChart(lat: number, lon: number): boolean {
  const x = chartLon(lon)
  return x >= CHART_WEST && x <= CHART_EAST && lat >= CHART_SOUTH && lat <= CHART_NORTH
}
