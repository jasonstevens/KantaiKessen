import { describe, expect, it } from 'vitest'
import { runOnField } from '../air/attack.ts'
import { planFlight } from '../air/flights.ts'
import type { Flight } from '../air/types.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import type { Base } from '../data/schema.ts'
import { newBase } from '../logistics/supply.ts'
import { type BaseState, type SimState, type World, createState } from '../state.ts'
import { loadWorld } from '../world/testWorld.ts'
import { basedThere, dayOfFields, fieldRoom, hasStrip, nextFieldWork, repairAirfields, roomNow, runwaysOf } from './fields.ts'
import { capture } from './invasion.ts'

const loaded = loadWorld()
const MEN = Object.entries(loaded.data.groundUnits).find(([, unit]) => unit.navy === 'japan')![0]
type Fields = NonNullable<NonNullable<Base['airfield']>['fields']>
const field = (more: Partial<Fields[number]> = {}): Fields[number] => ({ name: 'Field', navy: 'japan', runways: 1, fix: 'recorded', ...more })

function scene(fields: Fields | undefined, { opens = '1942-07-01', men = 0, owners = [{ from: '1941-01-01', side: 'japan', navy: 'japan' }] as Base['owners'] } = {}): { state: SimState; world: World; base: BaseState; record: Base } {
  const record = { name: 'Test Island', position: { lat: 0, lon: 160 }, owners, port: 'anchorage', sources: ['test'], airfield: { land: true, seaplanes: false, ...(fields && { fields }) } } as Base
  const world: World = { mask: loaded.mask, data: { ...loaded.data, bases: { test: record, far: { ...record, name: 'Far', position: { lat: 1, lon: 160 } } } } }
  const state = createState(1, timeOfDate(opens))
  const base = newBase(world.data, 'test', 'japan', state.time)
  base.suppliesTons = 10_000
  if (men > 0) base.garrison = [{ unitId: MEN, men }]
  state.bases.push(base, newBase(world.data, 'far', 'japan', state.time))
  return { state, world, base, record }
}

/** Days go by until a date, with the work each does. */
function until(state: SimState, record: Base, base: BaseState, date: string): void {
  while (state.time < timeOfDate(date)) {
    state.time += SECONDS_PER_DAY
    dayOfFields(state, loaded.data, record, base)
  }
}

const fighters = (state: SimState, baseId: string, strength: number): number => {
  const id = state.nextId++
  state.squadrons.push({ id, side: 'japan', name: `Squadron ${id}`, aircraft: 'a6m2', home: { baseId }, strength, establishment: strength, experience: 'trained', servicing: [] })
  return id
}

const BUILT = field({ begun: '1942-07-06', from: '1942-08-12' })

describe('building a field', () => {
  it('is done on its day for a holder with builders there, and no sooner with ten times the men', () => {
    for (const men of [500, 5000]) {
      const { state, base, record } = scene([BUILT], { men })
      expect(nextFieldWork(record, base, state.time)).toBe(timeOfDate('1942-07-06'))
      until(state, record, base, '1942-08-11')
      expect(hasStrip(base)).toBe(false)
      until(state, record, base, '1942-08-12')
      expect(hasStrip(base)).toBe(true)
      expect(nextFieldWork(record, base, state.time)).toBeUndefined()
    }
  })

  it('is late by as long as the men are, and gets no further without supplies', () => {
    const { state, base, record } = scene([BUILT])
    until(state, record, base, '1942-07-26')
    base.garrison = [{ unitId: MEN, men: 600 }]
    until(state, record, base, '1942-08-31')
    expect(hasStrip(base)).toBe(false)
    base.suppliesTons = 0
    until(state, record, base, '1942-09-05')
    base.suppliesTons = 1000
    expect(base.fields![0]!.work).toBe(36)
    until(state, record, base, '1942-09-06')
    expect(hasStrip(base)).toBe(true)
  })

  it('stays with the place: whoever takes it finishes it', () => {
    const { state, world, base, record } = scene([BUILT], { men: 1000 })
    until(state, record, base, '1942-08-07')
    const done = structuredClone(base.fields)
    capture(state, world, base, 'allies', [{ unitId: 'unused', men: 5000 }])
    expect(base.fields).toEqual(done)
    until(state, record, base, '1942-08-12')
    expect(hasStrip(base)).toBe(true)
  })

  it('is wrecked by a garrison that loses it, and fills again over the days its new men mend it', () => {
    const { state, world, base, record } = scene([BUILT], { men: 1000 })
    until(state, record, base, '1942-08-20')
    expect(hasStrip(base)).toBe(true)
    const whole = roomNow(world, base)
    expect(whole).toBe(fieldRoom(world, base))
    base.ashore = { side: 'allies', troops: [{ unitId: 'unused', men: 5000 }], since: state.time, suppliesTons: 1000 }
    capture(state, world, base, 'allies', [{ unitId: 'unused', men: 5000 }])
    expect(roomNow(world, base)).toBe(0)
    base.suppliesTons = 1000
    repairAirfields(state, loaded.data, 24)
    expect(roomNow(world, base)).toBe(whole / 2)
    repairAirfields(state, loaded.data, 24)
    expect(roomNow(world, base)).toBe(whole)
  })

  it('has the work done so far in a war that opens part way, where one side held it throughout', () => {
    expect(scene([BUILT], { opens: '1942-07-16' }).base.fields![0]!.work).toBe(10)
    const lately = scene([BUILT], { opens: '1942-07-16', owners: [{ from: '1941-01-01', side: 'allies', navy: 'britain' }, { from: '1942-07-10', side: 'japan', navy: 'japan' }] })
    expect(lately.base.fields![0]!.work).toBe(0)
    expect(hasStrip(scene([BUILT], { opens: '1942-09-01' }).base)).toBe(true)
  })

  it('takes two fields one after the other with one party, and side by side with two', () => {
    const two = [field({ name: 'A', from: '1942-08-01' }), field({ name: 'B', from: '1942-08-02' })]
    const opened = (men: number): number => {
      const { state, base, record } = scene(two, { men })
      until(state, record, base, '1942-08-05')
      return base.fields!.filter(each => each.open).length
    }
    expect([opened(500), opened(1000)]).toEqual([1, 2])
  })

  it('gives up a field on the day its side did', () => {
    const { state, base, record } = scene([field({ until: '1942-07-03' })], { men: 1000 })
    expect(hasStrip(base)).toBe(true)
    until(state, record, base, '1942-07-10')
    expect(hasStrip(base)).toBe(false)
  })
})

