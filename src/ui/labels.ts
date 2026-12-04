import type { Navy, ShipType } from '../sim/data/schema.ts'
import type { Side } from '../sim/unit/taskForce.ts'

/** One per line, in name order. */
export const SHIP_TYPE_LABELS: Record<ShipType, { one: string; many: string }> = {
  armedMerchantCruiser: { one: 'Armed merchant cruiser', many: 'Armed merchant cruisers' },
  battlecruiser: { one: 'Battlecruiser', many: 'Battlecruisers' },
  battleship: { one: 'Battleship', many: 'Battleships' },
  cargoShip: { one: 'Cargo ship', many: 'Cargo ships' },
  destroyer: { one: 'Destroyer', many: 'Destroyers' },
  escort: { one: 'Escort', many: 'Escorts' },
  escortCarrier: { one: 'Escort carrier', many: 'Escort carriers' },
  fleetCarrier: { one: 'Fleet carrier', many: 'Fleet carriers' },
  heavyCruiser: { one: 'Heavy cruiser', many: 'Heavy cruisers' },
  lightCarrier: { one: 'Light carrier', many: 'Light carriers' },
  lightCruiser: { one: 'Light cruiser', many: 'Light cruisers' },
  minelayer: { one: 'Minelayer', many: 'Minelayers' },
  oiler: { one: 'Oiler', many: 'Oilers' },
  repairShip: { one: 'Repair ship', many: 'Repair ships' },
  seaplaneCarrier: { one: 'Seaplane carrier', many: 'Seaplane carriers' },
  seaplaneTender: { one: 'Seaplane tender', many: 'Seaplane tenders' },
  submarine: { one: 'Submarine', many: 'Submarines' },
  tender: { one: 'Tender', many: 'Tenders' },
  transport: { one: 'Transport', many: 'Transports' },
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
  'escort',
  'submarine',
  'seaplaneCarrier',
  'seaplaneTender',
  'minelayer',
  'armedMerchantCruiser',
  'oiler',
  'tender',
  'repairShip',
  'transport',
  'cargoShip',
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
