import { describe, expect, it } from 'vitest'
import { finishRefit } from './refit.ts'
import { benchState } from '../combat/bench.ts'
import { ensureDamage, modelOf } from '../combat/damage.ts'
import { disabledShips } from '../combat/disabled.ts'
import { type Command, applyCommand } from '../command.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { BaseState, ShipState, SimState } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import type { Position } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { hourOfConvoys, joinTaskForces } from './convoy.ts'
import { hourOfDryShips } from './dryShip.ts'
import { hourOfFlotillas } from './flotilla.ts'
import { classOf } from './fuel.ts'
import { capacityOf, hourOfPort, settleCargo } from './supply.ts'

/** What goes with a task force's ships, and what is refused, as forces are divided, joined and brought into port. */

const world = loadWorld()
const T = timeFromGmt(1942, 10, 27)
const AT = { lat: 10, lon: 170 }

const base = (id: string, side: Side): BaseState => ({ id, side, oilTons: 50_000, suppliesTons: 500_000, shipping: {}, garrison: [] })

function war(forces: { name: string; ships: string[]; position?: Position }[], side: Side = 'allies'): SimState {
  const state = benchState(world, 3, T, forces.map(force => ({ side, heading: 0, speedKnots: 12, position: AT, ...force })))
  state.human = side
  for (const ship of state.ships) ship.fuelTons = classOf(world.data, ship.id)!.fuel.tons * 0.6
  return state
}

const shipOf = (state: SimState, id: string): ShipState => state.ships.find(ship => ship.id === id)!
const forceOf = (state: SimState, id: string): TaskForce => state.taskForces.find(force => force.shipIds.includes(id))!
const order = (state: SimState, command: Command) => applyCommand(state, world, state.human!, command)
const abandon = (state: SimState, id: string): void => {
  ensureDamage(shipOf(state, id), modelOf(world.data, id)!.model).abandoned = state.time
}
/** Fills a force's holds with oil. */
function load(state: SimState, force: TaskForce): number {
  const capacity = capacityOf(state, world.data, force)
  force.cargo = { oilTons: capacity.oilTons, suppliesTons: 0, troops: [], capacity }
  return capacity.oilTons
}
function sink(state: SimState, id: string, time = state.time, position: Position = AT): void {
  const ship = shipOf(state, id)
  const force = forceOf(state, id)
  force.shipIds = force.shipIds.filter(each => each !== id)
  delete ship.taskForceId
  ship.sunk = { time, position, how: 'Sunk' }
}
const fight = (state: SimState): void => {
  state.engagements.push({ id: state.nextId++, taskForceIds: [state.taskForces[0]!.id], opened: state.time, at: AT, lastFire: state.time })
}

describe('cargo', () => {
  it('that went down with a ship stays down when the force is divided before it is settled', () => {
    const state = war([{ name: 'Oilers', ships: ['ashtabula', 'aucilla', 'brazos'] }])
    const force = state.taskForces[0]!
    load(state, force)
    sink(state, 'ashtabula')
    const afloat = capacityOf(state, world.data, force).oilTons
    expect(order(state, { type: 'DetachShips', taskForceId: force.id, shipIds: ['aucilla'], name: 'Detached' })).toEqual({ ok: true })
    for (const each of state.taskForces) expect(each.cargo!.oilTons).toBeCloseTo(capacityOf(state, world.data, each).oilTons, 3)
    expect(state.taskForces.reduce((sum, each) => sum + each.cargo!.oilTons, 0)).toBeCloseTo(afloat, 3)
  })

  it('that went down with a ship stays down when her force joins another', () => {
    const state = war([{ name: 'A', ships: ['ashtabula', 'aucilla'] }, { name: 'B', ships: ['brazos'] }])
    const [a, b] = state.taskForces as [TaskForce, TaskForce]
    load(state, a)
    load(state, b)
    sink(state, 'ashtabula')
    expect(order(state, { type: 'JoinTaskForce', taskForceId: a.id, intoId: b.id })).toEqual({ ok: true })
    settleCargo(state, world.data, b)
    expect(b.cargo!.oilTons).toBeCloseTo(capacityOf(state, world.data, b).oilTons, 3)
  })

  it('goes with a ship called from another force to tow a disabled one, and so do her craft', () => {
    const state = war([{ name: 'A', ships: ['san-francisco', 'fletcher'] }, { name: 'Oiler', ships: ['ashtabula'], position: { lat: 10.2, lon: 170 } }])
    const [force, oiler] = state.taskForces as [TaskForce, TaskForce]
    const tons = load(state, oiler)
    state.flotillas.push({ id: 900, side: 'allies', name: 'Boats', craft: 'elco-pt-boat', count: 4, taskForceId: oiler.id })
    abandon(state, 'san-francisco')
    disabledShips(state, world)
    expect(order(state, { type: 'DecideDisabledShip', taskForceId: force.id, decisionId: force.disabled!.id, choice: 'tow' })).toEqual({ ok: true })
    expect(state.taskForces).toEqual([force])
    expect(force.cargo?.oilTons).toBeCloseTo(tons, 3)
    expect(state.flotillas[0]!.taskForceId).toBe(force.id)
    expect(force.tows).toMatchObject([{ shipId: 'san-francisco', byId: 'ashtabula' }])
  })

  it('is shared with the force a towing ship leaves', () => {
    const state = war([{ name: 'A', ships: ['san-francisco', 'fletcher'] }, { name: 'Oilers', ships: ['ashtabula', 'aucilla'], position: { lat: 10.2, lon: 170 } }])
    const [force, oilers] = state.taskForces as [TaskForce, TaskForce]
    const tons = load(state, oilers)
    abandon(state, 'san-francisco')
    disabledShips(state, world)
    expect(order(state, { type: 'DecideDisabledShip', taskForceId: force.id, decisionId: force.disabled!.id, choice: 'tow' })).toEqual({ ok: true })
    expect(state.taskForces).toHaveLength(2)
    expect(force.cargo!.oilTons).toBeGreaterThan(0)
    expect(force.cargo!.oilTons + oilers.cargo!.oilTons).toBeCloseTo(tons, 3)
  })
})

