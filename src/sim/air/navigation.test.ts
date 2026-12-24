import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { Experience } from '../data/schema.ts'
import type { Contact } from '../detect/contacts.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { buildView } from '../view.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'
import { enterPort } from '../logistics/convoy.ts'
import { newBase } from '../logistics/supply.ts'
import { fixWeather } from '../world/weather.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type AirBench, airBenchState } from './airBench.ts'
import { runOn } from './aim.ts'
import { airSightNmi, planFlight } from './flights.ts'
import { FLY_ON_NMI, plotTrack } from './navigation.ts'
import type { Flight } from './types.ts'

const world = loadWorld()
/** Seven in the morning, zone time, north of Midway. */
const MORNING = timeFromGmt(1942, 6, 4, 19, 0)
const SEA: Position = { lat: 32, lon: -175 }

type Squadrons = [name: string, aircraft: string, count: number, experience: Experience][]

const FAIR = { cloud: 0.2, kind: 'cumulus' as const, visibilityNmi: 20, rain: false, fog: false, windKnots: 12, seaState: 3 }
beforeEach(() => fixWeather(FAIR))
afterEach(() => fixWeather())

/** Enterprise's force at SEA with the squadrons given, and a Japanese force so far off on a bearing, on a course. */
function setup(allies: Squadrons, enemy: { bearing: number; nmi: number; heading: number; knots: number; ships?: string[] }, options: { seed?: number; time?: number; staff?: boolean } = {}): { state: SimState; enemyForce: TaskForce } {
  const bench: AirBench = {
    name: 'test',
    recorded: '',
    time: options.time ?? MORNING,
    hours: 0,
    forces: [
      { side: 'allies', name: 'Task Force 16', position: SEA, heading: 90, speedKnots: 5, ships: ['enterprise', 'northampton', 'balch'] },
      { side: 'japan', name: 'Striking Force', position: destination(SEA, enemy.bearing, enemy.nmi), heading: enemy.heading, speedKnots: enemy.knots, ships: enemy.ships ?? ['hiryu', 'kazagumo'] },
    ],
    bases: [],
    groups: [{ home: { shipId: 'enterprise' }, side: 'allies', squadrons: allies }],
    opening: [],
  }
  const state = airBenchState(world, options.seed ?? 1, bench)
  state.squadrons = state.squadrons.filter(squadron => !squadron.name.endsWith('floatplanes'))
  if (!options.staff) for (const squadron of state.squadrons) state.airOrders.push({ home: squadron.home, cap: 0, staff: false })
  if (!options.staff) state.human = 'allies'
  return { state, enemyForce: state.taskForces[1] as TaskForce }
}

/** A contact of the Allies' on a force, as it is now. */
function report(state: SimState, taskForce: TaskForce, more: Partial<Contact> = {}): Contact {
  const contact: Contact = { id: state.nextId++, side: 'allies', taskForceId: taskForce.id, level: 'classified', by: 'aircraft', firstSeen: state.time, lastSeen: state.time, held: true, position: { ...taskForce.position }, heading: taskForce.heading, speedKnots: taskForce.speedKnots, estimate: { count: 2, types: { fleetCarrier: 1, destroyer: 1 } }, ...more }
  state.contacts.push(contact)
  return contact
}

const id = (state: SimState, name: string): number => (state.squadrons.find(squadron => squadron.name === name) as { id: number }).id
/** Strikes ordered against something; one held armed for an order is not. */
const strikesOf = (state: SimState, side: Side): Flight[] => state.flights.filter(flight => flight.side === side && flight.mission === 'strike' && !flight.hold)

/** Runs on until a flight is at a phase, or so many hours have gone. */
function until(state: SimState, done: () => boolean, hours: number): void {
  for (let minute = 0; minute < hours * 60 && !done(); minute++) advanceSeconds(state, world, 60)
}

