import type { ShipType } from '../data/schema.ts'
import type { Estimate } from './messages.ts'

/** What makes a sighting or a loss one to stop for (`worker/alerts.ts`): Claude's calls, approved by the user on 24 December 2026. */

/** Carriers, battleships and battlecruisers: one of them makes any force large, and a hit on one is news of its own. */
export const CAPITAL_TYPES: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship', 'escortCarrier', 'fleetCarrier', 'lightCarrier'])

/** Cruisers and larger: the loss or crippling of one is news of its own. */
export const LARGE_TYPES: ReadonlySet<ShipType> = new Set([...CAPITAL_TYPES, 'heavyCruiser', 'lightCruiser'])

/** A force of this many ships is large whatever they are, unless they are all submarines. */
const MANY_SHIPS = 4

/** Whether a force is large as it has been made out. */
export function isLargeForce(estimate: Estimate): boolean {
  const types = Object.entries(estimate.types ?? {}).filter(([, count]) => count > 0) as [ShipType, number][]
  if (types.some(([type]) => CAPITAL_TYPES.has(type))) return true
  return estimate.count >= MANY_SHIPS && !(types.length > 0 && types.every(([type]) => type === 'submarine'))
}
