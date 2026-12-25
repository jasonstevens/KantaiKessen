import { type TorpedoesFor, armsFor } from './torpedoStock.ts'
import type { ShipType, SpecialDefence } from '../data/schema.ts'
import type { Contact } from '../detect/contacts.ts'
import { fieldsInUse } from '../ai/estimate.ts'
import { lookFound } from '../intel/looks.ts'
import { LARGE_TYPES } from '../detect/weight.ts'
import { foughtFor } from '../land/targets.ts'
import { classOf } from '../logistics/fuel.ts'
import { dangerAt } from '../logistics/routing.ts'
import type { SimState, World } from '../state.ts'
import { OFF_BASE_NMI } from '../logistics/supply.ts'
import { objectivesOfShip, reportedObjectiveWeight } from '../unit/admiral.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { nearbyOf } from '../world/nearby.ts'
import { type Light, lightAt, sunAltitude } from '../world/sky.ts'
import { strikeAim } from './aim.ts'
import { CAP_COVER_NMI, COUNTS_SHARE } from './attack.ts'
import { LEAST_STRIKERS, type StrikeLimits, comesToLand, limitsFor, operationsFor, rested, wasCutUp } from './effort.ts'
import { SIGHT_AIRCRAFT_NMI, allWatchers, foundBy, inPlainSight, snooperCaught } from './direction.ts'
import { deckOf, deckSeconds, hasCarriers, planFlight, rolesOf, strikePace } from './flights.ts'
import { type HomeInfo, type Ready, airOrderOf, chance, flightCount, homeFields, homeInfo, homeKey, isAirborne, lose, partsOf, readyAt, roll, squadronOf, staffRuns, torpedoesRunning } from './squadrons.ts'
import { holdStrike, planStrike, yetToGo } from './planStrike.ts'
import { practiceFor } from './practice.ts'
import { isAttacker, mayFlySpecial } from './special.ts'
import { blanket, defenceFor } from './specialDefence.ts'
import { flySpecial, keptAt } from './specialStaff.ts'
import { type Held, isHeld, takeHeld } from './readiness.ts'
import { SEARCH_GROUP_NMI, type SearchGroup, gatherSearches, localDays, planDarkPhase, planSearch, searchDue } from './search.ts'
import type { Flight, FlightPart, Home, Squadron } from './types.ts'

/** Lookouts make out aircraft this far off at night. */
const SIGHT_AIRCRAFT_NIGHT_NMI = 3
/** Radar finds a formation further off than one aircraft. */
const FORMATION_RADAR = 1.4
/** The staff flies fighters over a home with the enemy's aircraft or ships this near. */
const CAP_THREAT_NMI = 300
/** The staff strikes on a report no older than this. */
const STRIKE_REPORT_SECONDS = 3 * 3600
/** The share of a base's ready aircraft that fly its daily raid on an airfield. */
const RAID_SHARE = 0.5
/** A base keeps fighters over a landing of its side's that lies within this share of their radius, a third of those ready at a time. */
const COVER_RADIUS_SHARE = 0.75
const COVER_SHARE = 1 / 3
/** A landing force is covered from when it is this near its beach. */
export const COVER_BEACH_NMI = 100

/** Ships off a base it has taken are covered as a landing's for this long: the carriers' fighters were still over Leyte's a month after the landing (judgement). */
const LANDING_COVERED_SECONDS = 30 * 86400

const SHIP_WORTH: Record<ShipType, number> = {
  armedMerchantCruiser: 1,
  battlecruiser: 5,
  battleship: 5,
  cargoShip: 1,
  destroyer: 0.5,
  escort: 0.3,
  escortCarrier: 6,
  fleetCarrier: 12,
  heavyCruiser: 2,
  lightCarrier: 8,
  lightCruiser: 1.2,
  minelayer: 0.5,
  oiler: 2.5,
  repairShip: 1.5,
  seaplaneCarrier: 3,
  seaplaneTender: 2,
  submarine: 0,
  tender: 1.5,
  transport: 2,
}

/** Each side finds the other's aircraft: by radar where it has it, else when lookouts see them. */
export function detectFlights(state: SimState, world: World): void {
  const watching = nearbyOf(allWatchers(state, world), 2.5, () => 5)
  for (const flight of [...state.flights]) {
    if (!isAirborne(flight) || flight.phase === 'formingUp' || flight.mission === 'cap') continue
    const count = flightCount(flight)
    const night = lightAt(state.time, flight.position).level === 'night'
    for (const watcher of watching(flight.position)) {
      if (watcher.side === flight.side || Math.abs(watcher.position.lat - flight.position.lat) > 2.5) continue
      const east = Math.abs(watcher.position.lon - flight.position.lon)
      if (Math.min(east, 360 - east) > 5) continue
      const nmi = distanceNmi(watcher.position, flight.position)
      const radar = watcher.radarNmi * (count >= 6 ? FORMATION_RADAR : 1)
      if (nmi > Math.max(radar, night ? SIGHT_AIRCRAFT_NIGHT_NMI : SIGHT_AIRCRAFT_NMI) || (nmi > radar && !inPlainSight(state, world, watcher, flight))) continue
      foundBy(state, watcher, flight, nmi <= radar)
      if (flight.mission === 'look') lookFound(state, world, watcher.side, flight)
      // A fighter patrol overhead goes after a snooper it can reach.
      if ((flight.mission === 'look' || flight.mission === 'search') && nmi < 30) {
        const patrol = state.flights.find(other => other.side === watcher.side && other.mission === 'cap' && other.phase === 'onStation' && distanceNmi(other.position, watcher.position) < 5)
        if (patrol && roll(state) < snooperCaught(state, world, watcher, patrol, flight)) lose(state, flight, flight.parts.map((_, index) => index), 1)
      }
      break
    }
  }
  state.flights = state.flights.filter(flight => flightCount(flight) > 0 || torpedoesRunning(state, flight))
}

/** Every squadron by its home, for one pass of the staff. */
function squadronsByHome(state: SimState): Map<string, Squadron[]> {
  const byHome = new Map<string, Squadron[]>()
  for (const squadron of state.squadrons) {
    const key = homeKey(squadron.home)
    const list = byHome.get(key)
    if (list) list.push(squadron)
    else byHome.set(key, [squadron])
  }
  return byHome
}

