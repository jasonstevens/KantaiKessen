import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import { type Position, destination } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { fixWeather } from '../world/weather.ts'
import { type AirBench, airBenchState } from './airBench.ts'
import { planStrike } from './planStrike.ts'
import { MASS_LEAST, MASS_WAIT_DAYS, dayOfSpecialAttack, specialOf } from './special.ts'
import { keptAt } from './specialStaff.ts'
import type { Flight } from './types.ts'

/** What the staff does with special attack once it has it (`doc/ai.md`, "Kamikaze attacks"). */

const world = loadWorld()
const DAY = timeFromGmt(1944, 11, 25, 0, 0)
const OFF_LEYTE: Position = { lat: 10.8, lon: 125.6 }
beforeEach(() => fixWeather({ cloud: 0, kind: 'clear' as const, visibilityNmi: 20, rain: false, fog: false, windKnots: 8, seaState: 2 }))
afterEach(() => fixWeather())

type Squadrons = AirBench['groups'][number]['squadrons']

function scene(squadrons: Squadrons, { ships = ['kitkun-bay', 'abbot', 'ammen'], authorised = true, at = OFF_LEYTE, seen = true } = {}): SimState {
  const state = airBenchState(world, 1, {
    name: 'test',
    recorded: '',
    time: DAY,
    hours: 0,
    forces: [{ side: 'allies', name: 'Ours', position: at, heading: 0, speedKnots: 10, ships }],
    bases: [{ id: 'cebu', side: 'japan' }, { id: 'leyte', side: 'allies', taken: true }],
    groups: [{ home: { baseId: 'cebu' }, side: 'japan', squadrons }],
    opening: [],
  })
  state.human = 'allies'
  if (authorised) specialOf(state).authorised = state.time
  if (seen) report(state)
  return state
}

/** Japan has the force in sight, its ships made out. */
function report(state: SimState): void {
  const taskForce = state.taskForces[0]!
  const types: Record<string, number> = {}
  for (const id of taskForce.shipIds) types[world.data.classes[world.data.ships[id]!.class]!.type] = (types[world.data.classes[world.data.ships[id]!.class]!.type] ?? 0) + 1
  state.contacts = state.contacts.filter(contact => contact.side !== 'japan')
  state.contacts.push({ id: 900, side: 'japan', taskForceId: taskForce.id, level: 'classified', by: 'aircraft', firstSeen: state.time, lastSeen: state.time, held: false, position: { ...taskForce.position }, heading: 0, speedKnots: 10, estimate: { count: taskForce.shipIds.length, types } })
}

const special = (state: SimState): Flight[] => state.flights.filter(flight => flight.parts.some(part => part.special))
const named = (state: SimState, flight: Flight, which: boolean): string[] => flight.parts.filter(part => (part.special === true) === which).map(part => state.squadrons.find(squadron => squadron.id === part.squadronId)!.name)

