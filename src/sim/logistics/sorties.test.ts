import { manTons } from './needs.ts'
import { describe, expect, it } from 'vitest'
import { planFlight, stepFlights } from '../air/flights.ts'
import { cannotOperate, homeInfo } from '../air/squadrons.ts'
import type { BaseState, SimState } from '../state.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dailyUse, dayOfSupply, sortieTons } from './supply.ts'

const world = loadWorld()
const opening = createWar(world, '1942-06-08', 1)
const FIGHTER = Object.keys(world.data.aircraft).find(id => world.data.aircraft[id]!.role === 'fighter' && world.data.aircraft[id]!.crew === 1 && world.data.aircraft[id]!.navy === 'unitedStates')!
const NONE = 'There is no fuel or ammunition at the field.'

/** Twenty American fighters at Midway and nothing else flying, with so many tons in its dumps. */
function midway(tons: number): { state: SimState; base: BaseState } {
  const state = structuredClone(opening)
  const base = state.bases.find(each => each.id === 'midway')!
  Object.assign(base, { suppliesTons: tons, airfieldDamage: 0, garrison: [] })
  state.flights = []
  state.squadrons = [{ id: 1, side: 'allies', name: 'Test', aircraft: FIGHTER, home: { baseId: 'midway' }, strength: 20, establishment: 20, experience: 'trained', servicing: [] }]
  return { state, base }
}
const patrol = (state: SimState) => planFlight(state, world, 'allies', { mission: 'cap', parts: [{ squadronId: 1, count: 4 }] })

const RATES = world.data.supplyPractice.unitedStates!
/** What the men on the ground of one American aircraft use in a day. */
const GROUND = RATES.groundMen * manTons(RATES, 'garrison')

describe('a field\'s stores', () => {
  it('fall by what each aircraft that takes off draws, and not before', () => {
    const { state, base } = midway(1000)
    expect(typeof patrol(state)).toBe('object')
    expect(base.suppliesTons).toBe(1000)
    for (let minute = 0; minute < 120 && base.suppliesTons === 1000; minute++) {
      state.time += 60
      stepFlights(state, world, 60)
    }
    expect(base.suppliesTons).toBeCloseTo(1000 - 4 * sortieTons(world.data, world.data.aircraft[FIGHTER]!, false))
    expect(base.flownTons).toBeCloseTo(2)
    expect(dailyUse(state, world.data, base)).toBeCloseTo(20 * GROUND + 2 / 7)
  })

  it('that are empty ground everything there, but never turn away an aircraft coming down', () => {
    const { state } = midway(0)
    expect(patrol(state)).toBe(NONE)
    const info = homeInfo(state, world, { baseId: 'midway' })!
    const aircraft = world.data.aircraft[FIGHTER]!
    expect(cannotOperate(state, world, info, aircraft)).toBe(NONE)
    expect(cannotOperate(state, world, info, aircraft, true)).toBeUndefined()
  })

  it('are what aircraft live on: a day costs no fuel oil', () => {
    const { state, base } = midway(1000)
    const oil = base.oilTons
    state.taskForces = []
    dayOfSupply(state, world)
    expect(base.oilTons).toBeGreaterThanOrEqual(oil)
    expect(base.suppliesTons).toBeCloseTo(1000 - 20 * GROUND, 0)
  })

  it('go faster to bombers, and faster still with bombs aboard', () => {
    const heavy = Object.values(world.data.aircraft).find(aircraft => aircraft.crew >= 8 && aircraft.bombs)!
    const fighter = world.data.aircraft[FIGHTER]!
    expect(sortieTons(world.data, heavy, false)).toBeGreaterThan(sortieTons(world.data, fighter, false) * 5)
    expect(sortieTons(world.data, heavy, true)).toBeGreaterThan(sortieTons(world.data, heavy, false))
  })
})
