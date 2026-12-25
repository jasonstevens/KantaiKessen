import { describe, expect, it } from 'vitest'
import { dayOfEstimates } from '../ai/estimate.ts'
import { gunsKnown } from '../combat/shore.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import type { SimState } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { type Position, distanceNmi, interpolate } from '../world/geometry.ts'
import { findRoute } from '../world/pathfinding.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfConvoys } from './convoy.ts'
import { clearOfGuns, dangerAt, dangersOf, isShutOff, safestWay, shippingPracticeFor } from './routing.ts'

const world = loadWorld()
const war = (scenario = '1941-12-08'): SimState => createWar(world, scenario, 6)
const at = (id: string): Position => world.data.bases[id]!.position
const baseOf = (state: SimState, id: string) => state.bases.find(base => base.id === id)!
const refresh = (state: SimState, side: Side): void => void Object.assign(state.estimates[side], dangersOf(state, world, side))

/** The nearest a way comes to a place, in miles. */
function nearest(from: Position, route: readonly Position[], to: Position, every = 20): number {
  let last = from
  let least = Infinity
  for (const point of route) {
    const steps = Math.max(1, Math.ceil(distanceNmi(last, point) / every))
    for (let step = 0; step <= steps; step++) least = Math.min(least, distanceNmi(interpolate(last, point, step / steps), to))
    last = point
  }
  return least
}

/** One base in want, and one kind of ship and stock at the others named: nothing else for the staff to send. */
function want(state: SimState, side: Side, to: string, from: Record<string, number>, classId: string): void {
  for (const base of state.bases) {
    if (base.side !== side) continue
    // The rest want for nothing.
    Object.assign(base, { shipping: {}, suppliesTons: 1e7, oilTons: 1e7 })
  }
  for (const [id, ships] of Object.entries(from)) baseOf(state, id).shipping = { [classId]: ships }
  baseOf(state, to).suppliesTons = 0
  baseOf(state, to).garrison = [{ unitId: 'us-1st-marine-division', men: 15000 }]
}
const cargoShip = Object.keys(world.data.classes).find(id => world.data.classes[id]!.navy === 'unitedStates' && (world.data.classes[id]!.carries?.cargoTons ?? 0) > 5000)!
const convoysFor = (state: SimState, to: string) => state.taskForces.filter(each => each.convoy?.to === to && each.staff)

describe('the danger at a place', () => {
  it('is nothing far from all the side fears, and most by an enemy field', () => {
    const state = war()
    refresh(state, 'allies')
    expect(dangerAt(state, 'allies', { lat: -45, lon: -120 }).all).toBe(0)
    const field = state.estimates.allies.dangers.find(danger => danger.kind === 'field')!
    expect(dangerAt(state, 'allies', field.at).fields).toBeGreaterThanOrEqual(1)
  })

  it('does not change with enemy ships the side has no contact on', () => {
    const state = war()
    refresh(state, 'allies')
    const before = structuredClone(state.estimates.allies.dangers)
    for (const taskForce of state.taskForces) if (taskForce.side === 'japan') taskForce.position = { lat: 21, lon: -157 }
    refresh(state, 'allies')
    expect(state.estimates.allies.dangers).toEqual(before)
  })

  it('has half as much for submarines under the side\'s own aircraft', () => {
    const state = war()
    const place = { lat: -30, lon: -100 }
    state.estimates.allies.dangers = [{ at: place, kind: 'submarine', size: 0.2, reachNmi: 100 }]
    state.estimates.allies.covers = []
    expect(dangerAt(state, 'allies', place).all).toBeCloseTo(0.2)
    state.estimates.allies.covers = [{ lat: -31, lon: -100 }]
    expect(dangerAt(state, 'allies', place).all).toBeCloseTo(0.1)
  })
})

