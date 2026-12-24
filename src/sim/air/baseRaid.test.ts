import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import type { Experience } from '../data/schema.ts'
import { isUnnamed } from '../data/ships.ts'
import { countInPort, nameInPort } from '../logistics/turning.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import { buildView } from '../view.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type AirBench, airBenchState } from './airBench.ts'
import { fireOn, flakAt } from '../land/guns.ts'
import { CAP_COVER_NMI } from './attack.ts'
import { planFlight } from './flights.ts'
import { flightCount } from './squadrons.ts'
import { ATTACK_NMI, comesInFrom, releaseTime } from './strike.ts'
import type { Flight } from './types.ts'

const world = loadWorld()

/** The smaller angle between two bearings, signed. */
const angleDifference = (a: number, b: number): number => ((a - b + 540) % 360) - 180
/** Early morning at Midway: daylight for the hours after. */
const MORNING = timeFromGmt(1942, 6, 4, 17, 0)

type Squadrons = [name: string, aircraft: string, count: number, experience: Experience][]

/**
 * A Japanese carrier a number of miles from an Allied base, on a bearing from it (north-west unless given), with the
 * squadrons given, ships lying there and no staff flying.
 */
function raidOn(baseId: string, nmi: number, japan: Squadrons, base: Squadrons, inPort: string[] = [], seed = 1, bearing = 320): SimState {
  const at = world.data.bases[baseId]!.position
  const bench: AirBench = {
    name: 'test',
    recorded: '',
    time: MORNING,
    hours: 0,
    forces: [{ side: 'japan', name: 'Striking Force', position: destination(at, bearing, nmi), heading: 135, speedKnots: 0, ships: ['hiryu', 'kazagumo'] }],
    bases: [{ id: baseId, side: 'allies' }],
    groups: [
      { home: { shipId: 'hiryu' }, side: 'japan', squadrons: japan },
      { home: { baseId }, side: 'allies', squadrons: base },
    ],
    opening: [],
  }
  const state = airBenchState(world, seed, bench)
  state.squadrons = state.squadrons.filter(squadron => !squadron.name.endsWith('floatplanes'))
  for (const squadron of state.squadrons) state.airOrders.push({ home: squadron.home, cap: 0, staff: false })
  for (const id of inPort) state.ships.push({ id, side: 'allies', fuelTons: 1000, base: baseId })
  state.human = 'allies'
  return state
}

const squadronId = (state: SimState, name: string): number => state.squadrons.find(squadron => squadron.name === name)!.id

function order(state: SimState, side: 'allies' | 'japan', plan: Parameters<typeof planFlight>[3]): Flight {
  const flight = planFlight(state, world, side, plan)
  if (typeof flight === 'string') throw new Error(flight)
  return flight
}

/** Runs the war a minute at a time until a condition holds, or fails after so many hours. */
function until(state: SimState, done: () => boolean, hours = 6): void {
  for (let minute = 0; minute < hours * 60 && !done(); minute++) advanceSeconds(state, world, 60)
  expect(done()).toBe(true)
}

const MIDWAY: Position = world.data.bases.midway!.position
const RAIDERS: Squadrons = [['Hiryu bomber unit', 'd3a1', 18, 'veteran'], ['Hiryu attack unit', 'b5n2', 9, 'veteran'], ['Hiryu fighter unit', 'a6m2', 9, 'veteran']]
const ON_THE_FIELD: Squadrons = [['VMSB-241', 'sbd-3', 16, 'green'], ['7th Air Force detachment', 'b-17e', 17, 'trained']]
const FIGHTERS: Squadrons = [['VMF-221', 'f2a-3', 20, 'trained']]
const IN_PORT = ['northampton', 'pensacola', 'balch', 'benham']

/** The Japanese raid on Midway: its airfield, or the ships lying there; with Midway's fighters up over it, or none. */
function raid(what: 'airfield' | 'ships', options: { fighters?: boolean; warned?: boolean; seed?: number } = {}): { state: SimState; flight: Flight } {
  const state = raidOn('midway', 90, RAIDERS, [...ON_THE_FIELD, ...(options.fighters ? FIGHTERS : [])], what === 'ships' ? IN_PORT : [], options.seed ?? 1)
  if (options.fighters) order(state, 'allies', { mission: 'cap', parts: [{ squadronId: squadronId(state, 'VMF-221'), count: 20 }] })
  const flight = order(state, 'japan', { mission: 'baseAttack', parts: [{ squadronId: squadronId(state, 'Hiryu bomber unit'), count: 18 }, { squadronId: squadronId(state, 'Hiryu attack unit'), count: 9 }, { squadronId: squadronId(state, 'Hiryu fighter unit'), count: 9 }], target: { baseId: 'midway', what, position: { ...MIDWAY } } })
  if (options.warned) {
    until(state, () => flight.phase === 'outbound', 3)
    flight.detected = state.time
  }
  return { state, flight }
}

