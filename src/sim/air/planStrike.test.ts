import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { Contact } from '../detect/contacts.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, destination } from '../world/geometry.ts'
import { fixWeather } from '../world/weather.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type AirBench, airBenchState } from './airBench.ts'
import { shipTargets, tellOff } from './attack.ts'
import { cutDeckloads } from './planStrike.ts'
import { flightCount, squadronOf } from './squadrons.ts'
import type { AttackSection, Flight } from './types.ts'
import { deckload } from './wind.ts'

const world = loadWorld()
const JUNE = timeFromGmt(1942, 6, 4, 19, 0)
const OCTOBER = timeFromGmt(1942, 10, 4, 19, 0)
const SEA: Position = { lat: 32, lon: -175 }
const FAIR = { cloud: 0.2, kind: 'cumulus' as const, visibilityNmi: 20, rain: false, fog: false, windKnots: 20, seaState: 3 }
beforeEach(() => fixWeather(FAIR))
afterEach(() => fixWeather())

/** A side's carriers with their groups, the other side's force 100 miles north of them, and its report. */
function setup(side: Side, groups: AirBench['groups'], options: { time?: number; carriers: string[]; enemy: string[]; seed?: number }): { state: SimState; contact: Contact; enemyForce: TaskForce } {
  const other: Side = side === 'allies' ? 'japan' : 'allies'
  const state = airBenchState(world, options.seed ?? 1, {
    name: 'test',
    recorded: '',
    time: options.time ?? JUNE,
    hours: 0,
    forces: [
      { side, name: 'Ours', position: SEA, heading: 0, speedKnots: 5, ships: options.carriers },
      { side: other, name: 'Theirs', position: destination(SEA, 0, 100), heading: 90, speedKnots: 5, ships: options.enemy },
    ],
    bases: [],
    groups,
    opening: [],
  })
  state.human = side
  for (const id of options.carriers) state.airOrders.push({ home: { shipId: id }, cap: 0, staff: false })
  const enemyForce = state.taskForces[1] as TaskForce
  const contact: Contact = { id: state.nextId++, side, taskForceId: enemyForce.id, level: 'classified', by: 'aircraft', firstSeen: state.time, lastSeen: state.time, held: true, position: { ...enemyForce.position }, heading: 90, speedKnots: 5, estimate: { count: options.enemy.length, types: { fleetCarrier: 2 } } }
  state.contacts.push(contact)
  return { state, contact, enemyForce }
}

const strikes = (state: SimState): Flight[] => state.flights.filter(flight => flight.mission === 'strike')
const roles = (state: SimState, flight: Flight): Record<string, number> => {
  const by: Record<string, number> = {}
  for (const part of flight.parts) {
    const role = world.data.aircraft[squadronOf(state, part.squadronId)?.aircraft ?? '']?.role ?? ''
    by[role] = (by[role] ?? 0) + part.count
  }
  return by
}
/** Orders every squadron of a home at a contact. */
function order(state: SimState, side: Side, contact: Contact, shipId: string): void {
  const squadrons = state.squadrons.filter(squadron => 'shipId' in squadron.home && squadron.home.shipId === shipId).map(squadron => ({ squadronId: squadron.id, count: squadron.strength }))
  expect(applyCommand(state, world, side, { type: 'OrderStrike', contactId: contact.id, squadrons })).toEqual({ ok: true })
}

const ENTERPRISE: AirBench['groups'] = [{ home: { shipId: 'enterprise' }, side: 'allies', squadrons: [['VF-6', 'f4f-4', 10, 'trained'], ['VB-6', 'sbd-3', 17, 'trained'], ['VS-6', 'sbd-3', 16, 'trained'], ['VT-6', 'tbd-1', 14, 'trained']] }]

describe('a carrier\'s deckload', () => {
  it('is what her deck spots behind a run', () => {
    const of = (id: string): number => deckload(world.data.classes[id] as Parameters<typeof deckload>[0])
    expect(of('lexington')).toBe(50)
    expect(of('yorktown')).toBe(36)
    expect(of('soryu')).toBe(28)
  })

  it('cuts a strike into loads, dive bombers first, its escort shared', () => {
    const loads = cutDeckloads([{ squadronId: 1, count: 10, role: 'fighter' }, { squadronId: 2, count: 14, role: 'torpedoBomber' }, { squadronId: 3, count: 33, role: 'diveBomber' }], 36)
    expect(loads).toEqual([
      [{ squadronId: 3, count: 31 }, { squadronId: 1, count: 5 }],
      [{ squadronId: 3, count: 2 }, { squadronId: 2, count: 14 }, { squadronId: 1, count: 5 }],
    ])
  })

  it('leaves behind the fighters over a full deck, and sends none off alone', () => {
    const loads = cutDeckloads([{ squadronId: 1, count: 6, role: 'fighter' }, { squadronId: 2, count: 13, role: 'torpedoBomber' }, { squadronId: 3, count: 32, role: 'diveBomber' }], 50)
    expect(loads).toEqual([[{ squadronId: 3, count: 32 }, { squadronId: 2, count: 13 }, { squadronId: 1, count: 3 }]])
  })
})

