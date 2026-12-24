import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import type { Contact } from '../detect/contacts.ts'
import type { ShipType } from '../data/schema.ts'
import type { SimState } from '../state.ts'
import { type Position, destination } from '../world/geometry.ts'
import { fixWeather } from '../world/weather.ts'
import { loadWorld } from '../world/testWorld.ts'
import { airBenchState } from './airBench.ts'
import { operationsOf, rested } from './effort.ts'
import { homeInfo, readyAt } from './squadrons.ts'
import { airStaff } from './staff.ts'
import type { Flight } from './types.ts'

const world = loadWorld()
const DAY = 86400
/** Early in the forenoon at Rabaul, and at Kavieng, a hundred and thirty miles from it. */
const NOON = timeFromGmt(1943, 5, 10, 0, 0)
beforeEach(() => fixWeather({ cloud: 0.2, kind: 'cumulus', visibilityNmi: 20, rain: false, fog: false, windKnots: 10, seaState: 2 }))
afterEach(() => fixWeather())

/** Rabaul and Kavieng with bombers and fighters under their staff, and one enemy force reported between them. */
function setup(types: Partial<Record<ShipType, number>>, ships: string[]): { state: SimState; contact: Contact } {
  const at = world.data.bases['rabaul']!.position
  const where: Position = destination(at, 45, 150)
  const state = airBenchState(world, 1, {
    name: 'test', recorded: '', time: NOON, hours: 0,
    forces: [{ side: 'allies', name: 'Theirs', position: where, heading: 180, speedKnots: 10, ships }],
    bases: [{ id: 'rabaul', side: 'japan' }, { id: 'kavieng', side: 'japan' }],
    groups: ['rabaul', 'kavieng'].map(baseId => ({ home: { baseId }, side: 'japan' as const, squadrons: [[`${baseId} bombers`, 'g4m1', 36, 'trained'], [`${baseId} fighters`, 'a6m2', 27, 'trained']] })),
    opening: [],
  })
  state.human = 'allies'
  const force = state.taskForces[0]!
  const contact: Contact = { id: state.nextId++, side: 'japan', taskForceId: force.id, level: 'classified', by: 'aircraft', firstSeen: NOON, lastSeen: NOON, held: true, position: { ...force.position }, heading: 180, speedKnots: 10, estimate: { count: ships.length, types } }
  state.contacts.push(contact)
  return { state, contact }
}
const strikes = (state: SimState): Flight[] => state.flights.filter(flight => flight.mission === 'strike' && !flight.hold)
const sent = (state: SimState, aircraft: string): number => strikes(state).flatMap(flight => flight.parts).reduce((sum, part) => (state.squadrons.find(each => each.id === part.squadronId)?.aircraft === aircraft ? sum + part.count : sum), 0)

describe('what the staff sends at ships', () => {
  it('is a squadron at one small ship, from one field and not from both', () => {
    const { state } = setup({ destroyer: 1 }, ['tenedos'])
    airStaff(state, world)
    expect(sent(state, 'g4m1')).toBe(9)
    expect(new Set(strikes(state).map(flight => ('baseId' in flight.home ? flight.home.baseId : ''))).size).toBe(1)
    airStaff(state, world)
    expect(sent(state, 'g4m1')).toBe(9)
  })

  it('is more at more ships and at better ones, and all there are at a carrier', () => {
    const most = (types: Partial<Record<ShipType, number>>, ships: string[]): number => {
      const { state } = setup(types, ships)
      airStaff(state, world)
      return sent(state, 'g4m1')
    }
    const lone = most({ transport: 1 }, ['tenedos'])
    const convoy = most({ transport: 3, destroyer: 1 }, ['tenedos', 'electra', 'express', 'encounter'])
    const cruisers = most({ heavyCruiser: 2 }, ['exeter', 'cornwall'])
    expect(convoy).toBeGreaterThan(2 * lone)
    expect(cruisers).toBeGreaterThan(2 * lone)
    // Both fields' bombers, but for any that a field keeps to hold.
    expect(most({ fleetCarrier: 1 }, ['enterprise'])).toBeGreaterThan(54)
  })

  it('goes again once the first has been in, if the ship is still there', () => {
    const { state } = setup({ destroyer: 1 }, ['tenedos'])
    airStaff(state, world)
    for (const flight of strikes(state)) flight.phase = 'returning'
    airStaff(state, world)
    expect(sent(state, 'g4m1')).toBeGreaterThan(9)
  })

  it('goes only with a fighter to each bomber where fighters have lately cut one up, and not at all without', () => {
    const cutUp = (fighters: boolean, days = 1): number[] => {
      const { state, contact } = setup({ destroyer: 1 }, ['tenedos'])
      state.cutUp = [{ side: 'japan', position: { ...contact.position }, time: state.time - days * DAY }]
      if (!fighters) state.squadrons = state.squadrons.filter(each => each.aircraft !== 'a6m2')
      airStaff(state, world)
      return [sent(state, 'g4m1'), sent(state, 'a6m2')]
    }
    const [bombers, fighters] = cutUp(true) as [number, number]
    expect(bombers).toBe(9)
    expect(fighters).toBeGreaterThanOrEqual(bombers)
    expect(cutUp(false)).toEqual([0, 0])
    // It is forgotten in time.
    expect(cutUp(false, 30)[0]).toBe(9)
  })
})

