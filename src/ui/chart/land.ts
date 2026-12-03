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