/** No lookout or radar sees it come: met, if at all, only as it begins its attack. */
function unseen(state: SimState, flight: Flight, done: () => boolean): void {
  for (let minute = 0; minute < 6 * 60 && !done(); minute++) {
    delete flight.detected
    advanceSeconds(state, world, 60)
  }
  expect(done()).toBe(true)
}

describe('a raid on an airfield as it goes in', () => {
  it('begins its attack within three miles of the field, and goes in by sections of three, each at its moment, from the way it came', () => {
    const { state, flight } = raid('airfield', { fighters: true, warned: true })
    until(state, () => flight.phase === 'attacking')
    const attack = flight.attack!
    expect(attack.baseId).toBe('midway')
    expect(attack.what).toBe('airfield')
    expect(attack.began).toBe(state.time)
    expect(distanceNmi(flight.position, MIDWAY)).toBeLessThan(ATTACK_NMI)
    // The bombers in sections of three, every aircraft in one; the fighters, met by the base's, make no runs.
    flight.parts.forEach((part, index) => {
      const its = attack.sections.filter(section => section.part === index)
      const bombers = index === 2 ? 0 : part.count
      expect(its.reduce((sum, section) => sum + section.count, 0)).toBe(bombers)
      expect(its.length).toBe(Math.ceil(bombers / 3))
      its.forEach((section, nth) => {
        expect(section.at).toBe(releaseTime(attack.began, section.kind, nth))
        expect(section.from).toBe(comesInFrom(section.kind, nth, attack.approach, 0))
      })
    })
    // Over a field the torpedo bombers carry bombs: none drops a torpedo.
    expect(attack.sections.filter(section => section.part === 0).every(section => section.kind === 'dive')).toBe(true)
    expect(attack.sections.filter(section => section.part === 1).every(section => section.kind === 'level')).toBe(true)
    for (const section of attack.sections) expect(Math.abs(angleDifference(section.from, attack.approach))).toBeLessThanOrEqual(20)
    expect(attack.sections.every(section => section.run === undefined)).toBe(true)
    expect(state.messages.some(message => message.kind === 'baseBombed')).toBe(false)
    const last = Math.max(...attack.sections.map(section => section.at))
    while (state.time < last && flight.phase === 'attacking') {
      advanceSeconds(state, world, 60)
      for (const section of attack.sections) if (section.run) expect(section.at).toBeLessThanOrEqual(state.time)
      // Over the field until it turns for home.
      if (flight.phase === 'attacking') expect(distanceNmi(flight.position, MIDWAY)).toBeLessThan(0.01)
    }
    expect(flight.phase).toBe('returning')
    expect(flight.armed).toBe(false)
    expect(attack.sections.every(section => section.run !== undefined)).toBe(true)
    // Both reports go out as it leaves.
    expect(state.messages.find(message => message.kind === 'strikeAttacked')!.time).toBe(attack.ended)
    expect(state.messages.find(message => message.kind === 'baseBombed')!.time).toBe(attack.ended)
  })

  it('wrecks aircraft on the ground and craters the field run by run, through the base\'s one constant fire', () => {
    const { state, flight } = raid('airfield', { fighters: false, seed: 2 })
    const onTheField = (): number => state.squadrons.filter(squadron => 'baseId' in squadron.home).reduce((sum, squadron) => sum + squadron.strength, 0)
    until(state, () => flight.phase === 'attacking')
    const attack = flight.attack!
    let strength = onTheField()
    let damage = state.bases[0]!.airfieldDamage ?? 0
    let wrecked = 0
    while (attack.ended === undefined) {
      const waiting = attack.sections.filter(section => !section.run)
      advanceSeconds(state, world, 30)
      const ran = waiting.filter(section => section.run)
      const now = ran.reduce((sum, section) => sum + (section.run?.wrecked ?? 0), 0)
      wrecked += now
      // The aircraft wrecked are gone from their squadrons as each run goes in, and the field is cratered by the bombers'.
      expect(strength - onTheField()).toBe(now)
      strength = onTheField()
      const after = state.bases[0]!.airfieldDamage ?? 0
      if (ran.some(section => section.kind !== 'strafe' && (section.run?.dropped ?? 0) > 0)) expect(after).toBeGreaterThan(damage)
      damage = after
    }
    for (const section of attack.sections) {
      // Its share of the base's guns, by the way it came in (`doc/bases-design.md`, 4.2).
      expect(section.run!.fire).toBe(fireOn(flakAt(state, world, state.bases[0]!), section.kind))
      expect(section.run!.downed + section.run!.dropped).toBe(section.count)
      expect(section.run!.shipId).toBeUndefined()
    }
    expect(state.messages.find(message => message.kind === 'baseBombed')!.detail).toContain(`${wrecked} aircraft wrecked on the ground`)
  })

  it('sends its fighters down to strafe when none come up to meet them, and keeps them as escort when they do', () => {
    const bare = raid('airfield', { fighters: false })
    until(bare.state, () => bare.flight.phase === 'attacking')
    const strafing = bare.flight.attack!.sections.filter(section => section.kind === 'strafe')
    expect(strafing.reduce((sum, section) => sum + section.count, 0)).toBe(9)
    expect(strafing.every(section => section.part === 2)).toBe(true)
    const met = raid('airfield', { fighters: true, warned: true })
    until(met.state, () => met.flight.phase === 'attacking')
    expect(met.flight.met!.engaged).toBeGreaterThan(0)
    expect(met.flight.attack!.sections.some(section => section.kind === 'strafe')).toBe(false)
  })

  it('counts its aircraft dispersed on a field bombed before the raid, not by the raid\'s own earlier sections', () => {
    const fresh = raid('airfield')
    until(fresh.state, () => fresh.flight.attack?.ended !== undefined)
    expect(fresh.flight.attack!.dispersed).toBe(false)
    const again = raid('airfield')
    again.state.bases[0]!.bombed = again.state.time - 3600
    until(again.state, () => again.flight.attack?.ended !== undefined)
    expect(again.flight.attack!.dispersed).toBe(true)
  })
})

