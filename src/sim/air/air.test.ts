import { describe, expect, it, onTestFinished } from 'vitest'
import { applyBombHit, damageStep, modelOf } from '../combat/damage.ts'
import { applyCommand } from '../command.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { Experience } from '../data/schema.ts'
import type { ShipState, SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { Side } from '../unit/taskForce.ts'
import { buildView } from '../view.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'
import { fixWeather } from '../world/weather.ts'
import { loadWorld } from '../world/testWorld.ts'
import { createWar } from '../war/scenario.ts'
import { AIR_BENCHES, type AirBench, LOSS_CAUSES, airBenchState, causeOf, runAirBench } from './airBench.ts'
import { flakOf, intercept } from './attack.ts'
import { planFlight, roomAboard } from './flights.ts'
import { available, cannotOperate, flightCount, homeInfo, isAirborne } from './squadrons.ts'
import type { Flight } from './types.ts'

const world = loadWorld()
/** Seven in the morning, zone time, in open water north of Midway: daylight for the twelve hours after. */
const MORNING = timeFromGmt(1942, 6, 4, 19, 0)
const SEA: Position = { lat: 32, lon: -175 }

type Squadrons = [name: string, aircraft: string, count: number, experience: Experience][]

/** A carrier force of each side a number of miles apart, the Japanese to the west, with the squadrons given. */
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
  // The tests give their own orders: neither side's staff flies anything.
  state.squadrons = state.squadrons.filter(squadron => !squadron.name.endsWith('floatplanes'))
  for (const squadron of state.squadrons) state.airOrders.push({ home: squadron.home, cap: 0, staff: false })
  state.human = 'allies'
  return state
}

const squadronId = (state: SimState, name: string): number => state.squadrons.find(squadron => squadron.name === name)!.id
const flightsOf = (state: SimState, side: Side): Flight[] => state.flights.filter(flight => flight.side === side)

function order(state: SimState, side: Side, plan: Parameters<typeof planFlight>[3]): Flight {
  const flight = planFlight(state, world, side, plan)
  if (typeof flight === 'string') throw new Error(flight)
  return flight
}

describe('the flight deck cycle', () => {
  it('takes a strike as long to arm, spot, warm up and launch as the carrier\'s lifts and deck give it', () => {
    const state = carriers(600, [['VB-6', 'sbd-3', 18, 'trained']], [])
    const strike = order(state, 'allies', { mission: 'strike', parts: [{ squadronId: squadronId(state, 'VB-6'), count: 18 }], target: { position: destination(SEA, 90, 150) } })
    // Dive bombers arm in 25 minutes; three lifts bring up 18 in four and a half; ten to warm up; one off every 30 seconds.
    const expected = 1500 + (18 / 3) * 45 + 600 + 18 * 30
    advanceSeconds(state, world, 1440)
    expect(strike.phase).toBe('arming')
    advanceSeconds(state, world, 1650 - 1440)
    expect(strike.phase).toBe('spotting')
    advanceSeconds(state, world, 2100 - 1650)
    expect(strike.phase).toBe('ready')
    advanceSeconds(state, world, expected - 120 - 2100)
    expect(strike.phase).toBe('launching')
    advanceSeconds(state, world, 300)
    expect(isAirborne(strike)).toBe(true)
    expect(available(state, state.squadrons[0]!)).toBe(0)
  })

  it('keeps aircraft in the landing circle while a strike is spotted, and lands them once it is off', () => {
    const state = carriers(600, [['VF-6', 'f4f-4', 8, 'trained'], ['VB-6', 'sbd-3', 18, 'trained']], [])
    const patrol = order(state, 'allies', { mission: 'cap', parts: [{ squadronId: squadronId(state, 'VF-6'), count: 8 }] })
    advanceSeconds(state, world, 1800)
    expect(patrol.phase).toBe('onStation')
    const strike = order(state, 'allies', { mission: 'strike', parts: [{ squadronId: squadronId(state, 'VB-6'), count: 18 }], target: { position: destination(SEA, 90, 150) } })
    advanceSeconds(state, world, 1650)
    expect(strike.phase).toBe('spotting')
    patrol.phase = 'circling'
    advanceSeconds(state, world, 600)
    expect(patrol.phase).toBe('circling')
    advanceSeconds(state, world, 1500)
    expect(isAirborne(strike)).toBe(true)
    expect(state.flights.includes(patrol) ? patrol.phase : 'landed').not.toBe('circling')
  })

  it('launches nothing from a carrier whose flight deck is holed, and has her aircraft back when it is plated over', () => {
    const state = carriers(600, [['VB-6', 'sbd-3', 18, 'trained']], [])
    const enterprise = state.ships.find(ship => ship.id === 'enterprise')!
    applyBombHit({ state, world }, enterprise, { bombKg: 250, along: 0.5, level: false, aircraft: 0 })
    expect(enterprise.damage?.deckOutUntil).toBeGreaterThan(state.time)
    expect(applyCommand(state, world, 'allies', { type: 'OrderSearch', squadronId: squadronId(state, 'VB-6'), aircraft: 4, fromBearing: 0, toBearing: 90, rangeNmi: 200 })).toEqual({ ok: false, reason: 'Her flight deck is out of action.' })
    state.time = enterprise.damage!.deckOutUntil!
    expect(applyCommand(state, world, 'allies', { type: 'OrderSearch', squadronId: squadronId(state, 'VB-6'), aircraft: 4, fromBearing: 0, toBearing: 90, rangeNmi: 200 }).ok).toBe(true)
  })
})

