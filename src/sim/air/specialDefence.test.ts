import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { dayOfPickets, picketStation } from '../ai/pickets.ts'
import { hourOfMissions } from '../ai/theatre.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import { bearingDegrees, distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { fixWeather } from '../world/weather.ts'
import { type AirBench, airBenchState } from './airBench.ts'
import { defenceFor } from './specialDefence.ts'
import { flightCount } from './squadrons.ts'
import { specialOf } from './special.ts'

/** What a staff does once its ships have met special attack (`doc/ai.md`, "Kamikaze attacks"). */

const world = loadWorld()
const DAY = timeFromGmt(1945, 4, 6, 0, 0)
beforeEach(() => fixWeather({ cloud: 0, kind: 'clear' as const, visibilityNmi: 20, rain: false, fog: false, windKnots: 8, seaState: 2 }))
afterEach(() => fixWeather())

const DESTROYERS = ['bush', 'colhoun', 'newcomb', 'leutze', 'cassin-young', 'abbot', 'ammen', 'anthony', 'howorth']
const CARRIER_FORCE = { side: 'allies' as const, name: 'Carriers', position: { lat: 27.4, lon: 130 }, heading: 0, speedKnots: 15, ships: ['essex', ...DESTROYERS] }

function scene(forces: AirBench['forces'], groups: AirBench['groups'], days?: number): SimState {
  const state = airBenchState(world, 1, { name: 'test', recorded: '', time: DAY, hours: 0, forces, bases: [{ id: 'kagoshima', side: 'japan' }, { id: 'naha', side: 'japan', landed: 60000 }, { id: 'leyte', side: 'allies' }], groups, opening: [] })
  if (days !== undefined) specialOf(state).met = state.time - days * 86400
  return state
}

describe('the entry in force', () => {
  it('is none before it has been met, and then the latest the days since have reached', () => {
    const state = scene([], [])
    expect(defenceFor(state, world, 'allies')).toBeUndefined()
    for (const entry of Object.values(world.data.specialDefence)) {
      specialOf(state).met = state.time - entry.afterDays * 86400
      expect(defenceFor(state, world, 'allies')).toBe(entry)
      expect(defenceFor(state, world, 'japan')).toBeUndefined()
    }
  })
})

describe('fighters over the enemy\'s fields', () => {
  const groups: AirBench['groups'] = [
    { home: { shipId: 'essex' }, side: 'allies', squadrons: [['VF', 'f6f-5', 36, 'trained']] },
    { home: { baseId: 'kagoshima' }, side: 'japan', squadrons: [['Bombers', 'd4y1', 12, 'green']] },
  ]
  const over = (state: SimState) => state.flights.filter(flight => flight.mission === 'cap' && flight.target?.baseId === 'kagoshima')

  it('are sent by a carrier\'s staff once the days have come, not before, and not over a field its own men are ashore at', () => {
    const before = scene([CARRIER_FORCE], groups, 10)
    advanceSeconds(before, world, 660)
    expect(over(before)).toEqual([])
    const after = scene([CARRIER_FORCE], groups, 60)
    advanceSeconds(after, world, 660)
    expect(over(after).length).toBe(1)
    expect(after.flights.some(flight => flight.target?.baseId === 'naha' && flight.mission === 'cap')).toBe(false)
  })

  it('meet what takes off under them', () => {
    const state = scene([CARRIER_FORCE], groups)
    state.human = 'allies'
    state.airOrders = state.squadrons.map(squadron => ({ home: { ...squadron.home }, cap: 0, staff: false }))
    const fighters = state.squadrons.find(each => each.name === 'VF')!
    const bombers = state.squadrons.find(each => each.name === 'Bombers')!
    expect(applyCommand(state, world, 'allies', { type: 'OrderBaseAttack', squadrons: [{ squadronId: fighters.id, count: 24 }], baseId: 'kagoshima', what: 'patrol' })).toEqual({ ok: true })
    const [patrol] = over(state)
    for (let minutes = 0; minutes < 240 && patrol!.phase !== 'onStation'; minutes += 5) advanceSeconds(state, world, 300)
    expect(patrol!.phase).toBe('onStation')
    expect(patrol!.position).toEqual(world.data.bases.kagoshima!.position)
    state.contacts.push({ id: 900, side: 'japan', taskForceId: state.taskForces[0]!.id, level: 'classified', by: 'aircraft', firstSeen: state.time, lastSeen: state.time, held: false, position: { ...state.taskForces[0]!.position }, heading: 0, speedKnots: 10, estimate: { count: 10, types: { fleetCarrier: 1 } } })
    const ready = bombers.strength
    // Its staff sends them at the carriers reported.
    advanceSeconds(state, world, 3600)
    expect(bombers.strength).toBeLessThan(ready)
    expect(flightCount(patrol!)).toBeGreaterThan(18)
  })
})

