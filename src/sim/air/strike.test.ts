import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import type { Experience } from '../data/schema.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { Side } from '../unit/taskForce.ts'
import { buildView } from '../view.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type AirBench, airBenchState } from './airBench.ts'
import { CAP_COVER_NMI } from './attack.ts'
import { planFlight } from './flights.ts'
import { flightCount } from './squadrons.ts'
import { ATTACK_NMI, RELEASE, comesInFrom, releaseTime } from './strike.ts'
import type { Flight } from './types.ts'

const world = loadWorld()

/** The smaller angle between two bearings, signed. */
const angleDifference = (a: number, b: number): number => ((a - b + 540) % 360) - 180
/** Seven in the morning, zone time, north of Midway: daylight for the twelve hours after. */
const MORNING = timeFromGmt(1942, 6, 4, 19, 0)
const SEA: Position = { lat: 32, lon: -175 }

type Squadrons = [name: string, aircraft: string, count: number, experience: Experience][]

/** An American carrier force and a Japanese one a number of miles to its west, with the squadrons given and no staff flying. */
function carriers(nmi: number, allies: Squadrons, japan: Squadrons, seed = 1): SimState {
  const bench: AirBench = {
    name: 'test',
    recorded: '',
    time: MORNING,
    hours: 0,
    forces: [
      { side: 'allies', name: 'Task Force 16', position: SEA, heading: 90, speedKnots: 20, ships: ['enterprise', 'northampton', 'balch', 'benham'] },
      { side: 'japan', name: 'Striking Force', position: destination(SEA, 270, nmi), heading: 270, speedKnots: 20, ships: ['hiryu', 'tone', 'kazagumo', 'yugumo'] },
    ],
    bases: [],
    groups: [
      { home: { shipId: 'enterprise' }, side: 'allies', squadrons: allies },
      { home: { shipId: 'hiryu' }, side: 'japan', squadrons: japan },
    ],
    opening: [],
  }
  const state = airBenchState(world, seed, bench)
  state.squadrons = state.squadrons.filter(squadron => !squadron.name.endsWith('floatplanes'))
  for (const squadron of state.squadrons) state.airOrders.push({ home: squadron.home, cap: 0, staff: false })
  state.human = 'allies'
  return state
}

const squadronId = (state: SimState, name: string): number => state.squadrons.find(squadron => squadron.name === name)!.id

function order(state: SimState, side: Side, plan: Parameters<typeof planFlight>[3]): Flight {
  const flight = planFlight(state, world, side, plan)
  if (typeof flight === 'string') throw new Error(flight)
  return flight
}

/** Runs the war a minute at a time until a condition holds, or fails after so many hours. */
function until(state: SimState, done: () => boolean, hours = 6): void {
  for (let minute = 0; minute < hours * 60 && !done(); minute++) advanceSeconds(state, world, 60)
  expect(done()).toBe(true)
}

/** The American strike of dive bombers, torpedo bombers and fighters sent at the Japanese force, met by its patrol. */
function strike(seed = 1, warned = false): { state: SimState; raid: Flight } {
  const state = carriers(90, [['VB-6', 'sbd-3', 15, 'trained'], ['VT-6', 'tbd-1', 12, 'trained'], ['VF-6', 'f4f-4', 6, 'trained']], [['Hiryu fighter unit', 'a6m2', 9, 'veteran']], seed)
  const japan = state.taskForces.find(taskForce => taskForce.side === 'japan')!
  // Holding her course, so where she is when the strike arrives is where it was sent.
  japan.route = []
  order(state, 'japan', { mission: 'cap', parts: [{ squadronId: squadronId(state, 'Hiryu fighter unit'), count: 9 }] })
  const raid = order(state, 'allies', { mission: 'strike', parts: [{ squadronId: squadronId(state, 'VB-6'), count: 15 }, { squadronId: squadronId(state, 'VT-6'), count: 12 }, { squadronId: squadronId(state, 'VF-6'), count: 6 }], target: { taskForceId: japan.id, position: { ...japan.position } } })
  if (warned) {
    // As if the force's radar had it from the moment it set out.
    until(state, () => raid.phase === 'outbound', 3)
    raid.detected = state.time
  }
  return { state, raid }
}

