import type { ShipType } from '../../sim/data/schema.ts'
import type { PlacedShips } from '../../sim/staffView.ts'
import type { BaseView } from '../../sim/view.ts'
import { type BaseMarker, OUTLINE_WIDTH } from './baseMarker.ts'

/** What the staff has made of the harbours, drawn at their markers: a ring where it places heavy ships, an eye where the enemy has looked. */

/** How surely the staff has ships at a base: `seen` by a contact or a look, `heard` by signals, `listed` for want of anything better. */
export type PlacedGround = 'heard' | 'listed' | 'seen'

export interface PlacedMark {
  ground: PlacedGround
  /** When they were seen, where they were. */
  asOf?: number
  /** Carriers or battleships are among them: these are marked however far out the chart is. */
  capital: boolean
}

/** From this many pixels to a degree every placement is marked. */
export const ALL_PLACED_SCALE = 24
/** An age is written beside a ring once it is this old. */
export const AGED_SECONDS = 24 * 3600
const CAPITAL: readonly ShipType[] = ['battlecruiser', 'battleship', 'fleetCarrier', 'lightCarrier']
const GROUND: Record<PlacedShips['from'], PlacedGround> = { contact: 'seen', lastSeen: 'seen', list: 'listed', look: 'seen', signals: 'heard' }
const SUREST: readonly PlacedGround[] = ['seen', 'heard', 'listed']

/** The mark for a base, by what the staff places there: of several grounds the surest, and of those the latest. */
export function placedMark(places: readonly PlacedShips[], baseId: string): PlacedMark | undefined {
  const here = places.filter(place => place.baseId === baseId)
  const ground = SUREST.find(each => here.some(place => GROUND[place.from] === each))
  if (!ground) return undefined
  const seen = ground === 'seen' ? Math.max(...here.flatMap(place => (GROUND[place.from] === 'seen' && place.asOf !== undefined ? [place.asOf] : []))) : -Infinity
  return { ground, ...(seen > -Infinity && { asOf: seen }), capital: here.some(place => CAPITAL.some(type => (place.types[type] ?? 0) >= 0.5)) }
}

const RING: Record<PlacedGround, number[]> = { heard: [5, 3], listed: [2, 3], seen: [] }
const RING_GAP = 3
/** A look's count makes its base flash for this long of the war. */
const FLASH_SECONDS = 1200

export const placedRadius = (marker: Pick<BaseMarker, 'height' | 'width'>): number => Math.hypot(marker.width, marker.height) / 2 + RING_GAP

export function drawPlacedRing(context: CanvasRenderingContext2D, marker: BaseMarker, x: number, y: number, mark: PlacedMark, colour: string, halo: string): void {
  context.beginPath()
  context.arc(x, y, placedRadius(marker), 0, Math.PI * 2)
  // A dark line under it, so that it holds against land and cloud.
  context.lineWidth = OUTLINE_WIDTH + 2
  context.strokeStyle = halo
  context.stroke()
  context.lineWidth = OUTLINE_WIDTH
  context.strokeStyle = colour
  context.setLineDash(RING[mark.ground])
  context.stroke()
  context.setLineDash([])
}

/** The base an aircraft has just looked into: a ring that opens out once from it as its crew's count comes in. */
export function drawLookFlash(context: CanvasRenderingContext2D, base: BaseView, marker: BaseMarker, x: number, y: number, time: number, colour: string): void {
  const look = base.believed.looks?.[0]
  const age = look ? (time - look.time) / FLASH_SECONDS : 1
  if (age < 0 || age >= 1) return
  context.globalAlpha = 1 - age
  context.lineWidth = 3
  context.strokeStyle = colour
  context.beginPath()
  context.arc(x, y, placedRadius(marker) + 4 + age * 26, 0, Math.PI * 2)
  context.stroke()
  context.globalAlpha = 1
}

const EYE_WIDTH = 13
/** A small eye to the left of a base of the side's own that the enemy has looked at. */
export function drawLookedAt(context: CanvasRenderingContext2D, marker: BaseMarker, x: number, y: number, colour: string, halo: string): void {
  const half = EYE_WIDTH / 2
  const middle = x - marker.width / 2 - 8 - half
  context.beginPath()
  context.moveTo(middle - half, y)
  context.quadraticCurveTo(middle, y - half * 1.25, middle + half, y)
  context.quadraticCurveTo(middle, y + half * 1.25, middle - half, y)
  context.closePath()
  context.lineWidth = 3.5
  context.strokeStyle = halo
  context.stroke()
  context.fillStyle = halo
  context.fill()
  context.lineWidth = 1.4
  context.strokeStyle = colour
  context.stroke()
  context.beginPath()
  context.arc(middle, y, 2.1, 0, Math.PI * 2)
  context.fillStyle = colour
  context.fill()
}
