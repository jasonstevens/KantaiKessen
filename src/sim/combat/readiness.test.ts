import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import { destination } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { benchState, openBench } from './bench.ts'
import { ensureDamage, modelOf } from './damage.ts'
import { updateEngagements } from './engagement.ts'

/** Whether a crew is closed up is of this action and no other (`doc/simulation/engagements.md`, "Action stations and surprise"). */

const world = loadWorld()
const OPEN = { lat: -5, lon: 162 }

/** Three cruisers a side in sight of each other by day, eleven miles apart. */
function meeting(surprised = false): SimState {
  const state = benchState(world, 1, timeFromGmt(1942, 11, 12, 1), [
    { side: 'japan', name: 'North', position: destination(OPEN, 0, 11), heading: 180, speedKnots: 20, ships: ['chokai', 'aoba', 'kako'] },
    { side: 'allies', name: 'South', position: OPEN, heading: 0, speedKnots: 20, ships: ['san-francisco', 'portland', 'minneapolis'], surprised },
  ])
  if (!surprised) delete state.taskForces[1]!.readyAt
  return state
}
const portland = (state: SimState) => state.ships.find(ship => ship.id === 'portland')!

describe('a force with the enemy in sight', () => {
  it('is not caught unready for a hit one of its ships took before', () => {
    const state = meeting()
    ensureDamage(portland(state), modelOf(world.data, 'portland')!.model).bombHits = 1
    openBench(world, state)
    advanceSeconds(state, world, 120)
    expect(state.taskForces[1]!.caughtAt).toBeUndefined()
    expect(state.taskForces[1]!.readyAt).toBeDefined()
  })

  it('leaves its ships\' readiness behind as the action ends', () => {
    const state = meeting()
    openBench(world, state)
    portland(state).readyAt = state.time
    state.taskForces[0]!.position = destination(OPEN, 0, 300)
    state.contacts = []
    updateEngagements(state, world)
    expect(state.engagements).toEqual([])
    expect(portland(state).readyAt).toBeUndefined()
  })
})

describe('a force caught unready', () => {
  it('has a ship brought to her guns by a hit in this action, whatever she had taken before', () => {
    const state = meeting(true)
    ensureDamage(portland(state), modelOf(world.data, 'portland')!.model).bombHits = 1
    openBench(world, state)
    advanceSeconds(state, world, 1)
    const ship = portland(state)
    expect(ship.battle?.hitsBefore).toBe(1)
    expect(ship.readyAt).toBeUndefined()
    ship.damage!.shellHits++
    advanceSeconds(state, world, 1)
    expect(ship.readyAt).toBeGreaterThan(state.time)
  })
})
