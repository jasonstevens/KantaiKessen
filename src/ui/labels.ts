import type { CraftKind } from '../sim/data/schema.ts'
import type { Fate, Navy, ShipType } from '../sim/data/schema.ts'
import type { Side } from '../sim/unit/taskForce.ts'
import type { BaseView } from '../sim/view.ts'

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

/** The navies by name. One per line, in name order. */
export const NAVY_LABELS: Record<Navy, string> = {
  australia: 'Australia',
  britain: 'Britain',
  germany: 'Germany',
  japan: 'Japan',
  netherlands: 'Netherlands',
  newZealand: 'New Zealand',
  unitedStates: 'United States',
}

/** What became of a ship. One per line, in name order. */
export const FATE_LABELS: Record<Fate, string> = {
  constructiveLoss: 'Constructive loss',
  expended: 'Expended',
  scuttled: 'Scuttled',
  sunk: 'Sunk',
  survived: 'Survived',
}

/** What goes before a ship's name. One per line, in name order. */
export const SHIP_PREFIXES: Record<Navy, string> = {
  australia: 'HMAS',
  britain: 'HMS',
  germany: '',
  japan: '',
  netherlands: 'HNLMS',
  newZealand: 'HMNZS',
  unitedStates: 'USS',
}

/** The kinds of port. One per line, in name order. */
export const PORT_LABELS: Record<BaseView['port'], string> = {
  anchorage: 'Anchorage',
  fleetBase: 'Fleet base',
  harbour: 'Harbour',
}

/** "Portland class", or the name as it stands where the record's own says "class" already ("Dido class (four turrets)"). */
export const classOf = (className: string): string => (/\bclass\b/i.test(className) ? className : `${className} class`)

/** "Portland class heavy cruiser"; "Dido class (four turrets), light cruiser". */
export function classAndType(className: string, type: ShipType): string {
  const name = classOf(className)
  return `${name}${/class$/i.test(name) ? '' : ','} ${SHIP_TYPE_LABELS[type].one.toLowerCase()}`
}

export const SIDE_LABELS: Record<Side, string> = {
  allies: 'Allies',
  japan: 'Japan',
}

/** Kinds of small craft, as one and as many. One per line, in name order. */
export const CRAFT_KIND_LABELS: Record<CraftKind, { one: string; many: string }> = {
  barge: { one: 'Barge', many: 'Barges' },
  explosiveMotorBoat: { one: 'Explosive boat', many: 'Explosive boats' },
  landingCraft: { one: 'Landing craft', many: 'Landing craft' },
  landingShip: { one: 'Landing ship', many: 'Landing ships' },
  minesweeper: { one: 'Minesweeper', many: 'Minesweepers' },
  motorTorpedoBoat: { one: 'Motor torpedo boat', many: 'Motor torpedo boats' },
  patrolCraft: { one: 'Patrol craft', many: 'Patrol craft' },
  submarineChaser: { one: 'Submarine chaser', many: 'Submarine chasers' },
}
