import { describe, expect, it } from 'vitest'
import { scenarioStart } from '../data/check.ts'
import { advanceSeconds } from '../step.ts'
import { SIDES } from '../unit/taskForce.ts'
import { buildView } from '../view.ts'
import { isLand } from '../world/landMask.ts'
import { loadWorld } from '../world/testWorld.ts'
import { createWar } from './scenario.ts'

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
    expect(state.ships.map(ship => ship.id).sort()).toEqual(placed.sort())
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
    // Two years on, with every base still in its first holder's hands.
    const laidUp = later.ships.filter(ship => ship.laidUp).map(ship => ({ id: ship.id, until: ship.laidUp!.until }))
    const due = later.ships.filter(ship => ship.elsewhere?.arrives).map(ship => ({ id: ship.id, ...ship.elsewhere!.arrives! }))
    for (const taskForce of later.taskForces) taskForce.route = []
    // The calendar is what is tried here: two years of air raids would only slow it, and sink ships due to be fit.
    later.squadrons = []
    advanceSeconds(later, world, 2 * 365 * 24 * 3600)
    for (const { id: shipId, until } of laidUp) {
      const ship = later.ships.find(candidate => candidate.id === shipId)!
      expect(ship.laidUp === undefined).toBe(until <= later.time)
    }
    for (const { id: shipId, time, base } of due) {
      const ship = later.ships.find(candidate => candidate.id === shipId)!
      if (time <= later.time) expect(ship.base).toBe(base)
    }
    // Two years of ticks over every ship in the theatre.
  }, 30000)
})
