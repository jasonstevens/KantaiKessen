import { describe, expect, it } from 'vitest'
import { isUnnamed, unnamedClass } from '../data/ships.ts'
import { capture } from '../land/invasion.ts'
import type { SimState } from '../state.ts'
import { tick } from '../step.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfConvoys, hourOfConvoys } from './convoy.ts'
import { shippingPracticeFor } from './routing.ts'
import { SECONDS_PER_DAY, dayOfSupply, drawSupplies, fieldsWork, homeUse, outputOf } from './supply.ts'
import { dayOfTrade } from './trade.ts'
import { loadOf } from './turning.ts'

const world = loadWorld()
const baseOf = (state: SimState, id: string): SimState['bases'][number] => state.bases.find(base => base.id === id)!
const at = (id: string) => ({ ...world.data.bases[id]!.position })
const tradeForces = (state: SimState): TaskForce[] => state.taskForces.filter(taskForce => taskForce.convoy?.trade)

/** A war with one resource port alone sending cargo, so that a test sees only its ships. */
function war(source: string, scenario = '1941-12-08'): SimState {
  const state = createWar(world, scenario, 5)
  for (const base of state.bases) if (base.id !== source && outputOf(world.data.bases[base.id], 'supplies') > 0) base.suppliesTons = 0
  for (const base of state.bases) if (outputOf(world.data.bases[base.id], 'oil') > 0) base.oilTons = 0
  return state
}

describe('what the home islands use and what is made for them', () => {
  it('takes the country\'s oil and supplies from a home port before the forces\', down to nothing', () => {
    const state = createWar(world, '1941-12-08', 5)
    state.squadrons = []
    const yokosuka = baseOf(state, 'yokosuka')
    const record = world.data.bases.yokosuka!
    const before = yokosuka.oilTons
    dayOfSupply(state, world)
    expect(before - yokosuka.oilTons).toBe(homeUse(record, 'oil'))
    yokosuka.oilTons = 100
    yokosuka.suppliesTons = 100
    dayOfSupply(state, world)
    expect(yokosuka.oilTons).toBe(0)
    expect(yokosuka.suppliesTons).toBe(0)
  })

  it('counts what the forces draw at a home port in what its country uses, and not on top of it', () => {
    const state = createWar(world, '1941-12-08', 5)
    state.squadrons = []
    const kobe = baseOf(state, 'kobe')
    kobe.garrison = []
    for (const ship of state.ships) if (ship.base === 'kobe') delete ship.base
    const use = homeUse(world.data.bases.kobe, 'supplies')
    const before = kobe.suppliesTons
    drawSupplies(world.data, kobe, use * 1.5)
    dayOfSupply(state, world)
    expect(before - kobe.suppliesTons).toBeCloseTo(use * 1.5)
    dayOfSupply(state, world)
    expect(before - kobe.suppliesTons).toBeCloseTo(use * 2)
  })

  it('makes ore and rice for whoever has a home port to send them to, and for nobody else', () => {
    const state = createWar(world, '1941-12-08', 5)
    const singapore = baseOf(state, 'singapore')
    singapore.suppliesTons = 5000
    dayOfSupply(state, world)
    expect(singapore.suppliesTons).toBeLessThanOrEqual(5000)
    capture(state, world, singapore, 'japan', [])
    singapore.suppliesTons = 5000
    dayOfSupply(state, world)
    expect(singapore.suppliesTons).toBeGreaterThan(7000)
  })

  it('has a captured oil field a year in coming back, and its first owner\'s always working', () => {
    const state = createWar(world, '1941-12-08', 5)
    const record = world.data.bases.palembang!
    const palembang = baseOf(state, 'palembang')
    expect(fieldsWork(state, record, palembang)).toBe(1)
    capture(state, world, palembang, 'japan', [])
    expect(fieldsWork(state, record, palembang)).toBe(0)
    state.time += 182.5 * SECONDS_PER_DAY
    expect(fieldsWork(state, record, palembang)).toBeCloseTo(0.5)
  })

  it('gives a rate only with what it is a rate of', () => {
    for (const [id, base] of Object.entries(world.data.bases)) {
      if (base.suppliesFromTheGround) expect(base.suppliesPerDay, id).toBeGreaterThan(0)
      if (base.home) expect((base.home.oilPerDay ?? 0) + (base.home.suppliesPerDay ?? 0), id).toBeGreaterThan(0)
      expect(base.home && base.suppliesFromTheGround, id).toBeFalsy()
    }
  })
})

