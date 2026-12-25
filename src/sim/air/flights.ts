import { shipRecord } from '../data/ships.ts'
import { type Estimate, tell } from '../detect/messages.ts'
import { classOf } from '../logistics/fuel.ts'
import { roomLeft } from '../land/fields.ts'
import type { Aircraft, AircraftRole, Experience, ShipType } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { SQUALL_SIGHT_NMI, squallOver } from '../world/squall.ts'
import { weatherAt } from '../world/weather.ts'
import { sortieFlown } from './effort.ts'
import { FALLBACK_NMI, HUNT_LEGS_NMI, briefLeader, huntLegs, offWayNmi } from './navigation.ts'
import { deckPace, deckload } from './wind.ts'
import { ATTACK_NMI, approach, beginAttack, beginBaseAttack, stepAttack } from './strike.ts'
import { meetOverField } from './attack.ts'
import { LOW_PATROL_FT } from './height.ts'
import { practiceFor } from './practice.ts'
import { type HomeInfo, available, cannotOperate, chance, comeBack, flightCount, fromWater, homeFields, homeInfo, homeKey, isAirborne, isReequipping, lose, partsOf, roll, squadronOf, tended, torpedoesRunning } from './squadrons.ts'
import { TURNS_ASIDE, canBeSpecial, mayFlySpecial, specialPractice, specialReach, strikeEnded, strikeMakesFor, strikeSent } from './special.ts'
import type { StrikePace } from './aim.ts'
import { drawTorpedoes } from './torpedoStock.ts'
import { lostInOperations } from './wear.ts'
import type { AirMission, Flight, FlightPart, FlightTarget, Home, Load, Squadron } from './types.ts'
import { drawSortie, sortieTons } from '../logistics/supply.ts'
import { LOOK_NMI, leaves, lookCalledOff, lookHome, overBase } from '../intel/looks.ts'

/** A lift brings one aircraft up, or strikes one below, in this long. */
export const LIFT_SECONDS = 45
/** Engines are warmed on deck for this long before a launch; fighters held at readiness need less. */
export const WARM_UP_SECONDS = 600
export const WARM_UP_CAP_SECONDS = 180
/** One aircraft leaves a carrier's deck in this long, and a runway in this long. */
const DECK_LAUNCH_SECONDS: Record<Side, number> = { allies: 30, japan: 20 }
const FIELD_LAUNCH_SECONDS = 20
/** A ship with catapults shoots one off each in this long, and takes this long to pick one up from the water. */
const CATAPULT_SECONDS = 180
const HOIST_SECONDS = 300
/** One aircraft lands on a deck in this long, and on a field in this long. */
export const DECK_LAND_SECONDS = 40
const FIELD_LAND_SECONDS = 30
/** A flight takes this long to join up once the last of it is off. */
export const FORM_UP_SECONDS = 300
/** An aircraft back from a flight is ready for another after this long. */
export const SERVICE_SECONDS = 1800
/** A flight turns for home with this much flying left beyond the way back. */
export const RESERVE_SECONDS = 1800
/** A fighter patrol comes down with this much fuel left. */
export const CAP_RELIEF_SECONDS = 3600
/**
 * The chance each aircraft landing on a deck after dark is lost, by its crew: judgement; that such landings cost
 * aircraft is recorded (Eastern Solomons, Japan's second wave).
 */
const NIGHT_LANDING_LOSS: Record<Experience, number> = { green: 0.15, trained: 0.06, veteran: 0.03 }
/** The first legs of a strike's hunt, for the manual. */
export const HUNT_LEG_NMI = HUNT_LEGS_NMI[0]
/** The share of its sight at which an aircraft makes out what ships are in a force: `detect/contacts.ts` has the same. */
export const TELL_SHARE = 0.4
/**
 * The first flight of a wave waits this long over its carrier for the rest, and then goes: long enough for a second
 * deckload of 36 to be spotted, warmed and sent (judgement).
 */
export const WAVE_WAIT_SECONDS = 2700
/** Flying left over once a strike has gone back for a force it passed and come home from it. */
const LAST_LOOK_RESERVE_SECONDS = 600
/**
 * A search aircraft holds a force in sight for this long, or until her fuel sends her home: long enough for a
 * strike armed on her report to reach it, as the scouts of 1942 held theirs.
 */
export const SHADOW_SECONDS = 4 * 3600
/** What it closes to once, to make out her ships, course and speed; and what it then stands off at, both shares of its sight (judgement: a flying boat held Task Force 17 "from a distance of 20 or 25 miles" at Coral Sea). */
const SHADOW_CLOSE = 0.4
const SHADOW_STAND_OFF = 0.7
/** Armed scouts hold a carrier force this long, to send its course and speed, before they attack her (judgement). */
const AMPLIFY_SECONDS = 1200
/** The longest leg a search aircraft flies across to its way home, where few aircraft leave wide gaps (judgement). */
const CROSS_LEG_MOST_NMI = 120
/** Aircraft out of fuel in the landing circle are lost after this long. */
const DITCH_AFTER_SECONDS = 1200

