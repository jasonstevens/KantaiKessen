import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { shipRecord } from '../data/ships.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { fixWeather } from '../world/weather.ts'
import { loadWorld } from '../world/testWorld.ts'
import { AIR_BENCHES, type AirBench, airBenchState } from './airBench.ts'
import { practiceOf } from './practice.ts'
import { squadronOf } from './squadrons.ts'
import type { Flight } from './types.ts'

const world = loadWorld()
const FAIR = { cloud: 0.2, kind: 'cumulus' as const, visibilityNmi: 20, rain: false, fog: false, windKnots: 12, seaState: 3 }
beforeEach(() => fixWeather(FAIR))
afterEach(() => fixWeather())

/** A side's searches as they are first planned, the bench run on until it has some, with nothing known but what is given. */
function planned(bench: AirBench, side: Side, known: AirBench['known'] = [], carriersOnly = true): { state: SimState; searches: Flight[] } {
  const state = airBenchState(world, 1, { ...bench, known, opening: [], groups: carriersOnly ? bench.groups.filter(group => 'shipId' in group.home) : bench.groups })
  const of = (): Flight[] => state.flights.filter(flight => flight.side === side && flight.mission === 'search')
  for (let minute = 0; minute < 180 && of().length === 0; minute++) advanceSeconds(state, world, 60)
  return { state, searches: of() }
}

const bench = (key: string): AirBench => AIR_BENCHES[key] as AirBench
const roleOf = (state: SimState, flight: Flight): string => world.data.aircraft[squadronOf(state, flight.parts[0]?.squadronId ?? -1)?.aircraft ?? '']?.role ?? ''
const countOf = (flights: readonly Flight[]): number => flights.reduce((sum, flight) => sum + flight.parts.reduce((all, part) => all + part.count, 0), 0)
const linesOf = (flights: readonly Flight[]): number[] => flights.flatMap(flight => flight.search?.bearings ?? []).toSorted((a, b) => a - b)
/** How far a bearing lies from another, either way. */
const off = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180)

