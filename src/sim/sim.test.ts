import { describe, expect, it } from 'vitest'
import { ALONGSIDE_NMI, applyCommand } from './command.ts'
import { nextRandom } from './core/random.ts'
import { PORT_FUELLING_TONS_PER_HOUR, burnTonsPerHour, classOf, rangeNmi, shipsById } from './logistics/fuel.ts'
import type { SimState } from './state.ts'
import { THEATRE_TICK_SECONDS, advanceSeconds } from './step.ts'
import { SIDES, type Side, type TaskForce } from './unit/taskForce.ts'
import { distanceNmi } from './world/geometry.ts'
import { isLand } from './world/landMask.ts'
import { loadWorld } from './world/testWorld.ts'
import { buildView } from './view.ts'
import { createWar } from './war/scenario.ts'

const world = loadWorld()
const SCENARIO = '1941-12-08'
const TICKS_PER_HOUR = 3600 / THEATRE_TICK_SECONDS

/** Runs a war on by so many theatre ticks of its time: an air attack at sea anywhere steps it by the second for a while. */
const advance = (state: SimState, of: typeof world, ticks: number): void => advanceSeconds(state, of, ticks * THEATRE_TICK_SECONDS)

/** Where each side's test force forms and is sent: a few days' steaming, well within any cruiser's fuel. */
const VOYAGES: Record<Side, { base: string; to: { lat: number; lon: number } }> = {
  allies: { base: 'sydney', to: { lat: -15, lon: 155 } },
  japan: { base: 'truk', to: { lat: -2, lon: 150 } },
}

/** A side's ships lying at a base and able to sail. */
function ableAt(state: SimState, side: Side, base: string): string[] {
  return state.ships.filter(ship => ship.side === side && ship.base === base && !ship.laidUp).map(ship => ship.id)
}

/** Forms a side's test force from every able ship at its base. */
function form(state: SimState, side: Side, name = 'Test force'): TaskForce {
  const { base } = VOYAGES[side]
  expect(applyCommand(state, world, side, { type: 'FormTaskForce', base, shipIds: ableAt(state, side, base), name })).toEqual({ ok: true })
  return state.taskForces.at(-1)!
}

/** A war in which each side forms its test force, sends it off ten ticks later, and slows it at tick 500. */
function play(seed: number, ticks: number): SimState {
  const state = createWar(world, SCENARIO, seed)
  const forces = SIDES.map(side => ({ side, taskForce: form(state, side) }))
  advance(state, world, 10)
  for (const { side, taskForce } of forces) {
    expect(applyCommand(state, world, side, { type: 'SetRoute', taskForceId: taskForce.id, destination: VOYAGES[side].to })).toEqual({ ok: true })
  }
  advance(state, world, 490)
  for (const { side, taskForce } of forces) {
    expect(applyCommand(state, world, side, { type: 'SetSpeed', taskForceId: taskForce.id, knots: 10 })).toEqual({ ok: true })
  }
  advance(state, world, ticks - 500)
  return state
}

/** Every ship is in exactly one place, and every task force's ships say they are in it. */
function expectShipsInOnePlace(state: SimState): void {
  for (const ship of state.ships) {
    expect([ship.taskForceId !== undefined, ship.base !== undefined, ship.elsewhere !== undefined].filter(Boolean)).toHaveLength(1)
  }
  const ships = shipsById(state)
  for (const taskForce of state.taskForces) {
    expect(taskForce.shipIds.length).toBeGreaterThan(0)
    for (const id of taskForce.shipIds) expect(ships.get(id)!.taskForceId).toBe(taskForce.id)
  }
  const inForces = state.taskForces.flatMap(taskForce => taskForce.shipIds)
  expect(inForces.sort()).toEqual(state.ships.filter(ship => ship.taskForceId !== undefined).map(ship => ship.id).sort())
}

