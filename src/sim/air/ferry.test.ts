import { describe, expect, it, vi } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import { dangersOf } from '../logistics/routing.ts'
import type { SimState } from '../state.ts'
import { createWar } from '../war/scenario.ts'
import { distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { reinforced } from './ferry.ts'

const world = loadWorld()
vi.setConfig({ testTimeout: 60_000 })

/** The war as June 1942 opens, with each side knowing of no field of the enemy's but those given. */
function war(fields: Record<string, number>): SimState {
  const state = createWar(world, '1942-06-08', 1)
  state.time = timeFromGmt(1943, 11, 1, 0, 0)
  state.estimates.japan.fields = Object.fromEntries(Object.entries(fields).map(([id, aircraft]) => [id, { aircraft, asOf: state.time }])) as never
  for (const id of Object.keys(fields)) state.bases.find(base => base.id === id)!.side = 'allies'
  return state
}

describe('where new aircraft and crews get to', () => {
  it('is a field with others of its side\'s to fly in by, and not one the enemy\'s aircraft stand over', () => {
    expect(reinforced(war({}), world, 'japan')).toContain('rabaul')
    expect(reinforced(war({ buin: 400 }), world, 'japan')).not.toContain('rabaul')
    expect(reinforced(war({ buin: 400 }), world, 'japan')).toContain('truk')
  })

  it('is no field passed by, with the way to it lost by air and by sea', () => {
    const truk = world.data.bases['truk']!.position
    const round = Object.fromEntries(Object.entries(world.data.bases).filter(([id, base]) => id !== 'truk' && base.airfield && distanceNmi(base.position, truk) < 1000).map(([id]) => [id, 60]))
    const state = war(round)
    state.estimates.japan.dangers = dangersOf(state, world, 'japan').dangers
    // Stores it has: they don't bring it aircraft.
    state.bases.find(base => base.id === 'truk')!.suppliesTons = 20_000
    expect(reinforced(state, world, 'japan')).not.toContain('truk')
  })

  it('is always the ports a country\'s aircraft come from', () => {
    expect(reinforced(war({}), world, 'japan')).toContain('yokosuka')
    expect(reinforced(war({}), world, 'allies')).toContain('san-francisco')
  })
})
