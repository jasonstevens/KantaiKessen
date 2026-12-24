import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import type { SimState } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { destination } from '../world/geometry.ts'
import { fixWeather } from '../world/weather.ts'
import { loadWorld } from '../world/testWorld.ts'
import { airBenchState } from './airBench.ts'
import { airStaff } from './staff.ts'

const world = loadWorld()
beforeEach(() => fixWeather({ cloud: 0.2, kind: 'cumulus', visibilityNmi: 20, rain: false, fog: false, windKnots: 10, seaState: 2 }))
afterEach(() => fixWeather())

/** Kavieng with fighters and Rabaul too, and a convoy of their side's off them, bound for a base. `danger`: whether one of the enemy's fields is near it. */
function setup(side: Side, year: number, options: { danger: boolean; nmi?: number; troops?: boolean }): { state: SimState; convoy: number } {
  const at = world.data.bases['rabaul']!.position
  const position = destination(at, 45, options.nmi ?? 100)
  const state = airBenchState(world, 1, {
    name: 'test', recorded: '', time: timeFromGmt(year, 3, 1, 0, 0), hours: 0,
    forces: [{ side, name: 'Convoy', position, heading: 180, speedKnots: 10, ships: [side === 'japan' ? 'asashio' : 'tenedos'] }],
    bases: [{ id: 'rabaul', side }, { id: 'kavieng', side }],
    groups: ['rabaul', 'kavieng'].map(baseId => ({ home: { baseId }, side, squadrons: [[baseId, side === 'japan' ? 'a6m2' : 'p-38g', 60, 'trained']] })),
    opening: [],
  })
  const force = state.taskForces[0]!
  if (options.troops) force.mission = { kind: 'reinforce', base: 'rabaul' } as TaskForce['mission']
  else force.convoy = { from: 'kavieng', to: 'rabaul' }
  state.estimates[side].dangers = options.danger ? [{ at: position, kind: 'field', size: 1, reachNmi: 600 }] : []
  return { state, convoy: force.id }
}
const over = ({ state, convoy }: { state: SimState; convoy: number }): { flights: number; fighters: number } => {
  airStaff(state, world)
  airStaff(state, world)
  const flights = state.flights.filter(flight => flight.mission === 'cap' && flight.target?.taskForceId === convoy)
  return { flights: flights.length, fighters: flights.flatMap(flight => flight.parts).reduce((sum, part) => sum + part.count, 0) }
}

describe('fighters over a convoy', () => {
  it('are more over one with troops', () => {
    expect(over(setup('japan', 1943, { danger: true, nmi: 150, troops: true })).fighters).toBeGreaterThan(over(setup('japan', 1943, { danger: true, nmi: 150 })).fighters)
  })

  it('come from one field, as many as its air force sent by then', () => {
    expect(over(setup('japan', 1943, { danger: true }))).toEqual({ flights: 1, fighters: 2 })
    expect(over(setup('allies', 1943, { danger: true }))).toEqual({ flights: 1, fighters: 8 })
    expect(over(setup('allies', 1942, { danger: true })).flights).toBe(0)
  })

  it('come only where the enemy\'s aircraft can reach it, and their own can', () => {
    expect(over(setup('allies', 1943, { danger: false })).flights).toBe(0)
    expect(over(setup('japan', 1943, { danger: true, nmi: 600 })).flights).toBe(0)
  })
})
