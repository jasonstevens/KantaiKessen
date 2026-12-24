import type { SimTime } from '../core/clock.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { leaves } from '../intel/looks.ts'
import { CAP_RELIEF_SECONDS, DECK_LAND_SECONDS, FORM_UP_SECONDS, LIFT_SECONDS, RESERVE_SECONDS, WARM_UP_CAP_SECONDS, WARM_UP_SECONDS, WAVE_WAIT_SECONDS, armSeconds, crossLegNmi, deckOf, enduranceSeconds, launchEach } from './flights.ts'
import { type HomeInfo, cannotOperate, flightCount, homeInfo, homeKey, partsOf } from './squadrons.ts'
import type { Flight, Home } from './types.ts'
import { deckload } from './wind.ts'

/**
 * When a side's flights will be ready, away and back, and its decks free, as its own air officers would reckon it: from
 * the deck's own pace, what is waiting for it and the plan they were given. It reads the war and changes nothing, and
 * nothing in the war is decided by it: what the enemy, the wind or a hunt does to a plan is not in it.
 */

/** The times still to come for a flight; those past, and those no one could say, are left out. */
export interface FlightTimes {
  /** Armed, and on a carrier spotted and warmed up. */
  ready?: SimTime
  /** The last of it off and formed up. */
  away?: SimTime
  /** Over its home again. */
  back?: SimTime
}

/** What a carrier's deck can do next. */
export interface DeckTimes {
  /** Nothing is spotted, taking off or coming down now. */
  clear: boolean
  /** When what is on it now is off or down, if there is anything. */
  clearAt?: SimTime
  /** When fighters ordered up now would take off, after what goes before them. */
  fightersUp?: SimTime
  /** What goes before them, if anything being readied does: the last of it. */
  after?: Flight['mission']
  /** They wait for daylight: a deck launches by day. */
  waitsForLight?: true
  /** When a damaged deck should work again. */
  worksAt?: SimTime
}

export interface AirTimes {
  flights: ReadonlyMap<number, FlightTimes>
  decks: ReadonlyMap<string, DeckTimes>
}

/** A deck's next daylight is looked for in steps this long, and no further on than this. */
const LIGHT_STEP_SECONDS = 300
const LIGHT_MOST_SECONDS = 16 * 3600
/** The patrol the deck's next launch of fighters is reckoned on: a section of four. */
const SECTION = 4

/** When there is light to launch by, from a time on. */
function whenLight(at: Position, from: SimTime): SimTime {
  for (let time = from; time < from + LIGHT_MOST_SECONDS; time += LIGHT_STEP_SECONDS) if (lightAt(time, at).level !== 'night') return time
  return from + LIGHT_MOST_SECONDS
}

/** One lot waiting for a deck: a flight, or the section of fighters that is only being asked about. */
interface Waiting {
  id: number | undefined
  mission: Flight['mission']
  armed: SimTime
  count: number
}

