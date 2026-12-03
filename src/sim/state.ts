import type { SimTime } from './core/clock.ts'
import type { RandomState } from './core/random.ts'
import type { Command } from './command.ts'
import type { TaskForce } from './unit/taskForce.ts'
import type { LandMask } from './world/landMask.ts'

/** Raised whenever the shape of the state changes; a save from another format is refused, not converted. */
export const STATE_FORMAT = 1

/** A command as it was applied, so a war can be replayed from its seed and this log. */
export interface LoggedCommand {
  time: SimTime
  command: Command
}

/** The whole truth of a war. Plain data only, so it can be saved and restored as it is. */
export interface SimState {
  format: number
  seed: number
  /** When the war began, which names its scenario. */
  startTime: SimTime
  time: SimTime
  nextId: number
  random: RandomState
  taskForces: TaskForce[]
  log: LoggedCommand[]
}

/** What the simulation reads but never changes, and so is not part of a save. */
export interface World {
  mask: LandMask
}

/** A new war with nothing in it yet. */
export function createState(seed: number, startTime: SimTime): SimState {
  return { format: STATE_FORMAT, seed, startTime, time: startTime, nextId: 1, random: {}, taskForces: [], log: [] }
}
