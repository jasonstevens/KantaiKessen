import { speedMade } from '../air/advance.ts'
import { shipRecord } from '../data/ships.ts'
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
  const record = shipRecord(data, shipId)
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

/** The speed a task force is making through the water: into the wind for its carriers, clear of the enemy, along its route, or none while it lies stopped. */
export function knotsMade(taskForce: TaskForce): number {
  if (taskForce.intoWind && !taskForce.outOfFuel) return taskForce.intoWind.speedKnots
  if (taskForce.keepingClear && !taskForce.outOfFuel) return taskForce.keepingClear.speedKnots
  return isUnderWay(taskForce) ? taskForce.speedKnots : 0
}

/**
 * Towing. A destroyer was towed at 8 to 10 knots by a cruiser or battleship in the record's cases (`doc/simulation/logistics.md`,
 * "Fuel at sea"); a force with a ship in tow makes no more than this.
 */
export const TOW_KNOTS = 8
/**
 * What a tow costs the ship towing: she burns as if driving her own hull and the tow's, the extra in proportion to
 * the tow's wetted hull, taken as her full-load displacement to the two-thirds power against the tower's. Worked
 * out (the builder's call), not from a source.
 */
export function towLoad(tower: ShipClass, towed: ShipClass): number {
  return (towed.displacement.fullLoadTons / tower.displacement.fullLoadTons) ** (2 / 3)
}

/** The most a force with ships in tow can make: less where a disabled ship heavier than her tower is one of them. */
export function towingKnots(taskForce: TaskForce): number {
  return (taskForce.tows ?? []).reduce((knots, tow) => (tow.disabled ? Math.min(knots, tow.speedKnots) : knots), TOW_KNOTS)
}

/** Whether a ship of a force is in tow. */
export function inTow(taskForce: TaskForce, shipId: string): boolean {
  return taskForce.tows?.some(tow => tow.shipId === shipId) ?? false
}

/** A submerged force's speed over the ground: what its slowest boat's battery gives. */
export function submergedKnots(data: GameData, taskForce: TaskForce): number {
  let knots = Infinity
  for (const id of taskForce.shipIds) knots = Math.min(knots, classOf(data, id)?.submerged?.atKnots ?? 3)
  return Math.min(knots, taskForce.speedKnots)
}

/** The tons a ship of a force burns in an hour at a speed: none for a ship in tow, and more for one towing. */
export function shipBurn(data: GameData, taskForce: TaskForce, shipId: string, knots: number): number {
  const shipClass = classOf(data, shipId)
  if (!shipClass || inTow(taskForce, shipId)) return 0
  let burn = burnTonsPerHour(shipClass, knots)
  for (const tow of taskForce.tows ?? []) {
    const towed = tow.byId === shipId ? classOf(data, tow.shipId) : undefined
    if (towed) burn *= 1 + towLoad(shipClass, towed)
  }
  return burn
}

/**
 * How far a force can steam at a speed on what its ships have in their tanks: its shortest-legged ship's range, not
 * counting a ship in tow. Undefined at no speed or with no ship of known class.
 */
export function forceRangeNmi(state: SimState, data: GameData, taskForce: TaskForce, knots: number): number | undefined {
  if (knots <= 0) return undefined
  const ships = shipsById(state)
  let range: number | undefined
  for (const id of taskForce.shipIds) {
    const ship = ships.get(id)
    const burn = shipBurn(data, taskForce, id, knots)
    if (!ship || ship.sunk || burn <= 0) continue
    range = Math.min(range ?? Infinity, (ship.fuelTons / burn) * knots)
  }
  return range
}

/** Whether a force can't make way: a ship of it is dry and not in tow. */
export function isDry(state: SimState, taskForce: TaskForce): boolean {
  const ships = shipsById(state)
  return taskForce.shipIds.some(id => !inTow(taskForce, id) && (ships.get(id)?.fuelTons ?? 1) <= 0)
}

/**
 * An hour of fuel: every ship at sea burns for her task force's speed (or lying stopped), a ship towing burns for
 * her tow too, and a task force with a dry ship not in tow stops.
 */
export function hourOfFuel(state: SimState, data: GameData): void {
  const ships = shipsById(state)
  for (const taskForce of state.taskForces) {
    // Nobody is aboard a hulk left adrift to burn her oil, or to say it is gone.
    if (taskForce.disabled?.left !== undefined) continue
    if (taskForce.tows) taskForce.speedKnots = Math.min(taskForce.speedKnots, towingKnots(taskForce))
    // A boat under water runs on her battery: she burns the oil that charges it again, taken as what the speed she makes would cost.
    const knots = taskForce.approach ? taskForce.speedKnots : taskForce.submerged && isUnderWay(taskForce) ? submergedKnots(data, taskForce) : speedMade(state, data, taskForce)
    for (const id of taskForce.shipIds) {
      const ship = ships.get(id)
      if (ship) ship.fuelTons = Math.max(0, ship.fuelTons - shipBurn(data, taskForce, id, knots))
    }
    const dry = isDry(state, taskForce)
    if (dry && !taskForce.outOfFuel) tell(state, { side: taskForce.side, kind: 'outOfFuel', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position } })
    taskForce.outOfFuel = dry
  }
}