/** How long ago, in words: "40 minutes", "3 hours". */
function ago(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  if (minutes < 90) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`
  const hours = Math.round(seconds / 3600)
  return `${hours} hours`
}

/**
 * Why a strike found nothing, for its message (`doc/help.md`, "Why? lines"): whether it flew its whole hunt or its
 * fuel cut it short, and how old the report it was sent on has grown.
 */
function whyMissed(state: SimState, flight: Flight, huntDone: boolean): string {
  const miles = Math.round((flight.hunted ?? 0) / 10) * 10
  const reasons = [huntDone ? `It hunted round where they should have been, ${miles} nautical miles in all, and ${flight.target?.carriers ? 'found no carriers' : 'saw no one'}.` : `Its fuel turned it home before its hunt was done${miles > 0 ? `, ${miles} nautical miles into it` : ''}.`]
  if (flight.passed) reasons.push(flight.target?.carriers ? 'It passed a force with no carriers in it.' : 'It passed another force on its way.')
  const report = flight.target?.taskForceId === undefined ? undefined : state.contacts.find(contact => contact.side === flight.side && contact.taskForceId === flight.target?.taskForceId)
  if (report && !report.held) reasons.push(`The last sighting of them is ${ago(state.time - report.lastSeen)} old.`)
  return reasons.join(' ')
}

/** How long a type takes to fuel and arm for a mission. */
export function armSeconds(role: AircraftRole, mission: AirMission): number {
  if (mission === 'cap') return 300
  if (mission === 'look' || mission === 'search' || mission === 'transfer') return 600
  if (role === 'fighter' || role === 'floatplane') return 900
  return role === 'diveBomber' ? 1500 : 2100
}

/** What a home launches with: a carrier's lifts and deck, a field's runway, or a ship's catapults. */
export interface DeckRates {
  kind: HomeInfo['kind']
  side: Side
  lifts: number
  catapults: number
  /** The most aircraft it sends in one launch; none for a field, which has no such limit. */
  deckload?: number
}

export function deckOf(info: HomeInfo): DeckRates {
  const fit = info.kind === 'base' ? undefined : info.shipClass.aircraft
  return { kind: info.kind, side: info.side, lifts: fit?.flightDeck?.lifts ?? 1, catapults: fit?.catapults ?? 0, ...(info.kind === 'carrier' && { deckload: deckload(info.shipClass) }) }
}

/** How long a home takes to launch each aircraft of a flight, with the wind it wants. */
export function launchEach(deck: DeckRates): number {
  if (deck.kind === 'carrier') return DECK_LAUNCH_SECONDS[deck.side]
  if (deck.kind === 'base') return FIELD_LAUNCH_SECONDS
  return deck.catapults > 0 ? CATAPULT_SECONDS / deck.catapults : HOIST_SECONDS
}

/**
 * How long a home takes to get a flight away from the order: armed (unless it is held armed), spotted and warmed up on
 * a carrier, a deckload at a time, launched and formed up. The same steps and times `stepFlight` takes it through.
 */
export function deckSeconds(deck: DeckRates, parts: readonly { role: AircraftRole; count: number }[], mission: AirMission, held = false): number {
  const count = parts.reduce((sum, part) => sum + part.count, 0)
  const arming = held ? 0 : Math.max(0, ...parts.map(part => armSeconds(part.role, mission)))
  const spotting = deck.kind === 'carrier' ? (count / deck.lifts) * LIFT_SECONDS + (mission === 'cap' ? WARM_UP_CAP_SECONDS : WARM_UP_SECONDS) * Math.ceil(count / (deck.deckload ?? Infinity) || 1) : 0
  return arming + spotting + count * launchEach(deck) + FORM_UP_SECONDS
}

/** How a strike of these aircraft goes out from a home: its aim is reckoned at this (`aim.ts`). */
export function strikePace(deck: DeckRates, parts: readonly { role: AircraftRole; count: number; cruiseKnots: number }[], mission: AirMission = 'strike', held = false): StrikePace {
  return { knots: Math.min(...parts.map(part => part.cruiseKnots)), deckSeconds: deckSeconds(deck, parts, mission, held) }
}

/** A flight's parts as the pace of a strike is reckoned from them. */
export function rolesOf(state: SimState, world: World, parts: readonly FlightPart[]): { role: AircraftRole; count: number; cruiseKnots: number }[] {
  return parts.flatMap(part => {
    const aircraft = world.data.aircraft[squadronOf(state, part.squadronId)?.aircraft ?? '']
    return aircraft && part.count > 0 ? [{ role: aircraft.role, count: part.count, cruiseKnots: aircraft.cruiseKnots }] : []
  })
}

const CARRIER_TYPES: readonly ShipType[] = ['escortCarrier', 'fleetCarrier', 'lightCarrier']

/** Whether an estimate of a force has carriers in it. */
export function hasCarriers(estimate: Estimate): boolean {
  return CARRIER_TYPES.some(type => (estimate.types?.[type] ?? 0) > 0)
}

/** How long a type stays up: its range at its cruising speed, and never less than its radius asks, flown out and back with a slower formation. */
export function enduranceSeconds(aircraft: Aircraft): number {
  return Math.max((aircraft.rangeNmi / aircraft.cruiseKnots) * 0.9, (2.3 * aircraft.radiusNmi) / aircraft.cruiseKnots + 0.75) * 3600
}

/**
 * How much further than the visibility at the sea's face a force under way is made out from the air, by its many ships and
 * their wakes. Set by how both navies spaced their searches, 25 to 30
 * miles to be looked over on each side of a line, and by the carriers seen 35 miles off at Santa Cruz (judgement).
 */
const FROM_THE_AIR = 1.35

/** How far an aircraft over a place sees ships on the sea, in nautical miles: by the light, the visibility and the cloud, which hides nothing from a scout, who flies `below` it. */
export function airSightNmi(state: SimState, at: Position, below = false): number {
  const light = lightAt(state.time, at)
  const weather = weatherAt(state.seed, state.time, at)
  if (light.level === 'night') return light.moonUp && light.moonFraction > 0.5 ? 4 : 1.5
  const clear = Math.max(3, weather.visibilityNmi * FROM_THE_AIR * (below ? 1 : 1 - 0.5 * weather.cloud))
  return light.level === 'twilight' ? clear * 0.5 : clear
}

/** How far aircraft fly one way to a new home, in their radii of action: with no fight to allow for, and nothing to carry. */
const FERRY_RADII = 1.8

export interface FlightPlan {
  mission: AirMission
  parts: FlightPart[]
  target?: FlightTarget
  search?: NonNullable<Flight['search']>
  /** The bomb a search's aircraft carry, where they go armed. */
  bombKg?: number
  /** A transfer's new home. */
  transferTo?: Home
  staff?: boolean
  /** How aircraft to be flown into ships come in; by lot unless given. */
  approach?: 'high' | 'low'
  /** A patrol's height, its navy's practice unless given; or a low patrol. */
  altitudeFt?: number
  low?: true
  /** A strike to be armed and held, with no target yet, and what it is armed for. */
  hold?: true
  load?: Load
}

/** Orders a flight: its aircraft start fuelling and arming. Returns the flight, or why it can't be flown. */
export function planFlight(state: SimState, world: World, side: Side, plan: FlightPlan): Flight | string {
  const parts = plan.parts.filter(part => part.count > 0)
  if (parts.length === 0) return 'No aircraft were chosen.'
  const to = plan.mission === 'transfer' && plan.transferTo ? homeInfo(state, world, plan.transferTo) : undefined
  if (plan.mission === 'transfer' && (!to || to.side !== side)) return 'They can only move to a ship or base of their own side.'
  let home: Home | undefined
  let info: HomeInfo | undefined
  let arm = 0
  let knots = Infinity
  let radius = Infinity
  let diving = false
  let landing = 0
  for (const part of parts) {
    const squadron = squadronOf(state, part.squadronId)
    const aircraft = squadron && world.data.aircraft[squadron.aircraft]
    if (!squadron || !aircraft || squadron.side !== side) return 'There is no such squadron.'
    if (home && homeKey(home) !== homeKey(squadron.home)) return 'A flight\'s squadrons must share a ship or a base.'
    home = squadron.home
    info ??= homeInfo(state, world, home)
    if (!info) return 'Its ship or base is not in the theatre.'
    const why = cannotOperate(state, world, info, aircraft, false, false, to !== undefined)
    if (why) return why
    if (part.special) {
      if (!mayFlySpecial(state, world, side)) return 'Kamikaze attacks have not been authorised.'
      if (!canBeSpecial(aircraft)) return `${squadron.name}'s aircraft can't be flown so.`
      if (plan.hold || !(plan.mission === 'strike' || (plan.mission === 'baseAttack' && plan.target?.what === 'ships'))) return 'Kamikaze attacks are flown only against ships.'
    }
    if (!Number.isInteger(part.count) || parts.reduce((sum, each) => sum + (each.squadronId === part.squadronId ? each.count : 0), 0) > available(state, squadron)) return `${squadron.name} has not that many aircraft ready.`
    if (plan.mission === 'cap' && aircraft.role !== 'fighter' && !(plan.low && aircraft.role === 'diveBomber')) return 'Only fighters fly a combat air patrol.'
    if (to) {
      if (to.kind === 'catapult') return 'A ship with catapults takes only her own aircraft.'
      const there = cannotOperate(state, world, to, aircraft, true)
      if (there) return there
      if (to.kind === 'base' && !fromWater(aircraft)) landing += part.count
    }
    if ((plan.mission === 'strike' || plan.mission === 'baseAttack') && aircraft.role !== 'fighter' && !aircraft.bombs && !aircraft.torpedo && !part.special) return `${squadron.name}'s aircraft carry no bombs or torpedoes.`
    diving ||= aircraft.role === 'diveBomber'
    arm = Math.max(arm, armSeconds(aircraft.role, plan.mission))
    knots = Math.min(knots, aircraft.cruiseKnots)
    radius = Math.min(radius, part.special ? specialReach(aircraft) : aircraft.radiusNmi)
  }
  if (!home || !info) return 'No aircraft were chosen.'
  if (landing > 0 && to?.kind === 'base' && landing > roomLeft(state, world, to.base)) return 'The fields there are full.'
  if (plan.target && distanceNmi(info.position, plan.target.position) > radius) return 'The target is beyond their radius.'
  if (plan.search && (plan.search.rangeNmi > radius * 1.2 || plan.search.rangeNmi < 10)) return 'The search is further than they can fly and return.'
  if (plan.search && parts.length !== 1) return 'A search is flown by one squadron.'
  if (to && homeKey(plan.transferTo as Home) === homeKey(home)) return 'They are there already.'
  if (to && distanceNmi(info.position, to.position) > radius * FERRY_RADII) return 'It is further than they can fly.'
  const flight: Flight = {
    id: state.nextId++,
    side,
    mission: plan.mission,
    home: { ...home },
    parts: parts.map(part => ({ ...part })),
    phase: 'arming',
    phaseEnds: state.time + arm,
    moved: 0,
    position: { ...info.position },
    heading: 0,
    knots,
    waypoints: [],
    armed: plan.mission === 'strike' || plan.mission === 'baseAttack' || plan.bombKg !== undefined,
    ...(plan.bombKg !== undefined && { bombKg: plan.bombKg }),
    ...(plan.target && { target: { ...plan.target, position: { ...plan.target.position } } }),
    ...(plan.search && { search: { ...plan.search, ...(plan.search.bearings && { bearings: [...plan.search.bearings] }) } }),
    ...(to && plan.transferTo && { transferTo: { ...plan.transferTo } }),
    ...(plan.staff && { staff: true }),
    ...(parts.some(part => part.special) && { approach: plan.approach ?? (roll(state) < (specialPractice(world.data, state.time)?.approach.highShare ?? 1) ? 'high' : 'low') }),
    ...(plan.mission === 'cap' && { altitudeFt: plan.low ? LOW_PATROL_FT : plan.altitudeFt ?? practiceFor(state, world, home).patrol.capFt }),
    ...(plan.low && { low: true as const }),
    ...(plan.low && diving && { dive: true as const }),
    ...(plan.hold && { hold: true as const }),
    ...(plan.load && { load: plan.load }),
  }
  state.flights.push(flight)
  return flight
}