describe('the way a staff sends its shipping', () => {
  it('goes from San Francisco to Brisbane clear of every Japanese field', () => {
    const state = war()
    refresh(state, 'allies')
    const way = safestWay(state, world, 'allies', at('san-francisco'), at('brisbane'))!
    expect(way.refused).toBe(false)
    for (const { at: field } of state.estimates.allies.dangers.filter(danger => danger.kind === 'field')) expect(nearest(at('san-francisco'), way.route, field)).toBeGreaterThan(600)
  })

  it('moves off a place where ships were lost, for a navy that routes by its losses only', () => {
    const state = war()
    for (const side of ['allies', 'japan'] as const) state.estimates[side].dangers = []
    const [from, to] = [at('san-francisco'), at('pearl-harbor')]
    const direct = safestWay(state, world, 'allies', from, to)!
    const middle = interpolate(from, direct.route[0]!, 0.5)
    expect(nearest(from, direct.route, middle)).toBeLessThan(20)
    for (const ship of state.ships.filter(each => each.side === 'allies').slice(0, 5)) ship.sunk = { time: state.time - SECONDS_PER_DAY, position: middle } as typeof ship.sunk
    refresh(state, 'allies')
    state.estimates.allies.dangers = state.estimates.allies.dangers.filter(danger => danger.kind === 'loss')
    expect(safestWay(state, world, 'allies', from, to, false)!.mean).toBe(0)
    expect(safestWay(state, world, 'allies', from, to, true)!.mean).toBeGreaterThan(0)
    // Sixty days on they are forgotten.
    state.time += 61 * SECONDS_PER_DAY
    refresh(state, 'allies')
    expect(state.estimates.allies.dangers.some(danger => danger.kind === 'loss')).toBe(false)
  })

  it('remembers a ship her own side shelled to sink her, but not one the enemy shelled', () => {
    const state = war()
    const ship = state.ships.find(each => each.side === 'allies')!
    const losses = (): number => dangersOf(state, world, 'allies').dangers.filter(danger => danger.kind === 'loss').length
    const before = losses()
    ship.sunk = { time: state.time, position: at('pearl-harbor'), how: 'Scuttled by Hammann' }
    ship.damage = { shellHits: 90, ownHits: { shells: 90, torpedoes: 0 } } as typeof ship.damage
    expect(losses()).toBe(before + 1)
    ship.damage!.shellHits = 91
    expect(losses()).toBe(before)
  })
})

describe('the staff\'s convoys', () => {
  it('are not sourced by a way past the enemy\'s home islands, and are from India', () => {
    const state = war()
    state.taskForces = []
    want(state, 'allies', 'chittagong', { 'puget-sound': 6 }, cargoShip)
    dayOfEstimates(state, world, false)
    dayOfConvoys(state, world)
    expect(convoysFor(state, 'chittagong')).toHaveLength(0)
    // It is too far, which is not the enemy's doing.
    expect(baseOf(state, 'chittagong').shipStopped).toBeUndefined()
    want(state, 'allies', 'chittagong', { colombo: 6, 'puget-sound': 6 }, cargoShip)
    dayOfConvoys(state, world)
    expect(convoysFor(state, 'chittagong').map(each => each.convoy!.from)).toEqual(['colombo'])
  })

  it('have four escorts for six ships on a dangerous way where there are four, by the practice of the navy', () => {
    const state = war()
    state.taskForces = []
    want(state, 'allies', 'pearl-harbor', { 'san-francisco': 6 }, cargoShip)
    baseOf(state, 'pearl-harbor').garrison = [{ unitId: 'us-1st-marine-division', men: 400_000 }]
    dayOfEstimates(state, world, false)
    state.estimates.allies.dangers = [{ at: at('san-francisco'), kind: 'submarine', size: 0.4, reachNmi: 200 }]
    let left = 9
    for (const ship of state.ships) {
      const type = world.data.classes[world.data.ships[ship.id]?.class ?? '']?.type
      if (ship.side !== 'allies' || ship.sunk || ship.laidUp || ship.elsewhere) continue
      if (type === 'destroyer' && left-- > 0) Object.assign(ship, { base: 'san-francisco', fuelTons: 1000 })
      else if (ship.base === 'san-francisco') ship.base = 'puget-sound'
    }
    dayOfConvoys(state, world)
    const [convoy] = convoysFor(state, 'pearl-harbor')
    expect(convoy).toBeDefined()
    expect(convoy!.shipIds.filter(id => world.data.ships[id])).toHaveLength(4)
  })

  it('are guarded as each navy guarded them on the day', () => {
    const early = shippingPracticeFor(world, 'japan', Date.parse('1943-11-14T12:00Z') / 1000)
    const late = shippingPracticeFor(world, 'japan', Date.parse('1943-11-16T00:00Z') / 1000)
    expect([early.escortsMost, early.routesByLosses]).toEqual([1, false])
    expect(late.escortsMost).toBeGreaterThan(early.escortsMost)
    expect(late.routesByLosses).toBe(true)
  })
})

