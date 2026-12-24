import { describe, expect, it } from 'vitest'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import { classOf } from '../logistics/fuel.ts'
import { menOf } from '../logistics/supply.ts'
import type { SimState } from '../state.ts'
import { SIDES, type Side } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfMoves, dueToLeave, plannedFor } from './redeploy.ts'
import { aims, dayOfTheatre, hourOfMissions, keptForReliefs } from './theatre.ts'

const world = loadWorld()
const baseOf = (state: SimState, id: string) => state.bases.find(base => base.id === id)!
const war = (scenario = '1942-06-08'): SimState => createWar(world, scenario, 6)
/** A class of a navy's that carries men. */
const troopship = (navy: string): string => Object.keys(world.data.classes).find(id => world.data.classes[id]!.navy === navy && !['destroyer', 'lightCruiser'].includes(world.data.classes[id]!.type) && (world.data.classes[id]!.carries?.troops ?? 0) > 500)!
const reinforcing = (state: SimState, side: Side) => state.taskForces.filter(each => each.side === side && each.mission?.kind === 'reinforce')

describe('troops the player moves', () => {
  it('stay where they are until the staff is given them, with or without the fleet', () => {
    const state = war('1941-12-08')
    // The Allied moves of the war's first weeks are all along roads (`overland.test.ts`); these are by sea.
    state.time = timeOfDate('1942-03-15')
    state.human = 'allies'
    for (const side of SIDES) Object.assign(state.estimates[side], { groups: [], fields: {} })
    for (const base of state.bases) if (base.side === 'allies') base.shipping[troopship('unitedStates')] = 60
    expect(state.staff.troopMoves).toBe(false)
    dayOfTheatre(state, world)
    expect(reinforcing(state, 'allies')).toEqual([])
    state.staff.troopMoves = true
    for (let day = 0; day < 40 && reinforcing(state, 'allies').length === 0; day++) {
      dayOfTheatre(state, world)
      state.time += SECONDS_PER_DAY
    }
    expect(reinforcing(state, 'allies').length).toBeGreaterThan(0)
  })
})

describe('a formation\'s next station', () => {
  it('makes it the landing force for a base the enemy holds and its side means to take', () => {
    const state = war('1941-12-08')
    for (const side of SIDES) {
      for (const { base } of aims(state, world, side)) {
        const expected = state.bases.filter(each => each.side === side && !each.ashore).flatMap(each => each.garrison).filter(({ unitId }) => {
          const station = world.data.groundUnits[unitId]!.stations.findLast(each => timeOfDate(each.from) <= state.time + 12 * SECONDS_PER_DAY)
          return station?.base === base.id
        }).map(each => each.unitId)
        expect([...plannedFor(state, world, side, base.id)].sort()).toEqual([...new Set(expected)].sort())
      }
    }
  })

  it('sends it by sea, two such moves a day at the most, and only between the side\'s own bases with no fighting', () => {
    const state = war('1941-12-08')
    state.time = timeOfDate('1942-03-15')
    // A quiet sea: no enemy is thought to be anywhere.
    for (const side of SIDES) Object.assign(state.estimates[side], { groups: [], fields: {} })
    // Troopships enough wherever men lie: they are brought there over the days before (`ferryLift`).
    for (const base of state.bases) if (base.side === 'allies') base.shipping[troopship('unitedStates')] = 60
    let sent = 0
    for (let day = 0; day < 40 && sent === 0; day++) {
      dayOfMoves(state, world, 'allies')
      sent = reinforcing(state, 'allies').length
      state.time += SECONDS_PER_DAY
    }
    expect(sent).toBeGreaterThan(0)
    expect(sent).toBeLessThanOrEqual(2)
    for (const force of reinforcing(state, 'allies')) {
      if (force.mission?.kind !== 'reinforce') continue
      const to = baseOf(state, force.mission.base)
      expect([to.side, to.ashore]).toEqual(['allies', undefined])
      const planned = force.cargo!.troops.map(each => world.data.groundUnits[each.unitId]!.stations.findLast(station => timeOfDate(station.from) <= state.time + 12 * SECONDS_PER_DAY)?.base)
      expect(planned).toEqual([to.id])
    }
  })

  it('sends what there are troopships for, and the rest when there are more', () => {
    const state = war('1941-12-08')
    for (const side of SIDES) Object.assign(state.estimates[side], { groups: [], fields: {} })
    const kind = troopship('unitedStates')
    // Nobody else is in need of the ships.
    state.contests = []
    for (const base of state.bases) {
      base.shipping = {}
      delete base.ashore
      for (const field of base.fields ?? []) field.open = true
    }
    // The Australians' fourth division is due at Fremantle: put at Melbourne with ships for some of it.
    const id = '4th-australian-division'
    for (const base of state.bases) base.garrison = base.garrison.filter(each => each.unitId !== id)
    const from = baseOf(state, 'melbourne')
    from.garrison = [{ unitId: Object.keys(world.data.groundUnits).find(each => each !== id && world.data.groundUnits[each]!.stations.every(station => station.base === 'melbourne'))!, men: 3000 }, { unitId: id, men: 12_000 }].filter(each => each.unitId !== undefined)
    if (from.garrison.length < 2) from.garrison.push({ unitId: Object.keys(world.data.groundUnits)[0]!, men: 3000 })
    from.shipping[kind] = 2
    const room = 2 * world.data.classes[kind]!.carries!.troops!
    state.time = timeOfDate('1942-04-15')
    dayOfMoves(state, world, 'allies')
    const force = reinforcing(state, 'allies').find(each => each.cargo!.troops.some(troops => troops.unitId === id))!
    expect(menOf(force.cargo!.troops)).toBe(room)
    expect(from.garrison.find(each => each.unitId === id)!.men).toBe(12_000 - room)
  })

  it('leaves its troopships to a relief that lacks them', () => {
    const state = war('1941-12-08')
    for (const side of SIDES) Object.assign(state.estimates[side], { groups: [], fields: {} })
    state.contests = []
    for (const base of state.bases) {
      if (base.side === 'allies') base.shipping = {}
      delete base.ashore
      for (const field of base.fields ?? []) field.open = true
    }
    const [fremantle, port] = [baseOf(state, 'fremantle'), baseOf(state, 'melbourne')]
    port.shipping[troopship('unitedStates')] = 20
    expect([port, fremantle].map(keptForReliefs(state, world, 'allies'))).toEqual([false, false])
    const fought = baseOf(state, 'port-moresby')
    fought.ashore = { side: 'japan', troops: [{ unitId: Object.keys(world.data.groundUnits)[0]!, men: 3000 }], since: state.time, suppliesTons: 500 }
    expect(keptForReliefs(state, world, 'allies')(port)).toBe(true)
  })

  it('leaves it where it is when the enemy holds the place, or it is at a base being fought for', () => {
    const state = war('1941-12-08')
    const allies = state.bases.filter(base => base.side === 'allies')
    state.contests = allies.map(base => ({ side: 'allies' as const, base: base.id, since: state.time, role: 'defend' as const, live: state.time }))
    for (let day = 0; day < 20; day++) {
      dayOfMoves(state, world, 'allies')
      state.time += SECONDS_PER_DAY
    }
    expect(reinforcing(state, 'allies')).toHaveLength(0)
  })

  it('leaves one that took a base in another\'s place to hold it, for four months', () => {
    const state = war()
    for (const side of SIDES) Object.assign(state.estimates[side], { groups: [], fields: {} })
    for (const base of state.bases) if (base.side === 'allies') base.garrison = []
    const taken = baseOf(state, 'guadalcanal')
    const lent = '5th-australian-division'
    Object.assign(taken, { side: 'allies', taken: state.time, garrison: [{ unitId: 'us-1st-marine-division', men: 9000 }, { unitId: lent, men: 5000 }], shipping: { 'attack-transport': 20 } })
    expect(dueToLeave(state, world, taken)).toBe(0)
    dayOfMoves(state, world, 'allies')
    expect(reinforcing(state, 'allies')).toHaveLength(0)
    taken.taken = state.time - 121 * SECONDS_PER_DAY
    dayOfMoves(state, world, 'allies')
    expect(reinforcing(state, 'allies').flatMap(each => each.cargo!.troops.map(troops => troops.unitId))).toEqual([lent])
  })
})

