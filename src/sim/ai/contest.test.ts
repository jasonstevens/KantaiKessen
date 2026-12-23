import { describe, expect, it } from 'vitest'
import { gunsKnown } from '../combat/shore.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import type { ShipType } from '../data/schema.ts'
import type { Contact } from '../detect/contacts.ts'
import { classOf } from '../logistics/fuel.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { Mission, Side, TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { passesGuns, boundFor, dayAir, dayOfContests, hourOffBase, hourOfContest, nightAt, nightHours } from './contest.ts'
import { hourOfMissions } from './theatre.ts'

const world = loadWorld()
const at = (baseId: string): Position => ({ ...world.data.bases[baseId]!.position })
const typeOf = (id: string): ShipType | undefined => classOf(world.data, id)?.type
const GUADALCANAL = at('guadalcanal')
const men = [{ unitId: Object.keys(world.data.groundUnits)[0]!, men: 9000 }]

/** June 1942 with the Allies holding Guadalcanal, no aircraft, nothing at sea and no enemy placed; Japan's ships lie at Truk. */
function quiet(seed = 3): SimState {
  const state = createWar(world, '1942-06-08', seed)
  state.squadrons = []
  state.contacts = []
  state.taskForces = []
  state.flotillas = []
  state.engagements = []
  for (const ship of state.ships) {
    if (ship.taskForceId === undefined && ship.base !== undefined) continue
    delete ship.taskForceId
    ship.base = ship.side === 'japan' ? 'truk' : 'brisbane'
  }
  for (const side of ['allies', 'japan'] as const) {
    state.estimates[side].fields = {}
    state.estimates[side].groups = []
  }
  const base = state.bases.find(each => each.id === 'guadalcanal')!
  base.side = 'allies'
  base.garrison = men.map(each => ({ ...each }))
  return state
}

/** Ships of some types put into a port or a new force, fit and full of oil. */
function pick(state: SimState, side: Side, types: Partial<Record<ShipType, number>>): string[] {
  const ids: string[] = []
  for (const [type, count] of Object.entries(types)) {
    const found = state.ships.filter(ship => ship.side === side && !ship.sunk && !ship.laidUp && !ship.elsewhere && typeOf(ship.id) === type && ship.taskForceId === undefined && !ids.includes(ship.id) && (classOf(world.data, ship.id)?.machinery.maxSpeedKnots ?? 0) >= 30).slice(0, count)
    for (const ship of found) {
      delete ship.damage
      ship.fuelTons = classOf(world.data, ship.id)!.fuel.tons
      ids.push(ship.id)
    }
  }
  return ids
}

function force(state: SimState, side: Side, types: Partial<Record<ShipType, number>>, position: Position, mission?: Mission): TaskForce {
  const shipIds = pick(state, side, types)
  const taskForce: TaskForce = { id: state.nextId++, side, name: `${side} force`, position: { ...position }, heading: 0, speedKnots: 0, route: [], formation: 'column', shipIds, staff: true, outOfFuel: false, ...(mission && { mission }) } as unknown as TaskForce
  for (const ship of state.ships) if (shipIds.includes(ship.id)) {
    delete ship.base
    ship.taskForceId = taskForce.id
  }
  state.taskForces.push(taskForce)
  return taskForce
}

/** A report of a force, steering for Guadalcanal unless told otherwise. */
function report(state: SimState, side: Side, position: Position, types: Partial<Record<ShipType, number>>, heading = bearingDegrees(position, GUADALCANAL)): Contact {
  const contact: Contact = { id: state.nextId++, side, taskForceId: -1, level: 'classified', by: 'aircraft', firstSeen: state.time, lastSeen: state.time, held: false, position, heading, speedKnots: 25, estimate: { count: 4, types } }
  state.contacts.push(contact)
  return contact
}

const port = (state: SimState, id: string, ids: string[]): void => {
  state.bases.find(each => each.id === id)!.side = 'allies'
  for (const ship of state.ships) if (ids.includes(ship.id)) ship.base = id
}