/** Keeps each home's standing fighter patrol up by day: as one flight comes down, the next goes up. */
export function keepPatrols(state: SimState, world: World): void {
  let byHome: Map<string, Squadron[]> | undefined
  for (const order of state.airOrders) {
    if (order.cap <= 0 && !order.inner) continue
    const info = homeInfo(state, world, order.home)
    if (!info || lightAt(state.time, info.position).level !== 'day') continue
    const lowCap = Math.min(order.cap, order.lowCap ?? 0)
    // The low ones first: they are fewer, and there for one thing.
    keepUp(state, world, info, order.home, byHome ??= squadronsByHome(state), order.inner ?? 0, 'diveBomber', { low: true })
    keepUp(state, world, info, order.home, byHome, lowCap, 'fighter', { low: true })
    keepUp(state, world, info, order.home, byHome, order.cap - lowCap, 'fighter', order.capFt === undefined ? {} : { altitudeFt: order.capFt })
  }
}

/** Keeps so many aircraft of a kind up on one patrol over their home. */
function keepUp(state: SimState, world: World, info: HomeInfo, home: Home, byHome: Map<string, Squadron[]>, wanted: number, role: 'diveBomber' | 'fighter', at: { altitudeFt?: number; low?: true }): void {
  if (wanted <= 0) return
  const key = homeKey(home)
  let short = wanted - patrolUp(state, key, role, at.low === true)
  if (short <= 0) return
  const parts: FlightPart[] = []
  const squadrons = byHome.get(key) ?? []
  // New crews kept for special attack don't go up where there are others to.
  const kept = role === 'fighter' && othersPatrol(state, world, info, squadrons) ? keptForSpecial(state, world, info) : () => false
  for (const ready of readyAt(state, world, info, squadrons)) {
    if (ready.aircraft.role !== role || short <= 0 || kept(ready)) continue
    const count = Math.min(short, ready.count)
    parts.push({ squadronId: ready.squadron.id, count })
    short -= count
  }
  if (parts.length > 0) planFlight(state, world, info.side, { mission: 'cap', parts, staff: true, ...at })
}

/** Which of a field's aircraft are kept for special attack, once it is authorised: none before. */
function keptForSpecial(state: SimState, world: World, info: HomeInfo): (each: Ready) => boolean {
  if (info.kind !== 'base' || !mayFlySpecial(state, world, info.side)) return () => false
  const kept = keptAt(state, world, info.side, info.position)
  return each => isAttacker(each.squadron, each.aircraft) && kept(each.aircraft)
}

/** Whether a field has fighters of its own besides those kept for special attack, up or down: its patrol is theirs. */
function othersPatrol(state: SimState, world: World, info: HomeInfo, squadrons: readonly Squadron[]): boolean {
  return info.kind === 'base' && mayFlySpecial(state, world, info.side) && squadrons.some(squadron => {
    const aircraft = world.data.aircraft[squadron.aircraft]
    return squadron.strength > 0 && aircraft?.role === 'fighter' && !isAttacker(squadron, aircraft)
  })
}

/** How many of a kind a home has on its standing patrol, high or low, or on their way to it. */
function patrolUp(state: SimState, key: string, role: 'diveBomber' | 'fighter', low: boolean): number {
  let up = 0
  for (const flight of state.flights) {
    if (flight.mission !== 'cap' || flight.target || (flight.low === true) !== low || (flight.dive === true) !== (role === 'diveBomber') || homeKey(flight.home) !== key || flight.phase === 'circling' || flight.phase === 'landing') continue
    up += flightCount(flight)
  }
  return up
}

/**
 * The dive bombers a carrier's staff keeps up as a low patrol against torpedo planes, where her navy did: the force's
 * first carrier with a squadron to spare for it has the duty.
 */
function innerPatrol(state: SimState, world: World, info: HomeInfo): number {
  if (info.kind !== 'carrier' || !info.taskForce) return 0
  const wanted = practiceFor(state, world, { shipId: info.ship.id }).patrol.inner
  if (wanted === 0) return 0
  const diveBombers = (shipId: string): number => state.squadrons.reduce((sum, squadron) => ('shipId' in squadron.home && squadron.home.shipId === shipId && world.data.aircraft[squadron.aircraft]?.role === 'diveBomber' ? sum + squadron.strength : sum), 0)
  return info.taskForce.shipIds.toSorted().find(id => diveBombers(id) >= wanted * 2) === info.ship.id ? wanted : 0
}

function setCap(state: SimState, home: Home, cap: number, inner = 0, defence?: SpecialDefence['patrol']): void {
  const key = homeKey(home)
  const order = state.airOrders.find(candidate => homeKey(candidate.home) === key)
  const lowCap = defence ? Math.round(cap * defence.lowShare) : 0
  if (order) {
    order.cap = cap
    if (defence) Object.assign(order, { lowCap, capFt: defence.capFt })
    if (inner > 0) order.inner = inner
    else delete order.inner
  } else if (cap > 0) state.airOrders.push({ home: { ...home }, cap, ...(inner > 0 && { inner }), ...(defence && { lowCap, capFt: defence.capFt }) })
}

/**
 * A force reported lying stopped is worth this much of what it would be under way (judgement): it is crippled ships and
 * those standing by them, and will be there tomorrow. On 4 June 1942 the afternoon's strike went for the fourth carrier,
 * past the smoke of the three hit that morning.
 */
const LYING_SHARE = 0.25
const LYING_KNOTS = 3

/**
 * What a contact is worth striking: the ships a strike would be told off for (`COUNTS_SHARE`), by type where they are
 * known, by count where they aren't. A screen adds nothing: two battleships among eleven cruisers and destroyers are two
 * battleships to a strike, and no match for three carriers a little further off.
 */
function worth(contact: Contact): number {
  if (!contact.estimate.types) return contact.estimate.count
  const ships = Object.entries(contact.estimate.types).flatMap(([type, count]) => (count > 0 ? [{ each: SHIP_WORTH[type as ShipType], count }] : []))
  const most = Math.max(0, ...ships.map(ship => ship.each))
  return ships.reduce((sum, { each, count }) => (each >= most * COUNTS_SHARE ? sum + each * count : sum), 0)
}

