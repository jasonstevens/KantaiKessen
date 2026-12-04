import type { SimTime } from '../core/clock.ts'
import type { ShipType } from '../data/schema.ts'
import type { SimState } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import type { Position } from '../world/geometry.ts'

/** The kinds of thing a side is told of. One per line, in name order; each feature adds its own. */
export const MESSAGE_KINDS = [
  'airAttack',
  'airRaidDetected',
  'aircraftSighted',
  'airfieldBuilt',
  'baseBombed',
  'baseCaptured',
  'baseLost',
  'battleBegins',
  'battleEnds',
  'contactIdentified',
  'contactLost',
  'contactSighted',
  'convoyArrived',
  'decisionNeeded',
  'enemyShipSunk',
  'flightLost',
  'flotillaAttacked',
  'landingBegun',
  'landingFought',
  'outOfFuel',
  'reinforcementArrived',
  'shipArrived',
  'shipCrippled',
  'shipFit',
  'shipHit',
  'shipSunk',
  'shipWithdrawn',
  'storesLow',
  'strikeAttacked',
  'strikeMissed',
  'strikeReturned',
  'submarineAttack',
  'submarineAttacked',
  'submarineLost',
  'submarineOnStation',
  'taskForceArrived',
] as const

export type MessageKind = (typeof MESSAGE_KINDS)[number]

/** What is known of a contact's ships: how many, and with a closer look their types, and then which ships. */
export interface Estimate {
  count: number
  types?: Partial<Record<ShipType, number>>
  shipIds?: string[]
}

/** One thing a side was told, as the message log keeps it. */
export interface Message {
  id: number
  time: SimTime
  side: Side
  kind: MessageKind
  /** Where it happened, for the chart to go to. */
  position?: Position
  taskForceId?: number
  /** The task force's name as it was, since the task force may be gone when the message is read. */
  taskForceName?: string
  contactId?: number
  baseId?: string
  shipId?: string
  estimate?: Estimate
  by?: 'aircraft' | 'radar' | 'visual'
  /** How many aircraft, as near as could be told. */
  aircraft?: number
  /** A few words more, where the kind needs them: what hit a ship, what a decision is. */
  detail?: string
}

/** A side's log keeps this many messages; older ones go. */
const LOG_LENGTH = 400

export function tell(state: SimState, message: Omit<Message, 'id' | 'time'>): void {
  state.messages.push({ id: state.nextId++, time: state.time, ...message })
  const own = state.messages.filter(candidate => candidate.side === message.side)
  if (own.length > LOG_LENGTH) {
    const drop = own[0] as Message
    state.messages.splice(state.messages.indexOf(drop), 1)
  }
}
