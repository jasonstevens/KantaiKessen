import type { SimTime } from '../core/clock.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { type LandMask, segmentIsClear } from '../world/landMask.ts'
import { findRoute } from '../world/pathfinding.ts'

export type Side = 'allies' | 'japan'

export const SIDES: readonly Side[] = ['allies', 'japan']

export const MAX_SPEED_KNOTS = 40

/** How a task force's ships are disposed about its guide. One per line, in name order. */
export const FORMATIONS = [
  'abreast',
  'column',
  'screen',
] as const

export type Formation = (typeof FORMATIONS)[number]

/** A task force's standing orders for battle. */
export interface BattleOrders {
  /** The course and speed ordered in place of its route, while they stand. */
  heading?: number
  speedKnots?: number
  holdFire?: boolean
  /** Guns held until a time, as a force that means its torpedoes to arrive first holds them; set only by the benches. */
  holdFireUntil?: SimTime
  /** Left to fight on its own, as the enemy's task forces always are. */
  auto?: boolean
  /** The enemy task force its ships are to fire on, where one is ordered. */
  targetTaskForceId?: number
  /** Torpedoes are to be launched as soon as they bear, ordered at this time. */
  launchOrdered?: number
}

export interface ForceBattle {
  heading: number
  speedKnots: number
  /** One per line, in name order. */
  mode:
    | 'close'
    | 'engage'
    | 'orders'
    | 'retire'
  gunsFree: boolean
  /** When its torpedoes were launched, for a force that holds its gunfire until they are on their way. */
  torpedoesAt?: number
}

/**
 * What a task force left to the staff is about (`doc/ai.md`). `home` is the port it goes back to. One per line, in
 * name order.
 */
export type Mission =
  | { kind: 'cover'; base: string; home: string; until: number }
  /** Warships on their way to join a landing force that sailed without any. */
  | { kind: 'escort'; taskForceId: number; home: string }
  | { kind: 'fuel'; taskForceId: number; home: string }
  /** Carriers after the enemy's: those of a contact, or whatever comes against a base of their side's. */
  | { kind: 'hunt'; contactId?: number; base?: string; home: string; until?: number }
  | { kind: 'intercept'; contactId: number; home: string }
  | { kind: 'invade'; base: string; home: string }
  /** Ships leaving the theatre by the chart's edge: steaming there, and gone when they reach it. */
  | { kind: 'leave'; at: Position; by: string }
  | { kind: 'raid'; base: string; home: string; until?: number; struck?: number; stay?: number }
  | { kind: 'reinforce'; base: string; home: string }
  | { kind: 'retire'; base: string }

export interface TaskForce {
  id: number
  side: Side
  name: string
  position: Position
  /** Degrees true; the course made good on the last tick, or the last one sailed while stopped. */
  heading: number
  speedKnots: number
  /** Its ships, by their ids in the data. */
  shipIds: string[]
  /** A ship of it has run dry, so it can't make way. Brought up to date each hour. */
  outOfFuel: boolean
  /** Waypoints still to reach, the destination last. Empty when the task force has none. */
  route: Position[]
  /** Its formation in battle; unset, its ships take the one that suits them. */
  formation?: Formation
  orders?: BattleOrders
  /** What it is doing in an engagement: the course and speed its guide steers, and how it means to fight. */
  battle?: ForceBattle
  /** When its ships are, or will be, closed up at action stations; before then they can't fire. Unset out of action. */
  readyAt?: number
  /** What its ships carry, and what they could when it was loaded: a ship lost since has taken her share with her. */
  cargo?: Cargo
  /** A convoy the staff runs: where it loaded, where it is bound, and whether it has unloaded and is coming back. */
  convoy?: { from: string; to: string; back?: boolean }
  /** A submarine's patrol: where, how far round it she hunts, and what she hunts first. */
  patrol?: { centre: Position; radiusNmi: number; targets: 'merchants' | 'warships'; onStation?: boolean; home?: string; until?: number; back?: boolean }
  /** When a submarine force last attacked: it is held down for a while after. */
  attackedAt?: number
  /** When a submarine last fired on this force: it is alert for some hours after. */
  submarineAlert?: number
  /** Submarines: the force that last went by without their getting in on it, and when. */
  passedBy?: { taskForceId: number; time: number }
  /** Submarines running under water. */
  submerged?: boolean
  /** Troops it has been ordered to land at an enemy base. */
  landing?: { base: string }
  /** Run by the staff, not the player. */
  staff?: boolean
  /** What the staff has it doing. */
  mission?: Mission
  /** The tropical storm whose gales it is in, by id, and the one the staff has it steering clear of. */
  inTyphoon?: string
  avoiding?: string
}

/** What a task force's ships carry between them. */
export interface Cargo {
  oilTons: number
  suppliesTons: number
  troops: { unitId: string; men: number }[]
  /** What its ships could carry when it loaded. */
  capacity: { oilTons: number; suppliesTons: number; troops: number }
}

/** Sails a task force along its route for a number of seconds, by great circle from waypoint to waypoint. */
export function moveTaskForce(taskForce: Pick<TaskForce, 'heading' | 'position' | 'route' | 'speedKnots'>, seconds: number): void {
  let remaining = (taskForce.speedKnots * seconds) / 3600
  while (remaining > 0) {
    const waypoint = taskForce.route[0]
    if (!waypoint) return
    const toWaypoint = distanceNmi(taskForce.position, waypoint)
    if (toWaypoint > 1e-6) taskForce.heading = bearingDegrees(taskForce.position, waypoint)
    if (toWaypoint <= remaining) {
      taskForce.position = { ...waypoint }
      taskForce.route.shift()
      remaining -= toWaypoint
    } else {
      taskForce.position = destination(taskForce.position, taskForce.heading, remaining)
      remaining = 0
    }
  }
}

/**
 * A task force put off its route (by a fight, its ships having steered their own courses) finds its way on: where
 * the way to its next waypoint is no longer clear water, it is routed by sea to that waypoint and on along the rest,
 * or, where that waypoint can't be reached, to its destination. Returns false where neither can, the route left as
 * it was. So it never sails straight over land to a waypoint it was taken away from.
 */
export function rejoinRoute(mask: LandMask, taskForce: Pick<TaskForce, 'position' | 'route'>): boolean {
  const next = taskForce.route[0]
  if (!next || segmentIsClear(mask, taskForce.position, next)) return true
  const toNext = findRoute(mask, taskForce.position, next)
  if (toNext) {
    taskForce.route = [...toNext, ...taskForce.route.slice(1)]
    return true
  }
  const toEnd = taskForce.route.length > 1 ? findRoute(mask, taskForce.position, taskForce.route[taskForce.route.length - 1] as Position) : undefined
  if (!toEnd) return false
  taskForce.route = toEnd
  return true
}