/** The order a home's bombers are taken in for ships, when not all are wanted: those made to hit them, and of those the ones that reach least, so that the rest are there for what is further off. */
const takenFirst = (a: Ready, b: Ready): number => Number(a.aircraft.role === 'levelBomber') - Number(b.aircraft.role === 'levelBomber') || a.aircraft.radiusNmi - b.aircraft.radiusNmi || a.squadron.id - b.squadron.id

/** The strike a home can send at a place: what carries a weapon and reaches it, as many as are needed (all, without `limits`), and fighters to go with it. */
function strikeParts(ready: Ready[], nmi: number, escortShare: number, limits?: StrikeLimits): FlightPart[] {
  const parts: FlightPart[] = []
  let strikers = 0
  const spare = (each: Ready): number => (each.aircraft.role === 'fighter' && each.aircraft.radiusNmi >= nmi ? Math.floor(each.count * escortShare) : 0)
  // Where fighters have cut a strike up, no more bombers go than there are fighters for.
  const wanted = Math.min(limits?.strikers ?? Infinity, limits?.escorted ? ready.reduce((sum, each) => sum + spare(each), 0) : Infinity)
  for (const each of Number.isFinite(wanted) ? ready.toSorted(takenFirst) : ready) {
    if (each.aircraft.role === 'fighter' || each.aircraft.role === 'floatplane' || each.aircraft.role === 'flyingBoat' || (!each.aircraft.bombs && !each.aircraft.torpedo) || each.aircraft.radiusNmi < nmi) continue
    const count = Math.min(each.count, wanted - strikers)
    if (count <= 0) continue
    parts.push({ squadronId: each.squadron.id, count })
    strikers += count
  }
  if (strikers < LEAST_STRIKERS) return []
  let escorts = strikers * (limits?.escortsEach ?? Infinity)
  for (const each of ready) {
    const count = Math.min(spare(each), escorts)
    if (count <= 0) continue
    parts.push({ squadronId: each.squadron.id, count })
    escorts -= count
  }
  return parts
}

/** A home's aircraft free for a strike: those ready, and those of its strike held armed (and, of its staff's raids still arming, those a report of ships takes back). */
function withHeld(state: SimState, world: World, ready: readonly Ready[], ours: readonly Flight[], raids = false): Ready[] {
  const all = ready.map(each => ({ ...each }))
  for (const flight of ours) {
    if (flight.phase !== 'arming' || !(isHeld(flight) || (raids && flight.staff && flight.mission === 'baseAttack'))) continue
    for (const part of flight.parts) {
      const known = all.find(each => each.squadron.id === part.squadronId)
      if (known) known.count += part.count
      else {
        const squadron = squadronOf(state, part.squadronId)
        const aircraft = squadron && world.data.aircraft[squadron.aircraft]
        if (squadron && aircraft) all.push({ squadron, aircraft, count: part.count })
      }
    }
  }
  return all
}

/** The share of a home's ready fighters that go with a strike. */
const escortShare = (info: HomeInfo): number => (info.kind === 'carrier' ? 0.4 : 0.6)

/** The speed a flight of these parts goes at: its slowest aircraft's cruise. */
function slowest(state: SimState, world: World, parts: readonly FlightPart[]): number {
  return Math.min(...rolesOf(state, world, parts).map(part => part.cruiseKnots))
}

/**
 * The strike a home would send at a contact and where: who goes settles how fast it flies and how long the deck takes,
 * which move the aim, which settles who reaches it. Nothing if none can, or it would get there after sunset.
 */
function aimedStrike(state: SimState, world: World, info: HomeInfo, ready: Ready[], contact: Contact, held: boolean, limits: StrikeLimits): { parts: FlightPart[]; at: Position; torpedoes?: TorpedoesFor } | undefined {
  // Level bombers' torpedoes take time to put on: where that would lose the day, or the target, they take bombs.
  const all = strikeParts(ready, distanceNmi(info.position, contact.position), 0, { ...limits, escorted: false })
  const arms = armsFor(state, world, info, all, contact.estimate)
  const withTorpedoes = arms.torpedoes ? strikeReaching(state, world, info, ready, contact, held, arms.seconds, limits) : undefined
  if (withTorpedoes) return { ...withTorpedoes, torpedoes: 'all' }
  const strike = strikeReaching(state, world, info, ready, contact, held, 0, limits)
  return strike && { ...strike, ...(arms.torpedoes && { torpedoes: 'atHand' }) }
}

/** The strike that would reach a contact by day, leaving so much later than its deck or field would have it. */
function strikeReaching(state: SimState, world: World, info: HomeInfo, ready: Ready[], contact: Contact, held: boolean, later: number, limits: StrikeLimits): { parts: FlightPart[]; at: Position } | undefined {
  const share = escortShare(info)
  let at = contact.position
  let parts: FlightPart[] = []
  let arrives = 0
  for (let pass = 0; pass < 3; pass++) {
    parts = strikeParts(ready, distanceNmi(info.position, at), share, limits)
    if (parts.length === 0) return undefined
    const pace = strikePace(deckOf(info), rolesOf(state, world, parts), 'strike', held)
    at = strikeAim(contact, state.time, info.position, pace.knots, pace.deckSeconds + later)
    arrives = state.time + pace.deckSeconds + later + (distanceNmi(info.position, at) / pace.knots) * 3600
  }
  // Those who fall short of the aim as it was last settled stay behind.
  parts = strikeParts(ready, distanceNmi(info.position, at), share, limits)
  return parts.length === 0 || sunAltitude(arrives, at) <= 0 ? undefined : { parts, at }
}

