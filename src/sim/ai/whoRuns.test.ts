import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { homeKey } from '../air/squadrons.ts'
import { benchState } from '../combat/bench.ts'
import { ensureDamage, modelOf } from '../combat/damage.ts'
import { disabledShips } from '../combat/disabled.ts'
import { applyCommand } from '../command.ts'
import { timeFromGmt } from '../core/clock.ts'
import { capture } from '../land/invasion.ts'
import { newTaskForce } from '../logistics/convoy.ts'
import { decideDryShip } from '../logistics/dryShip.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { awaitsOrders, buildView } from '../view.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { hourOfStaffFuel } from './theatre.ts'

const world = loadWorld()
const at = (state: SimState, id: string): TaskForce => state.taskForces.find(taskForce => taskForce.shipIds.includes(id))!
const airOf = (state: SimState, shipId: string) => state.airOrders.find(order => homeKey(order.home) === homeKey({ shipId }))
let opened: SimState
beforeAll(() => {
  opened = createWar(world, '1941-12-08', 4)
  opened.human = 'allies'
}, 60_000)
const leaveToStaff = (state: SimState, on: boolean): void => {
  expect(applyCommand(state, world, state.human!, { type: 'SetStaff', what: 'operations', on })).toEqual({ ok: true })
}

describe('a force the staff takes', () => {
  let state: SimState
  beforeEach(() => {
    state = structuredClone(opened)
  })

  it('has its aircraft flown by it, with a patrol up within the hour, and has them back with the player\'s next order', () => {
    const enterprise = at(state, 'enterprise')
    expect(enterprise.staff).toBeUndefined()
    // Within the enemy's bombers' reach, by day: the staff keeps fighters over a carrier there.
    const wotje = world.data.bases['wotje']!.position
    enterprise.position = { lat: wotje.lat + 3, lon: wotje.lon }
    enterprise.route = []
    // A war opens with nobody flying the player's carriers' aircraft (the user, 24 December 2026).
    advanceSeconds(state, world, 2 * 3600)
    expect(airOf(state, 'enterprise')?.staff ?? false).toBe(false)
    expect(airOf(state, 'enterprise')?.cap ?? 0).toBe(0)
    enterprise.position = { lat: wotje.lat + 3, lon: wotje.lon }
    leaveToStaff(state, true)
    advanceSeconds(state, world, 2 * 3600)
    expect(enterprise.staff).toBe(true)
    expect(airOf(state, 'enterprise')).toMatchObject({ staff: true })
    expect(airOf(state, 'enterprise')!.cap).toBeGreaterThan(0)
    const cap = airOf(state, 'enterprise')!.cap
    expect(applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: enterprise.id, destination: { lat: 24, lon: -165 } })).toMatchObject({ ok: true })
    expect(enterprise.staff).toBeUndefined()
    // The patrol it kept stays up until the player says otherwise.
    expect(airOf(state, 'enterprise')).toMatchObject({ staff: false, cap })
  }, 60_000)

  it('leaves the other ships of the player\'s as they were', () => {
    const enterprise = at(state, 'enterprise')
    expect(applyCommand(state, world, 'allies', { type: 'SetAirOrders', home: { shipId: 'lexington' }, cap: 4 })).toEqual({ ok: true })
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: enterprise.id, mission: { kind: 'retire', base: 'pearl-harbor' } })).toEqual({ ok: true })
    expect(airOf(state, 'enterprise')).toMatchObject({ staff: true })
    expect(airOf(state, 'lexington')).toMatchObject({ cap: 4 })
    expect(airOf(state, 'lexington')!.staff ?? false).toBe(false)
  })
})

