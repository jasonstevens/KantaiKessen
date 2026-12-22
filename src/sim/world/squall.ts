import type { SimTime } from '../core/clock.ts'
import type { SimState } from '../state.ts'
import type { Position } from './geometry.ts'
import { type CloudKind, weatherAt } from './weather.ts'

/**
 * Rain squalls (`doc/simulation/air.md`, "Finding the target"): showers a few miles across under broken cloud, too small
 * for the weather's own fields, that hide a force from aircraft overhead. Task Force 17 had visibility "reduced to less
 * than a mile by several rain squalls" on 7 May 1942, a Japanese carrier made for one on the 8th, and "several small
 * rain squalls passed over" at Santa Cruz on a day of low scattered cloud (the Narratives; Hornet's damage report).
 */

/** How far a force under a squall is seen from the air, in nautical miles: less than a mile. */
export const SQUALL_SIGHT_NMI = 1
/** A squall's size, in degrees, and how long it lasts over a place: judgement, UNSURE. */
const ACROSS_DEGREES = 0.15
const LASTS_SECONDS = 1800
/** The share of the sea under a squall where the sky is wholly covered by a kind of cloud, less in proportion where it is not: judgement, UNSURE. */
const SHARE: Partial<Record<CloudKind, number>> = { convective: 0.3, cumulus: 0.15, frontal: 0.3, showers: 0.3 }

/** A figure from 0 to 1 for a patch of sea and a half hour, the same however often it is asked. */
function patch(seed: number, x: number, y: number, when: number): number {
  let hash = seed ^ 0x9e3779b9
  for (const part of [x, y, when]) {
    hash = Math.imul(hash ^ part, 0x85ebca6b)
    hash ^= hash >>> 13
    hash = Math.imul(hash, 0xc2b2ae35)
    hash ^= hash >>> 16
  }
  return (hash >>> 0) / 4294967296
}

/** Whether a rain squall lies over a place. */
export function squallOver(state: Pick<SimState, 'seed'>, time: SimTime, at: Position): boolean {
  const weather = weatherAt(state.seed, time, at)
  const share = (SHARE[weather.kind] ?? 0) * weather.cloud
  return share > 0 && patch(state.seed, Math.floor(at.lon / ACROSS_DEGREES), Math.floor(at.lat / ACROSS_DEGREES), Math.floor(time / LASTS_SECONDS)) < share
}
