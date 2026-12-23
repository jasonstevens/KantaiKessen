import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { Contact } from '../detect/contacts.ts'
import type { ShipType } from '../data/schema.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, destination } from '../world/geometry.ts'
import { fixWeather } from '../world/weather.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type AirBench, airBenchState } from './airBench.ts'
import { homeInfo } from './squadrons.ts'
import { TORPEDO_SECONDS, torpedoesAt, worthTorpedoes } from './torpedoStock.ts'
import type { Flight } from './types.ts'

const world = loadWorld()
const DAY = 86400
/** 10 December 1941, early in the forenoon at Saigon. */
const FORCE_Z = timeFromGmt(1941, 12, 10, 0, 0)
const FAIR = { cloud: 0.2, kind: 'cumulus' as const, visibilityNmi: 20, rain: false, fog: false, windKnots: 10, seaState: 2 }
beforeEach(() => fixWeather(FAIR))
afterEach(() => fixWeather())

/** A side's field with its aircraft, and the enemy's force so far off it, reported as so many ships of some types. */
function setup(options: { side: Side; field: string; time: number; squadrons: AirBench['groups'][number]['squadrons']; enemy: string[]; types: Partial<Record<ShipType, number>>; bearing: number; nmi: number; seed?: number }): { state: SimState; contact: Contact; at: Position } {
  const { side, field, time } = options
  const at = world.data.bases[field]!.position
  const state = airBenchState(world, options.seed ?? 1, {
    name: 'test', recorded: '', time, hours: 0,
    forces: [{ side: side === 'allies' ? 'japan' : 'allies', name: 'Theirs', position: destination(at, options.bearing, options.nmi), heading: 180, speedKnots: 15, ships: options.enemy }],
    bases: [{ id: field, side }],
    groups: [{ home: { baseId: field }, side, squadrons: options.squadrons }],
    opening: [],
  })
  state.human = side
  state.airOrders.push({ home: { baseId: field }, cap: 0, staff: false })
  const force = state.taskForces[0]!
  const contact: Contact = { id: state.nextId++, side, taskForceId: force.id, level: 'classified', by: 'aircraft', firstSeen: time, lastSeen: time, held: true, position: { ...force.position }, heading: 180, speedKnots: 15, estimate: { count: options.enemy.length, types: options.types } }
  state.contacts.push(contact)
  return { state, contact, at }
}

const strike = (state: SimState, side: Side, contact: Contact): Flight[] => {
  expect(applyCommand(state, world, side, { type: 'OrderStrike', contactId: contact.id, squadrons: state.squadrons.filter(each => 'baseId' in each.home).map(each => ({ squadronId: each.id, count: each.strength })) })).toEqual({ ok: true })
  return state.flights.filter(flight => flight.mission === 'strike')
}
const armed = (flights: Flight[], arms: 'bombs' | 'torpedoes'): number => flights.flatMap(flight => flight.parts).reduce((sum, part) => sum + (part.arms === arms ? part.count : 0), 0)
const stock = (state: SimState, baseId: string): number => torpedoesAt(state, world, homeInfo(state, world, { baseId })!)

const GENZAN = [['Genzan Air Group', 'g3m2', 27, 'veteran'], ['Mihoro Air Group', 'g3m2', 27, 'veteran'], ['Kanoya Air Group', 'g4m1', 27, 'veteran']] as AirBench['groups'][number]['squadrons']
const forceZ = (seed = 1): ReturnType<typeof setup> => setup({ side: 'japan', field: 'saigon', time: FORCE_Z, squadrons: GENZAN, enemy: ['prince-of-wales', 'repulse', 'electra', 'express', 'tenedos'], types: { battleship: 2, destroyer: 3 }, bearing: 200, nmi: 330, seed })

describe('a target worth a field\'s torpedoes', () => {
  it('is a cruiser or better, or several merchantmen, and not destroyers', () => {
    expect(worthTorpedoes({ count: 1, types: { lightCruiser: 1 } })).toBe(true)
    expect(worthTorpedoes({ count: 5, types: { transport: 4, destroyer: 1 } })).toBe(true)
    expect(worthTorpedoes({ count: 1, types: { transport: 1 } })).toBe(false)
    expect(worthTorpedoes({ count: 6, types: { destroyer: 6 } })).toBe(false)
    expect(worthTorpedoes({ count: 2 })).toBe(false)
    expect(worthTorpedoes({ count: 5 })).toBe(true)
  })
})

describe('a field\'s torpedoes', () => {
  const at = (field: string, side: Side, time: number): SimState => setup({ side, field, time, squadrons: [], enemy: ['tenedos'], types: {}, bearing: 180, nmi: 100 }).state

  it('are what the record gives it on the day', () => {
    expect(stock(at('saigon', 'japan', FORCE_Z), 'saigon')).toBe(61)
    expect(stock(at('singapore', 'allies', FORCE_Z), 'singapore')).toBe(27)
    expect([[1942, 2, 20], [1942, 5, 7], [1942, 8, 9], [1943, 1, 30]].map(([year, month, day]) => stock(at('rabaul', 'japan', timeFromGmt(year!, month!, day!, 0, 0)), 'rabaul'))).toEqual([0, 12, 26, 32])
  })

  it('come seventy days after a field is taken, from a navy that sent them forward, and not from one that did not', () => {
    const state = at('kendari', 'japan', timeFromGmt(1942, 2, 4, 0, 0))
    expect(stock(state, 'kendari')).toBe(0)
    state.time += 90 * DAY
    expect(stock(state, 'kendari')).toBe(26)
    const base = state.bases.find(each => each.id === 'kendari')!
    base.taken = state.time - 10 * DAY
    expect(stock(state, 'kendari')).toBe(0)
    expect(stock(at('port-moresby', 'allies', timeFromGmt(1942, 11, 1, 0, 0)), 'port-moresby')).toBe(0)
  })
})

