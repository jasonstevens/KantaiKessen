import type { Navy, ShipType } from '../sim/data/schema.ts'
import type { Side } from '../sim/unit/taskForce.ts'

/** One per line, in name order. */
export const SHIP_TYPE_LABELS: Record<ShipType, { one: string; many: string }> = {
  battlecruiser: { one: 'Battlecruiser', many: 'Battlecruisers' },
  battleship: { one: 'Battleship', many: 'Battleships' },
  destroyer: { one: 'Destroyer', many: 'Destroyers' },
  escortCarrier: { one: 'Escort carrier', many: 'Escort carriers' },
  fleetCarrier: { one: 'Fleet carrier', many: 'Fleet carriers' },
  heavyCruiser: { one: 'Heavy cruiser', many: 'Heavy cruisers' },
  lightCarrier: { one: 'Light carrier', many: 'Light carriers' },
  lightCruiser: { one: 'Light cruiser', many: 'Light cruisers' },
}

/** The order ship types are listed in: the heaviest first. */
export const SHIP_TYPE_ORDER: readonly ShipType[] = [
  'fleetCarrier',
  'lightCarrier',
  'escortCarrier',
  'battleship',
  'battlecruiser',
  'heavyCruiser',
  'lightCruiser',
  'destroyer',
]

/** What goes before a ship's name. One per line, in name order. */
export const SHIP_PREFIXES: Record<Navy, string> = {
  australia: 'HMAS',
  britain: 'HMS',
  japan: '',
  netherlands: 'HNLMS',
  newZealand: 'HMNZS',
  unitedStates: 'USS',
}

export const SIDE_LABELS: Record<Side, string> = {
  allies: 'Allies',
  japan: 'Japan',
}