describe('the simulation', () => {
  it('gives the same state from the same seed and commands', () => {
    expect(JSON.stringify(play(7, 5000))).toBe(JSON.stringify(play(7, 5000)))
  }, 120_000)

  it('advances the clock a theatre tick at a time', () => {
    const state = play(7, 600)
    expect(state.time).toBe(state.startTime + 600 * THEATRE_TICK_SECONDS)
  })

  it('sails task forces at their speed and never over land', () => {
    const state = createWar(world, SCENARIO, 1)
    const taskForce = form(state, 'japan')
    applyCommand(state, world, 'japan', { type: 'SetRoute', taskForceId: taskForce.id, destination: VOYAGES.japan.to })
    const speed = taskForce.speedKnots
    let sailed = 0
    for (let tickCount = 0; tickCount < 60 * 24 * 20 && taskForce.route.length > 0; tickCount++) {
      const before = { ...taskForce.position }
      advance(state, world, 1)
      sailed += distanceNmi(before, taskForce.position)
      expect(isLand(world.mask, taskForce.position.lat, taskForce.position.lon)).toBe(false)
      expect(distanceNmi(before, taskForce.position)).toBeLessThanOrEqual(speed / 60 + 1e-6)
    }
    expect(taskForce.route).toHaveLength(0)
    expect(taskForce.position.lat).toBeCloseTo(VOYAGES.japan.to.lat, 6)
    expect(sailed).toBeCloseTo(((state.time - state.startTime) / 3600) * speed, -1)
  })

  it('refuses what a side may not do', () => {
    const state = createWar(world, SCENARIO, 1)
    const taskForce = form(state, 'allies')
    const refused = (side: Side, command: Parameters<typeof applyCommand>[3]): void => {
      const before = JSON.stringify(state)
      expect(applyCommand(state, world, side, command).ok).toBe(false)
      expect(JSON.stringify(state)).toBe(before)
    }
    const laidUp = state.ships.find(ship => ship.side === 'allies' && ship.laidUp && ship.base)!
    const enemy = state.ships.find(ship => ship.side === 'japan' && ship.base && !ship.laidUp)!
    refused('japan', { type: 'SetSpeed', taskForceId: taskForce.id, knots: 5 })
    refused('allies', { type: 'SetRoute', taskForceId: taskForce.id, destination: { lat: -25, lon: 135 } })
    refused('allies', { type: 'SetSpeed', taskForceId: taskForce.id, knots: 60 })
    refused('allies', { type: 'FormTaskForce', base: laidUp.base!, shipIds: [laidUp.id], name: 'Wrecks' })
    refused('allies', { type: 'FormTaskForce', base: enemy.base!, shipIds: [enemy.id], name: 'Prizes' })
    refused('japan', { type: 'FormTaskForce', base: enemy.base!, shipIds: [enemy.id], name: ' ' })
    refused('japan', { type: 'FormTaskForce', base: enemy.base!, shipIds: [], name: 'Nobody' })
    refused('allies', { type: 'DetachShips', taskForceId: taskForce.id, shipIds: [...taskForce.shipIds], name: 'Everyone' })
    refused('allies', { type: 'EnterPort', taskForceId: taskForce.id, base: enemy.base! })
    // Out at sea, too far from its base to enter it or from another force to join it.
    applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: taskForce.id, destination: VOYAGES.allies.to })
    advance(state, world, 10 * TICKS_PER_HOUR)
    const other = state.taskForces.find(candidate => candidate.side === 'allies' && candidate !== taskForce)!
    expect(distanceNmi(taskForce.position, other.position)).toBeGreaterThan(ALONGSIDE_NMI)
    refused('allies', { type: 'EnterPort', taskForceId: taskForce.id, base: VOYAGES.allies.base })
    refused('allies', { type: 'JoinTaskForce', taskForceId: taskForce.id, intoId: other.id })
  })

  it('forms, divides, joins and docks task forces, with every ship always in one place', () => {
    const state = createWar(world, SCENARIO, 1)
    const { base } = VOYAGES.allies
    const able = ableAt(state, 'allies', base)
    expect(able.length).toBeGreaterThan(1)
    const forces = state.taskForces.length
    const taskForce = form(state, 'allies')
    expect(taskForce.shipIds).toEqual(able)
    expect(taskForce.position).toEqual(world.data.bases[base]!.position)
    expectShipsInOnePlace(state)

    expect(applyCommand(state, world, 'allies', { type: 'DetachShips', taskForceId: taskForce.id, shipIds: [able[0]!], name: 'Detached' })).toEqual({ ok: true })
    const detached = state.taskForces.at(-1)!
    expect(detached.shipIds).toEqual([able[0]])
    expect(taskForce.shipIds).toEqual(able.slice(1))
    expect(detached.position).toEqual(taskForce.position)
    expectShipsInOnePlace(state)
    // The side is shown what the force can do where it lies: enter the base, or join the force beside it.
    const shown = buildView(state, world, 'allies').taskForces.find(candidate => candidate.id === detached.id)!
    expect(shown.atBase).toBe(base)
    expect(shown.alongside).toEqual([taskForce.id])
    expect(buildView(state, world, 'allies').taskForces.filter(candidate => candidate.atBase === undefined && candidate.alongside.length === 0).length).toBeGreaterThan(0)

    expect(applyCommand(state, world, 'allies', { type: 'JoinTaskForce', taskForceId: detached.id, intoId: taskForce.id })).toEqual({ ok: true })
    expect([...taskForce.shipIds].sort()).toEqual([...able].sort())
    expect(state.taskForces).toHaveLength(forces + 1)
    expectShipsInOnePlace(state)

    expect(applyCommand(state, world, 'allies', { type: 'EnterPort', taskForceId: taskForce.id, base })).toEqual({ ok: true })
    expect(state.taskForces).toHaveLength(forces)
    expect(ableAt(state, 'allies', base).sort()).toEqual([...able].sort())
    expectShipsInOnePlace(state)
  })

  it('makes a task force no faster than its slowest ship', () => {
    const state = play(7, 20)
    for (const taskForce of state.taskForces) {
      const slowest = Math.min(...taskForce.shipIds.map(id => classOf(world.data, id)!.machinery.maxSpeedKnots))
      expect(taskForce.speedKnots).toBeLessThanOrEqual(slowest)
      expect(applyCommand(state, world, taskForce.side, { type: 'SetSpeed', taskForceId: taskForce.id, knots: slowest + 0.5 }).ok).toBe(false)
      expect(applyCommand(state, world, taskForce.side, { type: 'SetSpeed', taskForceId: taskForce.id, knots: slowest }).ok).toBe(true)
    }
  })

  it('logs each command given it with its time, and not the staffs\' own, which they give again in a replay', () => {
    const state = play(7, 600)
    expect(state.log).toHaveLength(6)
    expect(state.log.map(entry => (entry.time - state.startTime) / THEATRE_TICK_SECONDS)).toEqual([0, 0, 10, 10, 500, 500])
  })

  it('shows a side only its own forces', () => {
    const state = play(7, 20)
    for (const side of SIDES) {
      const view = buildView(state, world, side)
      expect(view.taskForces.length).toBeGreaterThan(0)
      expect(view.taskForces.every(taskForce => taskForce.side === side)).toBe(true)
    }
  })

  it('survives a save: the restored state plays on identically', () => {
    const original = play(7, 800)
    const restored = JSON.parse(JSON.stringify(original)) as SimState
    advance(original, world, 3000)
    advance(restored, world, 3000)
    expect(JSON.stringify(restored)).toBe(JSON.stringify(original))
  })

  it('plays on identically from a save where nothing has been worked out yet', () => {
    // Over the staffs' day, when they look for most of their ways.
    const original = play(7, 2820)
    const restored = JSON.parse(JSON.stringify(original)) as SimState
    // What routes are found by is kept by mask: this one's is still to be worked out, as in a game just loaded.
    const cold = { ...world, mask: { ...world.mask } }
    advance(original, world, 120)
    advance(restored, cold, 120)
    expect(JSON.stringify(restored)).toBe(JSON.stringify(original))
  }, 120_000)
})

