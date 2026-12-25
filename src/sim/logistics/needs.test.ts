import { describe, expect, it } from 'vitest'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfFields } from '../land/fields.ts'
import type { SimState } from '../state.ts'
import { dayOfConvoys, hourOfUnloading, keptBack } from './convoy.ts'
import { crewTons, lyingTonsPerHour, manTons, menTons, ratesAt } from './needs.ts'
import { SHORT_DAYS, dailyUse, dayOfSupply, daysLeftAt, fleetOil, hourOfPort, keptFor, menOf } from './supply.ts'

const world = loadWorld()
const { data } = world
const unit = (navy: string): string => Object.keys(data.groundUnits).find(id => data.groundUnits[id]!.navy === navy)!

function quiet(id: string, navy: string, men: number, tons: number) {
  const state = createWar(world, '1941-12-08', 1)
  const base = state.bases.find(each => each.id === id)!
  state.squadrons = []
  for (const ship of state.ships) delete ship.base
  base.garrison = [{ unitId: unit(navy), men }]
  base.suppliesTons = tons
  return { state, base }
}
const day = (state: SimState) => dayOfSupply(state, world)

describe('what men use', () => {
  it('is what the record gives for each army, and more in battle', () => {
    const { japan, unitedStates } = data.supplyPractice
    expect(manTons(japan!, 'garrison')).toBeCloseTo(0.0045)
    expect(manTons(japan!, 'battle')).toBeCloseTo(0.006)
    expect(manTons(unitedStates!, 'garrison')).toBeCloseTo(0.0129)
    for (const rates of Object.values(data.supplyPractice)) {
      expect(manTons(rates, 'battle')).toBeGreaterThan(manTons(rates, 'garrison'))
      expect(manTons(rates, 'short')).toBeLessThan(manTons(rates, 'garrison'))
    }
  })

  it('comes out of a base each day by whose men they are', () => {
    for (const [id, navy] of [['wake', 'unitedStates'], ['kwajalein', 'japan']] as const) {
      const { state, base } = quiet(id, navy, 1000, 5000)
      const use = menTons(data, base.garrison, 'garrison')
      day(state)
      expect(5000 - base.suppliesTons).toBeCloseTo(use)
    }
  })

  it('falls to food alone when stores run low, and only men without food go hungry', () => {
    const { state, base } = quiet('kwajalein', 'japan', 1000, 0)
    base.suppliesTons = menTons(data, base.garrison, 'garrison') * (SHORT_DAYS - 1)
    const had = base.suppliesTons
    day(state)
    expect(had - base.suppliesTons).toBeCloseTo(menTons(data, base.garrison, 'short'))
    expect(menOf(base.garrison)).toBe(1000)
    expect(daysLeftAt(state, data, base)).toBeCloseTo(base.suppliesTons / 1.5)
    base.suppliesTons = 0
    day(state)
    expect(menOf(base.garrison)).toBeLessThan(1000)
  })
})

describe('what ships in port use', () => {
  it('is oil for their fires and stores for their crews, and the base is to keep sixty days of it', () => {
    const { state, base } = quiet('truk', 'japan', 0, 20_000)
    const ship = state.ships.find(each => each.side === 'japan' && data.classes[data.ships[each.id]?.class ?? '']?.type === 'heavyCruiser')!
    const shipClass = data.classes[data.ships[ship.id]!.class]!
    ship.base = 'truk'
    delete ship.laidUp
    delete ship.elsewhere
    ship.fuelTons = shipClass.fuel.tons
    const oil = base.oilTons
    for (let hour = 0; hour < 24; hour++) hourOfPort(state, data)
    expect(oil - base.oilTons).toBeCloseTo(24 * lyingTonsPerHour(data, shipClass))
    expect(oil - base.oilTons).toBeCloseTo(15)
    expect(fleetOil(base)).toBeCloseTo((60 * 15) / 7)
    const before = keptFor(state, data, base)
    day(state)
    expect(base.fleet!.suppliesTons).toBeCloseTo(crewTons(data, shipClass))
    expect(keptFor(state, data, base)).toBeGreaterThan(before)
  })

  it('is nothing for one in a yard\'s hands with her fires out', () => {
    const { state, base } = quiet('truk', 'japan', 0, 20_000)
    const ship = state.ships.find(each => each.side === 'japan' && data.classes[data.ships[each.id]?.class ?? ''])!
    ship.base = 'truk'
    ship.fuelTons = data.classes[data.ships[ship.id]!.class]!.fuel.tons
    ship.laidUp = { until: state.time + 1e6, why: 'Under repair' }
    const oil = base.oilTons
    hourOfPort(state, data)
    expect(base.oilTons).toBe(oil)
  })
})

