import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import type { SimState } from '../state.ts'
import { buildView } from '../view.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { allowed, dayOfPlans, notePlan } from './plans.ts'
import { dayOfTheatre } from './theatre.ts'

const world = loadWorld()

function war(human?: 'allies' | 'japan'): SimState {
  const state = createWar(world, '1941-12-08', 4)
  if (human) state.human = human
  state.plans = []
  return state
}

const landings = (state: SimState): SimState['plans'] => state.plans.filter(plan => plan.side === 'japan' && plan.kind === 'landing')

describe("the staff's plans", () => {
  it('are kept for each landing it orders or holds back from, with the weighing', () => {
    const state = war()
    dayOfTheatre(state, world)
    const plans = landings(state)
    expect(plans.length).toBeGreaterThan(0)
    for (const plan of plans) {
      expect(plan.weighing).toBeDefined()
      expect(plan.standing).toBe(plan.weighing!.go ? 'ordered' : 'held')
      expect(plan.taskForceIds.length > 0).toBe(plan.standing === 'ordered')
      expect(plan.why).toContain((world.data.bases[plan.base]!.name).replace(/ \(.*/, ''))
    }
  })

  it("are in their own side's view, and never in the enemy's", () => {
    const state = war()
    dayOfTheatre(state, world)
    expect(buildView(state, world, 'japan').plans.map(plan => plan.id).toSorted((a, b) => a - b)).toEqual(state.plans.filter(plan => plan.side === 'japan').map(plan => plan.id))
    const theirs = new Set(state.plans.filter(plan => plan.side === 'japan').map(plan => plan.id))
    expect(buildView(state, world, 'allies').plans.some(plan => theirs.has(plan.id))).toBe(false)
  })

  it('stop when the player holds one, its force turning for home, and go again when released', () => {
    const state = war()
    dayOfTheatre(state, world)
    const plan = landings(state).find(each => each.standing === 'ordered')!
    const forces = [...plan.taskForceIds]
    expect(applyCommand(state, world, 'allies', { type: 'RulePlan', planId: plan.id, ruling: 'hold' }).ok).toBe(false)
    expect(applyCommand(state, world, 'japan', { type: 'RulePlan', planId: plan.id, ruling: 'hold' }).ok).toBe(true)
    for (const id of forces) expect(state.taskForces.find(taskForce => taskForce.id === id)!.mission!.kind).toBe('retire')
    expect(plan.standing).toBe('held')
    expect(allowed(state, 'japan', 'landing', plan.base, true)).toBe(false)
    dayOfTheatre(state, world)
    expect(plan.standing).toBe('held')
    expect(state.taskForces.some(taskForce => taskForce.mission?.kind === 'invade' && !taskForce.opening && taskForce.mission.base === plan.base)).toBe(false)
    applyCommand(state, world, 'japan', { type: 'RulePlan', planId: plan.id, ruling: null })
    expect(allowed(state, 'japan', 'landing', plan.base, true)).toBe(true)
  })

  it("go against the staff's judgement on the player's word", () => {
    const state = war()
    // The staff believes a great fleet lies off Victoria Point.
    state.estimates.japan.groups.push({ at: { ...world.data.bases['victoria-point']!.position }, types: { battleship: 20 }, asOf: state.time, from: 'contact' })
    const landing = (): boolean => state.taskForces.some(taskForce => taskForce.mission?.kind === 'invade' && taskForce.mission.base === 'victoria-point')
    dayOfTheatre(state, world)
    const plan = landings(state).find(each => each.base === 'victoria-point')!
    expect(plan.standing).toBe('held')
    expect(landing()).toBe(false)
    applyCommand(state, world, 'japan', { type: 'RulePlan', planId: plan.id, ruling: 'go' })
    dayOfTheatre(state, world)
    expect(plan.standing).toBe('ordered')
    expect(landing()).toBe(true)
  })

  it('tell the player once of one the staff holds, and drop what is over', () => {
    const state = war('japan')
    const told = state.messages.length
    const held = { side: 'japan', kind: 'landing', base: 'wake-island', standing: 'held', why: 'Holding the landing on Wake Island.' } as const
    notePlan(state, world, held)
    notePlan(state, world, held)
    expect(state.messages.length - told).toBe(1)
    expect(state.messages.at(-1)).toMatchObject({ kind: 'staffOrder', baseId: 'wake-island' })
    state.time += 2 * SECONDS_PER_DAY
    dayOfPlans(state)
    expect(state.plans).toEqual([])
    notePlan(state, world, { ...held, standing: 'ordered', taskForceIds: [-1] })
    dayOfPlans(state)
    expect(state.plans[0]!.standing).toBe('done')
    state.time += 3 * SECONDS_PER_DAY
    dayOfPlans(state)
    expect(state.plans).toEqual([])
  })
})