/** Puts a flight's aircraft back with their squadrons to be serviced, and ends it. */
function stand(state: SimState, flight: Flight, serviceSeconds: number): void {
  for (const part of flight.parts) {
    const squadron = squadronOf(state, part.squadronId)
    if (squadron && part.count > 0 && serviceSeconds > 0) squadron.servicing.push({ count: part.count, until: state.time + serviceSeconds })
  }
  state.flights = state.flights.filter(candidate => candidate !== flight)
}

/** Calls a flight off: one not yet launched stands down, and one in the air turns for home. */
export function cancelFlight(state: SimState, flight: Flight): void {
  if (flight.phase === 'arming' || flight.phase === 'spotting' || flight.phase === 'ready') {
    lookCalledOff(state, flight)
    stand(state, flight, flight.phase === 'arming' ? 0 : 600)
  }
  else if (flight.phase === 'formingUp' || flight.phase === 'outbound' || flight.phase === 'onStation') {
    flight.phase = 'returning'
    flight.waypoints = []
    delete flight.shadowing
  }
}

/** The last of a flight is off: it circles to form up, on the fuel it took off with. */
function formUp(state: SimState, world: World, flight: Flight): void {
  drawTorpedoes(state, world, flight)
  sortieFlown(state, world, flight)
  flight.phase = 'formingUp'
  flight.phaseEnds = state.time + FORM_UP_SECONDS
  flight.enduranceEnds = state.time + Math.min(...partsOf(state, world, flight).map(part => enduranceSeconds(part.aircraft)))
  strikeSent(state, world, flight)
}

/** A ship has entered port or been abandoned: what she has not yet sent off is struck below, and of a flight taking off, what is off goes on by itself. */
export function strikeBelow(state: SimState, world: World, shipId: string): void {
  for (const flight of state.flights.filter(each => 'shipId' in each.home && each.home.shipId === shipId)) {
    if (flight.phase !== 'launching') {
      if (flight.phase === 'arming' || flight.phase === 'spotting' || flight.phase === 'ready') cancelFlight(state, flight)
      continue
    }
    const off = Math.floor(flight.moved)
    if (off < 1) {
      stand(state, flight, 600)
      continue
    }
    let left = flightCount(flight) - off
    for (const part of flight.parts.toReversed()) {
      const below = Math.min(left, part.count)
      part.count -= below
      left -= below
      if (below > 0) squadronOf(state, part.squadronId)?.servicing.push({ count: below, until: state.time + 600 })
    }
    formUp(state, world, flight)
  }
}

function deckFlights(state: SimState, home: Home, phases: Flight['phase'][]): Flight[] {
  const key = homeKey(home)
  return state.flights.filter(flight => phases.includes(flight.phase) && homeKey(flight.home) === key)
}

/** Moves a flight towards a place at its speed. True once it is there. */
function fly(flight: Flight, to: Position, seconds: number): boolean {
  const left = distanceNmi(flight.position, to)
  const run = (flight.knots * seconds) / 3600
  if (left <= run) {
    flight.position = { ...to }
    return true
  }
  flight.heading = bearingDegrees(flight.position, to)
  flight.position = destination(flight.position, flight.heading, run)
  return false
}

/** How far a search's aircraft goes across at the end of its line, half the way to the next line `apart` degrees off. */
export const crossLegNmi = (rangeNmi: number, apart: number): number => Math.min(CROSS_LEG_MOST_NMI, rangeNmi * Math.sin((apart * Math.PI) / 360))

