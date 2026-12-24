import type { Flight } from '../air/types.ts'
import { squadronOf } from '../air/squadrons.ts'
import { WARSHIP_VALUE } from '../combat/submarine.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { sideOf, timeOfDate } from '../data/check.ts'
import { classOf } from '../logistics/fuel.ts'
import { type Danger, dangersOf } from '../logistics/routing.ts'
import { FAST_TROOPS } from '../data/lift.ts'
import { PORTS_OF, holderNavy, portNow } from '../data/ports.ts'
import type { Base, GameData, Navy, ShipType } from '../data/schema.ts'
import { type Claim, UNCOUNTED } from '../detect/claims.ts'
import { FORGOTTEN_AFTER_SECONDS, type Contact } from '../detect/contacts.ts'
import type { Look } from '../intel/looks.ts'
import { menOf, strengthOf } from '../logistics/supply.ts'
import type { BaseState, SimState, Troops, World } from '../state.ts'
import { SIDES, type Side } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { HOLDS_THE_DAY, strikeAircraftNear, strikesShips } from './risk.ts'

/**
 * The staff's picture of the enemy (`doc/ai.md`, "The staff's picture"): what it thinks he has afloat, where, how many
 * men hold his bases and which of his fields are in use. It is made of the enemy's published lists, the side's own
 * contacts and claims, and what its men in the fight learn; nothing here reads the enemy's side of the war but the
 * functions called at the moment of an action, and what men in the fight or a road's length away learn (`ASHORE_LEARN`).
 */
export interface StaffEstimate {
  /** Its own fields with aircraft enough to keep submarines down round them, and what it has to fear at sea, made afresh each day (`logistics/routing.ts`). */
  covers: Position[]
  dangers: Danger[]
  /** Its claims of enemy ships sunk, in the order made. */
  claims: Claim[]
  /** Where it places the enemy's heavy ships; made afresh each day. */
  groups: PlacedGroup[]
  /** What it believes holds an enemy base, where that is not what the lists had there as the war opened, by base. */
  garrisons: Record<string, BelievedGarrison>
  /** What it believes the enemy has ashore on each of its own bases he has landed on. */
  ashore: Record<string, BelievedGarrison>
  /** The enemy's airfields it believes in use, by base. */
  fields: Record<string, BelievedField>
  /** The nights (each by its dusk) on which enemy ships were seen near a base of its own or in dispute, and the worth of the heaviest force, by base; the last kept. */
  nights: Record<string, { dusk: SimTime; worth: number }[]>
  /** The contacts seen near a base with men aboard as it judges, by base, while they can still matter. */
  goingIn: Record<string, SeenGoingIn[]>
  /** The ports it has put heavy ships last seen near them to, or has counted them in, which it thinks he uses; each by the contact or the look it was. */
  habits: { baseId: string; contactId: number; time: SimTime; ships: number }[]
  /** The last two looks into each enemy base, the newer first (`intel/looks.ts`). */
  looks: Record<string, Look[]>
  /** Its own bases the enemy has been seen to look at, and when. */
  lookedAt: Record<string, SimTime>
  /** When it last sent an aircraft to look into each enemy base. */
  looksSent: Record<string, SimTime>
  /** Its own bases its heavy ships were moved from after the enemy looked at them, and until when it sends none back. */
  vacated: Record<string, SimTime>
  /** Where its own heavy ships were torpedoed by submarines while that is remembered, the first first. */
  torpedoed: { at: Position; time: SimTime }[]
  /** Its carriers' last raid on each enemy base, while that is remembered. */
  raids: Record<string, RaidMade>
  /** The merchantmen last seen in each of his harbours, in what they are worth, by a look or by airmen raiding the base, and when. */
  merchants?: Record<string, { worth: number; seen: SimTime }>
}

/** What a side's carriers did on a raid and what it cost them, in what ships are worth. */
export interface RaidMade {
  time: SimTime
  /** Its ships, until they are all in port again and what became of them is counted. */
  ships?: string[]
  /** What was believed there as it sailed, and what of that the airmen claim to have destroyed. */
  expected: number
  gained: number
  cost: number
}

export interface PlacedGroup {
  at: Position
  /** The base it is thought to lie at, where it is not at sea. */
  baseId?: string
  /** How many of each type; a share of a ship where the staff can't say which base holds her. */
  types: Partial<Record<ShipType, number>>
  /** When they were seen; for those placed by the list, when any were last seen to go to that base, or counted there, if ever. */
  asOf?: SimTime
  from: 'contact' | 'lastSeen' | 'list' | 'look' | 'signals'
  /** Every base he might keep them at has been looked into lately, and they were not there. */
  notFound?: true
}

export interface BelievedGarrison {
  men: number
  /** What each is thought to be worth, as the formations' quality is given. */
  quality: number
  asOf: SimTime
  from: 'fought' | 'landingSeen' | 'patrols' | 'record'
}

export interface BelievedField {
  /** The most aircraft it has been seen to send or put up while that is remembered. */
  aircraft: number
  asOf: SimTime
  /** Those of them seen to be of a kind that sinks ships under way, how far such aircraft reach, and when they were last met. */
  strikers?: { aircraft: number; asOf: SimTime; reachNmi: number }
  /** The staff believes it out of use until then: its own ships shelled it enough. */
  outUntil?: SimTime
  /** The aircraft were counted on the ground, on a film. */
  counted?: true
}

interface SeenGoingIn {
  contactId: number
  time: SimTime
  men: number
}