describe('a carrier\'s strike', () => {
  it('goes in two deckloads, the second spotted when the first is off, and in June 1942 they leave together', () => {
    const { state, contact } = setup('allies', ENTERPRISE, { carriers: ['enterprise'], enemy: ['hiryu', 'soryu'] })
    order(state, 'allies', contact, 'enterprise')
    const [first, second] = strikes(state) as [Flight, Flight]
    expect(strikes(state)).toHaveLength(2)
    expect(roles(state, first)).toEqual({ diveBomber: 31, fighter: 5 })
    expect(roles(state, second)).toEqual({ diveBomber: 2, torpedoBomber: 14, fighter: 5 })
    let spotted: number | undefined
    for (let minute = 0; minute < 240 && first.departed === undefined; minute++) {
      if (second.phase !== 'arming') spotted ??= first.phase === 'formingUp' ? 1 : 0
      advanceSeconds(state, world, 60)
    }
    expect(spotted).toBe(1)
    expect(second.departed?.time).toBe(first.departed?.time)
    // The first has flown the longer, waiting.
    expect(second.enduranceEnds as number).not.toBe(first.enduranceEnds)
    expect(first.knots).toBe(second.knots)
  })

  it('goes a deckload at a time in October', () => {
    const { state, contact } = setup('allies', ENTERPRISE, { carriers: ['enterprise'], enemy: ['shokaku', 'zuikaku'], time: OCTOBER })
    order(state, 'allies', contact, 'enterprise')
    const [first, second] = strikes(state) as [Flight, Flight]
    for (let minute = 0; minute < 240 && first.departed === undefined; minute++) advanceSeconds(state, world, 60)
    expect(second.phase === 'arming' || second.phase === 'spotting').toBe(true)
    expect(first.wave).toBeUndefined()
  })
})

describe('Japan\'s carriers', () => {
  it('strike as one body, a wave of both kinds, and their second deckloads are the second wave', () => {
    const group = (ship: string): AirBench['groups'][number] => ({ home: { shipId: ship }, side: 'japan', squadrons: [[`${ship} fighters`, 'a6m2', 10, 'veteran'], [`${ship} bombers`, 'd3a1', 18, 'veteran'], [`${ship} attack`, 'b5n2', 18, 'veteran']] })
    const { state, contact } = setup('japan', [group('hiryu'), group('soryu')], { carriers: ['hiryu', 'soryu'], enemy: ['enterprise', 'hornet'] })
    order(state, 'japan', contact, 'hiryu')
    order(state, 'japan', contact, 'soryu')
    const of = (ship: string, nth: number): Flight => strikes(state).find(flight => 'shipId' in flight.home && flight.home.shipId === ship && flight.deckload === nth) as Flight
    expect(strikes(state)).toHaveLength(4)
    expect(of('hiryu', 0).wave).toBe(of('soryu', 0).wave)
    expect(of('hiryu', 1).wave).toBe(of('soryu', 1).wave)
    expect(of('hiryu', 0).wave).not.toBe(of('hiryu', 1).wave)
    expect(roles(state, of('hiryu', 0)).diveBomber).toBe(18)
    expect(roles(state, of('soryu', 0)).torpedoBomber).toBe(18)
    const leaders = [of('hiryu', 0), of('soryu', 0)]
    for (let minute = 0; minute < 240 && leaders.some(flight => flight.departed === undefined); minute++) advanceSeconds(state, world, 60)
    expect(leaders[0]?.departed?.time).toBe(leaders[1]?.departed?.time)
  })
})