describe('what is built', () => {
  it('takes its weight in stores, only out of what is over the stores kept back', () => {
    const { state, base } = quiet('munda', 'japan', 1000, 5000)
    const record = { ...data.bases.munda!, owners: data.bases.munda!.owners.slice(0, 1), airfield: { land: true, fields: [{ name: 'Test', navy: 'japan' as const, runways: 1, from: '1941-12-28', begun: '1941-12-01', fix: 'estimated' as const }] } }
    base.side = 'japan'
    base.fields = [{ name: 'Test', work: 0, open: false }]
    dayOfFields(state, data, record as never, base, 5000)
    expect(base.fields[0]!.work).toBe(0)
    dayOfFields(state, data, record as never, base)
    expect(base.fields[0]!.work).toBe(1)
    expect(5000 - base.suppliesTons).toBeCloseTo(ratesAt(data, record as never, base, state.time).runwayTons / 27)
  })

  it('is asked for where a port is being built up, and no longer once it is', () => {
    const { state, base } = quiet('espiritu-santo', 'unitedStates', 1000, 40_000)
    const men = menTons(data, base.garrison, 'garrison')
    state.time = Date.parse('1942-09-01T00:00Z') / 1000
    const rate = ratesAt(data, data.bases['espiritu-santo'], base, state.time).buildTonsPerDay
    expect(dailyUse(state, data, base)).toBeCloseTo(men + rate)
    state.time = Date.parse('1944-02-01T00:00Z') / 1000
    expect(dailyUse(state, data, base)).toBeCloseTo(men)
  })
})

describe('when there aren\'t the ships or stores for all', () => {
  /** Two American bases that are short, one port with ships and stores to send, and nobody else. */
  function two(menAtA: number, tonsAtA: number, tonsAtB: number, spare: 'little' | 'plenty') {
    const state = createWar(world, '1941-12-08', 1)
    state.squadrons = []
    state.taskForces = []
    state.bases = state.bases.filter(base => ['pearl-harbor', 'palmyra', 'johnston-island'].includes(base.id))
    const at = (id: string) => state.bases.find(base => base.id === id)!
    for (const [id, men, tons] of [['palmyra', menAtA, tonsAtA], ['johnston-island', 100, tonsAtB]] as const) {
      at(id).garrison = [{ unitId: unit('unitedStates'), men }]
      at(id).suppliesTons = tons
      at(id).oilTons = 4000
      at(id).shipping = {}
    }
    const pearl = at('pearl-harbor')
    for (const ship of state.ships) delete ship.base
    pearl.garrison = []
    pearl.shipping = { 'liberty-ship': 1 }
    pearl.suppliesTons = keptBack(state, world, pearl, 'supplies') + (spare === 'plenty' ? 30_000 : -5000)
    return state
  }

  it('sends the one ship to men who would be on short stores, before a place that is emptier but has enough to eat', () => {
    // Palmyra has a greater share of what it is to keep, but fewer days of it.
    const state = two(5000, 1500, 500, 'plenty')
    dayOfConvoys(state, world)
    expect(state.taskForces.map(force => force.convoy?.to)).toEqual(['palmyra'])
  })

  it('has a port send what it would keep to men on short stores, and to nobody else', () => {
    // Hilo is a harbour itself, so Pearl Harbor keeps nothing for it as one that serves it.
    const hilo = (men: number, tons: number) => {
      const state = two(men, tons, 5000, 'little')
      const base = createWar(world, '1941-12-08', 1).bases.find(each => each.id === 'hilo')!
      state.bases = [state.bases.find(each => each.id === 'pearl-harbor')!, { ...base, garrison: [{ unitId: unit('unitedStates'), men }], suppliesTons: tons, oilTons: 30_000, shipping: {} }]
      dayOfConvoys(state, world)
      return state.taskForces.map(force => force.convoy?.to)
    }
    expect(hilo(5000, 1500)).toEqual(['hilo'])
    expect(hilo(100, 5000)).toEqual([])
  })

  it('keeps a full tanker in port as a tank only where the fleet there wants more oil than the tanks hold', () => {
    for (const drawn of [0, 1e6]) {
      const { state, base } = quiet('truk', 'japan', 0, 20_000)
      base.oilTons = 1e6
      if (drawn > 0) base.fleet = { oilTons: drawn, suppliesTons: 0 }
      base.visiting = [{ classId: 'japanese-tanker', count: 1, oilTons: 9000, suppliesTons: 0, home: 'kure', since: state.time }]
      hourOfUnloading(state, world)
      expect(base.visiting[0]?.over ?? false).toBe(drawn === 0)
      expect(base.visiting[0]?.oilTons).toBe(9000)
    }
  })
})
