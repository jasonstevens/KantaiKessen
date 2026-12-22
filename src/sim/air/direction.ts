import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import type { Position } from '../world/geometry.ts'
import type { Flight } from './types.ts'

/**
 * What a force or a base can do with its fighters by radar and radio (`doc/simulation/air.md`, "Fighter direction").
 * All of it is here, each a function of who is watching and the day, for the fighter direction to come to replace.
 */

/** A force or a base looking out for aircraft. */
export interface Watcher {
  side: Side
  position: Position
  /** How far its radar finds a single aircraft; 0 with none that can. */
  radarNmi: number
  taskForceId?: number
  taskForceName?: string
  baseId?: string
}

/**
 * The chance, at each five-minute check, that a section sent after a snooper in reach finds it and shoots it down.
 * Judgement, from Eastern Solomons: three shot down in a day by a patrol of 38 to 53 with radar, while Japan's contact
 * lasted hours. It gives a snooper in reach an hour, on average.
 */
const SNOOPER_CAUGHT = 0.08

/** The chance at a check that a patrol over a force shoots down a snooper in its reach: a section goes after it, whatever the patrol's size. */
export function snooperCaught(_state: SimState, _world: World, _watcher: Watcher, _patrol: Flight, _snooper: Flight): number {
  return SNOOPER_CAUGHT
}