describe('a strike not yet gone', () => {
  /** The staff's strike at two battleships and their screen, and a second force reported 20 minutes later, 25 miles beyond. */
  function retargeted(second: string[], types: Contact['estimate']['types']): { first: Contact; later: Contact; strike: Flight } {
    const { state, contact: first } = setup('allies', ENTERPRISE, { carriers: ['enterprise'], enemy: ['hiei', 'kirishima', 'tone', 'chikuma', 'kazagumo', 'yugumo'] })
    state.airOrders = [{ home: { shipId: 'enterprise' }, cap: 0, staff: true }]
    first.estimate = { count: 6, types: { battleship: 2, heavyCruiser: 2, destroyer: 2 } }
    advanceSeconds(state, world, 1200)
    const strike = strikes(state).find(flight => flight.target?.taskForceId === first.taskForceId) as Flight
    expect(strike).toBeDefined()
    expect(['arming', 'spotting', 'ready', 'launching']).toContain(strike.phase)
    const later: Contact = { ...first, id: state.nextId++, taskForceId: 9999, firstSeen: state.time, lastSeen: state.time, held: false, position: destination(first.position, 0, 25), estimate: { count: second.length, types } }
    state.contacts.push(later)
    advanceSeconds(state, world, 660)
    return { first, later, strike }
  }

  it('is sent at the carriers when they are reported after the battleships', () => {
    const { later, strike } = retargeted(['shokaku', 'zuikaku'], { fleetCarrier: 2 })
    expect(strike.target).toMatchObject({ taskForceId: later.taskForceId, carriers: true })
  })

  it('keeps its target for a force worth no more', () => {
    const { first, strike } = retargeted(['haruna', 'kongo'], { battleship: 2 })
    expect(strike.target?.taskForceId).toBe(first.taskForceId)
  })
})

describe('a squadron\'s ship', () => {
  const sectionsOf = (flight: Flight): AttackSection[] => flight.parts.flatMap((part, index) => Array.from({ length: part.count / 3 }, () => ({ part: index, count: 3, kind: 'dive' as const, at: -Infinity, from: 0 })))
  /** A flight of these squadrons over the enemy, told off for its ships. */
  function over(state: SimState, enemyForce: TaskForce, names: string[], count = 18): Flight {
    const flight: Flight = { id: state.nextId++, side: 'allies', mission: 'strike', home: { shipId: 'enterprise' }, parts: names.map(name => ({ squadronId: state.squadrons.find(squadron => squadron.name === name)?.id ?? -1, count })), phase: 'attacking', moved: 0, position: { ...enemyForce.position }, heading: 0, knots: 130, waypoints: [], armed: true }
    const sections = sectionsOf(flight)
    tellOff(state, world, flight, sections, shipTargets(state, world, enemyForce), enemyForce.id)
    flight.attack = { taskForceId: enemyForce.id, began: state.time, approach: 180, before: flightCount(flight), sections }
    state.flights.push(flight)
    return flight
  }
  const aims = (flight: Flight): Set<string | undefined> => new Set(flight.attack?.sections.map(section => section.aim))
  const GROUPS: AirBench['groups'] = [{ home: { shipId: 'enterprise' }, side: 'allies', squadrons: [['VB-6', 'sbd-3', 18, 'trained'], ['VS-6', 'sbd-3', 18, 'trained'], ['VB-3', 'sbd-3', 18, 'trained']] }]

  it('is one of the carriers for each squadron, the next to come taking the one with fewer on her', () => {
    const { state, enemyForce } = setup('allies', GROUPS, { carriers: ['enterprise'], enemy: ['hiryu', 'soryu', 'tone', 'kazagumo'] })
    const both = over(state, enemyForce, ['VB-6', 'VS-6'])
    expect(aims(both)).toEqual(new Set(['hiryu', 'soryu']))
    // Those six of one squadron gone from her.
    const thinned = both.attack?.sections.filter(section => section.aim === 'soryu') ?? []
    for (const section of thinned.slice(0, 3)) section.count = 0
    expect(aims(over(state, enemyForce, ['VB-3']))).toEqual(new Set(['soryu']))
  })

  it('is the other carrier when one is sunk', () => {
    const { state, enemyForce } = setup('allies', GROUPS, { carriers: ['enterprise'], enemy: ['hiryu', 'soryu', 'tone'] })
    const soryu = state.ships.find(ship => ship.id === 'soryu')
    if (soryu) soryu.sunk = { time: state.time, position: { ...enemyForce.position }, how: 'test' }
    expect(aims(over(state, enemyForce, ['VB-6', 'VS-6']))).toEqual(new Set(['hiryu']))
  })

  it('is what most of its sections drop at', () => {
    let followed = 0
    let ran = 0
    for (let seed = 1; seed <= 60; seed++) {
      const { state, enemyForce } = setup('allies', GROUPS, { carriers: ['enterprise'], enemy: ['shigure', 'shiratsuyu', 'ariake', 'yugure', 'tone'], seed })
      const flight = over(state, enemyForce, ['VB-6'], 9)
      flight.position = { ...enemyForce.position }
      for (let minute = 0; minute < 10 && flight.phase === 'attacking'; minute++) advanceSeconds(state, world, 60)
      for (const section of flight.attack?.sections ?? []) {
        if (!section.run) continue
        ran++
        if (section.run.shipId === section.aim) followed++
      }
    }
    expect(ran).toBeGreaterThan(150)
    // Told off for Tone: 0.85 follow, and of the rest a share finds her all the same.
    expect(followed / ran).toBeGreaterThan(0.82)
    expect(followed / ran).toBeLessThan(0.99)
  })
})
