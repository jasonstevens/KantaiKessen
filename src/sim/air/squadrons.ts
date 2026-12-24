import { shipPosition } from '../combat/damage.ts'
import { nextRandom } from '../core/random.ts'
import type { Aircraft, Base, Experience, ShipClass } from '../data/schema.ts'
import { classOf } from '../logistics/fuel.ts'
import { hasStrip } from '../land/fields.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { flyingWeather, weatherAt } from '../world/weather.ts'
import type { Flight, FlightPart, FlightPhase, Home, Squadron } from './types.ts'
import { pressed } from '../land/targets.ts'
import { sortieTons } from '../logistics/supply.ts'

/** How much better or worse than a trained crew one of each experience flies, fights and bombs. */
export const EXPERIENCE_FACTOR: Record<Experience, number> = { green: 0.7, trained: 1, veteran: 1.3 }

/** The phases in which a flight is in the air. */
const AIRBORNE: readonly FlightPhase[] = ['formingUp', 'outbound', 'onStation', 'attacking', 'returning', 'circling']

export function isAirborne(flight: Flight): boolean {
  return AIRBORNE.includes(flight.phase)
}

/** A home as a string, to tell two apart and to key what is kept by home. */
export function homeKey(home: Home): string {
  return 'shipId' in home ? `ship:${home.shipId}` : `base:${home.baseId}`
}

/** A home as the fields a message names it by. */
export function homeFields(home: Home): { shipId: string } | { baseId: string } {
  return 'shipId' in home ? { shipId: home.shipId } : { baseId: home.baseId }
}

export function roll(state: SimState): number {
  return nextRandom(state.random, state.seed, 'air')
}

export function flightCount(flight: Flight): number {
  let count = 0
  for (const part of flight.parts) count += part.count
  return count
}

/** Lookups by id, kept for as long as the list they were built from is the same list of the same length. */
const squadronIndex = new WeakMap<Squadron[], Map<number, Squadron>>()
const shipIndex = new WeakMap<ShipState[], Map<string, ShipState>>()
const baseIndex = new WeakMap<BaseState[], Map<string, BaseState>>()

export function squadronOf(state: SimState, id: number): Squadron | undefined {
  let index = squadronIndex.get(state.squadrons)
  if (!index || index.size !== state.squadrons.length) {
    index = new Map(state.squadrons.map(squadron => [squadron.id, squadron]))
    squadronIndex.set(state.squadrons, index)
  }
  return index.get(id)
}

function shipOf(state: SimState, id: string): ShipState | undefined {
  let index = shipIndex.get(state.ships)
  if (!index || index.size !== state.ships.length) {
    index = new Map(state.ships.map(ship => [ship.id, ship]))
    shipIndex.set(state.ships, index)
  }
  return index.get(id)
}

function baseOf(state: SimState, id: string): BaseState | undefined {
  let index = baseIndex.get(state.bases)
  if (!index || index.size !== state.bases.length) {
    index = new Map(state.bases.map(base => [base.id, base]))
    baseIndex.set(state.bases, index)
  }
  return index.get(id)
}

/** A flight's aircraft with their squadrons and types, leaving out any whose squadron or type has gone. */
export function partsOf(state: SimState, world: World, flight: Flight): { index: number; count: number; arms?: FlightPart['arms']; squadron: Squadron; aircraft: Aircraft }[] {
  return flight.parts.flatMap((part, index) => {
    const squadron = squadronOf(state, part.squadronId)
    const aircraft = squadron && world.data.aircraft[squadron.aircraft]
    return squadron && aircraft && part.count > 0 ? [{ index, count: part.count, ...(part.arms && { arms: part.arms }), squadron, aircraft }] : []
  })
}

/** The aircraft of a squadron that are out in flights, from the hangar to the landing circle. */
export function committed(state: SimState, squadron: Squadron): number {
  let count = 0
  for (const flight of state.flights) for (const part of flight.parts) if (part.squadronId === squadron.id) count += part.count
  return count
}

/** The aircraft of a squadron in the air. */
export function aloft(state: SimState, squadron: Squadron): number {
  let count = 0
  for (const flight of state.flights) {
    if (!isAirborne(flight) && flight.phase !== 'launching' && flight.phase !== 'landing') continue
    for (const part of flight.parts) {
      if (part.squadronId !== squadron.id) continue
      count += flight.phase === 'launching' ? Math.min(part.count, Math.floor(flight.moved)) : flight.phase === 'landing' ? Math.max(0, part.count - Math.floor(flight.moved)) : part.count
    }
  }
  return count
}

/** Whether a squadron is still learning a type it has just been given. */
export function isReequipping(state: SimState, squadron: Squadron): boolean {
  return (squadron.reequipping ?? -Infinity) > state.time
}

/** A squadron has met the enemy: counted once a day, towards its crews' experience (`replacements.ts`). */
export function sawAction(state: SimState, squadron: Squadron): void {
  const day = Math.floor(state.time / 86400)
  if (squadron.lastAction === day) return
  squadron.lastAction = day
  squadron.actions = (squadron.actions ?? 0) + 1
}