describe('a carrier that is abandoned', () => {
  it('has what is aboard her struck below, and warns once of what is in the air with no other deck in reach', () => {
    const state = carriers(600, [['VF-6', 'f4f-4', 8, 'trained'], ['VB-6', 'sbd-3', 18, 'trained'], ['VS-6', 'sbd-3', 12, 'trained']], [])
    const patrol = order(state, 'allies', { mission: 'cap', parts: [{ squadronId: squadronId(state, 'VF-6'), count: 8 }] })
    const strike = order(state, 'allies', { mission: 'strike', parts: [{ squadronId: squadronId(state, 'VB-6'), count: 18 }], target: { position: destination(SEA, 90, 150) } })
    advanceSeconds(state, world, 1200)
    expect(isAirborne(patrol)).toBe(true)
    expect(strike.phase).toBe('arming')
    const enterprise = state.ships.find(ship => ship.id === 'enterprise')!
    applyBombHit({ state, world }, enterprise, { bombKg: 250, along: 0.5, level: false, aircraft: 0 })
    enterprise.damage!.abandoned = state.time
    advanceSeconds(state, world, 1800)
    expect(state.flights).not.toContain(strike)
    const told = state.messages.filter(message => message.kind === 'noDeckLeft')
    expect(told).toHaveLength(1)
    expect(told[0]!.detail).toMatch(/^she has been abandoned, and 8 aircraft in the air have no other deck or field in reach\. They have fuel for about \d+ minutes\.$/)
  })
})

describe('air search', () => {
  it('finds a force its legs pass over and misses one in the gap between them', () => {
    // In fair weather: the seed's could hide the force in fog.
    fixWeather({ cloud: 0.2, kind: 'cumulus', visibilityNmi: 20, rain: false, fog: false, windKnots: 10, seaState: 3 })
    onTestFinished(() => fixWeather())
    // Four aircraft over a quarter of the circle to the west, 250 miles out.
    const search = (bearing: number, nmi: number): boolean => {
      const state = carriers(600, [['VS-6', 'sbd-3', 4, 'trained']], [])
      state.taskForces[1]!.position = destination(SEA, bearing, nmi)
      state.taskForces[1]!.route = []
      expect(applyCommand(state, world, 'allies', { type: 'OrderSearch', squadronId: squadronId(state, 'VS-6'), aircraft: 4, fromBearing: 225, toBearing: 315, rangeNmi: 250 }).ok).toBe(true)
      advanceSeconds(state, world, 6 * 3600)
      return state.contacts.some(contact => contact.side === 'allies' && contact.by === 'aircraft')
    }
    // On the first aircraft's leg out; then well outside the sector; then beyond the range.
    expect(search(236, 150)).toBe(true)
    expect(search(90, 150)).toBe(false)
    expect(search(270, 420)).toBe(false)
  })

  it('sends each aircraft out on its own leg and brings them all home', () => {
    const state = carriers(600, [['VS-6', 'sbd-3', 6, 'trained']], [])
    applyCommand(state, world, 'allies', { type: 'OrderSearch', squadronId: squadronId(state, 'VS-6'), aircraft: 6, fromBearing: 0, toBearing: 360, rangeNmi: 200 })
    advanceSeconds(state, world, 2.5 * 3600)
    const out = flightsOf(state, 'allies')
    expect(out).toHaveLength(6)
    const home = state.taskForces[0]!.position
    for (const flight of out) expect(distanceNmi(home, flight.position)).toBeGreaterThan(100)
    advanceSeconds(state, world, 4 * 3600)
    expect(flightsOf(state, 'allies')).toHaveLength(0)
    expect(state.squadrons[0]!.strength).toBe(6)
  })
})