/** Splits a search into its lines, each flown out, across half the way to the next line on its left, and home between the two. */
function fanOut(state: SimState, flight: Flight, from: Position): void {
  const search = flight.search
  const part = flight.parts[0]
  if (!search || !part) return
  const perLine = search.perLine ?? 1
  const lines = Math.ceil(part.count / perLine)
  const width = ((search.toBearing - search.fromBearing + 360) % 360) || 360
  const each = search.apart ?? width / lines
  const across = crossLegNmi(search.rangeNmi, each)
  let left = part.count
  for (let index = 0; index < lines; index++) {
    const bearing = search.bearings?.[index] ?? (search.fromBearing + (width / lines) * (index + 0.5)) % 360
    const out = destination(from, bearing, search.rangeNmi)
    const { search: _search, ...rest } = flight
    const count = Math.min(perLine, left)
    left -= count
    state.flights.push({
      ...rest,
      id: state.nextId++,
      home: { ...flight.home },
      parts: [{ squadronId: part.squadronId, count }],
      phase: 'outbound',
      position: { ...from },
      heading: bearing,
      waypoints: [out, destination(out, (bearing + 270) % 360, across)],
      sector: { search: flight.id, fromBearing: search.fromBearing, toBearing: search.toBearing, rangeNmi: search.rangeNmi, bearing, acrossNmi: across },
    })
  }
  state.flights = state.flights.filter(candidate => candidate !== flight)
}

/**
 * A carrier takes aboard this share more than the aircraft she was built to carry, parked on deck: Enterprise
 * took Yorktown's at Midway, and Hornet's deck was cleared over the side at Santa Cruz.
 */
const DECK_PARK = 1.25

/** How many more aircraft a carrier has room for, those of hers in the air counted as aboard. */
export function roomAboard(state: SimState, world: World, shipId: string): number {
  const carried = world.data.classes[shipRecord(world.data, shipId)?.class ?? '']?.aircraft.carried ?? 0
  let aboard = 0
  for (const squadron of state.squadrons) if ('shipId' in squadron.home && squadron.home.shipId === shipId) aboard += squadron.strength
  return Math.max(0, Math.floor(carried * DECK_PARK) - aboard)
}

/** A flight coming down on another carrier with too little room: those past what she can park go over the side. */
function crowd(state: SimState, world: World, flight: Flight, home: Home): void {
  if (!('shipId' in home)) return
  let over = flightCount(flight) - roomAboard(state, world, home.shipId)
  if (over <= 0) return
  const lost = over
  for (const part of [...flight.parts].reverse()) {
    const gone = Math.min(part.count, over)
    if (gone <= 0) continue
    const squadron = squadronOf(state, part.squadronId)
    if (squadron) {
      squadron.strength = Math.max(0, squadron.strength - gone)
      comeBack(squadron, gone)
    }
    part.count -= gone
    over -= gone
  }
  tell(state, { side: flight.side, kind: 'flightLost', position: { ...flight.position }, detail: `${lost} aircraft pushed over the side: no room for them aboard.`, ...homeFields(home) })
}

/** The nearest place a flight whose home is gone or can't take it could reach, if any. */
function divert(state: SimState, world: World, flight: Flight): Home | undefined {
  const types = partsOf(state, world, flight).map(part => part.aircraft)
  const reach = Math.max(0, (((flight.enduranceEnds ?? state.time) - state.time) / 3600) * flight.knots)
  let best: { home: Home; nmi: number } | undefined
  const offer = (home: Home): void => {
    if (homeKey(home) === homeKey(flight.home)) return
    const info = homeInfo(state, world, home)
    if (!info || info.side !== flight.side || types.some(aircraft => cannotOperate(state, world, info, aircraft, true) !== undefined)) return
    const nmi = distanceNmi(flight.position, info.position)
    if (nmi <= reach && (!best || nmi < best.nmi)) best = { home, nmi }
  }
  for (const ship of state.ships) if (ship.side === flight.side && ship.taskForceId !== undefined && world.data.classes[shipRecord(world.data, ship.id)?.class ?? '']?.aircraft.flightDeck && types.every(aircraft => aircraft.carrier)) if (roomAboard(state, world, ship.id) > 0) offer({ shipId: ship.id })
  for (const base of state.bases) if (base.side === flight.side && (types.every(fromWater) || types.every(aircraft => !fromWater(aircraft)))) offer({ baseId: base.id })
  return best?.home
}

/**
 * Gives a flight a new home: its aircraft leave their squadrons for those of the same squadron already there, or for new ones. What a
 * squadron is brought back up to goes with aircraft that were ordered away. A carrier still afloat keeps it for those that only
 * came down elsewhere: she is made up again in port, first with them (`replacements.ts`).
 */
export function rehome(state: SimState, flight: Flight, home: Home): void {
  const left = new Set<Squadron>()
  for (const part of flight.parts) {
    const squadron = squadronOf(state, part.squadronId)
    if (!squadron || part.count <= 0) continue
    const share = part.count / Math.max(1, squadron.strength)
    const flown = squadron.flown && { sorties: squadron.flown.sorties * share, asOf: squadron.flown.asOf }
    squadron.strength = Math.max(0, squadron.strength - part.count)
    if (squadron.flown && flown) squadron.flown = { ...squadron.flown, sorties: squadron.flown.sorties - flown.sorties }
    const carrier = 'shipId' in squadron.home ? squadron.home.shipId : undefined
    const hers = flight.transferTo === undefined && carrier !== undefined && state.ships.some(ship => ship.id === carrier && !ship.sunk)
    const full = hers ? 0 : Math.min(part.count, squadron.establishment ?? part.count)
    if (squadron.establishment !== undefined) squadron.establishment = Math.max(0, squadron.establishment - full)
    left.add(squadron)
    // Left in ones and twos, each would be made up to strength on its own, and sooner than a whole squadron is.
    const there = state.squadrons.find(each => each !== squadron && each.side === squadron.side && each.name === squadron.name && each.aircraft === squadron.aircraft && each.experience === squadron.experience && !isReequipping(state, each) && homeKey(each.home) === homeKey(home))
    if (there) {
      there.establishment = (there.establishment ?? there.strength) + full
      there.strength += part.count
      if (flown) there.flown = { sorties: flown.sorties + (there.flown?.sorties ?? 0), asOf: Math.max(flown.asOf, there.flown?.asOf ?? flown.asOf) }
      part.squadronId = there.id
      continue
    }
    const moved: Squadron = { id: state.nextId++, side: squadron.side, name: squadron.name, aircraft: squadron.aircraft, home: { ...home }, strength: part.count, establishment: full, experience: squadron.experience, servicing: [], ...(flown && { flown }) }
    state.squadrons.push(moved)
    part.squadronId = moved.id
  }
  flight.home = { ...home }
  // One with nothing left, and nothing to be made up to, is no more.
  const gone = [...left].filter(squadron => squadron.strength <= 0 && squadron.establishment === 0 && !squadron.downed && !state.flights.some(other => other.parts.some(part => part.squadronId === squadron.id)))
  if (gone.length > 0) state.squadrons = state.squadrons.filter(squadron => !gone.includes(squadron))
}

/** How often it is asked whether a flight in the air still has somewhere to come down, in seconds. */
const NO_DECK_EVERY_SECONDS = 300