describe('approaches shut off by the enemy\'s airfields', () => {
  it('are told without looking for the ways, and only where every way is refused', () => {
    const state = war()
    dayOfEstimates(state, world)
    let shut = 0
    const ports = ['kobe', 'yokosuka', 'takao', 'palau']
    const ends = ['singora', 'kota-bharu', 'saigon', 'miri', 'guam', 'kwajalein']
    for (const from of ports) {
      for (const to of ends) {
        if (!isShutOff(state, world, 'japan', at(from), at(to))) continue
        shut++
        expect(safestWay(state, world, 'japan', at(from), at(to))?.refused ?? true, `${from} to ${to}`).toBe(true)
      }
    }
    expect(shut).toBeGreaterThan(0)
    expect(isShutOff(state, world, 'japan', at('yokosuka'), at('kwajalein'))).toBe(false)
  })

  it('hold a convoy for a base in want of one, which the base keeps for telling whether it is cut off', () => {
    const state = war()
    state.taskForces = []
    dayOfEstimates(state, world)
    const to = ['singora', 'kota-bharu', 'saigon', 'miri', 'guam'].find(end => isShutOff(state, world, 'japan', at('kobe'), at(end)))!
    want(state, 'japan', to, { kobe: 6 }, 'japanese-transport')
    dayOfConvoys(state, world)
    expect(convoysFor(state, to)).toHaveLength(0)
    expect(baseOf(state, to).shipStopped?.japan).toEqual({ time: state.time, how: 'held' })
  })
})

describe('coast guns by the way', () => {
  /** How near the shortest way comes to a base's guns, and the way taken, with the guns' reach. */
  const past = (state: SimState, side: Side, from: string, to: string, guns: string): { shortest: number; taken: number; reach: number; longer: number } => {
    const straight = findRoute(world.mask, at(from), at(to))!
    const route = clearOfGuns(state, world, side, at(from), straight)
    const long = (way: readonly Position[]): number => way.reduce((sum, point, index) => sum + distanceNmi(way[index - 1] ?? at(from), point), 0)
    const battery = world.data.bases[guns]!.marker ?? at(guns)
    return { shortest: nearest(at(from), straight, battery, 1), taken: nearest(at(from), route, battery, 1), reach: gunsKnown(state, world, baseOf(state, guns)).nmi, longer: long(route) - long(straight) }
  }

  it('are passed out of their reach, on both sides: convoys for Majuro went three miles off Mili', () => {
    const allies = war('1942-06-08')
    allies.time = Date.parse('1944-03-01') / 1000
    for (const id of ['tarawa', 'majuro']) baseOf(allies, id).side = 'allies'
    const mili = past(allies, 'allies', 'tarawa', 'majuro', 'mili')
    expect(mili.shortest).toBeLessThan(mili.reach)
    expect(mili.taken).toBeGreaterThan(mili.reach + 1)
    expect(mili.longer).toBeLessThan(20)
    const japan = war()
    baseOf(japan, 'penang').side = 'japan'
    const singapore = past(japan, 'japan', 'saigon', 'penang', 'singapore')
    expect(singapore.taken).toBeGreaterThan(singapore.reach + 1)
    expect(singapore.longer).toBeLessThan(20)
  })

  it('are nothing to go round where they reach the place itself', () => {
    const state = war('1942-06-08')
    state.time = Date.parse('1944-03-01') / 1000
    const way = findRoute(world.mask, at('tarawa'), at('mili'))!
    expect(clearOfGuns(state, world, 'allies', at('tarawa'), way)).toBe(way)
  })
})