describe('a field\'s room and damage', () => {
  it('is what its open fields hold: the stands counted, or sixty a runway', () => {
    const { world, base } = scene([field({ name: 'A', aircraft: 25 }), field({ name: 'B', runways: 2 }), field({ name: 'C', from: '1943-01-01' })])
    expect(fieldRoom(world, base)).toBe(145)
    expect(runwaysOf(world, base)).toBe(3)
  })

  it('refuses a squadron while full, and takes it when one leaves', () => {
    const { state, world, base } = scene([field({ aircraft: 30 })])
    const there = fighters(state, 'test', 24)
    const more = fighters(state, 'far', 12)
    const plan = { mission: 'transfer' as const, parts: [{ squadronId: more, count: 12 }], transferTo: { baseId: 'test' } }
    expect(planFlight(state, world, 'japan', plan)).toBe('The fields there are full.')
    state.squadrons = state.squadrons.filter(each => each.id !== there)
    expect(basedThere(state, world, base.id)).toBe(0)
    expect(typeof planFlight(state, world, 'japan', plan)).toBe('object')
  })

  /** What a raid of bombers does to a field over some seeds: its damage, and the share of the aircraft there wrecked. */
  function raided(fields: Fields, there: number): { damage: number; wrecked: number } {
    let damage = 0
    let wrecked = 0
    for (let seed = 1; seed <= 40; seed++) {
      const { state, world, base } = scene(fields)
      state.seed = seed
      fighters(state, 'test', there)
      state.squadrons.push({ id: 900, side: 'allies', name: 'Raiders', aircraft: 'b-17e', home: { baseId: 'elsewhere' }, strength: 12, experience: 'trained', servicing: [] })
      const raid = { id: 901, side: 'allies', mission: 'baseAttack', home: { baseId: 'elsewhere' }, parts: [{ squadronId: 900, count: 12 }], phase: 'outbound', position: { lat: 0, lon: 160 } } as unknown as Flight
      const run = runOnField(state, world, raid, { part: 0, count: 12, kind: 'level', at: 0 } as never, 'test', 'airfield', false, false)!
      damage += base.airfieldDamage! / 40
      wrecked += run.wrecked! / there / 40
    }
    return { damage, wrecked }
  }

  it('is shared by its runways, and a crowded field loses more on the ground', () => {
    const one = raided([field({ aircraft: 100 })], 40)
    const three = raided([field({ runways: 3, aircraft: 100 })], 40)
    expect(three.damage).toBeCloseTo(one.damage / 3, 5)
    expect(raided([field({ aircraft: 20 })], 40).wrecked).toBeGreaterThan(one.wrecked * 1.5)
  })

  it('is mended by its men: a fifth as fast by 100 as by 500, and a quarter as fast without supplies', () => {
    const mended = (men: number, suppliesTons: number): number => {
      const { state, base } = scene([field()], { men })
      base.suppliesTons = suppliesTons
      base.airfieldDamage = 1
      repairAirfields(state, loaded.data, 24)
      return 1 - base.airfieldDamage
    }
    expect(mended(500, 100)).toBeCloseTo(0.5)
    expect(mended(5000, 100)).toBeCloseTo(0.5)
    expect(mended(100, 100)).toBeCloseTo(0.1)
    expect(mended(500, 0)).toBeCloseTo(0.125)
  })
})
