import { describe, expect, it } from 'vitest'
import { sideOf, timeOfDate } from '../data/check.ts'
import type { SimState } from '../state.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfAirArrivals } from './arrivals.ts'

const world = loadWorld()
const { data } = world

/** A war with the day set, and every base held as it was on that day, its strips built. */
function warOn(date: string, scenario = '1941-12-08'): SimState {
  return asOn(createWar(world, scenario, 4), date)
}

function asOn(state: SimState, date: string): SimState {
  state.time = timeOfDate(date)
  for (const base of state.bases) {
    const record = data.bases[base.id]!
    let owner = record.owners[0]!
    for (const each of record.owners) if (timeOfDate(each.from) <= state.time) owner = each
    base.side = owner.side
    if (record.airfield?.land && (record.airfield.landFrom ?? '') <= date) base.strip = true
  }
  return state
}

const squadronOf = (state: SimState, name: string): SimState['squadrons'][number] | undefined => state.squadrons.find(squadron => squadron.name === name)

describe('air units that arrive', () => {
  it('each come in once, at their base, on their day where it is as it was in history', () => {
    const state = warOn('1941-12-08')
    const units = Object.entries(data.airUnits).sort((a, b) => a[1].from.localeCompare(b[1].from))
    for (const [id, unit] of units) {
      asOn(state, unit.from)
      dayOfAirArrivals(state, world)
      const squadron = squadronOf(state, unit.name)
      expect(squadron, id).toBeDefined()
      expect(squadron!.side, id).toBe(sideOf(unit.navy))
      expect(squadron!.home, id).toEqual({ baseId: unit.base })
      expect(squadron!.strength, id).toBe(unit.count)
      expect(squadron!.establishment, id).toBe(unit.count)
    }
    const count = state.squadrons.length
    dayOfAirArrivals(state, world)
    expect(state.squadrons.length).toBe(count)
  })

  it('do not come before their day', () => {
    const state = warOn('1942-08-19')
    dayOfAirArrivals(state, world)
    expect(squadronOf(state, 'VMF-223')).toBeUndefined()
    asOn(state, '1942-08-20')
    dayOfAirArrivals(state, world)
    expect(squadronOf(state, 'VMF-223')?.aircraft).toBe('f4f-4')
    expect(state.messages.some(message => message.kind === 'airUnitArrived' && message.baseId === 'guadalcanal')).toBe(true)
  })

  it('wait while the enemy holds their base, or it has no strip, and come when it is theirs', () => {
    const state = warOn('1944-11-01')
    const saipan = state.bases.find(base => base.id === 'saipan')!
    saipan.side = 'japan'
    dayOfAirArrivals(state, world)
    expect(squadronOf(state, '73rd Bombardment Wing')).toBeUndefined()
    saipan.side = 'allies'
    state.time += 30 * 86400
    dayOfAirArrivals(state, world)
    expect(squadronOf(state, '73rd Bombardment Wing')?.aircraft).toBe('b-29')

    const early = warOn('1942-08-25')
    const guadalcanal = early.bases.find(base => base.id === 'guadalcanal')!
    delete guadalcanal.strip
    dayOfAirArrivals(early, world)
    expect(squadronOf(early, 'VMF-223')).toBeUndefined()
  })

  it('are left out of a war that opens after their day: they are among its opening groups', () => {
    const state = warOn('1942-08-01', '1942-06-08')
    state.startTime = timeOfDate('1942-07-28')
    dayOfAirArrivals(state, world)
    expect(squadronOf(state, 'Nos. 75 and 76 Squadrons RAAF')).toBeUndefined()
    expect(squadronOf(state, '11th Bombardment Group')).toBeDefined()
  })
})