describe('a strike\'s aim', () => {
  it('is where a target steaming straight on will be when the strike gets there', () => {
    const { state, enemyForce } = setup([['VB-6', 'sbd-3', 18, 'trained'], ['VS-6', 'sbd-3', 18, 'trained']], { bearing: 0, nmi: 200, heading: 90, knots: 25 })
    const contact = report(state, enemyForce)
    // No more is heard of it: the aim is reckoned on this one report.
    fixWeather({ ...FAIR, fog: true, visibilityNmi: 1 })
    expect(applyCommand(state, world, 'allies', { type: 'OrderStrike', contactId: contact.id, squadrons: state.squadrons.map(squadron => ({ squadronId: squadron.id, count: 18 })) })).toEqual({ ok: true })
    const strike = strikesOf(state, 'allies')[0] as Flight
    let nearest = Infinity
    until(state, () => {
      if (strike.phase === 'outbound') nearest = Math.min(nearest, distanceNmi(strike.position, enemyForce.position))
      return strike.phase === 'onStation' || strike.phase === 'attacking'
    }, 6)
    expect(nearest).toBeLessThan(5)
  })

  it('is not taken by the staff on a report without a course, and is the turn after it has one', () => {
    const { state, enemyForce } = setup([['VB-6', 'sbd-3', 18, 'trained'], ['VS-6', 'sbd-3', 18, 'trained']], { bearing: 0, nmi: 150, heading: 90, knots: 10 }, { staff: true })
    const contact = report(state, enemyForce, { level: 'detected', estimate: { count: 4 } })
    delete contact.heading
    delete contact.speedKnots
    advanceSeconds(state, world, 1200)
    expect(strikesOf(state, 'allies')).toHaveLength(0)
    Object.assign(contact, { level: 'classified', heading: 90, speedKnots: 10, lastSeen: state.time, estimate: { count: 2, types: { fleetCarrier: 1, destroyer: 1 } } })
    advanceSeconds(state, world, 600)
    expect(strikesOf(state, 'allies').length).toBeGreaterThan(0)
    expect(strikesOf(state, 'allies')[0]?.target?.carriers).toBe(true)
  })
})

describe('the track a contact has made good', () => {
  it('is the line between fixes an hour apart, whatever it was steering at each', () => {
    const { state, enemyForce } = setup([], { bearing: 0, nmi: 150, heading: 45, knots: 20 })
    const contact = report(state, enemyForce, { heading: 45 })
    const first = { ...contact.position }
    // Half an hour north-east and half an hour south-east: ten miles east made good, though it steers south-east.
    const later = destination(first, 90, 14)
    plotTrack(contact, destination(first, 45, 10), state.time + 1800)
    expect(contact.madeGood).toBeUndefined()
    plotTrack(contact, later, state.time + 3600)
    Object.assign(contact, { position: later, lastSeen: state.time + 3600, heading: 135 })
    expect(contact.madeGood?.heading).toBeCloseTo(90, 0)
    expect(contact.madeGood?.speedKnots).toBeCloseTo(14, 1)
    expect(distanceNmi(runOn(contact, state.time + 3600, 3600), destination(later, 90, 14))).toBeLessThan(0.5)
    // Out of touch for longer than a run of reports lasts: a new one begins, and nothing is made good yet.
    plotTrack(contact, destination(later, 0, 60), state.time + 5 * 3600)
    expect(contact.madeGood).toBeUndefined()
    expect(contact.fix?.time).toBe(state.time + 5 * 3600)
  })
})