describe('air combat', () => {
  /** A raid of torpedo bombers, with or without fighters, met by a fighter patrol; the bombers lost, over a number of seeds. */
  function bombersLost(escort: number, patrol: number, warned: boolean): number {
    let lost = 0
    for (let seed = 1; seed <= 30; seed++) {
      const state = carriers(100, [['VT-6', 'tbd-1', 14, 'trained'], ['VF-6', 'f4f-4', Math.max(1, escort), 'trained']], [['Hiryu fighter unit', 'a6m2', patrol, 'veteran']], seed)
      const raid = order(state, 'allies', { mission: 'strike', parts: [{ squadronId: squadronId(state, 'VT-6'), count: 14 }, { squadronId: squadronId(state, 'VF-6'), count: escort }], target: { position: SEA } })
      const cap = order(state, 'japan', { mission: 'cap', parts: [{ squadronId: squadronId(state, 'Hiryu fighter unit'), count: patrol }] })
      if (warned) raid.detected = state.time
      intercept(state, world, raid, [cap])
      lost += 14 - (raid.parts[0]?.count ?? 0)
    }
    return lost / 30
  }

  it('cuts unescorted torpedo bombers to pieces, and loses fewer of those with an escort to hold the patrol off', () => {
    expect(bombersLost(0, 24, true)).toBeGreaterThan(10)
    expect(bombersLost(18, 24, true)).toBeLessThan(bombersLost(0, 24, true) * 0.8)
  })

  it('gets fewer fighters to a raid that arrives unseen', () => {
    expect(bombersLost(0, 12, false)).toBeLessThan(bombersLost(0, 12, true) * 0.7)
  })
})

describe('anti-aircraft fire', () => {
  it('is heavier from an American ship than a Japanese one of her kind, and heavier again with proximity fuzes', () => {
    const atlanta = modelOf(world.data, 'atlanta')!.shipClass
    const before = flakOf(world, atlanta, 'allies', timeFromGmt(1942, 8, 1))
    const after = flakOf(world, atlanta, 'allies', timeFromGmt(1943, 8, 1))
    expect(after.heavy).toBeGreaterThan(before.heavy * 1.5)
    expect(after.light).toBe(before.light)
    const yorktown = flakOf(world, modelOf(world.data, 'yorktown')!.shipClass, 'allies', MORNING)
    const hiryu = flakOf(world, modelOf(world.data, 'hiryu')!.shipClass, 'japan', MORNING)
    expect(yorktown.heavy + yorktown.light).toBeGreaterThan(hiryu.heavy + hiryu.light)
    for (const fire of [before, yorktown, hiryu]) expect(fire.heavy).toBeGreaterThan(0)
  })
})

describe('bombs', () => {
  it('burn a carrier far worse with fuelled and armed aircraft where they burst, twenty minutes on', () => {
    const fires = (aircraft: number): number => {
      let total = 0
      for (let seed = 1; seed <= 20; seed++) {
        const state = carriers(600, [], [], seed)
        const akagi = state.ships.find(ship => ship.id === 'hiryu')!
        applyBombHit({ state, world }, akagi, { bombKg: 454, along: 0.5, level: false, aircraft })
        for (let at = 0; at < 1200; at += 10) damageStep({ state, world }, akagi, 10)
        total += akagi.damage!.fire.reduce((sum, fire) => sum + fire, 0)
      }
      return total
    }
    expect(fires(1)).toBeGreaterThan(fires(0) * 2)
  })

  it('stop on an armoured flight deck that an unarmoured one lets through', () => {
    const state = carriers(600, [], [])
    state.ships.push({ id: 'illustrious', side: 'allies', fuelTons: 1000, taskForceId: state.taskForces[0]!.id })
    state.taskForces[0]!.shipIds.push('illustrious')
    const hit = (id: string): number | undefined => {
      const ship = state.ships.find(candidate => candidate.id === id)!
      applyBombHit({ state, world }, ship, { bombKg: 250, along: 0.5, level: false, aircraft: 0 })
      return ship.damage?.deckOutUntil
    }
    expect(hit('illustrious')).toBeUndefined()
    expect(hit('enterprise')).toBeGreaterThan(state.time)
  })
})

