import { describe, expect, it } from 'vitest'
import { hourOfPatrols } from '../combat/submarine.ts'
import { applyCommand } from '../command.ts'
import { scenarioStart } from '../data/check.ts'
import { SIDES } from '../unit/taskForce.ts'
import { buildView } from '../view.ts'
import { isLand } from '../world/landMask.ts'
import { loadWorld } from '../world/testWorld.ts'
import { hourOfCanal } from '../logistics/canal.ts'
import { arrivalBase } from '../logistics/supply.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import { createWar, updateShips } from './scenario.ts'

const world = loadWorld()
const scenarios = Object.keys(world.data.scenarios)

describe.each(scenarios)('the war opened from %s', id => {
  const scenario = world.data.scenarios[id]!
  const state = createWar(world, id, 1)

  it('opens at the scenario\'s instant with every base held', () => {
    expect(state.time).toBe(scenarioStart(scenario))
    expect(state.bases).toHaveLength(Object.keys(world.data.bases).length)
  })

  it('has every ship the scenario places, each in one place', () => {
    const placed = [
      ...scenario.forces.flatMap(force => force.ships),
      ...scenario.ports.flatMap(port => port.ships),
      ...scenario.laidUp.map(laidUp => laidUp.ship),
      ...scenario.elsewhere.map(elsewhere => elsewhere.ship),
    ]
    const ids = new Set(state.ships.map(ship => ship.id))
    expect(placed.filter(ship => !ids.has(ship))).toEqual([])
    // Every other ship is one still to commission or come out, with her day and her base.
    const listed = new Set(placed)
    for (const ship of state.ships) if (!listed.has(ship.id)) expect(ship.elsewhere?.arrives?.time).toBeGreaterThan(state.startTime)
    for (const ship of state.ships) {
      const places = [ship.taskForceId !== undefined, ship.base !== undefined, ship.elsewhere !== undefined].filter(Boolean)
      expect(places).toHaveLength(1)
    }
  })

  it('puts every force at sea with its ships, on a course if it was bound somewhere', () => {
    expect(state.taskForces).toHaveLength(scenario.forces.length)
    for (const [index, taskForce] of state.taskForces.entries()) {
      const force = scenario.forces[index]!
      expect(isLand(world.mask, taskForce.position.lat, taskForce.position.lon)).toBe(false)
      expect(taskForce.shipIds).toEqual(force.ships)
      if (force.boundFor !== undefined) expect(taskForce.route.length).toBeGreaterThan(0)
    }
  })

  it('shows a side its own ships and none of the enemy\'s', () => {
    for (const side of SIDES) {
      const view = buildView(state, world, side)
      const seen = [
        ...view.taskForces.flatMap(taskForce => taskForce.ships),
        ...view.bases.flatMap(base => base.ships),
        ...view.expected,
      ].map(ship => ship.id)
      expect(seen.sort()).toEqual(state.ships.filter(ship => ship.side === side).map(ship => ship.id).sort())
      for (const base of view.bases) if (base.side !== side) expect(base.ships).toEqual([])
    }
  })

  it('opens the same from the same seed', () => {
    expect(JSON.stringify(createWar(world, id, 1))).toBe(JSON.stringify(state))
  })

  it('makes laid-up ships fit and brings in those due, on their days', () => {
    const later = createWar(world, id, 1)
    // Half a year on, with every base still in its first holder's hands.
    const laidUp = later.ships.filter(ship => ship.laidUp).map(ship => ({ id: ship.id, until: ship.laidUp!.until }))
    const due = later.ships.filter(ship => ship.elsewhere?.arrives).map(ship => ({ id: ship.id, ...ship.elsewhere!.arrives! }))
    // The calendar alone is what is tried here, an hour at a time: with the war running, the staffs would fight
    // it, and sink ships that are due to be fit.
    for (let hour = 0; hour < 180 * 24; hour++) {
      later.time += 3600
      updateShips(later, world.data)
      hourOfCanal(later, world)
    }
    for (const { id: shipId, until } of laidUp) {
      const ship = later.ships.find(candidate => candidate.id === shipId)!
      expect(ship.laidUp === undefined).toBe(until <= later.time)
    }
    for (const { id: shipId, time, base } of due) {
      const ship = later.ships.find(candidate => candidate.id === shipId)!
      if (time > later.time) continue
      expect(ship.elsewhere?.arrives).toBeUndefined()
      // She is where she was due, unless her day to leave the theatre has come since.
      // She is where she was due, unless she has sailed since on a patrol, been lost on one, or her day to leave the theatre has come.
      // A base her side doesn't hold (here, never taken: Batavia for a German ship) sends her to a rear base of her navy's.
      const record = world.data.ships[shipId]
      if (record && record.leaves === undefined && ship.taskForceId === undefined && !ship.sunk) expect(ship.base).toBe(arrivalBase(later, record.navy, base)?.id)
    }
  })
})

