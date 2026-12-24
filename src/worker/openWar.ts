import { applyCommand } from '../sim/command.ts'
import type { SimState, World } from '../sim/state.ts'
import type { Side } from '../sim/unit/taskForce.ts'
import { createWar } from '../sim/war/scenario.ts'

/** A war as the player asked for it: the side chosen, and, where the fleet was left to the staff, "Fleet operations" on from the first minute. */
export function openWar(world: World, { scenario, seed, side, whatIfs, staffFleet }: { scenario: string; seed: number; side: Side; whatIfs: string[]; staffFleet?: boolean }): SimState {
  const state = createWar(world, scenario, seed, whatIfs)
  state.human = side
  if (staffFleet) applyCommand(state, world, side, { type: 'SetStaff', what: 'operations', on: true })
  return state
}
