import { hourOfAntiSubmarine } from '../air/antiSubmarine.ts'
import type { ShipType } from '../data/schema.ts'
import { DETECT_EVERY_SECONDS, detect } from '../detect/contacts.ts'
import { classOf } from '../logistics/fuel.ts'
import type { SimState, World } from '../state.ts'
import { type Side, type TaskForce, moveTaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { destination } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { battleStep, updateEngagements } from './engagement.ts'
import { type SubmarineEvent, submarineLog } from './submarine.ts'
import { submarineActionStep } from './submarineAction.ts'
import { moveSubmarines, offHerRoute } from './submarineAi.ts'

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
  attacks: number
  hunts: number
  boatsLost: number
  /** Of those, sunk by the ships that hunted her. */
  byHunters: number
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

/** A minute or a second of the war as it bears on submarines and what they are after, in the order `step.ts` takes it: sightings, movement, aircraft against submarines, attacks and hunts, and nothing else. */
export function submarineTick(state: SimState, world: World): void {
  const minute = (): void => {
    const attacking = new Set(state.submarineActions.map(action => action.boatsId))
    moveSubmarines(state, world, 60)
    for (const force of state.taskForces) if (force.route.length > 0 && !force.outOfFuel && !force.battle && !offHerRoute(force) && !attacking.has(force.id)) moveTaskForce(force, force.submerged ? 60 * Math.min(1, 3 / force.speedKnots) : 60)
    if (state.time % DETECT_EVERY_SECONDS === 0) detect(state, world)
    if (state.time % 3600 === 0) hourOfAntiSubmarine(state, world)
    updateEngagements(state, world)
  }
  submarineActionStep(state, world)
  if (state.hot) {
    battleStep(state, world, 1)
    state.time++
    if (state.time % 60 === 0) minute()
    return
  }
  if (state.submarineActions.length > 0) battleStep(state, world, 60)
  state.time += 60
  minute()
}

/** Runs the submarine war alone for so long, in whole minutes. */
export function submarineSeconds(state: SimState, world: World, seconds: number): void {
  const until = state.time + seconds
  while (state.time < until) submarineTick(state, world)
}

/** So many passes of a force by a boat, by day and by night in turn. */
export function passingBench(world: World, passing: PassingForce, passes: number, seed = 1, from = '1941-12-08'): PassingTally {
  const tally: PassingTally = { passes: 0, foundNmi: 0, firedOnNmi: 0, found: 0, firedOn: 0, fired: 0, hits: 0, duds: 0, withHit: 0, attacks: 0, hunts: 0, boatsLost: 0, byHunters: 0 }
  const state = createWar(world, '1941-12-08', seed)
  const side = passing.boat.side === 'japan' ? 'allies' : 'japan'
  const make = (id: number, of: Side, ids: string[]): TaskForce => ({ id, side: of, name: `Force ${id}`, position: { ...SEA }, heading: 0, speedKnots: 10, shipIds: ids, outOfFuel: false, route: [] })
  const fleet = Object.entries(passing.ships).flatMap(([type, count]) => typed(world, state, side, type as ShipType, count ?? 0))
  const boat = state.ships.find(ship => ship.base === passing.boat.base && ship.side === passing.boat.side && classOf(world.data, ship.id)?.type === 'submarine')
  if (!boat) throw new Error(`No submarine at ${passing.boat.base}.`)
  // Only what is near enough to matter: the open sea about her has no base on it, and nobody else is there.
  state.flights = []
  // A carrier keeps the aircraft she had, for her own patrols over the force.
  state.squadrons = state.squadrons.filter(squadron => 'shipId' in squadron.home && fleet.includes(squadron.home.shipId))
  state.flotillas = []
  state.bases = state.bases.filter(base => base.side !== passing.boat.side)
  const used = new Set([...fleet, boat.id])
  state.ships = state.ships.filter(ship => used.has(ship.id))
  const start = Math.ceil((state.time + Math.max(0, Date.parse(`${from}T00:00:00Z`) / 1000 - state.time)) / 3600) * 3600
  const events: SubmarineEvent[] = []
  const before = submarineLog.on
  submarineLog.on = event => events.push(event)
  try {
    for (let pass = 0; pass < passes; pass++) {
      events.length = 0
      for (const id of [...fleet, boat.id]) {
        const ship = state.ships.find(each => each.id === id)
        if (!ship) continue
        for (const each of ['sunk', 'damage', 'tubes', 'reloads', 'loadsAt', 'battery', 'battle', 'shaken', 'depthCharges', 'readyAt'] as const) delete ship[each]
      }
      Object.assign(state, { contacts: [], messages: [], torpedoes: [], submarineActions: [], spreads: [], engagements: [] })
      delete state.hot
      // One day after another of the first half year, with its own weather and moon, and by day and by night in turn.
      state.time = start + (Math.floor(pass / 2) % DAYS) * 86_400
      while (lightAt(state.time, SEA).daylight < 0.5 !== (pass % 2 === 1)) state.time += 3600
      const force = make(900_002, side, [...fleet])
      const boats = make(900_001, passing.boat.side, [boat.id])
      Object.assign(boats, { submerged: false, patrol: { centre: { ...SEA }, radiusNmi: 60, targets: passing.boat.side === 'japan' ? 'warships' : 'merchants', onStation: true } })
      // Each distance off once in every so many passes, so few passes still cover them all.
      const off = WIDEST_NMI * ((pass * 0.618034) % 1)
      const abeam = destination(SEA, 90, off)
      force.position = destination(abeam, 180, 35)
      force.speedKnots = passing.knots
      force.route = [destination(abeam, 0, 200)]
      state.taskForces = [boats, force]
      for (const ship of state.ships) {
        ship.taskForceId = ship.id === boat.id ? boats.id : force.id
        delete ship.base
      }
      const until = state.time + (70 / passing.knots) * 3600
      while (state.taskForces.includes(boats) && state.taskForces.includes(force) && !boat.sunk && (state.time < until || boats.approach || boats.hunted || state.spreads.length > 0) && state.time < until + 86_400) {
        submarineTick(state, world)
      }
      tally.passes++
      if (events.some(event => event.kind === 'approach')) tally.found++
      if (events.some(event => event.kind === 'lost')) tally.boatsLost++
      if (events.some(event => event.kind === 'lost' && (event.by === 'depth charged' || event.by === 'forced up'))) tally.byHunters++
      tally.hunts += events.filter(event => event.kind === 'hunt').length
      const attacks = events.flatMap(event => (event.kind === 'attack' ? [event] : []))
      if (attacks.length > 0) tally.firedOn++
      for (const event of attacks) {
        tally.attacks++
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