describe('a strike as it goes in', () => {
  it('attacks section by section over minutes, each at its moment, and turns for home once the last is through', () => {
    const { state, raid } = strike()
    until(state, () => raid.phase === 'attacking')
    const attack = raid.attack!
    expect(attack.began).toBe(state.time)
    // Each squadron of bombers in sections of three, every aircraft in one; the fighters make no runs.
    raid.parts.forEach((part, index) => {
      const its = attack.sections.filter(section => section.part === index)
      expect(its.reduce((sum, section) => sum + section.count, 0)).toBe(index === 2 ? 0 : part.count)
      expect(its.length).toBe(Math.ceil((index === 2 ? 0 : part.count) / 3))
    })
    expect(attack.sections.filter(section => section.part === 0).every(section => section.kind === 'dive')).toBe(true)
    expect(attack.sections.filter(section => section.part === 1).every(section => section.kind === 'torpedo')).toBe(true)
    for (const section of attack.sections) expect(section.at).toBe(releaseTime(attack.began, section.kind, attack.sections.filter(other => other.part === section.part).indexOf(section)))
    // Nothing has gone in yet: the first dive bombers are two minutes off.
    expect(attack.sections.every(section => section.run === undefined)).toBe(true)
    expect(state.messages.some(message => message.kind === 'strikeAttacked')).toBe(false)
    const last = Math.max(...attack.sections.map(section => section.at))
    while (state.time < last) {
      advanceSeconds(state, world, 60)
      if (raid.phase !== 'attacking') break
      // No section has gone in before its moment.
      for (const section of attack.sections) if (section.run) expect(section.at).toBeLessThanOrEqual(state.time)
    }
    expect(raid.phase).toBe('returning')
    // It has turned for home; what its torpedoes did is known once they have run.
    until(state, () => attack.ended !== undefined)
    expect(attack.ended).toBeGreaterThanOrEqual(attack.began + RELEASE.dive.first)
    expect(raid.armed).toBe(false)
    // The reports go out as it leaves, on both sides.
    const report = state.messages.find(message => message.kind === 'strikeAttacked')!
    expect(report.time).toBe(attack.ended)
    expect(state.messages.find(message => message.kind === 'airAttack')!.time).toBe(attack.ended)
  })

  it('counts every aircraft of a section as shot down or dropping, and claims at least what it hit', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const { state, raid } = strike(seed)
      until(state, () => raid.attack?.ended !== undefined)
      for (const section of raid.attack!.sections) {
        if (!section.run) continue
        expect(section.run.downed + section.run.dropped).toBe(section.count)
        expect(section.run.claimed).toBeGreaterThanOrEqual(section.run.bombHits + section.run.torpedoHits)
        expect(distanceNmi(section.run.position, state.taskForces.find(taskForce => taskForce.side === 'japan')!.position)).toBeLessThan(3)
      }
    }
  })

  it('brings torpedo bombers in on alternate bows, and dive bombers down round the way the strike came', () => {
    expect(comesInFrom('torpedo', 0, 100, 270)).toBe(310)
    expect(comesInFrom('torpedo', 1, 100, 270)).toBe(230)
    for (let nth = 0; nth < 6; nth++) expect(Math.abs(angleDifference(comesInFrom('dive', nth, 100, 270), 100))).toBeLessThanOrEqual(20)
    expect(comesInFrom('level', 4, 100, 270)).toBe(100)
    // Dive bombers are first in, torpedo bombers last.
    expect(releaseTime(0, 'dive', 0)).toBeLessThan(releaseTime(0, 'level', 0))
    expect(releaseTime(0, 'level', 0)).toBeLessThan(releaseTime(0, 'torpedo', 0))
  })
})

describe('the fighters on the way in', () => {
  it('meet a raid seen coming out where the patrol reaches it, before it attacks', () => {
    const { state, raid } = strike(1, true)
    until(state, () => raid.met !== undefined)
    const japan = state.taskForces.find(taskForce => taskForce.side === 'japan')!
    expect(raid.phase).toBe('outbound')
    expect(raid.met!.warned).toBe(true)
    const out = distanceNmi(raid.met!.position, japan.position)
    expect(out).toBeGreaterThan(ATTACK_NMI)
    expect(out).toBeLessThanOrEqual(CAP_COVER_NMI)
    until(state, () => raid.attack !== undefined)
    expect(raid.met!.time).toBeLessThan(raid.attack!.began)
  })

  it('meet a raid that arrives unseen only as it begins its attack, and only a share of them', () => {
    const { state, raid } = strike(1, false)
    // No lookout or radar on the force has seen it come.
    for (let minute = 0; minute < 6 * 60 && raid.met === undefined; minute++) {
      delete raid.detected
      advanceSeconds(state, world, 60)
    }
    expect(raid.met!.warned).toBe(false)
    expect(raid.met!.time).toBe(raid.attack!.began)
    // Four in ten of a patrol of nine, as near as whole aircraft go.
    expect(raid.met!.engaged).toBeLessThanOrEqual(4)
  })
})

