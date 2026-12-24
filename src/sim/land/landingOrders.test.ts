import { describe, expect, it } from 'vitest'
import { openAirAction } from '../air/action.ts'
import { applyCommand } from '../command.ts'
import { sinkShip } from '../combat/damage.ts'
import { unnamedId } from '../data/ships.ts'
import { hourOfUnloading, newTaskForce } from '../logistics/convoy.ts'
import { OFF_BASE_NMI, capacityOf, menOf, settleCargo, stockRoom } from '../logistics/supply.ts'
import type { MessageKind } from '../detect/messages.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { hourOfLandings } from './invasion.ts'

/** Arrivals, landing orders and cargo: what a side is told, and what becomes of a force put off its beach. */

const world = loadWorld()
const opening = createWar(world, '1941-12-08', 4)
const UNIT = 'ija-sakaguchi-detachment-56th-infantry-group'
const RABAUL = world.data.bases.rabaul!.position
const classOfType = (type: string): string => Object.keys(world.data.classes).find(id => world.data.classes[id]!.type === type && world.data.classes[id]!.navy === 'japan')!

/** The war with nothing at sea or in the air but what a test puts there. */
function quiet(): SimState {
  const state = structuredClone(opening)
  Object.assign(state, { taskForces: [], flights: [], squadrons: [], flotillas: [], marches: [], human: 'japan' })
  state.staff.operations = false
  return state
}

/** Transports at a place with men and stores in them, and any others in company. */
function landingForce(state: SimState, at: Position, { men = 5000, supplies = 0, others = [] as string[] } = {}): TaskForce {
  const ships = [classOfType('transport'), classOfType('transport'), classOfType('transport'), ...others].map(classId => ({ id: unnamedId(classId, state.nextId++), side: 'japan' as const, fuelTons: 1000 }))
  state.ships.push(...ships)
  const force = newTaskForce(state, world, 'japan', 'Landing force', at, 90, ships)
  force.route = []
  force.cargo = { oilTons: 0, suppliesTons: supplies, troops: men > 0 ? [{ unitId: UNIT, men }] : [], capacity: capacityOf(state, world.data, force) }
  return force
}

const told = (state: SimState, kind: MessageKind) => state.messages.filter(message => message.kind === kind && message.side === 'japan')

describe('arriving', () => {
  it('is told once with an enemy near enough to be in action with', () => {
    const state = quiet()
    const force = landingForce(state, { lat: 8, lon: 160 })
    const enemyShip = { id: unnamedId(Object.keys(world.data.classes).find(id => world.data.classes[id]!.type === 'transport' && world.data.classes[id]!.navy === 'unitedStates')!, state.nextId++), side: 'allies' as const, fuelTons: 1000 }
    state.ships.push(enemyShip)
    const enemy = newTaskForce(state, world, 'allies', 'Enemy', { lat: 8.1, lon: 160 }, 90, [enemyShip])
    enemy.route = []
    force.speedKnots = 10
    force.route = [{ lat: 8, lon: 160.2 }]
    advanceSeconds(state, world, 1800)
    expect(state.engagements.flatMap(each => each.taskForceIds)).toContain(force.id)
    expect(force.route).not.toEqual([])
    advanceSeconds(state, world, 2 * 3600)
    expect(force.route).toEqual([])
    expect(told(state, 'taskForceArrived')).toHaveLength(1)
  })
})