describe('a carrier force\'s search', () => {
  it('is Japan\'s at Midway with no report: seven lines over 150 degrees about its course, floatplanes and attack planes', () => {
    const { state, searches } = planned({ ...bench('midway'), searches: [] }, 'japan')
    const lines = linesOf(searches)
    expect(lines).toHaveLength(7)
    expect(countOf(searches)).toBe(7)
    for (const line of lines) expect(off(line, 135)).toBeLessThanOrEqual(75)
    const roles = searches.map(flight => roleOf(state, flight))
    expect(roles).not.toContain('diveBomber')
    expect(roles).toContain('torpedoBomber')
    for (const id of ['tone', 'chikuma']) expect(countOf(searches.filter(flight => 'shipId' in flight.home && flight.home.shipId === id))).toBe(2)
    // One of less radius than the search's flies an outer line, at its own.
    for (const flight of searches) {
      if ((flight.search?.rangeNmi ?? 0) >= 270) continue
      for (const line of flight.search?.bearings ?? []) expect(off(line, 135)).toBeGreaterThan(50)
    }
  })

  it('is Nagumo\'s own at the Midway bench, and his staff flies no other that morning', () => {
    const { state, searches } = planned(bench('midway'), 'japan')
    expect(linesOf(searches)).toEqual([31, 54, 77, 100, 123, 158, 181])
    advanceSeconds(state, world, 3600)
    expect(state.flights.filter(flight => flight.side === 'japan' && flight.mission === 'search')).toHaveLength(7)
  })

  it('is one carrier\'s, in pairs over 140 degrees toward a report, in October 1942', () => {
    const santaCruz = bench('santaCruz')
    const { state, searches } = planned(santaCruz, 'allies', [{ side: 'allies', force: 'Carrier Group', hoursOld: 12 }])
    const own = searches.filter(flight => 'shipId' in flight.home)
    expect(new Set(own.map(flight => ('shipId' in flight.home ? flight.home.shipId : '')))).toEqual(new Set(['enterprise']))
    expect(own.every(flight => roleOf(state, flight) === 'diveBomber' && flight.armed && flight.bombKg === 227)).toBe(true)
    const lines = linesOf(own)
    expect(lines).toHaveLength(10)
    expect(countOf(own)).toBe(20)
    const enemy = santaCruz.forces.find(force => force.name === 'Carrier Group')?.position as Position
    const home = santaCruz.forces.find(force => force.name === 'Task Force 16')?.position as Position
    for (const line of lines) expect(off(line, bearingDegrees(home, enemy))).toBeLessThanOrEqual(71)
  })

  it('is all round with no report, and 18 single aircraft to 200 miles in May 1942', () => {
    const { searches } = planned({ ...bench('coralSea8'), searches: [] }, 'allies')
    const own = searches.filter(flight => 'shipId' in flight.home)
    expect(countOf(own)).toBe(18)
    const lines = linesOf(own)
    expect(lines).toHaveLength(18)
    lines.forEach((line, index) => expect(line - (lines[index - 1] ?? line - 20)).toBeCloseTo(20, 5))
    expect(own.every(flight => flight.search?.rangeNmi === 200 && !flight.armed)).toBe(true)
    // October 1942's, with none either, goes all round as well.
    const october = planned(bench('santaCruz'), 'allies').searches.filter(flight => 'shipId' in flight.home)
    const gaps = linesOf(october)
    expect(Math.max(...gaps.map((line, index) => line - (gaps[index - 1] ?? line)))).toBeLessThan(45)
    expect((gaps.at(-1) as number) - (gaps[0] as number)).toBeGreaterThan(300)
  })

  it('goes to 250 miles after noon on 24 August 1942, and to 200 in the morning', () => {
    const august = bench('easternSolomons')
    const range = (time: number): (number | undefined)[] => planned({ ...august, time }, 'allies').searches.filter(flight => 'shipId' in flight.home).map(flight => flight.search?.rangeNmi)
    expect(new Set(range(august.time))).toEqual(new Set([200]))
    expect(new Set(range(august.time + 7 * 3600))).toEqual(new Set([250]))
  })

  it('comes home between its line and the next on its left', () => {
    const { state } = planned({ ...bench('coralSea8'), searches: [] }, 'allies')
    const lines = (): Flight[] => state.flights.filter(flight => flight.side === 'allies' && flight.mission === 'search' && flight.sector && 'shipId' in flight.home)
    for (let minute = 0; minute < 90 && lines().length === 0; minute++) advanceSeconds(state, world, 60)
    const flight = lines()[0] as Flight
    const [out, across] = flight.waypoints as [Position, Position]
    const from = flight.position
    const bearing = flight.sector?.bearing as number
    expect(distanceNmi(from, out)).toBeGreaterThan(195)
    // Half the gap of 20 degrees at 200 miles, to the left.
    expect(distanceNmi(out, across)).toBeCloseTo(200 * Math.sin(Math.PI / 18), 0)
    expect(((bearing - bearingDegrees(from, across) + 540) % 360) - 180).toBeCloseTo(10, 0)
    // The sea midway between two lines is seen on the way home and not on the way out.
    const midway = destination(from, (bearing + 350) % 360, 195)
    const sight = 15
    expect(distanceNmi(midway, destination(from, bearing, 195))).toBeGreaterThan(sight)
    expect(distanceNmi(midway, across)).toBeLessThan(sight)
  })

  it('is flown once a morning by a force near the date line', () => {
    const state = airBenchState(world, 1, { ...bench('midway'), opening: [] })
    const mornings = new Set<number>()
    // From dawn to local noon.
    for (let minute = 0; minute < 6 * 60; minute++) {
      advanceSeconds(state, world, 60)
      for (const flight of state.flights) if (flight.side === 'allies' && 'shipId' in flight.home && flight.search) mornings.add(flight.id)
    }
    expect(mornings.size).toBeLessThanOrEqual(2)
    expect(mornings.size).toBeGreaterThan(0)
  })
})

describe('a base\'s search', () => {
  it('sends its flying boats, and four of its bombers', () => {
    const base: AirBench = {
      name: 'test',
      recorded: '',
      time: timeFromGmt(1942, 10, 25, 18, 30),
      hours: 0,
      forces: [{ side: 'japan', name: 'Raider', position: { lat: -9, lon: 170 }, heading: 0, speedKnots: 10, ships: ['tone'] }],
      bases: [{ id: 'espiritu-santo', side: 'allies' }],
      groups: [{ home: { baseId: 'espiritu-santo' }, side: 'allies', squadrons: [['VP-11', 'pby-5', 12, 'trained'], ['11th Bombardment Group', 'b-17e', 18, 'trained']] }],
      opening: [],
    }
    const { state, searches } = planned(base, 'allies', [], false)
    const by = (role: string): number => countOf(searches.filter(flight => roleOf(state, flight) === role))
    expect(by('flyingBoat')).toBe(12)
    expect(by('levelBomber')).toBe(4)
    expect(searches.find(flight => roleOf(state, flight) === 'flyingBoat')?.search?.rangeNmi).toBe(700)
  })
})

