import { ownerAt, sideOf, timeOfDate } from '../data/check.ts'
import type { Estimate } from '../detect/messages.ts'
import type { Aircraft, ShipType } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import { distanceNmi } from '../world/geometry.ts'
import { practiceFor } from './practice.ts'
import type { Held } from './readiness.ts'
import { REARM_FACTOR } from './readiness.ts'
import { type HomeInfo, squadronOf } from './squadrons.ts'
import type { Flight, FlightPart } from './types.ts'

/**
 * What land aircraft that can carry a torpedo go out with against ships (`doc/simulation/air.md`, "Torpedoes ashore"):
 * a torpedo where their field holds one, the target is worth it and there is time to put it on, and bombs otherwise.
 */

/**
 * Putting torpedoes on a field's level bombers in place of the bombs they ordinarily carry takes this long: the 22nd Air Flotilla, loading
 * bombs for Singapore when Force Z was reported to it at about 16:00 on 9 December 1941, was ready at about 18:00.
 */
export const TORPEDO_SECONDS = 2 * 3600
/**
 * A field taken, or not a depot when the war opened, has none for so long: Rabaul had none 28 days after it was taken and some
 * at 104, and Kendari's bombers still went out with bombs at 34. Judgement: about half way.
 */
const SUPPLY_SECONDS = 70 * 86400
/** A field's torpedoes, once flown off, are made up in this long (judgement). */
const RESTOCK_SECONDS = 30 * 86400
/** Merchantmen together this many are worth torpedoes, as the transports off Guadalcanal were; and so are this many ships whose types aren't known (judgement). */
const MANY = 3
/** Ships reported within this are expected still to be about, as the air staff has it. */
const REPORTED_SECONDS = 86400
/** Aircraft are armed alike by the section of three. */
const SECTION = 3

/** The ships that torpedoes were taken to, singly: every recorded strike with them was on a force believed to have one, or on transports. */
const WORTH_ONE: ReadonlySet<ShipType> = new Set<ShipType>(['battlecruiser', 'battleship', 'escortCarrier', 'fleetCarrier', 'heavyCruiser', 'lightCarrier', 'lightCruiser', 'seaplaneCarrier'])
const MERCHANTMEN: ReadonlySet<ShipType> = new Set<ShipType>(['armedMerchantCruiser', 'cargoShip', 'oiler', 'repairShip', 'seaplaneTender', 'tender', 'transport'])

/** Whether what is reported of a force is worth a field's torpedoes: a cruiser or better, or several merchantmen; not destroyers and smaller. */
export function worthTorpedoes(estimate: Estimate): boolean {
  if (!estimate.types) return estimate.count >= MANY
  let merchantmen = 0
  for (const [type, count] of Object.entries(estimate.types) as [ShipType, number][]) {
    if (count <= 0) continue
    if (WORTH_ONE.has(type)) return true
    if (MERCHANTMEN.has(type)) merchantmen += count
  }
  return merchantmen >= MANY
}

/** Whether a type ashore is one whose load is a question: it can carry a torpedo, and flies strikes. */
const takesTorpedoes = (aircraft: Aircraft | undefined): boolean => aircraft?.torpedo !== undefined && aircraft.role !== 'flyingBoat'

/** The torpedoes a field is kept supplied with today: what the record gives it, or what its navy sent forward to a field it had held long enough. */
function establishmentOf(state: SimState, world: World, info: Extract<HomeInfo, { kind: 'base' }>): number {
  const { base, record } = info
  const recorded = record.airfield?.torpedoes?.filter(entry => sideOf(entry.navy) === base.side)
  if (recorded && recorded.length > 0) {
    // Taken from the enemy, it has to be supplied before it has what it had on the day.
    if (base.taken !== undefined && state.time - base.taken < SUPPLY_SECONDS) return 0
    const entry = recorded.findLast(each => timeOfDate(each.from) <= state.time)
    return entry && (entry.until === undefined || state.time < timeOfDate(entry.until)) ? entry.count : 0
  }
  const { ashore } = practiceFor(state, world, { baseId: base.id })
  const owner = ownerAt(record, state.time)
  const since = base.taken ?? (owner?.side === base.side ? timeOfDate(owner.from) : state.startTime)
  return ashore && state.time - Math.max(since, timeOfDate(ashore.since)) >= SUPPLY_SECONDS ? ashore.torpedoes : 0
}

/** Torpedoes flown off a field and not yet made up. */
function drawn(state: SimState, info: Extract<HomeInfo, { kind: 'base' }>, full: number): number {
  const { torpedoesDrawn } = info.base
  return torpedoesDrawn ? Math.max(0, torpedoesDrawn.count - (full * (state.time - torpedoesDrawn.asOf)) / RESTOCK_SECONDS) : 0
}

const torpedoesOn = (flight: Flight): number => flight.parts.reduce((sum, part) => sum + (part.arms === 'torpedoes' ? part.count : 0), 0)

/** The torpedoes a field has to put on aircraft now: its establishment, less those flown off and those on aircraft waiting to go. `but`: a flight not counted. */
export function torpedoesAt(state: SimState, world: World, info: HomeInfo, but?: Flight): number {
  if (info.kind !== 'base') return 0
  const full = establishmentOf(state, world, info)
  if (full === 0) return 0
  let out = drawn(state, info, full)
  for (const flight of state.flights) if (flight !== but && 'baseId' in flight.home && flight.home.baseId === info.base.id && (flight.phase === 'arming' || flight.phase === 'launching')) out += torpedoesOn(flight)
  return Math.max(0, Math.floor(full - out))
}