describe('a strike on its way out', () => {
  /** A strike sent at a stale place, with a scout holding the enemy or the scout shot down. */
  function sent(scout: boolean): { strike: Flight; stale: Position } {
    const { state, enemyForce } = setup([['VB-6', 'sbd-3', 18, 'trained'], ['VS-6', 'sbd-3', 1, 'trained']], { bearing: 0, nmi: 200, heading: 270, knots: 25 })
    report(state, enemyForce)
    const stale = destination(SEA, 90, 200)
    const strike = planFlight(state, world, 'allies', { mission: 'strike', parts: [{ squadronId: id(state, 'VB-6'), count: 18 }], target: { taskForceId: enemyForce.id, position: stale, carriers: true } }) as Flight
    Object.assign(strike, { phase: 'outbound', enduranceEnds: state.time + 5 * 3600 })
    const shadower = planFlight(state, world, 'allies', { mission: 'search', parts: [{ squadronId: id(state, 'VS-6'), count: 1 }], search: { fromBearing: 0, toBearing: 10, rangeNmi: 200 } }) as Flight
    delete shadower.search
    Object.assign(shadower, { phase: 'outbound', position: { ...enemyForce.position }, enduranceEnds: state.time + 5 * 3600, shadowing: { taskForceId: enemyForce.id, until: state.time + 5 * 3600 } })
    if (!scout) state.flights = state.flights.filter(flight => flight !== shadower)
    advanceSeconds(state, world, 3600)
    return { strike, stale }
  }

  it('hears where its target is from a scout that holds it, and nothing once the scout is gone', () => {
    const amended = sent(true)
    expect(distanceNmi(amended.strike.target!.position, amended.stale)).toBeGreaterThan(50)
    expect(amended.strike.heard).toBeDefined()
    const alone = sent(false)
    expect(distanceNmi(alone.strike.target!.position, alone.stale)).toBeLessThan(0.1)
    expect(alone.strike.heard).toBeUndefined()
  })

  it('is given the latest report as its leader sets out', () => {
    const { state, enemyForce } = setup([['VB-6', 'sbd-3', 18, 'trained']], { bearing: 0, nmi: 200, heading: 90, knots: 0 })
    const contact = report(state, enemyForce)
    applyCommand(state, world, 'allies', { type: 'OrderStrike', contactId: contact.id, squadrons: [{ squadronId: id(state, 'VB-6'), count: 18 }] })
    const strike = strikesOf(state, 'allies')[0] as Flight
    const moved = destination(contact.position, 270, 60)
    Object.assign(contact, { position: moved, speedKnots: 0 })
    until(state, () => strike.phase === 'outbound', 2)
    expect(distanceNmi(strike.target!.position, moved)).toBeLessThan(1)
    expect(strike.heard).toBe(contact.lastSeen)
  })

  it('flies on past an empty sea, hunts in a widening square from there, and says how far when its fuel sends it home', () => {
    const { state } = setup([['VB-6', 'sbd-3', 18, 'trained']], { bearing: 180, nmi: 500, heading: 90, knots: 10 })
    const strike = planFlight(state, world, 'allies', { mission: 'strike', parts: [{ squadronId: id(state, 'VB-6'), count: 18 }], target: { position: destination(SEA, 0, 100) } }) as Flight
    until(state, () => strike.phase === 'onStation', 4)
    const legs = [...strike.waypoints]
    expect(legs).toHaveLength(9)
    // On along the line it came out on, away from home.
    expect(distanceNmi(SEA, legs[0]!)).toBeCloseTo(100 + FLY_ON_NMI, 0)
    expect(distanceNmi(legs[1]!, legs[2]!)).toBeCloseTo(30, 0)
    expect(distanceNmi(legs[3]!, legs[4]!)).toBeCloseTo(60, 0)
    expect(distanceNmi(legs[7]!, legs[8]!)).toBeCloseTo(120, 0)
    until(state, () => strike.phase === 'returning', 8)
    expect(state.messages.find(message => message.kind === 'strikeMissed')?.detail).toMatch(/^Its fuel turned it home before its hunt was done, \d+ nautical miles into it\.|^It hunted round where they should have been, \d+ nautical miles in all/)
    expect(strike.hunted).toBeGreaterThan(90)
  })

  it('sent for carriers passes a cruiser force by, and goes back for it when it finds none', () => {
    const { state, enemyForce } = setup([['VB-6', 'sbd-3', 18, 'trained']], { bearing: 0, nmi: 110, heading: 0, knots: 0, ships: ['tone', 'chikuma'] })
    enemyForce.route = []
    const strike = planFlight(state, world, 'allies', { mission: 'strike', parts: [{ squadronId: id(state, 'VB-6'), count: 18 }], target: { taskForceId: 9999, position: destination(SEA, 0, 150), carriers: true } }) as Flight
    until(state, () => strike.passed !== undefined, 4)
    expect(strike.passed?.[0]?.taskForceId).toBe(enemyForce.id)
    expect(strike.attack).toBeUndefined()
    until(state, () => strike.phase === 'onStation', 1)
    expect(distanceNmi(strike.position, destination(SEA, 0, 150))).toBeLessThan(1)
    // Fuel for some three quarters of an hour of hunting before it must go home.
    strike.enduranceEnds = state.time + 9600
    until(state, () => strike.attack !== undefined || !state.flights.includes(strike), 9)
    expect(strike.attack?.taskForceId).toBe(enemyForce.id)
  })
})