/** Enterprise's force with a pair of armed scouts just out, and a force of Japan's within their sight. */
function scouts(ships: string[]): { state: SimState; pair: Flight; enemy: Position } {
  const sea: Position = { lat: -8, lon: 170 }
  const enemy = destination(sea, 0, 120)
  const test: AirBench = {
    name: 'test',
    recorded: '',
    time: timeFromGmt(1942, 10, 25, 20, 0),
    hours: 0,
    forces: [
      { side: 'allies', name: 'Task Force 16', position: sea, heading: 0, speedKnots: 5, ships: ['enterprise'] },
      { side: 'japan', name: 'Force', position: enemy, heading: 90, speedKnots: 15, ships },
    ],
    bases: [],
    groups: [{ home: { shipId: 'enterprise' }, side: 'allies', squadrons: [['VS-10', 'sbd-3', 18, 'trained']] }],
    opening: [],
  }
  const state = airBenchState(world, 1, test)
  state.human = 'allies'
  const vs10 = state.squadrons.find(squadron => squadron.name === 'VS-10')?.id as number
  state.airOrders.push({ home: { shipId: 'enterprise' }, cap: 0, staff: false })
  const pair: Flight = { id: state.nextId++, side: 'allies', mission: 'search', home: { shipId: 'enterprise' }, parts: [{ squadronId: vs10, count: 2 }], phase: 'outbound', moved: 0, position: destination(sea, 0, 100), heading: 0, knots: 132, waypoints: [destination(sea, 0, 200)], armed: true, bombKg: 227, enduranceEnds: state.time + 6 * 3600 }
  state.flights.push(pair)
  return { state, pair, enemy }
}

describe('a scout that finds the enemy', () => {
  it('holds a carrier for twenty minutes and attacks her with its bomb, then goes home', () => {
    const { state, pair } = scouts(['zuiho'])
    let found: number | undefined
    let attacked: number | undefined
    for (let minute = 0; minute < 180 && attacked === undefined && state.flights.includes(pair); minute++) {
      advanceSeconds(state, world, 60)
      if (pair.shadowing) found ??= state.time
      if (pair.attack) attacked = state.time
    }
    expect(found).toBeDefined()
    expect(attacked).toBeDefined()
    expect((attacked as number) - (found as number)).toBeGreaterThanOrEqual(1200)
    expect((attacked as number) - (found as number)).toBeLessThan(2700)
    for (let minute = 0; minute < 20; minute++) advanceSeconds(state, world, 60)
    expect(['returning', undefined]).toContain(state.flights.find(flight => flight.id === pair.id)?.phase)
    expect(pair.armed).toBe(false)
    expect(state.contacts.some(contact => contact.side === 'allies' && contact.heading !== undefined)).toBe(true)
  })

  it('holds cruisers and stands off from them', () => {
    const { state, pair } = scouts(['tone', 'chikuma'])
    for (let minute = 0; minute < 120; minute++) advanceSeconds(state, world, 60)
    expect(pair.attack).toBeUndefined()
    expect(pair.shadowing?.closed).toBe(true)
    const force = state.taskForces.find(taskForce => taskForce.side === 'japan')
    expect(distanceNmi(pair.position, force?.position as Position)).toBeGreaterThan(9)
  })

  it('outlives a quarter of an hour in reach of a large patrol more often than not', () => {
    let alive = 0
    const { state: opened, pair } = scouts(['hiryu'])
    const hiryu = opened.squadrons.push({ id: opened.nextId++, side: 'japan', name: 'Hiryu fighter unit', aircraft: 'a6m2', home: { shipId: 'hiryu' }, strength: 40, experience: 'veteran', servicing: [] })
    const fighters = opened.squadrons[hiryu - 1]?.id as number
    opened.airOrders.push({ home: { shipId: 'hiryu' }, cap: 0 })
    const force = opened.taskForces.find(taskForce => taskForce.side === 'japan')
    pair.position = destination(force?.position as Position, 180, 10)
    // One aircraft, with no bomb: it does nothing but hold them.
    pair.armed = false
    pair.parts = [{ squadronId: pair.parts[0]?.squadronId ?? -1, count: 1 }]
    opened.flights.push({ id: opened.nextId++, side: 'japan', mission: 'cap', home: { shipId: 'hiryu' }, parts: [{ squadronId: fighters, count: 40 }], phase: 'onStation', moved: 0, position: { ...(force?.position as Position) }, heading: 0, knots: 180, waypoints: [], armed: false, enduranceEnds: opened.time + 5 * 3600 })
    for (let seed = 1; seed <= 200; seed++) {
      const state = structuredClone(opened)
      state.seed = seed
      state.random = {}
      advanceSeconds(state, world, 900)
      if (state.flights.some(flight => flight.id === pair.id)) alive++
    }
    expect(alive).toBeGreaterThan(100)
    expect(alive).toBeLessThan(190)
  })
})

