import type { SimTime } from '../core/clock.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { sunAltitude } from '../world/sky.ts'

/** The aircraft that may be sent on one look. */
export const LOOK_AIRCRAFT = { least: 1, most: 3 } as const
/** The sun is this high over a base an aircraft looks at (judgement): enough to count ships by. */
const LOOK_SUN_DEGREES = 8
const STEP_SECONDS = 600
const A_DAY = 24 * 3600

/**
 * When a look that takes so long to get to a base starts, so as to be there by day: now if it would be, and otherwise
 * the first time after that it would, which is first light there. A place with no such hour in the day is gone to at once.
 */
export function lookLeaves(time: SimTime, at: Position, seconds: number): SimTime {
  for (let waits = 0; waits <= A_DAY; waits += STEP_SECONDS) if (sunAltitude(time + waits + seconds, at) >= LOOK_SUN_DEGREES) return time + waits
  return time
}

/** How long an aircraft takes from its home to a base. */
export const flyingSeconds = (from: Position, to: Position, knots: number): number => (distanceNmi(from, to) / Math.max(1, knots)) * 3600
