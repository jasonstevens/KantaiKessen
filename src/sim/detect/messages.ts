import { staffRuns } from '../air/homes.ts'
import type { Home } from '../air/types.ts'
import type { SimTime } from '../core/clock.ts'
import type { ShipType } from '../data/schema.ts'
import type { SimState } from '../state.ts'
import { keepInDiary } from '../diary.ts'
import type { AfterAction } from './afterAction.ts'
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

/**
 * Where one kind covers things that matter very differently, those that take an alert setting of their own
 * (`worker/alerts.ts`): each with the kind it is part of, whose setting is for the rest of it. A message carries it as
 * `alertKind`; its `kind` is as it was, which is what the simulation reads. One per line, in name order.
 */
export const SPLIT_KINDS = {
  /** A raid already over what it was found from. */
  airRaidOverhead: 'airRaidDetected',
  /** The first hit in twelve hours on a carrier, battleship or battlecruiser. */
  capitalShipHit: 'shipHit',
  /** A contact back in sight within a day of its loss. */
  contactRegained: 'contactSighted',
  /** The enemy's men going ashore at a base of the side's. */
  enemyLanding: 'landingBegun',
  /** Aircraft flown at the side's ships on purpose, for the first time in the war (`air/special.ts`). */
  firstSpecialAttack: 'airAttack',
  /** A large enemy force: new, first made out as one, or found again after a day or more. */
  largeForceSighted: 'contactSighted',
  /** A cruiser or larger. */
  largeShipCrippled: 'shipCrippled',
  largeShipSunk: 'shipSunk',
} as const satisfies Record<string, MessageKind>

export type SplitKind = keyof typeof SPLIT_KINDS

/** What a message is as the alert settings have it. */
export type AlertKind = MessageKind | SplitKind

/** Every kind an alert can be set for, in name order. */
export const ALERT_KINDS: readonly AlertKind[] = [...MESSAGE_KINDS, ...(Object.keys(SPLIT_KINDS) as SplitKind[])].toSorted()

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
  /** The alert setting it takes, where that isn't its kind's own. */
  alertKind?: SplitKind
  /** Of an enemy force sighted, where it isn't new: seen before and lost, or in sight and now made out as a large one. */
  found?: 'again' | 'madeOut'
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
  /** Of a raid coming in: how far off it was from who found it and on what bearing, when it would be overhead if it held its course and speed, and how many fighters were aloft there to meet it. */
  raid?: { nmi: number; bearing: number; overheadAt?: SimTime; fighters: number }
  /** The enemy's aircraft it reports, while they are on the plot: for the chart to follow them, and for what they did to be told with their coming. */
  flightId?: number
  /** The engagement it ends, or a claim made as one ended: those are one event to the player. */
  engagementId?: number
  /** The entry in the war diary that reports the action, strike or raid it tells of. */
  report?: number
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
/** And this many of the daily word of the fights ashore, kept apart so that they push nothing else out: the staffs read the log. */
const FIGHTS_LENGTH = 60

/** The kinds about a home's air, which are the staff's while it runs that home's air (`air/squadrons.ts`, `staffRuns`). One per line, in name order. */
const AIR_KINDS: ReadonlySet<MessageKind> = new Set([
  'airRaidDetected',
  'airUnitArrived',
  'aircraftSighted',
  'baseBombed',
  'flightLost',
  'lookedAt',
  'squadronReequipped',
])

/**
 * Whether the staff runs what a message is about: its task force; the air of the base or carrier, for what happens in the
 * air; or the force its ship is in. A landing, a base lost and an enemy force sighted are the player's, whoever runs what.
 */
function staffRunsIt(state: SimState, message: Omit<Message, 'id' | 'time'>): boolean {
  const { baseId, shipId, side, taskForceId } = message
  if (taskForceId !== undefined) return state.taskForces.some(taskForce => taskForce.id === taskForceId && taskForce.side === side && taskForce.staff === true)
  if (AIR_KINDS.has(message.kind)) {
    if (state.human !== side) return false
    const home = shipId !== undefined ? { shipId } : baseId !== undefined ? { baseId } : undefined
    return home !== undefined && staffRuns(state, home, side)
  }
  if (shipId === undefined) return false
  const force = state.ships.find(ship => ship.id === shipId && ship.side === side)?.taskForceId
  return force !== undefined && state.taskForces.some(taskForce => taskForce.id === force && taskForce.staff === true)
}

/** Tells a side something. What more it can report of an action goes to its diary with it (`diary.ts`), and is no part of the message. */
export function tell(state: SimState, message: Omit<Message, 'id' | 'time'>, facts?: AfterAction): Message {
  const { staff = staffRunsIt(state, message), ...rest } = message
  const told: Message = { id: state.nextId++, time: state.time, ...rest, ...(staff && { staff: true }) }
  state.messages.push(told)
  const report = keepInDiary(state, told, facts)
  if (report !== undefined) told.report = report
  const daily = message.kind === 'fightAshore'
  const own = state.messages.filter(candidate => candidate.side === message.side && (candidate.kind === 'fightAshore') === daily)
  if (own.length > (daily ? FIGHTS_LENGTH : LOG_LENGTH)) {
    const drop = own.find(candidate => !awaitsAnswer(state, candidate)) ?? (own[0] as Message)
    state.messages.splice(state.messages.indexOf(drop), 1)
  }
  return told
}

/**
 * A force's route has run out, sailing or in an action. The staff's own convoys and patrols report when they unload or
 * reach their station, not at each leg's end; nor does a force on a mission, whose route is laid afresh each hour
 * (`ai/contest.ts`, `hourOffBase`): its legs' ends are no arrival.
 */
export function tellArrived(state: SimState, taskForce: TaskForce): void {
  if (newlyThere(taskForce) && !taskForce.staff && !taskForce.mission) tell(state, { side: taskForce.side, kind: 'taskForceArrived', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position } })
}
