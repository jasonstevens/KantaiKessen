import { newBase } from '../logistics/supply.ts'
import { shipRecord } from '../data/ships.ts'
import { type BenchForce, benchState } from '../combat/bench.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { Experience } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { Side } from '../unit/taskForce.ts'
import { addFloatplanes } from '../war/scenario.ts'
import { type Position, destination } from '../world/geometry.ts'
import { planFlight } from './flights.ts'
import type { FlightTarget, Home } from './types.ts'

/**
 * The air benches (`doc/verification.md`): the forces and air groups of a recorded carrier battle put where they
 * were at dawn, each side's staff left to fly it, and what became of them counted. Used by tests and
 * `scripts/airBench.ts` only; nothing the player can open.
 */
export interface AirBench {
  name: string
  recorded: string
  /** Dawn of the day, GMT. */
  time: number
  hours: number
  forces: BenchForce[]
  /** Bases in it and who holds them. */
  bases: { id: string; side: Side }[]
  groups: { home: Home; side: Side; squadrons: [name: string, aircraft: string, count: number, experience: Experience][] }[]
  /** Strikes already ordered when it opens: each home's squadrons by name with how many go, and where. */
  opening: { home: Home; side: Side; squadrons: [name: string, count: number][]; target: FlightTarget }[]
}

const MIDWAY: Position = { lat: 28.2, lon: -177.37 }
const V: Experience = 'veteran'
const T: Experience = 'trained'
const G: Experience = 'green'

/** One per line, in name order. */
export const AIR_BENCHES: Record<string, AirBench> = {
  midway: {
    name: 'Midway, 4 June 1942',
    recorded: 'Akagi, Kaga, Soryu and Hiryu sunk for Yorktown crippled (and sunk by a submarine three days on); Japan lost every aircraft it had there, the United States about 150',
    time: timeFromGmt(1942, 6, 4, 16, 30),
    hours: 20,
    forces: [
      { side: 'japan', name: 'First Carrier Striking Force', position: destination(MIDWAY, 320, 240), heading: 135, speedKnots: 24, ships: ['akagi', 'kaga', 'soryu', 'hiryu', 'haruna', 'kirishima', 'tone', 'chikuma', 'nagara', 'kazagumo', 'yugumo', 'makigumo', 'akigumo', 'isokaze', 'urakaze', 'hamakaze', 'tanikaze', 'arashi', 'nowaki', 'hagikaze', 'maikaze'] },
      { side: 'allies', name: 'Task Force 16', position: destination(MIDWAY, 15, 210), heading: 230, speedKnots: 15, ships: ['enterprise', 'hornet', 'minneapolis', 'new-orleans', 'vincennes', 'northampton', 'pensacola', 'atlanta', 'phelps', 'worden', 'monaghan', 'aylwin', 'balch', 'conyngham', 'benham', 'ellet', 'maury'] },
      { side: 'allies', name: 'Task Force 17', position: destination(MIDWAY, 18, 215), heading: 230, speedKnots: 15, ships: ['yorktown', 'astoria', 'portland', 'hammann', 'hughes', 'morris', 'anderson', 'russell'] },
    ],
    bases: [{ id: 'midway', side: 'allies' }],
    groups: [
      { home: { shipId: 'akagi' }, side: 'japan', squadrons: [['Akagi fighter unit', 'a6m2', 24, V], ['Akagi bomber unit', 'd3a1', 18, V], ['Akagi attack unit', 'b5n2', 18, V]] },
      { home: { shipId: 'kaga' }, side: 'japan', squadrons: [['Kaga fighter unit', 'a6m2', 27, V], ['Kaga bomber unit', 'd3a1', 18, V], ['Kaga attack unit', 'b5n2', 27, V]] },
      { home: { shipId: 'soryu' }, side: 'japan', squadrons: [['Soryu fighter unit', 'a6m2', 21, V], ['Soryu bomber unit', 'd3a1', 16, V], ['Soryu attack unit', 'b5n2', 18, V]] },
      { home: { shipId: 'hiryu' }, side: 'japan', squadrons: [['Hiryu fighter unit', 'a6m2', 21, V], ['Hiryu bomber unit', 'd3a1', 18, V], ['Hiryu attack unit', 'b5n2', 18, V]] },
      { home: { shipId: 'enterprise' }, side: 'allies', squadrons: [['VF-6', 'f4f-4', 27, T], ['VB-6', 'sbd-3', 19, T], ['VS-6', 'sbd-3', 19, T], ['VT-6', 'tbd-1', 14, T]] },
      { home: { shipId: 'hornet' }, side: 'allies', squadrons: [['VF-8', 'f4f-4', 27, G], ['VB-8', 'sbd-3', 19, G], ['VS-8', 'sbd-3', 18, G], ['VT-8', 'tbd-1', 15, G]] },
      { home: { shipId: 'yorktown' }, side: 'allies', squadrons: [['VF-3', 'f4f-4', 25, V], ['VB-3', 'sbd-3', 18, T], ['VS-5', 'sbd-3', 19, T], ['VT-3', 'tbd-1', 13, T]] },
      { home: { baseId: 'midway' }, side: 'allies', squadrons: [['VMF-221', 'f2a-3', 20, T], ['VMF-221 (F4F)', 'f4f-3', 6, T], ['VMSB-241', 'sbd-3', 16, G], ['VMSB-241 (SB2U)', 'sb2u-3', 11, G], ['VT-8 detachment', 'tbf-1', 6, G], ['69th Bombardment Squadron', 'b-26', 4, G], ['7th Air Force detachment', 'b-17e', 17, T], ['Patrol Wings 1 and 2 detachment', 'pby-5', 31, T]] },
    ],
    opening: [
      { home: { shipId: 'akagi' }, side: 'japan', squadrons: [['Akagi bomber unit', 18], ['Akagi fighter unit', 9]], target: { baseId: 'midway', what: 'airfield', position: MIDWAY } },
      { home: { shipId: 'kaga' }, side: 'japan', squadrons: [['Kaga bomber unit', 18], ['Kaga fighter unit', 9]], target: { baseId: 'midway', what: 'airfield', position: MIDWAY } },
      { home: { shipId: 'soryu' }, side: 'japan', squadrons: [['Soryu attack unit', 18], ['Soryu fighter unit', 9]], target: { baseId: 'midway', what: 'airfield', position: MIDWAY } },
      { home: { shipId: 'hiryu' }, side: 'japan', squadrons: [['Hiryu attack unit', 18], ['Hiryu fighter unit', 9]], target: { baseId: 'midway', what: 'airfield', position: MIDWAY } },
    ],
  },
}