describe('a strike on ships from a field', () => {
  it('goes with torpedoes as far as they last and bombs for the rest, and takes two hours to have them on', () => {
    const { state, contact } = forceZ()
    const flights = strike(state, 'japan', contact)
    expect(armed(flights, 'torpedoes')).toBe(60)
    expect(armed(flights, 'bombs')).toBe(21)
    // Those with bombs don't wait for them.
    const [bombers, torpedoPlanes] = flights
    expect(flights).toHaveLength(2)
    expect(armed([bombers!], 'torpedoes')).toBe(0)
    expect(bombers!.phaseEnds).toBeLessThan(torpedoPlanes!.phaseEnds! - 3600)
    expect(Math.max(...flights.map(flight => flight.phaseEnds ?? 0)) - state.time).toBeGreaterThanOrEqual(TORPEDO_SECONDS)
    expect(stock(state, 'saigon')).toBe(1)
  })

  it('goes with bombs at destroyers alone, or where torpedoes would bring it there after dark', () => {
    const lone = setup({ side: 'japan', field: 'saigon', time: FORCE_Z, squadrons: GENZAN, enemy: ['tenedos'], types: { destroyer: 1 }, bearing: 200, nmi: 330 })
    expect(armed(strike(lone.state, 'japan', lone.contact), 'torpedoes')).toBe(0)
    const late = setup({ side: 'japan', field: 'saigon', time: FORCE_Z + 7.5 * 3600, squadrons: GENZAN, enemy: ['prince-of-wales'], types: { battleship: 1 }, bearing: 200, nmi: 200 })
    expect(armed(strike(late.state, 'japan', late.contact), 'torpedoes')).toBe(0)
  })

  it('is armed by the same rule on the other side', () => {
    const of = (field: string): number => {
      const { state, contact } = setup({ side: 'allies', field, time: FORCE_Z, squadrons: [['No. 36 Squadron', 'vildebeest', 12, 'trained']], enemy: ['sendai'], types: { lightCruiser: 1 }, bearing: 70, nmi: 80 })
      return armed(strike(state, 'allies', contact), 'torpedoes')
    }
    expect(of('singapore')).toBe(12)
    expect(of('kota-bharu')).toBe(6)
    expect(of('kuantan')).toBe(0)
  })

  it('keeps a torpedo plane no longer than its own arming, and dive bombers not at all', () => {
    const { state, contact } = setup({ side: 'allies', field: 'midway', time: timeFromGmt(1942, 6, 4, 18, 0), squadrons: [['VMSB-241', 'sbd-3', 16, 'green'], ['VT-8 detachment', 'tbf-1', 6, 'green'], ['69th Bombardment Squadron', 'b-26', 4, 'green']], enemy: ['akagi'], types: { fleetCarrier: 1 }, bearing: 320, nmi: 150 })
    const flights = strike(state, 'allies', contact)
    const kept = (aircraft: string): number => flights.find(flight => flight.parts.some(part => state.squadrons.find(each => each.id === part.squadronId)?.aircraft === aircraft))!.phaseEnds! - state.time
    expect(armed(flights, 'torpedoes')).toBe(10)
    expect(kept('tbf-1')).toBeLessThan(3600)
    expect(kept('sbd-3')).toBeLessThan(3600)
    expect(kept('b-26')).toBe(TORPEDO_SECONDS)
  })

  it('uses the field\'s torpedoes up, and they are made up in a month', () => {
    const { state, contact } = forceZ()
    strike(state, 'japan', contact)
    advanceSeconds(state, world, 4 * 3600)
    expect(state.flights.filter(flight => flight.mission === 'strike' && flight.phase === 'arming')).toEqual([])
    expect(stock(state, 'saigon')).toBeLessThan(3)
    state.flights = []
    state.time += 15 * DAY
    expect(stock(state, 'saigon')).toBeGreaterThan(28)
    state.time += 16 * DAY
    expect(stock(state, 'saigon')).toBe(61)
  })

  it('hits Force Z about as often as on 10 December 1941, when 49 torpedoes made eight hits, and sinks the Repulse', () => {
    let sunk = 0
    let hits = 0
    for (let seed = 1; seed <= 6; seed++) {
      const { state, contact } = setup({ side: 'japan', field: 'saigon', time: FORCE_Z, squadrons: [['Genzan', 'g3m2', 25, 'veteran'], ['Mihoro', 'g3m2', 34, 'veteran'], ['Kanoya', 'g4m1', 26, 'veteran']], enemy: ['prince-of-wales', 'repulse', 'electra', 'express', 'vampire'], types: { battleship: 2, destroyer: 3 }, bearing: 200, nmi: 330, seed })
      strike(state, 'japan', contact)
      advanceSeconds(state, world, 14 * 3600)
      for (const ship of state.ships.filter(each => each.id === 'prince-of-wales' || each.id === 'repulse')) hits += ship.damage?.torpedoHits ?? 0
      if (state.ships.find(ship => ship.id === 'repulse')?.sunk) sunk++
    }
    expect(sunk).toBeGreaterThanOrEqual(3)
    expect(hits / 6).toBeGreaterThan(5)
    expect(hits / 6).toBeLessThan(13)
  })
})
