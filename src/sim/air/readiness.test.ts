import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { applyBombHit } from '../combat/damage.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { Contact } from '../detect/contacts.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, destination } from '../world/geometry.ts'
import { fixWeather } from '../world/weather.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type AirBench, airBenchState } from './airBench.ts'
import { armSeconds } from './flights.ts'
import { holdStrike } from './planStrike.ts'
import { fireLoad, readinessOf } from './readiness.ts'
import { airStaff } from './staff.ts'
import type { Flight, FlightPart } from './types.ts'

const world = loadWorld()
const JUNE = timeFromGmt(1942, 6, 4, 19, 0)
const MIDWAY = world.data.bases.midway?.position as Position
const FAIR = { cloud: 0.2, kind: 'cumulus' as const, visibilityNmi: 20, rain: false, fog: false, windKnots: 20, seaState: 3 }
beforeEach(() => fixWeather(FAIR))
afterEach(() => fixWeather())

/** Hiryu, or Enterprise, 150 miles north-west of Midway with a group, and an enemy force so far to the north. */
function setup(side: Side, squadrons: AirBench['groups'][number]['squadrons'], options: { time?: number; staff?: boolean; enemyNmi?: number } = {}): SimState {
  const ship = side === 'japan' ? 'hiryu' : 'enterprise'
  const at = destination(MIDWAY, 320, 150)
  const state = airBenchState(world, 1, {
    name: 'test',
    recorded: '',
    time: options.time ?? JUNE,
    hours: 0,
    forces: [
      { side, name: 'Ours', position: at, heading: 0, speedKnots: 5, ships: [ship] },
      { side: side === 'japan' ? 'allies' : 'japan', name: 'Theirs', position: destination(at, 0, options.enemyNmi ?? 120), heading: 90, speedKnots: 5, ships: side === 'japan' ? ['hornet'] : ['soryu'] },
    ],
    bases: [{ id: 'midway', side: 'allies' }],
    groups: [{ home: { shipId: ship }, side, squadrons }],
    opening: [],
  })
  if (!options.staff) state.human = side
  if (!options.staff) state.airOrders.push({ home: { shipId: ship }, cap: 0, staff: false })
  return state
}

const HIRYU: AirBench['groups'][number]['squadrons'] = [['Fighters', 'a6m2', 9, 'veteran'], ['Attack', 'b5n2', 18, 'veteran']]
const all = (state: SimState): FlightPart[] => state.squadrons.map(squadron => ({ squadronId: squadron.id, count: squadron.strength }))

function reported(state: SimState, side: Side): Contact {
  const enemy = state.taskForces.find(taskForce => taskForce.side !== side)!
  const contact: Contact = { id: state.nextId++, side, taskForceId: enemy.id, level: 'classified', by: 'aircraft', firstSeen: state.time, lastSeen: state.time, held: true, position: { ...enemy.position }, heading: 90, speedKnots: 5, estimate: { count: 1, types: { fleetCarrier: 1 } } }
  state.contacts.push(contact)
  return contact
}

/** Runs on until a flight is off, and says how many minutes it took. */
function minutesToGo(state: SimState, flight: Flight): number {
  const from = state.time
  for (let minute = 0; minute < 200 && flight.departed === undefined; minute++) advanceSeconds(state, world, 60)
  return (state.time - from) / 60
}
const strikeOf = (state: SimState): Flight => state.flights.find(flight => flight.mission === 'strike' && !flight.hold) as Flight