/** A flight in the air whose own deck is gone, or can't take it before its fuel is out, and with no other in reach: its side is told, once. */
function warnNoDeck(state: SimState, world: World, flight: Flight, info: HomeInfo | undefined): void {
  if (flight.noDeck || flight.transferTo || state.time % NO_DECK_EVERY_SECONDS !== 0 || !isAirborne(flight)) return
  const ends = flight.enduranceEnds ?? Infinity
  const damage = info && info.kind !== 'base' ? info.ship.damage : undefined
  const why = !info ? 'their home is gone' : damage?.abandoned !== undefined ? 'she has been abandoned' : info.kind === 'carrier' && (damage?.deckOutUntil ?? -Infinity) > ends ? 'her flight deck is out of action' : undefined
  if (why === undefined || divert(state, world, flight)) return
  flight.noDeck = true
  const minutes = Math.max(0, Math.round((ends - state.time) / 60))
  const count = flightCount(flight)
  tell(state, { side: flight.side, kind: 'noDeckLeft', position: { ...flight.position }, detail: `${why}, and ${count} aircraft in the air have no other deck or field in reach. ${count === 1 ? 'It has' : 'They have'} fuel for about ${minutes} minutes.`, ...homeFields(flight.home) })
}

/** A flight's aircraft are lost: out of fuel, or with nowhere to come down. */
function ditch(state: SimState, flight: Flight, why: string): void {
  const count = flightCount(flight)
  strikeEnded(state, flight, false)
  for (const part of flight.parts) {
    const squadron = squadronOf(state, part.squadronId)
    if (!squadron) continue
    squadron.strength = Math.max(0, squadron.strength - part.count)
    squadron.downed = (squadron.downed ?? 0) + part.count
  }
  state.flights = state.flights.filter(candidate => candidate !== flight)
  if (count > 0) tell(state, { side: flight.side, kind: 'flightLost', position: { ...flight.position }, detail: `${count} aircraft ${why}`, ...homeFields(flight.home) })
}

/**
 * Whether a flight formed up over its carrier waits for the rest of its wave; if not it goes at the speed of the
 * wave's slowest. Its fuel runs from its own launch, so one that waits burns it waiting.
 */
function waitsForWave(state: SimState, flight: Flight): boolean {
  let first = flight.phaseEnds ?? state.time
  let short = false
  let knots = flight.knots
  for (const other of state.flights) {
    if (other === flight || other.wave !== flight.wave) continue
    if (other.phase === 'formingUp') {
      first = Math.min(first, other.phaseEnds ?? state.time)
      if (state.time < (other.phaseEnds ?? 0)) short = true
    } else if (other.phase === 'arming' || other.phase === 'spotting' || other.phase === 'ready' || other.phase === 'launching') short = true
    else if (other.phase !== 'outbound') continue
    knots = Math.min(knots, other.knots)
  }
  if (short && state.time < first + WAVE_WAIT_SECONDS) return true
  flight.knots = knots
  return false
}

/** Whether a force has a ship with a flight deck in it. */
function withDeck(world: World, taskForce: TaskForce): boolean {
  return taskForce.shipIds.some(id => classOf(world.data, id)?.aircraft.flightDeck !== undefined)
}

/** Aircraft on their way to be flown into ships see a force they pass within this far: as far as ships see aircraft by day (`direction.ts`). */
const PASSES_NMI = 12
/** They turn on one (`TURNS_ASIDE`) so many times as often once the patrol has been among them. */
const HARRIED_DIVERT = 2

const hasSpecial = (flight: Flight): boolean => flight.parts.some(part => part.special && part.count > 0)

const UNARMED: ReadonlySet<ShipType> = new Set<ShipType>(['cargoShip', 'oiler', 'repairShip', 'seaplaneTender', 'tender', 'transport'])

/**
 * Whether a flight with aircraft to be flown into ships turns on a force it passes that is not its target: asked once for each. It is pickets and
 * patrols that drew them so ("pickets or patrol vessels which lack fighter cover", COMINCH P-009, chapter III); merchantmen by themselves are passed by, but
 * by a flight that fighters have been among, which takes "the nearest surface ship".
 */
function turnsOn(state: SimState, world: World, flight: Flight, taskForce: TaskForce, nmi: number): boolean {
  if (nmi > PASSES_NMI || flight.passed?.some(each => each.taskForceId === taskForce.id)) return false
  const crews = flight.parts.flatMap(part => (part.count > 0 ? squadronOf(state, part.squadronId)?.experience ?? [] : []))
  const harried = flight.met?.levels.some(level => level.kind === 'crash' && level.harried) ?? false
  if (!harried && taskForce.shipIds.every(id => UNARMED.has(classOf(world.data, id)?.type ?? 'cargoShip'))) {
    flight.passed = [...(flight.passed ?? []), { taskForceId: taskForce.id, position: { ...taskForce.position } }]
    return false
  }
  if (roll(state) < Math.min(...crews.map(crew => TURNS_ASIDE[crew])) * (harried ? HARRIED_DIVERT : 1)) {
    flight.target = { taskForceId: taskForce.id, position: { ...taskForce.position } }
    strikeMakesFor(state, world, flight, taskForce.id)
    flight.waypoints = []
    return true
  }
  flight.passed = [...(flight.passed ?? []), { taskForceId: taskForce.id, position: { ...taskForce.position } }]
  return false
}

/** The first force such a flight comes on and turns on, on its way to a base. */
function metOnTheWay(state: SimState, world: World, flight: Flight): void {
  if (!hasSpecial(flight)) return
  for (const taskForce of state.taskForces) {
    if (taskForce.side === flight.side || taskForce.submerged === true || Math.abs(taskForce.position.lat - flight.position.lat) * 60 > PASSES_NMI) continue
    if (turnsOn(state, world, flight, taskForce, distanceNmi(flight.position, taskForce.position))) return
  }
}

/** Whether all that is left of a flight is to be flown into ships, and needs petrol one way only. One that carries a piloted bomb comes home. */
function oneWay(state: SimState, world: World, flight: Flight): boolean {
  return hasSpecial(flight) && flight.parts.every(part => part.count <= 0 || (part.special === true && world.data.aircraft[squadronOf(state, part.squadronId)?.aircraft ?? '']?.carries === undefined))
}

/**
 * The enemy force in sight that a strike makes for, if any: the nearest. One sent for carriers goes for the nearest it
 * can tell has them, or closes the nearest it can't yet tell of; one it can tell has none it notes, and passes by.
 * `told` is whether it is one to attack. One with aircraft to be flown into ships, on its way, keeps to its target but as `turnsOn` has it. A boat under water is not seen, nor a force under a rain squall.
 */