describe('ships parted from a force by the game', () => {
  /** What the staff does with them on the hour, with the fleet left to it or not. */
  function taken(state: SimState, force: TaskForce, on: boolean): boolean {
    state.staff.operations = on
    hourOfStaffFuel(state, world)
    return force.staff === true
  }

  /** A carrier abandoned: she and a destroyer are left behind. */
  function disabled(): { state: SimState; force: TaskForce } {
    const state = benchState(world, 3, timeFromGmt(1942, 10, 27, 0, 0), [{ side: 'japan', name: 'Carriers', position: { lat: -5.2, lon: 155.8 }, heading: 0, speedKnots: 18, ships: ['shokaku', 'zuiho', 'kumano', 'akizuki', 'hatsukaze', 'yukikaze'] }])
    state.bases.push({ id: 'rabaul', side: 'japan', oilTons: 50000, suppliesTons: 50000, shipping: {}, garrison: [] } as unknown as SimState['bases'][number])
    state.human = 'japan'
    ensureDamage(state.ships.find(ship => ship.id === 'zuiho')!, modelOf(world.data, 'zuiho')!.model).abandoned = state.time
    disabledShips(state, world)
    return { state, force: state.taskForces.find(each => each.disabled)! }
  }

  /** A destroyer left to wait for oil. */
  function dry(): { state: SimState; force: TaskForce } {
    const state = benchState(world, 3, timeFromGmt(1942, 10, 27, 0, 0), [{ side: 'japan', name: 'Carriers', position: { lat: -5.2, lon: 155.8 }, heading: 0, speedKnots: 18, ships: ['shokaku', 'akizuki', 'hatsukaze'] }])
    state.human = 'japan'
    const force = state.taskForces[0]!
    force.dryShip = { id: 1, shipId: 'hatsukaze', deadline: state.time + 3600 } as TaskForce['dryShip']
    expect(decideDryShip(state, world, force, 'leave')).toBeUndefined()
    return { state, force: at(state, 'hatsukaze') }
  }

  /** The ships that get away from a port as it falls. */
  function fled(): { state: SimState; force: TaskForce } {
    const state = structuredClone(opened)
    const base = state.bases.find(each => each.id === 'hong-kong')!
    capture(state, world, base, 'japan', [])
    return { state, force: state.taskForces.find(each => each.name === 'Ships from Hong Kong')! }
  }

  it.each([['left by a disabled ship', disabled], ['left to wait for oil', dry], ['got away from a port that fell', fled]] as const)('are the staff\'s where it runs the fleet, and the player\'s otherwise: %s', (_what, make) => {
    const own = make()
    expect(own.force).toBeDefined()
    expect(own.force.staff).toBeUndefined()
    expect(taken(own.state, own.force, false)).toBe(false)
    const staffs = make()
    // Not over the player's head: while a question about a disabled ship stands, the force stays the player's.
    if (staffs.force.disabled) {
      expect(taken(staffs.state, staffs.force, true)).toBe(false)
      staffs.state.time = staffs.force.disabled.deadline
    }
    expect(taken(staffs.state, staffs.force, true)).toBe(true)
  })
})

describe('awaiting orders', () => {
  let state: SimState
  let force: TaskForce
  beforeEach(() => {
    state = structuredClone(opened)
    force = newTaskForce(state, world, 'allies', 'Patrol', { lat: 24, lon: -160 }, 0, state.ships.filter(ship => ship.side === 'allies' && ship.base === 'pearl-harbor').slice(0, 1))
  })

  it('is said of a force of the player\'s with no route, mission or work', () => {
    expect(awaitsOrders(state, force)).toBe(true)
    expect(buildView(state, world, 'allies').taskForces.find(each => each.id === force.id)!.awaitingOrders).toBe(true)
    expect(applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: force.id, destination: { lat: 26, lon: -165 } })).toMatchObject({ ok: true })
    expect(awaitsOrders(state, force)).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'ClearRoute', taskForceId: force.id })).toEqual({ ok: true })
    expect(awaitsOrders(state, force)).toBe(true)
  })

  it('is not said of the staff\'s, the enemy\'s, or one with work in hand', () => {
    expect(awaitsOrders(state, { ...force, staff: true })).toBe(false)
    expect(awaitsOrders(state, { ...force, side: 'japan' })).toBe(false)
    expect(awaitsOrders(state, { ...force, mission: { kind: 'retire', base: 'pearl-harbor' } })).toBe(false)
    expect(awaitsOrders(state, { ...force, awaitingOil: true })).toBe(false)
    expect(awaitsOrders(state, { ...force, takingOff: { base: 'guadalcanal', men: 0 } })).toBe(false)
    // One the staff is about to take is the staff's, and with the fleet run by the player it waits.
    state.staff.operations = true
    expect(awaitsOrders(state, { ...force, opening: true })).toBe(false)
    state.staff.operations = false
    expect(awaitsOrders(state, { ...force, opening: true })).toBe(true)
  })
})