describe('what is seen from the air', () => {
  const state = { ...setup([], { bearing: 0, nmi: 500, heading: 0, knots: 0 }).state }

  it('is a force some 27 miles off on a fair day, and 35 on the clearest, by a scout below the cloud', () => {
    expect(airSightNmi(state, SEA, true)).toBeCloseTo(27, 5)
    expect(airSightNmi(state, SEA)).toBeCloseTo(24.3, 5)
    fixWeather({ ...FAIR, visibilityNmi: 26, cloud: 0.6 })
    expect(airSightNmi(state, SEA, true)).toBeCloseTo(35.1, 5)
  })

  it('is as far again on either side of a strike with contact aircraft', () => {
    // Forty miles off the way of it: past its own sight, within theirs.
    const foundBy = (aircraft: 'd3a1' | 'sbd-3'): boolean => {
      const { state: sea } = setup([['Ours', aircraft, 18, 'trained']], { bearing: 0, nmi: 600, heading: 0, knots: 0 })
      const japanese = aircraft === 'd3a1'
      const [ours, theirs] = sea.taskForces as [TaskForce, TaskForce]
      const from = japanese ? theirs : ours
      const to = japanese ? ours : theirs
      const squadron = sea.squadrons[0]!
      if (japanese) Object.assign(squadron, { side: 'japan', home: { shipId: 'hiryu' } })
      to.position = destination(destination(from.position, 0, 100), 90, 40)
      const strike = planFlight(sea, world, from.side, { mission: 'strike', parts: [{ squadronId: squadron.id, count: 18 }], target: { taskForceId: to.id, position: destination(from.position, 0, 100) } }) as Flight
      Object.assign(strike, { phase: 'outbound', armed: true, position: destination(from.position, 0, 95), enduranceEnds: sea.time + 7200 })
      advanceSeconds(sea, world, 120)
      return strike.phase === 'attacking' || (strike.waypoints.length === 0 && Math.abs(strike.heading - 90) < 40)
    }
    expect(foundBy('d3a1')).toBe(true)
    expect(foundBy('sbd-3')).toBe(false)
  })
})

describe('a submarine under a strike\'s way', () => {
  it('is not seen while she is under water, so the strike goes on to its own target; on the surface she is', () => {
    for (const submerged of [true, false]) {
      const { state, enemyForce } = setup([['VB-6', 'sbd-3', 18, 'trained']], { bearing: 0, nmi: 110, heading: 0, knots: 0, ships: ['i-168'] })
      enemyForce.route = []
      const strike = planFlight(state, world, 'allies', { mission: 'strike', parts: [{ squadronId: id(state, 'VB-6'), count: 18 }], target: { position: destination(SEA, 0, 150) } }) as Flight
      until(state, () => {
        // Held as she is, whatever her own routine would do.
        enemyForce.submerged = submerged
        return strike.phase === 'onStation' || strike.phase === 'attacking' || strike.phase === 'returning'
      }, 4)
      expect(strike.phase === 'onStation').toBe(submerged)
      if (submerged) expect(strike.report).toBeUndefined()
    }
  })
})

