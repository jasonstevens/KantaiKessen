import type { ShipClass, ShipType } from '../data/schema.ts'
import { shipRecord } from '../data/ships.ts'
import { tell } from '../detect/messages.ts'
import type { ShipState, SimState, World } from '../state.ts'
import type { DryShipChoice, DryShipDecision, TaskForce } from '../unit/taskForce.ts'
import { BIG_SHIPS, BIG_SHIP_FUELLING_KNOTS, FUELLING_KNOTS, SMALL_SHIPS, fuelsUnderWay, nearestOilBase, oilerOf, spareOil, speedNow } from './atSea.ts'
import { divideWork, newTaskForce } from './convoy.ts'
import { TOW_KNOTS, burnTonsPerHour, classOf, inTow, isDry, maxSpeedKnots, shipBurn, shipsById } from './fuel.ts'
import { splitCargo } from './supply.ts'
import { toGo } from './reach.ts'

/**
 * A ship running dry no longer stops her whole force (`doc/simulation/logistics.md`, "Fuel at sea"). Hours before
 * her tanks are empty her side is asked what to do with her: leave her with an escort to wait for an oiler, take her
 * in tow by a larger ship of the force at towing speed, or, where a larger ship or an oiler in company could fuel her,
 * slow to the speed it can. Unanswered by the deadline, the staff leaves her with an escort; a side's staff makes the
 * same choice at once for the forces it runs. No ship is scuttled for want of fuel.
 */

/** The question is put when a ship has this many hours of fuel left at her force's speed. */
export const DRY_WARNING_HOURS = 12
/** And waits this long for an answer. */
export const DECISION_SECONDS = 4 * 3600
/** A ship in tow is cast off once she has this share of her tanks again. */
const CAST_OFF_SHARE = 0.25
/** A ship tows another only if she is at least this much heavier, and has this share of her tanks. */
const TOWER_HEAVIER = 1.5
const TOWER_FUEL_SHARE = 0.3

/** The ships that never stop to be asked about: a force all of submarines keeps the old rule (`fuel.ts`). */
const NOT_ASKED: ReadonlySet<ShipType> = new Set(['submarine'])

function hoursLeft(world: World, taskForce: TaskForce, ship: ShipState, knots: number): number {
  const burn = shipBurn(world.data, taskForce, ship.id, knots)
  return burn <= 0 ? Infinity : ship.fuelTons / burn
}

/** The ship of a force that would tow one of its ships: the heaviest that is well heavier than she, not in tow or towing, with fuel. */
function towerFor(state: SimState, world: World, taskForce: TaskForce, shipId: string): string | undefined {
  const ships = shipsById(state)
  const towed = classOf(world.data, shipId)
  if (!towed) return undefined
  let best: { id: string; tons: number } | undefined
  for (const id of taskForce.shipIds) {
    const ship = ships.get(id)
    const shipClass = classOf(world.data, id)
    if (id === shipId || !ship || ship.sunk || !shipClass || inTow(taskForce, id) || taskForce.tows?.some(tow => tow.byId === id)) continue
    if (shipClass.displacement.fullLoadTons < towed.displacement.fullLoadTons * TOWER_HEAVIER || ship.fuelTons < shipClass.fuel.tons * TOWER_FUEL_SHARE) continue
    if (!best || shipClass.displacement.fullLoadTons > best.tons) best = { id, tons: shipClass.displacement.fullLoadTons }
  }
  return best?.id
}

/** Where oil for a ship could come from in her own force, and the speed it would need: an oiler, or a big ship with oil to spare. */
function fuelFor(state: SimState, world: World, taskForce: TaskForce, shipClass: ShipClass): { fromId: string; knots: number } | undefined {
  const data = world.data
  const oiler = oilerOf(state, data, taskForce)
  if (oiler) return fuelsUnderWay(oiler.shipClass.navy, state.time) ? { fromId: oiler.id, knots: FUELLING_KNOTS } : undefined
  if (!SMALL_SHIPS.has(shipClass.type) || !fuelsUnderWay(shipClass.navy, state.time)) return undefined
  const ships = shipsById(state)
  const home = nearestOilBase(state, world, taskForce.side, taskForce.position)?.nmi ?? Infinity
  let best: { id: string; spare: number } | undefined
  for (const id of taskForce.shipIds) {
    const ship = ships.get(id)
    const big = classOf(data, id)
    if (!ship || ship.sunk || !big || !BIG_SHIPS.has(big.type) || inTow(taskForce, id)) continue
    const spare = spareOil(ship, big, BIG_SHIP_FUELLING_KNOTS, home)
    if (spare > 50 && (!best || spare > best.spare)) best = { id, spare }
  }
  return best && { fromId: best.id, knots: BIG_SHIP_FUELLING_KNOTS }
}

