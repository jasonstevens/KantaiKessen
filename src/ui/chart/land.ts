import type { MultiLineString, MultiPolygon } from 'geojson'
import { CHART_NORTH, CHART_WEST } from '../../sim/world/extent.ts'

interface LandShapes {
  polygons: number[][][]
  coastlines: number[][]
}

interface FineLandFile {
  tileDegrees: number
  tiles: Record<string, LandShapes>
}

/** A piece of land as GeoJSON in chart longitude: its polygons to fill and its coastlines to draw. */
export interface LandPiece {
  fill: MultiPolygon
  coast: MultiLineString
}

/** A tile of the 1:10m land, with the position of its middle so only tiles in view are drawn. */
export interface LandTile extends LandPiece {
  centre: [number, number]
}

export interface Land {
  /** The whole chart at 1:50m. */
  coarse: LandPiece | undefined
  /** The chart at 1:10m in tiles; undefined until it has loaded. */
  fine: LandTile[] | undefined
}

function points(flat: number[], close: boolean): [number, number][] {
  const list: [number, number][] = []
  for (let index = 0; index + 1 < flat.length; index += 2) list.push([flat[index] as number, flat[index + 1] as number])
  if (close && list[0]) list.push(list[0])
  return list
}

function toPiece(shapes: LandShapes): LandPiece {
  return {
    fill: { type: 'MultiPolygon', coordinates: shapes.polygons.map(rings => rings.map(ring => points(ring, true))) },
    coast: { type: 'MultiLineString', coordinates: shapes.coastlines.map(line => points(line, false)) },
  }
}

export async function loadCoarseLand(): Promise<LandPiece> {
  const response = await fetch(`${import.meta.env.BASE_URL}world/land.json`)
  return toPiece(await response.json() as LandShapes)
}

export async function loadFineLand(): Promise<LandTile[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}world/land-10m.json`)
  const file = await response.json() as FineLandFile
  return Object.entries(file.tiles).map(([key, shapes]) => {
    const [col, row] = key.split('-').map(Number) as [number, number]
    const centre: [number, number] = [CHART_WEST + (col + 0.5) * file.tileDegrees, CHART_NORTH - (row + 0.5) * file.tileDegrees]
    return { ...toPiece(shapes), centre }
  })
}

function inRing(ring: readonly (readonly number[])[], lon: number, lat: number): boolean {
  let inside = false
  for (let index = 0, last = ring.length - 1; index < ring.length; last = index++) {
    const [x1, y1] = ring[index] as [number, number]
    const [x2, y2] = ring[last] as [number, number]
    if (y1 > lat !== y2 > lat && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) inside = !inside
  }
  return inside
}

function inPiece(piece: LandPiece, lon: number, lat: number): boolean {
  return piece.fill.coordinates.some(rings => rings[0] !== undefined && inRing(rings[0], lon, lat) && !rings.slice(1).some(hole => inRing(hole, lon, lat)))
}

/** Whether a place, in chart longitude, is on the land as the chart draws it close in: the 1:10m land once it has loaded, else the 1:50m. */
export function isDrawnLand(land: Land, lon: number, lat: number): boolean {
  if (land.fine) return land.fine.some(tile => Math.abs(tile.centre[0] - lon) <= 12 && Math.abs(tile.centre[1] - lat) <= 12 && inPiece(tile, lon, lat))
  return land.coarse ? inPiece(land.coarse, lon, lat) : false
}