describe('the home islands\' trade', () => {
  it('loads what waits at a resource port in the ships lying there and takes it home', () => {
    const state = war('dairen')
    const dairen = baseOf(state, 'dairen')
    dairen.shipping = { 'japanese-small-freighter': 3 }
    dairen.suppliesTons = 60_000
    dayOfTrade(state, world)
    const [out] = tradeForces(state).filter(each => each.convoy!.from === 'dairen' && !each.convoy!.back)
    expect(out!.shipIds.length).toBeLessThanOrEqual(3)
    expect(out!.cargo!.suppliesTons).toBeGreaterThan(0)
    expect(world.data.bases[out!.convoy!.to]!.home?.suppliesPerDay).toBeGreaterThan(0)
  })

  it('sends ships out empty for a cargo with none to carry it, which then lie among those that can sail', () => {
    const state = war('dairen')
    baseOf(state, 'dairen').shipping = {}
    baseOf(state, 'dairen').suppliesTons = 60_000
    dayOfTrade(state, world)
    const light = tradeForces(state).filter(each => each.convoy!.trade === 'light' && each.convoy!.from === 'dairen')
    expect(light.length).toBeGreaterThan(0)
    expect(light.every(each => each.cargo === undefined || each.cargo.suppliesTons === 0)).toBe(true)
    const ships = light[0]!.shipIds.length
    light[0]!.position = at('dairen')
    light[0]!.route = []
    hourOfConvoys(state, world)
    expect(Object.values(baseOf(state, 'dairen').shipping).reduce((sum, count) => sum + count, 0)).toBe(ships)
  })

  it('keeps a ship in port after her voyage before she sails again', () => {
    const state = war('dairen')
    const dairen = baseOf(state, 'dairen')
    dairen.shipping = { 'japanese-small-freighter': 1 }
    dairen.suppliesTons = 60_000
    dayOfTrade(state, world)
    const out = tradeForces(state).find(each => each.convoy!.from === 'dairen' && !each.convoy!.back)!
    out.cargo = undefined
    out.convoy = { ...out.convoy!, back: true }
    out.position = at('dairen')
    out.route = []
    hourOfConvoys(state, world)
    expect(dairen.turning).toEqual([{ classId: 'japanese-small-freighter', count: 1, until: state.time + 18 * SECONDS_PER_DAY }])
    expect(dairen.shipping['japanese-small-freighter'] ?? 0).toBe(0)
    dairen.suppliesTons = 0
    state.time += 18 * SECONDS_PER_DAY
    dayOfTrade(state, world)
    expect(dairen.turning).toBeUndefined()
    expect(dairen.shipping['japanese-small-freighter']).toBe(1)
  })

  it('uses no more of the shipping than its navy leaves to the country', () => {
    const state = createWar(world, '1941-12-08', 5)
    const lift = (classId: string): number => loadOf(world.data.classes[classId], 'supplies')
    const afloat = (forces: TaskForce[]): number => forces.flatMap(each => each.shipIds).reduce((sum, id) => sum + (isUnnamed(id) ? lift(unnamedClass(id)) : 0), 0)
    for (let day = 0; day < 10; day++) {
      for (const base of state.bases) if (world.data.bases[base.id]?.suppliesFromTheGround) base.suppliesTons = 1e6
      dayOfTrade(state, world)
      state.time += SECONDS_PER_DAY
    }
    const trading = afloat(tradeForces(state))
    const all = state.bases.filter(base => base.side === 'japan').flatMap(base => Object.entries(base.shipping)).reduce((sum, [classId, count]) => sum + lift(classId) * count, 0) + afloat(state.taskForces.filter(each => each.side === 'japan'))
    const share = shippingPracticeFor(world, 'japan', state.time).tradeShare!.supplies
    expect(trading / all).toBeGreaterThan(share * 0.9)
    expect(trading / all).toBeLessThan(share + 0.01)
  })

  it('leaves the garrisons\' stores to the home islands, and never sends them ore', () => {
    const state = createWar(world, '1941-12-08', 5)
    for (const base of state.bases) if (base.side === 'japan' && world.data.bases[base.id]?.suppliesFromTheGround) base.suppliesTons = 1e6
    dayOfConvoys(state, world)
    const sent = state.taskForces.filter(each => each.side === 'japan' && each.convoy && (each.cargo?.suppliesTons ?? 0) > 0)
    expect(sent.length).toBeGreaterThan(0)
    for (const each of sent) expect(world.data.bases[each.convoy!.from]!.suppliesFromTheGround, each.name).toBeUndefined()
  })

  it('sails as its navy sailed on the day', () => {
    const on = (date: string) => shippingPracticeFor(world, 'japan', Date.parse(`${date}T12:00Z`) / 1000).shipsPerSailing
    expect(on('1942-06-08')).toEqual({ least: 1, most: 3 })
    expect(on('1943-08-01')).toEqual({ least: 4, most: 6 })
    expect(on('1944-04-01')).toEqual({ least: 10, most: 20 })
    expect(on('1945-03-01')).toEqual({ least: 1, most: 3 })
  })

  it('is the same war from the same seed, saved and read back between', () => {
    const one = createWar(world, '1941-12-08', 9)
    const two = createWar(world, '1941-12-08', 9)
    for (let i = 0; i < 40; i++) tick(one, world)
    for (let i = 0; i < 20; i++) tick(two, world)
    const read = structuredClone(two)
    for (let i = 0; i < 20; i++) tick(read, world)
    expect(JSON.stringify(read)).toBe(JSON.stringify(one))
  })
})