describe('a strike held armed', () => {
  it('is off half an hour sooner than one armed from cold', () => {
    const cold = setup('japan', HIRYU)
    expect(applyCommand(cold, world, 'japan', { type: 'OrderStrike', contactId: reported(cold, 'japan').id, squadrons: all(cold) })).toEqual({ ok: true })
    const fromCold = minutesToGo(cold, strikeOf(cold))

    const state = setup('japan', HIRYU)
    expect(applyCommand(state, world, 'japan', { type: 'HoldStrike', squadrons: all(state), load: 'ships' })).toEqual({ ok: true })
    advanceSeconds(state, world, 3600)
    const held = state.flights.find(flight => flight.hold) as Flight
    // It waits below, off the deck.
    expect(held.phase).toBe('arming')
    expect(applyCommand(state, world, 'japan', { type: 'OrderStrike', contactId: reported(state, 'japan').id, squadrons: all(state) })).toEqual({ ok: true })
    expect(state.flights.some(flight => flight.hold)).toBe(false)
    const strike = strikeOf(state)
    advanceSeconds(state, world, 60)
    expect(strike.phase).toBe('spotting')
    const fromHeld = 1 + minutesToGo(state, strike)
    expect(fromHeld).toBeLessThan(38)
    expect(fromCold - fromHeld).toBeGreaterThan(25)
  })

  it('has its load changed for a target of the other kind, with weapons loose about it', () => {
    const state = setup('japan', HIRYU)
    applyCommand(state, world, 'japan', { type: 'HoldStrike', squadrons: all(state), load: 'ships' })
    advanceSeconds(state, world, 3600)
    const before = fireLoad(state, world, 'hiryu', false)
    // Armed an hour, and none being seen to.
    expect(readinessOf(state, world, 'hiryu', false)).toMatchObject({ fuelling: false, loose: 0 })
    // Fewer, so the load is not whole before it is changed.
    const half = state.squadrons.map(squadron => ({ squadronId: squadron.id, count: Math.floor(squadron.strength / 2) }))
    applyCommand(state, world, 'japan', { type: 'HoldStrike', squadrons: half, load: 'ships' })
    const steady = fireLoad(state, world, 'hiryu', false)
    expect(steady).toBeLessThan(before)
    expect(applyCommand(state, world, 'japan', { type: 'OrderBaseAttack', squadrons: half, baseId: 'midway', what: 'airfield' })).toEqual({ ok: true })
    const raid = state.flights.find(flight => flight.mission === 'baseAttack') as Flight
    const change = 1.5 * armSeconds('torpedoBomber', 'baseAttack')
    expect(fireLoad(state, world, 'hiryu', false)).toBeGreaterThan(steady)
    advanceSeconds(state, world, Math.floor((change - 120) / 60) * 60)
    expect(raid.phase).toBe('arming')
    expect(readinessOf(state, world, 'hiryu', false).fuelling).toBe(true)
    expect(raid.loose).toBeCloseTo(raid.phaseEnds as number + 1800, 0)
    advanceSeconds(state, world, 240)
    expect(raid.phase).not.toBe('arming')
    expect(fireLoad(state, world, 'hiryu', false)).toBeGreaterThan(steady)
  })
})

describe('the fire load', () => {
  it('is nearly whole with a deckload armed in a Japanese hangar, and little with it away', () => {
    const state = setup('japan', [['Fighters', 'a6m2', 9, 'veteran'], ['Attack', 'b5n2', 18, 'veteran']])
    applyCommand(state, world, 'japan', { type: 'HoldStrike', squadrons: all(state), load: 'ships' })
    advanceSeconds(state, world, 60)
    const load = fireLoad(state, world, 'hiryu', true)
    expect(load).toBeGreaterThanOrEqual(0.9)
    const ship = state.ships.find(each => each.id === 'hiryu')!
    applyBombHit({ state, world }, ship, { bombKg: 454, along: 0.5, level: false, aircraft: load })
    // What it found there is what feeds the fire (`combat/damage/rules.test.ts` tries how that burns).
    expect(ship.damage?.hangarLoad).toBeGreaterThanOrEqual(0.9)
    for (const flight of state.flights) flight.phase = 'outbound'
    expect(fireLoad(state, world, 'hiryu', true)).toBeLessThan(0.2)
  })

  it('is less in an American carrier that has purged her fuel lines in time, from June 1942', () => {
    const with30 = (time: number): SimState => setup('allies', [['VB-6', 'sbd-3', 30, 'trained']], { time })
    const october = with30(timeFromGmt(1942, 10, 26, 20, 0))
    expect(fireLoad(october, world, 'enterprise', true)).toBeCloseTo(0.1, 5)
    expect(fireLoad(october, world, 'enterprise', false)).toBeCloseTo(0.3, 5)
    const may = with30(timeFromGmt(1942, 5, 8, 20, 0))
    expect(fireLoad(may, world, 'enterprise', true)).toBeCloseTo(0.3, 5)
    expect(fireLoad(may, world, 'enterprise', false)).toBeCloseTo(0.3, 5)
  })
})

