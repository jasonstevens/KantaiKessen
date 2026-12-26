import { menTons } from '../logistics/needs.ts'
import { describe, expect, it } from 'vitest'
import { menOf } from '../logistics/supply.ts'
import type { BaseState, SimState, World } from '../state.ts'
import { loadWorld } from '../world/testWorld.ts'
import type { GroundKind } from '../data/schema.ts'
import { generatedGround, hasWorks } from './ground.ts'
import { dayOfLand } from './invasion.ts'
import { FIGHTS, emptyWar, fightOut } from './testFights.ts'

const world = loadWorld()
const war = emptyWar(world)
const REGULARS = Object.entries(world.data.groundUnits).find(([, unit]) => unit.quality === undefined)![0]

/** Rabaul on another kind of ground, with works or without. */
function on(kind: GroundKind, works?: 'britain' | 'japan'): World {
  const record = world.data.bases['rabaul']!
  return { ...world, data: { ...world.data, bases: { ...world.data.bases, rabaul: { ...record, ground: { kind, fix: 'recorded', ...(works && { prepared: [{ navy: works }] }) } } } } }
}

/** Men of one side attacking Rabaul, held by the other. */
function attacked(garrison: number, landed: number, holder: 'allies' | 'japan' = 'allies'): { state: SimState; base: BaseState } {
  const state = structuredClone(war)
  const base = state.bases.find(each => each.id === 'rabaul')!
  Object.assign(base, { side: holder, suppliesTons: 10_000, garrison: [{ unitId: REGULARS, men: garrison }], defence: {} })
  base.ashore = { side: holder === 'allies' ? 'japan' : 'allies', troops: [{ unitId: REGULARS, men: landed }], since: state.time - 5 * 86_400, suppliesTons: 10_000, attacks: true }
  return { state, base }
}

describe('the ground of a base', () => {
  it('is what the land mask gives it wherever no source describes it', () => {
    for (const [id, base] of Object.entries(world.data.bases)) if (base.ground.fix === 'generated') expect(base.ground, id).toEqual({ kind: generatedGround(world.mask, base), fix: 'generated' })
  })

  it('sets the pace of the fight: fastest on an islet, slowest on broken ground', () => {
    const lost = (kind: GroundKind): number => {
      const { state, base } = attacked(20_000, 10_000)
      dayOfLand(state, on(kind))
      return 20_000 - menOf(base.garrison)
    }
    expect(lost('islet') / lost('open')).toBeCloseTo(2, 1)
    expect(lost('islet') / lost('broken')).toBeCloseTo(4, 1)
  })

  it('gives its works to the men who prepared them, from the day they were', () => {
    const record = { ...world.data.bases['rabaul']!, ground: { kind: 'broken' as const, prepared: [{ navy: 'japan' as const, from: '1943-01-01' }], fix: 'recorded' as const } }
    expect(hasWorks(record, 'japan', Date.parse('1942-12-31') / 1000)).toBe(false)
    expect(hasWorks(record, 'japan', Date.parse('1943-01-01') / 1000)).toBe(true)
    expect(hasWorks(record, 'allies', Date.parse('1943-01-01') / 1000)).toBe(false)
    const lost = (works?: 'britain' | 'japan'): { garrison: number; landed: number } => {
      const { state, base } = attacked(20_000, 10_000)
      dayOfLand(state, on('broken', works))
      return { garrison: 20_000 - menOf(base.garrison), landed: 10_000 - menOf(base.ashore!.troops) }
    }
    expect(lost('japan')).toEqual(lost())
    expect(lost('britain').landed / lost().landed).toBeCloseTo(2, 1)
    expect(lost('britain').garrison / lost().garrison).toBeCloseTo(0.5, 1)
  })
})

describe('a beaten garrison', () => {
  it.each(['allies', 'japan'] as const)('of %s loses a base with country behind it, and fights on from there', holder => {
    const { state, base } = attacked(2000, 10_000, holder)
    dayOfLand(state, on('broken'))
    expect(base.side).not.toBe(holder)
    expect(base.ashore?.side).toBe(holder)
    const left = menOf(base.ashore!.troops)
    expect(left).toBeGreaterThan(1500)
    expect(base.ashore?.attacks).toBeUndefined()
    // Fourteen days' food and ammunition, taken before the dumps went up.
    expect(base.ashore?.suppliesTons).toBeCloseTo(menTons(world.data, base.ashore!.troops, 'battle') * 14)
    expect(menOf(base.garrison)).toBeGreaterThan(9000)
    expect(state.messages.find(message => message.kind === 'baseLost')?.detail).toContain('fallen back inland')
    // And is worn down there like any men ashore, for whoever holds the base.
    dayOfLand(state, on('broken'))
    expect(menOf(base.ashore!.troops)).toBeLessThan(left)
  })

  it('holds an islet to the last man', () => {
    const { state, base } = attacked(2000, 10_000)
    dayOfLand(state, on('islet'))
    expect(base.side).toBe('allies')
    for (let day = 0; day < 20 && base.side === 'allies'; day++) dayOfLand(state, on('islet'))
    expect(base.side).toBe('japan')
    expect(base.ashore).toBeUndefined()
  })

  it('keeps a base nobody is attacking, and one it holds in strength', () => {
    const quiet = attacked(2000, 10_000)
    delete quiet.base.ashore!.attacks
    dayOfLand(quiet.state, on('broken'))
    expect(quiet.base.side).toBe('allies')
    const strong = attacked(6000, 10_000)
    dayOfLand(strong.state, on('broken'))
    expect(strong.base.side).toBe('allies')
  })
})

describe('the fights on record', () => {
  // The pace of the ground was fitted to six. What the others show, and where the war departs from them, is in `doc/bases-design.md`, 4.11.
  it.each(FIGHTS.filter(fight => fight.fitted).map(fight => [fight.name, fight] as const))('takes about as long as %s did', (_, fight) => {
    const seeds = [1, 2, 3, 4, 5]
    const days = seeds.reduce((sum, seed) => sum + fightOut(world, war, fight, seed).days, 0) / seeds.length
    expect(days).toBeGreaterThan(fight.days / 3)
    expect(days).toBeLessThan(fight.days * 3)
  })
})