/** The times a carrier's waiting flights are ready and off, in the order her deck takes them (`stepFlight`), and hers. */
function carrierTimes(state: SimState, info: Extract<HomeInfo, { kind: 'carrier' | 'catapult' }>, flights: readonly Flight[]): { deck: DeckTimes; off: Map<number, { ready: SimTime; off: SimTime }> } {
  const rates = deckOf(info)
  const each = launchEach(rates)
  const warm = (mission: Flight['mission']): number => (mission === 'cap' ? WARM_UP_CAP_SECONDS : WARM_UP_SECONDS)
  const off = new Map<number, { ready: SimTime; off: SimTime }>()
  // What is on her deck now goes, or comes down, one after another.
  let busy = 0
  let landing = 0
  for (const flight of flights) {
    const count = flightCount(flight)
    if (flight.phase === 'spotting' || flight.phase === 'ready' || flight.phase === 'launching') {
      const toReady = flight.phase === 'spotting' ? (Math.max(0, count - flight.moved) * LIFT_SECONDS) / rates.lifts + warm(flight.mission) : flight.phase === 'ready' ? Math.max(0, (flight.phaseEnds ?? state.time) - state.time) : 0
      const toOff = toReady + (flight.phase === 'launching' ? Math.max(0, count - flight.moved) : count) * each
      const start = Math.max(0, busy - toReady)
      off.set(flight.id, { ready: state.time + toReady, off: state.time + start + toOff })
      busy = start + toOff
    } else if (flight.phase === 'circling' || flight.phase === 'landing') landing += Math.max(0, count - (flight.phase === 'landing' ? flight.moved : 0)) * DECK_LAND_SECONDS
  }
  const clear = busy + landing === 0
  const clearAt = state.time + busy + landing

  // Those being armed take it in turn: fighters before the rest, then whichever is listed first of those armed by then.
  const run = (waiting: readonly Waiting[], asked?: Waiting): { ready: SimTime; off: SimTime; after?: Flight['mission'] } | undefined => {
    const left = asked ? [...waiting, asked] : [...waiting]
    let free = clearAt
    let before: Waiting | undefined
    while (left.length > 0) {
      const from = Math.max(free, Math.min(...left.map(lot => lot.armed)))
      const lot = left.find(one => one.mission === 'cap' && one.armed <= from + 300) ?? left.find(one => one.armed <= from) as Waiting
      // Another squadron's part of the same search goes with it, as far as one deckload goes.
      const lots = [lot]
      let count = lot.count
      if (lot.mission === 'search') for (const other of left) if (other !== lot && other.mission === 'search' && other.armed <= from && count + other.count <= deckload(info.shipClass)) {
        lots.push(other)
        count += other.count
      }
      const start = whenLight(info.position, Math.max(from, lot.armed))
      const ready = start + (count * LIFT_SECONDS) / rates.lifts + warm(lot.mission)
      free = ready + count * each
      if (lot === asked) return { ready, off: free, ...(before && { after: before.mission }) }
      before = lot
      for (const one of lots) {
        left.splice(left.indexOf(one), 1)
        if (!asked && one.id !== undefined) off.set(one.id, { ready, off: free })
      }
    }
    return undefined
  }
  const waiting = flights.filter(flight => flight.phase === 'arming' && !flight.hold).map((flight): Waiting => ({ id: flight.id, mission: flight.mission, armed: Math.max(state.time, flight.phaseEnds ?? state.time), count: flightCount(flight) }))
  run(waiting)
  const fighters = run(waiting, { id: undefined, mission: 'cap', armed: state.time + armSeconds('fighter', 'cap'), count: SECTION })
  const dark = lightAt(state.time, info.position).level === 'night'
  return { off, deck: { clear, ...(!clear && { clearAt }), ...(fighters && { fightersUp: fighters.ready, ...(fighters.after && { after: fighters.after }) }), ...(dark && { waitsForLight: true as const }) } }
}

/** How far a flight has still to go by its plan, to its home again: undefined where no one could say. */
function wayLeft(flight: Flight, home: Position): number | undefined {
  const target = flight.target?.position
  if (!flight.departed || flight.phase === 'formingUp') {
    if (flight.search) {
      const { rangeNmi, fromBearing, toBearing, perLine = 1, apart } = flight.search
      const across = crossLegNmi(rangeNmi, apart ?? (((toBearing - fromBearing + 360) % 360) || 360) / Math.max(1, Math.ceil(flightCount(flight) / perLine)))
      return rangeNmi + across + Math.hypot(rangeNmi, across)
    }
    return target && 2 * distanceNmi(home, target)
  }
  switch (flight.phase) {
    case 'attacking':
    case 'returning': return distanceNmi(flight.position, home)
    case 'outbound': {
      if (flight.shadowing) return undefined
      let at = flight.position
      let nmi = 0
      for (const next of flight.waypoints.length > 0 ? flight.waypoints : target ? [target] : []) {
        nmi += distanceNmi(at, next)
        at = next
      }
      return nmi + distanceNmi(at, home)
    }
    // A strike hunting an empty sea comes home when it finds something or its fuel says so.
    default: return undefined
  }
}

