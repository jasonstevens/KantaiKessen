import type { GameData, ShipClass } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import type { ShipState, SimState } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'

/**
 * Fuel. A class's data gives one point of its speed curve: its endurance at a cruising speed. The rest of the
 * curve is generated: the fuel a ship burns in an hour is a small steady share for the ship herself (lighting,
 * pumps, the galley), and the rest grows with the cube of her speed, as the power to drive a hull does.
 */

/** The share of a ship's cruising burn she burns whatever her speed, even lying stopped with steam up. */
const STEADY_SHARE = 0.1

/** How fast a ship in port takes on fuel, in tons an hour. A stand-in until bases have stocks (`doc/simulation/logistics.md`). */
export const PORT_FUELLING_TONS_PER_HOUR = 300

/** The tons of fuel a ship of a class burns in an hour at a speed. */
export function burnTonsPerHour(shipClass: ShipClass, knots: number): number {
  const cruising = shipClass.fuel.tons / (shipClass.fuel.enduranceNmi / shipClass.fuel.atKnots)
  return cruising * (STEADY_SHARE + (1 - STEADY_SHARE) * (knots / shipClass.fuel.atKnots) ** 3)
}

/** How far a ship can steam at a speed on the fuel she has. */
export function rangeNmi(shipClass: ShipClass, fuelTons: number, knots: number): number {
  return knots <= 0 ? 0 : (fuelTons / burnTonsPerHour(shipClass, knots)) * knots
}

export function classOf(data: GameData, shipId: string): ShipClass | undefined {
  const record = data.ships[shipId]
  return record && data.classes[record.class]
}

/** The ships of a state by id. Ships are never added or removed in a war, so the index is made once per state. */
const indexes = new WeakMap<ShipState[], Map<string, ShipState>>()

export function shipsById(state: SimState): Map<string, ShipState> {
  let index = indexes.get(state.ships)
  if (!index) {
    index = new Map(state.ships.map(ship => [ship.id, ship]))
    indexes.set(state.ships, index)
  }
  return index
}

/** The speed a task force can make: its slowest ship's. Undefined for one with no ships of known class. */
export function maxSpeedKnots(data: GameData, taskForce: TaskForce): number | undefined {
  let slowest: number | undefined
  for (const id of taskForce.shipIds) {
    const shipClass = classOf(data, id)
    if (shipClass) slowest = Math.min(slowest ?? Infinity, shipClass.machinery.maxSpeedKnots)
  }
  return slowest
}

/** Whether a task force is making way: it has somewhere to go, a speed, and fuel in every ship. */
export function isUnderWay(taskForce: TaskForce): boolean {
  return taskForce.route.length > 0 && taskForce.speedKnots > 0 && !taskForce.outOfFuel
}

/**
 * An hour of fuel: every ship at sea burns for her task force's speed (or lying stopped), a task force with a dry
 * ship stops, and every ship in port fills her tanks.
 */
export function hourOfFuel(state: SimState, data: GameData): void {
  const ships = shipsById(state)
  for (const taskForce of state.taskForces) {
    const knots = isUnderWay(taskForce) ? taskForce.speedKnots : 0
    let dry = false
    for (const id of taskForce.shipIds) {
      const ship = ships.get(id)
      const shipClass = classOf(data, id)
      if (!ship || !shipClass) continue
      ship.fuelTons = Math.max(0, ship.fuelTons - burnTonsPerHour(shipClass, knots))
      if (ship.fuelTons <= 0) dry = true
    }
    if (dry && !taskForce.outOfFuel) tell(state, { side: taskForce.side, kind: 'outOfFuel', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position } })
    taskForce.outOfFuel = dry
  }
  for (const ship of state.ships) {
    if (ship.base === undefined) continue
    const shipClass = classOf(data, ship.id)
    if (shipClass) ship.fuelTons = Math.min(shipClass.fuel.tons, ship.fuelTons + PORT_FUELLING_TONS_PER_HOUR)
  }
}