describe('a force lying by a disabled ship', () => {
  it('is not sent on by its convoy\'s orders', () => {
    const state = war([{ name: 'Convoy', ships: ['akebono-maru', 'akatsuki'] }], 'japan')
    const force = state.taskForces[0]!
    state.bases.push(base('truk', 'japan'), base('yokosuka', 'japan'))
    force.convoy = { from: 'truk', to: 'yokosuka', returnSpeed: 12 } as NonNullable<TaskForce['convoy']>
    abandon(state, 'akebono-maru')
    disabledShips(state, world)
    expect(force.disabled?.shipId).toBe('akebono-maru')
    hourOfConvoys(state, world)
    expect(force.route).toEqual([])
  })

  it('is refused a rendezvous, and so is another with it', () => {
    const state = war([{ name: 'A', ships: ['san-francisco', 'fletcher'] }, { name: 'Oiler', ships: ['ashtabula'], position: { lat: 12, lon: 170 } }, { name: 'C', ships: ['portland'], position: { lat: 12, lon: 171 } }])
    const [force, oiler, third] = state.taskForces as [TaskForce, TaskForce, TaskForce]
    load(state, oiler)
    abandon(state, 'san-francisco')
    disabledShips(state, world)
    expect(order(state, { type: 'Rendezvous', taskForceId: force.id, withId: oiler.id })).toMatchObject({ ok: false, reason: expect.stringContaining('disabled') })
    expect(order(state, { type: 'Rendezvous', taskForceId: third.id, withId: force.id })).toMatchObject({ ok: false })
    expect(force.route).toEqual([])
  })

  it('neither joins another nor is joined, so a ship ordered sunk is sunk', () => {
    const state = war([{ name: 'A', ships: ['san-francisco', 'fletcher'] }, { name: 'B', ships: ['portland'] }])
    const [a, b] = state.taskForces as [TaskForce, TaskForce]
    abandon(state, 'san-francisco')
    disabledShips(state, world)
    expect(order(state, { type: 'DecideDisabledShip', taskForceId: a.id, decisionId: a.disabled!.id, choice: 'scuttle' })).toEqual({ ok: true })
    for (const [from, into] of [[a, b], [b, a]] as const) expect(order(state, { type: 'JoinTaskForce', taskForceId: from.id, intoId: into.id })).toMatchObject({ ok: false, reason: expect.stringContaining('disabled ship') })
    expect(a.disabled?.scuttleAt).toBeDefined()
  })
})