function sighted(state: SimState, world: World, flight: Flight): { taskForce: TaskForce; told: boolean } | undefined {
  const sight = airSightNmi(state, flight.position)
  const tell = Math.max(ATTACK_NMI, sight * TELL_SHARE)
  // Contact aircraft fly a sight out on either side and see as far again.
  const reach = sight * (flight.mission === 'strike' && practiceFor(state, world, flight.home).strike.contactAircraft > 0 ? 2 : 1)
  const choosy = flight.target?.carriers === true
  const bound = flight.phase === 'outbound' && !flight.lastLook && flight.target?.taskForceId !== undefined && hasSpecial(flight)
  let best: { taskForce: TaskForce; nmi: number; told: boolean } | undefined
  for (const taskForce of state.taskForces) {
    if (taskForce.side === flight.side || taskForce.submerged === true || Math.abs(taskForce.position.lat - flight.position.lat) * 60 > reach) continue
    const nmi = distanceNmi(flight.position, taskForce.position)
    if (nmi > reach || (nmi > SQUALL_SIGHT_NMI && squallOver(state, state.time, taskForce.position))) continue
    if (bound && taskForce.id !== flight.target?.taskForceId) {
      if (turnsOn(state, world, flight, taskForce, nmi)) return { taskForce, told: true }
      continue
    }
    const told = !choosy || nmi <= tell
    if (choosy) {
      const passed = flight.passed?.find(each => each.taskForceId === taskForce.id)
      if (passed) {
        passed.position = { ...taskForce.position }
        continue
      }
      if (told && !withDeck(world, taskForce)) {
        flight.passed = [...(flight.passed ?? []), { taskForceId: taskForce.id, position: { ...taskForce.position } }]
        continue
      }
    }
    if (!best || (told && !best.told) || (told === best.told && nmi < best.nmi)) best = { taskForce, nmi, told }
  }
  return best
}

/**
 * A strike sent for carriers that has found none goes back for the first force it passed, if that lies near enough
 * and its fuel will take it there and home. True if it has.
 */
function lastLook(state: SimState, world: World, flight: Flight, home: Position, fuelLeft: number): boolean {
  const back = flight.passed?.[0]
  if (!back || flight.lastLook || !flight.armed) return false
  const nmi = distanceNmi(flight.position, back.position)
  if (nmi > FALLBACK_NMI && offWayNmi(flight.position, home, back.position) > airSightNmi(state, flight.position)) return false
  if (fuelLeft < ((nmi + distanceNmi(back.position, home)) / flight.knots) * 3600 + LAST_LOOK_RESERVE_SECONDS) return false
  flight.lastLook = true
  flight.target = { taskForceId: back.taskForceId, position: { ...back.position } }
  strikeMakesFor(state, world, flight, back.taskForceId)
  flight.waypoints = []
  flight.phase = 'outbound'
  return true
}

/** Whether a flight has no more fuel than takes it home with some in hand. */
function mustTurnHome(state: SimState, world: World, flight: Flight, home: Position, fuelLeft: number): boolean {
  if (oneWay(state, world, flight)) return fuelLeft < RESERVE_SECONDS
  return fuelLeft < (flight.lastLook ? LAST_LOOK_RESERVE_SECONDS : RESERVE_SECONDS) + (distanceNmi(flight.position, home) / flight.knots) * 3600
}

/** Aircraft lost coming down on a carrier's deck in the dark. */
function landInTheDark(state: SimState, flight: Flight): number {
  let lost = 0
  flight.parts.forEach((part, index) => {
    const squadron = squadronOf(state, part.squadronId)
    if (squadron) lost += lose(state, flight, [index], chance(state, part.count * NIGHT_LANDING_LOSS[squadron.experience]))
  })
  return lost
}

function turnHome(flight: Flight): void {
  flight.phase = 'returning'
  flight.waypoints = []
  delete flight.shadowing
}

/**
 * A scout holds a force in sight: it closes once to make out what is there, then stands off. One that went armed goes
 * for a carrier once it has sent her course and speed.
 */
function holdContact(state: SimState, world: World, flight: Flight, shadowing: NonNullable<Flight['shadowing']>, seconds: number): void {
  const shadowed = state.taskForces.find(taskForce => taskForce.id === shadowing.taskForceId)
  if (!shadowed || state.time >= shadowing.until) {
    flight.shadowDone = true
    turnHome(flight)
    return
  }
  if (flight.armed && state.time - shadowing.since >= AMPLIFY_SECONDS && withDeck(world, shadowed)) {
    approach(state, world, flight, shadowed.position)
    if (fly(flight, shadowed.position, seconds) || distanceNmi(flight.position, shadowed.position) < ATTACK_NMI) {
      flight.shadowDone = true
      beginAttack(state, world, flight, shadowed)
    }
    return
  }
  const nmi = distanceNmi(flight.position, shadowed.position)
  const sight = airSightNmi(state, flight.position, true)
  if (!shadowing.closed) {
    // Until her side has her ships made out (`detect/contacts.ts`).
    if (nmi > sight * SHADOW_CLOSE) fly(flight, shadowed.position, seconds)
  } else if (nmi > sight * SHADOW_STAND_OFF) fly(flight, shadowed.position, seconds)
  else if (nmi < sight * SHADOW_STAND_OFF * 0.9) fly(flight, destination(shadowed.position, nmi > 0 ? bearingDegrees(shadowed.position, flight.position) : 0, sight * SHADOW_STAND_OFF), seconds)
}

/**
 * Whether a search is spotted with what is on deck: another squadron's part of the same search, as far as one deckload
 * goes. Enterprise's went off together, 20 on 24 August 1942 and 16 of two squadrons at 06:00 on 26 October.
 */
function goesWith(info: Extract<HomeInfo, { kind: 'carrier' | 'catapult' }>, flight: Flight, onDeck: readonly Flight[]): boolean {
  if (flight.mission !== 'search' || onDeck.some(other => other.mission !== 'search' || (other.phase !== 'spotting' && other.phase !== 'ready'))) return false
  return onDeck.reduce((sum, other) => sum + flightCount(other), flightCount(flight)) <= deckload(info.shipClass)
}