describe('the staff', () => {
  /** Hiryu's staff with the morning's search flown, on its own. */
  function staffed(enemyNmi: number): SimState {
    const state = setup('japan', HIRYU, { staff: true, enemyNmi })
    advanceSeconds(state, world, 1200)
    return state
  }

  it('holds a deckload when the enemy is near and there is nothing to strike, and lets it go at a report with a course', () => {
    // The sea is empty but for a base in reach.
    const state = staffed(900)
    expect(state.flights.some(flight => flight.hold && flight.load === 'ships')).toBe(true)
    const contact = reported(state, 'japan')
    contact.position = destination(state.taskForces[0]!.position, 0, 100)
    delete contact.heading
    airStaff(state, world)
    expect(strikeOf(state)).toBeUndefined()
    contact.heading = 90
    airStaff(state, world)
    expect(strikeOf(state)).toBeDefined()
    expect(state.flights.some(flight => flight.hold)).toBe(false)
  })

  it('holds one from first light with ships reported near since the day before', () => {
    const held = (nmi: number): boolean => {
      const state = setup('japan', HIRYU, { staff: true, enemyNmi: 900 })
      state.bases = []
      Object.assign(reported(state, 'japan'), { held: false, lastSeen: state.time - 8 * 3600, position: destination(state.taskForces[0]!.position, 0, nmi) })
      airStaff(state, world)
      return state.flights.some(flight => flight.hold)
    }
    expect(held(200)).toBe(true)
    expect(held(600)).toBe(false)
  })

  it('sends it as it stands, and leaves behind what would have to be armed first', () => {
    const state = staffed(900)
    advanceSeconds(state, world, 3600)
    const held = state.flights.find(flight => flight.hold) as Flight
    const attack = held.parts.find(part => state.squadrons.find(squadron => squadron.id === part.squadronId)?.aircraft === 'b5n2')!
    // Two more have come back from the search.
    attack.count -= 2
    reported(state, 'japan').position = destination(state.taskForces[0]!.position, 0, 100)
    airStaff(state, world)
    const strike = strikeOf(state)
    expect(strike.phaseEnds).toBeLessThanOrEqual(state.time)
    expect(strike.parts.find(part => part.squadronId === attack.squadronId)?.count).toBe(attack.count)
  })

  it('keeps it for carriers while the scouts are still on their way out, or making out what they see', () => {
    const state = staffed(900)
    const contact = reported(state, 'japan')
    contact.position = destination(state.taskForces[0]!.position, 0, 100)
    contact.estimate = { count: 6, types: { battleship: 2, destroyer: 4 } }
    const scouts = state.flights.filter(flight => flight.mission === 'search')
    for (const scout of scouts) scout.phase = 'outbound'
    airStaff(state, world)
    expect(strikeOf(state)).toBeUndefined()
    for (const scout of scouts) scout.phase = 'returning'
    const other = { ...reported(state, 'japan'), id: state.nextId++, taskForceId: 999, level: 'detected' as const, position: destination(state.taskForces[0]!.position, 30, 150), estimate: { count: 5 } }
    state.contacts = [contact, other]
    airStaff(state, world)
    expect(strikeOf(state)).toBeUndefined()
    state.contacts = [contact]
    airStaff(state, world)
    expect(strikeOf(state)).toBeDefined()
  })

  it('sends it at a field its raid has left working, and not with ships reported', () => {
    const raided = (ships: boolean): SimState => {
      const state = staffed(900)
      const raid: Flight = { id: state.nextId++, side: 'japan', mission: 'baseAttack', home: { shipId: 'hiryu' }, parts: [], phase: 'returning', moved: 0, position: { ...MIDWAY }, heading: 0, knots: 140, waypoints: [], armed: false, target: { baseId: 'midway', what: 'airfield', position: { ...MIDWAY } }, attack: { baseId: 'midway', what: 'airfield', began: state.time - 600, ended: state.time - 60, approach: 0, before: 18, sections: [] } }
      state.flights.push(raid)
      if (ships) {
        const contact = reported(state, 'japan')
        // Too far to strike, so all it does is keep the load as it is.
        contact.position = destination(state.taskForces[0]!.position, 0, 800)
      }
      airStaff(state, world)
      return state
    }
    const again = raided(false).flights.find(flight => flight.mission === 'baseAttack' && flight.phase === 'arming')
    expect(again?.changing?.from).toBe('ships')
    expect(raided(true).flights.some(flight => flight.mission === 'baseAttack' && flight.phase === 'arming')).toBe(false)
  })

  it('takes back a raid whose load is being changed when ships are reported, the sooner the less of it is done', () => {
    const after = (minutes: number): number => {
      const state = setup('japan', HIRYU, { staff: true, enemyNmi: 900 })
      holdStrike(state, world, 'japan', all(state), 'ships', true)
      const held = state.flights.find(flight => flight.hold) as Flight
      held.phaseEnds = state.time
      const change = 1.5 * armSeconds('torpedoBomber', 'baseAttack')
      Object.assign(held, { mission: 'baseAttack', load: 'land', changing: { from: 'ships', since: state.time - minutes * 60 }, phaseEnds: state.time - minutes * 60 + change, target: { baseId: 'midway', what: 'airfield', position: { ...MIDWAY } } })
      delete held.hold
      const contact = reported(state, 'japan')
      contact.position = destination(state.taskForces[0]!.position, 0, 100)
      airStaff(state, world)
      return ((strikeOf(state).phaseEnds as number) - state.time) / 60
    }
    expect(after(5)).toBeCloseTo(5, 0)
    expect(after(30)).toBeCloseTo(30, 0)
  })
})
