import type { Bombardment } from '../combat/bombard.ts'
import type { SimTime } from '../core/clock.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { type LandMask, segmentIsClear } from '../world/landMask.ts'
import { findRoute } from '../world/pathfinding.ts'

export type Side = 'allies' | 'japan'

export const SIDES: readonly Side[] = ['allies', 'japan']

export const MAX_SPEED_KNOTS = 40

/**
 * How far off an enemy base a force stops when it is sent there, unless it is told to go right in (the user's settings,
 * 24 December 2026, `doc/playability-fixes.md`, group 4). With carriers, striking distance: the staff's own for a raid.
 * Other warships, the staff's distance for a covering force, clear of the longest coast gun in the data (24.3 nmi).
 */
export const CARRIERS_STAND_OFF_NMI = 170
export const WARSHIPS_STAND_OFF_NMI = 25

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
  /**
   * At night: "illuminate" lights every target with searchlights and star shell, "dark" shows no light at all.
   * Unset, its ships light up as their navy's doctrine had it on the day (`combat/light.ts`).
   */
  lights?: 'dark' | 'illuminate'
  /** Its destroyers and escorts lay smoke, or don't; unset, one left to fight on its own lays it while drawing off. */
  smoke?: boolean
}

export interface ForceBattle {
  heading: number
  speedKnots: number
  /** One per line, in name order. */
  mode:
    | 'close'
    | 'engage'
    | 'openOut'
    | 'orders'
    | 'retire'
  gunsFree: boolean
  /** When its torpedoes were launched, for a force that holds its gunfire until they are on their way. */
  torpedoesAt?: number
  /** What it could fight with when it first saw the enemy in this action: an admiral who will accept only so much damage retires once it has lost his share of it. */
  opening?: number
  /** The bearing of the nearest enemy it knows of, which its ships that have fallen out steer away from. */
  enemyBearing?: number
  /**
   * How far a night action has gone to pieces for it, 0 to 1: ships scattered, hit and lost to sight, the enemy
   * among them. At 1 its commander breaks off (`ai/battleAi.ts`). `at`: when it was last worked out.
   */
  confusion?: number
  at?: SimTime
  /** The enemy has once been near enough for a night action to go to pieces. */
  closed?: true
  /** When it last had an enemy in sight. */
  lastSaw?: SimTime
}

/**
 * What a task force left to the staff is about (`doc/ai.md`). `home` is the port it goes back to. One per line, in
 * name order.
 */
export type Mission =
  /** Heavy ships sent to shell an enemy field by night: `arrive` when they are to be there, `fired` once they have. */
  | { kind: 'bombard'; base: string; home: string; arrive: number; fired?: true; sailed?: number }
  /** Warships lying off a base by night to meet what comes, on the bearing it is expected from; `sailed` is what the force was worth at the start. */
  | { kind: 'barrier'; base: string; home: string; until: number; bearing?: number; sailed?: number }
  /** `timed`: the staff is timing its approach to arrive by night or by day, as its admiral inclines (`doc/admirals.md`); `shelled`: when it last fired on the guns over the beach (`ai/gunfire.ts`). */
  | { kind: 'cover'; base: string; home: string; until: number; shelled?: number; timed?: 'day' | 'night'; bearing?: number; sailed?: number }
  /** Warships on their way to join a landing force that sailed without any. */
  | { kind: 'escort'; taskForceId: number; home: string }
  /** An oiler sent to a force stopped for want of fuel, and when she sailed. */
  | { kind: 'fuel'; taskForceId: number; home: string; since?: number }
  /** Carriers after the enemy's: those of a contact, or whatever comes against a base of their side's. */
  | { kind: 'hunt'; contactId?: number; base?: string; home: string; until?: number }
  | { kind: 'intercept'; contactId: number; home: string }
  /** `dawn`: timed to be there at first light after a bombardment, and turned back where the field isn't believed out; `gunfire`: it waits until then for a covering force to shell the guns over the beach (`ai/gunfire.ts`). */
  | { kind: 'invade'; base: string; home: string; dawn?: number; gunfire?: number }
  /** Ships leaving the theatre by the chart's edge: steaming there, and gone when they reach it. */
  | { kind: 'leave'; at: Position; by: string }
  /** Destroyers out toward an enemy field, so far from the carrier force they came from, or from a base with a landing on it (`ai/pickets.ts`). */
  | { kind: 'picket'; taskForceId?: number; base?: string; toward: string; nmi: number; home: string }
  /** `on`: with a landing, the hour it is wanted off the base; until then it waits further out. `looked`: the day it looked into the harbour before striking, and `expected` what the ships there were thought to be worth. */
  | { kind: 'raid'; base: string; expected?: number; home: string; looked?: number; until?: number; struck?: number; field?: number; stay?: number; on?: number; sailed?: number }
  /** Men or stores for a base of the side's; `arrive`: when it was to be there as it sailed, which it was weighed for. */
  | { kind: 'reinforce'; base: string; home: string; arrive?: number; timed?: 'day' | 'night'; dawn?: number }
  | { kind: 'retire'; base: string }
  /**
   * Warships taking men and stores to a base by night and gone by day (`ai/runs.ts`): `drums` throws the stores over the
   * side and does not stop, `off` brings men away. `there`: when it came; `met`: the enemy was near; `back`: on its way home.
   */
  | { kind: 'run'; base: string; home: string; drums?: true; off?: true; there?: number; met?: true; back?: true; sailed?: number }

