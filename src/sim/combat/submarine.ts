import type { GameData, ShipType } from '../data/schema.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import type { ShipState, SimState, World } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { practiceOf } from './submarinePractice.ts'

/**
 * Submarines (`doc/simulation/submarines.md`). A task force of nothing but submarines is a submarine force. This is
 * what every part of the submarine war shares: which forces are submarines', when one is under water and what that does to
 * her battery. How she closes an enemy is `submarineAi.ts`, how she attacks him `submarineAction.ts`, how she is hunted
 * `submarineHunt.ts`, her patrols `logistics/patrols.ts` and the aircraft that look for her `air/antiSubmarine.ts`.
 */

/** An aircraft or a base's guns keep her down this long. */
export const DOWN_SECONDS = 1800
/** With less in her battery than this a boat keeps to her slowest: she will need it to get away. Judgement. */
export const KEEPS_BATTERY = 0.5
/** Why a boat is laid up after a patrol that nothing is wrong with. */
export const REFIT = 'Refit after patrol'
/** How far round its centre a patrol hunts unless it is told otherwise. */
export const PATROL_RADIUS_NMI = 60
/** A battery is charged in this many hours on the surface. */
const CHARGE_HOURS = 6
/** The battery's drain grows as this power of her speed: judgement, so that it lasts about an hour at her best. */
const DRAIN_POWER = 2.5
/** Flat at this, she must come up, and stays up until it has this much again. */
const FLAT = 0.05
const CHARGED_ENOUGH = 0.3
/** By day she dives for an enemy her side has in sight within this of her. */
const DIVE_NEAR_FORCE_NMI = 10
/** Her depth is thought about this often when nothing is happening. */
export const DEPTH_EVERY_SECONDS = 600

export const MERCHANT_TYPES: ReadonlySet<ShipType> = new Set(['cargoShip', 'oiler', 'repairShip', 'seaplaneTender', 'tender', 'transport'])
/** What a ship is worth a spread to a boat sent after warships. One per line, in name order. */
export const WARSHIP_VALUE: Record<ShipType, number> = {
  armedMerchantCruiser: 1,
  battlecruiser: 6,
  battleship: 6,
  cargoShip: 0.6,
  destroyer: 0.5,
  escort: 0.3,
  escortCarrier: 5,
  fleetCarrier: 10,
  heavyCruiser: 3,
  lightCarrier: 7,
  lightCruiser: 2,
  minelayer: 0.6,
  oiler: 1.5,
  repairShip: 1,
  seaplaneCarrier: 2.5,
  seaplaneTender: 1.5,
  submarine: 0.2,
  tender: 1,
  transport: 1.5,
}

const isSubmarine = (data: GameData, shipId: string): boolean => classOf(data, shipId)?.type === 'submarine'

/** Marks each task force of nothing but submarines as a submarine force, and unmarks one that no longer is. */
export function markSubmarines(state: SimState, data: GameData): void {
  for (const taskForce of state.taskForces) {
    const all = taskForce.shipIds.length > 0 && taskForce.shipIds.every(id => isSubmarine(data, id))
    if (all) taskForce.submerged ??= false
    else {
      delete taskForce.submerged
      delete taskForce.patrol
      delete taskForce.approach
      delete taskForce.hunted
      delete taskForce.deep
    }
  }
}

/** Whether the staff runs a side's submarine patrols: the other side's always, the player's unless they have taken them. */
export function staffRunsSubmarines(state: SimState, side: Side): boolean {
  return state.human !== side || state.staff.submarines
}

export const TYPE_NAMES: Partial<Record<ShipType, string>> = {
  cargoShip: 'cargo ship',
  escortCarrier: 'carrier',
  fleetCarrier: 'carrier',
  heavyCruiser: 'cruiser',
  lightCarrier: 'carrier',
  lightCruiser: 'cruiser',
  oiler: 'tanker',
  seaplaneCarrier: 'seaplane carrier',
  seaplaneTender: 'tender',
}

