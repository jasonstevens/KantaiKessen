import { describe, expect, it } from 'vitest'
import { sideOf, timeOfDate } from '../data/check.ts'
import type { SimState } from '../state.ts'
import { openFields } from '../land/fields.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfAirArrivals } from './arrivals.ts'
import { emptyLedger } from './special.ts'

const world = loadWorld()
const { data } = world

/** A war with the day set, and every base held as it was on that day, its strips built; what flew from a base goes with it. */
function warOn(date: string, scenario = '1941-12-08'): SimState {
  return asOn(createWar(world, scenario, 4), date)
}

function asOn(state: SimState, date: string): SimState {
  state.time = timeOfDate(date)
  for (const base of state.bases) {
    const record = data.bases[base.id]!
    let owner = record.owners[0]!
    for (const each of record.owners) if (timeOfDate(each.from) <= state.time) owner = each
    if (base.side !== owner.side) state.squadrons = state.squadrons.filter(each => !('baseId' in each.home && each.home.baseId === base.id))
    base.side = owner.side
    base.fields = openFields(record, base, state.time)
  }
  return state
}

const squadronOf = (state: SimState, name: string): SimState['squadrons'][number] | undefined => state.squadrons.find(squadron => squadron.name === name)

describe('air units that arrive', () => {
  it('each come in once, at their base, on their day where it is as it was in history', () => {
    // The aircraft in the war of a side, by establishment: a unit made from others adds only what they had not.
    const inWar = (state: SimState, side: string, names: readonly string[]): number =>
      state.squadrons.reduce((sum, each) => (each.side === side && names.includes(each.name) ? sum + (each.establishment ?? each.strength) : sum), 0)
    const state = warOn('1941-12-08')
    // VMSB-231 left the Lexington that December, long before it came to Guadalcanal.
    state.squadrons = state.squadrons.filter(each => each.name !== 'VMSB-231')
    // Those formed for special attack come only where it is authorised.
    state.special = { authorised: state.time, asked: [], struck: {}, flights: {}, prey: {}, ledger: emptyLedger() }
    const units = Object.entries(data.airUnits).sort((a, b) => a[1].from.localeCompare(b[1].from))
    for (const [id, unit] of units) {
      asOn(state, unit.from)
      const family = [unit.name, ...(unit.formedFrom ?? [])]
      const before = state.airUnitsIn?.includes(id) ? undefined : inWar(state, sideOf(unit.navy), family)
      dayOfAirArrivals(state, world)
      if (before !== undefined && !units.some(([other, each]) => other !== id && each.from === unit.from)) {
        expect(inWar(state, sideOf(unit.navy), family), id).toBe(Math.max(before, unit.count))
      }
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
    for (const field of guadalcanal.fields!) field.open = false
    dayOfAirArrivals(early, world)
    expect(squadronOf(early, 'VMF-223')).toBeUndefined()
  })

  it('take in the units they were made from, and say so', () => {
    const state = warOn('1942-11-01', '1942-06-08')
    const older = squadronOf(state, 'Kanoya Air Group fighters')!
    const full = older.strength
    dayOfAirArrivals(state, world)
    expect(squadronOf(state, '253rd Air Group')?.strength).toBe(data.airUnits['253rd-air-group']!.count)
    expect(squadronOf(state, 'Kanoya Air Group fighters')?.strength ?? 0).toBe(Math.max(0, full - data.airUnits['253rd-air-group']!.count))
    expect(state.messages.some(message => message.kind === 'airUnitArrived' && message.detail?.includes('taking in aircraft of Kanoya Air Group fighters'))).toBe(true)
  })

  it('leave an earlier unit where the player has moved it, and come in only with what it has not', () => {
    const state = warOn('1942-11-01', '1942-06-08')
    const older = squadronOf(state, 'Kanoya Air Group fighters')!
    older.home = { baseId: 'singapore' }
    older.strength = older.establishment = 30
    dayOfAirArrivals(state, world)
    expect(squadronOf(state, 'Kanoya Air Group fighters')).toMatchObject({ home: { baseId: 'singapore' }, strength: 30 })
    expect(squadronOf(state, '253rd Air Group')?.strength).toBe(data.airUnits['253rd-air-group']!.count - 30)

    const whole = warOn('1942-11-01', '1942-06-08')
    squadronOf(whole, 'Kanoya Air Group fighters')!.home = { baseId: 'singapore' }
    dayOfAirArrivals(whole, world)
    expect(squadronOf(whole, '253rd Air Group')).toBeUndefined()
    expect(whole.messages.some(message => message.detail === '253rd Air Group does not come: it is already in the war as Kanoya Air Group fighters.')).toBe(true)
  })

  it('do not come while the same squadron is still aboard ship', () => {
    const state = warOn('1942-08-30')
    const aboard = squadronOf(state, 'VMSB-231')!
    dayOfAirArrivals(state, world)
    expect('shipId' in aboard.home && state.squadrons.includes(aboard)).toBe(true)
    expect(squadronOf(state, 'VMSB-231, Guadalcanal')).toBeUndefined()
  })

  it('leave with an earlier unit the aircraft it has out on a flight', () => {
    const state = warOn('1942-11-01', '1942-06-08')
    const older = squadronOf(state, 'Kanoya Air Group fighters')!
    const full = older.strength
    const flight = { side: 'japan', home: older.home, parts: [{ squadronId: older.id, count: 6 }] } as unknown as SimState['flights'][number]
    state.flights.push(flight)
    dayOfAirArrivals(state, world)
    const total = (squadronOf(state, '253rd Air Group')?.strength ?? 0) + older.strength
    expect(older.strength).toBeGreaterThanOrEqual(6)
    expect(total).toBe(Math.max(full, data.airUnits['253rd-air-group']!.count))
  })

  it('are left out of a war that opens after their day: they are among its opening groups', () => {
    const state = warOn('1942-08-01', '1942-06-08')
    state.startTime = timeOfDate('1942-07-28')
    dayOfAirArrivals(state, world)
    expect(squadronOf(state, 'Nos. 75 and 76 Squadrons RAAF')).toBeUndefined()
    expect(squadronOf(state, '11th Bombardment Group')).toBeDefined()
  })
})
