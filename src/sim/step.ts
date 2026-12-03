import type { SimState, World } from './state.ts'
import { moveTaskForce } from './unit/taskForce.ts'

/** The theatre tick: task force movement and everything else that needn't be finer. */
export const THEATRE_TICK_SECONDS = 60

/** Advances the war by one theatre tick. */
export function tick(state: SimState, _world: World): void {
  for (const taskForce of state.taskForces) moveTaskForce(taskForce, THEATRE_TICK_SECONDS)
  state.time += THEATRE_TICK_SECONDS
}

/** Advances the war by a number of whole ticks. */
export function advance(state: SimState, world: World, ticks: number): void {
  for (let count = 0; count < ticks; count++) tick(state, world)
}
