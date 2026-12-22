import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import type { ShipState, SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import { type Position, destination } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type BenchForce, benchState } from './bench.ts'
import { stepTorpedoes } from './torpedo.ts'

const world = loadWorld()
/** Open water north-east of the Solomons, clear of land on every side. */
const OPEN: Position = { lat: -5, lon: 162 }
const NIGHT = timeFromGmt(1942, 11, 12, 14, 48)
const DAY = timeFromGmt(1942, 11, 12, 1, 0)

const shipOf = (state: SimState, id: string): ShipState => state.ships.find(ship => ship.id === id)!
const at = (nmi: number, bearing = 0): Position => destination(OPEN, bearing, nmi)

function meeting(time: number, japan: Partial<BenchForce> & { ships: string[] }, allies: Partial<BenchForce> & { ships: string[] }, nmi: number, seed = 4): SimState {
  return benchState(world, seed, time, [
    { side: 'japan', name: 'North', position: at(nmi), heading: 180, speedKnots: 20, ...japan },
    { side: 'allies', name: 'South', position: OPEN, heading: 0, speedKnots: 20, ...allies },
  ])
}

describe('secondary batteries', () => {
  it('fire on destroyers that come within their reach, and use their own shells', () => {
    const state = meeting(DAY, { ships: ['kirishima'] }, { ships: ['fletcher', 'obannon'] }, 9)
    advanceSeconds(state, world, 1200)
    const kirishima = shipOf(state, 'kirishima')
    expect(kirishima.secondaryRounds).toBeDefined()
    expect(kirishima.secondaryRounds![0]).toBeLessThan(200)
  })
})

describe('a force caught unready', () => {
  it('does not fire until its crews have closed up, well after its first ship is hit', () => {
    const state = meeting(NIGHT, { ships: ['aoba', 'furutaka'], surprised: true, track: [] }, { ships: ['san-francisco', 'helena', 'boise'] }, 2.2)
    const fired = (): boolean => ['aoba', 'furutaka'].some(id => shipOf(state, id).rounds !== undefined || shipOf(state, id).tubes?.some(count => count < 4) === true)
    let hitAt: number | undefined
    let firedAt: number | undefined
    for (let second = 0; second < 1500 && firedAt === undefined; second += 10) {
      advanceSeconds(state, world, 10)
      if (hitAt === undefined && ['aoba', 'furutaka'].some(id => shipOf(state, id).damage)) hitAt = state.time
      if (hitAt !== undefined && firedAt === undefined && fired()) firedAt = state.time
    }
    expect(hitAt).toBeDefined()
    expect(firedAt === undefined || firedAt - hitAt! > 120).toBe(true)
  })
})

describe('a night action', () => {
  it('goes to pieces and is broken off, though both sides could fight on', () => {
    const state = meeting(NIGHT, { ships: ['nachi', 'haguro', 'myoko', 'ashigara'] }, { ships: ['san-francisco', 'portland', 'minneapolis', 'new-orleans'] }, 3)
    advanceSeconds(state, world, 5400)
    for (const taskForce of state.taskForces) expect(['retire', undefined]).toContain(taskForce.battle?.mode)
    const last = state.messages.length
    expect(last).toBeGreaterThan(0)
    expect(state.salvos).toHaveLength(0)
  })

  it('is not hurried by day, when a commander can see what he is about', () => {
    const state = meeting(DAY, { ships: ['nachi', 'haguro'] }, { ships: ['san-francisco', 'portland'] }, 10)
    advanceSeconds(state, world, 1800)
    for (const taskForce of state.taskForces) expect(taskForce.battle?.confusion ?? 0).toBe(0)
  })
})

describe('a destroyer attack', () => {
  it('goes in to fire torpedoes, then turns away', () => {
    const state = meeting(NIGHT, { ships: ['kirishima', 'nagara'] }, { ships: ['fletcher', 'obannon', 'nicholas', 'de-haven-fletcher'].filter(id => world.data.ships[id]) }, 5)
    const flotilla = state.taskForces[1]!
    let turned = false
    for (let minute = 0; minute < 40 && !turned; minute++) {
      advanceSeconds(state, world, 60)
      turned = flotilla.battle?.torpedoesAt !== undefined && (flotilla.battle.mode === 'openOut' || flotilla.battle.mode === 'retire')
    }
    expect(turned).toBe(true)
  })
})

describe('a torpedo fired too close', () => {
  it('has not armed when it strikes, and does no harm', () => {
    const strikes = (armsInNmi: number | undefined): string[] => {
      const state = meeting(DAY, { ships: ['kirishima'] }, { ships: ['fletcher'] }, 0.3)
      const target = shipOf(state, 'kirishima')
      target.battle = { position: at(0.15), heading: 90, speedKnots: 0, orderedHeading: 90, orderedSpeed: 0, turnRate: 0, solution: 0.1, nextFire: [] }
      const found: string[] = []
      for (let id = 0; id < 20; id++) state.torpedoes.push({ id, side: 'allies', firerId: 'fletcher', torpedo: 'usn-21in-mark-15', position: OPEN, course: 0, knots: 45, runLeftNmi: 3, ...(armsInNmi !== undefined && { armsInNmi }) })
      for (let second = 0; second < 30; second++) found.push(...stepTorpedoes(state, world, [target], 1).map(event => event.kind))
      return found
    }
    expect(strikes(0.22)).toEqual(Array.from({ length: 20 }, () => 'dud'))
    expect(strikes(undefined)).toContain('hit')
  })
})