describe('what each side sees of a strike', () => {
  it('shows the side that flew it its claims, and the side it fell on its own ships hit, even unreported', () => {
    const { state, raid } = strike()
    // As the force was when it came: one sunk under the attack is off its list by the end.
    const japanIds = new Set(state.taskForces.find(taskForce => taskForce.side === 'japan')!.shipIds)
    until(state, () => raid.attack?.ended !== undefined)
    const flown = buildView(state, world, 'allies').flights.find(flight => flight.id === raid.id)!
    const fell = buildView(state, world, 'japan').raids.find(each => each.id === raid.id)!
    expect(flown.attack!.sections.length).toBe(raid.attack!.sections.length)
    expect(fell).toBeDefined()
    raid.attack!.sections.forEach((section, index) => {
      const own = flown.attack!.sections[index]!
      const theirs = fell.attack!.sections[index]!
      if (!section.run) return
      // Its own crews' word for it, and nothing of which ship.
      expect(own.hits).toBe(section.run.claimed)
      expect(own.shipId).toBeUndefined()
      // The ships under it know which of them was hit, and by how much.
      expect(theirs.hits).toBe(section.run.bombHits + section.run.torpedoHits)
      expect(japanIds.has(theirs.shipId!)).toBe(true)
    })
    // The side that flew it doesn't learn the patrol's true losses; the side that met it does.
    expect(flown.met?.downed).toBeUndefined()
    expect(fell.met?.downed).toBe(raid.met!.raidLost)
    expect(flown.departed).toBeDefined()
    expect(flightCount(raid)).toBeGreaterThan(0)
  })

  it('shows the force under it only the heights it has seen, and a section only once it is going in on a ship', () => {
    const { state, raid } = strike()
    const theirs = () => buildView(state, world, 'japan').raids.find(each => each.id === raid.id)
    // Her radar has it forty miles off: a bearing, a range and a number.
    until(state, () => raid.phase === 'outbound' && distanceNmi(raid.position, state.taskForces.find(taskForce => taskForce.side === 'japan')!.position) < 40, 4)
    raid.detected = state.time
    expect(theirs()!.levels).toEqual([])
    const kinds = new Set<string>()
    while (raid.attack?.ended === undefined) {
      advanceSeconds(state, world, 60)
      const view = theirs()
      for (const level of view?.levels ?? []) {
        kinds.add(`${level.attack} ${level.kind}`)
        const its = raid.met?.levels.find(each => each.kind === level.attack)
        const going = raid.attack?.sections.some(section => section.kind === level.attack && (section.commit ?? section.run))
        // The patrol stands at 15,000 feet or so: whatever it or the lookouts saw, or that is on its way down.
        expect(level.kind === 'low' || its !== undefined || going || Math.abs(level.altitudeFt - 15000) <= 5000).toBe(true)
      }
      // Never a section that is neither seen nor on its way down.
      for (const section of view?.attack?.sections ?? []) expect(section.began !== undefined || section.position !== undefined || view!.levels.some(level => level.attack === section.kind) || raid.phase === 'returning').toBe(true)
    }
    expect([...kinds].sort()).toEqual(['dive high', 'torpedo low'])
  })

  it('shows a strike setting out from over its carrier, and on its way out along its track', () => {
    const { state, raid } = strike()
    until(state, () => raid.phase === 'outbound')
    const view = buildView(state, world, 'allies').flights.find(flight => flight.id === raid.id)!
    const home = state.taskForces.find(taskForce => taskForce.side === 'allies')!.position
    expect(distanceNmi(view.departed!.position, home)).toBeLessThan(10)
    expect(view.knots).toBeGreaterThan(80)
    advanceSeconds(state, world, 1800)
    const later = buildView(state, world, 'allies').flights.find(flight => flight.id === raid.id)!
    expect(Math.abs(angleDifference(bearingDegrees(later.departed!.position, later.position), 270))).toBeLessThan(10)
  })
})