describe('strikes', () => {
  it('fly to where the enemy was reported, attack what they find there, and come home with fewer than went', () => {
    const state = carriers(160, [['VB-6', 'sbd-3', 18, 'trained'], ['VS-6', 'sbd-3', 18, 'trained']], [])
    const target = state.taskForces[1]!
    target.route = []
    order(state, 'allies', { mission: 'strike', parts: state.squadrons.map(squadron => ({ squadronId: squadron.id, count: 18 })), target: { taskForceId: target.id, position: { ...target.position } } })
    advanceSeconds(state, world, 6 * 3600)
    const kinds = state.messages.map(message => `${message.side} ${message.kind}`)
    expect(kinds).toContain('allies strikeAttacked')
    expect(kinds).toContain('japan airAttack')
    expect(kinds).toContain('allies strikeReturned')
    expect(state.ships.filter(ship => ship.side === 'japan').some(ship => (ship.damage?.bombHits ?? 0) > 0 || ship.sunk)).toBe(true)
    expect(flightsOf(state, 'allies')).toHaveLength(0)
  })

  it('find nothing when the report was wrong by more than they can hunt, and bring their bombs home', () => {
    const state = carriers(160, [['VB-6', 'sbd-3', 18, 'trained']], [])
    const target = state.taskForces[1]!
    target.route = []
    order(state, 'allies', { mission: 'strike', parts: [{ squadronId: state.squadrons[0]!.id, count: 18 }], target: { taskForceId: target.id, position: destination(SEA, 180, 160) } })
    // It hunts on while its fuel lasts, which for dive bombers alone is some hours.
    advanceSeconds(state, world, 10 * 3600)
    expect(state.messages.some(message => message.kind === 'strikeMissed')).toBe(true)
    // It says why: its hunt flown, or its fuel cutting it short.
    expect(state.messages.find(message => message.kind === 'strikeMissed')?.detail).toMatch(/hunted round where they should have been|fuel turned it home/)
    expect(state.ships.some(ship => ship.damage)).toBe(false)
    expect(state.squadrons[0]!.strength).toBe(18)
  })

  it('are refused beyond their radius, without weapons, or as a patrol of anything but fighters', () => {
    const state = carriers(600, [['VF-6', 'f4f-4', 8, 'trained'], ['VB-6', 'sbd-3', 18, 'trained']], [])
    const bombers = squadronId(state, 'VB-6')
    expect(planFlight(state, world, 'allies', { mission: 'strike', parts: [{ squadronId: bombers, count: 18 }], target: { position: destination(SEA, 90, 400) } })).toBe('The target is beyond their radius.')
    expect(planFlight(state, world, 'allies', { mission: 'cap', parts: [{ squadronId: bombers, count: 4 }] })).toBe('Only fighters fly a combat air patrol.')
    expect(planFlight(state, world, 'allies', { mission: 'strike', parts: [{ squadronId: bombers, count: 19 }], target: { position: destination(SEA, 90, 100) } })).toBe('VB-6 has not that many aircraft ready.')
    expect(planFlight(state, world, 'japan', { mission: 'cap', parts: [{ squadronId: squadronId(state, 'VF-6'), count: 4 }] })).toBe('There is no such squadron.')
  })

  it('are ordered at a contact where it should be when they arrive, and refused on a report more than six hours old', () => {
    const state = carriers(600, [['VB-6', 'sbd-3', 18, 'trained']], [])
    const japanese = state.taskForces.find(taskForce => taskForce.side === 'japan')!
    const seen = destination(SEA, 0, 120)
    const contact = { id: state.nextId++, side: 'allies' as const, taskForceId: japanese.id, level: 'classified' as const, by: 'aircraft' as const, firstSeen: state.time, lastSeen: state.time, held: true, position: seen, heading: 90, speedKnots: 20, estimate: { count: 4 } }
    state.contacts.push(contact)
    const parts = [{ squadronId: squadronId(state, 'VB-6'), count: 6 }]
    expect(applyCommand(state, world, 'allies', { type: 'OrderStrike', squadrons: parts, contactId: contact.id })).toEqual({ ok: true })
    // Run on east at 20 knots for the deck's time (25 minutes arming, one and a half on the lifts, ten warming up,
    // three taking off and five forming up) and the flight out to it at 132 knots.
    const aim = flightsOf(state, 'allies')[0]!.target!.position
    expect(distanceNmi(seen, aim)).toBeCloseTo(20 * (44.5 / 60 + distanceNmi(SEA, aim) / 132), 0)
    // Lost, and last seen just over six hours ago: too old to send a strike on.
    contact.held = false
    contact.lastSeen = state.time - 6 * 3600 - 60
    expect(applyCommand(state, world, 'allies', { type: 'OrderStrike', squadrons: parts, contactId: contact.id })).toEqual({ ok: false, reason: 'The last report of them is too old to send a strike on.' })
  })
})

