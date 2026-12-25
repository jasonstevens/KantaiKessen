import { describe, expect, it } from 'vitest'
import { gunsOf } from '../land/guns.ts'
import { timeOfDate } from '../data/check.ts'
import { classOf } from '../logistics/fuel.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { destination, distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { awaitsGunfire, couldSilence, gunsOverBeach } from './gunfire.ts'
import { dayOfTheatre } from './theatre.ts'

const world = loadWorld()
const baseOf = (state: SimState, id: string) => state.bases.find(base => base.id === id)!

/** November 1943 with Tarawa Japan's, 2,600 men thought there, and the Allies' men and transports at Funafuti with so many old battleships. */
function tarawa(battleships: number): SimState {
  const state = createWar(world, '1942-06-08', 1)
  state.time = timeOfDate('1943-11-20')
  state.squadrons = []
  state.taskForces = []
  state.contests = []
  Object.assign(state.estimates.allies, { fields: {}, groups: [] })
  const kept = [['battleship', battleships], ['destroyer', 14]].flatMap(([type, count]) => state.ships.filter(ship => ship.side === 'allies' && !ship.sunk && !ship.elsewhere && classOf(world.data, ship.id)?.type === type).slice(0, count as number))
  state.ships = kept
  for (const ship of kept) {
    for (const each of ['damage', 'laidUp', 'taskForceId', 'withdraw'] as const) delete ship[each]
    Object.assign(ship, { base: 'funafuti', fuelTons: classOf(world.data, ship.id)!.fuel.tons })
  }
  for (const base of state.bases) {
    base.side = base.id === 'tarawa' ? 'japan' : 'allies'
    for (const each of ['ashore', 'landedOn', 'lostAt', 'taken'] as const) delete base[each]
    Object.assign(base, { garrison: [], shipping: {} })
    for (const field of base.fields ?? []) field.open = true
  }
  baseOf(state, 'tarawa').garrison = [{ unitId: 'sasebo-7th-special-naval-landing-force', men: 2600 }]
  state.estimates.allies.garrisons.tarawa = { men: 2600, quality: 1, asOf: state.time, from: 'fought' }
  Object.assign(baseOf(state, 'funafuti'), { suppliesTons: 50_000, oilTons: 200_000, shipping: { 'attack-transport': 16 }, garrison: [{ unitId: '2nd-marine-division', men: 16_000 }] })
  return state
}
const force = (state: SimState, kind: string): TaskForce | undefined => state.taskForces.find(each => each.side === 'allies' && each.mission?.kind === kind)
const working = (state: SimState): number => gunsOf(state, world, baseOf(state, 'tarawa')).filter(each => each.record.role !== 'antiAircraft').reduce((sum, each) => sum + each.working, 0)

describe('guns over a beach', () => {
  it('are those of an islet, and not of a coast men can land along out of their arc', () => {
    const state = tarawa(2)
    expect(gunsOverBeach(state, world, 'allies', baseOf(state, 'tarawa'))!.calibreMm).toBeGreaterThan(200)
    expect(gunsOverBeach(state, world, 'japan', baseOf(state, 'tarawa'))).toBeUndefined()
    const opening = createWar(world, '1941-12-08', 1)
    expect(gunsOverBeach(opening, world, 'japan', baseOf(opening, 'hong-kong'))).toBeUndefined()
    expect(gunsOverBeach(opening, world, 'japan', baseOf(opening, 'wake'))!.calibreMm).toBe(127)
  })

  it('hold a landing that has no heavier ones to shell them with', () => {
    const state = tarawa(0)
    dayOfTheatre(state, world)
    expect(force(state, 'invade')).toBeUndefined()
    expect(state.plans.find(plan => plan.kind === 'landing' && plan.base === 'tarawa')?.why).toContain('cover its beaches')
  })

  it('are shelled by the covering force before the transports come within their reach', () => {
    const state = tarawa(2)
    dayOfTheatre(state, world)
    const [landing, cover] = [force(state, 'invade')!, force(state, 'cover')!]
    const guns = gunsOverBeach(state, world, 'allies', baseOf(state, 'tarawa'))!
    expect(couldSilence(world, cover.shipIds, guns)).toBe(true)
    expect(couldSilence(world, cover.shipIds.filter(id => classOf(world.data, id)!.type !== 'battleship'), guns)).toBe(false)
    const before = working(state)
    const at = world.data.bases.tarawa!.position
    // Both a morning's steaming off, the transports the nearer.
    for (const [each, nmi] of [[landing, 60], [cover, 80]] as const) Object.assign(each, { position: destination(at, 150, nmi), route: [] })
    let nearest = Infinity
    const mission = cover.mission as { shelled?: number }
    for (let hour = 0; hour < 48 && (mission.shelled === undefined || cover.bombarding); hour++) {
      advanceSeconds(state, world, 3600)
      nearest = Math.min(nearest, distanceNmi(landing.position, at))
    }
    expect(mission.shelled).toBeDefined()
    expect(nearest).toBeGreaterThan(guns.nmi)
    expect(working(state)).toBeLessThan(before / 2)
    expect(awaitsGunfire(state, world, landing, landing.mission as { kind: 'invade'; base: string; home: string }, baseOf(state, 'tarawa'))).toBe('go')
  })

  it('turn a landing back whose covering force is gone', () => {
    const state = tarawa(2)
    dayOfTheatre(state, world)
    const landing = force(state, 'invade')!
    state.taskForces = state.taskForces.filter(each => each.mission?.kind !== 'cover')
    landing.position = destination(world.data.bases.tarawa!.position, 150, 30)
    expect(awaitsGunfire(state, world, landing, landing.mission as { kind: 'invade'; base: string; home: string }, baseOf(state, 'tarawa'))).toBe('home')
  })
})
