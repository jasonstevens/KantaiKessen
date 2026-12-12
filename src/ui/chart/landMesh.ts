import type { LandPiece } from './land.ts'
import { chartY } from './projection.ts'

/**
 * A piece of land as the graphics card draws it (`globeGl.ts`): its polygons as triangles, for its shape to be laid
 * down in the chart's own Mercator, and its coastlines as segments, for the coast to be drawn on the sphere. Every
 * point is kept relative to the piece's middle, so it stays precise in 32-bit floats close in.
 */
export interface LandMesh {
  /** A number of its own, to name what a picture of the land was drawn from. */
  serial: number
  /** The piece's middle: chart longitude, latitude and Mercator ordinate (`chartY`), in degrees. */
  origin: { lon: number; lat: number; mercatorY: number }
  /** The box its polygons fill, in chart longitude and Mercator degrees. */
  box: { west: number; east: number; top: number; bottom: number }
  /**
   * Fans of triangles round each ring's first point, two floats a corner: longitude and Mercator ordinate from the
   * origin. Filled by their winding, they are the polygons as a canvas fills them.
   */
  fill: Float32Array
  /** The coast's segments, four floats each: longitude and latitude from the origin at each end. */
  coast: Float32Array
}

const meshes = new WeakMap<LandPiece, LandMesh>()
let serials = 0

export function landMesh(piece: LandPiece): LandMesh {
  const kept = meshes.get(piece)
  if (kept) return kept
  const box = { west: Infinity, east: -Infinity, top: Infinity, bottom: -Infinity }
  let corners = 0
  for (const polygon of piece.fill.coordinates) {
    for (const ring of polygon) {
      corners += Math.max(0, ring.length - 2) * 3
      for (const [lon, lat] of ring as [number, number][]) {
        const y = chartY(lat)
        box.west = Math.min(box.west, lon)
        box.east = Math.max(box.east, lon)
        box.top = Math.min(box.top, y)
        box.bottom = Math.max(box.bottom, y)
      }
    }
  }
  const lonMiddle = Number.isFinite(box.west) ? (box.west + box.east) / 2 : 0
  const yMiddle = Number.isFinite(box.top) ? (box.top + box.bottom) / 2 : 0
  const origin = { lon: lonMiddle, lat: (2 * Math.atan(Math.exp(-yMiddle * (Math.PI / 180))) - Math.PI / 2) / (Math.PI / 180), mercatorY: yMiddle }
  const fill = new Float32Array(corners * 2)
  let at = 0
  for (const polygon of piece.fill.coordinates) {
    for (const ring of polygon) {
      const first = ring[0] as [number, number] | undefined
      if (!first) continue
      const firstY = chartY(first[1]) - yMiddle
      for (let index = 1; index + 1 < ring.length; index++) {
        const [lon1, lat1] = ring[index] as [number, number]
        const [lon2, lat2] = ring[index + 1] as [number, number]
        fill[at++] = first[0] - lonMiddle
        fill[at++] = firstY
        fill[at++] = lon1 - lonMiddle
        fill[at++] = chartY(lat1) - yMiddle
        fill[at++] = lon2 - lonMiddle
        fill[at++] = chartY(lat2) - yMiddle
      }
    }
  }
  let segments = 0
  for (const line of piece.coast.coordinates) segments += Math.max(0, line.length - 1)
  const coast = new Float32Array(segments * 4)
  at = 0
  for (const line of piece.coast.coordinates) {
    for (let index = 0; index + 1 < line.length; index++) {
      const [lon1, lat1] = line[index] as [number, number]
      const [lon2, lat2] = line[index + 1] as [number, number]
      coast[at++] = lon1 - origin.lon
      coast[at++] = lat1 - origin.lat
      coast[at++] = lon2 - origin.lon
      coast[at++] = lat2 - origin.lat
    }
  }
  const made = { serial: ++serials, origin, box, fill, coast }
  meshes.set(piece, made)
  return made
}