describe('a base being fought for', () => {
  function fight(): SimState {
    const state = war()
    state.taskForces = []
    const unit = Object.keys(world.data.groundUnits).find(id => world.data.groundUnits[id]!.quality === undefined)!
    const base = baseOf(state, 'guadalcanal')
    base.side = 'allies'
    base.garrison = [{ unitId: unit, men: 9000 }]
    base.ashore = { side: 'japan', troops: [{ unitId: unit, men: 2000 }], since: state.time, suppliesTons: 500 }
    state.estimates.japan.garrisons.guadalcanal = { men: 9000, quality: 1, asOf: state.time, from: 'fought' }
    baseOf(state, 'shortland').garrison = []
    state.contests = [{ side: 'japan', base: 'guadalcanal', since: state.time, role: 'attack', staging: 'shortland', runs: true, live: state.time }]
    return state
  }

  it('has men gathered where the runs to it sail from', () => {
    const state = fight()
    for (const base of state.bases) if (base.side === 'japan' && menOf(base.garrison) > 5000) base.shipping[troopship('japan')] = 30
    dayOfMoves(state, world, 'japan')
    const bound = reinforcing(state, 'japan')
    expect(bound.length).toBeGreaterThan(0)
    expect(bound[0]!.mission).toMatchObject({ kind: 'reinforce', base: 'shortland' })
  })

  it('has a relief lie off and land its men, and never enter port', () => {
    const state = fight()
    const unit = baseOf(state, 'guadalcanal').garrison[0]!.unitId
    const transport = state.ships.find(ship => ship.side === 'allies' && ship.base !== undefined && (classOf(world.data, ship.id)?.type === 'destroyer'))!
    delete transport.base
    const force = { id: state.nextId++, side: 'allies' as const, name: 'Relief', position: { ...world.data.bases.guadalcanal!.position }, heading: 0, speedKnots: 0, route: [], formation: 'column' as const, shipIds: [transport.id], outOfFuel: false, staff: true, mission: { kind: 'reinforce' as const, base: 'guadalcanal', home: 'brisbane' }, cargo: { oilTons: 0, suppliesTons: 0, troops: [{ unitId: unit, men: 150 }], capacity: { oilTons: 0, suppliesTons: 30, troops: 150, warshipTroops: 150 } } }
    transport.taskForceId = force.id
    transport.fuelTons = classOf(world.data, transport.id)!.fuel.tons
    state.taskForces.push(force as unknown as SimState['taskForces'][number])
    hourOfMissions(state, world)
    expect(state.taskForces[0]).toMatchObject({ name: 'Relief', landing: { base: 'guadalcanal' } })
    expect(transport.base).toBeUndefined()
  })
})