/** The aircraft of a squadron free to be given a mission now. */
export function available(state: SimState, squadron: Squadron): number {
  if (isReequipping(state, squadron)) return 0
  let servicing = 0
  for (const batch of squadron.servicing) servicing += batch.count
  return Math.max(0, squadron.strength - committed(state, squadron) - servicing)
}

/** What a home is, with whatever of it the war holds. */
export type HomeInfo =
  | { kind: 'base'; base: BaseState; record: Base; position: Position; side: Side }
  | { kind: 'carrier' | 'catapult'; ship: ShipState; shipClass: ShipClass; taskForce: TaskForce | undefined; position: Position; side: Side }

export function homeInfo(state: SimState, world: World, home: Home): HomeInfo | undefined {
  if ('baseId' in home) {
    const base = baseOf(state, home.baseId)
    const record = world.data.bases[home.baseId]
    return base && record ? { kind: 'base', base, record, position: record.position, side: base.side } : undefined
  }
  const ship = shipOf(state, home.shipId)
  if (!ship || ship.sunk || ship.elsewhere) return undefined
  const shipClass = classOf(world.data, home.shipId)
  if (!shipClass) return undefined
  const position = shipPosition(state, ship) ?? (ship.base === undefined ? undefined : world.data.bases[ship.base]?.position)
  if (!position) return undefined
  const taskForce = ship.taskForceId === undefined ? undefined : state.taskForces.find(candidate => candidate.id === ship.taskForceId)
  return { kind: shipClass.aircraft.flightDeck ? 'carrier' : 'catapult', ship, shipClass, taskForce, position, side: ship.side }
}

/** Whether an aircraft is one that works from the water. */
export function fromWater(aircraft: Aircraft): boolean {
  return aircraft.role === 'floatplane' || aircraft.role === 'flyingBoat' || aircraft.floats === true
}

/** The bases with a tender lying in them, by side, as of an hour of a war: worked out once for all who ask in it. */
let tenders: { ships: ShipState[]; time: number; at: Set<string> } | undefined

/** Whether a seaplane tender or seaplane carrier of a side lies at a base: she makes its anchorage a seaplane base while she is there. */
export function tended(state: SimState, world: World, baseId: string, side: Side): boolean {
  if (!tenders || tenders.ships !== state.ships || tenders.time !== state.time) {
    const at = new Set<string>()
    for (const ship of state.ships) {
      if (ship.base === undefined || ship.sunk || ship.elsewhere) continue
      const type = classOf(world.data, ship.id)?.type
      if (type === 'seaplaneTender' || type === 'seaplaneCarrier') at.add(`${ship.side}|${ship.base}`)
    }
    tenders = { ships: state.ships, time: state.time, at }
  }
  return tenders.at.has(`${side}|${baseId}`)
}

/** Past this much list a carrier can't work aircraft. */
const DECK_LIST_DEGREES = 8

/**
 * Why a home can't fly an aircraft of a type just now, or undefined if it can. With `landing`, why it can't take one
 * coming down: a cratered field still can, between the holes. `drawn`: its fuel and bombs have been drawn already;
 * `leaving`: it goes to another home.
 */
export function cannotOperate(state: SimState, world: World, info: HomeInfo, aircraft: Aircraft, landing = false, drawn = false, leaving = false): string | undefined {
  if (!landing) {
    const weather = weatherAt(state.seed, state.time, info.position)
    if (!flyingWeather(weather)) return weather.typhoon === undefined ? 'The wind there is at storm force: nothing can fly.' : 'A typhoon\'s gales are blowing there: nothing can fly.'
  }
  if (info.kind === 'base') {
    const empty = !landing && !drawn && info.base.suppliesTons < sortieTons(world.data, aircraft, false) ? 'There is no fuel or ammunition at the field.' : undefined
    // A tender carries what her seaplanes need.
    if (fromWater(aircraft) && tended(state, world, info.base.id, info.side)) return undefined
    if (fromWater(aircraft)) return info.record.airfield?.seaplanes ? empty : 'Seaplanes can\'t work from there without a tender.'
    if (!info.record.airfield) return 'There is no airfield there.'
    if (!hasStrip(info.base)) return 'There is no airfield for land aircraft there.'
    // Those flying out for good get away under fire; nothing else takes off.
    if (!landing && !leaving && pressed(world.data, info.base)) return 'The enemy is on the field.'
    return !landing && (info.base.airfieldDamage ?? 0) >= 0.5 ? 'The airfield is out of action.' : empty
  }
  if (!info.taskForce) return 'She is in port.'
  const damage = info.ship.damage
  if (damage?.abandoned !== undefined) return 'She has been abandoned.'
  if (info.kind === 'catapult') return undefined
  if (!aircraft.carrier) return 'It can\'t fly from a carrier.'
  if (damage && (damage.deckOutUntil ?? -Infinity) > state.time) return 'Her flight deck is out of action.'
  if (damage && Math.abs(damage.list) > DECK_LIST_DEGREES) return 'She is listing too far to work aircraft.'
  return undefined
}

