import { sideOf, timeOfDate } from '../data/check.ts'
import type { AirOperations, GameData, Navy, ShipType } from '../data/schema.ts'
import type { Contact } from '../detect/contacts.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { COUNTS_SHARE } from './attack.ts'
import { hasCarriers } from './flights.ts'
import { type Ready, flightCount, squadronOf } from './squadrons.ts'
import type { Flight, Squadron } from './types.ts'

/**
 * How much an air force sends, and how often (`doc/simulation/air.md`, "What a target is worth sending"). The staff
 * sends at ships what they need and keeps the rest, and a field's bombers can't be flown day after day without end.
 */

const byData = new WeakMap<GameData, Map<Navy, { from: number; entry: AirOperations }[]>>()

/** What a navy's air force could keep up on a day: its latest entry on or before it. One without its own goes by its side's largest. */
export function operationsOf(data: GameData, navy: Navy, time: number): AirOperations {
  let byNavy = byData.get(data)
  if (!byNavy) {
    byNavy = new Map()
    for (const entry of Object.values(data.airOperations)) byNavy.set(entry.navy, [...(byNavy.get(entry.navy) ?? []), { from: timeOfDate(entry.from), entry }])
    for (const list of byNavy.values()) list.sort((a, b) => b.from - a.from)
    byData.set(data, byNavy)
  }
  const list = byNavy.get(navy) ?? byNavy.get(sideOf(navy) === 'japan' ? 'japan' : 'unitedStates')
  const found = list?.find(each => each.from <= time) ?? list?.at(-1)
  if (!found) throw new Error(`airOperations: nothing for ${navy}.`)
  return found.entry
}

/** A squadron's side's own figures: no squadron has a navy of its own. */
export const operationsFor = (state: SimState, world: World, side: Side): AirOperations => operationsOf(world.data, side === 'japan' ? 'japan' : 'unitedStates', state.time)

/**
 * The bombers that were sent at one ship of a type, from the strikes on record (`doc/simulation/air.md` lists them): a
 * squadron's worth at anything small, twice that at a heavy cruiser, and all there were at a battleship or a carrier.
 */
const STRIKERS: Record<ShipType, number> = {
  armedMerchantCruiser: 9,
  battlecruiser: 36,
  battleship: 36,
  cargoShip: 9,
  destroyer: 9,
  escort: 9,
  escortCarrier: Infinity,
  fleetCarrier: Infinity,
  heavyCruiser: 18,
  lightCarrier: Infinity,
  lightCruiser: 12,
  minelayer: 9,
  oiler: 9,
  repairShip: 9,
  seaplaneCarrier: 18,
  seaplaneTender: 9,
  submarine: 0,
  tender: 9,
  transport: 9,
}
/** Ships in company that a strike isn't sent for count this much of their own number: they fire on it, and some of it goes for them (judgement). */
const COMPANY_SHARE = 0.5
/**
 * A carrier sends so many times a field's number, for she has her aircraft there for a day and not for a month: 18 dive
 * bombers and then 18 more at the oiler Pecos, 40 aircraft from the Yorktown at the few small ships off Tulagi, 85 dive bombers at the Hermes and one destroyer.
 */
const CARRIER_SENDS = 2
/** A strike smaller than this isn't worth sending: two sections. */
export const LEAST_STRIKERS = 6

/**
 * How many bombers a reported force needs sent at it, for the ships in it that a strike would go for: `worthOf` says what
 * each type is worth to one. A carrier sends all she can at ships not made out, for they may be the enemy's carriers: her
 * strike was kept for those, and an oiler and a destroyer taken for them on 7 May 1942 had two carriers' strikes sent at them.
 */
export function strikersFor(contact: Contact, worthOf: Record<ShipType, number>, byCarrier = false): number {
  const { count, types } = contact.estimate
  if (!types) return byCarrier ? Infinity : count * STRIKERS.cargoShip
  const ships = (Object.entries(types) as [ShipType, number][]).filter(([, each]) => each > 0)
  const most = Math.max(0, ...ships.map(([type]) => worthOf[type]))
  const needed = ships.reduce((sum, [type, each]) => (worthOf[type] <= 0 ? sum : sum + STRIKERS[type] * each * (worthOf[type] >= most * COUNTS_SHARE ? 1 : COMPANY_SHARE)), 0)
  return Math.ceil(needed * (byCarrier ? CARRIER_SENDS : 1))
}

/** The bombers of a side, and the aircraft it means to fly into ships, already ordered at a force and not yet in on it. */
export function strikersSent(state: SimState, world: World, side: Side, taskForceId: number): number {
  let sent = 0
  for (const flight of state.flights) {
    if (flight.side !== side || flight.mission !== 'strike' || !flight.armed || flight.attack || flight.phase === 'returning' || flight.target?.taskForceId !== taskForceId) continue
    for (const part of flight.parts) if (part.special || world.data.aircraft[squadronOf(state, part.squadronId)?.aircraft ?? '']?.role !== 'fighter') sent += part.count
  }
  return sent
}

/** Fighters that go with a strike, for each bomber: one where none of the enemy's are looked for, two where they are (15 with 16 bombers at the Langley; 110 with 67 at Guadalcanal and 72 with 22 at Oro Bay in April 1943). */
const ESCORTS_EACH = 1
const ESCORTS_EACH_MET = 2
/** The enemy's fighters are looked for over ships this near one of his airfields. */
const FIELD_COVERS_NMI = 200

