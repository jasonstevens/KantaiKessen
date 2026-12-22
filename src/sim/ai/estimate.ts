import type { Flight } from '../air/types.ts'
import { squadronOf } from '../air/squadrons.ts'
import { WARSHIP_VALUE } from '../combat/submarine.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { sideOf, timeOfDate } from '../data/check.ts'
import { type Danger, dangersOf } from '../logistics/routing.ts'
import { FAST_TROOPS } from '../data/lift.ts'
import { PORTS_OF, holderNavy } from '../data/ports.ts'
import type { GameData, Navy, ShipType } from '../data/schema.ts'
import { type Claim, UNCOUNTED } from '../detect/claims.ts'
import { FORGOTTEN_AFTER_SECONDS, type Contact } from '../detect/contacts.ts'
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
 * functions called at the moment of an action, and the fighting ashore (`ASHORE_LEARN`).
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
  /** The ports it has put heavy ships last seen near them to, which it thinks he uses. */
  habits: { baseId: string; contactId: number; time: SimTime; ships: number }[]
}

export interface PlacedGroup {
  at: Position
  /** The base it is thought to lie at, where it is not at sea. */
  baseId?: string
  /** How many of each type; a share of a ship where the staff can't say which base holds her. */
  types: Partial<Record<ShipType, number>>
  asOf: SimTime
  from: 'contact' | 'lastSeen' | 'list' | 'signals'
}

export interface BelievedGarrison {
  men: number
  /** What each is thought to be worth, as the formations' quality is given. */
  quality: number
  asOf: SimTime
  from: 'fought' | 'landingSeen' | 'record'
}