describe('pickets', () => {
  it('go out from a carrier force toward the nearest field, keep station, and leave it a screen', () => {
    const state = scene([CARRIER_FORCE], [], 60)
    const [force] = state.taskForces
    force!.mission = { kind: 'raid', base: 'kagoshima', home: 'leyte' }
    dayOfPickets(state, world, 'allies')
    const picket = state.taskForces.find(each => each.mission?.kind === 'picket')!
    expect(picket.shipIds.length).toBe(4)
    expect(force!.shipIds.length).toBe(6)
    dayOfPickets(state, world, 'allies')
    expect(state.taskForces.length).toBe(2)
    const mission = picket.mission as Parameters<typeof picketStation>[3]
    const station = picketStation(state, world, picket, mission) as { at: { lat: number; lon: number } }
    expect(distanceNmi(station.at, force!.position)).toBeCloseTo(50, 0)
    const field = world.data.bases.kagoshima!.position
    expect(Math.abs(bearingDegrees(force!.position, station.at) - bearingDegrees(force!.position, field))).toBeLessThan(1)
    hourOfMissions(state, world)
    expect(picket.route.length).toBeGreaterThan(0)
    // With the field gone it goes back to its force.
    state.bases.find(base => base.id === 'kagoshima')!.side = 'allies'
    hourOfMissions(state, world)
    expect(picket.mission).toMatchObject({ kind: 'escort', taskForceId: force!.id })
  })

  it('go out from the ships off a landing only once the days for it have come', () => {
    const off = { side: 'allies' as const, name: 'Off the beach', position: { lat: 26.4, lon: 127.5 }, heading: 0, speedKnots: 0, ships: DESTROYERS }
    const ofLanding = (days: number): number => {
      const state = scene([off], [], days)
      state.taskForces[0]!.mission = { kind: 'cover', base: 'naha', home: 'leyte', until: state.time + 1e6 }
      dayOfPickets(state, world, 'allies')
      return state.taskForces.filter(each => each.mission?.kind === 'picket' && each.shipIds.length === 2).length
    }
    expect(ofLanding(60)).toBe(0)
    expect(ofLanding(160)).toBeGreaterThan(0)
  })
})

describe('the carriers of a landing', () => {
  it('stay by it once kamikazes have been met until there are fighters ashore to take it over, and else leave when the men are ashore', () => {
    const after = (days: number | undefined, ashore = false): string | undefined => {
      const groups: AirBench['groups'] = ashore ? [{ home: { baseId: 'naha' }, side: 'allies', squadrons: [['Ashore', 'p-47d', 60, 'trained']] }] : []
      const state = scene([{ ...CARRIER_FORCE, position: { lat: 25.6, lon: 129.2 } }], [{ home: { shipId: 'essex' }, side: 'allies', squadrons: [['Bombers', 'sb2c-1c', 36, 'trained']] }, ...groups], days)
      state.estimates.allies.dangers = [{ at: world.data.bases.kagoshima!.position, kind: 'field', size: 1, reachNmi: 600 }]
      const [force] = state.taskForces
      Object.assign(force!, { mission: { kind: 'raid', base: 'naha', home: 'leyte', on: state.time - 3600, stay: 3 * 86400, until: state.time - 60 }, staff: true })
      hourOfMissions(state, world)
      return force!.mission?.kind
    }
    expect(after(undefined)).toBe('retire')
    expect(after(1)).toBe('raid')
    expect(after(1, true)).toBe('retire')
  })

  it('do not leave by the clock while the landing is still on its way', () => {
    const after = (coming: boolean): string | undefined => {
      const men = { side: 'allies' as const, name: 'Landing', position: { lat: 23.5, lon: 128.5 }, heading: 340, speedKnots: 10, ships: ['abbot'] }
      const state = scene([{ ...CARRIER_FORCE, position: { lat: 25.6, lon: 129.2 } }, men], [{ home: { shipId: 'essex' }, side: 'allies', squadrons: [['Bombers', 'sb2c-1c', 36, 'trained']] }])
      const [force, landing] = state.taskForces
      Object.assign(force!, { mission: { kind: 'raid', base: 'naha', home: 'leyte', on: state.time + 3600, stay: 3 * 86400, until: state.time - 60 }, staff: true })
      if (coming) Object.assign(landing!, { mission: { kind: 'invade', base: 'naha', home: 'leyte' }, staff: true })
      hourOfMissions(state, world)
      return force!.mission?.kind
    }
    expect(after(false)).toBe('retire')
    expect(after(true)).toBe('raid')
  })
})