/** What a contact is worth to a home's strikes: its ships, weighed by a carrier's admiral's objectives (`doc/admirals.md`), against how far off it is. Nothing if none would be sent at it. */
function strikeScore(state: SimState, info: HomeInfo, objectives: ReturnType<typeof objectivesOfShip>, contact: Contact): number {
  // Nothing goes on a report without the enemy's course and speed: the scout that made it is closing to tell them.
  if (contact.heading === undefined || state.time - contact.lastSeen > STRIKE_REPORT_SECONDS || (contact.level === 'detected' && contact.estimate.count < 2)) return 0
  const nmi = distanceNmi(info.position, contact.position)
  // Nothing is flown at a force worth nothing to a strike: submarines, which dive before it arrives.
  if (nmi > 900 || worth(contact) <= 0) return 0
  const nearer = objectives.length === 0 ? 1 : reportedObjectiveWeight(objectives, Object.entries(contact.estimate.types ?? {}).flatMap(([type, count]) => (count > 0 ? [type as ShipType] : [])))
  return (worth(contact) * ((contact.speedKnots ?? Infinity) <= LYING_KNOTS ? LYING_SHARE : 1)) / ((100 + nmi) * nearer)
}

/**
 * A carrier force bound home has done what it came for, and its commander isn't looking for more: he strikes at carriers,
 * which could follow him, and at ships near enough to come up with him (judgement). Nagumo, his strikes on Pearl Harbor
 * landed on, turned for home for fear of what might be left to strike him, and flew nothing at the ships still at sea.
 */
const COMES_UP_NMI = 150

function boundHome(state: SimState, world: World, taskForce: TaskForce | undefined): boolean {
  if (!taskForce) return false
  // Turned aside to meet its oilers, it is still on its way to where it was going.
  const { mission, destination } = taskForce.rendezvous?.previous ?? { mission: taskForce.mission, destination: taskForce.route.at(-1) }
  if (mission) return mission.kind === 'retire'
  // One at sea as the war opens, still on the way it was found on.
  const end = taskForce.opening ? destination : undefined
  return end !== undefined && state.bases.some(base => base.side === taskForce.side && distanceNmi(world.data.bases[base.id]?.position ?? { lat: 90, lon: 0 }, end) <= OFF_BASE_NMI)
}

/** The report a home's next strike goes on, and what it is held to: the best worth it, if any is, of those that what is already on its way won't deal with. */
function bestTarget(state: SimState, world: World, home: Home, info: HomeInfo, contacts: readonly Contact[], enemyFields: readonly Position[], free: Ready[]): { contact: Contact; limits: StrikeLimits } | undefined {
  const objectives = 'shipId' in home ? objectivesOfShip(state, world, home.shipId) : []
  const homeward = info.kind === 'carrier' && boundHome(state, world, info.taskForce)
  let best: { contact: Contact; limits: StrikeLimits; score: number } | undefined
  for (const contact of contacts) {
    if (homeward && !hasCarriers(contact.estimate) && distanceNmi(contact.position, info.position) > COMES_UP_NMI) continue
    const score = strikeScore(state, info, objectives, contact)
    if (score <= (best?.score ?? 0)) continue
    const limits = limitsFor(state, world, info.side, contact, SHIP_WORTH, enemyFields, info.kind !== 'base')
    if (limits.escorted && strikeParts(free, distanceNmi(info.position, contact.position), escortShare(info), limits).length === 0) continue
    if (limits.strikers >= LEAST_STRIKERS) best = { contact, limits, score }
  }
  return best
}

/**
 * Whether a carrier's strike waits on her scouts: what is reported has no carrier made out in it, and some of the force's
 * search are still on their way out, or have not yet made out what they see. She has one strike to send, and it is meant for the enemy's carriers: Kinkaid sent
 * nothing at the battleships found at 06:17 on 26 October 1942 until his scouts had found carriers half an hour on, and
 * Nagumo at Midway asked what types they were before all else.
 */
function waitsOnScouts(state: SimState, world: World, info: HomeInfo, contact: Contact, contacts: readonly Contact[]): boolean {
  if (info.kind !== 'carrier' || hasCarriers(contact.estimate)) return false
  // One of them is closing a force to make it out.
  if (contacts.some(each => each.held && each.by === 'aircraft' && !each.estimate.types && distanceNmi(each.position, info.position) < CAP_THREAT_NMI)) return true
  return state.flights.some(flight => {
    if (flight.side !== info.side || flight.mission !== 'search' || flight.phase !== 'outbound' || flight.shadowing || !('shipId' in flight.home)) return false
    const home = homeInfo(state, world, flight.home)
    return home !== undefined && distanceNmi(home.position, info.position) <= SEARCH_GROUP_NMI
  })
}

/** A strike not yet gone is given a new target only for one worth this many times the old (judgement): not for a little more. */
const BETTER_TARGET = 1.5
/** Carriers are, over a force with none, for as much as the old: they are what the strike was kept for. */
const CARRIERS_FOUND = 1

/**
 * A strike still being armed, spotted or launched is given a better target if one is reported before it goes: its crews
 * are briefed as they leave. At Santa Cruz the vanguard was reported at 07:17 and the carriers at 07:50, and it was "upon
 * receipt of the search planes' report of contact with enemy carriers" that the groups went, from 08:30, at the carriers
 * (Office of Naval Intelligence, Combat Narrative: The Battle of Santa Cruz Islands). Aircraft to be flown into ships keep the
 * target their staff chose (`specialStaff.ts`).
 */
function takeBetterTarget(state: SimState, world: World, info: HomeInfo, ours: readonly Flight[], best: Contact): void {
  const objectives = info.kind === 'base' ? [] : objectivesOfShip(state, world, info.ship.id)
  const score = strikeScore(state, info, objectives, best)
  for (const flight of ours) {
    if (flight.mission !== 'strike' || !flight.staff || !flight.target || isHeld(flight) || !yetToGo(flight) || isSpecial(flight) || flight.target.taskForceId === best.taskForceId) continue
    const sent = state.contacts.find(contact => contact.side === info.side && contact.taskForceId === flight.target?.taskForceId)
    // Nothing is better than troopships coming for a base of the side's.
    if (sent && info.kind === 'base' && comesToLand(state, world, sent)) continue
    if (sent && score < strikeScore(state, info, objectives, sent) * (hasCarriers(best.estimate) && !hasCarriers(sent.estimate) ? CARRIERS_FOUND : BETTER_TARGET)) continue
    const at = strikeAim(best, state.time, info.position, flight.knots, 0)
    const nmi = distanceNmi(info.position, at)
    const inReach = flight.parts.every(part => (world.data.aircraft[squadronOf(state, part.squadronId)?.aircraft ?? '']?.radiusNmi ?? 0) >= nmi)
    if (!inReach || sunAltitude(state.time + (nmi / flight.knots) * 3600, at) <= 0) continue
    flight.target = { taskForceId: best.taskForceId, position: at, ...(hasCarriers(best.estimate) && { carriers: true }) }
  }
}