describe('a carrier that enters port with a strike being got ready', () => {
  /** Enterprise off Pearl Harbor with a strike planned, run on to a phase and taken into port. */
  function entered(at: (strike: Flight) => boolean): { state: SimState; strike: Flight } {
    const { state } = setup([['VB-6', 'sbd-3', 18, 'trained']], { bearing: 0, nmi: 150, heading: 0, knots: 10 })
    state.bases.push(newBase(world.data, 'pearl-harbor', 'allies'))
    const strike = planFlight(state, world, 'allies', { mission: 'strike', parts: [{ squadronId: id(state, 'VB-6'), count: 18 }], target: { position: destination(SEA, 0, 100) } }) as Flight
    until(state, () => at(strike), 3)
    enterPort(state, world, state.taskForces[0]!, state.bases.at(-1)!)
    return { state, strike }
  }

  it('strikes it below, its aircraft free again, before any has left', () => {
    for (const phase of ['arming', 'spotting'] as const) {
      const { state, strike } = entered(each => each.phase === phase)
      expect(state.flights).not.toContain(strike)
      expect(state.squadrons[0]!.strength).toBe(18)
    }
  })

  it('leaves those already off to go on by themselves, and strikes the rest below', () => {
    const { state, strike } = entered(each => each.phase === 'launching' && each.moved >= 2)
    const off = Math.floor(strike.moved)
    expect(state.flights).toContain(strike)
    expect(strike.phase).toBe('formingUp')
    expect(strike.parts[0]!.count).toBe(off)
    expect(state.squadrons[0]!.servicing.reduce((sum, each) => sum + each.count, 0)).toBe(18 - off)
  })
})

describe('the last strike of the day', () => {
  /** Whether the staff strikes a report made at an hour, local: the sun is down before 19:30 there in October. */
  function struck(hourGmt: number): boolean {
    const { state, enemyForce } = setup([['VB-6', 'sbd-3', 18, 'trained'], ['VS-6', 'sbd-3', 18, 'trained']], { bearing: 0, nmi: 200, heading: 90, knots: 5 }, { staff: true, time: timeFromGmt(1942, 10, 5, hourGmt % 24, 0) + Math.floor(hourGmt / 24) * 86400 })
    report(state, enemyForce)
    advanceSeconds(state, world, 1200)
    return strikesOf(state, 'allies').length > 0
  }

  it('goes if it can get there before the sun sets, and not after', () => {
    // At 175° W the sun is highest near 23:30 GMT and sets near 05:20.
    expect(struck(26)).toBe(true)
    expect(struck(28)).toBe(false)
  })

  it('costs aircraft that come down on a deck after dark, and none by day', () => {
    const back = (time: number, seed: number): number => {
      const { state } = setup([['VB-6', 'sbd-3', 18, 'green']], { bearing: 180, nmi: 900, heading: 90, knots: 5 }, { time, seed })
      const strike = planFlight(state, world, 'allies', { mission: 'strike', parts: [{ squadronId: id(state, 'VB-6'), count: 18 }], target: { position: destination(SEA, 0, 100) } }) as Flight
      Object.assign(strike, { phase: 'circling', enduranceEnds: state.time + 3 * 3600, armed: false })
      advanceSeconds(state, world, 3600)
      return state.squadrons[0]?.strength ?? 0
    }
    const NIGHT = timeFromGmt(1942, 6, 4, 10, 0)
    const seeds = [1, 2, 3, 4, 5, 6]
    expect(seeds.map(seed => back(MORNING, seed))).toEqual(seeds.map(() => 18))
    expect(seeds.some(seed => back(NIGHT, seed) < 18)).toBe(true)
  })
})

describe('what the side sees of it', () => {
  it('has the track a contact has made good, and how old a leader\'s last report is', () => {
    const { state, enemyForce } = setup([['VB-6', 'sbd-3', 18, 'trained']], { bearing: 0, nmi: 200, heading: 90, knots: 10 })
    report(state, enemyForce, { madeGood: { heading: 80, speedKnots: 9 } })
    const view = buildView(state, world, 'allies')
    expect(view.contacts[0]?.madeGood).toEqual({ heading: 80, speedKnots: 9 })
    expect(view.airOrders[0]?.deck).toMatchObject({ kind: 'carrier', side: 'allies', lifts: 3 })
  })
})