describe('a contested base', () => {
  it('is one with men of both sides on it, for each of them, and ends a fortnight after', () => {
    const state = quiet()
    const base = state.bases.find(each => each.id === 'guadalcanal')!
    base.ashore = { side: 'japan', troops: men.map(each => ({ ...each })), since: state.time, suppliesTons: 100 }
    dayOfContests(state, world)
    const here = (): string[] => state.contests.filter(each => each.base === 'guadalcanal').map(each => `${each.side} ${each.role}`)
    expect(here()).toEqual(['allies defend', 'japan attack'])
    delete base.ashore
    state.time += 13 * SECONDS_PER_DAY
    dayOfContests(state, world)
    expect(here()).toContain('allies defend')
    state.time += 2 * SECONDS_PER_DAY
    dayOfContests(state, world)
    expect(here()).not.toContain('allies defend')
  })

  it('has its day held by whoever is believed to have aircraft there', () => {
    const state = quiet()
    expect(dayAir(state, world, 'japan', 'guadalcanal')).toBe('neither')
    state.estimates.japan.fields = { guadalcanal: { aircraft: 40, asOf: state.time } }
    expect(dayAir(state, world, 'japan', 'guadalcanal')).toBe('theirs')
    expect(dayAir(state, world, 'allies', 'guadalcanal')).toBe('neither')
  })

  it('leaves a fast force some of the night there, and a slow one none, where the enemy has the day', () => {
    const { dusk, dawn } = nightAt(quiet().time, GUADALCANAL)
    expect(dawn - dusk).toBeGreaterThan(9 * 3600)
    const fast = nightHours(dusk - 6 * 3600, GUADALCANAL, 28, 'medium')!
    expect(fast.enter).toBe(dusk - 2.5 * 3600)
    expect(fast.leave).toBeLessThan(dawn)
    expect(nightHours(dusk - 6 * 3600, GUADALCANAL, 20, 'medium')).toBeUndefined()
  })
})

describe('a force to meet the enemy off a base', () => {
  const warned = (types: Partial<Record<ShipType, number>>, from: string): SimState => {
    const state = quiet()
    port(state, from, pick(state, 'allies', { heavyCruiser: 3, destroyer: 6 }))
    report(state, 'allies', destination(GUADALCANAL, 315, 250), types)
    hourOfContest(state, world)
    return state
  }
  const out = (state: SimState): TaskForce | undefined => state.taskForces.find(taskForce => taskForce.mission?.kind === 'barrier')

  it('sails from a port near enough to be there first', () => {
    const state = warned({ heavyCruiser: 1, destroyer: 4 }, 'tulagi')
    expect(out(state)?.mission).toMatchObject({ kind: 'barrier', base: 'guadalcanal', home: 'tulagi' })
    expect(state.plans.find(plan => plan.kind === 'barrier')).toMatchObject({ side: 'allies', standing: 'ordered' })
  })

  it('does not sail from one too far off, nor for a submarine', () => {
    expect(out(warned({ heavyCruiser: 1, destroyer: 4 }, 'espiritu-santo'))).toBeUndefined()
    expect(out(warned({ submarine: 1 }, 'tulagi'))).toBeUndefined()
  })

  it('is sent by the course reported, not the enemy\'s true one', () => {
    const state = quiet()
    const seen = report(state, 'allies', destination(GUADALCANAL, 315, 250), { destroyer: 4 })
    expect(boundFor(state, world, seen)?.base.id).toBe('guadalcanal')
    seen.heading = 315
    expect(boundFor(state, world, seen)?.base.id).not.toBe('guadalcanal')
  })

  it('lies within a few miles of the base by night, and is 170 miles off five hours after dawn where the enemy has the day', () => {
    const state = quiet()
    state.estimates.allies.fields = { rekata: { aircraft: 1, asOf: state.time }, tulagi: { aircraft: 40, asOf: state.time } }
    state.bases.find(each => each.id === 'tulagi')!.side = 'japan'
    const { dusk, dawn } = nightAt(state.time + SECONDS_PER_DAY, GUADALCANAL)
    state.time = Math.floor(dusk / 3600) * 3600 - 6 * 3600
    state.estimates.allies.fields.tulagi!.asOf = state.time
    const night = force(state, 'allies', { heavyCruiser: 2, destroyer: 4 }, destination(GUADALCANAL, 120, 185), { kind: 'barrier', base: 'guadalcanal', home: 'espiritu-santo', until: state.time + 4 * SECONDS_PER_DAY, bearing: 315 })
    let nearest = Infinity
    const middle = dusk + (dawn - dusk) / 2
    while (state.time < dawn + 5 * 3600) {
      hourOfMissions(state, world)
      // Steamed by hand: nothing else of the war is wanted.
      let left = night.speedKnots
      while (left > 0 && night.route.length > 0) {
        const next = night.route[0]!
        const nmi = distanceNmi(night.position, next)
        if (nmi <= left) {
          night.position = { ...next }
          night.route.shift()
          left -= nmi
        } else {
          night.position = destination(night.position, bearingDegrees(night.position, next), left)
          left = 0
        }
      }
      state.time += 3600
      if (Math.abs(state.time - middle) <= 3600) nearest = Math.min(nearest, distanceNmi(night.position, GUADALCANAL))
    }
    expect(nearest).toBeLessThanOrEqual(20)
    expect(distanceNmi(night.position, GUADALCANAL)).toBeGreaterThanOrEqual(170)
  })

  it('finds what comes in to the base on a dark night, nine times in ten', () => {
    let found = 0
    for (let seed = 1; seed <= 10; seed++) {
      const state = quiet(seed)
      state.staff.operations = true
      state.time = nightAt(state.time + SECONDS_PER_DAY, GUADALCANAL).dusk + 3 * 3600
      force(state, 'allies', { heavyCruiser: 2, destroyer: 4 }, destination(GUADALCANAL, 315, 5), { kind: 'barrier', base: 'guadalcanal', home: 'espiritu-santo', until: state.time + SECONDS_PER_DAY, bearing: 315 })
      const runner = force(state, 'japan', { destroyer: 6 }, destination(GUADALCANAL, 315, 45))
      runner.route = [destination(GUADALCANAL, 315, 3)]
      runner.speedKnots = 24
      delete runner.staff
      advanceSeconds(state, world, 2.5 * 3600)
      if (state.contacts.some(contact => contact.side === 'allies' && contact.taskForceId === runner.id)) found++
    }
    expect(found).toBeGreaterThanOrEqual(9)
  })
})

