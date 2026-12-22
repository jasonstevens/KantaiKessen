import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { SimState } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, destination } from '../world/geometry.ts'
import { fixWeather } from '../world/weather.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type AirBench, airBenchState } from './airBench.ts'
import { meetRaid, meetRetiring } from './attack.ts'
import { planFlight } from './flights.ts'
import { REFORM_SECONDS, freeFighters, levelsOf, reach } from './height.ts'
import { detectFlights, keepPatrols } from './staff.ts'
import { beginAttack, stepAttack } from './strike.ts'
import type { Flight } from './types.ts'

const world = loadWorld()
const JUNE = timeFromGmt(1942, 6, 4, 22, 0)
const AT: Position = { lat: 30, lon: -179 }
const FAIR = { cloud: 0.2, kind: 'cumulus' as const, visibilityNmi: 20, rain: false, fog: false, windKnots: 10, seaState: 3 }
beforeEach(() => fixWeather(FAIR))
afterEach(() => fixWeather())

type Squadrons = AirBench['groups'][number]['squadrons']

/** A Japanese force of Kaga, which has no radar, or an American one of Enterprise, which has: its fighters over it, and a carrier of the other side 150 miles off with the raids. */
function setup(side: Side, patrol: Squadrons, raiders: Squadrons, seed = 1): SimState {
  const [ship, other] = side === 'japan' ? ['kaga', 'enterprise'] : ['enterprise', 'kaga']
  const state = airBenchState(world, seed, {
    name: 'test',
    recorded: '',
    time: JUNE,
    hours: 0,
    forces: [
      { side, name: 'Ours', position: AT, heading: 0, speedKnots: 20, ships: [ship] },
      { side: side === 'japan' ? 'allies' : 'japan', name: 'Theirs', position: destination(AT, 90, 150), heading: 0, speedKnots: 20, ships: [other] },
    ],
    bases: [],
    groups: [
      { home: { shipId: ship }, side, squadrons: patrol },
      { home: { shipId: other }, side: side === 'japan' ? 'allies' : 'japan', squadrons: raiders },
    ],
    opening: [],
  })
  return state
}

/** Puts a squadron's aircraft in the air: a patrol over its ship, or a raid so many miles east of the force. */
function up(state: SimState, name: string, count: number, options: { nmi?: number; capFt?: number; low?: true; detected?: boolean } = {}, ...also: [string, number][]): Flight {
  const parts = [[name, count] as const, ...also].map(([each, wanted]) => ({ squadronId: state.squadrons.find(squadron => squadron.name === each)!.id, count: wanted }))
  const side = state.squadrons.find(squadron => squadron.name === name)!.side
  const raid = options.nmi !== undefined
  const flight = planFlight(state, world, side, { mission: raid ? 'strike' : 'cap', parts, ...(raid && { target: { position: AT, taskForceId: state.taskForces[0]!.id } }), ...(options.capFt !== undefined && { altitudeFt: options.capFt }), ...(options.low && { low: true }) }) as Flight
  Object.assign(flight, raid ? { phase: 'outbound', position: destination(AT, 90, options.nmi!), enduranceEnds: state.time + 9e4 } : { phase: 'onStation', position: { ...AT }, enduranceEnds: state.time + 9e4 })
  if (options.detected) flight.detected = state.time
  return flight
}

const levelOf = (raid: Flight, kind: string) => raid.met!.levels.find(level => level.kind === kind)!

describe('the heights of a raid', () => {
  it('are its navy\'s for each kind of attack, its fighters shared among them', () => {
    const state = setup('japan', [], [['VT', 'tbd-1', 15, 'trained'], ['VB', 'sbd-3', 30, 'trained'], ['VF', 'f4f-4', 9, 'trained']])
    const raid = up(state, 'VT', 15, { nmi: 24 }, ['VB', 30], ['VF', 9])
    expect(levelsOf(state, world, raid).map(({ altitudeFt, kind, bombers, escorts }) => ({ altitudeFt, kind, bombers, escorts }))).toEqual([
      { altitudeFt: 17000, kind: 'dive', bombers: 30, escorts: 6 },
      { altitudeFt: 1500, kind: 'torpedo', bombers: 15, escorts: 3 },
    ])
  })
})

describe('what a patrol can reach', () => {
  it('is what it climbs to in the minutes it has', () => {
    const wildcat = world.data.aircraft['f4f-4']!.climbFtPerMin!
    const zero = world.data.aircraft['a6m2']!.climbFtPerMin!
    expect(reach(wildcat, 10, 10000, 15000)).toBe(1)
    expect(reach(wildcat, 10, 10000, 20000)).toBe(0.75)
    expect(reach(zero, 10, 10000, 15000)).toBe(1)
    expect(reach(zero, 10, 10000, 20000)).toBe(1)
    expect(reach(wildcat, 0, 10000, 5000)).toBe(1)
  })
})

