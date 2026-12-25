import type { AircraftRole } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import { practiceFor } from './practice.ts'
import { flightCount, homeKey, isAirborne } from './squadrons.ts'
import type { Flight, FlightPart, FlightTarget, Home, Load } from './types.ts'

/**
 * Strikes held armed, a change of load, and what a carrier has aboard that would burn (`doc/simulation/air.md`,
 * "Decks and hangars").
 */

/** Taking one load off and putting on the other takes this many times as long as arming (judgement). */
export const REARM_FACTOR = 1.5
/** The weapons taken off lie about the hangar or the deck this long after the change is done (judgement; that they lay there at Midway is recorded). */
export const LOOSE_SECONDS = 1800

/** The load a target asks for: ships' for ships at sea, bombs for a field or a canal's locks; the ships in a harbour take either. */
export function loadFor(target: FlightTarget): Load | undefined {
  if (target.baseId === undefined) return 'ships'
  return target.what === 'ships' ? undefined : 'land'
}

/** Aircraft stood ready that an order has taken over: how many of a squadron, armed for what, and when done; and how far a change of load had gone. */
export interface Held {
  squadronId: number
  count: number
  load: Load
  ready: number
  /** What aircraft of a field that can carry a torpedo have on. */
  arms?: FlightPart['arms']
  /** Their weapons were being changed for these: the share not yet changed still has the other load. */
  changed?: { share: number; from: Load }
  loose?: number
}

/** Whether a flight is a strike held armed on no target. */
export const isHeld = (flight: Flight): boolean => flight.hold === true

/**
 * Takes a home's held strikes off its board, giving what was held to whatever is ordered next. With `raids`, the raids
 * of its staff still being armed too: a report of ships countermands them, as Nagumo's did.
 */
export function takeHeld(state: SimState, home: Home, raids = false): { held: Held[]; flights: Flight[] } {
  const key = homeKey(home)
  const flights = state.flights.filter(flight => homeKey(flight.home) === key && flight.phase === 'arming' && (isHeld(flight) || (raids && flight.staff === true && flight.mission === 'baseAttack')))
  if (flights.length === 0) return { held: [], flights }
  state.flights = state.flights.filter(flight => !flights.includes(flight))
  const held = flights.flatMap(flight => flight.parts.map((part): Held => {
    const change = flight.changing
    const share = change && flight.phaseEnds !== undefined ? Math.min(1, Math.max(0, (state.time - change.since) / Math.max(1, flight.phaseEnds - change.since))) : 1
    return { squadronId: part.squadronId, count: part.count, load: flight.load ?? 'ships', ready: flight.phaseEnds ?? state.time, ...(part.arms && { arms: part.arms }), ...(change && share < 1 && { changed: { share, from: change.from } }), ...(flight.loose !== undefined && { loose: flight.loose }) }
  }))
  return { held, flights }
}

/** How long the held aircraft of a part take to be ready with a load, and whether weapons have to be taken off them for it. */
export function readyWith(state: SimState, held: Held, role: AircraftRole, load: Load | undefined, armSeconds: number): { seconds: number; changes: boolean } {
  const left = Math.max(0, held.ready - state.time)
  // A fighter's guns are the same for either: it only waits for the bombers' change.
  if (role === 'fighter') return { seconds: held.changed ? 0 : left, changes: false }
  if (load === undefined) return { seconds: left, changes: false }
  if (held.changed) {
    // Half way through a change: those not yet changed are as they were, for one load, and those done, for the other.
    if (load === held.changed.from) return { seconds: held.changed.share * REARM_FACTOR * armSeconds, changes: true }
    return { seconds: left, changes: false }
  }
  return load === held.load ? { seconds: left, changes: false } : { seconds: REARM_FACTOR * armSeconds, changes: true }
}

/** The weight in the fire load of each aircraft aboard, against 30 that make it whole. */
const ARMED_IN_HANGAR = 1
/** A bomb among a deck park burns in the open, and its aircraft can go over the side; in a closed hangar the blast and the fire are held in (judgement). */
const ARMED_ON_DECK = 0.5
/** More while weapons are being changed, or lie about (judgement). */
const LOOSE_WEIGHT = 1.5
const UNARMED_TO_GO = 0.5
const JUST_DOWN = 0.3
const BELOW = 0.3
/** Fuel lines drained and filled with inert gas in time, as Yorktown's were at Midway. */
const BELOW_PURGED = 0.1
const FIRE_LOAD_WHOLE = 30

export interface Readiness {
  /** What would burn, 0 to 1. */
  fireLoad: number
  /** Aircraft aboard with their weapons on, and those of them whose load is being changed or lies about. */
  armed: number
  loose: number
  /** How many of those stand on her flight deck, where her navy armed them: not among what a fire in her hangar sets off (`combat/damage/hits.ts`). */
  onDeck?: number
  /** Whether aircraft are being fuelled: any just down being serviced, or a flight being armed or spotted. */
  fuelling: boolean
}

/** What a carrier has aboard that would burn if she were hit now. `warned`: the raid was seen coming. */
export function readinessOf(state: SimState, world: World, shipId: string, warned: boolean): Readiness {
  const home = { shipId }
  const key = homeKey(home)
  const practice = practiceFor(state, world, home)
  const below = practice.fuelPurged && warned ? BELOW_PURGED : BELOW
  const onBoard = practice.strike.armedIn === 'hangar' ? ARMED_IN_HANGAR : ARMED_ON_DECK
  let weight = 0
  let armed = 0
  let loose = 0
  let fuelling = false
  for (const squadron of state.squadrons) {
    if (homeKey(squadron.home) !== key) continue
    let out = 0
    for (const flight of state.flights) for (const part of flight.parts) if (part.squadronId === squadron.id) out += part.count
    weight += Math.max(0, squadron.strength - out) * below
    for (const batch of squadron.servicing) weight += batch.count * JUST_DOWN
    if (squadron.servicing.length > 0) fuelling = true
  }
  for (const flight of state.flights) {
    if (homeKey(flight.home) !== key || isAirborne(flight) || flight.phase === 'landing') continue
    const left = flight.phase === 'launching' ? Math.max(0, flightCount(flight) - flight.moved) : flightCount(flight)
    if (flight.phase === 'spotting' || (flight.phase === 'arming' && state.time < (flight.phaseEnds ?? Infinity))) fuelling = true
    if (!flight.armed) {
      weight += left * UNARMED_TO_GO
      continue
    }
    const about = flight.loose !== undefined && state.time < flight.loose
    weight += left * onBoard * (about ? LOOSE_WEIGHT : 1)
    armed += left
    if (about) loose += left
  }
  return { fireLoad: Math.min(1, weight / FIRE_LOAD_WHOLE), armed: Math.round(armed), loose: Math.round(loose), fuelling, ...(practice.strike.armedIn === 'deck' && armed > 0 && { onDeck: Math.round(armed) }) }
}

/** How much of what would burn a carrier has aboard, 0 to 1. */
export function fireLoad(state: SimState, world: World, shipId: string, warned: boolean): number {
  return readinessOf(state, world, shipId, warned).fireLoad
}
