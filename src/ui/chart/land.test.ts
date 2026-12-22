import { readFileSync } from 'node:fs'
import { geoArea } from 'd3-geo'
import { expect, it } from 'vitest'
import { toPiece } from './land.ts'

const shapes = JSON.parse(readFileSync('public/world/land.json', 'utf8')) as Parameters<typeof toPiece>[0]

it('no island of the whole chart is turned inside out, which would fill the sea on the flat chart', () => {
  const insideOut = toPiece(shapes).fill.coordinates.filter(coordinates => geoArea({ type: 'Polygon', coordinates }) > 2 * Math.PI)
  expect(insideOut).toEqual([])
})

it('a sliver rounding has turned over is turned back, and a lake keeps its own way round', () => {
  const [west, east, north] = [[10, 0], [12, 0], [11, 2]].map(point => point as [number, number]) as [[number, number], [number, number], [number, number]]
  const island = [west[0], west[1], east[0], east[1], north[0], north[1]]
  const lake = [10.8, 0.5, 11.2, 0.5, 11, 1]
  const [outer, inner] = toPiece({ polygons: [[island, lake]], coastlines: [] }).fill.coordinates[0]!
  expect(outer).toEqual([west, north, east, west])
  expect(inner).toEqual([[10.8, 0.5], [11.2, 0.5], [11, 1], [10.8, 0.5]])
})