describe('the staff\'s single flights', () => {
  it('come from the new crews, the oldest type first, with the best fighters, and the old crews strike as ever', () => {
    const state = scene([['New Zeros', 'a6m5', 12, 'green'], ['Old type', 'a6m2', 7, 'green'], ['Aces', 'a6m5', 9, 'veteran'], ['Bombers', 'd4y1', 12, 'trained']])
    advanceSeconds(state, world, 660)
    const [first] = special(state)
    expect(named(state, first!, true)).toEqual(['Old type'])
    expect(first!.parts[0]!.count).toBeLessThanOrEqual(5)
    expect(named(state, first!, false)).toEqual(['Aces'])
    expect(state.flights.some(flight => flight.mission === 'strike' && flight.parts.every(part => !part.special) && named(state, flight, false).includes('Bombers'))).toBe(true)
    // The next goes a quarter of an hour on.
    expect(special(state).length).toBe(1)
    advanceSeconds(state, world, 1200)
    expect(special(state).length).toBeGreaterThan(1)
  })

  it('do not keep the field\'s bombers waiting for them to come home', () => {
    const state = scene([['New Zeros', 'a6m5', 12, 'green'], ['Aces', 'a6m5', 9, 'veteran'], ['Bombers', 'd4y1', 12, 'trained']])
    const bombers = state.squadrons.find(squadron => squadron.name === 'Bombers')!
    bombers.strength = 0
    advanceSeconds(state, world, 660)
    expect(special(state).length).toBe(1)
    bombers.strength = 12
    report(state)
    advanceSeconds(state, world, 660)
    expect(state.flights.some(flight => flight.mission === 'strike' && flight.parts.some(part => part.squadronId === bombers.id))).toBe(true)
  })

  it('go only once it has been authorised, and no more than two a day at small ships', () => {
    const squadrons: Squadrons = [['New Zeros', 'a6m5', 30, 'green'], ['Aces', 'a6m5', 9, 'veteran']]
    const before = scene(squadrons, { authorised: false })
    advanceSeconds(before, world, 660)
    expect(special(before)).toEqual([])
    const small = scene(squadrons, { ships: ['abbot', 'ammen'] })
    let flights = 0
    const seen = new Set<number>()
    for (let step = 0; step < 12; step++) {
      report(small)
      advanceSeconds(small, world, 600)
      for (const flight of special(small)) if (!seen.has(flight.id)) seen.add(flight.id)
      flights = seen.size
    }
    expect(flights).toBe(2)
  })

  it('go at a carrier wherever one is in reach, at other ships only about a landing inside the line, and are kept only where one is in reach', () => {
    const squadrons: Squadrons = [['New Zeros', 'a6m5', 30, 'green'], ['Aces', 'a6m5', 9, 'veteran']]
    // Some 300 miles from Cebu and from Leyte.
    const farOff: Position = { lat: 14.5, lon: 128.5 }
    const sent = (ships: string[], at: Position): number => {
      const state = scene(squadrons, { ships, at })
      advanceSeconds(state, world, 660)
      return special(state).length
    }
    expect(sent(['abbot', 'ammen'], OFF_LEYTE)).toBe(1)
    expect(sent(['abbot', 'ammen'], farOff)).toBe(0)
    expect(sent(['kitkun-bay', 'abbot'], farOff)).toBe(1)
    const zero = world.data.aircraft.a6m5!
    const state = scene(squadrons)
    expect(keptAt(state, world, 'japan', world.data.bases.cebu!.position)(zero)).toBe(true)
    expect(keptAt(state, world, 'japan', world.data.bases.rangoon!.position)(zero)).toBe(false)
  })

  it('go at transports only until as many are on their way as they need', () => {
    const state = scene([['New Zeros', 'a6m5', 60, 'green']], { ships: ['abbot'] })
    const sentAt = (transports: number): number => {
      const war = structuredClone(state)
      const sent = new Map<number, number>()
      for (let step = 0; step < 8; step++) {
        report(war)
        war.contacts.at(-1)!.estimate = { count: transports, types: { transport: transports } }
        advanceSeconds(war, world, 600)
        for (const flight of special(war)) sent.set(flight.id, Math.max(sent.get(flight.id) ?? 0, flight.parts.reduce((sum, part) => sum + (part.special ? part.count : 0), 0)))
      }
      return [...sent.values()].reduce((sum, count) => sum + count, 0)
    }
    expect(sentAt(1)).toBeLessThan(sentAt(6))
  })
})

describe('one way', () => {
  it('those sent past their radius who find nothing are lost short of fuel, and nobody else is', () => {
    const far = destination(world.data.bases.cebu!.position, 90, 700)
    const state = scene([['New Zeros', 'a6m5', 10, 'green']], { at: far, authorised: false, seen: false })
    specialOf(state).authorised = state.time
    state.taskForces[0]!.position = destination(far, 0, 600)
    state.taskForces[0]!.speedKnots = 0
    const [squadron] = state.squadrons
    const sent = planStrike(state, world, 'japan', { mission: 'strike', parts: [{ squadronId: squadron!.id, count: 4, special: true }], target: { taskForceId: state.taskForces[0]!.id, position: far } })
    expect(typeof sent).not.toBe('string')
    state.human = 'japan'
    advanceSeconds(state, world, 9 * 3600)
    expect(state.flights.filter(flight => flight.parts.some(part => part.special))).toEqual([])
    expect(squadron!.strength).toBe(6)
  })
})