/** Whether a home's torpedo planes stay behind from a strike on ships: its navy holds them back until its dive bombers have been at the force. `contact`: the force, where one is chosen. */
function holdsTorpedoes(state: SimState, world: World, home: Home, info: HomeInfo, contact?: Contact): boolean {
  if (info.kind !== 'carrier' || !practiceFor(state, world, home).strike.torpedoesHeldBack) return false
  return contact === undefined || !state.messages.some(message => message.kind === 'strikeAttacked' && message.side === info.side && message.contactId === contact.id)
}

/** Those of a home's aircraft that go in for ships before its torpedo planes do. */
const withoutTorpedoes = (ready: readonly Ready[]): Ready[] => ready.filter(each => each.aircraft.role === 'fighter' || each.aircraft.role === 'diveBomber')

/** A force of a side's own that its fields' fighters are wanted over, the first ranks before the others, and the most of them at a time. */
interface ToCover {
  taskForce: TaskForce
  rank: 0 | 1 | 2
  most: number
}

/** Ships are covered where the danger from the enemy's fields is this much: some 420 miles from one in use (`logistics/routing.ts`). */
export const COVER_DANGER = 0.3

/** Whether a force lies by a large disabled ship it hasn't left, or has her in tow. */
function withCripple(world: World, { disabled }: TaskForce): boolean {
  return disabled !== undefined && disabled.left === undefined && LARGE_TYPES.has(classOf(world.data, disabled.shipId)?.type ?? 'cargoShip')
}

/**
 * The forces a side's fields put fighters over: a landing, always; a large ship crippled; and where the enemy's aircraft can reach them, those with
 * troops or with stores for a base being fought for, and other convoys, as its air forces did by then (`src/data/airOperations/`).
 */
function coverWanted(state: SimState, world: World, side: Side): ToCover[] {
  const { fightersOver } = operationsFor(state, world, side)
  const landings = state.bases.flatMap(base => (foughtFor(base) || (base.side === side && base.taken !== undefined && state.time - base.taken < LANDING_COVERED_SECONDS) ? world.data.bases[base.id]?.position ?? [] : []))
  const withDeck = (taskForce: TaskForce): boolean => taskForce.shipIds.some(id => classOf(world.data, id)?.aircraft.flightDeck !== undefined)
  return state.taskForces.flatMap((taskForce): ToCover[] => {
    if (taskForce.side !== side || taskForce.submerged !== undefined) return []
    const { convoy, mission } = taskForce
    const beach = taskForce.landing?.base ?? (mission?.kind === 'invade' || mission?.kind === 'reinforce' ? mission.base : undefined)
    const at = beach === undefined ? undefined : world.data.bases[beach]?.position
    if (at && (taskForce.landing || distanceNmi(taskForce.position, at) <= COVER_BEACH_NMI)) return [{ taskForce, rank: 0, most: Infinity }]
    // Those that lie off a landing with it, or come away from it, have its fighters too: the ships that cover it, shell the shore or stand picket.
    if (landings.some(each => distanceNmi(taskForce.position, each) <= COVER_BEACH_NMI) && !withDeck(taskForce) && dangerAt(state, side, taskForce.position).fields >= COVER_DANGER) return [{ taskForce, rank: 0, most: Infinity }]
    // So has a large ship lying crippled, or in tow, with ships by her: Cabot and Cowpens were kept over Canberra and Houston.
    if (dangerAt(state, side, taskForce.position).fields >= COVER_DANGER && withCripple(world, taskForce)) return [{ taskForce, rank: 0, most: fightersOver.operation }]
    if (!at && !convoy) return []
    const to = state.bases.find(base => base.id === convoy?.to)
    const operation = at !== undefined || (to !== undefined && foughtFor(to))
    const most = operation ? fightersOver.operation : fightersOver.convoy
    return most > 0 && dangerAt(state, side, taskForce.position).fields >= COVER_DANGER ? [{ taskForce, rank: operation ? 1 : 2, most }] : []
  })
}

/** How far off enough of a home's bombers for a raid can go. */
function reachOf(ready: readonly Ready[]): number {
  let bombers = 0
  for (const { aircraft, count } of ready.filter(each => each.aircraft.role !== 'fighter' && each.aircraft.role !== 'floatplane' && each.aircraft.role !== 'flyingBoat').toSorted((a, b) => b.aircraft.radiusNmi - a.aircraft.radiusNmi)) {
    bombers += Math.ceil(count * RAID_SHARE)
    if (bombers >= LEAST_STRIKERS) return aircraft.radiusNmi
  }
  return 0
}

/** Whether a flight has aircraft that are to be flown into ships. */
const isSpecial = (flight: Flight): boolean => flight.parts.some(part => part.special)

/** Sends a field's bombers at the troopships reported coming for one of its side's bases, if they reach them and none of its own are on their way there, but for any to be flown into them, which are few. True if it did. */
function strikeLanding(state: SimState, world: World, home: Home, info: HomeInfo, ready: Ready[], ours: readonly Flight[], contacts: readonly Contact[], enemyFields: readonly Position[]): boolean {
  const out = new Set(ours.flatMap(flight => (flight.mission === 'strike' && flight.armed && !isHeld(flight) && !isSpecial(flight) && flight.target?.taskForceId !== undefined ? [flight.target.taskForceId] : [])))
  const landings = contacts.filter(contact => !out.has(contact.taskForceId) && strikeScore(state, info, [], contact) > 0 && comesToLand(state, world, contact))
  if (landings.length === 0) return false
  const all = withHeld(state, world, ready, ours, true)
  const found = bestTarget(state, world, home, info, landings, enemyFields, all)
  const strike = found && aimedStrike(state, world, info, all, found.contact, ours.some(isHeld), found.limits)
  if (!strike) return false
  const flights = planStrike(state, world, info.side, { mission: 'strike', parts: strike.parts, ...(strike.torpedoes && { torpedoes: strike.torpedoes }), target: { taskForceId: found.contact.taskForceId, position: strike.at }, staff: true })
  return typeof flights !== 'string'
}