export function airBenchState(world: World, seed: number, bench: AirBench): SimState {
  const state = benchState(world, seed, bench.time, bench.forces)
  for (const base of bench.bases) state.bases.push(newBase(world.data, base.id, base.side))
  for (const group of bench.groups) {
    for (const [name, aircraft, count, experience] of group.squadrons) state.squadrons.push({ id: state.nextId++, side: group.side, name, aircraft, home: { ...group.home }, strength: count, experience, servicing: [] })
  }
  addFloatplanes(state, world.data)
  for (const strike of bench.opening) {
    const parts = strike.squadrons.map(([name, count]) => ({ squadronId: state.squadrons.find(squadron => squadron.name === name)?.id ?? -1, count }))
    const flight = planFlight(state, world, strike.side, { mission: strike.target.baseId === undefined ? 'strike' : 'baseAttack', parts, target: strike.target })
    if (typeof flight === 'string') throw new Error(`The bench's opening strike can't be flown: ${flight}`)
  }
  return state
}

export interface AirOutcome {
  sunk: string[]
  carriersSunk: number
  /** Carriers afloat and abandoned: lost, though nothing here scuttles them. */
  carriersAbandoned: number
  /** Carriers still manned that can't work aircraft. */
  carriersOut: number
  bombHits: number
  torpedoHits: number
  aircraftLost: number
}

/** Plays an air bench through and counts what became of each side. */
export function runAirBench(world: World, state: SimState, hours: number): Record<Side, AirOutcome> {
  const before: Record<Side, number> = { allies: 0, japan: 0 }
  for (const squadron of state.squadrons) before[squadron.side] += squadron.strength
  advanceSeconds(state, world, hours * 3600)
  const outcome: Record<Side, AirOutcome> = { allies: { sunk: [], carriersSunk: 0, carriersAbandoned: 0, carriersOut: 0, bombHits: 0, torpedoHits: 0, aircraftLost: before.allies }, japan: { sunk: [], carriersSunk: 0, carriersAbandoned: 0, carriersOut: 0, bombHits: 0, torpedoHits: 0, aircraftLost: before.japan } }
  for (const squadron of state.squadrons) outcome[squadron.side].aircraftLost -= squadron.strength
  for (const ship of state.ships) {
    const carrier = world.data.classes[shipRecord(world.data, ship.id)?.class ?? '']?.aircraft.flightDeck !== undefined
    const side = outcome[ship.side]
    side.bombHits += ship.damage?.bombHits ?? 0
    side.torpedoHits += ship.damage?.torpedoHits ?? 0
    if (ship.sunk) {
      side.sunk.push(ship.id)
      if (carrier) side.carriersSunk++
    } else if (carrier && ship.damage?.abandoned !== undefined) side.carriersAbandoned++
    else if (carrier && ship.damage && (ship.damage.deckOutUntil ?? -Infinity) > state.time) side.carriersOut++
  }
  return outcome
}