/** What a strike on a reported force is held to: the bombers it still needs, and the fighters to go with each. */
export interface StrikeLimits {
  /** Whether it goes only with a fighter to each bomber: the enemy's fighters have cut one up there. */
  escorted?: boolean
  strikers: number
  escortsEach: number
}

export function limitsFor(state: SimState, world: World, side: Side, contact: Contact, worthOf: Record<ShipType, number>, enemyFields: readonly Position[], byCarrier: boolean): StrikeLimits {
  const met = hasCarriers(contact.estimate) || enemyFields.some(field => distanceNmi(field, contact.position) < FIELD_COVERS_NMI)
  return {
    strikers: Math.max(0, strikersFor(contact, worthOf, byCarrier) - strikersSent(state, world, side, contact.taskForceId)),
    escortsEach: met ? ESCORTS_EACH_MET : ESCORTS_EACH,
    // Carriers are worth going for with what there is, and a carrier's strike has no other day.
    ...(!byCarrier && !hasCarriers(contact.estimate) && wasCutUp(state, side, contact.position) && { escorted: true }),
  }
}

/** A strike that lost this share of its aircraft to fighters was cut up, and its staff sends no more bombers near there without fighters for so many days (judgement, all three). */
const CUT_UP_SHARE = 1 / 3
const CUT_UP_NMI = 100
const CUT_UP_DAYS = 14

/** A strike or a raid has been met over a place: if the fighters cut it up, its side knows of it. */
export function noteCutUp(state: SimState, flight: Flight, over: Position): void {
  const lost = flight.met?.raidLost ?? 0
  if (lost === 0 || lost < (flightCount(flight) + lost) * CUT_UP_SHARE) return
  const since = state.time - CUT_UP_DAYS * 86400
  state.cutUp = [...(state.cutUp ?? []).filter(each => each.time >= since && !(each.side === flight.side && distanceNmi(each.position, over) < CUT_UP_NMI / 4)), { side: flight.side, position: { ...over }, time: state.time }]
}

/** Whether a side's strikes have lately been cut up by fighters near a place. */
export function wasCutUp(state: SimState, side: Side, at: Position): boolean {
  return (state.cutUp ?? []).some(each => each.side === side && state.time - each.time < CUT_UP_DAYS * 86400 && distanceNmi(each.position, at) < CUT_UP_NMI)
}

/** The sorties a rested bomber has in hand: Japan's went out on four days of eight in its great effort of April 1943 ("I-Go"). Judgement that a field could do no more before it had to rest. */
const SORTIES_IN_HAND = 4
const MONTH = 30 * 86400

/** The sorties a squadron has flown and not yet rested from. */
function flownLately(state: SimState, world: World, squadron: Squadron): number {
  if (!squadron.flown) return 0
  const { bomberSortiesAMonth } = operationsFor(state, world, squadron.side)
  return Math.max(0, squadron.flown.sorties - (bomberSortiesAMonth * squadron.strength * (state.time - squadron.flown.asOf)) / MONTH)
}

/**
 * A flight has left the ground: its aircraft have a sortie the less in hand if it goes out armed. A search doesn't count:
 * the figures are of sorties against the enemy, and a field's searches are flown by a few of its aircraft, day after day.
 */
export function sortieFlown(state: SimState, world: World, flight: Flight): void {
  if (!flight.armed) return
  for (const part of flight.parts) {
    const squadron = squadronOf(state, part.squadronId)
    if (squadron) squadron.flown = { sorties: flownLately(state, world, squadron) + part.count, asOf: state.time }
  }
}

/** Troopships this near one of a side's bases may land there within the day: the convoy of 14 November 1942 was found "about 150 miles from Guadalcanal" at half past eight, and was there that night. */
const COMES_ASHORE_NMI = 200

/**
 * Whether a report is of troopships coming for one of its side's bases: they are near one, and no base of their own is nearer. Nobody's bombers rest then:
 * on 14 November 1942 Guadalcanal's "took off and struck the transports continuously throughout the day", and sank seven of eleven
 * (Miller, "Guadalcanal: The First Offensive", ch. 7). They are owed the rest afterwards (`rested`).
 */
export function comesToLand(state: SimState, world: World, contact: Contact): boolean {
  if (!contact.estimate.types?.transport) return false
  let ours = COMES_ASHORE_NMI
  let theirs = Infinity
  for (const base of state.bases) {
    const at = world.data.bases[base.id]?.position
    if (!at || Math.abs(at.lat - contact.position.lat) * 60 > COMES_ASHORE_NMI) continue
    const nmi = distanceNmi(at, contact.position)
    if (base.side === contact.side) ours = Math.min(ours, nmi)
    else theirs = Math.min(theirs, nmi)
  }
  return ours < COMES_ASHORE_NMI && ours < theirs
}

/** Those of a field's aircraft its staff may send on a strike or a raid: its bombers as far as they have sorties in hand. A carrier's fly as her deck allows: they are seldom in reach of the enemy for long. */
export function rested(state: SimState, world: World, ready: readonly Ready[]): Ready[] {
  return ready.map(each => {
    if (each.aircraft.role === 'fighter' || !('baseId' in each.squadron.home)) return each
    return { ...each, count: Math.min(each.count, Math.max(0, Math.floor(SORTIES_IN_HAND * each.squadron.strength - flownLately(state, world, each.squadron)))) }
  })
}
