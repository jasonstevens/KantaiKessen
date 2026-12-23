import type { ShipType } from '../data/schema.ts'
import { classOf } from '../logistics/fuel.ts'
import type { SimState, World } from '../state.ts'
import { type Side, type TaskForce, moveTaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { destination } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { type SubmarineEvent, hourOfSubmarines, submarineLog } from './submarine.ts'

/**
 * One submarine on her station, and a force that steams by her, many times over (`doc/verification.md`, "Submarines
 * against fast forces"): how wide a lane she finds forces in, how often one found is fired on, and what the torpedoes do.
 */
export interface PassingForce {
  name: string
  boat: { side: Side; base: string }
  /** The base the force's ships are taken from, and how many of each type. */
  base: string
  ships: Partial<Record<ShipType, number>>
  knots: number
}

export interface PassingTally {
  passes: number
  /** The width of sea, both sides of her, a force is found in, and that one is fired on in: her chance over every distance off, added up. */
  foundNmi: number
  firedOnNmi: number
  found: number
  firedOn: number
  fired: number
  hits: number
  duds: number
  withHit: number
  boatsLost: number
}

/** The forces pass no further off than this. */
const WIDEST_NMI = 30
/** The days they pass on, from the war's first, before the torpedoes and escorts of a later year. */
const DAYS = 180
const SEA = { lat: 20, lon: 170 }

export const PASSING: readonly PassingForce[] = [
  { name: 'American carrier force, 16 knots', boat: { side: 'japan', base: 'kwajalein' }, base: 'pearl-harbor', ships: { destroyer: 6, fleetCarrier: 1, heavyCruiser: 2 }, knots: 16 },
  { name: 'American carrier force, 25 knots', boat: { side: 'japan', base: 'kwajalein' }, base: 'pearl-harbor', ships: { destroyer: 6, fleetCarrier: 1, heavyCruiser: 2 }, knots: 25 },
  { name: 'Allied convoy, two escorts, 9 knots', boat: { side: 'japan', base: 'kwajalein' }, base: 'pearl-harbor', ships: { cargoShip: 5, destroyer: 2 }, knots: 9 },
  { name: 'Japanese carrier force, 16 knots', boat: { side: 'allies', base: 'pearl-harbor' }, base: 'kure', ships: { destroyer: 6, fleetCarrier: 1, heavyCruiser: 1 }, knots: 16 },
  { name: 'Japanese convoy, two escorts, 9 knots', boat: { side: 'allies', base: 'pearl-harbor' }, base: 'kure', ships: { cargoShip: 5, destroyer: 2 }, knots: 9 },
]

const typed = (world: World, state: SimState, side: Side, type: ShipType, count: number): string[] =>
  state.ships.filter(ship => ship.side === side && !ship.sunk && classOf(world.data, ship.id)?.type === type).slice(0, count).map(ship => ship.id)

/** So many passes of a force by a boat, by day and by night in turn. */
export function passingBench(world: World, passing: PassingForce, passes: number, seed = 1): PassingTally {
  const tally: PassingTally = { passes: 0, foundNmi: 0, firedOnNmi: 0, found: 0, firedOn: 0, fired: 0, hits: 0, duds: 0, withHit: 0, boatsLost: 0 }
  const state = createWar(world, '1941-12-08', seed)
  const side = passing.boat.side === 'japan' ? 'allies' : 'japan'
  const make = (id: number, of: Side, ids: string[]): TaskForce => ({ id, side: of, name: `Force ${id}`, position: { ...SEA }, heading: 0, speedKnots: 10, shipIds: ids, outOfFuel: false, route: [] })
  const fleet = Object.entries(passing.ships).flatMap(([type, count]) => typed(world, state, side, type as ShipType, count ?? 0))
  const boat = state.ships.find(ship => ship.base === passing.boat.base && ship.side === passing.boat.side && classOf(world.data, ship.id)?.type === 'submarine')
  if (!boat) throw new Error(`No submarine at ${passing.boat.base}.`)
  state.flights = []
  const start = Math.ceil(state.time / 3600) * 3600
  const events: SubmarineEvent[] = []
  const before = submarineLog.on
  submarineLog.on = event => events.push(event)
  try {
    for (let pass = 0; pass < passes; pass++) {
      events.length = 0
      for (const id of [...fleet, boat.id]) {
        const ship = state.ships.find(each => each.id === id)
        if (!ship) continue
        delete ship.sunk
        delete ship.damage
        delete ship.tubes
        delete ship.reloads
        delete ship.battery
      }
      state.contacts = []
      state.messages = []
      // One day after another of the first half year, with its own weather and moon, and by day and by night in turn.
      state.time = start + (Math.floor(pass / 2) % DAYS) * 86_400
      while (lightAt(state.time, SEA).daylight < 0.5 !== (pass % 2 === 1)) state.time += 3600
      const force = make(900_002, side, [...fleet])
      const boats = make(900_001, passing.boat.side, [boat.id])
      Object.assign(boats, { submerged: false, patrol: { centre: { ...SEA }, radiusNmi: 60, targets: passing.boat.side === 'japan' ? 'warships' : 'merchants', onStation: true } })
      // Each distance off once in every so many passes, so few passes still cover them all.
      const off = WIDEST_NMI * ((pass * 0.618034) % 1)
      const abeam = destination(SEA, 90, off)
      force.position = destination(abeam, 180, 45)
      force.speedKnots = passing.knots
      force.route = [destination(abeam, 0, 90)]
      state.taskForces = [boats, force]
      for (let hour = 0; hour * passing.knots < 90 && state.taskForces.includes(boats) && !boat.sunk; hour++) {
        hourOfSubmarines(state, world)
        moveTaskForce(force, 3600)
        state.time += 3600
      }
      tally.passes++
      if (events.some(event => event.kind === 'approach')) tally.found++
      if (events.some(event => event.kind === 'lost')) tally.boatsLost++
      const attacks = events.filter(event => event.kind === 'attack')
      if (attacks.length > 0) tally.firedOn++
      for (const event of attacks) {
        tally.fired += event.fired
        tally.hits += event.hits
        tally.duds += event.duds
        if (event.hits + event.duds > 0) tally.withHit++
      }
    }
  } finally {
    if (before) submarineLog.on = before
    else delete submarineLog.on
  }
  tally.foundNmi = (2 * WIDEST_NMI * tally.found) / tally.passes
  tally.firedOnNmi = (2 * WIDEST_NMI * tally.firedOn) / tally.passes
  return tally
}