/** Whether a patrol is over what it was sent to cover, or on its way there. */
const isOut = (flight: Flight): boolean => flight.phase !== 'returning' && flight.phase !== 'circling' && flight.phase !== 'landing'

/** The staff's air operations for one home by day: fighters overhead when the enemy is near, and strikes. True if the enemy is near enough to threaten it. */
function runHome(state: SimState, world: World, home: Home, info: HomeInfo, squadrons: Squadron[], light: Light, contacts: Contact[], enemyFields: Position[], toCover: readonly ToCover[]): boolean {
  const key = homeKey(home)
  const day = Math.floor(localDays(state.time, info.position.lon))
  const ready = readyAt(state, world, info, squadrons)
  const ours = state.flights.filter(flight => homeKey(flight.home) === key)

  // Fighters overhead while the enemy's aircraft, carriers or airfields are near.
  const kept = keptForSpecial(state, world, info)
  const patrols = ready.filter(each => each.aircraft.role === 'fighter')
  const fighters = (othersPatrol(state, world, info, squadrons) ? patrols.filter(each => !kept(each)) : patrols).reduce((sum, each) => sum + each.count, 0) + ours.filter(flight => flight.mission === 'cap').reduce((sum, flight) => sum + flightCount(flight), 0)
  const threatened = light.level === 'day' && (
    state.flights.some(flight => flight.side !== info.side && flight.detected !== undefined && isAirborne(flight) && distanceNmi(flight.position, info.position) < CAP_THREAT_NMI)
    || contacts.some(contact => contact.held && distanceNmi(contact.position, info.position) < CAP_THREAT_NMI)
    || expectsShips(state, info, contacts)
    || (info.kind === 'carrier' && enemyFields.some(field => distanceNmi(field, info.position) < CAP_THREAT_NMI))
  )
  const inner = threatened ? innerPatrol(state, world, info) : 0
  // Once special attack has been met, more of them, higher, and some low.
  const defence = threatened && enemyFields.some(field => distanceNmi(field, info.position) < CAP_THREAT_NMI) ? defenceFor(state, world, info.side)?.patrol : undefined
  if (fighters > 0) {
    setCap(state, home, threatened ? Math.max(2, Math.ceil(fighters * Math.max(defence?.share ?? 0, info.kind === 'carrier' ? 0.4 : 0.5))) : 0, inner, defence)
  }
  // Those of them not yet up are kept out of the strikes.
  let below = Math.max(0, inner - patrolUp(state, key, 'diveBomber', true))
  for (const each of ready) {
    if (each.aircraft.role !== 'diveBomber') continue
    const taken = Math.min(below, each.count)
    each.count -= taken
    below -= taken
  }
  if (light.level !== 'day') return false

  // Fighters over a landing, or else a convoy, in their reach, relieved as each patrol turns for home. A carrier's go over a landing only: the escort
  // carriers' off Leyte were over the transports there as well as over themselves.
  if ((info.kind === 'base' || toCover.some(each => each.rank === 0)) && !ours.some(flight => flight.mission === 'cap' && flight.target?.taskForceId !== undefined && isOut(flight))) {
    const reach = Math.max(0, ...ready.map(each => (each.aircraft.role === 'fighter' && each.count > 0 ? each.aircraft.radiusNmi * COVER_RADIUS_SHARE : 0)))
    let over: { cover: ToCover; nmi: number; there: number } | undefined
    for (const cover of toCover) {
      if (info.kind === 'carrier' && cover.rank > 0) continue
      if (Math.abs(cover.taskForce.position.lat - info.position.lat) * 60 > reach) continue
      const nmi = distanceNmi(info.position, cover.taskForce.position)
      if (nmi > reach || (over && cover.rank > over.cover.rank)) continue
      // Of a landing's forces, first the one with the fewest patrols over it: one lying by it is under the same.
      const there = cover.rank > 0 ? 0 : state.flights.filter(flight => flight.mission === 'cap' && flight.side === info.side && flight.target?.taskForceId !== undefined && isOut(flight) && distanceNmi(state.taskForces.find(each => each.id === flight.target?.taskForceId)?.position ?? flight.position, cover.taskForce.position) <= CAP_COVER_NMI).length
      if (over && cover.rank === over.cover.rank && (there > over.there || (there === over.there && nmi >= over.nmi))) continue
      // One field's fighters are enough over a convoy; a landing has all that reach it.
      if (cover.rank > 0 && state.flights.some(flight => flight.mission === 'cap' && flight.target?.taskForceId === cover.taskForce.id && flight.side === info.side && isOut(flight))) continue
      over = { cover, nmi, there }
    }
    if (over) {
      const { cover, nmi } = over
      const parts: FlightPart[] = []
      let most = cover.most
      for (const each of ready) {
        if (each.aircraft.role !== 'fighter' || each.aircraft.radiusNmi * COVER_RADIUS_SHARE < nmi) continue
        const count = Math.min(most, Math.ceil(each.count * COVER_SHARE))
        if (count <= 0) continue
        parts.push({ squadronId: each.squadron.id, count })
        most -= count
      }
      const flight = parts.length > 0 ? planFlight(state, world, info.side, { mission: 'cap', parts, target: { taskForceId: cover.taskForce.id, position: { ...cover.taskForce.position } }, staff: true }) : undefined
      // Those sent are not there for a strike's escort.
      if (flight !== undefined && typeof flight !== 'string') for (const part of parts) for (const each of ready) if (each.squadron.id === part.squadronId) each.count -= part.count
    }
  }

  // Fighters over the enemy's fields that threaten the ships.
  blanket(state, world, info, ready, ours)

  // Those to be flown into ships, where that has been authorised: the strikes below are what is left.
  if (info.kind === 'base' && mayFlySpecial(state, world, info.side)) {
    flySpecial(state, world, home, info, ready, contacts, contact => (limitsFor(state, world, info.side, contact, SHIP_WORTH, enemyFields, false).strikers > 0 ? strikeScore(state, info, [], contact) : 0))
  }

  // Every bomber there is goes at troopships coming for a base of the side's, rested or not, one strike after another, whatever else is out.
  if (info.kind === 'base' && strikeLanding(state, world, home, info, ready, ours, contacts, enemyFields)) return threatened

  // A strike on the best report in reach, if it gets there before the sun sets: it may come home in the dark.
  // A strike on ships goes whether or not the day's raid on an airfield is out; a second raid waits for the first.
  // Nor does it wait for the few sent to be flown into ships.
  const striking = ours.some(flight => flight.mission === 'strike' && flight.armed && !isHeld(flight) && !isSpecial(flight))
  const raiding = ours.some(flight => flight.mission === 'baseAttack' && flight.armed)
  const free = rested(state, world, withHeld(state, world, ready, ours, true))
  const found = bestTarget(state, world, home, info, contacts, enemyFields, free)
  const best = found && waitsOnScouts(state, world, info, found.contact, contacts) ? undefined : found?.contact
  if (striking && best) takeBetterTarget(state, world, info, ours, best)
  if (!striking) {
    if (found && best) {
      const strike = aimedStrike(state, world, info, holdsTorpedoes(state, world, home, info, best) ? withoutTorpedoes(free) : free, best, ours.some(isHeld), found.limits)
      if (strike) {
        planStrike(state, world, info.side, { mission: 'strike', parts: strike.parts, ...(strike.torpedoes && { torpedoes: strike.torpedoes }), target: { taskForceId: best.taskForceId, position: strike.at, ...(hasCarriers(best.estimate) && { carriers: true }) }, staff: true })
        return threatened
      }
    }
    // With no ships to strike, a base's bombers go once a day for the nearest enemy airfield believed in use, and with none such, for the nearest: not for one
    // they have already put out of action while another beyond it flies.
    if (info.kind === 'base' && !raiding && state.airDays[`raid:${key}`] !== day) {
      const bombersReach = reachOf(ready)
      // Half of each squadron goes: the rest are kept armed for ships that are reported.
      const half = rested(state, world, withHeld(state, world, ready, ours)).map(each => ({ ...each, count: Math.ceil(each.count * RAID_SHARE) }))
      // Where fighters have cut a raid up it goes with a fighter to each bomber, or not at all.
      const raidAt = (nmi: number, at: Position): FlightPart[] => strikeParts(half, nmi, 0.6, wasCutUp(state, info.side, at) ? { strikers: Infinity, escortsEach: Infinity, escorted: true } : undefined)
      const inUse = new Set(fieldsInUse(state, info.side).map(field => field.base.id))
      let nearest: { id: string; position: Position; nmi: number; land: boolean; used: boolean } | undefined
      for (const base of state.bases) {
        const record = world.data.bases[base.id]
        if (base.side === info.side || !record?.airfield) continue
        const nmi = distanceNmi(info.position, record.position)
        const used = inUse.has(base.id) && nmi <= bombersReach
        if (wasCutUp(state, info.side, record.position) && raidAt(nmi, record.position).length === 0) continue
        if (!nearest || (used && !nearest.used) || (used === nearest.used && nmi < nearest.nmi)) nearest = { id: base.id, position: record.position, nmi, land: record.airfield.land, used }
      }
      if (nearest) {
        const parts = raidAt(nearest.nmi, nearest.position)
        const arrives = parts.length === 0 ? 0 : state.time + deckSeconds(deckOf(info), rolesOf(state, world, parts), 'baseAttack') + (nearest.nmi / slowest(state, world, parts)) * 3600
        if (parts.length > 0 && sunAltitude(arrives, nearest.position) > 0) {
          const flight = planStrike(state, world, info.side, { mission: 'baseAttack', parts, target: { baseId: nearest.id, what: nearest.land ? 'airfield' : 'ships', position: { ...nearest.position } }, staff: true })
          if (typeof flight !== 'string') state.airDays[`raid:${key}`] = day
          return threatened
        }
      }
    }
    if (info.kind === 'carrier') raidAgain(state, world, info, ours, contacts)
  }
  return threatened
}