/** A home's standing orders, made with none where it has none yet. */
export function airOrderOf(state: SimState, home: Home): { cap: number; staff?: boolean } {
  const key = homeKey(home)
  return state.airOrders.find(order => homeKey(order.home) === key) ?? { cap: 0 }
}

/** Whether the staff runs a home's air operations: the other side's always, and a base's unless the player has taken them. */
export function staffRuns(state: SimState, home: Home, side: Side): boolean {
  if (state.human !== side) return true
  return airOrderOf(state, home).staff ?? 'baseId' in home
}

/**
 * A force's aircraft go with it: when the player's staff takes the force it flies them, and when the player takes it back
 * they are the player's to order (`doc/simulation/air.md`). The patrol the staff was keeping stays up until it is changed.
 */
export function flownByStaff(state: SimState, shipIds: readonly string[], staff: boolean): void {
  for (const id of shipIds) {
    if (!state.squadrons.some(squadron => 'shipId' in squadron.home && squadron.home.shipId === id)) continue
    const key = homeKey({ shipId: id })
    const order = state.airOrders.find(candidate => homeKey(candidate.home) === key)
    if (order) {
      order.staff = staff
      // The low patrol of dive bombers is the staff's: it stands down with it.
      if (!staff) delete order.inner
    } else if (staff) state.airOrders.push({ home: { shipId: id }, cap: 0, staff: true })
  }
}

/** The staff takes a force, and its aircraft with it. One it has already keeps them as they are: the player may be flying them. */
export function staffTakes(state: SimState, taskForce: TaskForce): void {
  if (taskForce.staff) return
  taskForce.staff = true
  if (taskForce.side === state.human) flownByStaff(state, taskForce.shipIds, true)
}

/** Whether a strike's torpedoes are still in the water: its report waits for them, though none of it be left. */
export function torpedoesRunning(state: SimState, flight: Flight): boolean {
  return flight.attack !== undefined && flight.attack.ended === undefined && state.torpedoes.some(torpedo => torpedo.air?.flightId === flight.id)
}

/** A crew lost by day this near a boat on lifeguard is picked up one time in so many. Judgement. */
const LIFEGUARD_NMI = 60
const PICKED_UP_ONE_IN = 4

/** Whether a crew shot down is picked up by a submarine stationed for it: it goes back to its squadron. */
function pickedUp(state: SimState, flight: Flight): boolean {
  const near = state.taskForces.find(boats => boats.side === flight.side && boats.patrol?.task === 'lifeguard' && boats.patrol.onStation && !boats.hunted && distanceNmi(boats.position, flight.position) <= LIFEGUARD_NMI)
  if (!near?.patrol || lightAt(state.time, flight.position).daylight < 0.5 || nextRandom(state.random, state.seed, 'submarine') * PICKED_UP_ONE_IN >= 1) return false
  near.patrol.pickedUp = (near.patrol.pickedUp ?? 0) + 1
  return true
}

/** Takes aircraft out of a flight for good, from the parts given, each chosen by how many it has. Returns how many went. */
export function lose(state: SimState, flight: Flight, indices: number[], count: number): number {
  let lost = 0
  for (let each = 0; each < count; each++) {
    let total = 0
    for (const index of indices) total += (flight.parts[index] as Flight['parts'][number]).count
    if (total <= 0) break
    let pick = roll(state) * total
    for (const index of indices) {
      const part = flight.parts[index] as Flight['parts'][number]
      pick -= part.count
      if (pick < 0) {
        part.count--
        const squadron = squadronOf(state, part.squadronId)
        if (squadron) {
          squadron.strength = Math.max(0, squadron.strength - 1)
          // One a submarine picks up is back for certain; what becomes of the rest is told each day (`wear.ts`).
          if (pickedUp(state, flight)) comeBack(squadron, 1)
          else squadron.downed = (squadron.downed ?? 0) + 1
        }
        lost++
        break
      }
    }
  }
  return lost
}

/** Crews without aircraft wait for them, no more than there are places for. */
export function comeBack(squadron: Squadron, crews: number): void {
  if (crews <= 0) return
  squadron.rescued = Math.min(Math.max(0, (squadron.establishment ?? Infinity) - squadron.strength), (squadron.rescued ?? 0) + crews)
}

/** A whole number near a value: its whole part, and one more as often as its fraction. */
export function chance(state: SimState, value: number): number {
  const whole = Math.floor(value)
  return whole + (roll(state) < value - whole ? 1 : 0)
}

/** A squadron with aircraft free to be sent now, and how many. */
export interface Ready {
  squadron: Squadron
  aircraft: Aircraft
  count: number
}

/** A home's squadrons with aircraft free now that it can fly. */
export function readyAt(state: SimState, world: World, info: HomeInfo, squadrons: readonly Squadron[]): Ready[] {
  return squadrons.flatMap(squadron => {
    if (squadron.strength <= 0) return []
    const aircraft = world.data.aircraft[squadron.aircraft]
    const count = available(state, squadron)
    return aircraft && count > 0 && !cannotOperate(state, world, info, aircraft) ? [{ squadron, aircraft, count }] : []
  })
}
