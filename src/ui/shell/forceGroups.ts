import type { ShipType } from '../../sim/data/schema.ts'
import type { TaskForceView } from '../../sim/view.ts'

/** The kinds the forces list sorts task forces into, in the order the list shows them. */
export type ForceGroup =
  | 'carrier'
  | 'surface'
  | 'convoy'
  | 'submarine'
  | 'trade'

/** The order the groups are listed in. */
export const FORCE_GROUP_ORDER: readonly ForceGroup[] = ['carrier', 'surface', 'convoy', 'submarine', 'trade']

/** One per line, in name order. */
export const FORCE_GROUP_LABELS: Record<ForceGroup, string> = {
  carrier: 'Carrier forces',
  convoy: 'Convoys and escorts',
  submarine: 'Submarines',
  surface: 'Surface forces',
  trade: 'Home trade',
}

/** Ships that make a force a carrier force: aircraft carriers of every size, not seaplane carriers. One per line, in name order. */
const CARRIERS: ReadonlySet<ShipType> = new Set<ShipType>([
  'escortCarrier',
  'fleetCarrier',
  'lightCarrier',
])

/** Ships that make a force a convoy: transports, cargo ships and tankers. One per line, in name order. */
const MERCHANTS: ReadonlySet<ShipType> = new Set<ShipType>([
  'cargoShip',
  'oiler',
  'transport',
])

/**
 * Which group a task force is listed under. A force that fits more than one goes to the first of these that it fits:
 * one with a carrier, one of submarines only, a voyage of the home
 * trade (`sim/logistics/trade.ts`), a convoy or one with merchant ships, and otherwise a surface force.
 */
export function forceGroup(taskForce: Pick<TaskForceView, 'convoy'> & { ships: readonly { type: ShipType }[] }): ForceGroup {
  const { ships } = taskForce
  if (ships.some(ship => CARRIERS.has(ship.type))) return 'carrier'
  if (ships.length > 0 && ships.every(ship => ship.type === 'submarine')) return 'submarine'
  if (taskForce.convoy?.trade !== undefined) return 'trade'
  if (taskForce.convoy !== undefined || ships.some(ship => MERCHANTS.has(ship.type))) return 'convoy'
  return 'surface'
}
