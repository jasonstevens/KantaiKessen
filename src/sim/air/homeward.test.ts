import { describe, expect, it } from 'vitest'
import { tick } from '../step.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { hasCarriers } from './flights.ts'

const world = loadWorld()

describe('a carrier force on its way home', () => {
  it('leaves alone the ships south of Oahu on the first morning, though it turns aside for its oilers', () => {
    const state = createWar(world, '1941-12-08', 1)
    const force = state.taskForces.find(each => each.shipIds.includes('akagi'))!
    let oiling = false
    for (const until = state.time + 2 * 3600; state.time < until;) {
      tick(state, world)
      oiling ||= force.rendezvous !== undefined
      for (const flight of state.flights) {
        if (flight.mission !== 'strike' || !('shipId' in flight.home) || !force.shipIds.includes(flight.home.shipId) || flight.target === undefined) continue
        const contact = state.contacts.find(each => each.side === 'japan' && 'taskForceId' in flight.target! && each.taskForceId === flight.target.taskForceId)
        expect(contact && hasCarriers(contact.estimate)).toBe(true)
      }
    }
    expect(oiling).toBe(true)
  })
})
