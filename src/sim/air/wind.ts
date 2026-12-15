import { tell } from '../detect/messages.ts'
import { ALONGSIDE_NMI } from '../logistics/convoy.ts'
import { TOW_KNOTS, classOf, knotsMade, maxSpeedKnots } from '../logistics/fuel.ts'
import type { ShipClass } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import { type TaskForce, rejoinRoute } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { segmentIsClear } from '../world/landMask.ts'
import { type Weather, weatherAt } from '../world/weather.ts'
import type { HomeInfo } from './squadrons.ts'
import type { FlightPhase } from './types.ts'

/**
 * Carriers into the wind (`doc/simulation/air.md`, "Into the wind"). The user's call, December 2026, of the options
 * put: a task force's standing order, Automatic (the default) or Hold course; an automatic force turns into the wind
 * while its carriers launch or land, and one that holds its course works its decks on the wind it has.
 */

/**
 * The wind over the deck a carrier wants, in knots, to launch and to land her aircraft: judgement, UNSURE, with the
 * other air rates fitted to the benches. Asked for by class, so a class or navy can be given its own later.
 */
export const DECK_WIND_KNOTS = { launch: 25, recover: 20 } as const
export type DeckNeed = keyof typeof DECK_WIND_KNOTS

export function deckWindKnots(_shipClass: ShipClass | undefined, need: DeckNeed): number {
  return DECK_WIND_KNOTS[need]
}

/** At or above this share of the wind she wants, a carrier launches and lands at half her pace; below it, not at all (judgement, UNSURE). */
export const DECK_WIND_SLOW_SHARE = 0.6
/** A force stays into the wind this long after its decks are clear, for the next flight of the cycle (judgement). */
export const WIND_HOLD_SECONDS = 120
/** The least a force steams into the wind at: steerage way, for one lying stopped (judgement). */
const STEERAGE_KNOTS = 5

/** The wind over a deck: the ship's own speed and the wind's along her heading, a headwind adding and a tailwind taking away. */
export function windOverDeck(knots: number, heading: number, weather: Pick<Weather, 'windFrom' | 'windKnots'>): number {
  return Math.max(0, knots + weather.windKnots * Math.cos(((weather.windFrom - heading) * Math.PI) / 180))
}

/** How a deck works on the wind it has: 1 at its pace, 2 at half of it (each launch and landing twice as long), 0 not at all. */
export function deckPaceFor(windKnots: number, wanted: number): 0 | 1 | 2 {
  if (windKnots >= wanted) return 1
  return windKnots >= wanted * DECK_WIND_SLOW_SHARE ? 2 : 0
}

/** The course and speed a carrier is making, as the wind over her deck is reckoned from. */
function motionOf(info: Extract<HomeInfo, { kind: 'carrier' | 'catapult' }>): { heading: number; knots: number } {
  if (info.ship.battle) return { heading: info.ship.battle.heading, knots: info.ship.battle.speedKnots }
  if (info.taskForce) return { heading: info.taskForce.heading, knots: knotsMade(info.taskForce) }
  return { heading: 0, knots: 0 }
}

/** How a carrier's deck works just now for a launch or a landing, with the wind over it and what she wants. */
export function deckPace(state: SimState, info: Extract<HomeInfo, { kind: 'carrier' | 'catapult' }>, need: DeckNeed): { pace: 0 | 1 | 2; knots: number; wanted: number } {
  const motion = motionOf(info)
  const knots = windOverDeck(motion.knots, motion.heading, weatherAt(state.seed, state.time, info.position))
  const wanted = deckWindKnots(info.shipClass, need)
  return { pace: deckPaceFor(knots, wanted), knots, wanted }
}

const LAUNCHING: readonly FlightPhase[] = ['ready', 'launching']
const LANDING: readonly FlightPhase[] = ['circling', 'landing']

/** What a task force's carriers want of the wind now: to launch (a flight spotted and warming up, or taking off), to land, or nothing. */
export function deckNeed(state: SimState, world: World, taskForce: TaskForce): DeckNeed | undefined {
  let need: DeckNeed | undefined
  for (const flight of state.flights) {
    if (flight.side !== taskForce.side || !('shipId' in flight.home)) continue
    const launch = LAUNCHING.includes(flight.phase)
    if (!launch && !LANDING.includes(flight.phase)) continue
    if (!taskForce.shipIds.includes(flight.home.shipId) || !classOf(world.data, flight.home.shipId)?.aircraft.flightDeck) continue
    if (launch) return 'launch'
    need = 'recover'
  }
  return need
}