describe('submarines the war opens at sea', () => {
  const forceOf = (state: SimState, ship: string) => state.taskForces.find(taskForce => taskForce.shipIds.includes(ship))!

  it.each(scenarios)('are all the staff\'s from %s, with a base to go back to', id => {
    const state = createWar(world, id, 1)
    for (const boats of state.taskForces) {
      if (boats.submerged === undefined) continue
      expect(boats.staff, boats.name).toBe(true)
      expect(state.bases.find(base => base.id === boats.patrol?.home)?.side, boats.name).toBe(boats.side)
    }
  })

  it('are under where it is day and an enemy base is near: Japan\'s off Oahu', () => {
    const state = createWar(world, '1941-12-08', 1)
    for (const boat of ['i-16', 'i-70', 'i-168']) expect(forceOf(state, boat).submerged, boat).toBe(true)
  })

  it('take station where they are, and go home when their time is up: Argonaut, Trout, Tambor and Triton', () => {
    const state = createWar(world, '1941-12-08', 1)
    const patrols = [forceOf(state, 'argonaut'), forceOf(state, 'tambor')]
    expect(patrols.map(boats => boats.shipIds)).toEqual([['argonaut', 'trout'], ['tambor', 'triton']])
    hourOfPatrols(state, world)
    for (const boats of patrols) {
      expect(boats.patrol?.onStation).toBe(true)
      expect(boats.route).toEqual([])
    }
    state.time = Math.max(...patrols.map(boats => boats.patrol!.until!)) - 1
    hourOfPatrols(state, world)
    for (const boats of patrols) expect(boats.patrol?.back).toBeUndefined()
    state.time++
    hourOfPatrols(state, world)
    for (const boats of patrols) {
      expect(boats.patrol?.back).toBe(true)
      expect(boats.route.length).toBeGreaterThan(0)
      boats.position = { ...world.data.bases['pearl-harbor']!.position }
    }
    hourOfPatrols(state, world)
    for (const id of ['argonaut', 'trout', 'tambor', 'triton']) expect(state.ships.find(ship => ship.id === id)?.base).toBe('pearl-harbor')
  })

  it('go into the base they were bound for', () => {
    const state = createWar(world, '1941-12-08', 1)
    const boats = forceOf(state, 'grayling')
    expect(boats.route.length).toBeGreaterThan(0)
    boats.position = { ...world.data.bases['san-diego']!.position }
    hourOfPatrols(state, world)
    expect(state.ships.find(ship => ship.id === 'grayling')?.base).toBe('san-diego')
  })

  it('are the player\'s to order as any the staff sailed', () => {
    const state = createWar(world, '1941-12-08', 1)
    state.human = 'allies'
    const [routed, patrolling] = [forceOf(state, 'argonaut'), forceOf(state, 'tambor')]
    expect(applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: routed.id, destination: { lat: 26, lon: -170 } }).ok).toBe(true)
    const patrol = { centre: { lat: 15, lon: 160 }, radiusNmi: 100, targets: 'warships' as const }
    expect(applyCommand(state, world, 'allies', { type: 'SetPatrol', taskForceId: patrolling.id, patrol }).ok).toBe(true)
    advanceSeconds(state, world, 3600)
    expect(routed.staff).toBeUndefined()
    expect(routed.patrol).toBeUndefined()
    expect(patrolling.staff).toBeUndefined()
    expect(patrolling.patrol).toMatchObject(patrol)
  })
})