describe('the base\'s fighters on the way in', () => {
  it('meet a raid seen coming where the patrol reaches it, before it attacks, and keep where and what each side lost', () => {
    const { state, flight } = raid('airfield', { fighters: true, warned: true })
    until(state, () => flight.met !== undefined)
    expect(flight.phase).toBe('outbound')
    expect(flight.met!.warned).toBe(true)
    const out = distanceNmi(flight.met!.position, MIDWAY)
    expect(out).toBeGreaterThan(ATTACK_NMI)
    expect(out).toBeLessThanOrEqual(CAP_COVER_NMI)
    expect(distanceNmi(flight.met!.from, MIDWAY)).toBeLessThan(0.01)
    until(state, () => flight.attack !== undefined)
    expect(flight.met!.time).toBeLessThan(flight.attack!.began)
    until(state, () => flight.attack!.ended !== undefined)
    const report = state.messages.find(message => message.kind === 'baseBombed')!
    if (flight.met!.engaged > 0) expect(report.detail).toContain(`${flight.met!.engaged} of our fighters met them`)
  })

  it('meet a raid that arrives unseen only as it begins its attack, and only a share of them', () => {
    const { state, flight } = raid('airfield', { fighters: true })
    until(state, () => flight.phase === 'outbound', 3)
    unseen(state, flight, () => flight.met !== undefined)
    expect(flight.met!.warned).toBe(false)
    expect(flight.met!.time).toBe(flight.attack!.began)
    // Four in ten of a patrol of twenty, as near as whole aircraft go.
    expect(flight.met!.engaged).toBeLessThanOrEqual(8)
  })
})