/** The times of all of a side's flights, and of its carriers' decks. */
export function airTimes(state: SimState, world: World, side: Side): AirTimes {
  const flights = new Map<number, FlightTimes>()
  const decks = new Map<string, DeckTimes>()
  const byHome = new Map<string, { home: Home; flights: Flight[] }>()
  for (const squadron of state.squadrons) if (squadron.side === side && !byHome.has(homeKey(squadron.home))) byHome.set(homeKey(squadron.home), { home: squadron.home, flights: [] })
  for (const flight of state.flights) if (flight.side === side) byHome.get(homeKey(flight.home))?.flights.push(flight)

  for (const [key, at] of byHome) {
    const info = homeInfo(state, world, at.home)
    if (!info) continue
    const works = (flight: Flight): boolean => partsOf(state, world, flight).every(part => cannotOperate(state, world, info, part.aircraft, false, flight.phase === 'launching', flight.transferTo !== undefined) === undefined)
    const aboard = at.flights.filter(flight => flight.phase === 'arming' || flight.phase === 'spotting' || flight.phase === 'ready' || flight.phase === 'launching')
    const off = new Map<number, { ready: SimTime; off: SimTime }>()
    const outUntil = info.kind === 'carrier' ? info.ship.damage?.deckOutUntil : undefined
    if (info.kind === 'carrier') {
      if (outUntil !== undefined && outUntil > state.time) decks.set(key, { clear: false, worksAt: outUntil })
      else if (info.taskForce && info.ship.damage?.abandoned === undefined) {
        const times = carrierTimes(state, info, at.flights.filter(flight => !aboard.includes(flight) || works(flight)))
        decks.set(key, times.deck)
        for (const [id, each] of times.off) off.set(id, each)
      }
    } else {
      for (const flight of aboard) {
        if (flight.hold || !works(flight)) continue
        const count = flightCount(flight)
        const armed = flight.phase === 'arming' ? Math.max(state.time, flight.phaseEnds ?? state.time) : state.time
        const ready = flight.phase === 'arming' && flight.mission === 'look' ? leaves(state, world, flight, armed) : armed
        off.set(flight.id, { ready, off: ready + (count - (flight.phase === 'launching' ? Math.min(count, flight.moved) : 0)) * launchEach(deckOf(info)) })
      }
    }

    // A wave sets out together: its first waits for the last, but no longer than it may.
    const formed = (flight: Flight): SimTime | undefined => {
      const takesOff = off.get(flight.id)
      return takesOff ? takesOff.off + FORM_UP_SECONDS : flight.phase === 'formingUp' ? Math.max(state.time, flight.phaseEnds ?? state.time) : undefined
    }
    for (const flight of at.flights) {
      let away = formed(flight)
      if (away !== undefined && flight.wave !== undefined) {
        const wave = at.flights.flatMap(other => (other.wave === flight.wave ? formed(other) ?? [] : []))
        away = Math.max(away, Math.min(Math.max(...wave), Math.min(...wave) + WAVE_WAIT_SECONDS))
      }
      const ready = off.get(flight.id)?.ready
      const leavesHome = away ?? state.time
      let back: SimTime | undefined
      if (flight.hold || (away === undefined && aboard.includes(flight))) back = undefined
      else if (flight.mission === 'cap') {
        const dry = flight.enduranceEnds ?? leavesHome - FORM_UP_SECONDS + Math.min(...partsOf(state, world, flight).map(part => enduranceSeconds(part.aircraft)))
        if (flight.phase !== 'returning' && flight.phase !== 'circling' && flight.phase !== 'landing') back = dry - (flight.target ? RESERVE_SECONDS : CAP_RELIEF_SECONDS)
      } else if (!flight.transferTo && flight.phase !== 'circling' && flight.phase !== 'landing') {
        const nmi = wayLeft(flight, info.position)
        if (nmi !== undefined) back = leavesHome + (nmi / flight.knots) * 3600
      }
      const times: FlightTimes = {
        ...(ready !== undefined && ready > state.time && { ready }),
        ...(away !== undefined && away > state.time && { away }),
        ...(back !== undefined && Number.isFinite(back) && back > state.time && { back }),
      }
      if (Object.keys(times).length > 0) flights.set(flight.id, times)
    }
  }
  return { flights, decks }
}
