import { shipRecord } from '../data/ships.ts'
import { tell } from '../detect/messages.ts'
import type { Aircraft } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { weatherAt } from '../world/weather.ts'
import { deckPace } from './wind.ts'
import { ATTACK_NMI, approach, beginAttack, beginBaseAttack, stepAttack } from './strike.ts'
import { type HomeInfo, available, cannotOperate, flightCount, fromWater, homeFields, homeInfo, homeKey, isAirborne, partsOf, squadronOf } from './squadrons.ts'
import type { AirMission, Flight, FlightPart, FlightTarget, Home } from './types.ts'

/** A lift brings one aircraft up, or strikes one below, in this long. */
const LIFT_SECONDS = 45
/** Engines are warmed on deck for this long before a launch; fighters held at readiness need less. */
export const WARM_UP_SECONDS = 600
const WARM_UP_CAP_SECONDS = 180
/** One aircraft leaves a carrier's deck in this long, and a runway in this long. */
const DECK_LAUNCH_SECONDS: Record<Side, number> = { allies: 30, japan: 20 }
const FIELD_LAUNCH_SECONDS = 20
/** A ship with catapults shoots one off each in this long, and takes this long to pick one up from the water. */
const CATAPULT_SECONDS = 180
const HOIST_SECONDS = 300
/** One aircraft lands on a deck in this long, and on a field in this long. */
const DECK_LAND_SECONDS = 40
const FIELD_LAND_SECONDS = 30
/** A flight takes this long to join up once the last of it is off. */
export const FORM_UP_SECONDS = 300
/** An aircraft back from a flight is ready for another after this long. */
export const SERVICE_SECONDS = 1800
/** A flight turns for home with this much flying left beyond the way back. */
const RESERVE_SECONDS = 1800
/** A fighter patrol comes down with this much fuel left. */
const CAP_RELIEF_SECONDS = 3600
/** A strike that finds nothing where it was sent hunts round it on legs this long. */
export const HUNT_LEG_NMI = 30
/**
 * A search aircraft holds a force in sight for this long, or until her fuel sends her home: long enough for a
 * strike armed on her report to reach it, as the scouts of 1942 held theirs.
 */
export const SHADOW_SECONDS = 4 * 3600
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
  const reasons = [huntDone ? `It hunted round where they should have been on ${HUNT_LEG_NMI}-mile legs and saw no one.` : 'Its fuel turned it home before its hunt was done.']
  const report = flight.target?.taskForceId === undefined ? undefined : state.contacts.find(contact => contact.side === flight.side && contact.taskForceId === flight.target?.taskForceId)
  if (report && !report.held) reasons.push(`The last sighting of them is ${ago(state.time - report.lastSeen)} old.`)
  return reasons.join(' ')
}

/** How long a type takes to fuel and arm for a mission. */
function armSeconds(aircraft: Aircraft, mission: AirMission): number {
  if (mission === 'cap') return 300
  if (mission === 'search' || mission === 'transfer') return 600
  if (aircraft.role === 'fighter' || aircraft.role === 'floatplane') return 900
  return aircraft.role === 'diveBomber' ? 1500 : 2100
}

/** How long a type stays up: its range at its cruising speed, and never less than its radius asks, flown out and back with a slower formation. */
function enduranceSeconds(aircraft: Aircraft): number {
  return Math.max((aircraft.rangeNmi / aircraft.cruiseKnots) * 0.9, (2.3 * aircraft.radiusNmi) / aircraft.cruiseKnots + 0.75) * 3600
}

/** How far an aircraft over a place sees ships on the sea, in nautical miles: by the light, the visibility and the cloud. */
export function airSightNmi(state: SimState, at: Position): number {
  const light = lightAt(state.time, at)
  const weather = weatherAt(state.seed, state.time, at)
  if (light.level === 'night') return light.moonUp && light.moonFraction > 0.5 ? 4 : 1.5
  const clear = Math.max(3, Math.min(weather.visibilityNmi, 30) * (1 - 0.5 * weather.cloud))
  return light.level === 'twilight' ? clear * 0.5 : clear
}

/** How far aircraft fly one way to a new home, in their radii of action: with no fight to allow for, and nothing to carry. */
const FERRY_RADII = 1.8