/** A new ship is on the staff's list of the enemy this long after she joined. */
const LISTED_AFTER_SECONDS = 60 * SECONDS_PER_DAY
/** Ships of a type seen within this long of each other are different ships. */
const SEEN_TOGETHER_SECONDS = 24 * 3600
/**
 * A force seen within this long is still at sea where it was seen; after that it is thought to have gone in to a port as near as it
 * could steam to in that time, and one seen further from any was passing. Measured in two wars of 200 days from June 1942
 * (`doc/verification.md`, "Harbour scouting, put right"): of the worth last seen within 150 miles of a port about half was still
 * near there from three days to four weeks later, with others come in for those gone; of that seen over 350 miles from any, nearly
 * nothing was after a day.
 */
const AT_SEA_SECONDS = 12 * 3600
const GOING_IN_NMI = 150
const HABIT_SECONDS = 60 * SECONDS_PER_DAY
/** What a look counted in a harbour is taken to be there still for this long (judgement: the ships at Rabaul were a quarter fewer after eight days). */
export const LOOK_HOLDS_SECONDS = 7 * SECONDS_PER_DAY
/** A contact this near a base before it was looked into may be of the ships counted there. */
const SAME_SHIPS_NMI = 60
/**
 * Ships placed by the list alone count in full for so long after any were last seen to be at that base, and then for less
 * and less, down to a share: a guess weeks old makes a staff careful and doesn't stop it (judgement).
 */
const GUESS_FULL_SECONDS = 14 * SECONDS_PER_DAY
const GUESS_FADES_SECONDS = 28 * SECONDS_PER_DAY
const GUESS_LEAST = 1 / 3
/** The staff remembers for this long that the enemy looked at a base of its own (judgement: Truk was looked at in the first week of February 1944 and struck on the 17th). */
export const LOOKED_AT_SECONDS = 14 * SECONDS_PER_DAY
/**
 * And for this long where a submarine torpedoed one of its own heavy ships (judgement: Saratoga was hit on 31 August 1942 and Wasp and
 * North Carolina on 15 September, in the same waters).
 */
const TORPEDOED_SECONDS = 15 * SECONDS_PER_DAY
/** A raid by its carriers is remembered for this long, what it found and what it cost counting in full for half of it and then for less and less (judgement). */
const RAID_REMEMBERED_SECONDS = 120 * SECONDS_PER_DAY
/** A raid whose ships aren't all in port again by now is counted as it stands. */
const RAID_OUT_SECONDS = 30 * SECONDS_PER_DAY
/** What a ship brought home damaged costs of what she is worth (judgement). */
const HURT_SHARE = 0.5
/** Raids on bases within this of each other go through the same waters. */
const RAID_WATERS_NMI = 300
/** Signals intelligence of an operation places his carriers for this long. */
const WARNING_SECONDS = 20 * SECONDS_PER_DAY
/**
 * The men a transport seen going in is taken to carry, and a landing no one saw coming. The first is the mean of the landings
 * of the war read for it: 114 transports put about 67,900 men ashore at Vigan, Aparri, Legaspi, Guam, Kota Bharu and Lingayen
 * in December 1941 and at Guadalcanal in November 1942 (`doc/data/sources.md`).
 */
const MEN_PER_TRANSPORT_SEEN = 600
const UNSEEN_LANDING_MEN = 1000
/** Ships this near a base are going in to it, and those seen this long before a landing were part of it. */
const OFF_BASE_SEEN_NMI = 30
const LANDING_SEEN_SECONDS = 3 * SECONDS_PER_DAY
/** How much of the way to the truth troops in contact come in a day. */
const ASHORE_LEARN = 0.25
/** The staff sends this many men for each it thinks is there. */
export const MEN_FOR_EACH = 2.5
/** And this many where a landing is overdue, or for its men ashore to attack. */
export const MEN_FOR_EACH_OVERDUE = 1.5
const UNKNOWN_FIELD_AIRCRAFT = 24
const FIELD_MEMORY_SECONDS = 14 * SECONDS_PER_DAY
const NIGHTS_KEPT = 14

/** The types whose whereabouts the staff keeps a plot of. */
export const HEAVY_TYPES: readonly ShipType[] = ['battlecruiser', 'battleship', 'escortCarrier', 'fleetCarrier', 'heavyCruiser', 'lightCarrier']
const other = (side: Side): Side => (side === 'japan' ? 'allies' : 'japan')

export function newEstimate(): StaffEstimate {
  return { claims: [], covers: [], dangers: [], groups: [], garrisons: {}, ashore: {}, fields: {}, nights: {}, goingIn: {}, habits: [], looks: {}, lookedAt: {}, looksSent: {}, vacated: {}, torpedoed: [], raids: {} }
}

/** As the war opens: his fields the scenario has aircraft at are known to be used, not by how many. */
export function openEstimates(state: SimState, world: World): void {
  const used = new Set((world.data.scenarios[state.scenario ?? '']?.airGroups ?? []).flatMap(group => group.base ?? []))
  for (const base of state.bases) if (used.has(base.id)) state.estimates[other(base.side)].fields[base.id] = { aircraft: UNKNOWN_FIELD_AIRCRAFT, asOf: state.time }
}

type NavyLists = Partial<Record<Navy, Partial<Record<ShipType, number>>>>
const lists = new WeakMap<GameData, Map<string, NavyLists>>()

/**
 * The enemy's ships by type that a side's staff knows to be in the theatre: those of his navies on the scenario's
 * lists as the war opened, each still elsewhere counted from the day she arrives, and each new ship from some weeks
 * after she joined; less those recalled. Read from the data alone, never from the war.
 */
export function listed(data: GameData, scenarioId: string | undefined, side: Side, time: SimTime): Partial<Record<ShipType, number>> {
  const counts: Partial<Record<ShipType, number>> = {}
  for (const types of Object.values(listedByNavy(data, scenarioId, side, time))) for (const [type, count] of Object.entries(types) as [ShipType, number][]) counts[type] = (counts[type] ?? 0) + count
  return counts
}

