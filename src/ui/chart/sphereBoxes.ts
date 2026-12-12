import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST, chartLon } from '../../sim/world/extent.ts'
import { type ChartView, latFromChartY, placement, projector, unproject, visibleArc } from './projection.ts'

/**
 * Where on the canvas the pictures laid on the sphere (`globeGl.ts`) can fall, so each is drawn only over its part of
 * the canvas.
 */
export interface CanvasBox {
  left: number
  top: number
  right: number
  bottom: number
}

const RADIANS = Math.PI / 180
/** A box on the canvas is found from this many points along each edge of what it holds, and widened by a little more. */
const EDGE_POINTS = 9
const BOX_MARGIN = 2

/** The square round the globe on the canvas, which nothing on it falls outside. */
export function globeBox(view: ChartView): CanvasBox {
  const radius = placement(view).k
  const x = view.size.width / 2
  const y = view.size.height / 2
  return { left: x - radius - BOX_MARGIN, top: y - radius - BOX_MARGIN, right: x + radius + BOX_MARGIN, bottom: y + radius + BOX_MARGIN }
}

/** The box of chart longitude and latitude the sphere shows: on the globe, and mid-morph also as much as Mercator would. */
export function sphereBounds(view: ChartView): { west: number; east: number; south: number; north: number } {
  const arc = visibleArc(view)
  const lon0 = chartLon(view.camera.lon)
  // Its reach in latitude, and in longitude widened by how far from the equator it gets.
  const lonReach = arc / Math.max(0.1, Math.cos(Math.min(85, Math.abs(view.camera.lat) + arc) * RADIANS))
  const bounds = { west: lon0 - lonReach, east: lon0 + lonReach, south: view.camera.lat - arc, north: view.camera.lat + arc }
  if (view.blend < 1) {
    const flat = { ...view, blend: 0 }
    for (const [x, y] of [[0, 0], [view.size.width, view.size.height]] as const) {
      const corner = unproject(flat, x, y)
      if (!corner) continue
      bounds.west = Math.min(bounds.west, chartLon(corner.lon))
      bounds.east = Math.max(bounds.east, chartLon(corner.lon))
      bounds.south = Math.min(bounds.south, corner.lat)
      bounds.north = Math.max(bounds.north, corner.lat)
    }
  }
  return { west: Math.max(CHART_WEST, bounds.west), east: Math.min(CHART_EAST, bounds.east), south: Math.max(CHART_SOUTH, bounds.south), north: Math.min(CHART_NORTH, bounds.north) }
}

/**
 * Where a box of chart longitude and Mercator degrees falls on the canvas, from points along its edges: 'none' if
 * none of it is in front or on the canvas, undefined (all of the canvas) if it reaches over the horizon.
 */
export function boxOnCanvas(view: ChartView, project: ReturnType<typeof projector>, west: number, top: number, side: number): CanvasBox | 'none' | undefined {
  let left = Infinity
  let right = -Infinity
  let up = Infinity
  let down = -Infinity
  let seen = 0
  let hidden = 0
  for (let at = 0; at < EDGE_POINTS; at++) {
    const along = (at / (EDGE_POINTS - 1)) * side
    for (const [lon, y] of [[west + along, top], [west + along, top + side], [west, top + along], [west + side, top + along]] as const) {
      const point = project(lon, latFromChartY(y))
      if (!point) {
        hidden++
        continue
      }
      seen++
      left = Math.min(left, point.x)
      right = Math.max(right, point.x)
      up = Math.min(up, point.y)
      down = Math.max(down, point.y)
    }
  }
  if (seen === 0) return 'none'
  if (hidden > 0) return undefined
  // Widened for the curve of its edges between the points.
  const margin = BOX_MARGIN + 0.02 * Math.max(right - left, down - up)
  if (right + margin < 0 || down + margin < 0 || left - margin > view.size.width || up - margin > view.size.height) return 'none'
  return { left: left - margin, top: up - margin, right: right + margin, bottom: down + margin }
}
