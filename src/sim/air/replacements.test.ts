import { describe, expect, it } from 'vitest'
import { timeOfDate } from '../data/check.ts'
import type { SimState } from '../state.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfReplacements, replacementRate } from './replacements.ts'

const world = loadWorld()

function war(): SimState {
  return createWar(world, '1941-12-08', 4)
}

/** A squadron on a base of its own side that has supplies. */
function ashore(state: SimState, side: 'allies' | 'japan'): SimState['squadrons'][number] {
  return state.squadrons.find(squadron => squadron.side === side && squadron.strength >= 12 && 'baseId' in squadron.home && state.bases.some(base => 'baseId' in squadron.home && base.id === squadron.home.baseId && base.side === side && base.suppliesTons > 0))!
}

describe('replacements', () => {
  it('come faster to the Allies as the war goes on, and to Japan never as fast', () => {
    let last = 0
    for (const date of ['1941-12-08', '1942-08-01', '1943-08-01', '1944-08-01', '1945-08-01']) {
      const allies = replacementRate('allies', timeOfDate(date)).perDay
      expect(allies).toBeGreaterThanOrEqual(last)
      expect(replacementRate('japan', timeOfDate(date)).perDay).toBeLessThanOrEqual(allies)
      last = allies
    }
  })

  it('give every squadron the strength it began with to be brought back up to', () => {
    const state = war()
    for (const squadron of state.squadrons) expect(squadron.establishment).toBe(squadron.strength)
  })

  it('fill a squadron a little a day, never past its establishment', () => {
    const state = war()
    const squadron = ashore(state, 'japan')
    const establishment = squadron.strength
    squadron.strength = Math.floor(establishment / 2)
    const began = squadron.strength
    dayOfReplacements(state, world)
    expect(squadron.strength).toBeGreaterThan(began)
    expect(squadron.strength - began).toBeLessThanOrEqual(Math.max(1, Math.ceil(establishment * 0.1)))
    for (let day = 0; day < 60; day++) dayOfReplacements(state, world)
    expect(squadron.strength).toBe(establishment)
  })

  it('draw on what the side has made, and no more', () => {
    const state = war()
    for (const squadron of state.squadrons) if (squadron.side === 'japan') squadron.strength = Math.floor(squadron.strength / 2)
    const before = state.squadrons.filter(squadron => squadron.side === 'japan').reduce((sum, squadron) => sum + squadron.strength, 0)
    dayOfReplacements(state, world)
    const after = state.squadrons.filter(squadron => squadron.side === 'japan').reduce((sum, squadron) => sum + squadron.strength, 0)
    expect(after - before).toBeGreaterThan(0)
    expect(after - before).toBeLessThanOrEqual(replacementRate('japan', state.time).perDay)
  })

  it('keep what is not wanted, up to a month of it', () => {
    const state = war()
    for (let day = 0; day < 90; day++) dayOfReplacements(state, world)
    expect(state.airPool.allies).toBe(replacementRate('allies', state.time).perDay * 30)
  })

  it('reach no squadron on a base with the enemy ashore or without supplies', () => {
    const state = war()
    const squadron = ashore(state, 'allies')
    const base = state.bases.find(each => 'baseId' in squadron.home && each.id === squadron.home.baseId)!
    base.suppliesTons = 0
    squadron.strength = 1
    dayOfReplacements(state, world)
    expect(squadron.strength).toBe(1)
  })

  it('bring a squadron that is mostly new crews down to their experience', () => {
    const state = war()
    const squadron = ashore(state, 'japan')
    squadron.experience = 'veteran'
    squadron.strength = 1
    for (let day = 0; day < 60; day++) dayOfReplacements(state, world)
    expect(squadron.experience).toBe(replacementRate('japan', state.time).crews)
  })
})