describe('a raid on ships in harbour as it goes in', () => {
  it('goes for the ships lying there, section by section, through their fire and the base\'s, and they burn and fight it between runs', () => {
    const { state, flight } = raid('ships', { seed: 3 })
    until(state, () => flight.phase === 'attacking')
    const attack = flight.attack!
    expect(attack.what).toBe('ships')
    expect(attack.sections.some(section => section.kind === 'torpedo')).toBe(false)
    until(state, () => attack.ended !== undefined)
    for (const section of attack.sections) {
      if (!section.run) continue
      expect(IN_PORT).toContain(section.run.shipId)
      // Each ship's own guns, a share of her neighbours' and of the base's, never less than the base's share alone.
      expect(section.run.fire).toBeGreaterThan(0.5 * flakAt(state, world, state.bases[0]!).heavy / IN_PORT.length)
      expect(section.run.claimed).toBeGreaterThanOrEqual(section.run.bombHits + section.run.torpedoHits)
      expect(section.run.claimedTorpedoes!).toBeLessThanOrEqual(section.run.claimed)
    }
    const hits = attack.sections.reduce((sum, section) => sum + (section.run?.bombHits ?? 0), 0)
    const taken = state.ships.filter(ship => IN_PORT.includes(ship.id)).reduce((sum, ship) => sum + (ship.damage?.bombHits ?? 0), 0)
    expect(taken).toBe(hits)
  })

  it('sinks merchantmen that are only counts there, and those not hurt are counts again afterwards', () => {
    const merchants = (state: SimState): number => Object.values(state.bases[0]!.shipping).reduce((sum, count) => sum + count, 0) + (state.bases[0]!.turning ?? []).reduce((sum, each) => sum + each.count, 0)
    const named = (state: SimState): SimState['ships'] => state.ships.filter(ship => isUnnamed(ship.id))
    let sunk = 0
    for (let seed = 1; seed <= 6; seed++) {
      const { state, flight } = raid('ships', { seed })
      state.ships = state.ships.filter(ship => !IN_PORT.includes(ship.id))
      state.bases[0]!.shipping = { 'liberty-ship': 30 }
      state.bases[0]!.turning = [{ classId: 'liberty-ship', count: 10, until: state.time + 5 * 86400 }]
      until(state, () => flight.phase === 'attacking')
      expect(named(state).length).toBe(Math.ceil(flight.attack!.sections.length / 2))
      expect(merchants(state) + named(state).length).toBe(40)
      until(state, () => flight.attack?.ended !== undefined)
      advanceSeconds(state, world, 30 * 3600)
      // Whoever is not a count is hurt or sunk, and nobody is lost sight of.
      expect(named(state).every(ship => ship.sunk || ship.damage || ship.laidUp)).toBe(true)
      expect(merchants(state) + named(state).length).toBe(40)
      sunk += named(state).filter(ship => ship.sunk).length
    }
    expect(sunk).toBeGreaterThan(0)
  })

  it('makes counts again of merchantmen a raid lasting past the hour has kept as ships, their time in port over', () => {
    const { state } = raid('ships', {})
    const base = state.bases[0]!
    base.shipping = { 'liberty-ship': 3 }
    nameInPort(state, world, base, 3)
    expect(base.shipping['liberty-ship']).toBe(0)
    for (const ship of state.ships) if (isUnnamed(ship.id)) delete ship.laidUp
    countInPort(state)
    expect(base.shipping['liberty-ship']).toBe(3)
    expect(state.ships.some(ship => isUnnamed(ship.id))).toBe(false)
  })

  it('claims 0.06 false bomb hits and 0.03 false torpedo hits for each aircraft that went in, spread over its sections', () => {
    let dropped = 0
    let falseBombs = 0
    let falseTorpedoes = 0
    for (let seed = 1; seed <= 12; seed++) {
      const { state, flight } = raid('ships', { seed })
      until(state, () => flight.attack?.ended !== undefined)
      for (const section of flight.attack!.sections) {
        const run = section.run
        if (!run) continue
        dropped += run.dropped
        falseTorpedoes += (run.claimedTorpedoes ?? 0) - run.torpedoHits
        falseBombs += run.claimed - (run.claimedTorpedoes ?? 0) - run.bombHits
      }
    }
    expect(falseBombs / dropped).toBeGreaterThan(0.03)
    expect(falseBombs / dropped).toBeLessThan(0.1)
    expect(falseTorpedoes / dropped).toBeGreaterThan(0.005)
    expect(falseTorpedoes / dropped).toBeLessThan(0.06)
  })

  it('reports to the side that flew it the claims its sections add up to', () => {
    const { state, flight } = raid('ships', { seed: 4 })
    until(state, () => flight.attack?.ended !== undefined)
    const runs = flight.attack!.sections.flatMap(section => section.run ?? [])
    const torpedoes = runs.reduce((sum, run) => sum + (run.claimedTorpedoes ?? 0), 0)
    const bombs = runs.reduce((sum, run) => sum + run.claimed, 0) - torpedoes
    const report = state.messages.find(message => message.kind === 'strikeAttacked')!.detail!
    // Told type by type of the ships attacked.
    const told = (what: string): number => [...(report ?? '').matchAll(new RegExp(`(\\d+) ${what} hit`, 'g'))].reduce((sum, match) => sum + Number(match[1]), 0)
    expect(told('bomb')).toBe(bombs)
    expect(told('torpedo')).toBe(torpedoes)
  })
})

