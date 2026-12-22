import type { GameData } from '../data/schema.ts'
import { classOf } from '../logistics/fuel.ts'
import type { Formation, TaskForce } from '../unit/taskForce.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'
import { type LandMask, isLand, seaRoundNmi, segmentIsClear } from '../world/landMask.ts'
import { offsetNmi, relativePosition, turnTo } from './kinematics.ts'

/** Ships in column keep this far apart, in nautical miles: 600 yards. */
const COLUMN_SPACING_NMI = 0.3
/** Destroyers screen this far from the head of the column. */
const SCREEN_RADIUS_NMI = 1.2

export interface Station {
  shipId: string
  /** Nautical miles ahead and to starboard of the guide. */
  ahead: number
  right: number
  /** Her own course, where the formation bends to keep to the water; unset, she steers the guide's. */
  heading?: number
}

/** The formation a task force takes when it hasn't been given one: a screen where it has destroyers and heavier ships, else a column. */
export function formationOf(data: GameData, taskForce: TaskForce): Formation {
  if (taskForce.formation) return taskForce.formation
  const types = taskForce.shipIds.map(id => classOf(data, id)?.type)
  return types.includes('destroyer') && types.some(type => type !== 'destroyer') ? 'screen' : 'column'
}

/** A task force's ships in the order they form up: heavier ships as listed, then destroyers. The first is the guide. */
export function battleOrder(data: GameData, taskForce: TaskForce): string[] {
  const light = (id: string): boolean => classOf(data, id)?.type === 'destroyer'
  return [...taskForce.shipIds.filter(id => !light(id)), ...taskForce.shipIds.filter(light)]
}

/** Where each ship of a task force keeps station on its guide in open water. */
export function stations(data: GameData, taskForce: TaskForce): Station[] {
  const order = battleOrder(data, taskForce)
  const formation = formationOf(data, taskForce)
  if (formation === 'abreast') {
    return order.map((shipId, index) => ({ shipId, ahead: 0, right: Math.ceil(index / 2) * COLUMN_SPACING_NMI * (index % 2 === 1 ? 1 : -1) }))
  }
  if (formation === 'column') return order.map((shipId, index) => ({ shipId, ahead: -index * COLUMN_SPACING_NMI, right: 0 }))
  const heavy = order.filter(id => classOf(data, id)?.type !== 'destroyer')
  const screen = order.filter(id => classOf(data, id)?.type === 'destroyer')
  return [
    ...heavy.map((shipId, index) => ({ shipId, ahead: -index * COLUMN_SPACING_NMI, right: 0 })),
    ...screen.map((shipId, index) => {
      // Spread across the bow from 75 degrees on one side to 75 on the other.
      const angle = screen.length === 1 ? 0 : ((-75 + (150 * index) / (screen.length - 1)) * Math.PI) / 180
      return { shipId, ahead: SCREEN_RADIUS_NMI * Math.cos(angle), right: SCREEN_RADIUS_NMI * Math.sin(angle) }
    }),
  ]
}

/**
 * The water a ship needs about her station: this far ahead and astern of it, and to each side, in nautical miles.
 * The longest hulls are about 0.14 of a mile, so this is half the longest with some sea round it.
 */
export const HULL_ROOM_NMI = 0.1
export const BEAM_ROOM_NMI = 0.03

/** Whether a ship has room on a station: her hull, and a little sea round it, is water by the land mask. */
export function roomAt(mask: LandMask, at: Position, heading: number): boolean {
  if (isLand(mask, at.lat, at.lon)) return false
  for (const [ahead, right] of [[HULL_ROOM_NMI, 0], [-HULL_ROOM_NMI, 0], [0, BEAM_ROOM_NMI], [0, -BEAM_ROOM_NMI]] as const) {
    const point = relativePosition(at, heading, ahead, right)
    if (isLand(mask, point.lat, point.lon)) return false
  }
  return true
}

/** Narrower and narrower: the share of their open-water distance abeam ships keep as the water closes in. */
const NARROWING = [1, 0.5, 0.25]
/** How far a ship in column may bend from the course of her next in line to keep to the water, in degrees, in order of preference. */
const BENDS = [0, 15, -15, 30, -30, 45, -45, 60, -60, 90, -90, 120, -120, 150, -150]
/** Where the water is too tight for her place in column, she closes up to these shares of it. */
const CLOSING = [1, 0.6, 0.3]

interface Placed {
  at: Position
  heading: number
}

/**
 * Where the next ship of a column goes: astern of the last (in her wake), or, with `ahead`, ahead of the first;
 * bent as the water bends, closed up where it is tight, never doubled back onto the column.
 */
function nextInColumn(mask: LandMask, end: Placed, all: readonly Placed[], spacing: number, ahead: boolean, reckoned: (at: Position) => Position): Placed | undefined {
  for (const share of CLOSING) {
    const gap = spacing * share
    for (const bend of BENDS) {
      const heading = (end.heading + bend + 360) % 360
      const at = reckoned(destination(end.at, ahead ? heading : (heading + 180) % 360, gap))
      if (!roomAt(mask, at, heading) || !segmentIsClear(mask, end.at, at)) continue
      if (all.some(other => other !== end && distanceNmi(other.at, at) < gap * 0.8)) continue
      return { at, heading }
    }
  }
  return undefined
}