/** What the submarine war's log is told of (`scripts/submarineWar.ts`). One per line, in name order. */
export type SubmarineEvent =
  | { kind: 'approach'; boats: TaskForce; target: TaskForce; nmi: number; knots: number; screen: number; night: boolean }
  | { kind: 'attack'; boats: TaskForce; target: TaskForce; boat: ShipState; ship: ShipState; type: ShipType; knots: number; night: boolean; surfaced: boolean; yards: number; solution: number; fired: number; hits: number; duds: number }
  | { kind: 'gaveUp'; boats: TaskForce; target?: TaskForce; why: string }
  | { kind: 'hit'; ship: ShipState }
  | { kind: 'hunt'; boats: TaskForce; target?: TaskForce; hunters: number; why: string }
  | { kind: 'lost'; boats: TaskForce; target?: TaskForce; boat: ShipState; hunters: number; by: string }

/** Set by a script to follow the submarine war. It is only told: a war is the same with it on or off. */
export const submarineLog: { on?: (event: SubmarineEvent) => void } = {}

/** The unsunk boats of a force. */
export function boatsIn(state: SimState, boats: TaskForce): ShipState[] {
  const index = shipsById(state)
  return boats.shipIds.flatMap(id => index.get(id) ?? []).filter(ship => !ship.sunk)
}

/** Whether a submarine force keeps under by day where it is: within its navy's reach of an enemy airfield. */
function staysDownByDay(state: SimState, data: GameData, boats: TaskForce): boolean {
  const boat = boats.shipIds[0]
  if (boat === undefined) return false
  const within = practiceOf(data, { id: boat, side: boats.side }, state.time).daySubmergedWithinNmi
  return state.bases.some(base => {
    if (base.side === boats.side) return false
    const record = data.bases[base.id]
    return record?.airfield !== undefined && Math.abs(record.position.lat - boats.position.lat) * 60 < within && distanceNmi(record.position, boats.position) <= within
  })
}

/** Has a submarine force that keeps under by day where it is go under now, where it is day: as a war opens. */
export function openSubmerged(state: SimState, data: GameData, boats: TaskForce): void {
  if (lightAt(state.time, boats.position).daylight >= 0.5 && staysDownByDay(state, data, boats)) boats.submerged = true
}

/** A boat's battery after so long at a speed: drained under water, the more the faster, and charged on the surface. */
export function runBattery(data: GameData, boat: ShipState, submerged: boolean, knots: number, seconds: number): void {
  const under = classOf(data, boat.id)?.submerged
  const [at, nmi] = under ? [under.atKnots, under.enduranceNmi] : [2, 48]
  const hours = seconds / 3600
  boat.battery = submerged ? Math.max(0, (boat.battery ?? 1) - Math.max(0.1, knots / at) ** DRAIN_POWER * (at / nmi) * hours) : Math.min(1, (boat.battery ?? 1) + hours / CHARGE_HOURS)
}

/** Takes a submarine force down or up. */
export function dive(boats: TaskForce, down: boolean, deep = false): void {
  boats.submerged = down
  if (down && deep) boats.deep = true
  else delete boats.deep
}

/** Whether the boats' batteries have run flat: they come up, and stay up until they have some charge again. */
export function mustCharge(state: SimState, boats: TaskForce): boolean {
  const least = Math.min(1, ...boatsIn(state, boats).map(boat => boat.battery ?? 1))
  if (least <= FLAT) boats.charging = true
  else if (boats.charging && least >= CHARGED_ENOUGH) delete boats.charging
  return boats.charging === true
}

/**
 * Whether a submarine force with no enemy in hand is under water, and how deep: held down by an aircraft or a hunt;
 * by day near an enemy airfield, or with the enemy in sight. With a flat battery it is up whatever is about.
 */
export function chooseDepth(state: SimState, world: World, boats: TaskForce): void {
  if (mustCharge(state, boats)) return dive(boats, false)
  if (boats.keptDown !== undefined) {
    if (boats.keptDown > state.time) return dive(boats, true, true)
    delete boats.keptDown
  }
  if (lightAt(state.time, boats.position).daylight < 0.5) return dive(boats, false)
  dive(boats, staysDownByDay(state, world.data, boats) || state.contacts.some(contact => contact.side === boats.side && contact.held && Math.abs(contact.position.lat - boats.position.lat) < 1 && distanceNmi(contact.position, boats.position) <= DIVE_NEAR_FORCE_NMI))
}