/** Whether a force is fuelling at sea: lying with an oiler force, slowed for its small ships, or oil passed in the last hour. */
function fuelling(state: SimState, taskForce: TaskForce): boolean {
  if (taskForce.rendezvous?.phase === 'together' || taskForce.slowedToFuel) return true
  const note = taskForce.fuelling
  return note !== undefined && state.time - note.time <= 3600 && (note.tookTons > 0 || note.gaveTons > 0)
}

/** Whether a force lies stopped in one of its side's ports. */
function inPort(state: SimState, world: World, taskForce: TaskForce): boolean {
  if (taskForce.route.length > 0) return false
  return state.bases.some(base => {
    const record = world.data.bases[base.id]
    return base.side === taskForce.side && record !== undefined && distanceNmi(record.position, taskForce.position) <= ALONGSIDE_NMI
  })
}

/** Why a force keeps its helm for flight operations, if it does: its order, or what it is about. */
export function holdsCourse(state: SimState, world: World, taskForce: TaskForce, engaged?: ReadonlySet<number>): string | undefined {
  if (taskForce.holdCourse) return 'It has orders to hold its course for flight operations.'
  if (engaged ? engaged.has(taskForce.id) : state.engagements.some(engagement => engagement.taskForceIds.includes(taskForce.id))) return 'It is in action and keeps its own course.'
  if (taskForce.outOfFuel || taskForce.awaitingOil) return 'It can\'t make way.'
  if (fuelling(state, taskForce)) return 'It is fuelling at sea and keeps its course for it.'
  if (inPort(state, world, taskForce)) return 'It lies in port.'
  return undefined
}

/** The course a force's orders give it, out of the wind: towards its next waypoint, or the one it lies on. */
function orderedHeading(taskForce: TaskForce): number {
  const next = taskForce.route[0]
  return next && distanceNmi(taskForce.position, next) > 1e-6 ? bearingDegrees(taskForce.position, next) : taskForce.heading
}

/** The fastest a force can go into the wind: its slowest ship's best, and no more than a tow allows. */
function fastest(world: World, taskForce: TaskForce): number {
  const top = maxSpeedKnots(world.data, taskForce) ?? taskForce.speedKnots
  return taskForce.tows ? Math.min(top, TOW_KNOTS) : top
}

/** Into the wind as a force would steer it: the course straight into it, and the least speed that gives what is wanted, as far as it can go. */
export function windCourse(world: World, taskForce: TaskForce, weather: Pick<Weather, 'windFrom' | 'windKnots'>, wanted: number): { heading: number; speedKnots: number; deckKnots: number } {
  const own = taskForce.route.length > 0 && !taskForce.outOfFuel ? taskForce.speedKnots : 0
  const speedKnots = Math.min(fastest(world, taskForce), Math.max(own, wanted - weather.windKnots, STEERAGE_KNOTS))
  return { heading: weather.windFrom, speedKnots, deckKnots: windOverDeck(speedKnots, weather.windFrom, weather) }
}

/** Where a force into the wind would be at the end of a run of so many seconds, and whether the water there is clear. */
function windRun(world: World, taskForce: TaskForce, heading: number, knots: number, seconds: number): { to: Position; clear: boolean } {
  const to = destination(taskForce.position, heading, (knots * seconds) / 3600)
  return { to, clear: segmentIsClear(world.mask, taskForce.position, to) }
}

/**
 * Why a force's carriers have not the wind they want, when it isn't turning for it: for the "Why?" line. Undefined
 * where it is turned, or would be.
 */
export function whyNoWind(state: SimState, world: World, taskForce: TaskForce, wanted: number): string | undefined {
  const held = holdsCourse(state, world, taskForce)
  if (held) return held
  const weather = weatherAt(state.seed, state.time, taskForce.position)
  const course = windCourse(world, taskForce, weather, wanted)
  if (course.deckKnots < wanted) return `Into the wind at its best speed, ${course.speedKnots} knots, it would make only ${Math.round(course.deckKnots)} knots over the deck.`
  if (!taskForce.intoWind && !windRun(world, taskForce, course.heading, course.speedKnots, 600).clear) return 'Land lies to windward.'
  return undefined
}