describe('a search in two phases', () => {
  /** Santa Cruz's Japanese carriers, their cruisers' floatplanes with them, from midnight on a night of the year given until an hour after dawn. */
  function night(year: number): { state: SimState; planned: { flight: Flight; time: number; light: string }[] } {
    const santaCruz = bench('santaCruz')
    // On one course all night: its lines are laid along it, and are compared from one search to the next.
    const forces = santaCruz.forces.map(force => ({ ...force, bound: [], heading: 150 }))
    const state = airBenchState(world, 1, { ...santaCruz, forces, known: [], opening: [], time: timeFromGmt(year, 10, 25, 13, 0) })
    const force = state.taskForces.find(taskForce => taskForce.name === 'Carrier Group')!
    const planned: { flight: Flight; time: number; light: string }[] = []
    for (let minute = 0; minute < 8 * 60; minute++) {
      advanceSeconds(state, world, 60)
      for (const flight of state.flights) {
        if (flight.side !== 'japan' || !flight.search || !('shipId' in flight.home) || !force.shipIds.includes(flight.home.shipId) || planned.some(each => each.flight.id === flight.id)) continue
        planned.push({ flight, time: state.time, light: lightAt(state.time, force.position).level })
      }
    }
    return { state, planned }
  }

  it('sends floatplanes in the dark, to be at the end of their lines as the light comes, and the whole again at first light', () => {
    const { state, planned } = night(1943)
    const early = planned.filter(each => each.light === 'night')
    const dawn = planned.filter(each => each.light !== 'night')
    expect(early.length).toBeGreaterThan(0)
    expect(dawn.length).toBeGreaterThan(0)
    expect(new Set(early.map(each => roleOf(state, each.flight)))).toEqual(new Set(['floatplane']))
    const force = state.taskForces.find(taskForce => taskForce.name === 'Carrier Group')!
    for (const { flight, time } of early) {
      const knots = world.data.aircraft[squadronOf(state, flight.parts[0]!.squadronId)!.aircraft]!.cruiseKnots
      const there = time + 900 + ((flight.search?.rangeNmi ?? 0) / knots) * 3600
      expect(lightAt(there, force.position).level).not.toBe('night')
      expect(lightAt(there - 3600, force.position).level).toBe('night')
    }
    // Down the lines the dawn's search flies as well.
    for (const line of linesOf(early.map(each => each.flight))) expect(Math.min(...linesOf(dawn.map(each => each.flight)).map(other => off(line, other)))).toBeLessThan(12)
  })

  it('is flown once, at first light, before May 1943', () => {
    expect(night(1942).planned.filter(each => each.light === 'night')).toHaveLength(0)
  })
})

describe('a navy\'s practice', () => {
  it('is its latest entry on or before the day', () => {
    const on = (navy: 'japan' | 'unitedStates', year: number, month: number): ReturnType<typeof practiceOf> => practiceOf(world.data, navy, timeFromGmt(year, month, 15, 0, 0))
    expect(on('unitedStates', 1942, 5).search.onContact).toBe('hold')
    expect(on('unitedStates', 1942, 9).search.onContact).toBe('attack')
    expect(on('japan', 1942, 6).search.phases).toBe(1)
    expect(on('japan', 1943, 6).search.phases).toBe(2)
    expect(shipRecord(world.data, 'enterprise')?.navy).toBe('unitedStates')
  })
})

describe('a base\'s search', () => {
  /** Rabaul's bombers on the morning of the Coral Sea bench, with the flying boats at Tulagi or without them. */
  const rabaul = (boats: boolean): Flight[] => {
    const coral = bench('coralSea')
    const { state, searches } = planned({ ...coral, searches: [], groups: coral.groups.filter(group => boats || !('baseId' in group.home) || group.home.baseId !== 'tulagi') }, 'japan', [], false)
    return searches.filter(flight => 'baseId' in flight.home && flight.home.baseId === 'rabaul' && roleOf(state, flight) === 'levelBomber')
  }

  it('is a few bombers over 300 miles where flying boats search too, and more of them as far as they go where none do', () => {
    const beside = rabaul(true)
    expect(countOf(beside)).toBe(4)
    for (const flight of beside) expect(flight.search?.rangeNmi).toBeLessThanOrEqual(300)
    const alone = rabaul(false)
    expect(countOf(alone)).toBe(8)
    expect(Math.max(...alone.map(flight => flight.search?.rangeNmi ?? 0))).toBeGreaterThan(500)
  })
})