describe('transfers and seaplanes', () => {
  const war = (): SimState => {
    const state = createWar(world, '1942-06-08', 3)
    state.human = 'japan'
    for (const base of state.bases) state.airOrders.push({ home: { baseId: base.id }, cap: 0, staff: false })
    return state
  }

  it('fly aircraft one way to a new home, where they stay', () => {
    const state = war()
    const squadron = state.squadrons.find(each => 'baseId' in each.home && each.home.baseId === 'rabaul' && world.data.aircraft[each.aircraft]?.role === 'fighter')!
    const before = squadron.strength
    order(state, 'japan', { mission: 'transfer', parts: [{ squadronId: squadron.id, count: 6 }], transferTo: { baseId: 'kavieng' } })
    advanceSeconds(state, world, 3 * 3600)
    expect(state.flights.filter(flight => flight.side === 'japan' && flight.mission === 'transfer')).toEqual([])
    expect(squadron.strength).toBe(before - 6)
    const moved = state.squadrons.filter(each => 'baseId' in each.home && each.home.baseId === 'kavieng' && each.name === squadron.name)
    expect(moved.map(each => each.strength)).toEqual([6])
  })

  it('to a base that falls before they are off keep the home they have', () => {
    const state = war()
    const squadron = state.squadrons.find(each => 'baseId' in each.home && each.home.baseId === 'rabaul' && world.data.aircraft[each.aircraft]?.role === 'fighter')!
    const before = squadron.strength
    order(state, 'japan', { mission: 'transfer', parts: [{ squadronId: squadron.id, count: 6 }], transferTo: { baseId: 'kavieng' } })
    state.bases.find(base => base.id === 'kavieng')!.side = 'allies'
    advanceSeconds(state, world, 3 * 3600)
    expect(state.flights.filter(flight => flight.side === 'japan' && flight.mission === 'transfer')).toEqual([])
    expect(state.squadrons.some(each => each.side === 'japan' && 'baseId' in each.home && each.home.baseId === 'kavieng')).toBe(false)
    expect(squadron.strength).toBe(before)
  })

  it('are refused to the enemy\'s base, to where they are, and further than they can fly', () => {
    const state = war()
    const squadron = state.squadrons.find(each => 'baseId' in each.home && each.home.baseId === 'rabaul' && world.data.aircraft[each.aircraft]?.role === 'fighter')!
    const parts = [{ squadronId: squadron.id, count: 3 }]
    expect(planFlight(state, world, 'japan', { mission: 'transfer', parts, transferTo: { baseId: 'port-moresby' } })).toBe('They can only move to a ship or base of their own side.')
    expect(planFlight(state, world, 'japan', { mission: 'transfer', parts, transferTo: { baseId: 'rabaul' } })).toBe('They are there already.')
    expect(planFlight(state, world, 'japan', { mission: 'transfer', parts, transferTo: { baseId: 'kure' } })).toBe('It is further than they can fly.')
  })

  it('lets seaplanes work from an anchorage only while a tender lies there, and land aircraft only from a strip that is built', () => {
    const state = war()
    const info = homeInfo(state, world, { baseId: 'guadalcanal' })!
    const boat = world.data.aircraft['h6k4']!
    expect(cannotOperate(state, world, info, boat)).toBe('Seaplanes can\'t work from there without a tender.')
    const tender = state.ships.find(ship => ship.id === 'akitsushima')!
    tender.base = 'guadalcanal'
    delete tender.elsewhere
    // Which bases are tended is worked out once an hour of the war: the next hour has it.
    state.time += 3600
    expect(cannotOperate(state, world, info, boat)).toBeUndefined()
    expect(cannotOperate(state, world, info, world.data.aircraft['a6m2']!)).toBe('There is no airfield for land aircraft there.')
  })

  it('flies float fighters on patrol from a seaplane base', () => {
    const state = war()
    const flight = order(state, 'japan', { mission: 'cap', parts: [{ squadronId: squadronId(state, 'Yokohama Air Group float fighters'), count: 3 }] })
    advanceSeconds(state, world, 1800)
    expect(flight.phase).toBe('onStation')
  })
})

describe('a carrier\'s room', () => {
  it('is what she was built to carry and a quarter more on deck, and a transfer past it is refused', () => {
    const state = carriers(200, [['VB-6', 'sbd-dauntless', 18, 'trained']], [])
    const carried = world.data.classes[world.data.ships['enterprise']!.class]!.aircraft.carried
    expect(roomAboard(state, world, 'enterprise')).toBe(Math.floor(carried * 1.25) - 18)
    // Another squadron comes aboard and fills her.
    const first = state.squadrons[0]!
    state.squadrons.push({ ...first, id: state.nextId++, name: 'Guests', strength: Math.floor(carried * 1.25) - 18 })
    expect(roomAboard(state, world, 'enterprise')).toBe(0)
    state.squadrons.push({ ...first, id: state.nextId++, name: 'Ashore', home: { baseId: 'midway' }, strength: 6 })
    const ashore = state.squadrons.at(-1)!
    expect(applyCommand(state, world, 'allies', { type: 'OrderTransfer', squadrons: [{ squadronId: ashore.id, count: 6 }], home: { shipId: 'enterprise' } })).toEqual({ ok: false, reason: 'She has no room for them.' })
  })
})

