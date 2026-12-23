import { describe, expect, it } from 'vitest'
import { tubesOf } from '../combat/torpedo.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { classOf } from '../logistics/fuel.ts'
import { menOf } from '../logistics/supply.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { destination, distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { lightAt } from '../world/sky.ts'
import { dayOfContests, goTo, nightAt, wayBySea } from './contest.ts'
import { dayOfRuns, hourOfRun, landsByRun } from './runs.ts'

const world = loadWorld()
const unit = Object.keys(world.data.groundUnits).find(id => world.data.groundUnits[id]!.quality === undefined)!
const GUADALCANAL = world.data.bases.guadalcanal!.position
const baseOf = (state: SimState, id: string) => state.bases.find(base => base.id === id)!

/** Japan ashore on Guadalcanal in June 1942, a field of the Allies' there, and eight destroyers and men at the Shortlands. */
function fight(ashore = 2000, garrison = 12_000, day = true): SimState {
  const state = createWar(world, '1942-06-08', 4)
  state.taskForces = []
  state.contacts = []
  state.squadrons = []
  state.flotillas = []
  for (const ship of state.ships) if (ship.taskForceId !== undefined) {
    delete ship.taskForceId
    ship.base = ship.side === 'japan' ? 'kure' : 'pearl-harbor'
  }
  const base = baseOf(state, 'guadalcanal')
  base.side = 'allies'
  base.garrison = [{ unitId: unit, men: garrison }]
  base.suppliesTons = 5000
  if (ashore > 0) base.ashore = { side: 'japan', troops: [{ unitId: unit, men: ashore }], since: state.time - 3 * SECONDS_PER_DAY, suppliesTons: 500 }
  state.estimates.japan.garrisons.guadalcanal = { men: garrison, quality: 1, asOf: state.time, from: 'fought' }
  state.estimates.allies.groups = []
  state.estimates.japan.groups = []
  state.estimates.japan.fields = day ? { guadalcanal: { aircraft: 60, asOf: state.time } } : {}
  const shortland = baseOf(state, 'shortland')
  shortland.side = 'japan'
  shortland.oilTons = 6000
  shortland.suppliesTons = 2000
  shortland.garrison = [{ unitId: unit, men: 5000 }]
  const destroyers = state.ships.filter(ship => ship.side === 'japan' && !ship.laidUp && !ship.elsewhere && !ship.withdraw && classOf(world.data, ship.id)?.type === 'destroyer' && classOf(world.data, ship.id)!.machinery.maxSpeedKnots >= 34).slice(0, 8)
  for (const ship of destroyers) {
    ship.base = 'shortland'
    ship.fuelTons = classOf(world.data, ship.id)!.fuel.tons
    delete ship.damage
  }
  dayOfContests(state, world)
  dayOfRuns(state, world, 'japan')
  return state
}

const runs = (state: SimState): TaskForce[] => state.taskForces.filter(each => each.mission?.kind === 'run')

/** An hour of the war, the field at Guadalcanal still believed in use: the test has no aircraft for the staff to see. */
function hour(state: SimState): void {
  if (state.estimates.japan.fields.guadalcanal) state.estimates.japan.fields.guadalcanal.asOf = state.time
  advanceSeconds(state, world, 3600)
}