/** The same by navy. */
function listedByNavy(data: GameData, scenarioId: string | undefined, side: Side, time: SimTime): NavyLists {
  let known = lists.get(data)
  if (!known) lists.set(data, (known = new Map()))
  const day = Math.floor(time / SECONDS_PER_DAY)
  const key = `${scenarioId}|${side}|${day}`
  const made = known.get(key)
  if (made) return made
  const scenario = data.scenarios[scenarioId ?? '']
  const from = new Map<string, SimTime>()
  if (scenario) {
    for (const id of [...scenario.forces.flatMap(force => force.ships), ...scenario.ports.flatMap(port => port.ships), ...scenario.laidUp.map(each => each.ship)]) from.set(id, -Infinity)
    for (const each of scenario.elsewhere) from.set(each.ship, each.arrives ? timeOfDate(each.arrives.date) : Infinity)
    for (const [id, ship] of Object.entries(data.ships)) if (!from.has(id) && ship.whatIf === undefined) from.set(id, timeOfDate(ship.joins?.date ?? ship.commissioned) + LISTED_AFTER_SECONDS)
  }
  const counts: NavyLists = {}
  for (const [id, since] of from) {
    const ship = data.ships[id]
    const type = ship && data.classes[ship.class]?.type
    if (!type || sideOf(ship.navy) === side || UNCOUNTED.has(type) || since > time || (ship.leaves !== undefined && timeOfDate(ship.leaves) <= time)) continue
    const types = (counts[ship.navy] ??= {})
    types[type] = (types[type] ?? 0) + 1
  }
  if (known.size > 64) known.clear()
  known.set(key, counts)
  return counts
}

/** The enemy's ships of each type a side has in its contacts and its looks of the last day, made out well enough to tell. */
function seenLately(state: SimState, world: World, side: Side): Partial<Record<ShipType, number>> {
  const seen: Partial<Record<ShipType, number>> = {}
  const add = (types: PlacedGroup['types'] | undefined): void => {
    for (const [type, count] of Object.entries(types ?? {}) as [ShipType, number][]) seen[type] = (seen[type] ?? 0) + count
  }
  // Only a film is a count that can be held against a claim: a number made out by eye is a third too many as often as not.
  const looks = Object.values(state.estimates[side].looks).flatMap(([look]) => (look?.film && state.time - look.time <= SEEN_TOGETHER_SECONDS ? [look] : []))
  for (const look of looks) add(look.types)
  for (const contact of state.contacts) {
    if (contact.side !== side || state.time - contact.lastSeen > SEEN_TOGETHER_SECONDS) continue
    // Last seen before a harbour close by was looked into: she may be one of those counted there.
    if (looks.some(look => contact.lastSeen <= look.time && distanceNmi(contact.position, world.data.bases[look.baseId]?.position ?? contact.position) <= SAME_SHIPS_NMI)) continue
    add(contact.estimate.types)
  }
  return seen
}

/** How many of a type a side claims to have sunk, of the claims it still believes. */
export function claimedSunk(state: SimState, side: Side, type: ShipType): number {
  return state.estimates[side].claims.reduce((count, each) => count + (each.type === type && each.struck === undefined ? 1 : 0), 0)
}

/** How many of each type a side's staff believes the enemy has afloat in the theatre. */
export function afloat(state: SimState, world: World, side: Side): Partial<Record<ShipType, number>> {
  const seen = seenLately(state, world, side)
  const counts: Partial<Record<ShipType, number>> = {}
  const onList = listed(world.data, state.scenario, side, state.time)
  for (const type of new Set([...Object.keys(onList), ...Object.keys(seen)]) as Set<ShipType>) {
    if (UNCOUNTED.has(type)) continue
    counts[type] = Math.max(seen[type] ?? 0, (onList[type] ?? 0) - claimedSunk(state, side, type))
  }
  return counts
}

/** Claims the count won't bear are struck out: the oldest first, those only claimed before those seen to sink. */
function strikeByCount(state: SimState, world: World, side: Side): void {
  const seen = seenLately(state, world, side)
  const onList = listed(world.data, state.scenario, side, state.time)
  for (const [type, count] of Object.entries(seen) as [ShipType, number][]) {
    while ((onList[type] ?? 0) - claimedSunk(state, side, type) < count) {
      const standing = state.estimates[side].claims.filter(each => each.type === type && each.struck === undefined && !each.held)
      const wrong = standing.find(each => each.grounds === 'claimed') ?? standing[0]
      if (!wrong) break
      wrong.struck = 'count'
    }
  }
}

/** Where a side's signals intelligence places enemy ships, where it has warning of them. */
function signalled(state: SimState, world: World, side: Side, left: Partial<Record<ShipType, number>>): PlacedGroup[] {
  const warned = side === 'allies' && state.drawOut?.known && state.time - state.drawOut.time < WARNING_SECONDS ? state.drawOut : undefined
  const at = warned && world.data.bases[warned.base]?.position
  if (!warned || !at) return []
  const types: PlacedGroup['types'] = {}
  for (const type of ['fleetCarrier', 'lightCarrier'] as const) if ((left[type] ?? 0) > 0) types[type] = left[type] as number
  return Object.keys(types).length > 0 ? [{ at: { ...at }, types, asOf: warned.time, from: 'signals' }] : []
}

const heavyOf = (types: Partial<Record<ShipType, number>>): PlacedGroup['types'] => Object.fromEntries(HEAVY_TYPES.flatMap(type => ((types[type] ?? 0) > 0 ? [[type, types[type]]] : [])))
const shipsIn = (types: PlacedGroup['types']): number => Object.values(types).reduce((sum, count) => sum + count, 0)

/** The latest look into an enemy base, while what it counted is taken to be there. */
function looked(state: SimState, side: Side, baseId: string): Look | undefined {
  const look = state.estimates[side].looks[baseId]?.[0]
  return look && state.time - look.time < LOOK_HOLDS_SECONDS ? look : undefined
}