describe('a tow', () => {
  const towing = (): SimState => {
    const state = war([{ name: 'A', ships: ['san-francisco', 'fletcher', 'obannon'] }, { name: 'B', ships: ['portland'] }])
    shipOf(state, 'fletcher').fuelTons = 0
    state.taskForces[0]!.tows = [{ shipId: 'fletcher', byId: 'san-francisco', speedKnots: 8 }]
    state.taskForces[0]!.speedKnots = 8
    return state
  }

  it('goes over with the two ships as their force joins another, which steams on at the tow\'s speed', () => {
    const state = towing()
    const [a, b] = state.taskForces as [TaskForce, TaskForce]
    b.speedKnots = 20
    expect(order(state, { type: 'JoinTaskForce', taskForceId: a.id, intoId: b.id })).toEqual({ ok: true })
    expect(b.tows).toHaveLength(1)
    expect(b.outOfFuel).toBe(false)
    expect(b.speedKnots).toBeLessThanOrEqual(8)
  })

  it('does not stop the force when another ship is detached', () => {
    const state = towing()
    const force = state.taskForces[0]!
    expect(order(state, { type: 'DetachShips', taskForceId: force.id, shipIds: ['obannon'], name: 'Detached' })).toEqual({ ok: true })
    expect(force.tows).toHaveLength(1)
    expect(force.outOfFuel).toBe(false)
  })

  it('goes with the two ships when they are detached together, and is cast off when they are parted', () => {
    const together = towing()
    order(together, { type: 'DetachShips', taskForceId: together.taskForces[0]!.id, shipIds: ['san-francisco', 'fletcher'], name: 'Detached' })
    expect(forceOf(together, 'fletcher').tows).toHaveLength(1)
    expect(forceOf(together, 'fletcher').outOfFuel).toBe(false)
    expect(forceOf(together, 'obannon').tows).toBeUndefined()
    const parted = towing()
    order(parted, { type: 'DetachShips', taskForceId: parted.taskForces[0]!.id, shipIds: ['fletcher'], name: 'Detached' })
    expect(forceOf(parted, 'fletcher').outOfFuel).toBe(true)
    expect(forceOf(parted, 'obannon').tows).toBeUndefined()
  })
})

describe('a question about a ship that has left', () => {
  it('running dry is dropped, and she stays in one force', () => {
    const state = war([{ name: 'A', ships: ['san-francisco', 'portland', 'fletcher', 'obannon'] }])
    const force = state.taskForces[0]!
    shipOf(state, 'fletcher').fuelTons = 0
    hourOfDryShips(state, world)
    const question = force.dryShip!
    expect(question.shipId).toBe('fletcher')
    order(state, { type: 'DetachShips', taskForceId: force.id, shipIds: ['fletcher'], name: 'Detached' })
    for (const choice of ['leave', 'tow'] as const) {
      // As it would be if the question had outlived her leaving some other way.
      force.dryShip = { ...question }
      expect(order(state, { type: 'DecideDryShip', taskForceId: force.id, decisionId: question.id, choice })).toMatchObject({ ok: false, reason: expect.stringContaining('no longer with') })
      expect(force.dryShip).toBeUndefined()
    }
    expect(state.taskForces.filter(each => each.shipIds.includes('fletcher'))).toHaveLength(1)
  })

  it('disabled goes with her', () => {
    const state = war([{ name: 'A', ships: ['san-francisco', 'fletcher'] }])
    const force = state.taskForces[0]!
    abandon(state, 'san-francisco')
    disabledShips(state, world)
    const { id } = force.disabled!
    order(state, { type: 'DetachShips', taskForceId: force.id, shipIds: ['san-francisco'], name: 'Detached' })
    expect(force.disabled).toBeUndefined()
    expect(forceOf(state, 'san-francisco').disabled?.id).toBe(id)
  })
})

describe('in battle', () => {
  it('a force neither enters port nor joins another, and is told why', () => {
    const state = war([{ name: 'A', ships: ['fletcher'] }, { name: 'B', ships: ['portland'] }])
    const [a, b] = state.taskForces as [TaskForce, TaskForce]
    state.bases.push(base('pearl-harbor', 'allies'))
    a.position = { ...world.data.bases['pearl-harbor']!.position }
    b.position = { ...a.position }
    fight(state)
    expect(order(state, { type: 'EnterPort', taskForceId: a.id, base: 'pearl-harbor' })).toMatchObject({ ok: false, reason: expect.stringContaining('in battle') })
    expect(order(state, { type: 'JoinTaskForce', taskForceId: b.id, intoId: a.id })).toMatchObject({ ok: false, reason: expect.stringContaining('in battle') })
    state.engagements = []
    expect(order(state, { type: 'EnterPort', taskForceId: a.id, base: 'pearl-harbor' })).toEqual({ ok: true })
  })
})