/**
 * A carrier's staff with a strike held, and nothing heard of ships for three hours, sends it at the field its force's
 * raid has just left still working, once: "There is need for a second attack wave" (Hiryu's leader over Midway), and
 * Nagumo's order to change torpedoes for bombs a quarter of an hour later.
 */
function raidAgain(state: SimState, world: World, info: Extract<HomeInfo, { kind: 'carrier' | 'catapult' }>, ours: readonly Flight[], contacts: readonly Contact[]): void {
  const held = ours.find(isHeld)
  const taskForce = info.taskForce
  if (!held || !taskForce || contacts.some(contact => state.time - contact.lastSeen <= STRIKE_REPORT_SECONDS && worth(contact) > 0)) return
  const raid = state.flights.find(flight => flight.side === info.side && flight.mission === 'baseAttack' && flight.attack?.ended !== undefined && flight.attack.what === 'airfield' && 'shipId' in flight.home && taskForce.shipIds.includes(flight.home.shipId))
  const baseId = raid?.attack?.baseId
  const record = baseId === undefined ? undefined : world.data.bases[baseId]
  const base = state.bases.find(candidate => candidate.id === baseId)
  if (!record || !base || base.side === info.side || (base.airfieldDamage ?? 0) >= 0.5) return
  const once = `again:${homeKey({ shipId: info.ship.id })}:${base.id}`
  const day = Math.floor(localDays(state.time, info.position.lon))
  if (state.airDays[once] === day) return
  const flights = planStrike(state, world, info.side, { mission: 'baseAttack', parts: held.parts.map(part => ({ ...part })), target: { baseId: base.id, what: 'airfield', position: { ...record.position } }, staff: true })
  if (typeof flights !== 'string') state.airDays[once] = day
}

/** No strike is armed to be held this near to sunset: an hour's flight, and the time to get off (judgement). */
const HOLD_BEFORE_DUSK_SECONDS = 2 * 3600

/** A carrier's staff expects the enemy with ships of his reported this lately, though nothing has been seen of them since (judgement: it is what a search is laid toward). */
const EXPECTED_SECONDS = 24 * 3600