/**
 * How many heavy ships were seen to go to a port, for less each day until it is forgotten: the most seen about the same time, as
 * those seen again another day may be the same ships.
 */
function seenToGo(state: SimState, habits: readonly StaffEstimate['habits'][number][]): number {
  return Math.max(0, ...habits.map(({ time }) => habits.reduce((sum, each) => sum + (Math.abs(each.time - time) <= SEEN_TOGETHER_SECONDS ? each.ships : 0), 0) * (1 - (state.time - time) / HABIT_SECONDS)))
}

/**
 * The kind of port a side takes a base for: its own as it is, and the enemy's as it was when it was last looked into, or
 * as the war opened. What he has built since is his secret.
 */
export function portSeen(state: SimState, world: World, side: Side, base: BaseState): Base['port'] {
  const record = world.data.bases[base.id]
  if (!record?.ports) return record?.port ?? 'anchorage'
  return portNow(world.data, base, base.side === side ? state.time : Math.max(state.startTime, state.estimates[side].looks[base.id]?.[0]?.time ?? -Infinity))
}

/**
 * The plot of the enemy's heavy ships: those seen or counted in a harbour, the latest first, those signals give away, and
 * the rest at his bases.
 */
function placeGroups(state: SimState, world: World, side: Side): void {
  const estimate = state.estimates[side]
  const left = heavyOf(afloat(state, world, side))
  const groups: PlacedGroup[] = []
  const put = (group: PlacedGroup): void => {
    groups.push(group)
    for (const [type, count] of Object.entries(group.types) as [ShipType, number][]) left[type] = Math.max(0, (left[type] ?? 0) - count)
  }
  const ports = state.bases.flatMap(base => {
    const record = world.data.bases[base.id]
    const port = portSeen(state, world, side, base)
    return base.side !== side && record && port !== 'anchorage' ? [{ id: base.id, record, fleet: port === 'fleetBase' }] : []
  })
  estimate.habits = estimate.habits.filter(each => state.time - each.time < HABIT_SECONDS)
  const seen: { time: SimTime; place: () => void }[] = []
  // Those contacts and looks still on the plot themselves, whose ships are not to be put at the port a second time.
  const placed = new Set<number>()
  for (const contact of state.contacts) {
    if (contact.side !== side || !contact.estimate.types) continue
    const types = heavyOf(contact.estimate.types)
    const ships = shipsIn(types)
    const age = state.time - contact.lastSeen
    if (ships === 0 || age > FORGOTTEN_AFTER_SECONDS) continue
    if (age <= AT_SEA_SECONDS) {
      seen.push({ time: contact.lastSeen, place: () => put({ at: { ...contact.position }, types, asOf: contact.lastSeen, from: 'contact' }) })
      continue
    }
    let nearest: { id: string; at: Position; nmi: number } | undefined
    for (const { id, record } of ports) {
      const nmi = distanceNmi(contact.position, record.position)
      if (!nearest || nmi < nearest.nmi) nearest = { id, at: record.position, nmi }
    }
    // The port has been looked into since: what was counted there has her in it, if she went.
    if (!nearest || (looked(state, side, nearest.id)?.time ?? -Infinity) >= contact.lastSeen) continue
    if (nearest.nmi > GOING_IN_NMI) {
      seen.push({ time: contact.lastSeen, place: () => put({ at: { ...contact.position }, types, asOf: contact.lastSeen, from: 'lastSeen' }) })
      continue
    }
    const { id, at } = nearest
    seen.push({ time: contact.lastSeen, place: () => put({ at: { ...at }, baseId: id, types, asOf: contact.lastSeen, from: 'lastSeen' }) })
    placed.add(contact.id)
    if (!estimate.habits.some(each => each.contactId === contact.id)) estimate.habits.push({ baseId: id, contactId: contact.id, time: contact.lastSeen, ships })
  }
  for (const base of state.bases) {
    const look = base.side === side ? undefined : looked(state, side, base.id)
    const at = world.data.bases[base.id]?.position
    if (!look || !at || shipsIn(heavyOf(look.types)) === 0) continue
    // No more than are believed afloat, less those seen elsewhere since.
    seen.push({
      time: look.time, place: () => {
        const types = heavyOf(Object.fromEntries(Object.entries(heavyOf(look.types)).map(([type, count]) => [type, Math.min(count, left[type as ShipType] ?? 0)])))
        if (shipsIn(types) > 0) put({ at: { ...at }, baseId: base.id, types, asOf: look.time, from: 'look' })
      },
    })
    placed.add(look.id)
  }
  for (const { place } of seen.sort((a, b) => b.time - a.time)) place()
  for (const group of signalled(state, world, side, left)) put(group)
  // The rest lie where so many were seen to go, and those nobody has seen evenly at his fleet bases: a force seen going by a
  // port is so many ships there, and says nothing of the others.
  const bases = ports.flatMap(({ id, record, fleet }) => {
    const habits = estimate.habits.filter(each => each.baseId === id)
    if (!fleet && habits.length === 0) return []
    const look = looked(state, side, id)
    const lastSeen = Math.max(-Infinity, ...habits.map(each => each.time), ...(estimate.looks[id] ?? []).flatMap(each => (shipsIn(heavyOf(each.types)) > 0 ? [each.time] : [])))
    return [{
      id, record, navy: holderNavy(record, state.time), types: {} as PlacedGroup['types'], lastSeen,
      seen: seenToGo(state, habits.filter(each => !placed.has(each.contactId))),
      fleet,
      // One the side's own bombers can reach in strength is no anchorage for a fleet, as its own staff would not lie at such a one.
      bombed: strikeAircraftNear(state, world, side, record.position) >= HOLDS_THE_DAY,
      // What was there was counted, unless cloud hid part of it.
      counted: look !== undefined && !look.partial,
    }]
  })
  const byNavy = Object.entries(listedByNavy(world.data, state.scenario, side, state.time)) as [Navy, Partial<Record<ShipType, number>>][]
  const missing = new Set<string>()
  const unplaced = shipsIn(left)
  for (const [type, count] of Object.entries(left) as [ShipType, number][]) {
    const total = byNavy.reduce((sum, [, types]) => sum + (types[type] ?? 0), 0)
    for (const [navy, types] of byNavy) {
      const ships = total > 0 ? (count * (types[type] ?? 0)) / total : 0
      if (ships <= 0) continue
      const own = bases.filter(each => each.navy !== undefined && PORTS_OF[navy].includes(each.navy))
      const all = own.length > 0 ? own : bases
      const open = all.some(each => !each.bombed) ? all.filter(each => !each.bombed) : all
      const unseen = open.filter(each => !each.counted)
      const among = unseen.length > 0 ? unseen : open
      const known = among.reduce((sum, each) => sum + each.seen, 0)
      const even = Math.max(0, unplaced - known) / Math.max(1, among.filter(each => each.fleet).length)
      const likely = among.reduce((sum, each) => sum + each.seen + (each.fleet ? even : 0), 0)
      for (const base of among) {
        const share = ships * (likely > 0 ? (base.seen + (base.fleet ? even : 0)) / likely : 1 / among.length)
        if (share > 0) base.types[type] = (base.types[type] ?? 0) + share
        if (unseen.length === 0) missing.add(base.id)
      }
    }
  }
  for (const { id, record, types, lastSeen } of bases) if (Object.keys(types).length > 0) groups.push({ at: { ...record.position }, baseId: id, types, ...(lastSeen > -Infinity && { asOf: lastSeen }), from: 'list', ...(missing.has(id) && { notFound: true as const }) })
  estimate.groups = groups
}

