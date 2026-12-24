import type { SimTime } from '../core/clock.ts'
import type { ShipType } from '../data/schema.ts'
import type { SimState } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import type { Position } from '../world/geometry.ts'

/** The kinds of thing a side is told of. One per line, in name order; each feature adds its own. */
export const MESSAGE_KINDS = [
  'admiral',
  'airAttack',
  'airRaidDetected',
  'airUnitArrived',
  'aircraftSighted',
  'airfieldBuilt',
  'baseBombed',
  'baseCaptured',
  'baseGrown',
  'baseLost',
  'battleBegins',
  'battleEnds',
  'bombardment',
  'bridgesBlown',
  'canalOpen',
  'canalShut',
  'columnArrived',
  'contactIdentified',
  'contactLost',
  'contactSighted',
  'convoyArrived',
  'damageReport',
  'decisionNeeded',
  'enemyShipSunk',
  'flightLost',
  'flightOperations',
  'flotillaAttacked',
  'garrisonFellBack',
  'garrisonSurrendered',
  'landingBegun',
  'landingFought',
  'leavingAdvised',
  'look',
  'lookedAt',
  'outOfFuel',
  'reinforcementArrived',
  'rendezvous',
  'rotationDue',
  'shipArrived',
  'shipCrippled',
  'shipDisabled',
  'shipFit',
  'shipHit',
  'shipPatched',
  'shipRebuilt',
  'shipRecalled',
  'shipRefitted',
  'shipRunningDry',
  'shipSunk',
  'shipWithdrawn',
  'shortOfFuel',
  'signalsIntelligence',
  'shoreFire',
  'specialAttackProposed',
  'squadronReequipped',
  'staffOrder',
  'storesLow',
  'stormDamage',
  'strikeAttacked',
  'strikeMissed',
  'strikeReturned',
  'submarineAttack',
  'submarineAttacked',
  'submarineLost',
  'submarineOnStation',
  'taskForceArrived',
  'typhoon',
  'waterCut',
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
  /** The fleet it is about, whose commander's turn is up (`unit/fleet.ts`). */
  fleetId?: number
  taskForceId?: number
  /** The task force's name as it was, since the task force may be gone when the message is read. */
  taskForceName?: string
  contactId?: number
  baseId?: string
  /** The staff's plan it proposes. */
  planId?: number
  shipId?: string
  estimate?: Estimate
  by?: 'aircraft' | 'radar' | 'visual'
  /** How many aircraft, as near as could be told. */
  aircraft?: number
  /** The enemy's aircraft it reports, while they are on the plot: for the chart to follow them. */
  flightId?: number
  /** Of an enemy ship sunk: claimed on the hits made and not seen, or a claim that has been struck out. */
  claim?: 'made' | 'struck'
  /** A few words more, where the kind needs them: what hit a ship, what a decision is. */
  detail?: string
  /** About a force the staff runs: it takes the alert setting for those. */
  staff?: boolean
  /**
   * The staff's proposal for oil, on a report that a force is short of fuel: to meet an oiler force at sea, or one
   * sent from a base, at a point (`logistics/rendezvous.ts`). The player can take it from the alert.
   */
  proposal?: { withId?: number; fromBase?: string; name: string; at: Position }
}

/** Whether a message asks the player something they have not yet answered: the special attack the staff proposed (`air/special.ts`). */
function awaitsAnswer(state: SimState, message: Message): boolean {
  return message.kind === 'specialAttackProposed' && state.special?.proposed === message.time && state.special.askAgain === undefined && state.special.authorised === undefined
}

/** A side's log keeps this many messages; older ones go, but one that awaits an answer stays until it has it. */
const LOG_LENGTH = 400

export function tell(state: SimState, message: Omit<Message, 'id' | 'time'>): void {
  const staff = message.staff ?? (message.taskForceId !== undefined && state.taskForces.some(taskForce => taskForce.id === message.taskForceId && taskForce.side === message.side && taskForce.staff === true))
  state.messages.push({ id: state.nextId++, time: state.time, ...message, ...(staff && { staff: true }) })
  const own = state.messages.filter(candidate => candidate.side === message.side)
  if (own.length > LOG_LENGTH) {
    const drop = own.find(candidate => !awaitsAnswer(state, candidate)) ?? (own[0] as Message)
    state.messages.splice(state.messages.indexOf(drop), 1)
  }
}
