import { hourOfFuel } from './logistics/fuel.ts'
import type { SimState, World } from './state.ts'
import { moveTaskForce } from './unit/taskForce.ts'
import { updateShips } from './war/scenario.ts'

/** The theatre tick: task force movement and everything else that needn't be finer. */
export const THEATRE_TICK_SECONDS = 60

/** Advances the war by one theatre tick. */
export function tick(state: SimState, world: World): void {
  for (const taskForce of state.taskForces) if (!taskForce.outOfFuel) moveTaskForce(taskForce, THEATRE_TICK_SECONDS)
  state.time += THEATRE_TICK_SECONDS
  if (state.time % 3600 === 0) {
    updateShips(state, world.data)
    hourOfFuel(state, world.data)
  }
}

/** Advances the war by a number of whole ticks. */
export function advance(state: SimState, world: World, ticks: number): void {
  for (let count = 0; count < ticks; count++) tick(state, world)
}