/** How far a placement is believed when an operation is weighed: one by the list alone counts for less the longer nobody has seen a ship of his there. */
export function believedShare(state: SimState, group: PlacedGroup): number {
  if (group.from !== 'list') return 1
  const over = state.time - (group.asOf ?? state.startTime) - GUESS_FULL_SECONDS
  return over <= 0 ? 1 : Math.max(GUESS_LEAST, 1 - ((1 - GUESS_LEAST) * over) / GUESS_FADES_SECONDS)
}

/** What a side has seen of an enemy base goes into its picture, which is drawn again. The film of a look takes the place of what its crew counted by eye. */
export function fileLook(state: SimState, world: World, side: Side, look: Look): void {
  const estimate = state.estimates[side]
  estimate.looks[look.baseId] = [look, ...(estimate.looks[look.baseId] ?? []).filter(each => each.id !== look.id)].sort((a, b) => b.time - a.time).slice(0, 2)
  // What was thought of the base before is settled by what was there.
  if (look.film) merchantsSeen(state, side, look.baseId, look.types, look.time)
  const ships = shipsIn(heavyOf(look.types))
  estimate.habits = estimate.habits.filter(each => each.baseId !== look.baseId || each.time > look.time || (look.partial === true && each.contactId !== look.id))
  if (ships > 0) estimate.habits.push({ baseId: look.baseId, contactId: look.id, time: look.time, ships })
  if (look.aircraft !== undefined && (estimate.fields[look.baseId]?.asOf ?? -Infinity) <= look.time) {
    const known = estimate.fields[look.baseId]
    if (look.aircraft === 0 && !look.partial) delete estimate.fields[look.baseId]
    else if (look.aircraft > 0) {
      const { strikers, ...rest } = known ?? {}
      estimate.fields[look.baseId] = { ...rest, aircraft: look.aircraft, asOf: look.time, counted: true, ...(strikers && { strikers: { ...strikers, aircraft: Math.min(strikers.aircraft, look.aircraft) } }) }
    }
  }
  strikeByCount(state, world, side)
  placeGroups(state, world, side)
}

const MERCHANT_TYPES: readonly ShipType[] = ['cargoShip', 'oiler', 'transport']
/** Merchantmen seen in a harbour are looked for there for less day by day, until so long after (judgement: a voyage's time in port and more). */
const MERCHANTS_HELD_SECONDS = 20 * SECONDS_PER_DAY

/** What was seen in an enemy harbour of merchantmen. */
export function merchantsSeen(state: SimState, side: Side, baseId: string, types: Partial<Record<ShipType, number>>, time = state.time): void {
  const merchants = (state.estimates[side].merchants ??= {})
  if ((merchants[baseId]?.seen ?? -Infinity) > time) return
  const worth = worthOf(Object.fromEntries(MERCHANT_TYPES.map(type => [type, types[type] ?? 0])))
  if (worth > 0) merchants[baseId] = { worth, seen: time }
  else delete merchants[baseId]
}

/** What the merchantmen believed to lie in an enemy harbour are worth, less the longer ago they were seen. */
export function merchantsWorth(state: SimState, side: Side, baseId: string): number {
  const known = state.estimates[side].merchants?.[baseId]
  return known ? known.worth * Math.max(0, 1 - (state.time - known.seen) / MERCHANTS_HELD_SECONDS) : 0
}

/** Whether a side has moved its heavy ships from a base of its own because the enemy looked at it, and sends none back yet. */
export const vacated = (state: SimState, side: Side, baseId: string): boolean => (state.estimates[side].vacated[baseId] ?? -Infinity) > state.time

