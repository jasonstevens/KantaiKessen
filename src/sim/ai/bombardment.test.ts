import { describe, expect, it } from 'vitest'
import { hourOfBombardments } from '../combat/bombard.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { classOf } from '../logistics/fuel.ts'
import type { SimState } from '../state.ts'
import { type TaskForce, moveTaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { bombardTonight, turnsBack } from './bombardment.ts'
import { type Contest, nightAt } from './contest.ts'
import { hourOfMissions } from './theatre.ts'

const world = loadWorld()
const unit = Object.keys(world.data.groundUnits).find(id => world.data.groundUnits[id]!.quality === undefined)!
const GUADALCANAL = world.data.bases.guadalcanal!.position
const baseOf = (state: SimState, id: string) => state.bases.find(base => base.id === id)!
const speedOf = (id: string): number => classOf(world.data, id)!.machinery.maxSpeedKnots

/** Japan ashore at Guadalcanal, whose field has aircraft; its ships of June 1942 at Kure but for some at Truk, and men at the Shortlands. */
function fight(ships: Record<string, number>): { state: SimState; contest: Contest } {
  const state = createWar(world, '1942-06-08', 4)
  state.taskForces = []
  state.contacts = []
  state.squadrons = []
  state.flotillas = []
  for (const ship of state.ships) {
    if (ship.taskForceId !== undefined || ship.side === 'japan') ship.base = ship.side === 'japan' ? 'kure' : 'pearl-harbor'
    delete ship.taskForceId
  }
  const base = baseOf(state, 'guadalcanal')
  Object.assign(base, { side: 'allies', garrison: [{ unitId: unit, men: 12_000 }], suppliesTons: 5000 })
  base.ashore = { side: 'japan', troops: [{ unitId: unit, men: 3000 }], since: state.time - 3 * SECONDS_PER_DAY, suppliesTons: 1e5 }
  state.estimates.japan.garrisons.guadalcanal = { men: 12_000, quality: 1, asOf: state.time, from: 'fought' }
  for (const side of ['allies', 'japan'] as const) state.estimates[side].groups = []
  state.estimates.japan.fields = { guadalcanal: { aircraft: 60, asOf: state.time } }
  baseOf(state, 'shortland').garrison = [{ unitId: unit, men: 6000 }]
  for (const [type, count] of Object.entries(ships)) {
    const found = state.ships.filter(ship => ship.side === 'japan' && ship.base === 'kure' && !ship.laidUp && !ship.elsewhere && !ship.withdraw && classOf(world.data, ship.id)?.type === type && speedOf(ship.id) >= 30).slice(0, count)
    expect(found).toHaveLength(count)
    for (const ship of found) {
      ship.base = 'truk'
      ship.fuelTons = classOf(world.data, ship.id)!.fuel.tons
      delete ship.damage
    }
  }
  const contest: Contest = { side: 'japan', base: 'guadalcanal', since: state.time, role: 'attack', staging: 'shortland', runs: true, live: state.time }
  state.contests = [contest]
  return { state, contest }
}
const shelling = (state: SimState): TaskForce | undefined => state.taskForces.find(each => each.mission?.kind === 'bombard')
const count = (force: TaskForce, type: string): number => force.shipIds.filter(id => classOf(world.data, id)?.type === type).length
const heavies = (force: TaskForce): number => count(force, 'battlecruiser') + count(force, 'battleship')
/** What the class of the Kongō is called in the data. */
const FAST = classOf(world.data, 'kongo')!.type

/** An hour of the one force's war: it sails, has its mission's orders, and fires. */
function sailHour(state: SimState, force: TaskForce): void {
  moveTaskForce(force, 3600)
  state.time += 3600
  hourOfBombardments(state, world)
  hourOfMissions(state, world)
}

describe('the staff\'s bombardments', () => {
  it('are by two of the Kongō class where one would not keep the field out through the day, with a screen', () => {
    const { state, contest } = fight({ [FAST]: 3, destroyer: 8, lightCruiser: 1 })
    expect(bombardTonight(state, world, contest)).toBe(true)
    const force = shelling(state)!
    expect(heavies(force)).toBe(2)
    expect(count(force, 'destroyer')).toBeGreaterThanOrEqual(2)
    expect(contest.convoyAt).toBeGreaterThan(state.time)
  })

  it('are not sent unscreened, nor where more is believed there than they can stand up to, nor twice', () => {
    const bare = fight({ [FAST]: 2 })
    expect(bombardTonight(bare.state, world, bare.contest)).toBe(false)
    const strong = fight({ [FAST]: 2, destroyer: 8 })
    strong.state.estimates.japan.groups = [{ at: { ...GUADALCANAL }, types: { battleship: 5, heavyCruiser: 6 }, asOf: strong.state.time, from: 'contact' }] as unknown as SimState['estimates']['japan']['groups']
    expect(bombardTonight(strong.state, world, strong.contest)).toBe(false)
    expect(strong.state.plans.some(plan => plan.kind === 'bombard' && plan.standing === 'held')).toBe(true)
    const once = fight({ [FAST]: 3, destroyer: 12 })
    expect(bombardTonight(once.state, world, once.contest)).toBe(true)
    expect(bombardTonight(once.state, world, once.contest)).toBe(false)
  })

  it('arrive by night, fire, and are away from the enemy\'s aircraft by day', () => {
    const { state, contest } = fight({ [FAST]: 2, destroyer: 8 })
    bombardTonight(state, world, contest)
    const force = shelling(state)!
    let fired: number | undefined
    for (let hour = 0; hour < 24 * 6 && force.mission?.kind !== 'retire'; hour++) {
      sailHour(state, force)
      if (force.bombarding) fired ??= state.time
    }
    expect(fired).toBeDefined()
    const { dusk, dawn } = nightAt(fired!, GUADALCANAL)
    expect((fired! - dusk) / 3600).toBeGreaterThanOrEqual(2)
    expect((fired! - dusk) / 3600).toBeLessThanOrEqual(6)
    while (state.time < dawn + 5 * 3600) sailHour(state, force)
    expect(distanceNmi(force.position, GUADALCANAL)).toBeGreaterThan(170)
    expect(state.estimates.japan.fields.guadalcanal!.outUntil).toBeGreaterThan(fired!)
  })

  it('have a convoy timed on them turn back unless the field is believed out until dusk', () => {
    const { state } = fight({})
    const { dawn } = nightAt(state.time, GUADALCANAL)
    const { dusk } = nightAt(dawn + 6 * 3600, GUADALCANAL)
    const mission = (): Parameters<typeof turnsBack>[3] => ({ kind: 'invade', base: 'guadalcanal', home: 'shortland', dawn })
    state.time = dawn - 6 * 3600
    expect(turnsBack(state, world, 'japan', mission())).toBe(false)
    state.time = dawn - 3 * 3600
    expect(turnsBack(state, world, 'japan', mission())).toBe(true)
    state.estimates.japan.fields.guadalcanal!.outUntil = dawn + 3600
    expect(turnsBack(state, world, 'japan', mission())).toBe(true)
    state.estimates.japan.fields.guadalcanal!.outUntil = dusk + 3600
    expect(turnsBack(state, world, 'japan', mission())).toBe(false)
  })

  it('are ordered by what the staff believes, whatever the field holds', () => {
    const plan = (aircraft: number): unknown => {
      const { state, contest } = fight({ [FAST]: 2, destroyer: 8 })
      baseOf(state, 'guadalcanal').airfieldDamage = aircraft > 0 ? 0 : 1
      bombardTonight(state, world, contest)
      const force = shelling(state)
      return [force?.shipIds, force?.mission]
    }
    expect(plan(60)).toEqual(plan(0))
  })
})