/** Ships doubled up beside the column keep this far off the ship they lie beside: 200 yards. */
const ABREAST_NMI = 0.1

/** Where a ship goes when neither end of the column has water left: beside a ship of it, on her course. */
function besideColumn(mask: LandMask, all: readonly Placed[], reckoned: (at: Position) => Position): Placed | undefined {
  for (const by of all) {
    for (const side of [90, -90]) {
      const at = reckoned(destination(by.at, (by.heading + side + 360) % 360, ABREAST_NMI))
      if (!roomAt(mask, at, by.heading) || !segmentIsClear(mask, by.at, at)) continue
      if (all.some(other => distanceNmi(other.at, at) < ABREAST_NMI * 0.8)) continue
      return { at, heading: by.heading }
    }
  }
  return undefined
}

/** A place as so far ahead and to starboard of the guide, with her own heading where it isn't the guide's. */
function stationFrom(shipId: string, guide: Position, heading: number, place: Placed): Station {
  const { east, north } = offsetNmi(guide, place.at)
  const h = (heading * Math.PI) / 180
  const station: Station = { shipId, ahead: east * Math.sin(h) + north * Math.cos(h), right: east * Math.cos(h) - north * Math.sin(h) }
  if (Math.abs(turnTo(heading, place.heading)) > 0.5) station.heading = place.heading
  return station
}

/**
 * Where each ship keeps station with her guide at a place on a heading, fitted to the water there
 * (`doc/simulation/engagements.md`, "Formations"). In open water it is the formation as ordered. Where land would
 * take a station, or lie between it and the guide, the formation narrows, its distances abeam halving and halving
 * again. Where that is not enough the force forms one column in its battle order, each ship in the wake of the one
 * ahead of her, the column bending with the water and closing up where it is tight; where the water astern gives
 * out, the rest go ahead of the guide the same way, and where that gives out too, beside ships of the column. A
 * ship for whom no water is found keeps on her guide's own station. The guide's station is where she is, and the
 * others are reckoned from her.
 */
export function fittedStations(data: GameData, mask: LandMask, taskForce: TaskForce, guide: Position, heading: number, guideId?: string): Station[] {
  const open = stations(data, taskForce)
  const lead = open.find(station => station.shipId === guideId) ?? open[0]
  if (!lead) return open
  const clear = seaRoundNmi(mask, guide)
  const fits = (station: Station): boolean => {
    if (station.ahead === 0 && station.right === 0) return true
    if (Math.hypot(station.ahead, station.right) + HULL_ROOM_NMI < clear) return true
    if (station.right !== 0) return hasWater(station)
    let known = inLine.get(station.ahead)
    if (known === undefined) inLine.set(station.ahead, (known = hasWater(station)))
    return known
  }
  // Narrowing moves no ship in line with the guide: each of those is looked at once.
  const inLine = new Map<number, boolean>()
  const hasWater = (station: Station): boolean => {
    const at = relativePosition(guide, heading, station.ahead, station.right)
    // Water round both ends that meets between them is water all the way.
    const there = seaRoundNmi(mask, at)
    if (there > HULL_ROOM_NMI && Math.hypot(station.ahead, station.right) * 1.01 < clear + there) return true
    return roomAt(mask, at, heading) && segmentIsClear(mask, guide, at)
  }
  for (const share of NARROWING) {
    const fitted = open.map(station => ({ shipId: station.shipId, ahead: station.ahead - lead.ahead, right: (station.right - lead.right) * share }))
    if (fitted.every(fits)) return fitted
  }
  // One column through the guide: the rest in their order astern of her while there is water, then ahead.
  const order = battleOrder(data, taskForce).filter(id => id !== lead.shipId)
  const first: Placed = { at: guide, heading }
  const all: Placed[] = [first]
  let astern: Placed | undefined = first
  let front: Placed = first
  const column: Station[] = [{ shipId: lead.shipId, ahead: 0, right: 0 }]
  // A place as her station will give it back, reckoned from the guide: it is that place that must be water.
  const reckoned = (at: Position): Position => {
    const station = stationFrom('', guide, heading, { at, heading })
    return relativePosition(guide, heading, station.ahead, station.right)
  }
  for (const shipId of order) {
    let next: Placed | undefined = astern && nextInColumn(mask, astern, all, COLUMN_SPACING_NMI, false, reckoned)
    if (next) astern = next
    else {
      astern = undefined
      next = nextInColumn(mask, front, all, COLUMN_SPACING_NMI, true, reckoned)
      if (next) front = next
      else next = besideColumn(mask, all, reckoned)
    }
    if (!next) {
      column.push({ shipId, ahead: 0, right: 0 })
      continue
    }
    all.push(next)
    column.push(stationFrom(shipId, guide, heading, next))
  }
  return column
}
