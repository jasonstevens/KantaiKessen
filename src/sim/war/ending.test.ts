import { describe, expect, it } from 'vitest'
import { classOf } from '../logistics/fuel.ts'
import { tick } from '../step.ts'
import { loadWorld } from '../world/testWorld.ts'
import { WAR_ENDS, beaten, dayOfWar } from './ending.ts'
import { createWar } from './scenario.ts'

const world = loadWorld()
const CAPITAL = new Set(['battlecruiser', 'battleship', 'fleetCarrier', 'lightCarrier'])

describe('the war\'s ending', () => {
  it('comes on 15 August 1945, and the clock stops there', () => {
    const state = createWar(world, '1941-12-08', 1)
    dayOfWar(state, world)
    expect(state.ended).toBeUndefined()
    state.time = WAR_ENDS
    dayOfWar(state, world)
    expect(state.ended).toEqual({ time: WAR_ENDS })
    tick(state, world)
    expect(state.time).toBe(WAR_ENDS)
  })

  it('comes sooner for a side with no capital ship afloat or to come and half its ports lost', () => {
    const state = createWar(world, '1941-12-08', 1)
    for (const ship of state.ships) {
      if (ship.side === 'japan' && CAPITAL.has(classOf(world.data, ship.id)?.type ?? '')) ship.sunk = { time: state.time, position: { lat: 0, lon: 0 }, how: 'Test' }
    }
    // Its fleet gone, but its ports its own: not beaten.
    expect(beaten(state, world)).toBeUndefined()
    for (const base of state.bases) if (base.side === 'japan' && world.data.bases[base.id]!.port !== 'anchorage') base.side = 'allies'
    expect(beaten(state, world)).toBe('japan')
    dayOfWar(state, world)
    expect(state.ended).toEqual({ time: state.time, beaten: 'japan' })
  })
})