/** The ship that would stay with one left behind: the small warship of the force with the most fuel. */
function escortFor(state: SimState, world: World, taskForce: TaskForce, shipId: string): string | undefined {
  const ships = shipsById(state)
  let best: { id: string; tons: number } | undefined
  for (const id of taskForce.shipIds) {
    const ship = ships.get(id)
    const shipClass = classOf(world.data, id)
    if (id === shipId || !ship || ship.sunk || !shipClass || !SMALL_SHIPS.has(shipClass.type) || inTow(taskForce, id)) continue
    if (!best || ship.fuelTons > best.tons) best = { id, tons: ship.fuelTons }
  }
  return best?.id
}

/** Whether a tow would get the force to where it is going, or failing that to the nearest oil, on the tower's fuel. */
function towReaches(state: SimState, world: World, taskForce: TaskForce, towerId: string, shipId: string): boolean {
  const tower = shipsById(state).get(towerId)
  const towerClass = classOf(world.data, towerId)
  const towed = classOf(world.data, shipId)
  if (!tower || !towerClass || !towed) return false
  const going = toGo(taskForce)?.nmi
  const oil = nearestOilBase(state, world, taskForce.side, taskForce.position)?.nmi
  const nmi = Math.min(going ?? Infinity, oil ?? Infinity)
  if (!Number.isFinite(nmi)) return false
  const burn = burnTonsPerHour(towerClass, TOW_KNOTS) * (1 + (towed.displacement.fullLoadTons / towerClass.displacement.fullLoadTons) ** (2 / 3))
  return (tower.fuelTons / burn) * TOW_KNOTS >= nmi * 1.1
}

/** The decision for a ship running dry, with what is open: who would tow her, who would fuel her, who would stay. */
function decisionFor(state: SimState, world: World, taskForce: TaskForce, ship: ShipState, hours: number): DryShipDecision {
  const shipClass = classOf(world.data, ship.id) as ShipClass
  const towerId = towerFor(state, world, taskForce, ship.id)
  const fuel = fuelFor(state, world, taskForce, shipClass)
  const escortId = escortFor(state, world, taskForce, ship.id)
  return {
    id: state.nextId++,
    shipId: ship.id,
    hoursLeft: Math.max(0, Math.floor(hours)),
    raised: state.time,
    deadline: state.time + DECISION_SECONDS,
    ...(towerId && { towerId, towKnots: TOW_KNOTS }),
    ...(fuel && taskForce.speedKnots > fuel.knots && { fuelFromId: fuel.fromId, fuelKnots: fuel.knots }),
    ...(escortId && { escortId }),
  }
}

/** What a side's staff chooses: slow to fuel her where it can; tow her where the tow gets there; else leave her. */
function staffChoice(state: SimState, world: World, taskForce: TaskForce, decision: DryShipDecision): DryShipChoice {
  if (decision.fuelFromId) return 'fuel'
  if (decision.towerId && towReaches(state, world, taskForce, decision.towerId, decision.shipId)) return 'tow'
  return 'leave'
}

/** Carries out a choice for a ship running dry. Returns why it can't be done, if it can't. */
export function decideDryShip(state: SimState, world: World, taskForce: TaskForce, choice: DryShipChoice): string | undefined {
  const decision = taskForce.dryShip
  if (!decision) return 'There is no decision waiting.'
  const data = world.data
  const name = shipRecord(data, decision.shipId)?.name ?? 'She'
  // The force may have been divided, or a ship lost, since the question was put: it is dropped, and put afresh if need be.
  const here = (id: string): boolean => taskForce.shipIds.includes(id) && !shipsById(state).get(id)?.sunk
  const other = choice === 'tow' ? decision.towerId : choice === 'fuel' ? decision.fuelFromId : undefined
  if (!here(decision.shipId) || (other !== undefined && !here(other))) {
    delete taskForce.dryShip
    return here(decision.shipId) ? `${shipRecord(data, other ?? '')?.name ?? 'The other ship'} is no longer with ${taskForce.name}.` : `${name} is no longer with ${taskForce.name}.`
  }
  if (choice === 'fuel') {
    if (!decision.fuelFromId || decision.fuelKnots === undefined) return 'Nothing in company can fuel her.'
    taskForce.slowedToFuel ??= { speedKnots: taskForce.speedKnots }
    taskForce.speedKnots = Math.min(taskForce.speedKnots, decision.fuelKnots)
  } else if (choice === 'tow') {
    if (!decision.towerId) return 'No ship of the force can tow her.'
    ;(taskForce.tows ??= []).push({ shipId: decision.shipId, byId: decision.towerId, speedKnots: taskForce.speedKnots })
    taskForce.speedKnots = Math.min(taskForce.speedKnots, TOW_KNOTS)
  } else {
    const ships = shipsById(state)
    const leaving = [decision.shipId, ...(decision.escortId && taskForce.shipIds.includes(decision.escortId) ? [decision.escortId] : [])].flatMap(id => ships.get(id) ?? [])
    if (leaving.length < taskForce.shipIds.length) {
      taskForce.shipIds = taskForce.shipIds.filter(id => !leaving.some(ship => ship.id === id))
      const behind = newTaskForce(state, world, taskForce.side, `${name}, waiting for oil`, taskForce.position, taskForce.heading, leaving)
      behind.speedKnots = Math.min(taskForce.speedKnots, maxSpeedKnots(data, behind) ?? taskForce.speedKnots)
      behind.awaitingOil = true
      if (taskForce.staff) behind.staff = true
      // Left by the game and not by an order of the player's: the staff may take them, where it runs the fleet.
      else if (behind.side === state.human) behind.opening = true
      splitCargo(state, data, taskForce, behind)
      divideWork(state, world, taskForce, behind)
    } else {
      // Nothing to leave her with: the force lies where it is for an oiler.
      taskForce.awaitingOil = true
      taskForce.route = []
    }
  }
  delete taskForce.dryShip
  return undefined
}