describe('a force put off its beach', () => {
  it('goes back to it when the raid is over, and still has its landing order', () => {
    const state = quiet()
    const off = { lat: RABAUL.lat - 0.1, lon: RABAUL.lon + 0.1 }
    const force = landingForce(state, off)
    expect(applyCommand(state, world, 'japan', { type: 'Land', taskForceId: force.id, base: 'rabaul' })).toEqual({ ok: true })
    openAirAction(state, world, force)
    // The raid drives it twelve miles out.
    const away = { lat: RABAUL.lat - 0.25, lon: RABAUL.lon + 0.25 }
    for (const ship of state.ships) if (ship.battle) ship.battle.position = { ...away }
    force.position = { ...away }
    expect(distanceNmi(away, RABAUL)).toBeGreaterThan(OFF_BASE_NMI)
    hourOfLandings(state, world)
    expect(force.landing).toEqual({ base: 'rabaul' })
    advanceSeconds(state, world, 6 * 3600)
    expect(distanceNmi(force.position, off)).toBeLessThan(1)
    expect(force.landing).toEqual({ base: 'rabaul' })
    expect(told(state, 'landingOver')).toEqual([])
    // Coming back to where it lay is no arrival.
    expect(told(state, 'taskForceArrived')).toEqual([])
  })

  it('that can\'t get back is told its landing is over, with the men still aboard', () => {
    const state = quiet()
    const force = landingForce(state, { lat: RABAUL.lat - 0.25, lon: RABAUL.lon + 0.25 })
    force.landing = { base: 'rabaul' }
    hourOfLandings(state, world)
    expect(force.landing).toBeUndefined()
    expect(told(state, 'landingOver').map(message => message.detail)).toEqual(['it is no longer off the beach, and 5,000 men are still aboard.'])
  })
})

describe('stores there is no room for', () => {
  it('stay aboard a force landing them, and its side is told', () => {
    const state = quiet()
    const base = state.bases.find(each => each.id === 'truk')!
    base.garrison = [{ unitId: UNIT, men: 100 }]
    base.ashore = { side: 'allies', troops: [{ unitId: UNIT, men: 100 }], suppliesTons: 0, since: state.time } as NonNullable<typeof base.ashore>
    base.suppliesTons = stockRoom(state, world.data, base).suppliesTons - 10
    const force = landingForce(state, world.data.bases.truk!.position, { men: 0, supplies: 900 })
    force.landing = { base: 'truk' }
    for (let hour = 0; hour < 4; hour++) hourOfLandings(state, world)
    expect(force.cargo!.suppliesTons).toBeCloseTo(890)
    expect(force.landing).toBeUndefined()
    expect(told(state, 'landingOver').map(message => message.detail)).toEqual(['there is no room ashore for more stores, and 890 tons stay aboard.'])
  })

  it('stay aboard a force unloading off a port', () => {
    const state = quiet()
    const base = state.bases.find(each => each.id === 'truk')!
    base.suppliesTons = stockRoom(state, world.data, base).suppliesTons
    const before = base.suppliesTons
    const force = landingForce(state, world.data.bases.truk!.position, { men: 0, supplies: 900 })
    force.unloading = { base: 'truk' }
    hourOfUnloading(state, world)
    expect(base.suppliesTons).toBe(before)
    expect(force.cargo!.suppliesTons).toBe(900)
    expect(force.unloading).toBeUndefined()
    expect(told(state, 'landingOver')).toHaveLength(1)
  })
})

describe('men aboard', () => {
  it('are in the ships built for them, and go down only with those', () => {
    const state = quiet()
    const force = landingForce(state, { lat: 8, lon: 160 }, { men: 1000, others: [classOfType('destroyer')] })
    expect(force.cargo!.capacity.troops - force.cargo!.capacity.warshipTroops!).toBeGreaterThan(1000)
    const destroyer = state.ships.find(ship => ship.id === force.shipIds.at(-1))!
    sinkShip({ state, world }, destroyer, 'Lost.')
    settleCargo(state, world.data, force)
    expect(menOf(force.cargo!.troops)).toBe(1000)
    sinkShip({ state, world }, state.ships.find(ship => ship.id === force.shipIds[0])!, 'Lost.')
    settleCargo(state, world.data, force)
    expect(menOf(force.cargo!.troops)).toBeCloseTo(667, -1)
  })

  it('are in the warships when the transports are full', () => {
    const state = quiet()
    const force = landingForce(state, { lat: 8, lon: 160 }, { others: [classOfType('destroyer')] })
    const { troops, warshipTroops } = force.cargo!.capacity
    force.cargo!.troops = [{ unitId: UNIT, men: troops }]
    sinkShip({ state, world }, state.ships.find(ship => ship.id === force.shipIds.at(-1))!, 'Lost.')
    settleCargo(state, world.data, force)
    expect(menOf(force.cargo!.troops)).toBe(troops - warshipTroops!)
  })
})