/** The men and worth the data stations at a base as the war opens, the men of a formation made from another counted once. */
function onRecord(data: GameData, baseId: string, holder: Side, time: SimTime): Pick<BelievedGarrison, 'men' | 'quality'> {
  const there: Troops[] = []
  for (const [unitId, unit] of Object.entries(data.groundUnits)) {
    if (sideOf(unit.navy) === holder && unit.stations.findLast(station => timeOfDate(station.from) <= time)?.base === baseId) there.push({ unitId, men: unit.men })
  }
  for (const { unitId, men } of there) {
    let need = men
    for (const earlier of data.groundUnits[unitId]?.formedFrom ?? []) {
      const from = there.find(each => each.unitId === earlier)
      if (!from) continue
      const share = Math.min(from.men, need)
      from.men -= share
      need -= share
    }
  }
  const men = menOf(there)
  return { men, quality: men > 0 ? strengthOf(data, there) / men : 1 }
}

/** What a side's staff believes holds an enemy base: what the war has taught it, or what the lists had there as it opened. */
export function believedGarrison(state: SimState, world: World, side: Side, baseId: string): BelievedGarrison {
  return state.estimates[side].garrisons[baseId] ?? { ...onRecord(world.data, baseId, other(side), state.startTime), asOf: state.startTime, from: 'record' }
}

/** What that garrison is believed to be worth, in men of the first quality. */
export function believedStrength(state: SimState, world: World, side: Side, baseId: string): number {
  const { men, quality } = believedGarrison(state, world, side, baseId)
  return men * quality
}

/** The enemy has landed on a side's base, or taken it: the side counts the men it saw going in. */
export function landingSeen(state: SimState, base: BaseState, which: 'ashore' | 'garrisons', by: Side = base.ashore?.side ?? base.side): void {
  const estimate = state.estimates[other(by)]
  const men = (estimate.goingIn[base.id] ?? []).reduce((sum, each) => sum + (state.time - each.time <= LANDING_SEEN_SECONDS ? each.men : 0), 0)
  estimate[which][base.id] = { men: men > 0 ? men : UNSEEN_LANDING_MEN, quality: 1, asOf: state.time, from: 'landingSeen' }
}

/** A base has changed hands: the loser's staff judges what holds it now from what it knew of the men ashore. */
export function baseFell(state: SimState, base: BaseState, to: Side): void {
  const loser = state.estimates[other(to)]
  const believed = loser.ashore[base.id]
  if (believed) loser.garrisons[base.id] = believed
  else landingSeen(state, base, 'garrisons', to)
  delete loser.ashore[base.id]
  delete state.estimates[to].garrisons[base.id]
  delete state.estimates[to].fields[base.id]
}

/** A landing thrown back before a day's fighting was done: its staff learns at least that the men it sent were not enough. */
export function thrownBack(state: SimState, world: World, base: BaseState, side: Side, men: number): void {
  const believed = believedGarrison(state, world, side, base.id)
  if (believed.men < men * MEN_FOR_EACH) state.estimates[side].garrisons[base.id] = { ...believed, men: Math.round(men * MEN_FOR_EACH), asOf: state.time, from: 'fought' }
}

/**
 * A raid by aircraft flying from the shore: the side raided puts it down to the enemy's nearest field they could have
 * come from of those it already believes in use, and to the nearest of any only where none of those would do.
 */
export function raidedFrom(state: SimState, world: World, side: Side, raid: Flight, aircraft: number, at: Position): void {
  if ('shipId' in raid.home) return
  const reach = Math.max(0, ...raid.parts.map(part => world.data.aircraft[squadronOf(state, part.squadronId)?.aircraft ?? '']?.radiusNmi ?? 0))
  const used = new Set(fieldsInUse(state, side).map(({ base }) => base.id))
  let nearest: { id: string; nmi: number; used: boolean } | undefined
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side === side || !record?.airfield) continue
    const nmi = distanceNmi(at, record.position)
    const known = used.has(base.id)
    if (nmi <= reach && (!nearest || (known && !nearest.used) || (known === nearest.used && nmi < nearest.nmi))) nearest = { id: base.id, nmi, used: known }
  }
  if (!nearest) return
  fieldUsed(state, side, nearest.id, aircraft)
  // The kinds that came are known to those they came for, and how far such aircraft go to the staff.
  const met = { aircraft: 0, reachNmi: 0 }
  for (const part of raid.parts) {
    const type = world.data.aircraft[squadronOf(state, part.squadronId)?.aircraft ?? '']
    if (!type || !strikesShips(type)) continue
    met.aircraft += part.count
    met.reachNmi = Math.max(met.reachNmi, type.radiusNmi)
  }
  if (met.aircraft === 0) return
  const field = state.estimates[side].fields[nearest.id] as BelievedField
  const known = field.strikers
  // The raid has had its losses by now: as many of those that came as are left of that kind.
  const came = Math.round((aircraft * met.aircraft) / Math.max(1, raid.parts.reduce((sum, part) => sum + part.count, 0)))
  field.strikers = { aircraft: Math.max(came, known?.aircraft ?? 0), asOf: state.time, reachNmi: Math.max(met.reachNmi, known?.reachNmi ?? 0) }
}

/** Aircraft have been seen to come from, or to be at, an enemy field. */
export function fieldUsed(state: SimState, side: Side, baseId: string, aircraft: number): void {
  if (aircraft <= 0) return
  const { fields } = state.estimates[side]
  const known = fields[baseId]
  if (!known || aircraft >= known.aircraft) {
    fields[baseId] = { ...known, aircraft, asOf: state.time }
    delete (fields[baseId] as BelievedField).counted
  }
  // Fewer than the most it has shown says it is still used.
  else known.asOf = state.time
}

/** The enemy bases whose fields a side believes in use now, with the aircraft it believes at each. */
export function fieldsInUse(state: SimState, side: Side): { base: BaseState; aircraft: number; strikers?: { aircraft: number; reachNmi: number } }[] {
  const { fields } = state.estimates[side]
  return state.bases.flatMap(base => {
    const field = base.side === side ? undefined : fields[base.id]
    return field && field.aircraft > 0 && (field.outUntil ?? -Infinity) <= state.time ? [{ base, aircraft: field.aircraft, ...(field.strikers && { strikers: field.strikers }) }] : []
  })
}