export interface TaskForce {
  id: number
  side: Side
  name: string
  /** The fleet it is in, if any (`unit/fleet.ts`). */
  fleetId?: number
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
  /** Where it lay stopped when aircraft, or an enemy off a beach it was landing on, put it under way: it goes back there when they are gone. */
  layAt?: Position
  /** Its formation in battle; unset, its ships take the one that suits them. */
  formation?: Formation
  orders?: BattleOrders
  /** What it is doing in an engagement: the course and speed its guide steers, and how it means to fight. */
  battle?: ForceBattle
  /** When its ships are, or will be, closed up at action stations; before then they can't fire. Unset out of action. */
  readyAt?: number
  /** When it was caught unready: hit with no word of the enemy (`combat/engagement.ts`). */
  caughtAt?: number
  /** What its ships carry, and what they could when it was loaded: a ship lost since has taken her share with her. */
  cargo?: Cargo
  /** A convoy the staff runs: where it loaded, where it is bound, whether it is fuelling there after unloading, and whether it is coming back. */
  convoy?: { from: string; to: string; back?: boolean; topUp?: true; /** It is in its country's trade (`logistics/trade.ts`): on a voyage with a cargo and back, or light on its way to where one waits. */ trade?: 'cargo' | 'light' }
  /** A convoy making for a port to lie there till a typhoon has passed, or lying there (`ai/weatherAvoid.ts`). */
  sheltering?: { base: string }
  /** A submarine force's patrol (`logistics/patrols.ts`). */
  patrol?: Patrol
  /** When a submarine force last fired. */
  attackedAt?: number
  /** When a submarine last fired on this force: it is alert for some hours after. */
  submarineAlert?: number
  /** Submarines running under water, and how deep: unset, at periscope depth. */
  submerged?: boolean
  deep?: true
  /** Submarines on the surface until their batteries have some charge again. */
  charging?: true
  /** Submarines kept under until then by an aircraft or a hunt. */
  keptDown?: SimTime
  /** Submarines going for a force they know of (`combat/submarineAi.ts`). */
  approach?: Approach
  /** Submarines: the forces they have given up on, by id, and until when. */
  gaveUp?: Record<number, SimTime>
  /** Submarines being hunted (`combat/submarineHunt.ts`). */
  hunted?: Hunt
  /** Troops it has been ordered to land at an enemy base. */
  landing?: { base: string }
  /** Ordered to take its side's men off the base it lies off, and how many it has so far (`land/takeOff.ts`). */
  takingOff?: { base: string; men: number }
  /** When it last put men or stores ashore on a beach the enemy's guns there don't cover (`combat/shore.ts`). */
  offBeach?: number
  /** Lying off one of its own side's ports while its cargo goes ashore (`logistics/unloading.ts`), and whether it goes in once it is empty. */
  unloading?: { base: string; enters?: true }
  /** Bombarding the field at an enemy base it lies off (`combat/bombard.ts`). */
  bombarding?: Bombardment
  /** Run by the staff, not the player. */
  staff?: boolean
  /** What the staff has it doing. */
  mission?: Mission
  /** The tropical storm whose gales it is in, by id, and the one the staff has it steering clear of. */
  inTyphoon?: string
  avoiding?: string
  /** It opened the war at sea and its side's player has given it no order since: the staff may take it (`doc/ai.md`). */
  opening?: true
  /** Its side has been told it hasn't the fuel to get where it is going, and not since that it has (`logistics/reach.ts`). */
  shortOfFuel?: true
  /** Ships of it in tow, each by a larger ship of it (`logistics/dryShip.ts`). */
  tows?: Tow[]
  /** A disabled ship it is lying by, and what its admiral is asked to do with her (`combat/disabled.ts`). */
  disabled?: DisabledShip
  /** A ship of it running dry, and what its admiral is asked to do with her (`logistics/dryShip.ts`). */
  dryShip?: DryShipDecision
  /** Slowed so its small ships can fuel from its larger ones or an oiler: the speed to go back to once they have. */
  slowedToFuel?: { speedKnots: number }
  /** Left behind with a ship out of fuel, or stopped with one: lying where it is for an oiler (`logistics/dryShip.ts`). */
  awaitingOil?: true
  /** A meeting with another force at sea, to give it oil or take oil from it (`logistics/rendezvous.ts`). */
  rendezvous?: Rendezvous
  /** What fuelling at sea did for it in the last hour, or why there was none (`logistics/atSea.ts`). */
  fuelling?: FuellingNote
  /** Holds its course for flight operations, its carriers working on the wind they have; unset, it turns into the wind for them (`air/wind.ts`). */
  holdCourse?: true
  /** Turned into the wind for its carriers to launch or land (`air/wind.ts`): its course and speed in place of its route's, since when, and since when its decks have been clear. */
  intoWind?: IntoWind
  /** Steering clear of enemy warships its carriers must not come near (`ai/keepClear.ts`): its course and speed in place of its route's, and since when. */
  keepingClear?: { heading: number; speedKnots: number; since: number }
}