describe('what a side sees of the air war', () => {
  it('shows its own flights, and the enemy\'s only once they are found', () => {
    const state = carriers(120, [['VB-6', 'sbd-3', 18, 'trained']], [])
    const target = state.taskForces[1]!
    target.route = []
    order(state, 'allies', { mission: 'strike', parts: [{ squadronId: state.squadrons[0]!.id, count: 18 }], target: { taskForceId: target.id, position: { ...target.position } } })
    advanceSeconds(state, world, 3300)
    expect(buildView(state, world, 'allies').flights).toHaveLength(1)
    expect(buildView(state, world, 'japan').flights).toHaveLength(0)
    expect(buildView(state, world, 'japan').raids).toHaveLength(0)
    // Hiryu had no radar: her lookouts see them a few minutes out.
    let seen = false
    for (let minute = 0; minute < 90 && !seen; minute++) {
      advanceSeconds(state, world, 60)
      seen = buildView(state, world, 'japan').raids.length > 0
    }
    expect(seen).toBe(true)
    expect(state.messages.some(message => message.side === 'japan' && message.kind === 'airRaidDetected')).toBe(true)
  })

  it('shows a carrier\'s aircraft by where they are in the cycle of her deck, and all of them', () => {
    const state = carriers(600, [['VF-6', 'f4f-4', 8, 'trained'], ['VB-6', 'sbd-3', 18, 'trained']], [])
    order(state, 'allies', { mission: 'strike', parts: [{ squadronId: squadronId(state, 'VB-6'), count: 18 }], target: { position: destination(SEA, 90, 150) } })
    const deckAt = (seconds: number) => {
      advanceSeconds(state, world, seconds)
      const deck = buildView(state, world, 'allies').taskForces[0]!.ships.find(ship => ship.id === 'enterprise')!.deck!
      const count = (name: keyof typeof deck.states): number => deck.states[name].reduce((sum, each) => sum + each.count, 0)
      expect(Object.values(deck.states).flat().reduce((sum, each) => sum + each.count, 0)).toBe(26)
      return count
    }
    const arming = deckAt(600)
    expect(arming('arming')).toBe(18)
    expect(arming('hangar')).toBe(8)
    const ready = deckAt(1500)
    expect(ready('ready')).toBe(18)
    const up = deckAt(1500)
    expect(up('airborne')).toBe(18)
  })
})

describe('the staff', () => {
  it('runs the other side\'s air operations and a base\'s, and leaves the player\'s ships to the player', () => {
    const state = createWar(world, '1942-06-08', 1)
    state.human = 'allies'
    advanceSeconds(state, world, 36 * 3600)
    const flown = new Set(state.messages.filter(message => message.kind === 'strikeReturned').map(message => `${message.side} ${message.baseId ?? message.shipId}`))
    expect([...flown].some(each => each.startsWith('japan'))).toBe(true)
    expect([...flown].some(each => each.startsWith('allies port-moresby') || each.startsWith('allies darwin'))).toBe(true)
    const view = buildView(state, world, 'allies')
    const saratoga = view.airOrders.find(order => 'shipId' in order.home && order.home.shipId === 'saratoga')
    expect(saratoga?.staff).toBe(false)
    expect(view.airOrders.find(order => 'baseId' in order.home && order.home.baseId === 'midway')?.staff).toBe(true)
    expect(applyCommand(state, world, 'allies', { type: 'SetAirOrders', home: { baseId: 'midway' }, staff: false }).ok).toBe(true)
    expect(buildView(state, world, 'allies').airOrders.find(order => 'baseId' in order.home && order.home.baseId === 'midway')?.staff).toBe(false)
  })

  it('sends half a base\'s strike aircraft on its daily raid on an airfield, and keeps the rest for ships', () => {
    const state = createWar(world, '1941-12-08', 1)
    const before = state.squadrons.filter(squadron => 'baseId' in squadron.home && squadron.home.baseId === 'saigon' && world.data.aircraft[squadron.aircraft]!.role !== 'fighter').reduce((sum, squadron) => sum + squadron.strength, 0)
    advanceSeconds(state, world, 3600)
    const raid = state.flights.find(flight => flight.mission === 'baseAttack' && 'baseId' in flight.home && flight.home.baseId === 'saigon')!
    const bombers = raid.parts.filter(part => world.data.aircraft[state.squadrons.find(squadron => squadron.id === part.squadronId)!.aircraft]!.role !== 'fighter').reduce((sum, part) => sum + part.count, 0)
    expect(bombers).toBeGreaterThan(0)
    expect(bombers).toBeLessThanOrEqual(Math.ceil(before / 2) + 2)
  })

  it('keeps a base\'s fighters over a landing of its side\'s in their reach, and brings them home when it is over', () => {
    const state = createWar(world, '1941-12-08', 1)
    const fighters = state.squadrons.find(squadron => 'baseId' in squadron.home && squadron.home.baseId === 'takao' && world.data.aircraft[squadron.aircraft]!.role === 'fighter')!
    expect(fighters).toBeDefined()
    const at = world.data.bases.takao!.position
    const force = state.taskForces.find(taskForce => taskForce.side === 'japan')!
    force.position = { lat: at.lat - 2.5, lon: at.lon }
    force.route = []
    delete force.mission
    force.landing = { base: 'aparri' }
    advanceSeconds(state, world, 3 * 3600)
    // A carrier's may be over it too.
    const patrol = state.flights.find(flight => flight.mission === 'cap' && flight.target?.taskForceId === force.id && 'baseId' in flight.home)!
    expect(patrol).toBeDefined()
    expect('baseId' in patrol.home && patrol.home.baseId).toBe('takao')
    expect(patrol.phase).toBe('onStation')
    expect(distanceNmi(patrol.position, force.position)).toBeLessThan(1)
    // The force gone, they turn for home.
    state.taskForces = state.taskForces.filter(taskForce => taskForce !== force)
    advanceSeconds(state, world, 600)
    expect(patrol.phase).toBe('returning')
  })

  it('keeps a standing fighter patrol up through the day', () => {
    const state = carriers(600, [['VF-6', 'f4f-4', 16, 'trained']], [])
    expect(applyCommand(state, world, 'allies', { type: 'SetAirOrders', home: { shipId: 'enterprise' }, cap: 6 }).ok).toBe(true)
    for (const hours of [1, 4, 8]) {
      advanceSeconds(state, world, (hours === 1 ? 1 : hours === 4 ? 3 : 4) * 3600)
      const up = flightsOf(state, 'allies').filter(flight => flight.mission === 'cap' && flight.phase === 'onStation').reduce((sum, flight) => sum + flightCount(flight), 0)
      expect(up, `${hours} hours on`).toBeGreaterThanOrEqual(6)
    }
    expect(state.squadrons[0]!.strength).toBe(16)
  })
})