/** Carries one flight forward. */
function stepFlight(state: SimState, world: World, flight: Flight, seconds: number): void {
  const info = homeInfo(state, world, flight.home)
  const count = flightCount(flight)
  if (count <= 0) {
    // None left, but their torpedoes are still running.
    if (torpedoesRunning(state, flight)) return
    strikeEnded(state, flight, false)
    state.flights = state.flights.filter(candidate => candidate !== flight)
    return
  }
  // An abandoned ship's aircraft go nowhere: those aboard are struck below, and what is off goes on by itself.
  if (info && info.kind !== 'base' && info.ship.damage?.abandoned !== undefined && !isAirborne(flight) && flight.phase !== 'landing') {
    strikeBelow(state, world, info.ship.id)
    return
  }
  warnNoDeck(state, world, flight, info)
  // Whether its home can work its aircraft matters only while they are aboard, taking off or coming down.
  const landing = isAirborne(flight) || flight.phase === 'landing'
  const working = flight.phase !== 'outbound' && flight.phase !== 'onStation' && flight.phase !== 'formingUp' && flight.phase !== 'attacking'
  const types = working ? partsOf(state, world, flight).map(part => part.aircraft) : []
  const blocked = info ? types.map(aircraft => cannotOperate(state, world, info, aircraft, landing, flight.phase === 'launching', flight.transferTo !== undefined)).find(why => why !== undefined) : 'gone'

  if (!isAirborne(flight) && flight.phase !== 'landing') {
    // Still aboard or on the field: nothing moves while the home can't work aircraft.
    if (!info || blocked) return
    flight.position = { ...info.position }
    if (flight.phase === 'arming') {
      // A held strike waits for its order, off the deck.
      if (flight.hold || state.time < (flight.phaseEnds ?? 0)) return
      // One sent to look at a harbour that has been kept on the field too long to see it by day waits for the next.
      if (flight.mission === 'look') {
        flight.phaseEnds = leaves(state, world, flight, state.time)
        if (flight.phaseEnds > state.time) return
      }
      // A deck launches by day; a field or a catapult at any hour.
      if (info.kind === 'carrier') {
        if (lightAt(state.time, info.position).level === 'night') return
        const onDeck = deckFlights(state, flight.home, ['spotting', 'ready', 'launching', 'circling', 'landing'])
        if (onDeck.length > 0 && !goesWith(info, flight, onDeck)) return
        if (flight.mission !== 'cap') {
          // Fighters waiting to go up are sent off first: they are quick, and the ship is bare without them.
          if (deckFlights(state, flight.home, ['arming']).some(other => other.mission === 'cap' && (other.phaseEnds ?? 0) <= state.time + 300)) return
          // A patrol that would run dry before this lot is off is landed first.
          const busy = deckSeconds(deckOf(info), [{ role: 'fighter', count }], flight.mission, true) - FORM_UP_SECONDS + CAP_RELIEF_SECONDS / 2
          let waiting = false
          for (const other of deckFlights(state, flight.home, ['onStation'])) {
            if (other.mission !== 'cap' || (other.enduranceEnds ?? Infinity) - state.time > busy) continue
            other.phase = 'circling'
            waiting = true
          }
          if (waiting) return
        }
        flight.phase = 'spotting'
      } else {
        flight.phase = 'launching'
        if (info.kind === 'base') {
          const drawing = partsOf(state, world, flight).filter(part => !fromWater(part.aircraft) || !tended(state, world, info.base.id, info.side))
          drawSortie(world.data, info.base, drawing.reduce((sum, part) => sum + part.count * sortieTons(world.data, part.aircraft, flight.armed === true), 0))
        }
      }
      flight.moved = 0
      return
    }
    if (flight.phase === 'spotting') {
      flight.moved += ((info.kind === 'carrier' ? info.shipClass.aircraft.flightDeck?.lifts ?? 1 : 1) * seconds) / LIFT_SECONDS
      if (flight.moved >= count) {
        flight.phase = 'ready'
        flight.phaseEnds = state.time + (flight.mission === 'cap' ? WARM_UP_CAP_SECONDS : WARM_UP_SECONDS)
      }
      return
    }
    if (flight.phase === 'ready') {
      // Warmed up, a deck's flight waits for the wind over it (`wind.ts`).
      if (state.time >= (flight.phaseEnds ?? 0) && (info.kind !== 'carrier' || (deckFlights(state, flight.home, ['launching']).length === 0 && deckPace(state, info, 'launch').pace > 0))) {
        flight.phase = 'launching'
        flight.moved = 0
      }
      return
    }
    // Launching: from a deck, at the pace the wind over it allows.
    const pace = info.kind === 'carrier' ? deckPace(state, info, 'launch').pace : 1
    if (pace === 0) return
    flight.moved += seconds / (launchEach(deckOf(info)) * pace)
    if (flight.moved >= count) formUp(state, world, flight)
    return
  }

  const fuelLeft = (flight.enduranceEnds ?? Infinity) - state.time
  switch (flight.phase) {
    case 'formingUp': {
      if (info) flight.position = { ...info.position }
      if (state.time < (flight.phaseEnds ?? 0)) return
      if (flight.wave !== undefined && waitsForWave(state, flight)) return
      meetOverField(state, world, flight)
      if (flightCount(flight) <= 0) return
      flight.departed = { position: { ...flight.position }, time: state.time }
      if (flight.search) fanOut(state, flight, flight.position)
      else if (flight.transferTo && homeInfo(state, world, flight.transferTo)?.side !== flight.side) {
        // Where they were to go has fallen or been sunk since they were ordered off: they land again where they are.
        delete flight.transferTo
        flight.report = 'Their new base is no longer there to go to.'
        turnHome(flight)
      } else if (flight.transferTo) {
        // A transfer makes its new home its own, and from there on is a flight coming back to it.
        rehome(state, flight, flight.transferTo)
        delete flight.transferTo
        turnHome(flight)
      } else {
        briefLeader(state, flight)
        flight.phase = flight.mission === 'cap' && !flight.target ? 'onStation' : 'outbound'
      }
      return
    }
    case 'onStation': {
      if (flight.mission === 'cap' && flight.target) {
        // Over a force away from home: with it while it is there and the fuel allows the flight back.
        const target = flight.target
        const over = state.taskForces.find(taskForce => taskForce.id === target.taskForceId && taskForce.side === flight.side)
        if (over) target.position = { ...over.position }
        flight.position = { ...target.position }
        const home = info?.position ?? flight.position
        if ((!over && target.taskForceId !== undefined) || fuelLeft < RESERVE_SECONDS + (distanceNmi(flight.position, home) / flight.knots) * 3600) turnHome(flight)
        return
      }
      if (flight.mission === 'cap') {
        if (info) flight.position = { ...info.position }
        if (!info || fuelLeft < CAP_RELIEF_SECONDS) flight.phase = 'circling'
        return
      }
      // A strike hunting round an empty sea.
      const found = flight.armed ? sighted(state, world, flight) : undefined
      if (found?.told) {
        flight.target = { taskForceId: found.taskForce.id, position: { ...found.taskForce.position }, ...(flight.target?.carriers && { carriers: true }) }
        strikeMakesFor(state, world, flight, found.taskForce.id)
        flight.phase = 'outbound'
        flight.waypoints = []
        return
      }
      const next = flight.waypoints[0]
      const home = info?.position ?? flight.position
      const short = mustTurnHome(state, world, flight, home, fuelLeft)
      if (found && !short) {
        // Something in sight it can't yet tell the ships of: it closes to see, and takes up its hunt again if there are no carriers.
        flight.hunted = (flight.hunted ?? 0) + (flight.knots * seconds) / 3600
        fly(flight, found.taskForce.position, seconds)
        return
      }
      if (!next || short) {
        if (lastLook(state, world, flight, home, fuelLeft)) return
        tell(state, { side: flight.side, kind: 'strikeMissed', position: { ...flight.position }, ...homeFields(flight.home), detail: whyMissed(state, flight, next === undefined), staff: flight.staff === true })
        flight.report = 'Found nothing and brought its bombs home.'
        turnHome(flight)
        return
      }
      flight.hunted = (flight.hunted ?? 0) + Math.min(distanceNmi(flight.position, next), (flight.knots * seconds) / 3600)
      if (fly(flight, next, seconds)) flight.waypoints.shift()
      return
    }
    case 'outbound': {
      const home = info?.position ?? flight.position
      if (mustTurnHome(state, world, flight, home, fuelLeft)) {
        if (lastLook(state, world, flight, home, fuelLeft)) return
        if (flight.armed) flight.report = 'Turned back short of fuel.'
        if (flight.shadowing) flight.shadowDone = true
        turnHome(flight)
        return
      }
      if (flight.mission === 'search') {
        if (flight.shadowing) {
          holdContact(state, world, flight, flight.shadowing, seconds)
          return
        }
        const next = flight.waypoints[0]
        if (!next) turnHome(flight)
        else if (fly(flight, next, seconds)) flight.waypoints.shift()
        return
      }
      const target = flight.target
      if (!target) {
        turnHome(flight)
        return
      }
      if (flight.mission === 'look') {
        // One pass over the base, and home (`intel/looks.ts`).
        const there = fly(flight, target.position, seconds)
        if (distanceNmi(flight.position, target.position) <= LOOK_NMI) overBase(state, world, flight)
        if (there) turnHome(flight)
        return
      }
      if (flight.mission === 'cap') {
        // Fighters sent to patrol over a force of their own side's: they make for where it is now.
        const over = state.taskForces.find(taskForce => taskForce.id === target.taskForceId && taskForce.side === flight.side)
        if (over) target.position = { ...over.position }
        // Those that have come to stand over a field of the enemy's fight whatever patrol is over it already.
        if (fly(flight, target.position, seconds)) {
          if (target.baseId !== undefined) meetOverField(state, world, flight)
          flight.phase = 'onStation'
        }
        return
      }
      if (target.baseId !== undefined) {
        // Met by the base's fighters on the way in once it is seen coming; then in to attack (`strike.ts`).
        metOnTheWay(state, world, flight)
        if (flight.target !== target) return
        approach(state, world, flight, target.position)
        if (fly(flight, target.position, seconds) || distanceNmi(flight.position, target.position) < ATTACK_NMI) beginBaseAttack(state, world, flight, target.baseId, target.what ?? 'airfield')
        return
      }
      // Against ships: make for whatever of the enemy is in sight, else for where they were said to be.
      const found = sighted(state, world, flight)
      if (found) {
        // Met by the force's fighters on the way in once it is seen coming; then in to attack (`strike.ts`). A strike
        // still making out what is there is met by a carrier force's fighters all the same.
        const over = found.taskForce
        if (found.told || withDeck(world, over)) approach(state, world, flight, over.position, over)
        if (fly(flight, over.position, seconds) || (found.told && distanceNmi(flight.position, over.position) < ATTACK_NMI)) beginAttack(state, world, flight, over)
        return
      }
      if (fly(flight, target.position, seconds)) {
        flight.phase = 'onStation'
        flight.waypoints = flight.lastLook ? [] : huntLegs(state, flight, target.position)
      }
      return
    }
    case 'attacking': {
      stepAttack(state, world, flight)
      return
    }
    case 'returning': {
      if (!info || (blocked && fuelLeft < RESERVE_SECONDS * 2)) {
        const other = divert(state, world, flight)
        if (other) {
          crowd(state, world, flight, other)
          rehome(state, flight, other)
        } else if (!info) ditch(state, flight, 'lost with nowhere to land.')
        if (!info) return
      }
      // Sent further than they had petrol to come back from, they come down in the sea on the way.
      if (fuelLeft < 0 && oneWay(state, world, flight)) {
        ditch(state, flight, 'lost on their way back, out of fuel.')
        return
      }
      if (fly(flight, info.position, seconds) || distanceNmi(flight.position, info.position) < 3) flight.phase = 'circling'
      return
    }
    case 'circling': {
      if (info) flight.position = { ...info.position }
      // Too little wind over her deck to land on is as a deck that can't take them: they wait, or go elsewhere as their fuel runs low.
      if (!info || blocked || (info.kind === 'carrier' && deckPace(state, info, 'recover').pace === 0)) {
        const other = !info || fuelLeft < RESERVE_SECONDS ? divert(state, world, flight) : undefined
        if (other) {
          crowd(state, world, flight, other)
          rehome(state, flight, other)
          flight.phase = 'returning'
        } else if (!info || fuelLeft < -DITCH_AFTER_SECONDS) ditch(state, flight, 'ditched out of fuel.')
        return
      }
      if (info.kind === 'carrier' && deckFlights(state, flight.home, ['spotting', 'ready', 'launching']).length > 0) {
        if (fuelLeft < -DITCH_AFTER_SECONDS) ditch(state, flight, 'ditched out of fuel, waiting for the deck.')
        return
      }
      if (flight.mission !== 'cap') meetOverField(state, world, flight)
      flight.phase = 'landing'
      flight.moved = 0
      return
    }
    case 'landing': {
      const pace = info?.kind === 'carrier' ? deckPace(state, info, 'recover').pace : 1
      if (!info || blocked || pace === 0) {
        flight.phase = 'circling'
        return
      }
      flight.position = { ...info.position }
      flight.moved += seconds / ((info.kind === 'carrier' ? DECK_LAND_SECONDS : info.kind === 'base' ? FIELD_LAND_SECONDS : HOIST_SECONDS) * pace)
      if (flight.moved < count) return
      const crashed = info.kind === 'carrier' && lightAt(state.time, info.position).level === 'night' ? landInTheDark(state, flight) : 0
      const wrecked = lostInOperations(state, world, flight, info.position)
      const down = `${wrecked > 0 ? ` ${wrecked} ${wrecked === 1 ? 'was' : 'were'} lost in accidents.` : ''}${crashed > 0 ? ` ${crashed} ${crashed === 1 ? 'was' : 'were'} lost landing in the dark.` : ''}`
      if (flight.mission === 'strike' || flight.mission === 'baseAttack') tell(state, { side: flight.side, kind: 'strikeReturned', position: { ...info.position }, detail: `${count - crashed - wrecked} aircraft back${flight.report ? `. ${flight.report}` : '.'}${down}`, ...homeFields(flight.home), staff: flight.staff === true })
      lookHome(state, flight)
      if (flight.armed) drawTorpedoes(state, world, flight, true)
      strikeEnded(state, flight, true)
      stand(state, flight, SERVICE_SECONDS)
      return
    }
  }
}