describe('massed raids', () => {
  const crowd = (count: number): Squadrons => [['New Zeros', 'a6m5', count, 'green'], ['Aces', 'a6m5', 20, 'veteran']]

  it('go on the day enough are ready, and not before', () => {
    const state = scene(crowd(MASS_LEAST), { ships: ['essex', 'intrepid', 'iowa', 'new-jersey', 'abbot', 'ammen', 'anthony'], seen: false })
    const leyte = state.bases.find(base => base.id === 'leyte')!
    leyte.taken = state.time
    const [squadron] = state.squadrons.filter(each => each.name === 'New Zeros')
    squadron!.establishment = MASS_LEAST
    squadron!.strength = MASS_LEAST - 1
    dayOfSpecialAttack(state, world)
    expect(state.special!.massed).toMatchObject({ baseId: 'leyte' })
    expect(state.special!.massed!.last).toBeUndefined()
    // Fewer go once they have waited long enough.
    const waited = structuredClone(state)
    waited.time += MASS_WAIT_DAYS * 86400
    dayOfSpecialAttack(waited, world)
    expect(waited.special!.massed!.last).toBe(waited.time)
    squadron!.strength = MASS_LEAST
    dayOfSpecialAttack(state, world)
    expect(state.special!.massed!.last).toBe(state.time)
    report(state)
    const gone = new Set<number>()
    for (let step = 0; step < 36; step++) {
      report(state)
      advanceSeconds(state, world, 600)
      for (const flight of special(state)) gone.add(flight.id)
    }
    expect(gone.size).toBeGreaterThanOrEqual(MASS_LEAST / 5)
  })

  it('are not all sent at the few ships lately seen there', () => {
    const state = scene(crowd(MASS_LEAST), { ships: ['neosho'], seen: false })
    const [squadron] = state.squadrons.filter(each => each.name === 'New Zeros')
    squadron!.establishment = MASS_LEAST
    dayOfSpecialAttack(state, world)
    const gone = new Set<number>()
    for (let step = 0; step < 30; step++) {
      report(state)
      advanceSeconds(state, world, 600)
      for (const flight of special(state)) if (flight.target?.taskForceId === state.taskForces[0]?.id) gone.add(flight.id)
    }
    expect(gone.size).toBe(2)
  })

  it('keep the new crews on the field until then, but for carriers near it', () => {
    const state = scene(crowd(MASS_LEAST), { ships: ['ammen', 'abbot'], seen: false })
    const [squadron] = state.squadrons.filter(each => each.name === 'New Zeros')
    Object.assign(squadron!, { establishment: MASS_LEAST, strength: MASS_LEAST - 10 })
    state.bases.find(base => base.id === 'leyte')!.taken = state.time
    dayOfSpecialAttack(state, world)
    report(state)
    advanceSeconds(state, world, 660)
    expect(special(state)).toEqual([])
    const carriers = scene(crowd(MASS_LEAST), { seen: false })
    Object.assign(carriers.squadrons.find(each => each.name === 'New Zeros')!, { establishment: MASS_LEAST, strength: MASS_LEAST - 10 })
    carriers.bases.find(base => base.id === 'leyte')!.taken = carriers.time
    dayOfSpecialAttack(carriers, world)
    report(carriers)
    advanceSeconds(carriers, world, 660)
    expect(special(carriers).length).toBe(1)
  })
})

describe('the first ships met', () => {
  /** How often in 100 a flight sent past two destroyers at a landing turns on them. */
  function turned(experience: 'green' | 'veteran', ships = ['abbot', 'ammen']): number {
    let on = 0
    const trials = 60
    for (let seed = 1; seed <= trials; seed++) {
      const home = world.data.bases.cebu!.position
      const state = airBenchState(world, seed, {
        name: 'test',
        recorded: '',
        time: DAY,
        hours: 0,
        forces: [
          { side: 'allies', name: 'Transports', position: destination(home, 90, 130), heading: 0, speedKnots: 0, ships: ['kitkun-bay'] },
          { side: 'allies', name: 'Pickets', position: destination(destination(home, 90, 60), 0, 6), heading: 0, speedKnots: 0, ships },
        ],
        bases: [{ id: 'cebu', side: 'japan' }],
        groups: [{ home: { baseId: 'cebu' }, side: 'japan', squadrons: [['Special', 'a6m5', 2, 'green'], ['Escort', 'a6m5', 2, experience]] }],
        authorised: true,
        opening: [{ home: { baseId: 'cebu' }, side: 'japan', squadrons: [['Special', 2, 'special'], ['Escort', 2]], target: { force: 'Transports' } }],
      })
      const [flight] = state.flights
      const pickets = state.taskForces[1]!.id
      for (let minute = 0; minute < 90 && !flight!.attack; minute++) advanceSeconds(state, world, 60)
      if (flight!.attack?.taskForceId === pickets) on++
    }
    return (100 * on) / trials
  }

  it('draw off half the flights with none but new crews, and few with an old hand to lead them', () => {
    expect(Math.abs(turned('green') - 50)).toBeLessThan(18)
    expect(turned('veteran')).toBeLessThan(22)
    // Merchantmen by themselves are passed by.
    expect(turned('green', ['neosho', 'cimarron'])).toBe(0)
  })
})
