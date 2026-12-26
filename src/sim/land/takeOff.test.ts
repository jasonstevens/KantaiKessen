import { storesDaysAshore } from '../landingView.ts'
import { describe, expect, it } from 'vitest'
import { dayOfOrdersAshore } from '../ai/ashore.ts'
import { dayOfRuns } from '../ai/runs.ts'
import { applyCommand } from '../command.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { unnamedId } from '../data/ships.ts'
import { newTaskForce } from '../logistics/convoy.ts'
import { capacityOf, menOf } from '../logistics/supply.ts'
import type { BaseState, SimState } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { buildView } from '../view.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { MEN_PER_HOUR, beingTakenOff, hourOfTakingOff } from './takeOff.ts'

const world = loadWorld()
const opening = createWar(world, '1942-06-08', 1)
const unitOf = (navy: string): string => Object.keys(world.data.groundUnits).find(id => world.data.groundUnits[id]!.navy === navy)!
const classOfType = (type: string): string => Object.keys(world.data.classes).find(id => world.data.classes[id]!.type === type && world.data.classes[id]!.navy === 'unitedStates')!
const AT = world.data.bases.guadalcanal!.position

/** An American force off Guadalcanal, with men of its side's ashore on the Japanese there. */
function off(men: number, classes: string[]): { state: SimState; base: BaseState; force: TaskForce } {
  const state = structuredClone(opening)
  Object.assign(state, { taskForces: [], flights: [], human: 'allies' })
  const base = state.bases.find(each => each.id === 'guadalcanal')!
  Object.assign(base, { side: 'japan', garrison: [{ unitId: unitOf('japan'), men: 6000 }], defence: {} })
  base.ashore = { side: 'allies', troops: [{ unitId: unitOf('unitedStates'), men }], suppliesTons: 100, since: state.time - 3 * SECONDS_PER_DAY }
  const ships = classes.map(classId => ({ id: unnamedId(classId, state.nextId++), side: 'allies' as const, fuelTons: 1000 }))
  state.ships.push(...ships)
  const force = newTaskForce(state, world, 'allies', 'Lift', { lat: AT.lat + 0.05, lon: AT.lon }, 0, ships)
  force.route = []
  return { state, base, force }
}
const take = (state: SimState, force: TaskForce) => applyCommand(state, world, 'allies', { type: 'TakeMenOff', taskForceId: force.id })
const told = (state: SimState) => state.messages.filter(message => message.kind === 'menTakenOff')

describe('taking men off', () => {
  it('brings off 600 an hour and ends with none ashore, and its side is told', () => {
    const { state, base, force } = off(1500, [classOfType('transport'), classOfType('transport')])
    expect(capacityOf(state, world.data, force).troops).toBeGreaterThan(1500)
    expect(take(state, force)).toEqual({ ok: true })
    const ashore: number[] = []
    for (let hour = 0; hour < 3; hour++) {
      hourOfTakingOff(state, world)
      ashore.push(menOf(base.ashore?.troops ?? []))
    }
    expect(ashore).toEqual([1500 - MEN_PER_HOUR, 1500 - 2 * MEN_PER_HOUR, 0])
    expect(base.ashore).toBeUndefined()
    expect(menOf(force.cargo!.troops)).toBe(1500)
    expect(force.takingOff).toBeUndefined()
    expect(told(state).map(message => message.detail)).toEqual(['1,500 men have been taken off, and none are left there.'])
  })

  it('stops when the ships are full, saying how many are left', () => {
    const { state, base, force } = off(5000, [classOfType('destroyer')])
    const { troops } = capacityOf(state, world.data, force)
    expect(take(state, force)).toEqual({ ok: true })
    hourOfTakingOff(state, world)
    expect(menOf(base.ashore!.troops)).toBe(5000 - troops)
    expect(told(state)[0]!.detail).toBe(`${troops} men have been taken off. Its ships are full, and ${(5000 - troops).toLocaleString('en-GB')} men are still there.`)
    expect(take(state, force)).toEqual({ ok: false, reason: 'Its ships are full of men already.' })
  })

  it('is refused with nobody of its side\'s there, or too far off, and is given up for another order', () => {
    const { state, base, force } = off(1500, [classOfType('transport')])
    expect(take(state, force)).toEqual({ ok: true })
    expect(applyCommand(state, world, 'allies', { type: 'TakeMenOff', taskForceId: force.id, stop: true })).toEqual({ ok: true })
    expect(force.takingOff).toBeUndefined()
    take(state, force)
    applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: force.id, destination: { lat: -9, lon: 162 } })
    expect(force.takingOff).toBeUndefined()
    delete base.ashore
    expect(take(state, force).ok).toBe(false)
  })

  it('keeps the staff from the same men: they hold, and no run is sent in or for them', () => {
    const { state, base, force } = off(5000, [classOfType('transport')])
    base.garrison[0]!.men = 100
    state.estimates.allies.garrisons.guadalcanal = { men: 100, quality: 1, asOf: state.time, from: 'fought' }
    dayOfOrdersAshore(state, world)
    expect(base.ashore!.attacks).toBe(true)
    state.contests = [{ side: 'allies', base: 'guadalcanal', since: state.time, role: 'attack', live: state.time, runs: true }]
    take(state, force)
    expect(beingTakenOff(state, 'allies', 'guadalcanal')).toBe(true)
    dayOfOrdersAshore(state, world)
    expect(base.ashore!.attacks).toBeUndefined()
    dayOfRuns(state, world, 'allies')
    expect(state.contests[0]!.runs).toBeUndefined()
    // Never against the player's own word to attack.
    applyCommand(state, world, 'allies', { type: 'SetLandOrders', base: 'guadalcanal', attack: true })
    dayOfOrdersAshore(state, world)
    expect(base.ashore!.attacks).toBe(true)
  })
})

describe('what a force\'s card says of a landing', () => {
  it('gives its own men as they are and the enemy\'s as the staff believes them', () => {
    const { state, force } = off(1500, [classOfType('transport'), classOfType('transport')])
    state.estimates.allies.garrisons.guadalcanal = { men: 2500, quality: 0.8, asOf: state.time - SECONDS_PER_DAY, from: 'patrols' }
    const party = () => buildView(state, world, 'allies').taskForces.find(each => each.id === force.id)!.landingParty!
    expect(party()).toMatchObject({
      aboard: 0,
      at: {
        base: 'guadalcanal', off: true, ours: { men: 1500, storesDays: storesDaysAshore(world.data, state.bases.find(each => each.id === 'guadalcanal')!, 'allies') }, enemy: { men: 2500, asOf: state.time - SECONDS_PER_DAY, from: 'patrols' },
        landRefused: 'The task force carries no troops.', takeOffHours: 3, attacking: { ours: false, theirs: false }, ordered: null,
      },
    })
    expect(party().at!.enemy).not.toHaveProperty('quality')
    expect(party().at!.takeOffRefused).toBeUndefined()
    take(state, force)
    hourOfTakingOff(state, world)
    expect(party()).toMatchObject({ aboard: 600, doing: { what: 'takingOff', men: 600 } })
    // A force with no troops and nobody to fetch has none.
    delete state.bases.find(each => each.id === 'guadalcanal')!.ashore
    delete force.takingOff
    delete force.cargo
    expect(buildView(state, world, 'allies').taskForces.find(each => each.id === force.id)!.landingParty).toBeUndefined()
  })
})
