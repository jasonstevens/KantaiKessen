import { isDisabled } from '../combat/disabled.ts'
import type { GameData, ShipType } from '../data/schema.ts'
import { shipRecord } from '../data/ships.ts'
import { tell } from '../detect/messages.ts'
import type { SimState, World } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { routeLengthNmi } from '../world/pathfinding.ts'
import { BIG_SHIPS, BIG_SHIP_FUELLING_KNOTS, FUELLING_KNOTS, SMALL_SHIPS, fuelsUnderWay, nearestOilBase, oilerOf, spareOil } from './atSea.ts'
import { classOf, inTow, maxSpeedKnots, shipBurn, shipsById } from './fuel.ts'
import { proposeOil } from './rendezvous.ts'

/**
 * Whether a force has the fuel to get where it is going (`doc/simulation/logistics.md`, "Fuel at sea"): what each of
 * its ships burns on the way at a speed, against what she has, an oiler in company has to give and, at fuelling
 * speed, what its big ships can spare its small ones. The alert that a force is short, and the warning when an order
 * leaves it short, are worked out here.
 */

/** The slowest speed worth trying to make a passage at. */
const SLOWEST_KNOTS = 6

/** Whether every ship of a force can steam so far at a speed, on her own tanks and what can be passed to her on the way. */
export function canMake(state: SimState, data: GameData, taskForce: TaskForce, nmi: number, knots: number): boolean {
  if (nmi <= 0) return true
  if (knots <= 0) return false
  const ships = shipsById(state)
  const hours = nmi / knots
  let smallShort = 0
  let otherShort = 0
  let bigSpare = 0
  for (const id of taskForce.shipIds) {
    const ship = ships.get(id)
    const shipClass = classOf(data, id)
    if (!ship || ship.sunk || !shipClass || inTow(taskForce, id)) continue
    const need = shipBurn(data, taskForce, id, knots) * hours
    const has = ship.fuelTons + (ship.extraOilTons ?? 0)
    if (has < need) {
      if (SMALL_SHIPS.has(shipClass.type)) smallShort += need - has
      else otherShort += need - has
    } else if (BIG_SHIPS.has(shipClass.type)) bigSpare += Math.min(has - need, spareOil(ship, shipClass, knots, 0))
  }
  if (smallShort + otherShort <= 0) return true
  const navy = taskForce.shipIds.map(id => shipRecord(data, id)?.navy).find(each => each !== undefined)
  const underWay = navy !== undefined && fuelsUnderWay(navy, state.time)
  const oiler = oilerOf(state, data, taskForce)
  const cargo = oiler && underWay && knots <= FUELLING_KNOTS ? (taskForce.cargo?.oilTons ?? 0) : 0
  const big = underWay && knots <= BIG_SHIP_FUELLING_KNOTS ? bigSpare : 0
  return otherShort <= cargo && smallShort <= cargo - otherShort + big
}

/** The fastest whole speed at which a force can steam so far, its top speed down to six knots; undefined if none will do. */
export function fastestToMake(state: SimState, data: GameData, taskForce: TaskForce, nmi: number): number | undefined {
  const top = Math.floor(maxSpeedKnots(data, taskForce) ?? 0)
  for (let knots = top; knots >= SLOWEST_KNOTS; knots--) if (canMake(state, data, taskForce, nmi, knots)) return knots
  return undefined
}

/** The ship of a force that would run dry first at a speed, and how far she would get. */
export function shortestLegged(state: SimState, data: GameData, taskForce: TaskForce, knots: number): { shipId: string; nmi: number } | undefined {
  if (knots <= 0) return undefined
  const ships = shipsById(state)
  let worst: { shipId: string; nmi: number } | undefined
  for (const id of taskForce.shipIds) {
    const ship = ships.get(id)
    const burn = shipBurn(data, taskForce, id, knots)
    if (!ship || ship.sunk || burn <= 0) continue
    const nmi = ((ship.fuelTons + (ship.extraOilTons ?? 0)) / burn) * knots
    if (!worst || nmi < worst.nmi) worst = { shipId: id, nmi }
  }
  return worst
}

/** The nearest place a force could take on oil: one of its side's bases with oil, or one of its oiler forces at sea. */
export interface NearestOil {
  name: string
  nmi: number
  position: Position
  baseId?: string
  taskForceId?: number
}

/** A force at sea with an oiler and oil in her: one a force could meet. */
export function isOilerForce(state: SimState, data: GameData, taskForce: TaskForce): boolean {
  return oilerOf(state, data, taskForce) !== undefined && (taskForce.cargo?.oilTons ?? 0) >= 500 && !taskForce.outOfFuel
}

