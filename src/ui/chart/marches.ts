import type { GeoPath } from 'd3-geo'
import type { MarchView, RoadView } from '../../sim/marchView.ts'
import { chartLon } from '../../sim/world/extent.ts'
import type { Position } from '../../sim/world/geometry.ts'
import type { LayerName } from './layerDraw.ts'
import { type ChartView, project } from './projection.ts'

/** The roads between bases and the armies on them (`doc/interface.md`, "By land"). */

/** Roads are drawn from this many pixels to a degree, where harbours are named; further out they would be a smudge. */
const ROADS_SCALE = 14
const COLOURS = { road: 'rgba(236, 214, 160, 0.85)', under: 'rgba(16, 20, 26, 0.55)', blown: '#ff8a5c', own: '#ffffff', ownFill: '#1f5a80', enemy: '#ff8f7a', enemyFill: '#7a2a1f', selected: '#ffdc5e' }

/** The roads: a thin line each, dashed where it is a foot track, stopping short of the water at a crossing, with a cross where its bridges are blown. */
export function drawRoads(context: CanvasRenderingContext2D, view: ChartView, path: GeoPath, roads: readonly RoadView[]): void {
  if (view.camera.scale < ROADS_SCALE) return
  const line = (points: readonly Position[]) => ({ type: 'LineString' as const, coordinates: points.map(each => [chartLon(each.lon), each.lat]) })
  context.save()
  context.lineCap = 'round'
  context.lineJoin = 'round'
  // A dark line under the light one, so that it shows on pale land and dark alike.
  for (const [width, colour] of [[3, COLOURS.under], [1.3, COLOURS.road]] as const) {
    context.lineWidth = width
    context.strokeStyle = colour
    for (const track of [false, true]) {
      context.setLineDash(track ? [3, 5] : [])
      context.beginPath()
      for (const road of roads) for (const piece of road.pieces) if (piece.track === track) path(line(piece.path))
      context.stroke()
    }
  }
  context.setLineDash([])
  for (const { blownAt } of roads) {
    const at = blownAt && project(view, blownAt)
    if (!at) continue
    for (const [width, colour] of [[4, COLOURS.under], [2, COLOURS.blown]] as const) {
      context.lineWidth = width
      context.strokeStyle = colour
      context.beginPath()
      context.moveTo(at.x - 4, at.y - 4)
      context.lineTo(at.x + 4, at.y + 4)
      context.moveTo(at.x + 4, at.y - 4)
      context.lineTo(at.x - 4, at.y + 4)
      context.stroke()
    }
  }
  context.restore()
}

const HALF_WIDTH = 9
const HALF_HEIGHT = 6

/** An army on the road: a box crossed corner to corner, the staff map's sign for foot soldiers, in its side's colour, with its men. */
export function drawMarch(context: CanvasRenderingContext2D, view: ChartView, march: MarchView, selected: boolean, names: LayerName[]): void {
  const at = project(view, march.position)
  if (!at) return
  const { x, y } = at
  context.save()
  context.lineWidth = 1.6
  context.fillStyle = march.own ? COLOURS.ownFill : COLOURS.enemyFill
  context.strokeStyle = selected ? COLOURS.selected : march.own ? COLOURS.own : COLOURS.enemy
  context.beginPath()
  context.rect(x - HALF_WIDTH, y - HALF_HEIGHT, HALF_WIDTH * 2, HALF_HEIGHT * 2)
  context.fill()
  context.moveTo(x - HALF_WIDTH, y - HALF_HEIGHT)
  context.lineTo(x + HALF_WIDTH, y + HALF_HEIGHT)
  context.moveTo(x + HALF_WIDTH, y - HALF_HEIGHT)
  context.lineTo(x - HALF_WIDTH, y + HALF_HEIGHT)
  context.stroke()
  if (selected) {
    context.lineWidth = 1
    context.strokeRect(x - HALF_WIDTH - 4, y - HALF_HEIGHT - 4, (HALF_WIDTH + 4) * 2, (HALF_HEIGHT + 4) * 2)
  }
  context.restore()
  names.push({ text: march.own ? `${(march.men ?? 0).toLocaleString('en-GB')} men` : 'Enemy army', x: x + HALF_WIDTH + 6, y: y + 4, font: '600 11px system-ui, sans-serif', rank: selected ? 0 : 1.5, ...(!march.own && { colour: COLOURS.enemy }) })
}