export interface BelievedField {
  /** The most aircraft it has been seen to send or put up while that is remembered. */
  aircraft: number
  asOf: SimTime
  /** Those of them seen to be of a kind that sinks ships under way, how far such aircraft reach, and when they were last met. */
  strikers?: { aircraft: number; asOf: SimTime; reachNmi: number }
  /** The staff believes it out of use until then: its own ships shelled it enough. */
  outUntil?: SimTime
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
/** A force seen within this long is still at sea where it was seen; after that it is thought to have gone in. */
const AT_SEA_SECONDS = 12 * 3600
const HABIT_SECONDS = 60 * SECONDS_PER_DAY
/** Signals intelligence of an operation places his carriers for this long. */
const WARNING_SECONDS = 20 * SECONDS_PER_DAY
/** The men a transport seen going in is taken to carry, and a landing no one saw coming. */
const MEN_PER_TRANSPORT_SEEN = 1000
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
  return { claims: [], covers: [], dangers: [], groups: [], garrisons: {}, ashore: {}, fields: {}, nights: {}, goingIn: {}, habits: [] }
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

/** The enemy's ships of each type a side has in its contacts of the last day, made out well enough to tell. */
function seenLately(state: SimState, side: Side): Partial<Record<ShipType, number>> {
  const seen: Partial<Record<ShipType, number>> = {}
  for (const contact of state.contacts) {
    if (contact.side !== side || state.time - contact.lastSeen > SEEN_TOGETHER_SECONDS) continue
    for (const [type, count] of Object.entries(contact.estimate.types ?? {}) as [ShipType, number][]) seen[type] = (seen[type] ?? 0) + count
  }
  return seen
}

/** How many of a type a side claims to have sunk, of the claims it still believes. */
export function claimedSunk(state: SimState, side: Side, type: ShipType): number {
  return state.estimates[side].claims.reduce((count, each) => count + (each.type === type && each.struck === undefined ? 1 : 0), 0)
}

/** How many of each type a side's staff believes the enemy has afloat in the theatre. */
export function afloat(state: SimState, world: World, side: Side): Partial<Record<ShipType, number>> {
  const seen = seenLately(state, side)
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
  const seen = seenLately(state, side)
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

/** The day's plot of the enemy's heavy ships: those seen, those that have gone in, those signals give away, and the rest at his fleet bases. */
function placeGroups(state: SimState, world: World, side: Side): void {
  const estimate = state.estimates[side]
  const left = Object.fromEntries(Object.entries(afloat(state, world, side)).filter(([type]) => HEAVY_TYPES.includes(type as ShipType))) as PlacedGroup['types']
  const groups: PlacedGroup[] = []
  const put = (group: PlacedGroup): void => {
    groups.push(group)
    for (const [type, count] of Object.entries(group.types) as [ShipType, number][]) left[type] = Math.max(0, (left[type] ?? 0) - count)
  }
  const ports = state.bases.flatMap(base => {
    const record = world.data.bases[base.id]
    return base.side !== side && record && record.port !== 'anchorage' ? [{ id: base.id, record }] : []
  })
  estimate.habits = estimate.habits.filter(each => state.time - each.time < HABIT_SECONDS)
  for (const contact of state.contacts) {
    if (contact.side !== side || !contact.estimate.types) continue
    const types: PlacedGroup['types'] = {}
    for (const [type, count] of Object.entries(contact.estimate.types) as [ShipType, number][]) if (count > 0 && HEAVY_TYPES.includes(type)) types[type] = count
    const ships = Object.values(types).reduce((sum, count) => sum + count, 0)
    const age = state.time - contact.lastSeen
    if (ships === 0 || age > FORGOTTEN_AFTER_SECONDS) continue
    if (age <= AT_SEA_SECONDS) {
      put({ at: { ...contact.position }, types, asOf: contact.lastSeen, from: 'contact' })
      continue
    }
    let nearest: { id: string; at: Position; nmi: number } | undefined
    for (const { id, record } of ports) {
      const nmi = distanceNmi(contact.position, record.position)
      if (!nearest || nmi < nearest.nmi) nearest = { id, at: record.position, nmi }
    }
    if (!nearest) continue
    put({ at: { ...nearest.at }, baseId: nearest.id, types, asOf: contact.lastSeen, from: 'lastSeen' })
    if (!estimate.habits.some(each => each.contactId === contact.id)) estimate.habits.push({ baseId: nearest.id, contactId: contact.id, time: state.time, ships })
  }
  for (const group of signalled(state, world, side, left)) put(group)
  // The rest lie at fleet bases, each navy's at those its ships use: as often as they have been seen to go to each.
  const fleetBases = ports.filter(({ record }) => record.port === 'fleetBase').map(({ id, record }) => ({
    id, record, navy: holderNavy(record, state.time), habit: estimate.habits.reduce((sum, each) => sum + (each.baseId === id ? each.ships : 0), 0), types: {} as PlacedGroup['types'],
    // One the side's own bombers can reach in strength is no anchorage for a fleet, as its own staff would not lie at such a one.
    bombed: strikeAircraftNear(state, world, side, record.position) >= HOLDS_THE_DAY,
  }))
  const byNavy = Object.entries(listedByNavy(world.data, state.scenario, side, state.time)) as [Navy, Partial<Record<ShipType, number>>][]
  for (const [type, count] of Object.entries(left) as [ShipType, number][]) {
    const total = byNavy.reduce((sum, [, types]) => sum + (types[type] ?? 0), 0)
    for (const [navy, types] of byNavy) {
      const ships = total > 0 ? (count * (types[type] ?? 0)) / total : 0
      if (ships <= 0) continue
      const own = fleetBases.filter(each => each.navy !== undefined && PORTS_OF[navy].includes(each.navy))
      const open = own.filter(each => !each.bombed)
      const bases = open.length > 0 ? open : own.length > 0 ? own : fleetBases
      const all = bases.reduce((sum, each) => sum + each.habit, 0)
      for (const base of bases) {
        const share = ships * (all > 0 ? base.habit / all : 1 / bases.length)
        if (share > 0) base.types[type] = (base.types[type] ?? 0) + share
      }
    }
  }
  for (const { id, record, types } of fleetBases) if (Object.keys(types).length > 0) groups.push({ at: { ...record.position }, baseId: id, types, asOf: state.time, from: 'list' })
  estimate.groups = groups
}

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
  if (!known || aircraft >= known.aircraft) fields[baseId] = { ...known, aircraft, asOf: state.time }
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

/** Troops in contact with the enemy learn what is in front of them, some of the way each day. */
function learnAshore(state: SimState, world: World): void {
  for (const base of state.bases) {
    for (const side of SIDES) if (!base.ashore || base.side !== side) delete state.estimates[side].ashore[base.id]
    if (!base.ashore) continue
    const learn = (believed: BelievedGarrison, troops: readonly Troops[]): BelievedGarrison => {
      const men = menOf(troops)
      const quality = men > 0 ? strengthOf(world.data, troops) / men : believed.quality
      return { men: Math.round(believed.men + ASHORE_LEARN * (men - believed.men)), quality: believed.quality + ASHORE_LEARN * (quality - believed.quality), asOf: state.time, from: 'fought' }
    }
    const attacker = state.estimates[base.ashore.side]
    attacker.garrisons[base.id] = learn(believedGarrison(state, world, base.ashore.side, base.id), base.garrison)
    const defender = state.estimates[base.side]
    if (!defender.ashore[base.id]) landingSeen(state, base, 'ashore')
    defender.ashore[base.id] = learn(defender.ashore[base.id] as BelievedGarrison, base.ashore.troops)
  }
}

/** The staff's picture for the day, made before it orders anything. `fought` is false on the day the war opens, when no day's fighting has passed. */
export function dayOfEstimates(state: SimState, world: World, fought = true): void {
  if (fought) learnAshore(state, world)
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
    strikeByCount(state, world, side)
    placeGroups(state, world, side)
    Object.assign(estimate, dangersOf(state, world, side))
  }
}

/** The worth of the ships in a group, or any count of types, in a fight. */
export function worthOf(types: Partial<Record<ShipType, number>>): number {
  let worth = 0
  for (const [type, count] of Object.entries(types) as [ShipType, number][]) worth += WARSHIP_VALUE[type] * count
  return worth
}
