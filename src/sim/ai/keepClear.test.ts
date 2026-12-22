import { describe, expect, it } from 'vitest'
import { benchState } from '../combat/bench.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import { timeFromGmt } from '../core/clock.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { KEEP_CLEAR_NMI, dangerous } from './keepClear.ts'

const world = loadWorld()
const HERE: Position = { lat: 25, lon: 175 }
const DAWN = timeFromGmt(1942, 6, 4, 18, 0)

/** A force bound south, and cruisers bound north at it from a distance, reported to the other side each five minutes. */
function meeting(ships: string[], nmi: number, hours: number): { state: SimState; least: number } {
  const state = benchState(world, 3, DAWN, [
    { side: 'allies', name: 'Force', position: HERE, heading: 180, speedKnots: 15, ships },
    { side: 'japan', name: 'Cruisers', position: destination(HERE, 180, nmi), heading: 0, speedKnots: 15, ships: ['kumano', 'suzuya', 'mogami', 'mikuma'] },
  ])
  const [force, cruisers] = state.taskForces as [SimState['taskForces'][number], SimState['taskForces'][number]]
  state.contacts.push({ id: state.nextId++, side: 'allies', taskForceId: cruisers.id, level: 'classified', by: 'aircraft', firstSeen: state.time, lastSeen: state.time, held: true, position: { ...cruisers.position }, estimate: { count: 4, types: { heavyCruiser: 4 } } })
  let least = Infinity
  for (let minute = 0; minute < hours * 60; minute += 5) {
    const contact = state.contacts.find(each => each.side === 'allies')
    if (contact) Object.assign(contact, { lastSeen: state.time, position: { ...cruisers.position }, heading: cruisers.heading, speedKnots: cruisers.speedKnots })
    advanceSeconds(state, world, 300)
    least = Math.min(least, distanceNmi(force.position, cruisers.position))
  }
  return { state, least }
}

describe('carriers keep clear of enemy warships', () => {
  it('turn from cruisers coming on, and are never brought to a gun action', () => {
    const { state, least } = meeting(['enterprise', 'northampton', 'balch'], 160, 8)
    expect(least).toBeGreaterThan(KEEP_CLEAR_NMI - 10)
    expect(state.engagements).toEqual([])
    expect(state.taskForces[0]?.route.length).toBeGreaterThan(0)
  })

  it('and cruisers without a carrier hold on and meet them', () => {
    const { least } = meeting(['northampton', 'pensacola', 'balch'], 160, 8)
    expect(least).toBeLessThan(50)
  })

  it('draw off from a gun action they are caught in, whatever the odds', () => {
    const { state } = meeting(['enterprise', 'north-carolina', 'south-dakota', 'balch'], 40, 1)
    expect(state.taskForces[0]?.battle?.mode ?? 'retire').toBe('retire')
    expect(distanceNmi(state.taskForces[0]!.position, state.taskForces[1]!.position)).toBeGreaterThan(20)
  })

  it('go by what is reported: merchant ships are no danger, and ships not made out may be', () => {
    expect(dangerous({ freighter: 6 } as never)).toBe(false)
    expect(dangerous({ destroyer: 1, tanker: 1 } as never)).toBe(true)
    expect(dangerous(undefined)).toBe(true)
  })
})
