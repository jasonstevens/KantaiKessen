import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { applyBombHit } from '../combat/damage.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { Experience } from '../data/schema.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import { buildView } from '../view.ts'
import { type Position, destination } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { fixWeather } from '../world/weather.ts'
import { type AirBench, airBenchState } from './airBench.ts'
import { airTimes } from './flightTimes.ts'
import { planFlight } from './flights.ts'
import { flightCount } from './squadrons.ts'
import type { Flight } from './types.ts'

const world = loadWorld()
const MORNING = timeFromGmt(1942, 6, 4, 19, 0)
const SEA: Position = { lat: 32, lon: -175 }

function enterprise(squadrons: [name: string, aircraft: string, count: number, experience: Experience][], time = MORNING): SimState {
  const bench: AirBench = {
    name: 'test',
    recorded: '',
    time,
    hours: 0,
    forces: [
      { side: 'allies', name: 'Task Force 16', position: SEA, heading: 90, speedKnots: 25, ships: ['enterprise', 'northampton', 'balch', 'benham'] },
      { side: 'japan', name: 'Striking Force', position: destination(SEA, 270, 900), heading: 270, speedKnots: 20, ships: ['hiryu', 'tone'] },
    ],
    bases: [],
    groups: [{ home: { shipId: 'enterprise' }, side: 'allies', squadrons }],
    opening: [],
  }
  const state = airBenchState(world, 1, bench)
  state.squadrons = state.squadrons.filter(squadron => !squadron.name.endsWith('floatplanes'))
  for (const squadron of state.squadrons) state.airOrders.push({ home: squadron.home, cap: 0, staff: false })
  state.human = 'allies'
  return state
}

function order(state: SimState, name: string, count: number, plan: Omit<Parameters<typeof planFlight>[3], 'parts'>): Flight {
  const flight = planFlight(state, world, 'allies', { ...plan, parts: [{ squadronId: state.squadrons.find(squadron => squadron.name === name)!.id, count }] })
  if (typeof flight === 'string') throw new Error(flight)
  return flight
}

/** When each flight takes off, sets out and is over its ship again, as the war has it. */
function watch(state: SimState, flights: readonly Flight[], hours: number): Map<number, { up?: number; away?: number; back?: number }> {
  const seen = new Map(flights.map(flight => [flight.id, {} as { up?: number; away?: number; back?: number }]))
  for (const end = state.time + hours * 3600; state.time < end;) {
    advanceSeconds(state, world, 60)
    for (const flight of flights) {
      const now = seen.get(flight.id)!
      if (flight.phase === 'launching') now.up ??= state.time
      if (flight.departed) now.away ??= state.time
      if (flight.phase === 'circling' || flight.phase === 'landing') now.back ??= state.time
    }
  }
  return seen
}

const MINUTE = 60

describe('when a flight will be ready, away and back', () => {
  beforeEach(() => fixWeather({ cloud: 0.2, kind: 'cumulus', visibilityNmi: 20, rain: false, fog: false, windKnots: 18, seaState: 3 }))
  afterEach(() => fixWeather())

  it('is as her deck then has it, one lot after another, and tells of nothing past', () => {
    const state = enterprise([['VF-6', 'f4f-4', 12, 'trained'], ['VB-6', 'sbd-3', 18, 'trained'], ['VS-6', 'sbd-3', 18, 'trained']])
    const strike = order(state, 'VB-6', 16, { mission: 'baseAttack', target: { position: destination(SEA, 90, 150), baseId: 'midway' } })
    const patrol = order(state, 'VF-6', 8, { mission: 'cap' })
    const search = order(state, 'VS-6', 8, { mission: 'search', search: { fromBearing: 0, toBearing: 180, rangeNmi: 150 } })
    const flights = [strike, patrol, search]
    const said = airTimes(state, world, 'allies').flights
    const deck = airTimes(state, world, 'allies').decks.get('ship:enterprise')
    expect(deck).toMatchObject({ clear: true })
    const was = watch(state, flights, 2)
    for (const flight of flights) {
      const times = said.get(flight.id)!
      expect(Math.abs(times.ready! - was.get(flight.id)!.up!), `${flight.mission} ready`).toBeLessThanOrEqual(6 * MINUTE)
      if (flight !== search) expect(Math.abs(times.away! - was.get(flight.id)!.away!), `${flight.mission} away`).toBeLessThanOrEqual(8 * MINUTE)
      expect(times.back!).toBeGreaterThan(times.away!)
    }
    expect(airTimes(state, world, 'allies').flights.get(patrol.id)?.ready).toBeUndefined()
  })

  it('has the patrol down when its fuel says, and the deck in use while a strike is on it', () => {
    const state = enterprise([['VF-6', 'f4f-4', 12, 'trained'], ['VB-6', 'sbd-3', 18, 'trained']])
    const patrol = order(state, 'VF-6', 4, { mission: 'cap' })
    const back = airTimes(state, world, 'allies').flights.get(patrol.id)!.back!
    const strike = order(state, 'VB-6', 16, { mission: 'strike', target: { position: destination(SEA, 90, 150) } })
    advanceSeconds(state, world, 1800)
    expect(strike.phase).toBe('ready')
    const deck = airTimes(state, world, 'allies').decks.get('ship:enterprise')!
    expect(deck.clear).toBe(false)
    expect(deck.fightersUp!).toBeGreaterThan(deck.clearAt!)
    const was = watch(state, [patrol], 5)
    expect(Math.abs(back - was.get(patrol.id)!.back!)).toBeLessThanOrEqual(10 * MINUTE)
  })

  it('says when a holed deck should work again, and gives what waits below no times', () => {
    const state = enterprise([['VB-6', 'sbd-3', 18, 'trained']])
    const strike = order(state, 'VB-6', 16, { mission: 'strike', target: { position: destination(SEA, 90, 150) } })
    const ship = state.ships.find(each => each.id === 'enterprise')!
    applyBombHit({ state, world }, ship, { bombKg: 250, along: 0.5, level: false, aircraft: 0 })
    const times = airTimes(state, world, 'allies')
    expect(times.decks.get('ship:enterprise')).toEqual({ clear: false, worksAt: ship.damage!.deckOutUntil })
    expect(times.flights.get(strike.id)).toBeUndefined()
    const view = buildView(state, world, 'allies')
    expect(view.airOrders.find(each => 'shipId' in each.home && each.home.shipId === 'enterprise')?.next?.worksAt).toBe(ship.damage!.deckOutUntil)
  })

  // Reckoned from where the ship is now: one steaming hard towards the sun all night meets it sooner.
  it('waits for first light, as the deck does', () => {
    const state = enterprise([['VF-6', 'f4f-4', 12, 'trained']], timeFromGmt(1942, 6, 4, 15, 0))
    const patrol = order(state, 'VF-6', 4, { mission: 'cap' })
    const times = airTimes(state, world, 'allies')
    expect(times.decks.get('ship:enterprise')!.waitsForLight).toBe(true)
    const said = times.flights.get(patrol.id)!.ready!
    expect(Math.abs(said - watch(state, [patrol], 10).get(patrol.id)!.up!)).toBeLessThanOrEqual(10 * MINUTE)
    expect(flightCount(patrol)).toBeGreaterThan(0)
  })
})
