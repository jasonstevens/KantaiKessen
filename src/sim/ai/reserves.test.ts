import { describe, expect, it } from 'vitest'
import { timeOfDate } from '../data/check.ts'
import { menOf } from '../logistics/supply.ts'
import type { SimState } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfReserves, reservesWanted } from './reserves.ts'

const world = loadWorld()
const baseOf = (state: SimState, id: string) => state.bases.find(base => base.id === id)!

/** July 1944 with Guam the one place still to be taken, a division at Pearl Harbor and none forward, and no enemy at sea or in the air. */
function july(shipping: Record<string, number>, at = 'pearl-harbor'): SimState {
  const state = createWar(world, '1942-06-08', 1)
  state.time = timeOfDate('1944-07-20')
  state.squadrons = []
  state.taskForces = []
  state.contests = []
  Object.assign(state.estimates.allies, { fields: {}, groups: [] })
  for (const base of state.bases) {
    if (base.id !== 'guam') base.side = 'allies'
    for (const each of ['ashore', 'landedOn', 'lostAt', 'taken'] as const) delete base[each]
    Object.assign(base, { garrison: [], shipping: {} })
    for (const field of base.fields ?? []) field.open = true
  }
  state.estimates.allies.garrisons.guam = { men: 5000, quality: 1, asOf: state.time, from: 'fought' }
  baseOf(state, 'pearl-harbor').garrison = [{ unitId: 'us-77th-infantry-division', men: 14_000 }]
  baseOf(state, at).shipping = shipping
  return state
}
const sent = (state: SimState): TaskForce[] => state.taskForces.filter(each => each.side === 'allies' && each.mission !== undefined)

describe('reserves', () => {
  it('are wanted where a landing to come has too few men at hand', () => {
    const state = july({})
    const [wanted] = reservesWanted(state, world, 'allies')
    expect(wanted!.from.map(each => each.base.id)).toEqual(['pearl-harbor'])
    expect(wanted!.short).toBeGreaterThan(5000)
    // With them at hand none are.
    wanted!.to.garrison = [{ unitId: 'us-77th-infantry-division', men: 30_000 }]
    expect(reservesWanted(state, world, 'allies')).toEqual([])
  })

  it('go forward in ships that carry men between ports, and leave those that land them', () => {
    const state = july({ 'attack-transport': 5, 'liberty-ship': 20 })
    dayOfReserves(state, world, 'allies')
    const [convoy, ...rest] = sent(state)
    expect(rest).toEqual([])
    expect(convoy!.mission?.kind).toBe('reinforce')
    expect(menOf(convoy!.cargo!.troops)).toBeGreaterThan(5000)
    expect(baseOf(state, 'pearl-harbor').shipping['attack-transport']).toBe(5)
    // Those under way are counted.
    expect(reservesWanted(state, world, 'allies')).toEqual([])
  })

  it('wait for such ships to be brought to them, sent for once', () => {
    const state = july({ 'liberty-ship': 20 }, 'san-francisco')
    dayOfReserves(state, world, 'allies')
    dayOfReserves(state, world, 'allies')
    expect(sent(state).map(each => [each.name, each.mission])).toEqual([['Transports for Pearl Harbor', { kind: 'retire', base: 'pearl-harbor' }]])
  })

  it('stay where they are for a side with none', () => {
    const state = july({ 'attack-transport': 20 })
    dayOfReserves(state, world, 'allies')
    expect(sent(state)).toEqual([])
  })
})
