import { classOf, maxSpeedKnots, shipsById } from './logistics/fuel.ts'
import type { ShipState, SimState, World } from './state.ts'
import { MAX_SPEED_KNOTS, type Side, type TaskForce } from './unit/taskForce.ts'
import { type Position, distanceNmi } from './world/geometry.ts'
import { findRoute } from './world/pathfinding.ts'

/**
 * Every order a player or the AI can give. One member per line, in name order: each feature adds its own
 * (see CLAUDE.md, "Lists that grow").
 */
export type Command =
  | { type: 'ClearRoute'; taskForceId: number }
  | { type: 'DetachShips'; taskForceId: number; shipIds: string[]; name: string }
  | { type: 'EnterPort'; taskForceId: number; base: string }
  | { type: 'FormTaskForce'; base: string; shipIds: string[]; name: string }
  | { type: 'JoinTaskForce'; taskForceId: number; intoId: number }
  | { type: 'SetRoute'; taskForceId: number; destination: Position }
  | { type: 'SetSpeed'; taskForceId: number; knots: number }

export type CommandResult = { ok: true } | { ok: false; reason: string }

/** A task force enters a port, or joins another task force, from no further off than this. */
export const ALONGSIDE_NMI = 3

/** The speed a task force is given when it forms, unless its slowest ship can't make it. */
const FORMING_SPEED_KNOTS = 15

function refuse(reason: string): CommandResult {
  return { ok: false, reason }
}

function findTaskForce(state: SimState, side: Side, id: number): TaskForce | undefined {
  return state.taskForces.find(taskForce => taskForce.id === id && taskForce.side === side)
}

/**
 * Applies one side's command to the state, or refuses it with a reason. A side can only command its own forces.
 * Applied commands are logged.
 */
export function applyCommand(state: SimState, world: World, side: Side, command: Command): CommandResult {
  const result = apply(state, world, side, command)
  if (result.ok) state.log.push({ time: state.time, command })
  return result
}

function newTaskForce(state: SimState, world: World, side: Side, name: string, position: Position, heading: number, ships: ShipState[]): TaskForce {
  const taskForce: TaskForce = {
    id: state.nextId++,
    side,
    name,
    position: { ...position },
    heading,
    speedKnots: FORMING_SPEED_KNOTS,
    shipIds: ships.map(ship => ship.id),
    outOfFuel: ships.some(ship => ship.fuelTons <= 0),
    route: [],
  }
  taskForce.speedKnots = Math.min(taskForce.speedKnots, maxSpeedKnots(world.data, taskForce) ?? taskForce.speedKnots)
  for (const ship of ships) {
    delete ship.base
    ship.taskForceId = taskForce.id
  }
  state.taskForces.push(taskForce)
  return taskForce
}

/** The ships named, if each is one of the side's and there is at least one, none twice. */
function namedShips(state: SimState, side: Side, ids: readonly string[]): ShipState[] | undefined {
  if (ids.length === 0 || new Set(ids).size !== ids.length) return undefined
  const index = shipsById(state)
  const ships: ShipState[] = []
  for (const id of ids) {
    const ship = index.get(id)
    if (!ship || ship.side !== side) return undefined
    ships.push(ship)
  }
  return ships
}

function apply(state: SimState, world: World, side: Side, command: Command): CommandResult {
  switch (command.type) {
    case 'ClearRoute': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      taskForce.route = []
      return { ok: true }
    }
    case 'DetachShips': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      if (command.name.trim() === '') return refuse('A task force needs a name.')
      const ships = namedShips(state, side, command.shipIds)
      if (!ships || ships.some(ship => ship.taskForceId !== taskForce.id)) return refuse('Those ships are not all in that task force.')
      if (ships.length === taskForce.shipIds.length) return refuse('Detaching every ship would leave no task force behind.')
      taskForce.shipIds = taskForce.shipIds.filter(id => !command.shipIds.includes(id))
      taskForce.outOfFuel = taskForce.shipIds.some(id => (shipsById(state).get(id)?.fuelTons ?? 1) <= 0)
      const detached = newTaskForce(state, world, side, command.name.trim(), taskForce.position, taskForce.heading, ships)
      detached.speedKnots = Math.min(taskForce.speedKnots, maxSpeedKnots(world.data, detached) ?? taskForce.speedKnots)
      return { ok: true }
    }
    case 'EnterPort': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      const base = world.data.bases[command.base]
      if (!base || !state.bases.some(held => held.id === command.base && held.side === side)) return refuse('That is not one of your bases.')
      if (distanceNmi(taskForce.position, base.position) > ALONGSIDE_NMI) return refuse(`The task force must be within ${ALONGSIDE_NMI} nautical miles of the base to enter port.`)
      const index = shipsById(state)
      for (const id of taskForce.shipIds) {
        const ship = index.get(id)
        if (!ship) continue
        delete ship.taskForceId
        ship.base = command.base
      }
      state.taskForces = state.taskForces.filter(other => other !== taskForce)
      return { ok: true }
    }
    case 'FormTaskForce': {
      const base = world.data.bases[command.base]
      if (!base || !state.bases.some(held => held.id === command.base && held.side === side)) return refuse('That is not one of your bases.')
      if (command.name.trim() === '') return refuse('A task force needs a name.')
      const ships = namedShips(state, side, command.shipIds)
      if (!ships || ships.some(ship => ship.base !== command.base)) return refuse('Those ships are not all at that base.')
      if (ships.some(ship => ship.laidUp)) return refuse('A ship that is laid up cannot sail.')
      if (ships.some(ship => !classOf(world.data, ship.id))) return refuse('Those ships are not all known.')
      newTaskForce(state, world, side, command.name.trim(), base.position, 0, ships)
      return { ok: true }
    }
    case 'JoinTaskForce': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      const into = findTaskForce(state, side, command.intoId)
      if (!taskForce || !into || taskForce === into) return refuse('No such task force.')
      if (distanceNmi(taskForce.position, into.position) > ALONGSIDE_NMI) return refuse(`The task forces must be within ${ALONGSIDE_NMI} nautical miles of each other to join.`)
      const index = shipsById(state)
      for (const id of taskForce.shipIds) {
        const ship = index.get(id)
        if (ship) ship.taskForceId = into.id
      }
      into.shipIds.push(...taskForce.shipIds)
      into.outOfFuel = into.outOfFuel || taskForce.outOfFuel
      into.speedKnots = Math.min(into.speedKnots, maxSpeedKnots(world.data, into) ?? into.speedKnots)
      state.taskForces = state.taskForces.filter(other => other !== taskForce)
      return { ok: true }
    }
    case 'SetRoute': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      const route = findRoute(world.mask, taskForce.position, command.destination)
      if (!route) return refuse('There is no way there by sea.')
      taskForce.route = route
      return { ok: true }
    }
    case 'SetSpeed': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      const fastest = maxSpeedKnots(world.data, taskForce) ?? MAX_SPEED_KNOTS
      if (!(command.knots >= 0 && command.knots <= fastest)) return refuse(`That speed is out of range: its slowest ship makes ${fastest} knots.`)
      taskForce.speedKnots = command.knots
      return { ok: true }
    }
  }
}