describe('the air war as a whole', () => {
  it('is the same war from the same seed, and goes on the same after being saved and restored', () => {
    const run = (): SimState => {
      const state = airBenchState(world, 3, AIR_BENCHES.midway!)
      advanceSeconds(state, world, 5 * 3600)
      const restored = JSON.parse(JSON.stringify(state)) as SimState
      advanceSeconds(restored, world, 5 * 3600)
      return restored
    }
    const straight = airBenchState(world, 3, AIR_BENCHES.midway!)
    advanceSeconds(straight, world, 10 * 3600)
    expect(run()).toEqual(straight)
    expect(straight.messages.some(message => message.kind === 'baseBombed')).toBe(true)
  })

  it('brackets Midway: Japan\'s carriers suffer far the worse, and neither side comes away whole', () => {
    const bench = AIR_BENCHES.midway!
    const seeds = 10
    const totals = { japanLost: 0, japanOut: 0, alliesLost: 0, japanAircraft: 0, alliesAircraft: 0, alliesBombs: 0, japanBombs: 0 }
    for (let seed = 1; seed <= seeds; seed++) {
      const outcome = runAirBench(world, airBenchState(world, seed, bench), bench)
      totals.japanLost += outcome.japan.carriersSunk + outcome.japan.carriersAbandoned
      totals.japanOut += outcome.japan.carriersOut
      totals.alliesLost += outcome.allies.carriersSunk + outcome.allies.carriersAbandoned
      totals.japanAircraft += outcome.japan.aircraftLost
      totals.alliesAircraft += outcome.allies.aircraftLost
      totals.japanBombs += outcome.japan.bombHits
      totals.alliesBombs += outcome.allies.bombHits
    }
    // Recorded: four Japanese carriers lost for one American; about 250 Japanese aircraft and 150 American.
    expect((totals.japanLost + totals.japanOut) / seeds).toBeGreaterThan(1.5)
    expect(totals.japanLost / seeds).toBeGreaterThan(totals.alliesLost / seeds)
    expect(totals.alliesLost / seeds).toBeLessThan(1.5)
    expect(totals.japanAircraft / seeds).toBeGreaterThan(80)
    expect(totals.japanAircraft / seeds).toBeLessThan(300)
    expect(totals.alliesAircraft / seeds).toBeGreaterThan(40)
    expect(totals.alliesAircraft / seeds).toBeLessThan(250)
    expect(totals.japanBombs).toBeGreaterThan(totals.alliesBombs)
  }, 60_000)
})