/** The dusk a night at a place began with, as near as local time gives it: six in the evening. */
export function duskOf(time: SimTime, at: Position): SimTime {
  const local = time / 3600 + at.lon / 15
  return Math.round((Math.floor((local - 12) / 24) * 24 + 18 - at.lon / 15) * 3600)
}

/** The men a contact near a base is judged to be bringing: its transports', or a fast force's. */
function menAboard(contact: Contact): { men: number; transports: boolean } {
  const types = contact.estimate.types ?? {}
  if ((types.transport ?? 0) > 0) return { men: (types.transport as number) * MEN_PER_TRANSPORT_SEEN, transports: true }
  return { men: (types.destroyer ?? 0) * FAST_TROOPS.destroyer + (types.lightCruiser ?? 0) * FAST_TROOPS.lightCruiser, transports: false }
}

/**
 * Transports counted at one base have come to another: they were on their way past the first, and their men are taken off
 * what was thought to have gone in there, unless a landing was made there after they came. No ship lands her men twice.
 */
function wentPast(state: SimState, world: World, contact: Contact, at: BaseState): void {
  const estimate = state.estimates[contact.side]
  for (const [id, seen] of Object.entries(estimate.goingIn)) {
    const index = id === at.id ? -1 : seen.findIndex(each => each.contactId === contact.id)
    const before = seen[index]
    const base = state.bases.find(each => each.id === id)
    const there = world.data.bases[id]?.position
    if (!before || !base || !there || distanceNmi(there, contact.position) <= OFF_BASE_SEEN_NMI || [base.landedOn, base.taken].some(since => since !== undefined && since >= before.time)) continue
    seen.splice(index, 1)
    if (seen.length === 0) delete estimate.goingIn[id]
    // What was learnt of the place since, on the ground, stands.
    const believed = estimate.garrisons[id]
    if (base.side !== contact.side && believed?.from === 'landingSeen') estimate.garrisons[id] = { ...believed, men: Math.max(0, believed.men - before.men) }
  }
}

/** Once an hour: which enemy forces a side has seen go in to a base, and by night. */
export function hourOfEstimates(state: SimState, world: World): void {
  for (const contact of state.contacts) {
    const { types } = contact.estimate
    if (!types || state.time - contact.lastSeen >= 3600 || Object.keys(types).every(type => type === 'submarine')) continue
    const estimate = state.estimates[contact.side]
    for (const base of state.bases) {
      const at = world.data.bases[base.id]?.position
      if (!at || Math.abs(at.lat - contact.position.lat) > 0.6 || distanceNmi(at, contact.position) > OFF_BASE_SEEN_NMI) continue
      const { men, transports } = menAboard(contact)
      if (transports) wentPast(state, world, contact, base)
      const seen = (estimate.goingIn[base.id] ??= [])
      const before = seen.find(each => each.contactId === contact.id)
      const more = men - (before?.men ?? 0)
      if (before) before.men = Math.max(before.men, men)
      else seen.push({ contactId: contact.id, time: state.time, men })
      if (transports && more > 0) {
        // Those that come after the landing, or to a base he holds, add to what is there.
        if (base.side === contact.side) {
          const ashore = estimate.ashore[base.id]
          if (ashore) estimate.ashore[base.id] = { ...ashore, men: ashore.men + more, asOf: state.time }
        } else estimate.garrisons[base.id] = { ...believedGarrison(state, world, contact.side, base.id), asOf: state.time, from: 'landingSeen' }
        if (base.side !== contact.side) (estimate.garrisons[base.id] as BelievedGarrison).men += more
      }
      if ((base.side === contact.side || base.ashore) && lightAt(state.time, at).daylight < 0.5) {
        const nights = (estimate.nights[base.id] ??= [])
        const dusk = duskOf(state.time, at)
        const worth = worthOf(types)
        const last = nights.at(-1)
        if (last?.dusk === dusk) last.worth = Math.max(last.worth, worth)
        else nights.push({ dusk, worth })
        if (nights.length > NIGHTS_KEPT) nights.shift()
      }
    }
  }
}

/** What a side believes of some of the enemy's men, a day's learning nearer the truth. */
function learn(world: World, state: SimState, believed: BelievedGarrison, troops: readonly Troops[], from: 'fought' | 'patrols'): BelievedGarrison {
  const men = menOf(troops)
  const quality = men > 0 ? strengthOf(world.data, troops) / men : believed.quality
  return { men: Math.round(believed.men + ASHORE_LEARN * (men - believed.men)), quality: believed.quality + ASHORE_LEARN * (quality - believed.quality), asOf: state.time, from }
}

/** Troops in contact with the enemy learn what is in front of them, some of the way each day. */
function learnAshore(state: SimState, world: World): void {
  for (const base of state.bases) {
    for (const side of SIDES) if (!base.ashore || base.side !== side) delete state.estimates[side].ashore[base.id]
    if (!base.ashore) continue
    const attacker = state.estimates[base.ashore.side]
    attacker.garrisons[base.id] = learn(world, state, believedGarrison(state, world, base.ashore.side, base.id), base.garrison, 'fought')
    const defender = state.estimates[base.side]
    if (!defender.ashore[base.id]) landingSeen(state, base, 'ashore')
    defender.ashore[base.id] = learn(world, state, defender.ashore[base.id] as BelievedGarrison, base.ashore.troops, 'fought')
  }
}

/**
 * A garrison with a road to an enemy's base learns by its patrols, and from the air, what holds it: as fast as men in
 * contact do, which comes to most of the truth in the six days it took to find Bataan's withdrawal out. A place its own
 * men have been driven from, or that is being fought for, is learnt of in the fighting; a garrison that has marched out
 * is found to have gone by the rule for that (`leftEmpty`).
 */
