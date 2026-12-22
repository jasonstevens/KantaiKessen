import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import type { Base } from '../data/schema.ts'
import { unnamedId } from '../data/ships.ts'
import type { BaseState, SimState, World } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { hourOfUnloading, newTaskForce } from './convoy.ts'
import { moveFlotilla, moveFlotillas } from './flotilla.ts'
import { capacityOf, menOf } from './supply.ts'
import { generatedUnloading, hoursToUnload } from './unloading.ts'

const world = loadWorld()
const opening = createWar(world, '1942-06-08', 1)
const UNIT = Object.keys(world.data.groundUnits).find(id => world.data.groundUnits[id]!.navy === 'unitedStates')!
const FREIGHTER = Object.keys(world.data.classes).find(id => world.data.classes[id]!.type === 'transport' && world.data.classes[id]!.navy === 'unitedStates') ?? Object.keys(world.data.classes).find(id => world.data.classes[id]!.type === 'transport')!

/** Forces of two transports each, with a cargo each, off one of the Allies' bases. */
function off(baseId: string, cargoes: { men?: number; supplies?: number; oil?: number }[]): { state: SimState; base: BaseState; forces: TaskForce[]; record: Base } {
  const state = structuredClone(opening)
  Object.assign(state, { taskForces: [], flights: [] })
  const base = state.bases.find(each => each.id === baseId)!
  const record = world.data.bases[baseId]!
  Object.assign(base, { side: 'allies', suppliesTons: 0, oilTons: 0, garrison: [] })
  delete base.ashore
  const forces = cargoes.map(({ men = 0, supplies = 0, oil = 0 }, index) => {
    const ships = [1, 2].map(() => ({ id: unnamedId(FREIGHTER, state.nextId++), side: 'allies' as const, fuelTons: 1000 }))
    state.ships.push(...ships)
    const force = newTaskForce(state, world, 'allies', `Force ${index + 1}`, record.position, 0, ships)
    force.cargo = { oilTons: oil, suppliesTons: supplies, troops: men > 0 ? [{ unitId: UNIT, men }] : [], capacity: capacityOf(state, world.data, force) }
    return force
  })
  return { state, base, forces, record }
}
const enter = (state: SimState, force: TaskForce, base: string) => applyCommand(state, world, 'allies', { type: 'EnterPort', taskForceId: force.id, base })

/** Hours until a force is in port. */
function hours(state: SimState, force: TaskForce, most = 2000): number {
  let count = 0
  while (state.taskForces.includes(force) && count < most) {
    hourOfUnloading(state, world)
    state.time += 3600
    count++
  }
  return count
}

describe('the rate a port unloads at', () => {
  it('is on every base\'s file, and a generated one is its kind of port\'s', () => {
    for (const [id, base] of Object.entries(world.data.bases)) if (base.unloading.fix === 'generated') expect(base.unloading, id).toEqual(generatedUnloading(base.port))
  })

  it('puts a cargo ashore over days across a beach and faster at wharves', () => {
    const supplies = 2000
    const beach = off('efate', [{ supplies }])
    const wharves = off('pearl-harbor', [{ supplies }])
    const answer = enter(beach.state, beach.forces[0]!, 'efate')
    expect(answer.ok).toBe(true)
    expect('warning' in answer && answer.warning).toContain('Unloading')
    expect(beach.state.taskForces).toContain(beach.forces[0])
    enter(wharves.state, wharves.forces[0]!, 'pearl-harbor')
    const slow = hours(beach.state, beach.forces[0]!)
    expect(slow).toBe(Math.ceil((supplies * 24) / beach.record.unloading.tonsPerDay))
    expect(hours(wharves.state, wharves.forces[0]!)).toBeLessThan(slow)
    expect(beach.base.suppliesTons).toBeCloseTo(supplies, 0)
  })

  it('is shared by the forces there, and the later formed waits', () => {
    const { state, forces } = off('efate', [{ supplies: 1500 }, { supplies: 1500 }])
    const alone = hoursToUnload(state, world, forces[1]!, world.data.bases['efate']!)
    for (const force of forces) enter(state, force, 'efate')
    const first = hours(state, forces[0]!)
    expect(first + hours(state, forces[1]!)).toBeGreaterThan(alone * 1.9)
  })
})

describe('a force entering port', () => {
  it('goes in at once with nothing aboard', () => {
    const { state, forces } = off('efate', [{}])
    expect(enter(state, forces[0]!, 'efate')).toEqual({ ok: true })
    expect(state.taskForces).toEqual([])
  })

  it('with men aboard is at sea an hour later with some ashore, and in port once they all are', () => {
    const { state, base, forces } = off('efate', [{ men: 3000 }])
    enter(state, forces[0]!, 'efate')
    hourOfUnloading(state, world)
    expect(menOf(base.garrison)).toBe(600)
    expect(menOf(forces[0]!.cargo!.troops)).toBe(2400)
    hours(state, forces[0]!)
    expect(menOf(base.garrison)).toBe(3000)
  })

  it('stops unloading and keeps the rest aboard when it is given a route', () => {
    const { state, base, forces } = off('efate', [{ supplies: 3000 }])
    enter(state, forces[0]!, 'efate')
    hourOfUnloading(state, world)
    expect(applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: forces[0]!.id, destination: world.data.bases['noumea']!.position }).ok).toBe(true)
    expect(forces[0]!.unloading).toBeUndefined()
    const landed = base.suppliesTons
    hourOfUnloading(state, world)
    expect(base.suppliesTons).toBe(landed)
  })
})

describe('men in barges', () => {
  const near = (): { state: SimState; from: BaseState; to: BaseState } => {
    const state = structuredClone(opening)
    const from = state.bases.find(each => each.id === 'rendova')!
    const to = state.bases.find(each => each.id === 'munda')!
    Object.assign(from, { side: 'allies', garrison: [{ unitId: UNIT, men: 3000 }] })
    delete from.ashore
    delete to.ashore
    state.taskForces = []
    state.flotillas = [{ id: 9000, side: 'allies', name: 'Barges', craft: 'daihatsu', count: 20, base: 'rendova' }]
    return { state, from, to }
  }
  const arrive = (state: SimState, place: World = world): void => {
    for (let tick = 0; tick < 200 && state.flotillas[0]?.sea; tick++) moveFlotillas(state, place, 1800)
  }

  it('are taken from the garrison, no more than the craft carry, and join the one they go to', () => {
    const { state, from, to } = near()
    Object.assign(to, { side: 'allies', garrison: [] })
    expect(moveFlotilla(state, world, state.flotillas[0]!, 'munda', 0, 5000)).toBeUndefined()
    const aboard = 20 * world.data.craft['daihatsu']!.carries!.troops!
    expect(menOf(from.garrison)).toBe(3000 - aboard)
    arrive(state)
    expect(menOf(to.garrison)).toBe(aboard)
    expect(state.flotillas[0]!.base).toBe('munda')
  })

  it('land on an enemy\'s base in one wave, and the craft left come back', () => {
    const { state, to } = near()
    Object.assign(to, { side: 'japan', garrison: [{ unitId: UNIT, men: 1000 }] })
    expect(moveFlotilla(state, world, state.flotillas[0]!, 'munda')).toContain('only with men')
    expect(moveFlotilla(state, world, state.flotillas[0]!, 'munda', 0, 1000)).toBeUndefined()
    arrive(state)
    expect(to.ashore?.side).toBe('allies')
    expect(menOf(to.ashore!.troops)).toBeLessThan(1001)
    expect(state.flotillas[0]!.base).toBe('rendova')
  })
})
