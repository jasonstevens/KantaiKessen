import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import type { ShipState, SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import { type Position, destination } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type BenchForce, benchState, openBench } from './bench.ts'
import { applyTorpedoHit, condition, damageStep, ensureDamage, modelOf } from './damage.ts'
import { goesOff, launchTorpedoes, stepTorpedoes } from './torpedo.ts'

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

describe('a force hit by night', () => {
  it('stands on for some minutes when it is not its own guide that is hit, and turns away at once when it is', () => {
    const modeWith = (hit: string, seconds: number): string | undefined => {
      const state = meeting(NIGHT, { ships: ['chokai', 'aoba'] }, { ships: ['vincennes', 'quincy', 'astoria'], surprised: true }, 3)
      openBench(world, state)
      const ship = shipOf(state, hit)
      ensureDamage(ship, modelOf(world.data, hit)!.model).shellHits = 1
      state.taskForces[1]!.orders = undefined
      advanceSeconds(state, world, 1)
      state.taskForces[1]!.caughtAt = state.time
      for (const other of ['chokai', 'aoba']) shipOf(state, other).rounds = [0, 0, 0, 0, 0]
      advanceSeconds(state, world, seconds)
      return state.taskForces[1]!.battle?.mode
    }
    expect(modeWith('astoria', 60)).toBe('close')
    expect(modeWith('vincennes', 60)).toBe('openOut')
  })
})

describe('a night action', () => {
  it('goes to pieces and is broken off, though both sides could fight on', () => {
    // Eight seeds, for one tells little: of sixteen, fourteen are broken off inside ninety minutes and all in two and a half
    // hours, before the damage model was rebuilt and after.
    let brokenOff = 0
    for (let seed = 1; seed <= 8; seed++) {
      const state = meeting(NIGHT, { ships: ['nachi', 'haguro', 'myoko', 'ashigara'] }, { ships: ['san-francisco', 'portland', 'minneapolis', 'new-orleans'] }, 3, seed)
      advanceSeconds(state, world, 5400)
      expect(state.messages.length).toBeGreaterThan(0)
      if (state.salvos.length === 0 && state.taskForces.every(({ battle }) => battle === undefined || battle.mode === 'retire')) brokenOff++
    }
    expect(brokenOff).toBeGreaterThanOrEqual(6)
  }, 60_000)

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

describe('American torpedoes', () => {
  const sound = timeFromGmt(1944, 6, 1)
  const share = (id: string, time: number, square: number, draughtM: number): number => {
    let state = 17
    const random = (): number => (state = (state * 16807) % 2147483647) / 2147483647
    let hits = 0
    for (let shot = 0; shot < 2000; shot++) if (goesOff(world.data.torpedoes[id]!, time, square, draughtM, random)) hits++
    return hits / 2000
  }

  it('pass under small ships and fail on square hits until each fault is put right', () => {
    const mark15 = 'usn-21in-mark-15'
    expect(share(mark15, NIGHT, 1, 4)).toBeLessThan(share(mark15, NIGHT, 1, 9))
    expect(share(mark15, NIGHT, 1, 9)).toBeLessThan(share(mark15, NIGHT, 0, 9))
    expect(share(mark15, NIGHT, 0, 9)).toBeLessThan(0.7)
    expect(share(mark15, sound, 1, 4)).toBeGreaterThan(0.9)
  })
})

describe('torpedo tubes along the sides', () => {
  it('fire once to each side: a ship can\'t fire those of her far side at the same target', () => {
    const state = meeting(DAY, { ships: ['aoba'], heading: 90 }, { ships: ['san-francisco'] }, 5)
    openBench(world, state)
    const aoba = shipOf(state, 'aoba')
    const found = modelOf(world.data, 'aoba')!
    const fire = (): number => launchTorpedoes(state, world, aoba, found.shipClass, condition(found.shipClass, found.model, aoba.damage), shipOf(state, 'san-francisco'), false)
    aoba.battle!.heading = 90
    const first = fire()
    expect(first).toBeGreaterThan(0)
    expect(fire()).toBe(0)
    aoba.battle!.heading = 270
    expect(fire()).toBe(first)
  })
})

describe('a large torpedo', () => {
  /** The share of so many ships lost within four hours of so many hits. */
  const lost = (id: string, hits: number, ships: number): number => {
    let count = 0
    for (let seed = 1; seed <= ships; seed++) {
      const state = meeting(DAY, { ships: ['aoba'] }, { ships: [id] }, 200, seed)
      const ship = shipOf(state, id)
      for (let hit = 0; hit < hits; hit++) applyTorpedoHit({ state, world }, ship, { warheadKg: 490, along: ((seed * 7919 + hit * 5051) % 1000) / 1000, from: 'port' })
      for (let step = 0; step < 1440 && !ship.sunk; step++) {
        state.time += 10
        damageStep({ state, world }, ship, 10)
      }
      if (ship.sunk) count++
    }
    return count / ships
  }

  it('sinks a cruiser now and then, and two of them far oftener', () => {
    // One is a few in a hundred, by her magazines alone, so it takes a hundred to see any.
    const one = lost('java', 1, 96)
    expect(one).toBeGreaterThan(0)
    expect(one).toBeLessThan(0.5)
    expect(lost('java', 2, 24)).toBeGreaterThan(one + 5 / 24)
  }, 60_000)
})

describe('a carrier with her hangar alight', () => {
  it('with no water is left to a salvage party and fought for hours before she is given up; with it, is neither', () => {
    // Akagi's hangar burning from end to end, her pumps and all her power gone; hoses from a ship alongside, or none.
    // By September her sisters had a diesel fire pump (`crews/`), so the day matters.
    const fought = (alongside: boolean, seed: number) => {
      const state = meeting(timeFromGmt(1942, 6, 4), { ships: ['akagi', 'yukikaze'] }, { ships: ['san-francisco'] }, 200, seed)
      const akagi = shipOf(state, 'akagi')
      const { model } = modelOf(world.data, 'akagi')!
      const damage = ensureDamage(akagi, model)
      damage.hangarLoad = 1
      for (const system of model.systems) if (['boiler', 'dieselGenerator', 'generator', 'pump'].includes(system.kind)) damage.systems[system.index] = 0
      for (const c of model.compartments) if (c.kind === 'hangar') damage.fire[c.index] = 1
      if (alongside) damage.alongside = true
      const from = state.time
      while (damage.abandoned === undefined && !akagi.sunk && state.time - from < 6 * 3600) {
        state.time += 10
        damageStep({ state, world }, akagi, 10)
      }
      return { party: damage.salvageParty === undefined ? undefined : damage.salvageParty - from, held: state.time - from }
    }
    for (const seed of [1, 2, 3, 4]) {
      const alone = fought(false, seed)
      // Hit at 10:26, most of her crew were off her at 13:50.
      expect(alone.party).toBeGreaterThan(600)
      expect(alone.party).toBeLessThan(3.5 * 3600)
      expect(alone.held).toBeGreaterThan(3 * 3600)
      expect(fought(true, seed)).toEqual({ party: undefined, held: 6 * 3600 })
    }
  })
})
