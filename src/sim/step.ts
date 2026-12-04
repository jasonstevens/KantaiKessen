import { DETECT_EVERY_SECONDS, detect } from './detect/contacts.ts'
import { tell } from './detect/messages.ts'
import { hourOfFuel } from './logistics/fuel.ts'
import type { SimState, World } from './state.ts'
import { moveTaskForce } from './unit/taskForce.ts'
import { updateShips } from './war/scenario.ts'

/** The theatre tick: task force movement and everything else that needn't be finer. */
export const THEATRE_TICK_SECONDS = 60

/** Advances the war by one theatre tick. */
export function tick(state: SimState, world: World): void {
  for (const taskForce of state.taskForces) {
    if (taskForce.outOfFuel || taskForce.route.length === 0) continue
    moveTaskForce(taskForce, THEATRE_TICK_SECONDS)
    if (taskForce.route.length === 0) tell(state, { side: taskForce.side, kind: 'taskForceArrived', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position } })
  }
  state.time += THEATRE_TICK_SECONDS
  if (state.time % DETECT_EVERY_SECONDS === 0) detect(state, world)
  if (state.time % 3600 === 0) {
    updateShips(state, world.data)
    hourOfFuel(state, world.data)
  }
}

/** Advances the war by a number of whole ticks. */
export function advance(state: SimState, world: World, ticks: number): void {
  for (let count = 0; count < ticks; count++) tick(state, world)
}
