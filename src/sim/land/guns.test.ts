import { describe, expect, it } from 'vitest'
import { servedBy, gunFlak } from '../air/flak.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import type { Base } from '../data/schema.ts'
import { newBase } from '../logistics/supply.ts'
import { type BaseState, type SimState, type World, createState } from '../state.ts'
import { loadWorld } from '../world/testWorld.ts'
import { capture } from './invasion.ts'
import { baseFlak, defendedPoints, fireOn, flakAt, gunsOf } from './guns.ts'

const loaded = loadWorld()
const DAY = timeOfDate('1942-08-01')
const regular = (side: 'australia' | 'japan'): string => Object.entries(loaded.data.groundUnits).find(([, unit]) => unit.navy === side && unit.quality === undefined)![0]

/** One base, with the guns given, in a world whose record of it is just that. */
function scene(guns: Base['guns'], { side = 'allies' as 'allies' | 'japan', men = 0, port = 'anchorage' as Base['port'], airfield = undefined as Base['airfield'] } = {}): { state: SimState; world: World; base: BaseState } {
  const navy = side === 'allies' ? 'australia' as const : 'japan' as const
  const record: Base = { name: 'Test Island', position: { lat: 0, lon: 160 }, owners: [{ from: '1941-01-01', side, navy }], port, sources: ['test'], ...(guns && { guns }), ...(airfield && { airfield }) } as Base
  const world: World = { mask: loaded.mask, data: { ...loaded.data, bases: { test: record } } }
  const state = createState(1, DAY)
  const base = newBase(world.data, 'test', side, DAY)
  if (men > 0) base.garrison = [{ unitId: regular(navy), men }]
  state.bases.push(base)
  return { state, world, base }
}

const entry = (more: Partial<NonNullable<Base['guns']>[number]> = {}): NonNullable<Base['guns']>[number] => ({ battery: 'Battery', navy: 'australia', gun: 'usa-90mm-m1', mounts: 4, barrels: 1, role: 'antiAircraft', emplacement: 'field', fix: 'recorded', ...more })

describe('a base\'s guns', () => {
  it('are its garrison\'s where none are on record: twelve for 2,400 men, and none for nobody', () => {
    const some = scene(undefined, { men: 2400 })
    expect(baseFlak(some.state, some.world, some.base).heavy).toBeCloseTo(12)
    const none = scene(undefined)
    expect(baseFlak(none.state, none.world, none.base)).toEqual({ heavy: 0, light: 0 })
  })

  it('count for the side that manned them, from their day, until they were taken away', () => {
    const other = scene([entry({ navy: 'japan' })])
    expect(gunsOf(other.state, other.world, other.base)).toEqual([])
    const tomorrow = scene([entry({ from: '1942-08-02' })])
    expect(gunsOf(tomorrow.state, tomorrow.world, tomorrow.base)).toEqual([])
    tomorrow.state.time += SECONDS_PER_DAY
    expect(gunsOf(tomorrow.state, tomorrow.world, tomorrow.base)).toHaveLength(1)
    const gone = scene([entry({ until: '1942-08-01' })])
    expect(gunsOf(gone.state, gone.world, gone.base)).toEqual([])
  })

  it('fire by the ships\' arithmetic, those that work of them', () => {
    const { state, world, base } = scene([entry()])
    const gun = world.data.guns['usa-90mm-m1']!
    expect(baseFlak(state, world, base)).toEqual(servedBy('australia', gunFlak(gun, 4), state.time))
    base.batteries = [{ entry: 0, lost: 1, out: [state.time + 3 * SECONDS_PER_DAY] }]
    expect(gunsOf(state, world, base)[0]!.working).toBe(2)
    state.time += 3 * SECONDS_PER_DAY
    // Three days on the one knocked out is back; the one lost never is.
    expect(gunsOf(state, world, base)[0]!.working).toBe(3)
  })

  it('are lost with the base, and the taker has his own there', () => {
    const { state, world, base } = scene([entry(), entry({ navy: 'japan', from: '1942-07-01', mounts: 2 })])
    base.batteries = [{ entry: 0, lost: 1, out: [] }]
    capture(state, world, base, 'japan', [{ unitId: regular('japan'), men: 500 }])
    expect(base.batteries).toBeUndefined()
    expect(gunsOf(state, world, base).map(each => each.entry)).toEqual([1])
    state.time += SECONDS_PER_DAY
    capture(state, world, base, 'allies', [{ unitId: regular('australia'), men: 500 }])
    expect(gunsOf(state, world, base)).toEqual([])
  })

  it('are spread over what they defend, and a raid on one place meets its share and some of the rest\'s', () => {
    const guns = [entry({ mounts: 20 }), entry({ gun: 'usn-20mm-70-oerlikon', mounts: 40 })]
    const strip = { land: true, seaplanes: false }
    const alone = scene(guns, { airfield: strip })
    const both = scene(guns, { airfield: strip, port: 'harbour' })
    expect([defendedPoints(alone.state, alone.world, alone.base), defendedPoints(both.state, both.world, both.base)]).toEqual([1, 2])
    const whole = flakAt(alone.state, alone.world, alone.base)
    const shared = flakAt(both.state, both.world, both.base)
    expect(shared.heavy).toBeCloseTo(whole.heavy * (0.5 + 0.3 * 0.5))
    expect(shared.light).toBeCloseTo(whole.light / 2)
    expect(flakAt(both.state, both.world, both.base, true)).toEqual(whole)
    // Strafers fly under the heavy guns, and level bombers over the light.
    expect(fireOn(whole, 'strafe')).toBe(whole.light)
    expect(fireOn(whole, 'level')).toBe(whole.heavy / 2)
    expect(fireOn(whole, 'dive')).toBe(whole.heavy + whole.light)
  })
})
