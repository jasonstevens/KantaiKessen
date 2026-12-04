import type { SimState, World } from './state.ts'
import { MAX_SPEED_KNOTS, type Side, type TaskForce } from './unit/taskForce.ts'
import type { Position } from './world/geometry.ts'
import { isLand } from './world/landMask.ts'
import { findRoute } from './world/pathfinding.ts'

/**
 * Every order a player or the AI can give. One member per line, in name order: each feature adds its own
 * (see CLAUDE.md, "Lists that grow").
 */
export type Command =
  | { type: 'AddTaskForce'; side: Side; name: string; position: Position }
  | { type: 'ClearRoute'; taskForceId: number }
  | { type: 'SetRoute'; taskForceId: number; destination: Position }
  | { type: 'SetSpeed'; taskForceId: number; knots: number }

export type CommandResult = { ok: true } | { ok: false; reason: string }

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

function apply(state: SimState, world: World, side: Side, command: Command): CommandResult {
  switch (command.type) {
    case 'AddTaskForce': {
      if (command.side !== side) return refuse('A side can only add its own task forces.')
      if (isLand(world.mask, command.position.lat, command.position.lon)) return refuse('That position is on land.')
      state.taskForces.push({
        id: state.nextId++,
        side,
        name: command.name,
        position: { ...command.position },
        heading: 0,
        speedKnots: 15,
        shipIds: [],
        route: [],
      })
      return { ok: true }
    }
    case 'ClearRoute': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      taskForce.route = []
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
      if (!(command.knots >= 0 && command.knots <= MAX_SPEED_KNOTS)) return refuse('That speed is out of range.')
      taskForce.speedKnots = command.knots
      return { ok: true }
    }
  }
}