describe('a patrol nobody directs', () => {
  it('goes down after torpedo planes, and the dive bombers above it are met only once they have dropped', () => {
    let after = 0
    for (let seed = 1; seed <= 10; seed++) {
      const state = setup('japan', [['Zeros', 'a6m2', 12, 'veteran']], [['VT', 'tbd-1', 15, 'trained'], ['VB', 'sbd-3', 18, 'trained']], seed)
      up(state, 'Zeros', 12, { capFt: 13000 })
      const raid = up(state, 'VT', 15, { nmi: 11, detected: true }, ['VB', 18])
      raid.met = meetRaid(state, world, raid, AT)
      expect(levelOf(raid, 'torpedo').engaged).toBeGreaterThan(0)
      expect(levelOf(raid, 'dive')).toMatchObject({ engaged: 0, harried: false })
      expect(raid.parts[1]!.count).toBe(18)
      meetRetiring(state, world, raid, AT)
      expect(levelOf(raid, 'dive')).toMatchObject({ when: 'retiring', harried: false })
      after += levelOf(raid, 'dive').engaged
    }
    expect(after).toBeGreaterThan(20)
  })

  it('meets dive bombers alone on the way in when it stands near their height, and not from well under it', () => {
    const met = (capFt: number): Flight => {
      const state = setup('japan', [['Zeros', 'a6m2', 12, 'veteran']], [['VB', 'sbd-3', 18, 'trained']])
      up(state, 'Zeros', 12, { capFt })
      const raid = up(state, 'VB', 18, { nmi: 24, detected: true })
      raid.met = meetRaid(state, world, raid, AT)
      return raid
    }
    expect(levelOf(met(16000), 'dive')).toMatchObject({ seen: true, when: 'approach', engaged: 12, harried: true })
    expect(levelOf(met(10000), 'dive')).toMatchObject({ seen: false, when: 'retiring', engaged: 0 })
  })
})

describe('a patrol whose plot gives the height of a raid', () => {
  it('sends fighters up to dive bombers it can\'t see, and about three in ten find them before the bombs', () => {
    const met = (time: number): number => {
      let engaged = 0
      for (let seed = 1; seed <= 20; seed++) {
        const state = setup('allies', [['Fighters', 'f4f-4', 20, 'trained']], [['Dive', 'd3a1', 18, 'trained']], seed)
        state.time = time
        up(state, 'Fighters', 20, { capFt: 10000 })
        const raid = up(state, 'Dive', 18, { nmi: 24, detected: true })
        raid.met = meetRaid(state, world, raid, AT)
        engaged += levelOf(raid, 'dive').engaged
      }
      return engaged / 20
    }
    expect(met(JUNE)).toBe(0)
    const august = met(timeFromGmt(1942, 8, 24, 4, 0))
    expect(august).toBeGreaterThan(3)
    expect(august).toBeLessThan(9)
  })
})

describe('fighters gone after a raid', () => {
  /** Torpedo planes met, and how many of the patrol are left for dive bombers. */
  function left(side: Side): number {
    const state = setup(side, [['Fighters', side === 'japan' ? 'a6m2' : 'f4f-4', 20, 'trained']], [['Torpedo', side === 'japan' ? 'tbd-1' : 'b5n2', 12, 'trained'], ['Dive', side === 'japan' ? 'sbd-3' : 'd3a1', 18, 'trained']])
    const patrol = up(state, 'Fighters', 20, side === 'allies' ? { capFt: 11000 } : {})
    const raid = up(state, 'Torpedo', 12, { nmi: 24, detected: true })
    raid.met = meetRaid(state, world, raid, AT)
    return freeFighters(state, patrol)
  }

  it('are all of a patrol nobody directs, and of one that is directed only those sent', () => {
    expect(left('japan')).toBe(0)
    expect(left('allies')).toBeGreaterThan(5)
  })

  it('are back at height for the next once the first has gone and they have climbed again', () => {
    const state = setup('japan', [['Zeros', 'a6m2', 12, 'veteran']], [['VT', 'tbd-1', 15, 'trained'], ['VB', 'sbd-3', 18, 'trained']])
    const patrol = up(state, 'Zeros', 12)
    const first = up(state, 'VT', 15, { nmi: 11, detected: true })
    first.met = meetRaid(state, world, first, AT)
    state.time += 600
    const second = up(state, 'VB', 18, { nmi: 11, detected: true })
    expect(meetRaid(state, world, second, AT).engaged).toBe(0)
    // Eight miles in, the last section's drop, the time to form up, and 11,500 feet to climb.
    state.time += REFORM_SECONDS + 600
    expect(freeFighters(state, patrol)).toBe(patrol.parts[0]!.count)
    expect(meetRaid(state, world, second, AT).engaged).toBe(patrol.parts[0]!.count)
  })

  it('go on to the next low raid as soon as they are through with the first, as at Midway', () => {
    const state = setup('japan', [['Zeros', 'a6m2', 12, 'veteran']], [['VT', 'tbd-1', 30, 'trained']])
    const patrol = up(state, 'Zeros', 12)
    const first = up(state, 'VT', 15, { nmi: 11, detected: true })
    first.met = meetRaid(state, world, first, AT)
    // On its heels: they are still among the first.
    const close = structuredClone(state)
    const heels = up(close, 'VT', 15, { nmi: 11, detected: true })
    expect(meetRaid(close, world, heels, AT).engaged).toBe(0)
    state.time += 600
    expect(freeFighters(state, patrol)).toBe(0)
    const second = up(state, 'VT', 15, { nmi: 11, detected: true })
    expect(meetRaid(state, world, second, AT).engaged).toBe(patrol.parts[0]!.count)
    expect(patrol.committed!.reduce((sum, each) => sum + each.count, 0)).toBe(patrol.parts[0]!.count)
  })
})