/**
 * Once an hour: tows that are done are cast off, a waiting decision past its deadline is taken by the staff, and a
 * ship with hours of fuel left at her force's speed has her side asked, or its staff decides.
 */
export function hourOfDryShips(state: SimState, world: World): void {
  const data = world.data
  const ships = shipsById(state)
  const engaged = new Set(state.engagements.flatMap(engagement => engagement.taskForceIds))
  for (const taskForce of [...state.taskForces]) {
    // Tows end when either ship is gone, or the one in tow has fuel again.
    if (taskForce.tows) {
      const before = taskForce.tows[0]?.speedKnots ?? taskForce.speedKnots
      taskForce.tows = taskForce.tows.filter(tow => {
        // One in tow because she can't steam is looked after with the disabled (`combat/disabled.ts`).
        if (tow.disabled) return true
        const towed = ships.get(tow.shipId)
        const shipClass = classOf(data, tow.shipId)
        return taskForce.shipIds.includes(tow.shipId) && taskForce.shipIds.includes(tow.byId) && !towed?.sunk && !ships.get(tow.byId)?.sunk && towed !== undefined && shipClass !== undefined && towed.fuelTons < shipClass.fuel.tons * CAST_OFF_SHARE
      })
      if (taskForce.tows.length === 0) {
        delete taskForce.tows
        taskForce.speedKnots = Math.min(before, maxSpeedKnots(data, taskForce) ?? before)
      }
    }
    // A force left to wait has what it waited for once none of its ships is dry.
    if (taskForce.awaitingOil && !isDry(state, taskForce) && taskForce.shipIds.every(id => (ships.get(id)?.fuelTons ?? 0) > (classOf(data, id)?.fuel.tons ?? 0) * 0.5)) delete taskForce.awaitingOil
    if (engaged.has(taskForce.id) || taskForce.awaitingOil || taskForce.disabled) continue
    const decision = taskForce.dryShip
    if (decision) {
      const ship = ships.get(decision.shipId)
      const shipClass = classOf(data, decision.shipId)
      if (!ship || ship.sunk || !taskForce.shipIds.includes(ship.id) || !shipClass || ship.fuelTons > shipClass.fuel.tons * 0.5) delete taskForce.dryShip
      else if (state.time >= decision.deadline) decideDryShip(state, world, taskForce, 'leave')
      continue
    }
    if (taskForce.shipIds.length < 2) continue
    const knots = speedNow(taskForce) > 0 ? taskForce.speedKnots : 0
    // The first ship of the force to run dry, if she will within the hours; none while she is being fuelled.
    let worst: { ship: ShipState; hours: number } | undefined
    for (const id of taskForce.shipIds) {
      const ship = ships.get(id)
      const shipClass = classOf(data, id)
      if (!ship || ship.sunk || !shipClass || NOT_ASKED.has(shipClass.type) || inTow(taskForce, id)) continue
      const hours = ship.fuelTons <= 0 ? 0 : knots > 0 ? hoursLeft(world, taskForce, ship, knots) : Infinity
      if (hours < DRY_WARNING_HOURS && (!worst || hours < worst.hours)) worst = { ship, hours }
    }
    if (!worst || (taskForce.fuelling?.tookTons ?? 0) > 0) continue
    const asked = decisionFor(state, world, taskForce, worst.ship, worst.hours)
    taskForce.dryShip = asked
    const name = shipRecord(data, worst.ship.id)?.name ?? 'A ship'
    if (taskForce.side !== state.human || taskForce.staff) {
      decideDryShip(state, world, taskForce, staffChoice(state, world, taskForce, asked))
      continue
    }
    tell(state, { side: taskForce.side, kind: 'shipRunningDry', taskForceId: taskForce.id, taskForceName: taskForce.name, shipId: worst.ship.id, position: { ...taskForce.position }, detail: worst.hours <= 0 ? `${name} is out of fuel.` : `${name} has about ${Math.max(1, Math.round(worst.hours))} hours of fuel left at ${taskForce.speedKnots} knots.` })
  }
}