/** A flight leaves a field with its torpedoes, or (`back`) comes down with them still on. */
export function drawTorpedoes(state: SimState, world: World, flight: Flight, back = false): void {
  if (!('baseId' in flight.home)) return
  const count = torpedoesOn(flight)
  const { baseId } = flight.home
  const base = state.bases.find(candidate => candidate.id === baseId)
  const record = world.data.bases[baseId]
  if (count === 0 || !base || !record) return
  const info = { kind: 'base' as const, base, record, position: record.position, side: base.side }
  base.torpedoesDrawn = { count: Math.max(0, drawn(state, info, establishmentOf(state, world, info)) + (back ? -count : count)), asOf: state.time }
}

/** Torpedoes for a field's strike: for all it has them for, or only for those that need no longer to put on than the strike's own arming. */
export type TorpedoesFor = 'all' | 'atHand'

/** Whether a type takes the two hours: one that ordinarily carries bombs. A torpedo plane is armed with one as it would be for any strike. */
const exchanges = (aircraft: Aircraft | undefined): boolean => aircraft?.role !== 'torpedoBomber'

/** How a field shares its torpedoes among a strike's aircraft, by section, the largest squadrons first: how many of each part take them. `on`: how many of a squadron have them on already. */
function shareOut(state: SimState, world: World, parts: readonly FlightPart[], stock: number, on: (squadronId: number) => number, which: TorpedoesFor): Map<FlightPart, number> {
  const shares = new Map<FlightPart, number>()
  let left = stock
  for (const part of parts.toSorted((a, b) => b.count - a.count)) {
    const aircraft = world.data.aircraft[squadronOf(state, part.squadronId)?.aircraft ?? '']
    if (part.special || !takesTorpedoes(aircraft)) continue
    const most = which === 'all' || !exchanges(aircraft) ? part.count : Math.min(part.count, on(part.squadronId))
    const count = left >= most ? most : Math.floor(left / SECTION) * SECTION
    shares.set(part, count)
    left -= count
  }
  return shares
}

/** How a strike from a field on a reported force would be armed: whether there are torpedoes for it, and how much longer than its own arming having them all on takes. */
export function armsFor(state: SimState, world: World, info: HomeInfo, parts: readonly FlightPart[], estimate: Estimate): { torpedoes: boolean; seconds: number } {
  if (info.kind !== 'base' || !worthTorpedoes(estimate)) return { torpedoes: false, seconds: 0 }
  const held = state.flights.filter(flight => flight.hold && 'baseId' in flight.home && flight.home.baseId === info.base.id)
  const on = (squadronId: number): number => held.reduce((sum, flight) => sum + flight.parts.reduce((more, part) => more + (part.squadronId === squadronId && part.arms === 'torpedoes' ? part.count : 0), 0), 0)
  const stock = torpedoesAt(state, world, info) + held.reduce((sum, flight) => sum + torpedoesOn(flight), 0)
  const shares = [...shareOut(state, world, parts, stock, on, 'all')].filter(([, count]) => count > 0)
  const waits = shares.some(([part, count]) => count > on(part.squadronId) && exchanges(world.data.aircraft[squadronOf(state, part.squadronId)?.aircraft ?? '']))
  return { torpedoes: shares.length > 0, seconds: waits ? TORPEDO_SECONDS : 0 }
}

/** Whether a field's aircraft held ready for ships stand with torpedoes on: where ships worth them have been reported in their reach since the day before. */
export function holdsTorpedoes(state: SimState, world: World, info: HomeInfo, parts: readonly FlightPart[]): boolean {
  if (info.kind !== 'base') return false
  const reach = Math.max(0, ...parts.map(part => {
    const aircraft = world.data.aircraft[squadronOf(state, part.squadronId)?.aircraft ?? '']
    return aircraft && takesTorpedoes(aircraft) ? aircraft.radiusNmi : 0
  }))
  return state.contacts.some(contact => contact.side === info.side && state.time - contact.lastSeen <= REPORTED_SECONDS && distanceNmi(contact.position, info.position) <= reach && worthTorpedoes(contact.estimate))
}

/**
 * Gives a field's strike its weapons: torpedoes as far as they go, and bombs for the rest. `held`: the aircraft that stood
 * ready, with what was on them. Returns those that wait to have bombs taken off for torpedoes: the others needn't.
 */
export function armAshore(state: SimState, world: World, info: HomeInfo, flight: Flight, torpedoes: TorpedoesFor | undefined, held: readonly Held[], armSeconds: number): FlightPart[] {
  if (info.kind !== 'base') return []
  const heldWith = (squadronId: number, arms: FlightPart['arms']): number => held.reduce((sum, each) => sum + (each.squadronId === squadronId && each.arms === arms ? each.count : 0), 0)
  const shares = shareOut(state, world, flight.parts, torpedoes ? torpedoesAt(state, world, info, flight) : 0, id => heldWith(id, 'torpedoes'), torpedoes ?? 'all')
  if (shares.size === 0) return []
  const waiting: FlightPart[] = []
  let change = 0
  flight.parts = flight.parts.flatMap((part): FlightPart[] => {
    const count = shares.get(part)
    if (count === undefined) return [part]
    const [withTorpedoes, withBombs] = [{ ...part, count, arms: 'torpedoes' as const }, { ...part, count: part.count - count, arms: 'bombs' as const }]
    if (count > heldWith(part.squadronId, 'torpedoes') && exchanges(world.data.aircraft[squadronOf(state, part.squadronId)?.aircraft ?? ''])) waiting.push(withTorpedoes)
    // Torpedoes taken off for bombs: as a carrier's are.
    if (withBombs.count > 0 && heldWith(part.squadronId, 'torpedoes') > count) change = REARM_FACTOR * armSeconds
    return [withTorpedoes, withBombs].filter(each => each.count > 0)
  })
  if (change > 0) flight.phaseEnds = Math.max(flight.phaseEnds ?? state.time, state.time + change)
  return waiting
}
