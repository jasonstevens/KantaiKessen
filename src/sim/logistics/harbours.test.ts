import { describe, expect, it } from 'vitest'
import type { BaseState, SimState } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfConvoys, formTaskForce, hourOfConvoys, hourOfUnloading } from './convoy.ts'
import { isHarbour, planHarbours } from './harbours.ts'
import { shippingPracticeFor } from './routing.ts'
import { keptFor } from './supply.ts'
import { countInPort, lieInPort, loadOf, merchantsLying, nameInPort, readyAgain } from './turning.ts'

const world = loadWorld()
const opening = createWar(world, '1941-12-08', 1)
const DAY = 86_400
const baseOf = (state: SimState, id: string): BaseState => state.bases.find(base => base.id === id)!
const war = (): SimState => structuredClone(opening)
const FREIGHTER = 'japanese-freighter'
const LIGHTER_RATE = 400

/** A convoy of the staff's just come to a port, with stores aboard. */
function arrived(state: SimState, to: string, ships: number, suppliesTons: number, from = 'kobe', side: Side = 'japan', classId = FREIGHTER): TaskForce {
  const source = baseOf(state, from)
  source.shipping[classId] = ships
  source.suppliesTons = suppliesTons + 1
  const convoy = formTaskForce(state, world, side, from, [], 'Test convoy', { merchants: { [classId]: ships }, suppliesTons })
  if (typeof convoy === 'string') throw new Error(convoy)
  convoy.convoy = { from, to }
  convoy.position = { ...world.data.bases[to]!.position }
  convoy.route = []
  return convoy
}
const empty = (base: BaseState): void => {
  base.shipping = {}
  base.suppliesTons = 0
}

describe('forward harbours', () => {
  it('bases ships where the bases round it are supplied from, by their runs and not by its size', () => {
    const state = war()
    for (const side of ['allies', 'japan'] as const) {
      planHarbours(state, world, side)
      const based = state.bases.filter(base => base.side === side && base.based)
      expect(based.length).toBeGreaterThan(0)
      for (const base of based) {
        expect(isHarbour(world, base, state.time)).toBe(true)
        expect(world.data.bases[base.id]!.home).toBeUndefined()
        expect(base.based!.keep).toBeLessThanOrEqual(base.based!.ships)
      }
    }
    // With nobody on the islands there is nothing to carry to them.
    for (const base of state.bases) base.garrison = []
    state.squadrons = []
    planHarbours(state, world, 'japan')
    expect(state.bases.some(base => base.side === 'japan' && base.based)).toBe(false)
  })

  it('wants more ships for bases further off, and keeps the half of their stores they will ask for', () => {
    const state = war()
    state.squadrons = []
    for (const base of state.bases) if (base.id !== 'kwajalein') base.garrison = []
    const wake = state.bases.filter(base => base.side === 'japan' && !isHarbour(world, base, state.time))
    const [one] = wake
    one!.garrison = [{ unitId: Object.keys(world.data.groundUnits)[0]!, men: 5000 }]
    planHarbours(state, world, 'japan')
    const hub = state.bases.find(base => base.side === 'japan' && base.based)!
    expect(hub.based!.tons).toBeCloseTo(keptFor(state, world.data, one!) / 2)
    expect(hub.based!.ships).toBeGreaterThanOrEqual(1)
  })

  it('sends ships to a harbour that is short of them', () => {
    const state = war()
    dayOfConvoys(state, world)
    const sent = state.taskForces.filter(taskForce => taskForce.convoy && !taskForce.convoy.trade && baseOf(state, taskForce.convoy.to).based)
    expect(sent.length).toBeGreaterThan(0)
  })
})