/** Whether a carrier may have a strike to send at any hour of the day: ships of the enemy's were reported within reach of her aircraft since the day before. */
function expectsShips(state: SimState, info: HomeInfo, contacts: readonly Contact[]): boolean {
  return info.kind === 'carrier' && contacts.some(contact => state.time - contact.lastSeen <= EXPECTED_SECONDS && worth(contact) > 0 && distanceNmi(contact.position, info.position) < CAP_THREAT_NMI)
}

/** The staff strikes its held aircraft below: at dusk, or once they have stood armed for three hours with the enemy no longer near. */
function standDown(state: SimState, home: Home, dark: boolean): void {
  const key = homeKey(home)
  state.flights = state.flights.filter(flight => !(isHeld(flight) && flight.staff && homeKey(flight.home) === key && (dark || state.time - (flight.phaseEnds ?? state.time) > STRIKE_REPORT_SECONDS)))
}

/** By day, a home the enemy threatens with nothing yet to strike holds its first deckload armed for ships. `before`: what its searches took its held strike from. */
function keepHeld(state: SimState, world: World, home: Home, info: HomeInfo, squadrons: Squadron[], before: readonly Held[]): void {
  // Too late in the day for it to get anywhere before dark.
  if (sunAltitude(state.time + HOLD_BEFORE_DUSK_SECONDS, info.position) <= 0) return
  const key = homeKey(home)
  if (state.flights.some(flight => flight.mission === 'strike' && flight.armed && homeKey(flight.home) === key)) return
  // New crews kept for special attack are not armed for anything else.
  const special = keptForSpecial(state, world, info)
  const free = readyAt(state, world, info, squadrons).filter(each => each.aircraft.role === 'fighter' || !special(each))
  // The low patrol's dive bombers are not armed for a strike before it is up.
  let kept = innerPatrol(state, world, info) - patrolUp(state, key, 'diveBomber', true)
  for (const each of free) {
    if (each.aircraft.role !== 'diveBomber' || kept <= 0) continue
    const taken = Math.min(kept, each.count)
    each.count -= taken
    kept -= taken
  }
  const parts = strikeParts(holdsTorpedoes(state, world, home, info) ? withoutTorpedoes(free) : free, 0, escortShare(info))
  if (parts.length > 0) holdStrike(state, world, info.side, parts, 'ships', true, before)
}

/** The staff of each side runs the air operations left to it. */
export function airStaff(state: SimState, world: World): void {
  const byHome = squadronsByHome(state)
  const byForce = new Map<string, SearchGroup>()
  const byNight = new Map<string, SearchGroup>()
  const threatened: { home: Home; info: HomeInfo; squadrons: Squadron[] }[] = []
  const contacts: Record<Side, Contact[]> = { allies: [], japan: [] }
  for (const contact of state.contacts) contacts[contact.side].push(contact)
  const fields: Record<Side, Position[]> = { allies: [], japan: [] }
  const presence: Record<Side, Position[]> = { allies: [], japan: [] }
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (!record) continue
    presence[base.side].push(record.position)
    if (record.airfield) fields[base.side].push(record.position)
  }
  for (const taskForce of state.taskForces) presence[taskForce.side].push(taskForce.position)
  const toCover: Record<Side, ToCover[]> = { allies: coverWanted(state, world, 'allies'), japan: coverWanted(state, world, 'japan') }
  for (const squadrons of byHome.values()) {
    const home = (squadrons[0] as Squadron).home
    const info = homeInfo(state, world, home)
    if (!info || (info.kind !== 'base' && !info.taskForce) || !staffRuns(state, home, info.side)) continue
    const other: Side = info.side === 'allies' ? 'japan' : 'allies'
    // By night the staff only brings its fighters down; its searches go at first light, before the sun is up.
    const light = lightAt(state.time, info.position)
    const near = light.level === 'day' && runHome(state, world, home, info, squadrons, light, contacts[info.side], fields[other], toCover[info.side])
    if (near) threatened.push({ home, info, squadrons })
    else standDown(state, home, light.level !== 'day')
    if (light.level !== 'day') setCap(state, home, 0)
    if (light.level === 'night' && info.kind === 'base') continue
    const byGroup = light.level === 'night' ? byNight : byForce
    const key = info.kind === 'base' ? `search:base:${info.base.id}` : `search:tf:${info.taskForce?.id}`
    const group = byGroup.get(key) ?? { keys: [key], at: info.position, carriers: false, homes: [] }
    group.homes.push({ home, info, squadrons })
    if (info.kind === 'carrier') group.carriers = true
    byGroup.set(key, group)
  }
  // By night all a search can do is the first of two phases, where its navy flies one.
  for (const group of gatherSearches([...byNight.values()])) {
    const side = (group.homes[0] as { info: HomeInfo }).info.side
    if (group.carriers) planDarkPhase(state, world, group, contacts[side], presence[side === 'allies' ? 'japan' : 'allies'])
  }
  const stoodDown: Held[] = []
  for (const group of gatherSearches([...byForce.values()])) {
    const side = (group.homes[0] as { info: HomeInfo }).info.side
    const enemy = presence[side === 'allies' ? 'japan' : 'allies']
    if (!searchDue(state, group, enemy)) continue
    // The scouts come first: a held strike is stood down for them, and what they leave of it held again.
    for (const { home } of group.homes) stoodDown.push(...takeHeld(state, home).held)
    planSearch(state, world, group, contacts[side])
  }
  for (const { home, info, squadrons } of threatened) keepHeld(state, world, home, info, squadrons, stoodDown)
}

/** A search aircraft that has found a force holds it in sight. */
export function shadow(state: SimState, flight: Flight, taskForceId: number, seconds: number): void {
  // On her way out or her way home: a scout that comes on a force on the homeward leg stays with it while her fuel lasts.
  if (flight.mission !== 'search' || flight.shadowing || flight.shadowDone || (flight.phase !== 'outbound' && flight.phase !== 'returning')) return
  flight.shadowing = { taskForceId, since: state.time, until: state.time + seconds }
  flight.phase = 'outbound'
  flight.waypoints = []
}

export { airOrderOf, partsOf, homeFields, chance }