export function nearestOil(state: SimState, world: World, taskForce: TaskForce): NearestOil | undefined {
  const base = nearestOilBase(state, world, taskForce.side, taskForce.position)
  const record = base && world.data.bases[base.baseId]
  let best: NearestOil | undefined = base && record ? { name: record.name.replace(/ \(.*/, ''), nmi: base.nmi, position: { ...record.position }, baseId: base.baseId } : undefined
  for (const other of state.taskForces) {
    if (other === taskForce || other.side !== taskForce.side || !isOilerForce(state, world.data, other)) continue
    const nmi = distanceNmi(taskForce.position, other.position)
    if (!best || nmi < best.nmi) best = { name: other.name, nmi, position: { ...other.position }, taskForceId: other.id }
  }
  return best
}

/** Where a force is bound and how far, by its route; undefined with none. */
export function toGo(taskForce: TaskForce): { destination: Position; nmi: number } | undefined {
  const destination = taskForce.route.at(-1)
  return destination ? { destination, nmi: routeLengthNmi(taskForce.position, taskForce.route) } : undefined
}

/** What a force's fuel will do for it: how far it gets at its speed, whether it makes its destination, and if not how it could. */
export interface FuelOutlook {
  /** How far its shortest-legged ship can steam at its present speed, and which she is. */
  rangeNmi?: number
  shortShipId?: string
  /** Its destination's distance, and whether it gets there at its present speed. */
  toGoNmi?: number
  reaches?: boolean
  /** The fastest speed at which it would get there, where it can't at its present one; undefined if it can't at any. */
  fastestKnots?: number
  /** The nearest place to fuel, and whether it gets there at its present speed. */
  nearestOil?: NearestOil & { reaches: boolean }
}

export function fuelOutlook(state: SimState, world: World, taskForce: TaskForce): FuelOutlook {
  const data = world.data
  const knots = taskForce.speedKnots
  const short = shortestLegged(state, data, taskForce, knots)
  const going = toGo(taskForce)
  const outlook: FuelOutlook = { ...(short && { rangeNmi: short.nmi, shortShipId: short.shipId }) }
  if (going) {
    outlook.toGoNmi = going.nmi
    outlook.reaches = knots > 0 && canMake(state, data, taskForce, going.nmi, knots)
    if (!outlook.reaches) {
      const fastest = fastestToMake(state, data, taskForce, going.nmi)
      if (fastest !== undefined) outlook.fastestKnots = fastest
    }
  }
  if (!going || !outlook.reaches) {
    const oil = nearestOil(state, world, taskForce)
    if (oil) outlook.nearestOil = { ...oil, reaches: knots > 0 && canMake(state, data, taskForce, oil.nmi, knots) }
  }
  return outlook
}

const miles = (nmi: number): string => `${Math.round(nmi).toLocaleString('en-GB')}`

/** What an outlook says when a force can't make its destination: the sentence the alert and the orders' warning carry. */
export function describeShortfall(data: GameData, taskForce: TaskForce, outlook: FuelOutlook): string {
  const name = outlook.shortShipId ? shipRecord(data, outlook.shortShipId)?.name ?? 'A ship' : 'A ship'
  const parts: string[] = []
  if (outlook.toGoNmi !== undefined) {
    parts.push(`Not enough fuel to get there at ${taskForce.speedKnots} knots: ${name} would run dry after about ${miles(outlook.rangeNmi ?? 0)} of its ${miles(outlook.toGoNmi)} nautical miles.`)
    parts.push(outlook.fastestKnots !== undefined ? `It would make it at ${outlook.fastestKnots} knots.` : 'It can\'t make it at any speed without fuelling on the way.')
  } else parts.push(`Not enough fuel to reach oil at ${taskForce.speedKnots} knots: ${name} would run dry after about ${miles(outlook.rangeNmi ?? 0)} nautical miles.`)
  const oil = outlook.nearestOil
  parts.push(oil ? `Nearest place to fuel: ${oil.name}, ${miles(oil.nmi)} nautical miles${oil.reaches ? '' : ', beyond its reach at this speed'}.` : 'There is no oil within reach.')
  return parts.join(' ')
}

/** A warning for an order that leaves a force without the fuel to get where it is going; undefined where it has it. */
export function fuelWarning(state: SimState, world: World, taskForce: TaskForce): string | undefined {
  if (taskForce.route.length === 0 || taskForce.speedKnots <= 0) return undefined
  const outlook = fuelOutlook(state, world, taskForce)
  return outlook.reaches ? undefined : describeShortfall(world.data, taskForce, outlook)
}

/** A force lying idle is short of fuel once one of its ships is down to this share of her tanks: the forces list marks a ship low at the same. */
const LOW_TANKS = 0.25
/** Or once it couldn't go this many times the way to the nearest oil. */
const WAYS_TO_OIL = 2
/** The speed its way is reckoned at where it has none set. */
const IDLE_KNOTS = 12

/** The ship of a force with the smallest share of her tanks left, submarines apart. */
function lowestTanks(state: SimState, data: GameData, taskForce: TaskForce): { shipId: string; share: number } | undefined {
  let lowest: { shipId: string; share: number } | undefined
  const ships = shipsById(state)
  for (const id of taskForce.shipIds) {
    const ship = ships.get(id)
    if (!ship || ship.sunk) continue
    const tons = classOf(data, id)?.fuel.tons ?? 0
    const share = tons > 0 ? ship.fuelTons / tons : 1
    if (!lowest || share < lowest.share) lowest = { shipId: ship.id, share }
  }
  return lowest
}

/** What a force lying idle and short of fuel is said to have left, and where it could fuel. */
function describeIdle(data: GameData, lowest: { shipId: string; share: number }, outlook: FuelOutlook, knots: number): string {
  const name = shipRecord(data, lowest.shipId)?.name ?? 'A ship'
  const oil = outlook.nearestOil
  const range = outlook.rangeNmi === undefined ? '' : ` The force could go about ${miles(outlook.rangeNmi)} nautical miles at ${knots} knots.`
  return `Fuel is running low as it lies: ${name} has ${Math.round(lowest.share * 100)}% of hers.${range} ${oil ? `Nearest place to fuel: ${oil.name}, ${miles(oil.nmi)} nautical miles${oil.reaches ? '' : ', beyond its reach'}.` : 'There is no oil within reach.'}`
}

/**
 * Once an hour, a force that can't get where it is going on what it has at its present speed is reported short of fuel,
 * and so is one lying idle with a quarter of a ship's tanks left, or that couldn't go twice the way to the nearest oil,
 * whichever is first. Ships that can't steam are left out of it. It is told once, and again only after it has had the
 * fuel and lost it. The report carries the staff's proposal for oil, where it has one.
 */
export function hourOfFuelWatch(state: SimState, world: World): void {
  const data = world.data
  const ships = shipsById(state)
  const engaged = new Set(state.engagements.flatMap(engagement => engagement.taskForceIds))
  for (const taskForce of state.taskForces) {
    if (engaged.has(taskForce.id) || taskForce.awaitingOil) continue
    // A force of submarines has its patrol's own reckoning.
    if (taskForce.shipIds.every(id => (classOf(data, id)?.type as ShipType | undefined) === 'submarine')) continue
    // A ship that can't steam burns nothing getting anywhere: only those that can are reckoned.
    const disabled = new Set(taskForce.shipIds.filter(id => { const ship = ships.get(id); return ship !== undefined && isDisabled(world, ship) }))
    const able: TaskForce = disabled.size > 0 ? { ...taskForce, shipIds: taskForce.shipIds.filter(id => !disabled.has(id)) } : taskForce
    if (able.shipIds.length === 0) {
      delete taskForce.shortOfFuel
      continue
    }
    const going = toGo(taskForce)
    if (going && taskForce.speedKnots <= 0) continue
    const knots = taskForce.speedKnots > 0 ? taskForce.speedKnots : IDLE_KNOTS
    const lowest = going ? undefined : lowestTanks(state, data, able)
    let short: boolean
    if (going) short = !canMake(state, data, able, going.nmi, knots)
    else {
      const oil = nearestOil(state, world, taskForce)
      short = (lowest !== undefined && lowest.share <= LOW_TANKS) || (oil !== undefined && !canMake(state, data, able, oil.nmi * WAYS_TO_OIL, knots))
    }
    if (!short) {
      delete taskForce.shortOfFuel
      continue
    }
    if (taskForce.shortOfFuel) continue
    taskForce.shortOfFuel = true
    const outlook = fuelOutlook(state, world, { ...able, speedKnots: knots })
    const proposal = taskForce.side === state.human && !taskForce.staff ? proposeOil(state, world, taskForce) : undefined
    tell(state, { side: taskForce.side, kind: 'shortOfFuel', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position }, detail: lowest ? describeIdle(data, lowest, outlook, knots) : describeShortfall(data, taskForce, outlook), ...(proposal && { proposal }) })
  }
}