function learnByRoad(state: SimState, world: World): void {
  const bases = new Map(state.bases.map(base => [base.id, base]))
  const known = new Set<BaseState>()
  for (const { between, crossing } of Object.values(world.data.landRoutes)) {
    if (crossing && !crossing.causeway) continue
    const ends = between.map(id => bases.get(id))
    for (const [index, base] of ends.entries()) {
      const from = ends[1 - index]
      if (!base || !from || from.side === base.side || menOf(from.garrison) === 0 || known.has(base) || base.ashore?.side === from.side || (base.leftEmpty !== undefined && menOf(base.garrison) === 0)) continue
      known.add(base)
      state.estimates[from.side].garrisons[base.id] = learn(world, state, believedGarrison(state, world, from.side, base.id), base.garrison, 'patrols')
    }
  }
}

/** The staff's picture for the day, made before it orders anything. `fought` is false on the day the war opens, when no day's fighting has passed. */
export function dayOfEstimates(state: SimState, world: World, fought = true): void {
  if (fought) {
    learnAshore(state, world)
    learnByRoad(state, world)
  }
  for (const side of SIDES) {
    const estimate = state.estimates[side]
    for (const [id, field] of Object.entries(estimate.fields)) {
      if (state.time - field.asOf >= FIELD_MEMORY_SECONDS) delete estimate.fields[id]
      else if (field.strikers && state.time - field.strikers.asOf >= FIELD_MEMORY_SECONDS) delete field.strikers
    }
    for (const [id, seen] of Object.entries(estimate.goingIn)) {
      const kept = seen.filter(each => state.time - each.time <= LANDING_SEEN_SECONDS || state.contacts.some(contact => contact.id === each.contactId))
      if (kept.length > 0) estimate.goingIn[id] = kept
      else delete estimate.goingIn[id]
    }
    // A base that has changed hands is neither to be looked into nor known to have been.
    for (const base of state.bases) {
      if (base.side === side) delete estimate.looks[base.id]
      else delete estimate.lookedAt[base.id]
    }
    for (const [id, time] of Object.entries(estimate.lookedAt)) if (state.time - time >= LOOKED_AT_SECONDS) delete estimate.lookedAt[id]
    for (const [id, until] of Object.entries(estimate.vacated)) if (until <= state.time) delete estimate.vacated[id]
    strikeByCount(state, world, side)
    placeGroups(state, world, side)
    Object.assign(estimate, dangersOf(state, world, side))
    estimate.torpedoed = estimate.torpedoed.filter(each => state.time - each.time < TORPEDOED_SECONDS)
    countRaids(state, world, side)
  }
}

/** Counts what each raid of a side's carriers has cost it in ships once they are in port, and forgets the old ones. */
function countRaids(state: SimState, world: World, side: Side): void {
  const { raids } = state.estimates[side]
  for (const [id, raid] of Object.entries(raids)) {
    if (state.time - raid.time >= RAID_REMEMBERED_SECONDS) {
      delete raids[id]
      continue
    }
    if (!raid.ships) continue
    const ids = new Set(raid.ships)
    const ships = state.ships.filter(ship => ids.has(ship.id))
    if (state.time - raid.time < RAID_OUT_SECONDS && ships.some(ship => !ship.sunk && ship.base === undefined)) continue
    for (const ship of ships) {
      const type = classOf(world.data, ship.id)?.type
      if (type && (ship.sunk || ship.damage)) raid.cost += WARSHIP_VALUE[type] * (ship.sunk ? 1 : HURT_SHARE)
    }
    delete raid.ships
  }
}

/** Aircraft from one of a raid's carriers have struck its base: what they claim, and what of them was lost, in what ships are worth. */
export function raidStruck(state: SimState, side: Side, baseId: string, shipId: string, gained: number, cost: number): void {
  const raid = state.estimates[side].raids[baseId]
  if (!raid?.ships?.includes(shipId)) return
  raid.gained += gained
  raid.cost += cost
}

/** Whether a raid of the side's carriers is still out. */
export const raidIsOut = (state: SimState, side: Side): boolean => Object.values(state.estimates[side].raids).some(raid => raid.ships !== undefined)

/**
 * What a side's staff has learnt of raiding a base: the share of what is believed there it can expect to destroy, by its last raid on it,
 * and what raids there or on bases near cost, each for less once it is old. A raid that found nothing says nothing against one on
 * heavy ships counted there since.
 */
export function raidLearnt(state: SimState, world: World, side: Side, baseId: string): { share: number; cost: number } {
  const { looks, raids } = state.estimates[side]
  const at = world.data.bases[baseId]?.position
  const weightOf = (raid: RaidMade): number => Math.min(1, 2 * (1 - (state.time - raid.time) / RAID_REMEMBERED_SECONDS))
  let share = 1
  const own = raids[baseId]
  const look = looks[baseId]?.[0]
  const seenSince = own !== undefined && own.gained === 0 && look !== undefined && look.time > own.time && HEAVY_TYPES.some(type => (look.types[type] ?? 0) > 0)
  if (own && !seenSince) share = 1 - weightOf(own) * (1 - Math.min(1, own.gained / Math.max(0.01, own.expected)))
  let cost = 0
  for (const [id, raid] of Object.entries(raids)) {
    const there = world.data.bases[id]?.position
    if (at && there && distanceNmi(at, there) <= RAID_WATERS_NMI) cost = Math.max(cost, raid.cost * weightOf(raid))
  }
  return { share, cost }
}

/** The worth of the ships in a group, or any count of types, in a fight. */
export function worthOf(types: Partial<Record<ShipType, number>>): number {
  let worth = 0
  for (const [type, count] of Object.entries(types) as [ShipType, number][]) worth += WARSHIP_VALUE[type] * count
  return worth
}