export interface FlightPlan {
  mission: AirMission
  parts: FlightPart[]
  target?: FlightTarget
  search?: NonNullable<Flight['search']>
  /** A transfer's new home. */
  transferTo?: Home
  staff?: boolean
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
  for (const part of parts) {
    const squadron = squadronOf(state, part.squadronId)
    const aircraft = squadron && world.data.aircraft[squadron.aircraft]
    if (!squadron || !aircraft || squadron.side !== side) return 'There is no such squadron.'
    if (home && homeKey(home) !== homeKey(squadron.home)) return 'A flight\'s squadrons must share a ship or a base.'
    home = squadron.home
    info ??= homeInfo(state, world, home)
    if (!info) return 'Its ship or base is not in the theatre.'
    const why = cannotOperate(state, world, info, aircraft)
    if (why) return why
    if (!Number.isInteger(part.count) || part.count > available(state, squadron)) return `${squadron.name} has not that many aircraft ready.`
    if (plan.mission === 'cap' && aircraft.role !== 'fighter') return 'Only fighters fly a combat air patrol.'
    if (to) {
      if (to.kind === 'catapult') return 'A ship with catapults takes only her own aircraft.'
      const there = cannotOperate(state, world, to, aircraft, true)
      if (there) return there
    }
    if ((plan.mission === 'strike' || plan.mission === 'baseAttack') && aircraft.role !== 'fighter' && !aircraft.bombs && !aircraft.torpedo) return `${squadron.name}'s aircraft carry no bombs or torpedoes.`
    arm = Math.max(arm, armSeconds(aircraft, plan.mission))
    knots = Math.min(knots, aircraft.cruiseKnots)
    radius = Math.min(radius, aircraft.radiusNmi)
  }
  if (!home || !info) return 'No aircraft were chosen.'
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
    armed: plan.mission === 'strike' || plan.mission === 'baseAttack',
    ...(plan.target && { target: { ...plan.target, position: { ...plan.target.position } } }),
    ...(plan.search && { search: { ...plan.search } }),
    ...(to && plan.transferTo && { transferTo: { ...plan.transferTo } }),
    ...(plan.staff && { staff: true }),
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
  if (flight.phase === 'arming' || flight.phase === 'spotting' || flight.phase === 'ready') stand(state, flight, flight.phase === 'arming' ? 0 : 600)
  else if (flight.phase === 'formingUp' || flight.phase === 'outbound' || flight.phase === 'onStation') {
    flight.phase = 'returning'
    flight.waypoints = []
    delete flight.shadowing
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

/** Splits a search into its aircraft, each on its own leg out, across and back. */
function fanOut(state: SimState, flight: Flight, from: Position): void {
  const search = flight.search
  const part = flight.parts[0]
  if (!search || !part) return
  const width = ((search.toBearing - search.fromBearing + 360) % 360) || 360
  const each = width / part.count
  const across = Math.min(120, 2 * search.rangeNmi * Math.sin((each * Math.PI) / 360))
  for (let index = 0; index < part.count; index++) {
    const bearing = (search.fromBearing + each * (index + 0.5)) % 360
    const out = destination(from, bearing, search.rangeNmi)
    const { search: _search, ...rest } = flight
    state.flights.push({
      ...rest,
      id: state.nextId++,
      home: { ...flight.home },
      parts: [{ squadronId: part.squadronId, count: 1 }],
      phase: 'outbound',
      position: { ...from },
      heading: bearing,
      waypoints: [out, destination(out, (bearing + 90 + each / 2) % 360, across)],
      sector: { search: flight.id, fromBearing: search.fromBearing, toBearing: search.toBearing, rangeNmi: search.rangeNmi, bearing },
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
    if (squadron) squadron.strength = Math.max(0, squadron.strength - gone)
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

/** Gives a flight a new home: its aircraft leave their squadrons for new ones there. */
function rehome(state: SimState, flight: Flight, home: Home): void {
  for (const part of flight.parts) {
    const squadron = squadronOf(state, part.squadronId)
    if (!squadron || part.count <= 0) continue
    squadron.strength = Math.max(0, squadron.strength - part.count)
    // What a squadron is brought back up to goes with its aircraft.
    if (squadron.establishment !== undefined) squadron.establishment = Math.max(0, squadron.establishment - part.count)
    const moved = { id: state.nextId++, side: squadron.side, name: squadron.name, aircraft: squadron.aircraft, home: { ...home }, strength: part.count, establishment: part.count, experience: squadron.experience, servicing: [] }
    state.squadrons.push(moved)
    part.squadronId = moved.id
  }
  flight.home = { ...home }
}

/** A flight's aircraft are lost: out of fuel, or with nowhere to come down. */
function ditch(state: SimState, flight: Flight, why: string): void {
  const count = flightCount(flight)
  for (const part of flight.parts) {
    const squadron = squadronOf(state, part.squadronId)
    if (squadron) squadron.strength = Math.max(0, squadron.strength - part.count)
  }
  state.flights = state.flights.filter(candidate => candidate !== flight)
  if (count > 0) tell(state, { side: flight.side, kind: 'flightLost', position: { ...flight.position }, detail: `${count} aircraft ${why}`, ...homeFields(flight.home) })
}

/** The enemy task force nearest a flight that it can see, if any. */
function sighted(state: SimState, flight: Flight): SimState['taskForces'][number] | undefined {
  const reach = airSightNmi(state, flight.position)
  let best: { taskForce: SimState['taskForces'][number]; nmi: number } | undefined
  for (const taskForce of state.taskForces) {
    if (taskForce.side === flight.side || Math.abs(taskForce.position.lat - flight.position.lat) > 1) continue
    const nmi = distanceNmi(flight.position, taskForce.position)
    if (nmi <= reach && (!best || nmi < best.nmi)) best = { taskForce, nmi }
  }
  return best?.taskForce
}

function turnHome(flight: Flight): void {
  flight.phase = 'returning'
  flight.waypoints = []
  delete flight.shadowing
}

/** Carries one flight forward. */
function stepFlight(state: SimState, world: World, flight: Flight, seconds: number): void {
  const info = homeInfo(state, world, flight.home)
  const count = flightCount(flight)
  if (count <= 0) {
    state.flights = state.flights.filter(candidate => candidate !== flight)
    return
  }
  // Whether its home can work its aircraft matters only while they are aboard, taking off or coming down.
  const landing = isAirborne(flight) || flight.phase === 'landing'
  const working = flight.phase !== 'outbound' && flight.phase !== 'onStation' && flight.phase !== 'formingUp' && flight.phase !== 'attacking'
  const types = working ? partsOf(state, world, flight).map(part => part.aircraft) : []
  const blocked = info ? types.map(aircraft => cannotOperate(state, world, info, aircraft, landing)).find(why => why !== undefined) : 'gone'

  if (!isAirborne(flight) && flight.phase !== 'landing') {
    // Still aboard or on the field: nothing moves while the home can't work aircraft.
    if (!info || blocked) return
    flight.position = { ...info.position }
    if (flight.phase === 'arming') {
      if (state.time < (flight.phaseEnds ?? 0)) return
      // A deck launches by day; a field or a catapult at any hour.
      if (info.kind === 'carrier') {
        if (lightAt(state.time, info.position).level === 'night') return
        if (deckFlights(state, flight.home, ['spotting', 'ready', 'launching', 'circling', 'landing']).length > 0) return
        if (flight.mission !== 'cap') {
          // Fighters waiting to go up are sent off first: they are quick, and the ship is bare without them.
          if (deckFlights(state, flight.home, ['arming']).some(other => other.mission === 'cap' && (other.phaseEnds ?? 0) <= state.time + 300)) return
          // A patrol that would run dry before this lot is off is landed first.
          const lifts = info.shipClass.aircraft.flightDeck?.lifts ?? 1
          const busy = (count / lifts) * LIFT_SECONDS + WARM_UP_SECONDS + count * DECK_LAUNCH_SECONDS[flight.side] + CAP_RELIEF_SECONDS / 2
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
      if (state.time >= (flight.phaseEnds ?? 0) && (info.kind !== 'carrier' || deckPace(state, info, 'launch').pace > 0)) {
        flight.phase = 'launching'
        flight.moved = 0
      }
      return
    }
    // Launching: from a deck, at the pace the wind over it allows.
    const pace = info.kind === 'carrier' ? deckPace(state, info, 'launch').pace : 1
    if (pace === 0) return
    const each = info.kind === 'carrier' ? DECK_LAUNCH_SECONDS[flight.side] : info.kind === 'base' ? FIELD_LAUNCH_SECONDS : info.shipClass.aircraft.catapults > 0 ? CATAPULT_SECONDS / info.shipClass.aircraft.catapults : HOIST_SECONDS
    flight.moved += seconds / (each * pace)
    if (flight.moved >= count) {
      flight.phase = 'formingUp'
      flight.phaseEnds = state.time + FORM_UP_SECONDS
      flight.enduranceEnds = state.time + Math.min(...types.map(enduranceSeconds))
    }
    return
  }

  const fuelLeft = (flight.enduranceEnds ?? Infinity) - state.time
  switch (flight.phase) {
    case 'formingUp': {
      if (info) flight.position = { ...info.position }
      if (state.time < (flight.phaseEnds ?? 0)) return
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
      } else flight.phase = flight.mission === 'cap' && !flight.target ? 'onStation' : 'outbound'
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
      const found = flight.armed ? sighted(state, flight) : undefined
      if (found) {
        flight.target = { taskForceId: found.id, position: { ...found.position } }
        flight.phase = 'outbound'
        flight.waypoints = []
        return
      }
      const next = flight.waypoints[0]
      const home = info?.position ?? flight.position
      if (!next || fuelLeft < RESERVE_SECONDS + (distanceNmi(flight.position, home) / flight.knots) * 3600) {
        tell(state, { side: flight.side, kind: 'strikeMissed', position: { ...flight.position }, ...homeFields(flight.home), detail: whyMissed(state, flight, next === undefined) })
        flight.report = 'Found nothing and brought its bombs home.'
        turnHome(flight)
      } else if (fly(flight, next, seconds)) flight.waypoints.shift()
      return
    }
    case 'outbound': {
      const home = info?.position ?? flight.position
      if (fuelLeft < RESERVE_SECONDS + (distanceNmi(flight.position, home) / flight.knots) * 3600) {
        if (flight.armed) flight.report = 'Turned back short of fuel.'
        if (flight.shadowing) flight.shadowDone = true
        turnHome(flight)
        return
      }
      if (flight.mission === 'search') {
        if (flight.shadowing) {
          const shadowed = state.taskForces.find(taskForce => taskForce.id === flight.shadowing?.taskForceId)
          if (!shadowed || state.time >= flight.shadowing.until) {
            flight.shadowDone = true
            turnHome(flight)
          }
          else if (distanceNmi(flight.position, shadowed.position) > airSightNmi(state, flight.position) * 0.4) fly(flight, shadowed.position, seconds)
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
      if (flight.mission === 'cap') {
        // Fighters sent to patrol over a force of their own side's: they make for where it is now.
        const over = state.taskForces.find(taskForce => taskForce.id === target.taskForceId && taskForce.side === flight.side)
        if (over) target.position = { ...over.position }
        if (fly(flight, target.position, seconds)) flight.phase = 'onStation'
        return
      }
      if (target.baseId !== undefined) {
        // Met by the base's fighters on the way in once it is seen coming; then in to attack (`strike.ts`).
        approach(state, world, flight, target.position)
        if (fly(flight, target.position, seconds) || distanceNmi(flight.position, target.position) < ATTACK_NMI) beginBaseAttack(state, world, flight, target.baseId, target.what ?? 'airfield')
        return
      }
      // Against ships: make for whatever of the enemy is in sight, else for where they were said to be.
      const found = sighted(state, flight)
      if (found) {
        // Met by the force's fighters on the way in once it is seen coming; then in to attack (`strike.ts`).
        approach(state, world, flight, found.position)
        if (fly(flight, found.position, seconds) || distanceNmi(flight.position, found.position) < ATTACK_NMI) beginAttack(state, world, flight, found)
        return
      }
      if (fly(flight, target.position, seconds)) {
        flight.phase = 'onStation'
        const at = target.position
        flight.waypoints = [45, 135, 225, 315, 45].map(bearing => destination(at, bearing, HUNT_LEG_NMI))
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
      if (flight.mission === 'strike' || flight.mission === 'baseAttack') tell(state, { side: flight.side, kind: 'strikeReturned', position: { ...info.position }, detail: `${count} aircraft back${flight.report ? `. ${flight.report}` : '.'}`, ...homeFields(flight.home) })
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
