import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import type { SimState } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'

const world = loadWorld()
let opened: SimState
beforeAll(() => {
  opened = createWar(world, '1941-12-08', 4)
  opened.human = 'allies'
}, 60_000)

describe('a force sent to an enemy base', () => {
  let state: SimState
  let carriers: TaskForce
  let warship: TaskForce
  const wotje = world.data.bases['wotje']!.position
  const at = (id: string): TaskForce => state.taskForces.find(taskForce => taskForce.shipIds.includes(id))!
  const send = (taskForce: TaskForce, rightIn = false) => applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: taskForce.id, destination: wotje, base: 'wotje', ...(rightIn && { rightIn }) })
  const off = (taskForce: TaskForce): number => distanceNmi(taskForce.route.at(-1)!, wotje)

  beforeEach(() => {
    state = structuredClone(opened)
    carriers = at('enterprise')
    warship = at('indianapolis')
  })

  it('stops striking distance off with carriers, and out of the guns\' reach with other warships', () => {
    expect(send(carriers).ok).toBe(true)
    expect(off(carriers)).toBeGreaterThan(169)
    expect(off(carriers)).toBeLessThan(170.1)
    expect(send(warship).ok).toBe(true)
    expect(off(warship)).toBeGreaterThan(24)
    expect(off(warship)).toBeLessThan(25.1)
  })

  it('goes right in when it is told to, and stands out again when it is told to stop off', () => {
    expect(send(carriers, true).ok).toBe(true)
    expect(off(carriers)).toBeLessThan(0.1)
    carriers.position = { lat: wotje.lat + 1, lon: wotje.lon }
    expect(send(carriers).ok).toBe(true)
    expect(off(carriers)).toBeGreaterThan(169)
  })

  it('goes right in with troops aboard', () => {
    warship.cargo = { ...warship.cargo, suppliesTons: 0, troops: [{ unitId: Object.keys(world.data.groundUnits)[0]!, men: 500 }] } as unknown as NonNullable<TaskForce['cargo']>
    expect(send(warship).ok).toBe(true)
    expect(off(warship)).toBeLessThan(0.1)
  })

  it('keeps the landing it was ordered to make there, and sails on if it had been stopped', () => {
    const landing = { base: 'wotje' }
    warship.landing = landing
    expect(send(warship)).toEqual({ ok: true })
    expect(warship.landing).toBe(landing)
    expect(off(warship)).toBeLessThan(0.1)
    const under = warship.route
    expect(send(warship)).toEqual({ ok: true })
    expect(warship.route).toBe(under)
    // Sent anywhere else, it is no longer going to land.
    expect(applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: warship.id, destination: { lat: 20, lon: -165 } }).ok).toBe(true)
    expect(warship.landing).toBeUndefined()
  })

  it('goes to a base of its own side\'s itself', () => {
    expect(applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: carriers.id, destination: world.data.bases['hilo']!.position, base: 'hilo' }).ok).toBe(true)
    expect(distanceNmi(carriers.route.at(-1)!, world.data.bases['hilo']!.position)).toBeLessThan(0.1)
  })

  it('told to return to base, is under way at once', () => {
    warship.route = []
    warship.speedKnots = 0
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: warship.id, mission: { kind: 'retire', base: 'pearl-harbor' } })).toEqual({ ok: true })
    expect(warship.route.length).toBeGreaterThan(0)
    expect(warship.speedKnots).toBeGreaterThan(0)
  })
})