describe('port', () => {
  const EMPTY = { rounds: [1, 1, 1, 1, 1], secondaryRounds: [3], starShells: 0, tubes: [0, 0], reloads: [0, 0], firedSides: ['port'] } as unknown as Partial<ShipState>
  const lying = (left: Partial<ShipState>): { state: SimState; ship: ShipState } => {
    const state = war([{ name: 'A', ships: ['fletcher'] }])
    const ship = state.ships[0]!
    state.taskForces = []
    state.bases.push(base('pearl-harbor', 'allies'))
    delete ship.taskForceId
    ship.base = 'pearl-harbor'
    Object.assign(ship, structuredClone(left))
    return { state, ship }
  }
  const spent = (ship: ShipState) => [ship.rounds, ship.secondaryRounds, ship.starShells, ship.tubes, ship.reloads, ship.firedSides].filter(left => left !== undefined)

  it('fills every magazine and tube, and frees the side last fired', () => {
    const { state, ship } = lying(EMPTY)
    hourOfPort(state, world.data)
    expect(spent(ship)).toEqual([])
  })

  it('charges stores for secondary guns and star shell alone, as for the rest', () => {
    const cost = (left: Partial<ShipState>): number => {
      const { state } = lying(left)
      const before = state.bases[0]!.suppliesTons
      hourOfPort(state, world.data)
      return before - state.bases[0]!.suppliesTons
    }
    const none = cost({})
    const all = cost(EMPTY)
    expect(all).toBeGreaterThan(none)
    expect(cost({ secondaryRounds: [3] })).toBeCloseTo(all, 6)
    expect(cost({ starShells: 0 })).toBeCloseTo(all, 6)
  })

  it('leaves a ship refitted with every magazine full', () => {
    const { state, ship } = lying(EMPTY)
    ship.refitting = { until: state.time, class: world.data.ships[ship.id]!.class } as unknown as NonNullable<ShipState['refitting']>
    finishRefit(state, world, ship)
    expect(spent(ship)).toEqual([])
  })
})

describe('orders that make no sense', () => {
  it('naming the same troops twice, or the same squadron, are refused', () => {
    const state = war([{ name: 'A', ships: ['fletcher'] }])
    const at = base('pearl-harbor', 'allies')
    const unit = Object.entries(world.data.groundUnits)[0]![0]
    at.garrison = [{ unitId: unit, men: 100 }]
    state.bases.push(at)
    const ship = state.ships[0]!
    state.taskForces = []
    delete ship.taskForceId
    ship.base = at.id
    expect(order(state, { type: 'FormTaskForce', base: at.id, shipIds: [ship.id], name: 'A', loading: { units: [unit, unit] } })).toMatchObject({ ok: false, reason: expect.stringContaining('twice') })
    const part = { squadronId: 1, count: 1 }
    expect(order(state, { type: 'OrderBaseAttack', squadrons: [part, part], baseId: at.id, what: 'airfield' })).toMatchObject({ ok: false, reason: expect.stringContaining('twice') })
  })
})

describe('a submarine patrol', () => {
  it('ends the rendezvous its force was making for', () => {
    const state = war([{ name: 'Boat', ships: ['gato'] }, { name: 'Oiler', ships: ['ashtabula'], position: { lat: 12, lon: 170 } }])
    const [boat, oiler] = state.taskForces as [TaskForce, TaskForce]
    boat.submerged = false
    boat.rendezvous = { at: { lat: 11, lon: 170 }, withId: oiler.id, role: 'take', phase: 'closing', since: T, previous: { speedKnots: 10 } }
    expect(order(state, { type: 'SetPatrol', taskForceId: boat.id, patrol: { centre: { lat: 14, lon: 170 }, radiusNmi: 60, targets: 'warships' } })).toEqual({ ok: true })
    expect(boat.rendezvous).toBeUndefined()
    expect(boat.patrol).toBeDefined()
  })
})

describe('the craft of a force that is lost', () => {
  it('go on from where its last ship to sink went down, whatever the order of the list', () => {
    const state = war([{ name: 'A', ships: ['fletcher', 'obannon'] }])
    const force = state.taskForces[0]!
    const [last, first] = ['pearl-harbor', 'midway'].map(id => world.data.bases[id]!.position) as [Position, Position]
    state.bases.push(base('midway', 'allies'), base('pearl-harbor', 'allies'))
    sink(state, 'fletcher', T - 60, last)
    sink(state, 'obannon', T - 86_400, first)
    state.taskForces = []
    state.flotillas.push({ id: 900, side: 'allies', name: 'Boats', craft: 'elco-pt-boat', count: 4, taskForceId: force.id })
    hourOfFlotillas(state, world)
    expect(state.flotillas[0]!.base).toBe('pearl-harbor')
  })
})

describe('two forces joining', () => {
  it('by the staff\'s doing leave nobody counted twice', () => {
    const state = war([{ name: 'A', ships: ['fletcher'] }, { name: 'B', ships: ['portland'] }])
    const [a, b] = state.taskForces as [TaskForce, TaskForce]
    joinTaskForces(state, world, a, b)
    expect(state.taskForces).toEqual([b])
    expect([...b.shipIds].sort()).toEqual(['fletcher', 'portland'])
  })
})