/** What losing a ship costs in aircraft: all she had aboard. Flights of hers in the air must find somewhere else. */
function casualties(state: SimState): void {
  const sunk = new Set(state.ships.filter(ship => ship.sunk).map(ship => ship.id))
  if (sunk.size === 0 || !state.squadrons.some(squadron => 'shipId' in squadron.home && sunk.has(squadron.home.shipId))) return
  state.flights = state.flights.filter(flight => !('shipId' in flight.home && sunk.has(flight.home.shipId)) || isAirborne(flight) || flight.phase === 'landing')
  for (const squadron of state.squadrons) {
    if (!('shipId' in squadron.home) || !sunk.has(squadron.home.shipId)) continue
    let flying = 0
    for (const flight of state.flights) for (const part of flight.parts) if (part.squadronId === squadron.id) flying += part.count
    squadron.strength = flying
    squadron.servicing = []
  }
  state.squadrons = state.squadrons.filter(squadron => squadron.strength > 0)
}

/** Carries every flight forward, and brings serviced aircraft back to readiness. */
export function stepFlights(state: SimState, world: World, seconds: number): void {
  if (state.time % 300 === 0) {
    casualties(state)
    for (const squadron of state.squadrons) if (squadron.servicing.length > 0) squadron.servicing = squadron.servicing.filter(batch => batch.until > state.time)
  }
  for (const flight of [...state.flights]) if (state.flights.includes(flight)) stepFlight(state, world, flight, seconds)
}
