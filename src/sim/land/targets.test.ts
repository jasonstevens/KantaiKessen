import { describe, expect, it } from 'vitest'
import { runOnField } from '../air/attack.ts'
import type { Flight } from '../air/types.ts'
import { hourOfBombardments } from '../combat/bombard.ts'
import { applyCommand } from '../command.ts'
import { menOf } from '../logistics/supply.ts'
import type { BaseState, SimState } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { destination } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { loadWorld } from '../world/testWorld.ts'
import { gunsOf } from './guns.ts'
import { hourOfSupport } from './invasion.ts'
import { burnStores, foughtFor, pressed, shellTroops, supportAgainst } from './targets.ts'

const world = loadWorld()
const opening = createWar(world, '1942-06-08', 1)
const REGULARS = Object.keys(world.data.groundUnits).find(id => world.data.groundUnits[id]!.navy === 'japan' && world.data.groundUnits[id]!.quality === undefined)!
const AT = world.data.bases['wake']!.position

/** Two American battleships so far off Japanese Wake, its guns of 1943 all there, by day or by night. */
function off(nmi: number, night = false): { state: SimState; base: BaseState; force: TaskForce } {
  const state = structuredClone(opening)
  Object.assign(state, { taskForces: [], flights: [], time: Date.parse('1943-07-10T00:00:00Z') / 1000 })
  while ((lightAt(state.time, AT).daylight < 0.5) !== night) state.time += 3600
  state.time += 3 * 3600
  const base = state.bases.find(each => each.id === 'wake')!
  Object.assign(base, { side: 'japan', suppliesTons: 4000, oilTons: 3000, garrison: [{ unitId: REGULARS, men: 3000 }] })
  const ships = state.ships.filter(ship => ship.side === 'allies' && !ship.sunk && world.data.classes[world.data.ships[ship.id]?.class ?? '']?.type === 'battleship').slice(0, 2)
  const force = { id: state.nextId++, side: 'allies', name: 'Bombardment Group', position: destination(AT, 180, nmi), heading: 0, speedKnots: 12, shipIds: ships.map(ship => ship.id), route: [], outOfFuel: false } as TaskForce
  for (const ship of ships) {
    delete ship.base
    delete ship.damage
    delete ship.rounds
    ship.taskForceId = force.id
  }
  state.taskForces.push(force)
  return { state, base, force }
}
type What = 'airfield' | 'guns' | 'stores' | 'troops'
function bombard(state: SimState, force: TaskForce, what: What): void {
  expect(applyCommand(state, world, force.side, { type: 'OrderBombardment', taskForceId: force.id, baseId: 'wake', what })).toEqual({ ok: true })
  for (let hour = 0; hour < 3 && force.bombarding; hour++) {
    hourOfBombardments(state, world)
    state.time += 3600
  }
}
const working = (state: SimState, base: BaseState): number => gunsOf(state, world, base).reduce((sum, each) => sum + each.working, 0)

describe('a bombardment of part of a base', () => {
  it('of its guns puts them out close in by day, and hardly any from far off or by night', () => {
    const out = (nmi: number, night: boolean): number => {
      const { state, base, force } = off(nmi, night)
      const before = working(state, base)
      expect(before).toBeGreaterThan(0)
      bombard(state, force, 'guns')
      return (before - working(state, base)) / before
    }
    const close = out(2, false)
    expect(close).toBeGreaterThan(0.4)
    expect(out(9, false)).toBeLessThan(close / 2)
    expect(out(2, true)).toBeLessThan(close)
  })

  it('of its stores burns supplies and oil, and of its men costs him some, never a tenth in a day', () => {
    const stores = off(5)
    bombard(stores.state, stores.force, 'stores')
    expect(stores.base.suppliesTons).toBeLessThan(4000)
    expect(stores.base.oilTons).toBeLessThan(3000)
    const troops = off(2)
    bombard(troops.state, troops.force, 'troops')
    const left = menOf(troops.base.garrison)
    expect(left).toBeLessThan(3000)
    expect(left).toBeGreaterThanOrEqual(2700 - 5)
  })

  it('at a base of its own side falls only on the enemy ashore there', () => {
    const { state, base, force } = off(2)
    base.side = 'allies'
    const order = (what: What) => applyCommand(state, world, 'allies', { type: 'OrderBombardment', taskForceId: force.id, baseId: 'wake', what })
    expect(order('troops')).toEqual({ ok: false, reason: 'No enemy is ashore there.' })
    base.ashore = { side: 'japan', troops: [{ unitId: REGULARS, men: 2000 }], since: state.time, suppliesTons: 100 }
    expect(order('guns')).toEqual({ ok: false, reason: 'That base is yours.' })
    bombard(state, force, 'troops')
    expect(menOf(base.ashore.troops)).toBeLessThan(2000)
    expect(menOf(base.garrison)).toBe(3000)
  })
})

