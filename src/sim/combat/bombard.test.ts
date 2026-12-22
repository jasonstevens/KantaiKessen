import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import type { SimState } from '../state.ts'
import { SIDES, type TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { destination } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { hourOfBombardments } from './bombard.ts'
import { modelOf } from './damage.ts'

const world = loadWorld()
const GUADALCANAL = world.data.bases.guadalcanal!.position
const shipOf = (name: string): string => Object.keys(world.data.ships).find(id => world.data.ships[id]!.name === name && world.data.ships[id]!.navy === 'japan')!

/** Japanese ships five miles off Guadalcanal, whose field holds ninety Allied aircraft, dispersed. */
function off(names: string[], seed = 1): { state: SimState; force: TaskForce } {
  const state = createWar(world, '1942-06-08', seed)
  state.taskForces = []
  state.flights = []
  const base = state.bases.find(each => each.id === 'guadalcanal')!
  Object.assign(base, { side: 'allies', suppliesTons: 6000, bombed: state.time - 86_400, airfieldDamage: 0 })
  const template = state.squadrons.find(squadron => squadron.side === 'allies' && 'baseId' in squadron.home)!
  state.squadrons = [1, 2, 3].map(each => ({ ...template, id: 90_000 + each, home: { baseId: 'guadalcanal' }, strength: 30 }))
  const shipIds = names.map(shipOf)
  const force = { id: state.nextId++, side: 'japan', name: 'Volunteer Attack Force', position: destination(GUADALCANAL, 0, 5), heading: 0, speedKnots: 18, shipIds, route: [], outOfFuel: false } as TaskForce
  state.taskForces.push(force)
  for (const ship of state.ships) if (shipIds.includes(ship.id)) {
    delete ship.base
    delete ship.damage
    delete ship.rounds
    ship.taskForceId = force.id
  }
  return { state, force }
}
const parked = (state: SimState): number => state.squadrons.reduce((sum, squadron) => sum + squadron.strength, 0)

function fire(state: SimState, force: TaskForce): { minutes: number; rounds: number } {
  expect(applyCommand(state, world, 'japan', { type: 'OrderBombardment', taskForceId: force.id, baseId: 'guadalcanal' })).toEqual({ ok: true })
  let last = { minutes: 0, rounds: 0 }
  const { bombarding } = force
  for (let hour = 0; hour < 4 && force.bombarding; hour++) {
    state.time += 3600
    hourOfBombardments(state, world)
    last = { minutes: bombarding!.minutes, rounds: bombarding!.rounds }
  }
  expect(force.bombarding).toBeUndefined()
  return last
}

describe('a bombardment', () => {
  it('by Kongō and Haruna is that of 13 October 1942: some 970 rounds in 83 minutes, half of 90 aircraft wrecked, the field out', () => {
    const wrecked: number[] = []
    for (let seed = 1; seed <= 10; seed++) {
      const { state, force } = off(['Kongo', 'Haruna'], seed)
      const { minutes, rounds } = fire(state, force)
      const big = state.ships.filter(ship => force.shipIds.includes(ship.id))
      for (const ship of big) {
        const full = modelOf(world.data, ship.id)!.model.roundsPerGun
        ship.rounds!.forEach((left, index) => {
          // Her share, or as much of it as ninety minutes allow.
          expect(left).toBeGreaterThanOrEqual(full[index]! * 0.23)
          expect(left).toBeLessThan(full[index]!)
        })
      }
      expect(rounds).toBeGreaterThanOrEqual(950)
      expect(rounds).toBeLessThanOrEqual(1000)
      expect(minutes).toBeGreaterThanOrEqual(80)
      expect(minutes).toBeLessThanOrEqual(90)
      const lost = 90 - parked(state)
      expect(lost).toBeGreaterThanOrEqual(20)
      expect(lost).toBeLessThanOrEqual(62)
      wrecked.push(lost)
      const base = state.bases.find(each => each.id === 'guadalcanal')!
      // More than a day's mending before it is in use again.
      expect(base.airfieldDamage!).toBeGreaterThan(0.95)
      expect(base.suppliesTons).toBeLessThan(3500)
      for (const side of SIDES) expect(state.messages.some(message => message.kind === 'bombardment' && message.side === side)).toBe(true)
    }
    const mean = wrecked.reduce((sum, each) => sum + each, 0) / wrecked.length
    expect(mean).toBeGreaterThanOrEqual(38)
    expect(mean).toBeLessThanOrEqual(50)
  })

  it('by two heavy cruisers leaves the field in use', () => {
    const { state, force } = off(['Suzuya', 'Maya'])
    fire(state, force)
    const damage = state.bases.find(each => each.id === 'guadalcanal')!.airfieldDamage!
    expect(damage).toBeGreaterThan(0.2)
    expect(damage).toBeLessThan(0.5)
  })

  it('leaves the firer to reckon by its rounds, whatever the field held', () => {
    const until = (aircraft: number): number | undefined => {
      const { state, force } = off(['Kongo', 'Haruna'])
      for (const squadron of state.squadrons) squadron.strength = aircraft
      fire(state, force)
      return state.estimates.japan.fields.guadalcanal?.outUntil
    }
    expect(until(30)).toBeDefined()
    expect(until(30)).toBe(until(0))
  })

  it('is refused from too far, at a base of one\'s own, in action and to ships with no such gun, and stops when a fight begins or it is told to', () => {
    const { state, force } = off(['Kongo'])
    const order = () => applyCommand(state, world, 'japan', { type: 'OrderBombardment', taskForceId: force.id, baseId: 'guadalcanal' })
    force.position = destination(GUADALCANAL, 0, 11)
    expect(order().ok).toBe(false)
    force.position = destination(GUADALCANAL, 0, 5)
    expect(applyCommand(state, world, 'japan', { type: 'OrderBombardment', taskForceId: force.id, baseId: 'rabaul' }).ok).toBe(false)
    expect(order().ok).toBe(true)
    applyCommand(state, world, 'japan', { type: 'OrderBombardment', taskForceId: force.id, baseId: 'guadalcanal', stop: true })
    expect(force.bombarding).toBeUndefined()
    expect(order().ok).toBe(true)
    state.engagements = [{ id: 1, began: state.time, lastFire: state.time, position: { ...force.position }, taskForceIds: [force.id] } as unknown as SimState['engagements'][number]]
    hourOfBombardments(state, world)
    expect(force.bombarding).toBeUndefined()
    expect(parked(state)).toBe(90)
    expect(order().ok).toBe(false)
    state.engagements = []
    state.ships.find(ship => ship.id === force.shipIds[0])!.rounds = modelOf(world.data, force.shipIds[0]!)!.model.roundsPerGun.map(() => 0)
    expect(order().ok).toBe(false)
  })
})