/** A force into the wind comes back to its route and speed, which waited for it. */
export function resume(state: SimState, world: World, taskForce: TaskForce): void {
  if (!taskForce.intoWind) return
  delete taskForce.intoWind
  rejoinRoute(world.mask, taskForce)
  if (taskForce.route[0]) taskForce.heading = orderedHeading(taskForce)
  tellFlightOps(state, taskForce, taskForce.route.length > 0 ? 'resumed' : 'done')
}

/**
 * Tells a force's side it has turned into the wind or come back. A carrier force turns many times a day, so only its
 * last turn and its return are kept in the log, not to push out of it what matters more.
 */
function tellFlightOps(state: SimState, taskForce: TaskForce, detail: string): void {
  const before = state.messages.filter(message => message.kind === 'flightOperations' && message.taskForceId === taskForce.id && message.side === taskForce.side)
  const drop = new Set(before.slice(0, -1))
  if (drop.size > 0) state.messages = state.messages.filter(message => !drop.has(message))
  tell(state, { side: taskForce.side, kind: 'flightOperations', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position }, detail })
}

/**
 * Each theatre tick, before task forces move: a force on Automatic whose carriers have a flight to launch or aircraft
 * to land, and haven't the wind over the deck for it on its course, turns into the wind at the least speed that gives
 * it, as far as its slowest ship can; it holds that course until its decks have been clear a little while, then takes
 * up its route again. Its route is never changed, only waited on.
 */
export function turnIntoWind(state: SimState, world: World, seconds: number): void {
  if (state.flights.length === 0 && !state.taskForces.some(taskForce => taskForce.intoWind)) return
  const engaged = new Set(state.engagements.flatMap(engagement => engagement.taskForceIds))
  for (const taskForce of state.taskForces) {
    if (!taskForce.intoWind && !taskForce.shipIds.some(id => classOf(world.data, id)?.aircraft.flightDeck)) continue
    const need = deckNeed(state, world, taskForce)
    const turned = taskForce.intoWind
    if (!need && !turned) continue
    if (holdsCourse(state, world, taskForce, engaged)) {
      resume(state, world, taskForce)
      continue
    }
    if (!need) {
      if (!turned) continue
      turned.clearSince ??= state.time
      if (state.time - turned.clearSince >= WIND_HOLD_SECONDS || !windRun(world, taskForce, turned.heading, turned.speedKnots, seconds).clear) resume(state, world, taskForce)
      continue
    }
    const wanted = Math.max(...taskForce.shipIds.map(id => {
      const shipClass = classOf(world.data, id)
      return shipClass?.aircraft.flightDeck ? deckWindKnots(shipClass, need) : 0
    }))
    const weather = weatherAt(state.seed, state.time, taskForce.position)
    const course = windCourse(world, taskForce, weather, wanted)
    const natural = windOverDeck(taskForce.route.length > 0 && !taskForce.outOfFuel ? taskForce.speedKnots : 0, orderedHeading(taskForce), weather)
    // A force making the wind on its own course keeps it; one that couldn't get its decks working even into the wind doesn't turn for nothing.
    const worth = natural < wanted && course.deckKnots > natural && course.deckKnots >= wanted * DECK_WIND_SLOW_SHARE
    if (!worth || !windRun(world, taskForce, course.heading, course.speedKnots, turned ? seconds : 600).clear) {
      resume(state, world, taskForce)
      continue
    }
    taskForce.heading = course.heading
    if (turned) {
      turned.heading = course.heading
      turned.speedKnots = course.speedKnots
      delete turned.clearSince
      continue
    }
    taskForce.intoWind = { heading: course.heading, speedKnots: course.speedKnots, since: state.time }
    tellFlightOps(state, taskForce, `${String(Math.round(course.heading)).padStart(3, '0')}°, ${course.speedKnots} knots`)
  }
}

/** Sails a force into the wind for so many seconds, along the course and at the speed it was turned to. */
export function sailIntoWind(taskForce: TaskForce, seconds: number): void {
  const run = taskForce.intoWind
  if (!run) return
  taskForce.heading = run.heading
  taskForce.position = destination(taskForce.position, run.heading, (run.speedKnots * seconds) / 3600)
}