describe('fast runs', () => {
  it('take men in by night in destroyers, never enter port there, and are home by the next noon', () => {
    const state = fight()
    for (let each = 0; each < 24 && runs(state).length === 0; each++) hour(state)
    const run = runs(state)[0]!
    expect(run.shipIds).toHaveLength(8)
    // Six carry a hundred and fifty men each, and two screen.
    expect(menOf(run.cargo!.troops)).toBe(900)
    const before = menOf(baseOf(state, 'guadalcanal').ashore!.troops)
    let arrived: number | undefined
    let after = before
    for (let each = 0; each < 40 && state.taskForces.includes(run); each++) {
      hour(state)
      if (arrived === undefined && distanceNmi(run.position, GUADALCANAL) <= 10) arrived = state.time
      after = Math.max(after, menOf(baseOf(state, 'guadalcanal').ashore?.troops ?? []))
      expect(state.ships.some(ship => ship.side === 'japan' && ship.base === 'guadalcanal')).toBe(false)
    }
    const { dusk } = nightAt(arrived!, GUADALCANAL)
    expect((arrived! - dusk) / 3600).toBeGreaterThanOrEqual(2)
    expect((arrived! - dusk) / 3600).toBeLessThanOrEqual(5)
    expect(after - before).toBeGreaterThan(700)
    expect(state.taskForces).not.toContain(run)
    expect((state.time - dusk) / 3600).toBeLessThan(18)
    expect(state.ships.filter(ship => run.shipIds.includes(ship.id)).every(ship => ship.base === 'shortland')).toBe(true)
  })

  it('sail the night before where the way takes most of a day, and are not turned back for the dawn between', () => {
    // From Rabaul, 561 miles off: twenty hours at a run's speed, so it is dark when they sail and dark when they arrive.
    const state = fight()
    for (const base of state.bases) if (base.side === 'japan') base.oilTons = 0
    const rabaul = baseOf(state, 'rabaul')
    Object.assign(rabaul, { side: 'japan', oilTons: 20_000, suppliesTons: 5000, garrison: [{ unitId: unit, men: 5000 }] })
    for (const ship of state.ships) if (ship.base === 'shortland') ship.base = 'rabaul'
    dayOfRuns(state, world, 'japan')
    expect(state.contests.find(each => each.side === 'japan')!.staging).toBe('rabaul')
    for (let each = 0; each < 30 && runs(state).length === 0; each++) hour(state)
    const run = runs(state)[0]!
    expect(nightAt(state.time, GUADALCANAL).dusk).toBeLessThanOrEqual(state.time)
    let nearest = Infinity
    for (let each = 0; each < 30 && state.taskForces.includes(run); each++) {
      hour(state)
      nearest = Math.min(nearest, distanceNmi(run.position, GUADALCANAL))
    }
    expect(nearest).toBeLessThanOrEqual(10)
  })

  it('are timed by the way they go, and weighed on it for the hours they will be there and not for a day', () => {
    const state = createWar(world, '1941-12-08', 4)
    state.squadrons = []
    for (const side of ['allies', 'japan'] as const) Object.assign(state.estimates[side], { fields: {}, groups: [] })
    const [from, to] = [world.data.bases.singapore!.position, world.data.bases['kota-bharu']!.position]
    const force = state.taskForces.find(each => each.side === 'allies' && each.shipIds.some(id => classOf(world.data, id)?.type === 'destroyer'))!
    force.shipIds = force.shipIds.filter(id => classOf(world.data, id)?.type === 'destroyer')
    Object.assign(force, { position: { ...from }, route: [], staff: true })
    delete force.cargo
    const way = wayBySea(world, from, to)
    // Battleships that could be there within the day, but not before the run is away again.
    state.estimates.allies.groups = [{ at: destination(to, 45, 450), types: { battleship: 6 }, asOf: state.time, from: 'contact' }]
    expect(way).toBeGreaterThan(distanceNmi(from, to) * 1.1)
    const start = state.time
    let late = 0
    for (let each = 0; each < 24; each++) {
      state.time = start + each * 3600
      const mission = { kind: 'run' as const, base: 'kota-bharu', home: 'singapore' }
      Object.assign(force, { position: { ...from }, route: [], mission })
      goTo(world, force, to, 0, 28)
      const dark = lightAt(state.time + (way / 28) * 3600, to).daylight < 0.5
      if (dark && lightAt(state.time + (distanceNmi(from, to) / 28) * 3600, to).daylight >= 0.5) late++
      hourOfRun(state, world, force, mission)
      expect((mission as { back?: boolean }).back === true).toBe(!dark)
    }
    expect(late).toBeGreaterThan(0)
  })

  it('are not made where the enemy does not hold the day, nor without ships for them', () => {
    const quiet = fight(2000, 12_000, false)
    expect(quiet.contests.find(each => each.side === 'japan')?.runs).toBeUndefined()
    const none = fight()
    for (const ship of none.ships) if (ship.base === 'shortland') ship.base = 'kure'
    for (let each = 0; each < 24; each++) hour(none)
    expect(runs(none)).toHaveLength(0)
  })

  it('leave the reloads for the torpedoes ashore when they carry stores, and have them back in port', () => {
    const state = fight()
    baseOf(state, 'guadalcanal').ashore!.suppliesTons = 0
    for (let each = 0; each < 24 && runs(state).length === 0; each++) hour(state)
    const run = runs(state)[0]!
    expect(run.cargo!.suppliesTons).toBeGreaterThan(0)
    const loaded = run.shipIds.map(id => state.ships.find(ship => ship.id === id)!).filter(ship => ship.reloads)
    expect(loaded.length).toBeGreaterThan(0)
    for (const ship of loaded) {
      expect(ship.reloads!.every(count => count === 0)).toBe(true)
      expect(tubesOf(ship, classOf(world.data, ship.id)!).some(count => count > 0)).toBe(true)
    }
    for (let each = 0; each < 44 && state.taskForces.includes(run); each++) hour(state)
    hour(state)
    for (const ship of loaded.filter(each => each.base !== undefined)) expect(ship.reloads).toBeUndefined()
  })

  it('bring stores in drums where the enemy has met the last two, and a fifth of them is found', () => {
    const state = fight()
    const base = baseOf(state, 'guadalcanal')
    base.ashore!.suppliesTons = 0
    state.contests.find(each => each.side === 'japan')!.met = 2
    for (let each = 0; each < 24 && runs(state).length === 0; each++) hour(state)
    const run = runs(state)[0]!
    expect(run.mission).toMatchObject({ kind: 'run', drums: true })
    expect(run.cargo!.troops).toHaveLength(0)
    const carried = run.cargo!.suppliesTons
    expect(carried).toBe(180)
    for (let each = 0; each < 40 && run.cargo; each++) {
      base.ashore!.suppliesTons = 0
      hour(state)
    }
    expect(base.ashore!.suppliesTons).toBeGreaterThan(carried * 0.1)
    expect(base.ashore!.suppliesTons).toBeLessThanOrEqual(carried * 0.2)
  })

  it('bring away men who have been given up', () => {
    const state = fight(500)
    const base = baseOf(state, 'guadalcanal')
    Object.assign(base.ashore!, { suppliesTons: 0, heldSince: state.time - 30 * SECONDS_PER_DAY, ordered: false, takeOff: true })
    dayOfRuns(state, world, 'japan')
    for (let each = 0; each < 24 && runs(state).length === 0; each++) hour(state)
    const run = runs(state)[0]!
    expect(run.mission).toMatchObject({ kind: 'run', off: true })
    const there = menOf(baseOf(state, 'shortland').garrison)
    for (let each = 0; each < 40 && state.taskForces.includes(run); each++) hour(state)
    expect(base.ashore).toBeUndefined()
    expect(menOf(baseOf(state, 'shortland').garrison)).toBeGreaterThan(there + 300)
  })

  it('take in a small first landing where the enemy holds the day, and no other', () => {
    const state = fight(0, 400)
    const base = baseOf(state, 'guadalcanal')
    expect(landsByRun(state, world, 'japan', base, 1000)).toBe(true)
    expect(landsByRun(state, world, 'japan', base, 3000)).toBe(false)
    expect(landsByRun(fight(0, 400, false), world, 'japan', base, 1000)).toBe(false)
  })

  it('are ordered by what the staff believes, whatever the enemy has at sea', () => {
    const plan = (moved: boolean): unknown => {
      const state = fight()
      if (moved) for (const ship of state.ships) if (ship.side === 'allies' && ship.base === 'pearl-harbor') ship.base = 'espiritu-santo'
      for (let each = 0; each < 24 && runs(state).length === 0; each++) {
        dayOfRuns(state, world, 'japan')
        hour(state)
      }
      return runs(state).map(each => [each.name, each.shipIds, each.mission])
    }
    expect(plan(true)).toEqual(plan(false))
  })
})
