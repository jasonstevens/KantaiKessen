import { afterEach, describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { buildView } from '../view.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'
import { fixWeather } from '../world/weather.ts'
import { shipsOnLand } from '../war/onLand.ts'
import { tick } from '../step.ts'
import { loadWorld } from '../world/testWorld.ts'
import { speedMade } from './advance.ts'
import { type AirBench, airBenchState } from './airBench.ts'
import { planFlight } from './flights.ts'
import { homeInfo } from './squadrons.ts'
import type { Flight } from './types.ts'
import { DECK_WIND_KNOTS, TURN_BEFORE_SECONDS, deckPace, deckPaceFor, windOverDeck } from './wind.ts'

const world = loadWorld()
/** Seven in the morning, zone time, in open water north of Midway. */
const MORNING = timeFromGmt(1942, 6, 4, 19, 0)
const SEA: Position = { lat: 32, lon: -175 }

afterEach(() => fixWeather())

/** Task Force 16 steaming east at 15 knots with a route far ahead, Enterprise's dive bombers aboard; the Japanese far off. */
function force(seed = 1): { state: SimState; taskForce: TaskForce } {
  const bench: AirBench = {
    name: 'test',
    recorded: '',
    time: MORNING,
    hours: 0,
    forces: [
      { side: 'allies', name: 'Task Force 16', position: SEA, heading: 90, speedKnots: 15, ships: ['enterprise', 'northampton', 'balch', 'benham'] },
      { side: 'japan', name: 'Striking Force', position: destination(SEA, 270, 900), heading: 270, speedKnots: 15, ships: ['hiryu', 'tone'] },
    ],
    bases: [],
    groups: [{ home: { shipId: 'enterprise' }, side: 'allies', squadrons: [['VB-6', 'sbd-3', 18, 'trained'], ['VF-6', 'f4f-4', 8, 'trained']] }],
    opening: [],
  }
  const state = airBenchState(world, seed, bench)
  state.squadrons = state.squadrons.filter(squadron => !squadron.name.endsWith('floatplanes'))
  for (const squadron of state.squadrons) state.airOrders.push({ home: squadron.home, cap: 0, staff: false })
  state.human = 'allies'
  const taskForce = state.taskForces.find(each => each.name === 'Task Force 16')!
  taskForce.route = [destination(SEA, 90, 300), destination(SEA, 80, 600)]
  return { state, taskForce }
}

/** Task Force 16 lying at a place with a route away to the south, at a speed, its dive bombers and fighters aboard. */
function off(at: Position, speedKnots: number): { state: SimState; taskForce: TaskForce } {
  const made = force()
  made.taskForce.position = { ...at }
  made.taskForce.heading = 180
  made.taskForce.speedKnots = speedKnots
  made.taskForce.route = [destination(at, 180, 200)]
  return made
}

function strike(state: SimState): Flight {
  const id = state.squadrons.find(squadron => squadron.name === 'VB-6')!.id
  const flight = planFlight(state, world, 'allies', { mission: 'strike', parts: [{ squadronId: id, count: 18 }], target: { position: destination(state.taskForces.find(each => each.name === 'Task Force 16')!.position, 0, 150) } })
  if (typeof flight === 'string') throw new Error(flight)
  return flight
}

/** Runs the war on until a flight is in a phase, or the time is up. */
function until(state: SimState, done: () => boolean, seconds: number): void {
  const end = state.time + seconds
  while (!done() && state.time < end) advanceSeconds(state, world, 60)
}

describe('the wind over the deck', () => {
  it('is her speed and the wind along her heading, a headwind adding and a tailwind taking away, never below nothing', () => {
    expect(windOverDeck(20, 0, { windFrom: 0, windKnots: 10 })).toBeCloseTo(30)
    expect(windOverDeck(20, 180, { windFrom: 0, windKnots: 10 })).toBeCloseTo(10)
    expect(windOverDeck(20, 90, { windFrom: 0, windKnots: 10 })).toBeCloseTo(20)
    expect(windOverDeck(5, 180, { windFrom: 0, windKnots: 20 })).toBe(0)
  })

  it('lets a deck work at its pace at the minimum, at half pace from six tenths of it, and not at all below', () => {
    expect(deckPaceFor(25, DECK_WIND_KNOTS.launch)).toBe(1)
    expect(deckPaceFor(24, DECK_WIND_KNOTS.launch)).toBe(2)
    expect(deckPaceFor(15, DECK_WIND_KNOTS.launch)).toBe(2)
    expect(deckPaceFor(14.9, DECK_WIND_KNOTS.launch)).toBe(0)
    expect(deckPaceFor(12, DECK_WIND_KNOTS.recover)).toBe(2)
    expect(deckPaceFor(11.9, DECK_WIND_KNOTS.recover)).toBe(0)
  })
})

describe('turning into the wind', () => {
  it('turns the force into the wind at the least speed that gives what the deck wants, and takes up its route unchanged once the deck is clear', () => {
    fixWeather({ windKnots: 10, windFrom: 0, typhoon: undefined })
    const { state, taskForce } = force()
    const route = taskForce.route.map(point => ({ ...point }))
    const flight = strike(state)
    until(state, () => taskForce.intoWind !== undefined, 3 * 3600)
    // Not while the engines warm up: a couple of minutes before they are.
    expect(flight.phase).toBe('ready')
    expect(flight.phaseEnds! - state.time).toBeLessThanOrEqual(TURN_BEFORE_SECONDS)
    expect(taskForce.intoWind).toMatchObject({ heading: 0, speedKnots: 15 })
    expect(taskForce.heading).toBe(0)
    expect(taskForce.route).toEqual(route)
    expect(state.messages.some(message => message.kind === 'flightOperations' && message.taskForceId === taskForce.id)).toBe(true)
    const view = buildView(state, world, 'allies').taskForces.find(each => each.id === taskForce.id)!
    expect(view.intoWind?.heading).toBe(0)
    until(state, () => flight.phase === 'formingUp', 3600)
    expect(flight.phase).toBe('formingUp')
    // Held for the next flight a little after the deck is clear, then back on its route.
    advanceSeconds(state, world, 60)
    expect(taskForce.intoWind).toBeDefined()
    advanceSeconds(state, world, 180)
    expect(taskForce.intoWind).toBeUndefined()
    expect(taskForce.route).toEqual(route)
    advanceSeconds(state, world, 120)
    expect(Math.abs(taskForce.heading - 90)).toBeLessThan(10)
    expect(state.messages.filter(message => message.kind === 'flightOperations' && message.taskForceId === taskForce.id).map(message => message.detail).at(-1)).toBe('resumed')
  })

  it('raises speed as far as needed, and no further than its slowest ship', () => {
    fixWeather({ windKnots: 4, windFrom: 180, typhoon: undefined })
    const { state, taskForce } = force()
    const flight = strike(state)
    until(state, () => taskForce.intoWind !== undefined, 3 * 3600)
    expect(flight.phase).toBe('ready')
    expect(taskForce.intoWind).toMatchObject({ heading: 180, speedKnots: 21 })
    fixWeather({ windKnots: 0, windFrom: 180, typhoon: undefined })
    advanceSeconds(state, world, 60)
    expect(taskForce.intoWind?.speedKnots).toBe(25)
    // An oiler in company, good for 18 knots: the force goes no faster.
    taskForce.shipIds.push('neosho')
    advanceSeconds(state, world, 60)
    expect(taskForce.intoWind?.speedKnots).toBe(18)
  })

  it('does not turn a force already making the wind on its route', () => {
    fixWeather({ windKnots: 15, windFrom: 90, typhoon: undefined })
    const { state, taskForce } = force()
    const flight = strike(state)
    until(state, () => flight.phase === 'formingUp', 3 * 3600)
    expect(flight.phase).toBe('formingUp')
    expect(taskForce.intoWind).toBeUndefined()
    expect(state.messages.some(message => message.kind === 'flightOperations')).toBe(false)
  })

  it('holds its course on the order, and its deck launches at half pace on the wind it has', () => {
    fixWeather({ windKnots: 10, windFrom: 60, typhoon: undefined })
    const { state, taskForce } = force()
    expect(applyCommand(state, world, 'allies', { type: 'SetFlightOpsCourse', taskForceId: taskForce.id, course: 'hold' })).toEqual({ ok: true })
    const flight = strike(state)
    until(state, () => flight.phase === 'launching', 3 * 3600)
    const info = homeInfo(state, world, { shipId: 'enterprise' })
    if (info?.kind !== 'carrier') throw new Error('no carrier')
    // 15 knots east with 10 knots of wind from 060: about 23.7 over the deck, between six tenths and the whole of 25.
    expect(deckPace(state, info, 'launch').pace).toBe(2)
    const began = state.time
    until(state, () => flight.phase === 'formingUp', 3600)
    expect(taskForce.intoWind).toBeUndefined()
    // Eighteen aircraft at 30 seconds each, doubled.
    expect(state.time - began).toBeGreaterThanOrEqual(18 * 30 * 2 - 60)
    const view = buildView(state, world, 'allies').taskForces.find(each => each.id === taskForce.id)!
    expect(view.holdCourse).toBe(true)
  })

  it('launches nothing with too little wind over a deck held to its course', () => {
    fixWeather({ windKnots: 10, windFrom: 270, typhoon: undefined })
    const { state, taskForce } = force()
    applyCommand(state, world, 'allies', { type: 'SetFlightOpsCourse', taskForceId: taskForce.id, course: 'hold' })
    const flight = strike(state)
    until(state, () => flight.phase === 'ready', 3 * 3600)
    advanceSeconds(state, world, 1800)
    expect(flight.phase).toBe('ready')
    const view = buildView(state, world, 'allies').taskForces.find(each => each.id === taskForce.id)!
    expect(view.flightOps?.held).toMatchObject({ pace: 0 })
    expect(view.flightOps?.held?.why).toMatch(/hold its course/)
    // Set back to Automatic, it turns and the strike goes.
    applyCommand(state, world, 'allies', { type: 'SetFlightOpsCourse', taskForceId: taskForce.id, course: 'automatic' })
    until(state, () => flight.phase === 'formingUp', 3600)
    expect(flight.phase).toBe('formingUp')
  })

  it('keeps aircraft in the landing circle with too little wind over a deck held to its course, and lands them once it turns', () => {
    fixWeather({ windKnots: 10, windFrom: 270, typhoon: undefined })
    const { state, taskForce } = force()
    applyCommand(state, world, 'allies', { type: 'SetFlightOpsCourse', taskForceId: taskForce.id, course: 'hold' })
    const id = state.squadrons.find(squadron => squadron.name === 'VF-6')!.id
    const patrol = planFlight(state, world, 'allies', { mission: 'cap', parts: [{ squadronId: id, count: 8 }] })
    if (typeof patrol === 'string') throw new Error(patrol)
    // Five knots over the deck is too little to launch on: it is put aloft by hand.
    patrol.phase = 'circling'
    patrol.enduranceEnds = state.time + 4 * 3600
    advanceSeconds(state, world, 900)
    expect(patrol.phase).toBe('circling')
    applyCommand(state, world, 'allies', { type: 'SetFlightOpsCourse', taskForceId: taskForce.id, course: 'automatic' })
    until(state, () => !state.flights.includes(patrol), 1800)
    expect(state.flights.includes(patrol)).toBe(false)
    expect(state.squadrons.find(squadron => squadron.id === id)!.strength).toBe(8)
  })

  it('stops a run into the wind at once when ordered to hold its course', () => {
    fixWeather({ windKnots: 10, windFrom: 0, typhoon: undefined })
    const { state, taskForce } = force()
    strike(state)
    until(state, () => taskForce.intoWind !== undefined, 3 * 3600)
    expect(taskForce.intoWind).toBeDefined()
    applyCommand(state, world, 'allies', { type: 'SetFlightOpsCourse', taskForceId: taskForce.id, course: 'hold' })
    expect(taskForce.intoWind).toBeUndefined()
    expect(applyCommand(state, world, 'allies', { type: 'SetFlightOpsCourse', taskForceId: taskForce.id, course: 'sideways' as 'hold' }).ok).toBe(false)
    expect(applyCommand(state, world, 'japan', { type: 'SetFlightOpsCourse', taskForceId: taskForce.id, course: 'hold' }).ok).toBe(false)
  })

  it('keeps its course while fuelling at sea or in action', () => {
    fixWeather({ windKnots: 10, windFrom: 0, typhoon: undefined })
    const fuelled = force()
    fuelled.taskForce.slowedToFuel = { speedKnots: 15 }
    const one = strike(fuelled.state)
    until(fuelled.state, () => one.phase === 'ready', 3 * 3600)
    advanceSeconds(fuelled.state, world, 540)
    expect(fuelled.taskForce.intoWind).toBeUndefined()
    expect(buildView(fuelled.state, world, 'allies').taskForces.find(each => each.id === fuelled.taskForce.id)!.flightOps?.held?.why).toMatch(/fuelling/)

    const fighting = force()
    const two = strike(fighting.state)
    until(fighting.state, () => two.phase === 'ready', 3 * 3600)
    // To past where it would have turned, the fight kept going.
    for (let minute = 0; minute < 9; minute++) {
      fighting.state.engagements = [{ id: 999, taskForceIds: [fighting.taskForce.id], opened: fighting.state.time, at: { ...fighting.taskForce.position } }]
      advanceSeconds(fighting.state, world, 60)
    }
    expect(two.phase).toBe('ready')
    expect(two.phaseEnds! - fighting.state.time).toBeLessThan(TURN_BEFORE_SECONDS)
    expect(fighting.taskForce.intoWind).toBeUndefined()
  })

  it('moves the force upwind while it runs, by its speed', () => {
    fixWeather({ windKnots: 10, windFrom: 0, typhoon: undefined })
    const { state, taskForce } = force()
    strike(state)
    until(state, () => taskForce.intoWind !== undefined, 3 * 3600)
    const from = { ...taskForce.position }
    advanceSeconds(state, world, 600)
    expect(taskForce.position.lat).toBeGreaterThan(from.lat)
    expect(distanceNmi(from, taskForce.position)).toBeCloseTo(2.5, 0)
  })

  it('plays the same from the same seed and orders', () => {
    const run = (): string => {
      const { state, taskForce } = force(7)
      strike(state)
      applyCommand(state, world, 'allies', { type: 'SetFlightOpsCourse', taskForceId: taskForce.id, course: 'automatic' })
      advanceSeconds(state, world, 4 * 3600)
      return JSON.stringify(state)
    }
    expect(run()).toBe(run())
  })

  it('turns off the wind where land lies straight to windward, onto the clear heading that gives the most wind over the deck, and launches', () => {
    // Off Barbers Point, Oahu, with a north wind blowing off the land: the island lies within half a mile to the north.
    fixWeather({ windKnots: 20, windFrom: 0, typhoon: undefined })
    const { state, taskForce } = off({ lat: 21.29, lon: -158.1 }, 0)
    const flight = strike(state)
    until(state, () => taskForce.intoWind !== undefined, 3 * 3600)
    // The nearest clear heading to the wind, 50 degrees west of it, at the speed that makes 25 knots over the deck there.
    expect(taskForce.intoWind?.heading).toBe(310)
    expect(taskForce.intoWind?.speedKnots).toBe(Math.ceil(25 - 20 * Math.cos((50 * Math.PI) / 180)))
    until(state, () => flight.phase === 'formingUp', 3600)
    expect(flight.phase).toBe('formingUp')
    expect(shipsOnLand(state, world, true)).toEqual([])
  })

  it('holds a deck hemmed in by land on every heading near the wind, and says why', () => {
    // In Pearl Harbor's entrance with the wind from the north: land within a cable on every heading within 70 degrees of it.
    fixWeather({ windKnots: 20, windFrom: 0, typhoon: undefined })
    const { state, taskForce } = off({ lat: 21.316, lon: -157.956 }, 0)
    const flight = strike(state)
    until(state, () => flight.phase === 'ready', 3 * 3600)
    advanceSeconds(state, world, 1800)
    expect(flight.phase).toBe('ready')
    expect(taskForce.intoWind).toBeUndefined()
    const view = buildView(state, world, 'allies').taskForces.find(each => each.id === taskForce.id)!
    expect(view.flightOps?.held?.pace).toBe(0)
    expect(view.flightOps?.held?.why).toBe('Land lies to windward, and there is no clear water within 70° of the wind.')
  })

  it('says it is too little wind, not land, where even into the wind at its best speed the deck would be short', () => {
    fixWeather({ windKnots: 0, windFrom: 0, typhoon: undefined })
    const { state, taskForce } = force()
    taskForce.shipIds.push('neosho')
    applyCommand(state, world, 'allies', { type: 'SetFlightOpsCourse', taskForceId: taskForce.id, course: 'automatic' })
    const flight = strike(state)
    until(state, () => flight.phase === 'launching', 3 * 3600)
    const view = buildView(state, world, 'allies').taskForces.find(each => each.id === taskForce.id)!
    expect(view.flightOps?.held?.pace).toBe(2)
    expect(view.flightOps?.held?.why).toBe('Into the wind at its best speed, 18 knots, it would make only 18 knots over the deck.')
  })

  it('never puts a ship on land in two days of fighter patrols flown off a coast with the wind off the land', () => {
    fixWeather({ windKnots: 12, windFrom: 20, typhoon: undefined })
    const { state, taskForce } = off({ lat: 21.29, lon: -158.1 }, 12)
    taskForce.route = []
    for (const order of state.airOrders) {
      order.cap = 4
      order.staff = true
    }
    let turned = 0
    const found: string[] = []
    const end = state.time + 2 * 86400
    while (state.time < end && found.length === 0) {
      tick(state, world)
      if (taskForce.intoWind) turned++
      found.push(...shipsOnLand(state, world, state.time % 600 === 0))
    }
    expect(found).toEqual([])
    expect(turned).toBeGreaterThan(0)
  })
})


describe('the advance of a force whose carriers turn into the wind', () => {
  /** How far along a route due east a force gets in five hours with a patrol kept up, its order to turn as given. */
  const advance = (windFrom: number, patrol: boolean): number => {
    fixWeather({ windKnots: 12, windFrom, typhoon: undefined })
    const { state, taskForce } = force()
    if (patrol) state.airOrders = state.airOrders.map(order => ({ ...order, cap: 8 }))
    advanceSeconds(state, world, 5 * 3600)
    return distanceNmi(SEA, taskForce.position)
  }

  it('is about what was ordered, 75 miles in five hours, with the wind astern of it', () => {
    const bare = advance(270, false)
    expect(bare).toBeCloseTo(75, 0)
    expect(advance(270, true)).toBeGreaterThan(bare * 0.9)
    expect(advance(270, true)).toBeLessThan(bare * 1.1)
  })

  it('is made at more than the speed ordered only with its own aircraft up, never while turned or holding its course, and no faster than its slowest ship', () => {
    fixWeather({ windKnots: 12, windFrom: 270, typhoon: undefined })
    const { state, taskForce } = force()
    expect(speedMade(state, world.data, taskForce)).toBe(15)
    const flight = strike(state)
    until(state, () => flight.phase === 'outbound', 3 * 3600)
    until(state, () => taskForce.intoWind === undefined, 3600)
    const made = speedMade(state, world.data, taskForce)
    expect(made).toBeGreaterThan(17)
    expect(made).toBeLessThanOrEqual(25)
    taskForce.shipIds.push('neosho')
    expect(speedMade(state, world.data, taskForce)).toBeLessThanOrEqual(18)
    taskForce.holdCourse = true
    expect(speedMade(state, world.data, taskForce)).toBe(15)
  })
})

describe('a dawn search of two squadrons', () => {
  it('goes off as one deckload', () => {
    fixWeather({ windKnots: 12, windFrom: 0, typhoon: undefined })
    const { state } = force()
    const search = (name: string, count: number, bearing: number): Flight => {
      const flight = planFlight(state, world, 'allies', { mission: 'search', parts: [{ squadronId: state.squadrons.find(squadron => squadron.name === name)!.id, count }], search: { fromBearing: bearing, toBearing: bearing + 60, rangeNmi: 150 } })
      if (typeof flight === 'string') throw new Error(flight)
      return flight
    }
    const one = search('VB-6', 8, 180)
    const two = search('VB-6', 8, 240)
    until(state, () => one.phase === 'ready' && two.phase === 'ready', 3600)
    expect([one.phase, two.phase]).toEqual(['ready', 'ready'])
    // One deck: they take off one after the other.
    until(state, () => one.phase === 'launching', 1800)
    advanceSeconds(state, world, 60)
    expect(two.phase).toBe('ready')
  })
})