describe('a covering force', () => {
  const covering = (state: SimState): TaskForce => force(state, 'japan', { heavyCruiser: 4, destroyer: 4 }, destination(GUADALCANAL, 300, 30), { kind: 'cover', base: 'guadalcanal', home: 'rabaul', until: state.time + 16 * SECONDS_PER_DAY })

  it('goes home two days after the last men are landed, not when sixteen are up', () => {
    const state = quiet()
    const cover = covering(state)
    hourOfMissions(state, world)
    expect(cover.mission).toMatchObject({ kind: 'cover', until: state.time + 2 * SECONDS_PER_DAY })
    state.time += 2 * SECONDS_PER_DAY
    hourOfMissions(state, world)
    expect(cover.mission).toEqual({ kind: 'retire', base: 'rabaul' })
  })

  it('pulls out for its losses, sooner on a low risk order than on a high one, whichever side it is', () => {
    const staysWith = (side: Side, risk: 'high' | 'low' | undefined, sunk: number): boolean => {
      const state = quiet()
      if (risk) state.fleets = [{ id: 1, side, staff: 'landing', name: 'Test', commander: { admiral: 'x', since: 0 }, orders: { posture: 'seek', risk } }] as unknown as SimState['fleets']
      const cover = force(state, side, { heavyCruiser: 4, destroyer: 4 }, destination(GUADALCANAL, 300, 30), { kind: 'cover', base: 'guadalcanal', home: side === 'japan' ? 'rabaul' : 'espiritu-santo', until: state.time + 16 * SECONDS_PER_DAY })
      hourOfMissions(state, world)
      expect(cover.mission!.kind).toBe('cover')
      // Worth 14 as it sailed, and 3 less for each cruiser.
      const lost = cover.shipIds.filter(id => typeOf(id) === 'heavyCruiser').slice(0, sunk)
      for (const ship of state.ships) if (lost.includes(ship.id)) ship.sunk = { time: state.time, position: { ...cover.position }, how: 'A test' }
      cover.shipIds = cover.shipIds.filter(id => !lost.includes(id))
      hourOfMissions(state, world)
      return cover.mission!.kind === 'cover'
    }
    for (const side of ['allies', 'japan'] as const) {
      expect(staysWith(side, undefined, 1)).toBe(true)
      expect(staysWith(side, undefined, 2)).toBe(false)
      expect(staysWith(side, 'low', 1)).toBe(false)
      expect(staysWith(side, 'high', 2)).toBe(true)
      expect(staysWith(side, 'high', 3)).toBe(false)
    }
  })

  it('pulls out where the staff now believes the enemy near it too strong, whatever is truly there', () => {
    const state = quiet()
    state.time = Math.ceil(state.time / (6 * 3600)) * 6 * 3600
    const cover = covering(state)
    force(state, 'allies', { battleship: 0, heavyCruiser: 6, destroyer: 12 }, destination(GUADALCANAL, 120, 100))
    hourOfMissions(state, world)
    expect(cover.mission!.kind).toBe('cover')
    state.estimates.japan.groups = [{ at: destination(GUADALCANAL, 120, 100), types: { battleship: 4 }, asOf: state.time, from: 'contact' }]
    hourOfMissions(state, world)
    expect(cover.mission!.kind).toBe('retire')
  })

  it('keeps out of reach of a fortress\'s guns, by day and by night', () => {
    const state = quiet()
    const fortress = state.bases.find(each => each.id === 'hong-kong')!
    fortress.side = 'allies'
    delete fortress.lostAt
    const reach = gunsKnown(state, world, fortress).nmi
    expect(reach).toBeGreaterThan(8)
    const cover = force(state, 'japan', { heavyCruiser: 2, destroyer: 2 }, destination(at('hong-kong'), 135, 40), { kind: 'cover', base: 'hong-kong', home: 'takao', until: state.time + 16 * SECONDS_PER_DAY })
    let nearest = Infinity
    for (let hour = 0; hour < 36; hour++) {
      hourOfMissions(state, world)
      advanceSeconds(state, world, 3600)
      nearest = Math.min(nearest, distanceNmi(cover.position, at('hong-kong')))
    }
    expect(nearest).toBeGreaterThan(reach)
  })

  it('does not lie off the base by day where the enemy has the day', () => {
    const state = quiet()
    state.estimates.japan.fields = { guadalcanal: { aircraft: 60, asOf: state.time } }
    const cover = covering(state)
    state.time = nightAt(state.time, GUADALCANAL).dawn + 3 * 3600
    hourOfMissions(state, world)
    expect(cover.mission!.kind).toBe('cover')
    expect(distanceNmi(cover.route.at(-1)!, GUADALCANAL)).toBeGreaterThan(170)
  })
})