describe('a raid on a canal\'s locks', () => {
  it('goes in section by section, and its hits shut the canal as it leaves', () => {
    let shut = false
    for (let seed = 1; seed <= 6 && !shut; seed++) {
      // Out in the Gulf of Panama, due south of Balboa: north-west of it is the isthmus and the Caribbean, which the
      // land mask counts as land, and a carrier there has no water to turn into the wind on.
      const state = raidOn('balboa', 90, [['Hiryu bomber unit', 'd3a1', 18, 'veteran'], ['Hiryu attack unit', 'b5n2', 18, 'veteran']], [], [], seed, 180)
      const flight = order(state, 'japan', { mission: 'baseAttack', parts: [{ squadronId: squadronId(state, 'Hiryu bomber unit'), count: 18 }, { squadronId: squadronId(state, 'Hiryu attack unit'), count: 18 }], target: { baseId: 'balboa', what: 'locks', position: { ...world.data.bases.balboa!.position } } })
      until(state, () => flight.attack?.ended !== undefined)
      expect(flight.attack!.sections).toHaveLength(12)
      const hits = flight.attack!.sections.reduce((sum, section) => sum + (section.run?.bombHits ?? 0), 0)
      expect(state.bases[0]!.canalShut?.hits ?? 0).toBe(hits)
      shut = hits > 0
    }
    expect(shut).toBe(true)
  })
})

describe('what each side sees of a raid on a base', () => {
  it('shows the side that flew it its claims, and the side it fell on what its field and ships truly took', () => {
    for (const what of ['airfield', 'ships'] as const) {
      const { state, flight } = raid(what, { fighters: true, warned: true, seed: 5 })
      until(state, () => flight.attack?.ended !== undefined)
      const flown = buildView(state, world, 'japan').flights.find(each => each.id === flight.id)!
      const fell = buildView(state, world, 'allies').raids.find(each => each.id === flight.id)!
      expect(flown.attack!.base).toEqual({ id: 'midway', position: MIDWAY, what })
      expect(fell.attack!.base).toEqual({ id: 'midway', position: MIDWAY, what })
      flight.attack!.sections.forEach((section, index) => {
        const own = flown.attack!.sections[index]!
        const theirs = fell.attack!.sections[index]!
        if (!section.run) return
        expect(own.shipId).toBeUndefined()
        if (what === 'airfield') {
          expect(own.wrecked).toBe(section.run.claimed)
          expect(theirs.wrecked).toBe(section.run.wrecked)
          expect(own.hits).toBeUndefined()
        } else {
          expect(own.hits).toBe(section.run.claimed)
          expect(theirs.hits).toBe(section.run.bombHits + section.run.torpedoHits)
          expect(theirs.shipId).toBe(section.run.shipId)
        }
      })
      // The raiders don't learn the patrol's true losses; the base does, and what it brought down.
      expect(flown.met?.downed).toBeUndefined()
      expect(fell.met?.downed).toBe(flight.met!.raidLost)
      expect(flightCount(flight)).toBeGreaterThan(0)
    }
  })

  it('shows the side raided a raid over its base though nothing reported it', () => {
    const { state, flight } = raid('airfield', { seed: 6 })
    until(state, () => flight.phase === 'outbound', 3)
    unseen(state, flight, () => flight.attack !== undefined)
    expect(buildView(state, world, 'allies').raids.find(each => each.id === flight.id)?.attack?.base?.id).toBe('midway')
  })
})

describe('a raid on a base as a whole', () => {
  it('is the same raid from the same seed, and goes on the same after being saved and restored in the middle of its attack', () => {
    const run = (save: boolean): SimState => {
      let { state, flight } = raid('airfield', { fighters: true, seed: 7 })
      until(state, () => flight.attack !== undefined && flight.attack.sections.some(section => section.run) && flight.attack.sections.some(section => !section.run))
      if (save) {
        state = JSON.parse(JSON.stringify(state)) as SimState
        flight = state.flights.find(each => each.id === flight.id)!
      }
      advanceSeconds(state, world, 30 * 3600)
      return state
    }
    expect(run(true)).toEqual(run(false))
  })
})