/** What a submarine force is sent for. One per line, in name order. */
export type PatrolTask =
  | 'commerce'
  | 'fleet'
  | 'lifeguard'
  | 'supply'

/**
 * A submarine force's patrol: where, how far round it she hunts, and what she hunts first; `leaves` is the day she is
 * to leave it, and `then` where she goes on to.
 */
export interface Patrol {
  centre: Position
  radiusNmi: number
  targets: 'merchants' | 'warships'
  task?: PatrolTask
  /** The base she takes stores to, or lies off to pick up airmen. */
  to?: string
  /** The two ends of the line she works to and fro, across the way ships pass. */
  line?: [Position, Position]
  onStation?: boolean
  home?: string
  /** The way by sea from her station home, in nautical miles. */
  homeNmi?: number
  sailed?: SimTime
  /** Air crews she has picked up on lifeguard. */
  pickedUp?: number
  /** The stores she has aboard for it, in tons. */
  stores?: number
  until?: number
  back?: boolean
  leaves?: number
  then?: { centre: Position; leaves?: number }
  /** Boats out together: the force of the first of them, by id. */
  pack?: number
}

/** A submarine force's approach to an enemy it holds a contact on. */
export interface Approach {
  contactId: number
  began: SimTime
  /** Closing on it, running round it on the surface to get ahead, or keeping out of sight until dark. */
  phase: 'ahead' | 'closing' | 'shadowing'
  /** How long she has held it near enough to plot, in seconds. */
  plotted: number
  /** The attacks she has made on it. */
  attacks: number
  /** By night: whether she makes it on the surface. */
  surface?: boolean
  /** The speed she was ordered before it. */
  before: number
}

/** A hunt for a submarine force that has been found. */
export interface Hunt {
  side: Side
  /** The force whose escorts hunt her, or none where a harbour's craft do. */
  forceId?: number
  shipIds: string[]
  /** Small craft hunting with them, and what they have to drop. */
  craft: number
  /** Where she was last known to be. */
  datum: Position
  next: SimTime
  passes: number
  /** Passes on end in which nobody had her. */
  missed: number
  /** The passes before it is given up; none for ships sent out to hunt. */
  limit?: number
}

/** A force's run into the wind: its route waits for it, unchanged. */
export interface IntoWind {
  heading: number
  speedKnots: number
  since: number
  clearSince?: number
}

/** A ship in tow, and the ship towing her. */
export interface Tow {
  shipId: string
  byId: string
  /** The force's speed before she was taken in tow, to go back to once she is cast off. */
  speedKnots: number
  /** In tow because she can't steam (`combat/disabled.ts`), not for want of fuel: held until she can, or is in port. */
  disabled?: true
}

/** One per line, in name order. */
export const DISABLED_CHOICES = [
  'leave',
  'scuttle',
  'standBy',
  'tow',
] as const

export type DisabledChoice = (typeof DISABLED_CHOICES)[number]

/** What a hulk is sunk with. One per line, in name order. */
export type ScuttleMeans =
  | 'guns'
  | 'seaValves'
  | 'torpedoes'

/** One go at sinking a hulk (`combat/scuttling.ts`). */
export interface ScuttleTry {
  means: ScuttleMeans
  /** The side of her that is fired at. */
  from: 'port' | 'starboard'
  /** Torpedoes or rounds fired, and how many of them went off. */
  fired: number
  worked: number
  /** When the last was fired, or when open sea valves will have filled her. */
  last: SimTime
  /** She was still afloat an hour after. */
  failed?: true
}

