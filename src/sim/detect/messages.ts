import type { Home } from '../air/types.ts'
import type { SimTime } from '../core/clock.ts'
import type { ShipType } from '../data/schema.ts'
import type { SimState } from '../state.ts'
import { keepInDiary } from '../diary.ts'
import { type Side, type TaskForce, newlyThere } from '../unit/taskForce.ts'
import type { Position } from '../world/geometry.ts'

/** The kinds of thing a side is told of. One per line, in name order; each feature adds its own. */
export const MESSAGE_KINDS = [
  'admiral',
  'airAttack',
  'airRaidDetected',
  'airUnitArrived',
  'aircraftSighted',
  'airfieldBuilt',
  'airmenPickedUp',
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
  'fightAshore',
  'flightLost',
  'flightOperations',
  'flotillaAttacked',
  'garrisonFellBack',
  'garrisonSurrendered',
  'landingBegun',
  'landingFought',
  'landingOver',
  'leavingAdvised',
  'look',
  'lookedAt',
  'menTakenOff',
  'noDeckLeft',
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
  /** The carrier or base that flew a strike on a base, which `baseId` then names. */
  flownFrom?: Home
  estimate?: Estimate
  by?: 'aircraft' | 'radar' | 'sound' | 'visual'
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

/** A side's log keeps this many messages; older ones go. */
const LOG_LENGTH = 400
/** And this many of the daily word of the fights ashore, kept apart so that they push nothing else out: the staffs read the log. */
const FIGHTS_LENGTH = 60

export function tell(state: SimState, message: Omit<Message, 'id' | 'time'>): void {
  const staff = message.staff ?? (message.taskForceId !== undefined && state.taskForces.some(taskForce => taskForce.id === message.taskForceId && taskForce.side === message.side && taskForce.staff === true))
  const told: Message = { id: state.nextId++, time: state.time, ...message, ...(staff && { staff: true }) }
  state.messages.push(told)
  keepInDiary(state, told)
  const daily = message.kind === 'fightAshore'
  const own = state.messages.filter(candidate => candidate.side === message.side && (candidate.kind === 'fightAshore') === daily)
  if (own.length > (daily ? FIGHTS_LENGTH : LOG_LENGTH)) {
    const drop = own[0] as Message
    state.messages.splice(state.messages.indexOf(drop), 1)
  }
}

/**
 * A force's route has run out, sailing or in an action. The staff's own convoys and patrols report when they unload or
 * reach their station, not at each leg's end.
 */
export function tellArrived(state: SimState, taskForce: TaskForce): void {
  if (newlyThere(taskForce) && !taskForce.staff) tell(state, { side: taskForce.side, kind: 'taskForceArrived', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position } })
}