describe('coast guns on the way in', () => {
  it('stop lighter ships bound for Manila past Corregidor, but not those bound elsewhere, nor once it has fallen', () => {
    const state = createWar(world, '1941-12-08', 1)
    const at = world.data.bases.takao!.position
    const baseOf = (id: string) => state.bases.find(base => base.id === id)!
    const ship = state.ships.find(each => each.side === 'japan' && classOf(world.data, each.id)?.type === 'destroyer')!
    expect(passesGuns(state, world, 'japan', at, baseOf('manila'), [ship])).toBe(true)
    expect(passesGuns(state, world, 'japan', at, baseOf('lingayen'), [ship])).toBe(false)
    expect(passesGuns(state, world, 'allies', at, baseOf('manila'), [ship])).toBe(false)
    baseOf('corregidor').side = 'japan'
    expect(passesGuns(state, world, 'japan', at, baseOf('manila'), [ship])).toBe(false)
  })
})

describe('the run home from a contested base', () => {
  const believed = (state: SimState, side: Side, baseId: string, reachNmi: number): void => {
    state.bases.find(each => each.id === baseId)!.side = side === 'allies' ? 'japan' : 'allies'
    state.estimates[side].fields = { [baseId]: { aircraft: 60, asOf: state.time, strikers: { aircraft: 40, reachNmi, asOf: state.time } } } as never
  }

  for (const [side, enemyField, home] of [['allies', 'rabaul', 'espiritu-santo'], ['japan', 'espiritu-santo', 'rabaul']] as const) {
    it(`is made at speed by a ${side} force while his bombers are believed to reach it, and at its ease when they aren't`, () => {
      const state = quiet()
      state.bases.find(each => each.id === home)!.side = side
      believed(state, side, enemyField, 700)
      const mission = { kind: 'barrier' as const, base: 'guadalcanal', home, until: state.time }
      const taskForce = force(state, side, { destroyer: 4 }, destination(GUADALCANAL, 180, 40), mission)
      expect(hourOffBase(state, world, taskForce, mission)).toBeUndefined()
      expect(taskForce.speedKnots).toBeGreaterThan(24)
      expect(distanceNmi(taskForce.route.at(-1)!, at(home))).toBeLessThan(5)
      believed(state, side, enemyField, 200)
      expect(hourOffBase(state, world, taskForce, mission)).toBe('')
    })
  }

  it('is begun before dawn where staying till then would leave too much of it for daylight', () => {
    const untilWith = (reachNmi: number): number | undefined => {
      const state = quiet()
      port(state, 'espiritu-santo', pick(state, 'allies', { heavyCruiser: 3, destroyer: 6 }))
      const { dusk } = nightAt(state.time, GUADALCANAL)
      state.estimates.allies.nights = { guadalcanal: [{ dusk: dusk - 2 * SECONDS_PER_DAY, worth: 3 }, { dusk: dusk - SECONDS_PER_DAY, worth: 3 }] }
      state.contests = [{ side: 'allies', base: 'guadalcanal', since: state.time, role: 'defend', live: state.time }]
      if (reachNmi > 0) believed(state, 'allies', 'rabaul', reachNmi)
      for (let hour = 0; hour < 24 && !state.taskForces.some(each => each.mission?.kind === 'barrier'); hour++) {
        state.time += 3600
        hourOfContest(state, world)
      }
      const mission = state.taskForces.find(each => each.mission?.kind === 'barrier')?.mission
      return mission?.kind === 'barrier' ? (mission.until - state.time) / 3600 : undefined
    }
    const [near, further, everywhere] = [700, 800, 1100].map(untilWith)
    expect(further).toBeLessThan(near!)
    expect(everywhere).toBeUndefined()
  })
})
