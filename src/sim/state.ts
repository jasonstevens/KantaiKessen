import type { SimTime } from './core/clock.ts'
import type { RandomState } from './core/random.ts'
import type { Command } from './command.ts'
import type { GameData } from './data/schema.ts'
import type { Contact } from './detect/contacts.ts'
import type { Message } from './detect/messages.ts'
import type { Side, TaskForce } from './unit/taskForce.ts'
import type { LandMask } from './world/landMask.ts'

/** Raised whenever the shape of the state changes; a save from another format is refused, not converted. */
export const STATE_FORMAT = 4

/** A command as it was applied, so a war can be replayed from its seed and this log. */
export interface LoggedCommand {
  time: SimTime
  command: Command
}

/**
 * A ship in the war, by its id in the data. It is in a task force, or at a base (able to sail unless laid up), or
 * still outside the theatre.
 */
export interface ShipState {
  id: string
  side: Side
  /** The fuel in her tanks, in tons. */
  fuelTons: number
  taskForceId?: number
  base?: string
  /** Unable to sail until this time, and why. */
  laidUp?: { until: SimTime; why: string }
  /** Outside the theatre: where, and when and where it joins, if it does. */
  elsewhere?: { where: string; arrives?: { time: SimTime; base: string } }
}

/** A base as the war has it: who holds it now. */
export interface BaseState {
  id: string
  side: Side
}

/** The whole truth of a war. Plain data only, so it can be saved and restored as it is. */
export interface SimState {
  format: number
  seed: number
  /** The scenario the war opened from, where it opened from one. */
  scenario?: string
  startTime: SimTime
  time: SimTime
  nextId: number
  random: RandomState
  taskForces: TaskForce[]
  ships: ShipState[]
  bases: BaseState[]
  /** What each side knows of the other's task forces. */
  contacts: Contact[]
  /** What each side has been told, the oldest first. */
  messages: Message[]
  log: LoggedCommand[]
}

/** What the simulation reads but never changes, and so is not part of a save. */
export interface World {
  mask: LandMask
  data: GameData
}

/** A new war with nothing in it yet. */
export function createState(seed: number, startTime: SimTime): SimState {
  return { format: STATE_FORMAT, seed, startTime, time: startTime, nextId: 1, random: {}, taskForces: [], ships: [], bases: [], contacts: [], messages: [], log: [] }
}
