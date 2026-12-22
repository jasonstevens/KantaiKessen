import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { dayOfLand } from '../land/invasion.ts'
import { menOf } from '../logistics/supply.ts'
import type { BaseState, SimState, World } from '../state.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfOrdersAshore } from './ashore.ts'
import { dayOfEstimates } from './estimate.ts'

const world = loadWorld()
const regular = Object.entries(world.data.groundUnits).find(([, unit]) => unit.quality === undefined)![0]

/** Japan ashore on Guadalcanal, held by the Allies, each side believing the other to be so many. */
function fight(ashore: number, garrison: number, believed: { garrison?: number; ashore?: number } = {}, supplies = 1e6): { state: SimState; base: BaseState } {
  const state = createWar(world, '1942-06-08', 5)
  state.taskForces = []
  const base = state.bases.find(each => each.id === 'guadalcanal')!
  base.side = 'allies'
  base.garrison = [{ unitId: regular, men: garrison }]
  base.suppliesTons = 1e6
  base.ashore = { side: 'japan', troops: [{ unitId: regular, men: ashore }], since: state.time, suppliesTons: supplies }
  state.estimates.japan.garrisons.guadalcanal = { men: believed.garrison ?? garrison, quality: 1, asOf: state.time, from: 'fought' }
  state.estimates.allies.ashore.guadalcanal = { men: believed.ashore ?? ashore, quality: 1, asOf: state.time, from: 'fought' }
  return { state, base }
}

/** The same place as an islet, where a fight is at its full pace and nobody falls back (`doc/bases-design.md`, 4.11). */
const islet: World = { ...world, data: { ...world.data, bases: { ...world.data.bases, guadalcanal: { ...world.data.bases['guadalcanal']!, ground: { kind: 'islet', fix: 'recorded' } } } } }

function day(state: SimState, on = world): void {
  dayOfOrdersAshore(state, on)
  dayOfLand(state, on)
  dayOfEstimates(state, on)
  state.time += SECONDS_PER_DAY
}

describe('the fight ashore', () => {
  it('is the fight it was on an islet where the landing has the men: the base falls to two and a half to one', () => {
    const { state, base } = fight(10_000, 4000)
    // As it was fought when both sides fought every day: five in a hundred, the garrison dug in. The landing breaks
    // off at 12% now (4.0) and goes in again after a day, so it is not attacking every day.
    let days = 0
    let attacked = 0
    for (; days < 60 && base.side === 'allies'; days++) {
      dayOfOrdersAshore(state, islet)
      if (base.ashore?.attacks) attacked++
      dayOfLand(state, islet)
      dayOfEstimates(state, islet)
      state.time += SECONDS_PER_DAY
    }
    expect(attacked).toBeGreaterThanOrEqual(days * 0.75)
    expect(base.side).toBe('japan')
    expect(days).toBeGreaterThanOrEqual(8)
    expect(days).toBeLessThanOrEqual(12)
    expect(menOf(base.garrison)).toBeGreaterThan(8000)
  })

  it('is broken off by men who find themselves too few, who then hold for weeks', () => {
    const { state, base } = fight(6000, 12_000, { garrison: 3000, ashore: 9000 })
    applyCommand(state, world, 'allies', { type: 'SetLandOrders', base: 'guadalcanal', attack: false })
    let attacked = 0
    for (let each = 0; each < 5; each++) {
      day(state)
      if (base.ashore?.attacks) attacked++
    }
    // An eighth lost at a quarter of an islet's pace: four days, where it was a quarter at the full pace in two or three (4.0 and 4.11).
    expect(attacked).toBeGreaterThanOrEqual(3)
    expect(attacked).toBeLessThanOrEqual(4)
    const left = menOf(base.ashore!.troops)
    expect(left).toBeGreaterThan(4000)
    // With the garrison holding too, a month on they are there yet, fewer by the quiet losses.
    for (let each = 0; each < 30; each++) day(state)
    expect(base.ashore).toBeDefined()
    expect(menOf(base.ashore!.troops)).toBeLessThan(left)
    expect(menOf(base.ashore!.troops)).toBeGreaterThan(left * 0.6)
  })

  it('has the garrison come out where it believes it has the men, and the force ashore dug in', () => {
    const { state, base } = fight(2000, 9000)
    base.ashore!.since -= 2 * SECONDS_PER_DAY
    day(state)
    expect(base.defence?.attacks).toBe(true)
    expect(base.ashore?.attacks).toBeUndefined()
    // By what it believes, not what is there.
    const wary = fight(2000, 9000, { ashore: 9000 })
    wary.base.ashore!.since -= 2 * SECONDS_PER_DAY
    dayOfOrdersAshore(wary.state, world)
    expect(wary.base.defence?.attacks).toBeUndefined()
  })

  it('starves a force with nothing left by three in a thousand a day, and gives it up in three weeks', () => {
    const { state, base } = fight(1000, 6000, {}, 0)
    base.ashore!.since -= 2 * SECONDS_PER_DAY
    applyCommand(state, world, 'allies', { type: 'SetLandOrders', base: 'guadalcanal', attack: false })
    base.garrison[0]!.men = 6000
    const before = menOf(base.ashore!.troops)
    day(state)
    // The quiet losses to six thousand men are nine to fifteen, and three more starve.
    expect(before - menOf(base.ashore!.troops)).toBeGreaterThanOrEqual(12)
    expect(before - menOf(base.ashore!.troops)).toBeLessThanOrEqual(20)
    expect(base.ashore!.takeOff).toBeUndefined()
    for (let each = 0; each < 22; each++) day(state)
    expect(base.ashore!.takeOff).toBe(true)
    base.ashore!.suppliesTons = 100
    dayOfOrdersAshore(state, world)
    expect(base.ashore!.takeOff).toBeUndefined()
  })

  it('is the player\'s to order for their own men, until left to the staff again', () => {
    const { state, base } = fight(2000, 9000)
    base.ashore!.since -= 2 * SECONDS_PER_DAY
    expect(applyCommand(state, world, 'japan', { type: 'SetLandOrders', base: 'guadalcanal', attack: true })).toEqual({ ok: true })
    dayOfOrdersAshore(state, world)
    expect(base.ashore?.attacks).toBe(true)
    applyCommand(state, world, 'japan', { type: 'SetLandOrders', base: 'guadalcanal', attack: null })
    dayOfOrdersAshore(state, world)
    expect(base.ashore?.attacks).toBeUndefined()
    expect(applyCommand(state, world, 'japan', { type: 'SetLandOrders', base: 'rabaul', attack: true }).ok).toBe(false)
  })
})