describe('the other air benches', () => {
  /** A bench over a few seeds: what each side lost and took, a seed. */
  function spread(key: string, seeds: number) {
    const bench = AIR_BENCHES[key]!
    const totals = { allies: { carriers: 0, aircraft: 0, hits: 0 }, japan: { carriers: 0, aircraft: 0, hits: 0 } }
    const sunkIn = new Map<string, number>()
    for (let seed = 1; seed <= seeds; seed++) {
      const outcome = runAirBench(world, airBenchState(world, seed, bench), bench)
      for (const side of ['allies', 'japan'] as const) {
        totals[side].carriers += (outcome[side].carriersSunk + outcome[side].carriersAbandoned + outcome[side].carriersOut) / seeds
        totals[side].aircraft += outcome[side].aircraftLost / seeds
        totals[side].hits += (outcome[side].bombHits + outcome[side].torpedoHits) / seeds
        for (const id of outcome[side].sunk) sunkIn.set(id, (sunkIn.get(id) ?? 0) + 1)
      }
    }
    return { ...totals, sunkIn }
  }

  it('Coral Sea: both sides strike, and the oiler and her destroyer are found', () => {
    const { allies, japan, sunkIn } = spread('coralSea', 5)
    expect(sunkIn.get('neosho') ?? 0).toBeGreaterThan(2)
    expect(allies.hits).toBeGreaterThan(5)
    expect(japan.hits).toBeGreaterThan(1)
    expect(allies.carriers).toBeLessThan(1.5)
  }, 60_000)

  it('Eastern Solomons: aircraft lost on both sides, and neither fleet destroyed', () => {
    const { allies, japan } = spread('easternSolomons', 5)
    expect(allies.aircraft).toBeGreaterThan(10)
    expect(japan.aircraft).toBeGreaterThan(10)
    expect(allies.carriers).toBeLessThan(1.5)
    expect(japan.carriers).toBeLessThan(1.5)
  }, 60_000)

  // Failed from 23 December 2026, when the forces first went as they did on the day, until American searches left the
  // deck in one and found the Japanese carriers in time (`doc/verification.md`).
  it('Santa Cruz: about a hundred Japanese aircraft', () => {
    expect(spread('santaCruz', 20).japan.aircraft).toBeGreaterThan(60)
  }, 90_000)

  it('are fought from the air: no carrier is lost to guns', () => {
    for (const bench of Object.values(AIR_BENCHES)) {
      for (let seed = 1; seed <= 4; seed++) {
        const outcome = runAirBench(world, airBenchState(world, seed, bench), bench)
        for (const side of ['allies', 'japan'] as const) {
          expect(outcome[side].lostTo.guns).toBe(0)
          expect(LOSS_CAUSES.reduce((sum, cause) => sum + outcome[side].lostTo[cause], 0)).toBe(outcome[side].carriersSunk + outcome[side].carriersAbandoned)
        }
      }
    }
  }, 120_000)

  it('count a carrier\'s loss to guns before anything else that hit her', () => {
    const tally = { hits: 2, air: 2, ships: 0, submarines: 0 }
    const lost = (how: string, damage: object): ShipState => ({ id: 'hornet', side: 'allies', fuelTons: 0, sunk: { time: 0, position: { lat: 0, lon: 0 }, how }, damage }) as unknown as ShipState
    expect(causeOf(lost('Capsized', { shellHits: 1 }), tally)).toBe('guns')
    expect(causeOf(lost('Capsized', { shellHits: 0 }), { ...tally, ships: 1 })).toBe('guns')
    expect(causeOf(lost('Foundered', { shellHits: 0 }), { ...tally, submarines: 1 })).toBe('submarines')
    expect(causeOf(lost('Scuttled by Mustin', { shellHits: 0 }), tally)).toBe('scuttled')
    // Her own side's shells sink her; only the enemy's lose her.
    expect(causeOf(lost('Scuttled by Hammann', { shellHits: 90, ownHits: { shells: 90, torpedoes: 0 } }), tally)).toBe('scuttled')
    expect(causeOf(lost('Scuttled by Hammann', { shellHits: 91, ownHits: { shells: 90, torpedoes: 0 } }), tally)).toBe('guns')
    expect(causeOf(lost('Capsized', { shellHits: 0 }), tally)).toBe('aircraft torpedoes')
    expect(causeOf(lost('Blown up by a magazine explosion', { shellHits: 0 }), tally)).toBe('bombs')
    expect(causeOf(lost('Foundered', { shellHits: 0 }), { ...tally, hits: 0, air: 0 })).toBe('bombs')
  })

  it('Santa Cruz: aircraft lost on both sides, eighty American on the day, with carriers hit on both', () => {
    // Twenty seeds: five are too few to tell the average from chance.
    const { allies, japan } = spread('santaCruz', 20)
    expect(japan.aircraft).toBeLessThan(170)
    // Fewer since carriers turn into the wind (15 December 2026): in the light airs of the bench the American forces
    // run south-east, away from the Japanese, to launch and land, and their first five seeds lose 34 a war (63 over
    // 200 seeds, from 82; a seed's spread is about 37).
    expect(allies.aircraft).toBeGreaterThan(30)
    expect(allies.aircraft).toBeLessThan(140)
    expect(allies.hits).toBeGreaterThan(4)
    // Fewer on the Japanese: since the weather came to have the season's squalls over the Solomons (13 December 2026),
    // they hide the Japanese carriers from some of the American strikes, about four hits in five wars from nine.
    expect(japan.hits).toBeGreaterThan(2)
  }, 90_000)
})
