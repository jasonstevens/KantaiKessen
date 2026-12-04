import type { ShipClass, ShipType } from '../data/schema.ts'
import type { ShipBattle } from '../state.ts'
import { type Position, destination } from '../world/geometry.ts'

/** How a ship of each type gathers way from rest, in knots a second. One per line, in name order. */
const ACCELERATION: Record<ShipType, number> = {
  armedMerchantCruiser: 0.05,
  battlecruiser: 0.07,
  battleship: 0.06,
  cargoShip: 0.04,
  destroyer: 0.25,
  escort: 0.2,
  escortCarrier: 0.05,
  fleetCarrier: 0.08,
  heavyCruiser: 0.12,
  lightCarrier: 0.08,
  lightCruiser: 0.15,
  minelayer: 0.1,
  oiler: 0.04,
  repairShip: 0.04,
  seaplaneCarrier: 0.06,
  seaplaneTender: 0.05,
  submarine: 0.12,
  tender: 0.04,
  transport: 0.04,
}

/** A ship's tactical diameter is about this many of her lengths. */
const TACTICAL_DIAMETER_LENGTHS = 5.5
const METRES_PER_SECOND_PER_KNOT = 0.5144
const YARDS_PER_NMI = 2025.37

/** The difference between two headings, from -180 to 180, positive to starboard. */
export function turnTo(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180
}

/** The fastest a ship of a length can turn at a speed, in degrees a second. */
export function turnRateLimit(lengthM: number, speedKnots: number): number {
  const radiusM = (TACTICAL_DIAMETER_LENGTHS * lengthM) / 2
  return ((speedKnots * METRES_PER_SECOND_PER_KNOT) / radiusM) * (180 / Math.PI)
}

/** Moves a ship for a number of seconds towards the course and speed ordered, as fast as she can turn and gather way. */
export function moveShip(battle: ShipBattle, shipClass: ShipClass, maxSpeedKnots: number, steering: boolean, seconds: number): void {
  // A ship still answers her helm a little at low speed, and without steering gear only by her engines.
  const limit = turnRateLimit(shipClass.dimensions.lengthM, Math.max(battle.speedKnots, 4)) * (steering ? 1 : 0.25)
  const wanted = turnTo(battle.heading, battle.orderedHeading)
  const turn = Math.max(-limit * seconds, Math.min(limit * seconds, wanted))
  battle.heading = (battle.heading + turn + 360) % 360
  // Smoothed over about ten seconds, so the small corrections of station keeping don't read as a turn.
  const share = Math.min(1, seconds / 10)
  battle.turnRate += (turn / seconds - battle.turnRate) * share
  // A hard turn takes way off her.
  const target = Math.min(battle.orderedSpeed, maxSpeedKnots) * (1 - 0.25 * Math.min(1, Math.abs(battle.turnRate) / Math.max(limit, 0.01)))
  const rate = ACCELERATION[shipClass.type] * Math.max(0.15, 1 - battle.speedKnots / Math.max(shipClass.machinery.maxSpeedKnots, 1))
  if (battle.speedKnots < target) battle.speedKnots = Math.min(target, battle.speedKnots + rate * seconds)
  else battle.speedKnots = Math.max(target, battle.speedKnots - ACCELERATION[shipClass.type] * 1.5 * seconds)
  if (battle.speedKnots > 0) battle.position = destination(battle.position, battle.heading, (battle.speedKnots * seconds) / 3600)
}

/** How far east and north one place is of another close by, in nautical miles. Flat, which is good to a few yards at battle ranges. */
export function offsetNmi(from: Position, to: Position): { east: number; north: number } {
  const lon = ((((to.lon - from.lon) % 360) + 540) % 360) - 180
  return { east: lon * 60 * Math.cos((((from.lat + to.lat) / 2) * Math.PI) / 180), north: (to.lat - from.lat) * 60 }
}

export function rangeYards(from: Position, to: Position): number {
  const { east, north } = offsetNmi(from, to)
  return Math.hypot(east, north) * YARDS_PER_NMI
}

/** The bearing of one place from another close by, in degrees true. */
export function bearingTo(from: Position, to: Position): number {
  const { east, north } = offsetNmi(from, to)
  return ((Math.atan2(east, north) * 180) / Math.PI + 360) % 360
}

/** A place a number of nautical miles ahead and to starboard of a ship on a heading. */
export function relativePosition(from: Position, heading: number, aheadNmi: number, rightNmi: number): Position {
  const h = (heading * Math.PI) / 180
  const north = aheadNmi * Math.cos(h) - rightNmi * Math.sin(h)
  const east = aheadNmi * Math.sin(h) + rightNmi * Math.cos(h)
  return { lat: from.lat + north / 60, lon: from.lon + east / 60 / Math.cos((from.lat * Math.PI) / 180) }
}

export { YARDS_PER_NMI }
