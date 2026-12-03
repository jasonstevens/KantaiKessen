import type { SimTime } from './core/clock.ts'
import type { SimState } from './state.ts'
import type { Side, TaskForce } from './unit/taskForce.ts'

/** What one side may see of the war. The interface and the AI get this, never the state. */
export interface SideView {
  side: Side
  startTime: SimTime
  time: SimTime
  taskForces: TaskForce[]
}

/** Builds a side's view: its own forces. Contacts on the enemy's join it with detection. */
export function buildView(state: SimState, side: Side): SideView {
  return {
    side,
    startTime: state.startTime,
    time: state.time,
    taskForces: state.taskForces.filter(taskForce => taskForce.side === side).map(taskForce => ({
      ...taskForce,
      position: { ...taskForce.position },
      route: taskForce.route.map(waypoint => ({ ...waypoint })),
    })),
  }
}