describe('fire on men', () => {
  it('tilts the day\'s fight against them, by a quarter at the most, and more for few men than for many', () => {
    const { base } = off(20)
    expect(supportAgainst(base, 'japan')).toBe(1)
    shellTroops(base, 'japan', 3, 1)
    const some = supportAgainst(base, 'japan')
    expect(some).toBeGreaterThan(1)
    expect(some).toBeLessThan(1.25)
    shellTroops(base, 'japan', 1000, 1)
    expect(supportAgainst(base, 'japan')).toBe(1.25)
    expect(supportAgainst(base, 'allies')).toBe(1)
  })

  it('comes unasked by day from warships off a beach their men are fighting on, out of their magazines, and never by night', () => {
    const day = off(5)
    day.base.ashore = { side: 'allies', troops: [{ unitId: REGULARS, men: 4000 }], since: day.state.time, suppliesTons: 1000 }
    hourOfSupport(day.state, world)
    expect(day.base.fire?.japan).toBeGreaterThan(0)
    expect(day.state.ships.filter(ship => day.force.shipIds.includes(ship.id)).every(ship => ship.rounds !== undefined)).toBe(true)
    const dark = off(5, true)
    dark.base.ashore = { side: 'allies', troops: [{ unitId: REGULARS, men: 4000 }], since: dark.state.time, suppliesTons: 1000 }
    hourOfSupport(dark.state, world)
    expect(dark.base.fire).toBeUndefined()
  })
})

describe('a raid on part of a base', () => {
  const raid = (what: 'guns' | 'stores' | 'troops'): { state: SimState; base: BaseState; done: number } => {
    const { state, base } = off(200)
    const bomber = state.squadrons.find(squadron => squadron.side === 'allies' && (world.data.aircraft[squadron.aircraft]?.bombs?.kg ?? 0) >= 400)!
    const flight = { id: 1, side: 'allies', parts: [{ squadronId: bomber.id, count: 40 }], home: bomber.home } as unknown as Flight
    const run = runOnField(state, world, flight, { part: 0, count: 40, kind: 'dive', at: state.time, from: 0 }, 'wake', what, false, false)!
    return { state, base, done: run.done! }
  }
  it('puts out guns, burns stores or costs men, and wrecks nothing else', () => {
    const guns = raid('guns')
    expect(guns.done).toBeGreaterThan(0)
    expect(guns.base.airfieldDamage ?? 0).toBe(0)
    const stores = raid('stores')
    expect(stores.done).toBeCloseTo(7000 - stores.base.suppliesTons - stores.base.oilTons, 0)
    const troops = raid('troops')
    expect(menOf(troops.base.garrison)).toBe(3000 - troops.done)
  })
})

describe('stores under fire', () => {
  it('lose no more than half at a time', () => {
    const base = { suppliesTons: 100, oilTons: 50 } as BaseState
    expect(burnStores(base, 1000)).toBe(75)
    expect(base).toEqual({ suppliesTons: 50, oilTons: 25 })
  })
})

describe('the enemy ashore', () => {
  it('stops a base\'s work only when he is as strong as its garrison', () => {
    const { state, base } = off(20)
    expect(pressed(world.data, base)).toBe(false)
    base.ashore = { side: 'allies', troops: [{ unitId: REGULARS, men: 500 }], since: state.time, suppliesTons: 0 }
    expect(pressed(world.data, base)).toBe(false)
    base.ashore.troops[0]!.men = 3000
    expect(pressed(world.data, base)).toBe(true)
  })

  it('who are a beaten garrison in the hills leave the base to its holder until they attack', () => {
    const { state, base } = off(20)
    expect(foughtFor(base)).toBe(false)
    base.ashore = { side: 'allies', troops: [{ unitId: REGULARS, men: 9000 }], since: state.time, suppliesTons: 0, fellBack: true }
    expect(foughtFor(base)).toBe(false)
    expect(pressed(world.data, base)).toBe(false)
    base.ashore.attacks = true
    expect(foughtFor(base)).toBe(true)
    expect(pressed(world.data, base)).toBe(true)
    // A landing that holds its beach is a fight for the base all the same.
    delete base.ashore.fellBack
    delete base.ashore.attacks
    expect(foughtFor(base)).toBe(true)
  })
})