describe('ships in a harbour', () => {
  it('lie inside until they are unloaded, no faster than each can be worked, and then sail home', () => {
    const state = war()
    const truk = baseOf(state, 'truk')
    empty(truk)
    const convoy = arrived(state, 'truk', 2, 9600)
    hourOfConvoys(state, world)
    expect(state.taskForces).not.toContain(convoy)
    expect(truk.visiting).toMatchObject([{ classId: FREIGHTER, count: 2, suppliesTons: 9600, home: 'kobe' }])
    expect(merchantsLying(state, world, truk).cargoShip).toBe(2)
    // Two ships at 800 tons a day each.
    for (let hour = 0; hour < 5 * 24; hour++) hourOfUnloading(state, world)
    expect(truk.visiting![0]!.suppliesTons).toBeCloseTo(9600 - 5 * 1600)
    for (let hour = 0; hour < 25; hour++) hourOfUnloading(state, world)
    expect(truk.suppliesTons).toBeCloseTo(9600)
    truk.based = { ships: 0, keep: 0, tons: 0 }
    dayOfConvoys(state, world)
    const home = state.taskForces.find(taskForce => taskForce.convoy?.back && taskForce.convoy.to === 'truk')!
    expect(home.convoy).toEqual({ from: 'kobe', to: 'truk', back: true })
    expect(truk.visiting).toBeUndefined()
  })

  it('wait for one another where the port works fewer than there are', () => {
    const state = war()
    const rabaul = baseOf(state, 'guam')
    rabaul.side = 'japan'
    delete rabaul.ashore
    empty(rabaul)
    for (const other of state.bases) if (other.id !== 'guam') delete other.visiting
    arrived(state, 'guam', 3, 15_000)
    arrived(state, 'guam', 20, 60_000)
    hourOfConvoys(state, world)
    expect(rabaul.visiting).toHaveLength(2)
    const { tonsPerDay } = world.data.bases.guam!.unloading
    for (let hour = 0; hour < 24; hour++) hourOfUnloading(state, world)
    expect(rabaul.suppliesTons).toBeLessThanOrEqual(tonsPerDay + 1)
    expect(15_000 - rabaul.visiting![0]!.suppliesTons).toBeGreaterThanOrEqual(Math.min(tonsPerDay, 3 * LIGHTER_RATE) - 1)
  })

  it('stay where the harbour is short of ships, and lie in port after each run from it', () => {
    const state = war()
    const truk = baseOf(state, 'truk')
    empty(truk)
    truk.based = { ships: 2, keep: 2, tons: 0 }
    arrived(state, 'truk', 3, 300)
    hourOfConvoys(state, world)
    for (let hour = 0; hour < 24; hour++) hourOfUnloading(state, world)
    expect(truk.shipping[FREIGHTER]).toBe(2)
    expect(truk.visiting).toMatchObject([{ count: 1, suppliesTons: 0 }])
    // One comes back from a run.
    const run = arrived(state, 'truk', 1, 10, 'truk')
    run.convoy = { from: 'truk', to: 'wotje', back: true }
    delete run.cargo
    hourOfConvoys(state, world)
    expect(truk.turning).toMatchObject([{ classId: FREIGHTER, count: 1, forces: true }])
    state.time += 18 * DAY
    readyAgain(state)
    expect(truk.shipping[FREIGHTER]).toBe(1)
  })

  it('take home what there is no room for', () => {
    const state = war()
    const truk = baseOf(state, 'truk')
    empty(truk)
    arrived(state, 'truk', 1, 5000)
    hourOfConvoys(state, world)
    truk.suppliesTons = 1e6
    hourOfUnloading(state, world)
    dayOfConvoys(state, world)
    expect(state.taskForces.find(taskForce => taskForce.convoy?.back && taskForce.convoy.to === 'truk')?.cargo?.suppliesTons).toBeCloseTo(5000)
  })

  it('are there for a raid to hit with what is still aboard, and go on unloading if they are not', () => {
    const state = war()
    const truk = baseOf(state, 'truk')
    empty(truk)
    delete truk.turning
    arrived(state, 'truk', 4, 8000)
    hourOfConvoys(state, world)
    nameInPort(state, world, truk, 2)
    const named = state.ships.filter(ship => ship.base === 'truk' && ship.hold)
    expect(named.map(ship => ship.hold!.suppliesTons)).toEqual([2000, 2000])
    expect(truk.visiting).toMatchObject([{ count: 2, suppliesTons: 4000 }])
    named[0]!.sunk = { time: state.time, position: { ...world.data.bases.truk!.position }, how: 'Burnt out at Truk' }
    countInPort(state)
    expect(truk.visiting).toMatchObject([{ count: 3, suppliesTons: 6000 }])
  })
})

describe('a harbour that has become too dangerous', () => {
  it('has its ships called back, and is left for a month after the danger is past', () => {
    const state = war()
    const truk = baseOf(state, 'truk')
    truk.shipping = { [FREIGHTER]: 3 }
    truk.rear = 'kobe'
    delete truk.turning
    delete truk.visiting
    lieInPort(state, world, truk, FREIGHTER, true)
    const at = { ...world.data.bases.truk!.position }
    const { dangers } = state.estimates.japan
    dangers.push(...[1, 2, 3, 4].map(() => ({ at, kind: 'loss' as const, size: 0.3, reachNmi: 150 })))
    planHarbours(state, world, 'japan')
    expect(truk.shunned).toBeUndefined()
    dangers.push({ at, kind: 'loss', size: 0.3, reachNmi: 150 })
    dayOfConvoys(state, world)
    expect(truk.shunned).toBe(state.time)
    expect(truk.based).toBeUndefined()
    expect(merchantsLying(state, world, truk).cargoShip ?? 0).toBeLessThanOrEqual(Math.max(0, 4 - shippingPracticeFor(world, 'japan', state.time).shipsPerSailing.most))
    // A convoy still brings its own men their stores, and lies off.
    const convoy = arrived(state, 'truk', 1, 1000)
    truk.suppliesTons = 0
    hourOfConvoys(state, world)
    expect(convoy.unloading).toEqual({ base: 'truk' })
    state.estimates.japan.dangers = []
    state.time += 31 * DAY
    planHarbours(state, world, 'japan')
    expect(truk.shunned).toBeUndefined()
  })
})

it('leaves the ships to a player who runs their own convoys', () => {
  const state = war()
  state.human = 'japan'
  state.staff.convoys = false
  const truk = baseOf(state, 'truk')
  empty(truk)
  truk.visiting = [{ classId: FREIGHTER, count: 2, oilTons: 0, suppliesTons: 0, home: 'kobe', since: state.time }]
  dayOfConvoys(state, world)
  expect(truk.shipping[FREIGHTER]).toBe(2)
  expect(truk.visiting).toBeUndefined()
  expect(loadOf(world.data.classes[FREIGHTER], 'supplies')).toBeGreaterThan(0)
})