describe('a raid\'s escort', () => {
  it('holds off its own number of the fighters over a force, however many patrols they are in', () => {
    const brought = (patrols: number): number => {
      let lost = 0
      for (let seed = 1; seed <= 40; seed++) {
        const state = setup('allies', [['Fighters', 'f4f-4', 12, 'trained']], [['Torpedo', 'b5n2', 12, 'trained'], ['Escort', 'a6m2', 3, 'trained']], seed)
        for (let each = 0; each < patrols; each++) up(state, 'Fighters', 12 / patrols, { capFt: 7000 })
        const raid = up(state, 'Torpedo', 12, { nmi: 24, detected: true })
        raid.parts.push({ squadronId: state.squadrons.find(squadron => squadron.name === 'Escort')!.id, count: 3 })
        lost += meetRaid(state, world, raid, AT).raidLost
      }
      return lost
    }
    expect(brought(4)).toBeGreaterThan(0.8 * brought(1))
  })
})

describe('a raid all of it high', () => {
  it('is not seen by a force with no radar and no patrol until it tips over', () => {
    const state = setup('japan', [], [['VB', 'sbd-3', 18, 'trained']])
    const raid = up(state, 'VB', 18, { nmi: 6 })
    detectFlights(state, world)
    expect(raid.detected).toBeUndefined()
    beginAttack(state, world, raid, state.taskForces[0]!)
    const first = Math.min(...raid.attack!.sections.map(section => section.at))
    while (raid.detected === undefined && state.time < first) {
      state.time++
      stepAttack(state, world, raid)
    }
    expect(raid.detected).toBe(first - 40)
    expect(raid.met!.warned).toBe(false)
  })
})

describe('a low patrol', () => {
  it('stands where it is ordered, and meets torpedo planes on their way in', () => {
    const state = setup('allies', [['VF', 'f4f-4', 16, 'trained']], [['Torpedo', 'b5n2', 12, 'trained']])
    // High enough that those above don't see them.
    expect(applyCommand(state, world, 'allies', { type: 'SetAirOrders', home: { shipId: 'enterprise' }, cap: 12, lowCap: 4, capFt: 20000 })).toEqual({ ok: true })
    keepPatrols(state, world)
    const patrols = state.flights.filter(flight => flight.mission === 'cap')
    expect(patrols.map(flight => [flight.low === true, flight.altitudeFt, flight.parts[0]!.count])).toEqual([[true, 2000, 4], [false, 20000, 8]])
    for (const flight of patrols) Object.assign(flight, { phase: 'onStation', position: { ...AT } })
    const raid = up(state, 'Torpedo', 12, { nmi: 24, detected: true })
    raid.met = meetRaid(state, world, raid, AT)
    expect(levelOf(raid, 'torpedo')).toMatchObject({ seen: true, when: 'approach' })
    expect(levelOf(raid, 'torpedo').engaged).toBeGreaterThanOrEqual(4)
  })

  it('may be of dive bombers, which bring torpedo planes down; they fly no other', () => {
    const state = setup('allies', [['VS', 'sbd-3', 16, 'trained']], [['Torpedo', 'b5n2', 18, 'trained']])
    expect(planFlight(state, world, 'allies', { mission: 'cap', parts: [{ squadronId: state.squadrons[0]!.id, count: 8 }] })).toBe('Only fighters fly a combat air patrol.')
    up(state, 'VS', 8, { low: true })
    const raid = up(state, 'Torpedo', 18, { nmi: 24, detected: true })
    raid.met = meetRaid(state, world, raid, AT)
    expect(raid.met.raidLost).toBeGreaterThan(0)
  })
})