/** A ship lying disabled that this force is with, and what is being done with her (`combat/disabled.ts`). */
export interface DisabledShip {
  id: number
  shipId: string
  /** Since when she has been abandoned, or been lying there. */
  since: SimTime
  /** Once its side has been asked, the answer is wanted by then; after it the staff decides. */
  deadline: SimTime
  /** Its side has been asked. */
  told?: true
  choice?: DisabledChoice
  /** How things stood when she was ordered stood by: her side is asked again only when they have changed. */
  stoodBy?: { tow: boolean; abandoned: boolean; since: SimTime; arrivesSeconds?: number }
  /** When the first shot is fired at her, or her sea valves are opened, once she is ordered sunk. Gone if she will not sink. */
  scuttleAt?: SimTime
  /** Men of hers were still aboard when she was ordered sunk, and can open her sea valves. */
  crewAboard?: true
  /** The goes there have been at sinking her, the latest last. */
  tries?: ScuttleTry[]
  /** When the last of her men will be off her and she is left, once that is ordered. */
  leaveAt?: SimTime
  /** Since when she has been adrift with nobody aboard or by her. */
  left?: SimTime
  /** Those who came on her adrift, and what they have fired at her. */
  finders?: { taskForceId: number; shots: ScuttleTry[] }
}

/** One per line, in name order. */
export const DRY_SHIP_CHOICES = [
  'fuel',
  'leave',
  'tow',
] as const

export type DryShipChoice = (typeof DRY_SHIP_CHOICES)[number]

/**
 * A ship running dry: leave her with an escort to wait for an oiler, take her in tow, or (where a larger ship or an
 * oiler in company could fuel her) slow so it can. Unanswered by the deadline, the staff leaves her.
 */
export interface DryShipDecision {
  id: number
  shipId: string
  /** Hours of fuel she had left at the force's speed when it was put. */
  hoursLeft: number
  raised: number
  deadline: number
  /** The ship that would tow her, and the speed under tow. */
  towerId?: string
  towKnots?: number
  /** The ship or oiler that would fuel her, and the speed it would take. */
  fuelFromId?: string
  fuelKnots?: number
  /** The ship that would stay with her. */
  escortId?: string
}

/**
 * A meeting at sea for oil. Each of the two forces holds one, naming the other; an oiler force sent to wait at a
 * point names none until a force comes to meet it. Once both lie together they sail on at fuelling speed along the
 * taker's way until it is fuelled, then each goes back to what it was doing.
 */
export interface Rendezvous {
  /** The other force, where there is one yet. */
  withId?: number
  at: Position
  /** Whether this force gives the oil (the oiler force) or takes it. */
  role: 'give' | 'take'
  phase: 'closing' | 'together'
  since: number
  /** What it was doing, to take up again once fuelled. */
  previous: { destination?: Position; speedKnots: number; mission?: Mission; staff?: boolean; convoy?: TaskForce['convoy'] }
}

/** What fuelling at sea did in the last hour: tons taken on or given, from or to whom, or why none could be. */
export interface FuellingNote {
  time: number
  /** Tons taken on by this force's ships, and given by them. */
  tookTons: number
  gaveTons: number
  /** The ship or force the oil came from, by name. */
  from?: string
  /** Why ships that wanted fuel had none: the sea, the speed, or an action. */
  held?: 'action' | 'sea' | 'speed'
  /** The wind and sea state, where the sea held it up. */
  windKnots?: number
  seaState?: number
}

/** What ships can carry between them. Of the men, those that would be in warships lent to it, which take only what the ships built for it haven't room for. */
export interface Lift {
  oilTons: number
  suppliesTons: number
  troops: number
  warshipTroops: number
}

/** What a task force's ships carry between them. */
export interface Cargo {
  oilTons: number
  suppliesTons: number
  troops: { unitId: string; men: number }[]
  /** What its ships could carry when it loaded. */
  capacity: Lift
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

/** A force this near the place it lay has come back to it, in nautical miles. */
const BACK_NMI = 0.6

/** Whether a force put off the place where it lay is on its way back to it: a route given it since is not that. */
export function goingBack(taskForce: Pick<TaskForce, 'layAt' | 'route'>): boolean {
  const end = taskForce.route.at(-1)
  return taskForce.layAt !== undefined && end !== undefined && distanceNmi(end, taskForce.layAt) < BACK_NMI
}

/** An action over, a force that lay stopped before it sets off back to where it lay, if it was put off it. */
export function goBack(mask: LandMask, taskForce: Pick<TaskForce, 'layAt' | 'position' | 'route'>): void {
  if (taskForce.layAt === undefined || goingBack(taskForce)) return
  const route = taskForce.route.length === 0 && distanceNmi(taskForce.position, taskForce.layAt) >= BACK_NMI ? findRoute(mask, taskForce.position, taskForce.layAt) : undefined
  if (route) taskForce.route = route
  else delete taskForce.layAt
}

/** A force's route has run out: whether that is news, and not only its coming back to where it lay. */
export function newlyThere(taskForce: Pick<TaskForce, 'layAt' | 'position'>): boolean {
  const back = taskForce.layAt !== undefined && distanceNmi(taskForce.position, taskForce.layAt) < BACK_NMI
  delete taskForce.layAt
  return !back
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