describe('a field\'s bombers', () => {
  it('go at troopships coming for a base of their side\'s though they are owed a rest, wave after wave, and at nothing else', () => {
    const waves = (types: Partial<Record<ShipType, number>>, theirs?: string): number[] => {
      const { state, contact } = setup(types, ['tenedos'])
      for (const each of state.squadrons) each.flown = { sorties: 4 * each.strength, asOf: state.time }
      if (theirs) {
        state.bases.push({ ...structuredClone(state.bases[0]!), id: theirs, side: 'allies' })
        contact.position = { ...world.data.bases[theirs]!.position }
      }
      airStaff(state, world)
      const first = sent(state, 'g4m1')
      for (const flight of strikes(state)) flight.phase = 'returning'
      airStaff(state, world)
      return [first, sent(state, 'g4m1') - first]
    }
    expect(waves({ destroyer: 2 })).toEqual([0, 0])
    expect(waves({ cargoShip: 2 })).toEqual([0, 0])
    const [first, second] = waves({ transport: 2 }) as [number, number]
    expect(first).toBeGreaterThanOrEqual(18)
    expect(second).toBeGreaterThan(0)
    // And no better target turns that strike aside, nor is another armed in its place.
    const { state, contact } = setup({ transport: 2 }, ['tenedos'])
    airStaff(state, world)
    const sentAt = strikes(state).map(flight => [flight.id, flight.target?.taskForceId])
    expect(sentAt).toHaveLength(1)
    state.contacts.push({ ...structuredClone(contact), id: state.nextId++, taskForceId: contact.taskForceId + 1000, estimate: { count: 2, types: { fleetCarrier: 2 } } })
    airStaff(state, world)
    expect(strikes(state).filter(flight => flight.target?.taskForceId === contact.taskForceId).map(flight => [flight.id, flight.target?.taskForceId])).toEqual(sentAt)
    // Those lying at a base of their own are not coming for one of ours.
    expect(waves({ transport: 2 }, 'green-islands')).toEqual([0, 0])
  })

  it('have so many sorties in hand, and get them back as they rest', () => {
    const { state } = setup({}, ['tenedos'])
    const info = homeInfo(state, world, { baseId: 'rabaul' })!
    const own = state.squadrons.filter(each => 'baseId' in each.home && each.home.baseId === 'rabaul')
    const bombers = (): number => rested(state, world, readyAt(state, world, info, own)).find(each => each.aircraft.role !== 'fighter')?.count ?? 0
    const fighters = (): number => rested(state, world, readyAt(state, world, info, own)).find(each => each.aircraft.role === 'fighter')?.count ?? 0
    const [fresh, escorts] = [bombers(), fighters()]
    expect(fresh).toBeGreaterThan(0)
    for (const each of own) each.flown = { sorties: 4 * each.strength, asOf: state.time }
    expect(bombers()).toBe(0)
    expect(fighters()).toBe(escorts)
    state.time += 3 * DAY
    expect(bombers()).toBeGreaterThan(0)
    expect(bombers()).toBeLessThan(fresh)
    state.time += 30 * DAY
    expect(bombers()).toBe(fresh)
  })

  it('go by the latest figure on or before the day', () => {
    const rate = (year: number, month: number): number => operationsOf(world.data, 'unitedStates', timeFromGmt(year, month, 1, 0, 0)).bomberSortiesAMonth
    expect(rate(1943, 9)).toBeGreaterThan(rate(1942, 3))
    // A navy without its own goes by its side's.
    expect(operationsOf(world.data, 'netherlands', NOON)).toBe(operationsOf(world.data, 'unitedStates', NOON))
  })
})
