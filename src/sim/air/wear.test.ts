import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import type { Experience } from '../data/schema.ts'
import type { SimState } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { fixWeather } from '../world/weather.ts'
import { loadWorld } from '../world/testWorld.ts'
import { airBenchState } from './airBench.ts'
import { dayOfReplacements } from './replacements.ts'
import { homeInfo, lose } from './squadrons.ts'
import type { Flight, Squadron } from './types.ts'
import { dayOfWear, lostInOperations } from './wear.ts'

const world = loadWorld()
const FAIR = { cloud: 0.2, kind: 'cumulus' as const, visibilityNmi: 20, rain: false, fog: false, windKnots: 10, seaState: 2 }
/** Noon at Rabaul. */
const NOON = timeFromGmt(1944, 2, 1, 2, 0)
beforeEach(() => fixWeather(FAIR))
afterEach(() => fixWeather())

function setup(side: Side, aircraft: string, crews: Experience, count = 1000, baseId = 'rabaul'): { state: SimState; squadron: Squadron } {
  const state = airBenchState(world, 1, { name: 'test', recorded: '', time: NOON, hours: 0, forces: [], bases: [{ id: baseId, side }], groups: [{ home: { baseId }, side, squadrons: [['Test', aircraft, count, crews]] }], opening: [] })
  const squadron = state.squadrons[0]!
  squadron.establishment = count
  return { state, squadron }
}

/** The aircraft lost of a thousand that come home so many hours after they left. */
function lost(crews: Experience, hours = 4, time = NOON): number {
  const { state, squadron } = setup('japan', 'g4m1', crews)
  state.time = time
  const at = homeInfo(state, world, squadron.home)!.position
  const flight = { id: 9999, side: 'japan', home: squadron.home, mission: 'search', parts: [{ squadronId: squadron.id, count: 1000 }], phase: 'landing', position: at, heading: 0, waypoints: [], knots: 170, moved: 0, departed: { position: at, time: time - hours * 3600 } } as unknown as Flight
  const gone = lostInOperations(state, world, flight, at)
  expect(squadron.strength).toBe(1000 - gone)
  expect(squadron.downed).toBeUndefined()
  expect(squadron.rescued ?? 0).toBeLessThanOrEqual(gone)
  return gone
}

describe('aircraft lost to something other than the enemy', () => {
  it('are few on a fair day, and more with green crews, further off, by night and in bad weather', () => {
    const fair = lost('trained')
    expect(fair).toBeGreaterThan(0)
    expect(fair).toBeLessThan(10)
    expect(lost('green')).toBeGreaterThan(fair)
    expect(lost('veteran')).toBeLessThanOrEqual(fair)
    expect(lost('trained', 12)).toBeGreaterThan(fair)
    expect(lost('trained', 4, NOON + 12 * 3600)).toBeGreaterThan(fair)
    fixWeather({ ...FAIR, rain: true, visibilityNmi: 2 })
    expect(lost('trained')).toBeGreaterThan(fair)
  })

  it('go from a squadron in the ordinary run of a month as well', () => {
    const { state, squadron } = setup('allies', 'b-24d', 'trained')
    for (let day = 0; day < 30; day++) dayOfWear(state, world, squadron)
    expect(squadron.strength).toBeGreaterThan(940)
    expect(squadron.strength).toBeLessThan(980)
  })
})

describe('crews', () => {
  it('come back from more of the Allies\' lost aircraft than of Japan\'s', () => {
    const back = (side: Side, aircraft: string): number => {
      const { state, squadron } = setup(side, aircraft, 'trained', 400)
      const flight = { parts: [{ squadronId: squadron.id, count: 400 }] } as unknown as Flight
      expect(lose(state, flight, [0], 300)).toBe(300)
      dayOfWear(state, world, squadron)
      return squadron.rescued ?? 0
    }
    expect(back('allies', 'p-38g')).toBeGreaterThan(back('japan', 'a6m2'))
    expect(back('japan', 'a6m2')).toBeGreaterThan(0)
  })

  it('that wait for aircraft are not new when they get them', () => {
    const joined = (waiting: number): Squadron => {
      const { state, squadron } = setup('japan', 'a6m2', 'veteran', 20, 'yokosuka')
      squadron.strength = 8
      squadron.rescued = waiting
      state.airPool.japan = 100
      for (let day = 0; day < 6; day++) dayOfReplacements(state, world)
      expect(squadron.strength).toBeGreaterThan(16)
      return squadron
    }
    expect(joined(0).experience).toBe('green')
    expect(joined(12).experience).toBe('veteran')
  })
})