describe('fuel', () => {
  it('burns at the class\'s recorded rate at its cruising speed, and by the cube of speed above it', () => {
    for (const shipClass of Object.values(world.data.classes)) {
      const { tons, enduranceNmi, atKnots } = shipClass.fuel
      expect(rangeNmi(shipClass, tons, atKnots)).toBeCloseTo(enduranceNmi, 6)
      // Faster costs more a mile; stopped still costs something.
      expect(rangeNmi(shipClass, tons, shipClass.machinery.maxSpeedKnots)).toBeLessThan(enduranceNmi)
      expect(burnTonsPerHour(shipClass, 0)).toBeGreaterThan(0)
      expect(burnTonsPerHour(shipClass, 0)).toBeLessThan(burnTonsPerHour(shipClass, atKnots) / 5)
    }
  })

  it('is burned by every ship at sea for its task force\'s speed, hour by hour', () => {
    const state = createWar(world, SCENARIO, 1)
    // The player's own force: the staff would mind the speed of one it ran (`hourOfStaffFuel`).
    state.human = 'allies'
    const taskForce = form(state, 'allies')
    applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: taskForce.id, destination: VOYAGES.allies.to })
    const ships = shipsById(state)
    const before = new Map(taskForce.shipIds.map(id => [id, ships.get(id)!.fuelTons]))
    const hours = 24
    advance(state, world, hours * TICKS_PER_HOUR)
    for (const id of taskForce.shipIds) {
      expect(before.get(id)! - ships.get(id)!.fuelTons).toBeCloseTo(burnTonsPerHour(classOf(world.data, id)!, taskForce.speedKnots) * hours, 6)
    }
    const view = buildView(state, world, 'allies').taskForces.find(candidate => candidate.id === taskForce.id)!
    expect(view.rangeNmi).toBeCloseTo(Math.min(...taskForce.shipIds.map(id => rangeNmi(classOf(world.data, id)!, ships.get(id)!.fuelTons, taskForce.speedKnots))), 6)
  })

  it('stops a task force when one of its ships runs dry until she is left behind, and fills a ship\'s tanks in port', () => {
    const state = createWar(world, SCENARIO, 1)
    state.human = 'allies'
    const { base } = VOYAGES.allies
    const taskForce = form(state, 'allies')
    applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: taskForce.id, destination: VOYAGES.allies.to })
    const thirsty = shipsById(state).get(taskForce.shipIds[0]!)!
    // Enough for a few hours: she runs dry before the question put about her is answered, and the force stops.
    thirsty.fuelTons = burnTonsPerHour(classOf(world.data, thirsty.id)!, taskForce.speedKnots) * 2.5
    advance(state, world, 3 * TICKS_PER_HOUR + 1)
    expect(thirsty.fuelTons).toBe(0)
    expect(taskForce.outOfFuel).toBe(true)
    expect(taskForce.dryShip?.shipId).toBe(thirsty.id)
    const stoppedAt = { ...taskForce.position }
    expect(distanceNmi(world.data.bases[base]!.position, stoppedAt)).toBeLessThan(taskForce.speedKnots * 3 + 0.01)
    // Unanswered, the staff leaves her with an escort at the deadline, and the rest sail on.
    advance(state, world, 3 * TICKS_PER_HOUR)
    expect(taskForce.shipIds).not.toContain(thirsty.id)
    expect(taskForce.outOfFuel).toBe(false)
    const behind = state.taskForces.find(each => each.shipIds.includes(thirsty.id))!
    expect(behind.awaitingOil).toBe(true)
    expect(behind.position).toEqual(stoppedAt)

    // In port a ship fills her tanks and no further.
    const docked = createWar(world, SCENARIO, 1)
    // Fuel is what is tried here; air raids would only slow it.
    docked.squadrons = []
    const inPort = docked.ships.find(ship => ship.base !== undefined)!
    const capacity = classOf(world.data, inPort.id)!.fuel.tons
    inPort.fuelTons = 0
    advance(docked, world, TICKS_PER_HOUR)
    expect(inPort.fuelTons).toBeGreaterThan(0)
    // As long as the port's rate takes to fill her, and a day more to show she takes no more than she holds.
    advance(docked, world, (Math.ceil(capacity / PORT_FUELLING_TONS_PER_HOUR) + 24) * TICKS_PER_HOUR)
    expect(inPort.fuelTons).toBe(capacity)
  }, 60_000)
})

describe('random numbers', () => {
  it('repeats from the same seed and keeps streams apart', () => {
    const first = {}
    const second = {}
    const drawsA = [nextRandom(first, 42, 'gunnery'), nextRandom(first, 42, 'gunnery')]
    nextRandom(second, 42, 'weather')
    const drawsB = [nextRandom(second, 42, 'gunnery'), nextRandom(second, 42, 'gunnery')]
    expect(drawsB).toEqual(drawsA)
    expect(drawsA[0]).not.toBe(drawsA[1])
    expect(drawsA.every(value => value >= 0 && value < 1)).toBe(true)
    expect(nextRandom({}, 43, 'gunnery')).not.toBe(drawsA[0])
  })
})
