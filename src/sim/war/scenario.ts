import { ownerAt, scenarioStart, sideOf, timeOfDate } from '../data/check.ts'
import type { GameData } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import { classOf, maxSpeedKnots } from '../logistics/fuel.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { STATE_FORMAT, type ShipState, type SimState, type World } from '../state.ts'
import { bearingDegrees } from '../world/geometry.ts'
import { findRoute } from '../world/pathfinding.ts'

/**
 * A new war opened from a scenario: every base with its holder on the day, every force at sea where it was and
 * bound where it was bound, every other ship at its base, laid up or still to arrive.
 */
export function createWar(world: World, scenarioId: string, seed: number): SimState {
  const { data } = world
  const scenario = data.scenarios[scenarioId]
  if (!scenario) throw new Error(`There is no scenario "${scenarioId}".`)
  const start = scenarioStart(scenario)
  const state: SimState = {
    format: STATE_FORMAT,
    seed,
    scenario: scenarioId,
    startTime: start,
    time: start,
    nextId: 1,
    random: {},
    taskForces: [],
    ships: [],
    bases: [],
    contacts: [],
    messages: [],
    engagements: [],
    salvos: [],
    torpedoes: [],
    effects: [],
    squadrons: [],
    flights: [],
    airOrders: [],
    airDays: {},
    log: [],
  }
  for (const [id, base] of Object.entries(data.bases)) {
    const owner = ownerAt(base, start)
    if (owner) state.bases.push({ id, side: owner.side })
  }
  const ship = (id: string, where: Omit<ShipState, 'id' | 'side' | 'fuelTons'>): void => {
    const record = data.ships[id]
    const shipClass = record && data.classes[record.class]
    // Tanks full: what each ship had in them on the day is not on record.
    if (record && shipClass) state.ships.push({ id, side: sideOf(record.navy), fuelTons: shipClass.fuel.tons, ...where })
  }
  for (const force of scenario.forces) {
    const destination = typeof force.boundFor === 'string' ? data.bases[force.boundFor]?.position : force.boundFor
    const route = (destination && findRoute(world.mask, force.position, destination)) ?? []
    const taskForceId = state.nextId++
    const taskForce: TaskForce = {
      id: taskForceId,
      side: force.side,
      name: force.name,
      position: { ...force.position },
      heading: route[0] ? bearingDegrees(force.position, route[0]) : 0,
      speedKnots: force.speedKnots,
      shipIds: [...force.ships],
      outOfFuel: false,
      route,
    }
    // No faster than its slowest ship, whatever the record's speed for the formation.
    taskForce.speedKnots = Math.min(taskForce.speedKnots, maxSpeedKnots(data, taskForce) ?? taskForce.speedKnots)
    state.taskForces.push(taskForce)
    for (const id of force.ships) ship(id, { taskForceId })
  }
  for (const port of scenario.ports) for (const id of port.ships) ship(id, { base: port.base })
  for (const laidUp of scenario.laidUp) ship(laidUp.ship, { base: laidUp.base, laidUp: { until: timeOfDate(laidUp.until), why: laidUp.why } })
  for (const elsewhere of scenario.elsewhere) {
    ship(elsewhere.ship, {
      elsewhere: {
        where: elsewhere.where,
        ...(elsewhere.arrives && { arrives: { time: timeOfDate(elsewhere.arrives.date), base: elsewhere.arrives.base } }),
      },
    })
  }
  for (const group of scenario.airGroups) {
    const home = group.ship !== undefined ? { shipId: group.ship } : { baseId: group.base as string }
    const side = group.ship !== undefined ? state.ships.find(candidate => candidate.id === group.ship)?.side : state.bases.find(base => base.id === group.base)?.side
    if (!side) continue
    for (const squadron of group.squadrons) state.squadrons.push({ id: state.nextId++, side, name: squadron.name, aircraft: squadron.aircraft, home: { ...home }, strength: squadron.count, experience: squadron.experience, servicing: [] })
  }
  addFloatplanes(state, data)
  return state
}

/** Each cruiser and battleship flies the floatplanes her class carried. */
export function addFloatplanes(state: SimState, data: GameData): void {
  for (const each of state.ships) {
    const record = data.ships[each.id]
    const shipClass = record && data.classes[record.class]
    if (!record || !shipClass?.aircraft.floatplane) continue
    state.squadrons.push({ id: state.nextId++, side: each.side, name: `${record.name} floatplanes`, aircraft: shipClass.aircraft.floatplane, home: { shipId: each.id }, strength: shipClass.aircraft.carried, experience: 'trained', servicing: [] })
  }
}

/**
 * What the calendar does to ships: one laid up is fit for sea on its day, and one due from outside the theatre
 * arrives at its base on its day, if its side still holds the base. (Where a ship goes when its base has fallen
 * comes with reinforcements, `doc/simulation/logistics.md`.)
 */
export function updateShips(state: SimState, data: GameData): void {
  for (const ship of state.ships) {
    if (ship.laidUp && ship.laidUp.until <= state.time) {
      delete ship.laidUp
      const position = ship.base === undefined ? undefined : data.bases[ship.base]?.position
      tell(state, { side: ship.side, kind: 'shipFit', shipId: ship.id, ...(ship.base !== undefined && { baseId: ship.base }), ...(position && { position: { ...position } }) })
    }
    const arrives = ship.elsewhere?.arrives
    if (arrives && arrives.time <= state.time && state.bases.some(base => base.id === arrives.base && base.side === ship.side)) {
      ship.base = arrives.base
      ship.fuelTons = classOf(data, ship.id)?.fuel.tons ?? ship.fuelTons
      delete ship.elsewhere
      const position = data.bases[arrives.base]?.position
      tell(state, { side: ship.side, kind: 'shipArrived', shipId: ship.id, baseId: arrives.base, ...(position && { position: { ...position } }) })
    }
  }
}
