import { clearOfLand } from '../ai/battleAi.ts'
import { inPort } from '../air/wind.ts'
import { nextRandom } from '../core/random.ts'
import type { ShipType } from '../data/schema.ts'
import type { Contact } from '../detect/contacts.ts'
import { classOf } from '../logistics/fuel.ts'
import type { SimState, World } from '../state.ts'
import { type TaskForce, rejoinRoute } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { isLand } from '../world/landMask.ts'
import { lightAt } from '../world/sky.ts'
import { offsetNmi, relativePosition, turnTo } from './kinematics.ts'
import { DEPTH_EVERY_SECONDS, KEEPS_BATTERY, WARSHIP_VALUE, boatsIn, chooseDepth, dive, MERCHANT_TYPES, mustCharge, runBattery, submarineLog } from './submarine.ts'
import { openSubmarineAction } from './submarineAction.ts'
import { beginHunt, escortsWith, evade } from './submarineHunt.ts'
import { practiceOf } from './submarinePractice.ts'
import { loadedIn, reloadBoat } from './submarineTubes.ts'

/**
 * What a submarine does about an enemy she knows of (`doc/simulation/submarines.md`, "The approach"). She goes by her
 * side's contact, never by where the enemy really is: she closes it under water where it will come to her, runs round it
 * on the surface where her navy did that and she isn't seen, and gives it up when neither will bring her in.
 */

/** She goes for what is reported no further off than this, a boat of a pack for what another of it is after, and one with other work only for what comes to her. */
const GOES_FOR_NMI = 40
const PACK_GOES_NMI = 150
const COMES_TO_HER_NMI = 10
/** A contact older than this is no use to her, and one she has given up on she leaves alone for so long. */
const STALE_SECONDS = 2 * 3600
const GIVEN_UP_SECONDS = 6 * 3600
/** She follows no enemy longer than this. */
const LONGEST_SECONDS = 24 * 3600
/** Closing under water she makes this share of her best there: I-26 made 4 knots after Saratoga, half of hers, and I-168 three. */
const CLOSES_AT = 0.5
/** A course that will not bring her to him within so long is no approach, and by day she waits so long for the dark. */
const MEETS_WITHIN_HOURS = 6
const WAITS_FOR_DARK_HOURS = 3
/** Running round him by day she keeps this far off, where she can just see his masts and he can't see her, coming up at that and staying up no nearer than so much less; and dives on his track this far ahead. */
const STANDS_OFF_NMI = 8.8
const STAYS_UP_NMI = 0.7
const AHEAD_NMI = 13
/** By night, to dive ahead of him, these. */
const NIGHT_OFF_NMI = 5
const NIGHT_AHEAD_NMI = 7
/** The action opens when she is this close, his report being no older than so long. */
const ACTION_WITHIN_NMI = 3
/** An enemy that will pass her under water within this is worth closing: long torpedo range. */
const PASSES_WITHIN_NMI = 2.5
const FRESH_SECONDS = 600
/** An enemy's escorts come out this far for a boat they hold on the surface. Judgement. */
const DRIVEN_OFF_NMI = 6
/** She plots an enemy she has within this, as she closes. */
const PLOTS_WITHIN_NMI = 8

/** The course to meet something holding its course and speed, and how long it will take; undefined where it can't be met. */
export function meet(from: Position, target: Position, heading: number, knots: number, own: number): { course: number; hours: number } | undefined {
  const { east, north } = offsetNmi(from, target)
  const h = (heading * Math.PI) / 180
  const [ve, vn] = [knots * Math.sin(h), knots * Math.cos(h)]
  const a = ve * ve + vn * vn - own * own
  const b = 2 * (east * ve + north * vn)
  const c = east * east + north * north
  let hours: number
  if (Math.abs(a) < 1e-9) {
    if (b >= 0) return undefined
    hours = -c / b
  } else {
    const root = b * b - 4 * a * c
    if (root < 0) return undefined
    hours = Math.min(...[(-b - Math.sqrt(root)) / (2 * a), (-b + Math.sqrt(root)) / (2 * a)].filter(each => each >= 0))
  }
  return Number.isFinite(hours) ? { course: ((Math.atan2(east + ve * hours, north + vn * hours) * 180) / Math.PI + 360) % 360, hours } : undefined
}

/**
 * The course that brings her as near as she can get to something faster that holds its course, and how near that is; undefined
 * once it is past her. Under water she can seldom put herself on a warship's track, and need only come within torpedo range of it.
 */
export function nearestCourse(from: Position, target: Position, heading: number, knots: number, own: number): { course: number; nmi: number } | undefined {
  if (own >= knots) return undefined
  const nmi = distanceNmi(from, target)
  const bow = turnTo(heading, bearingDegrees(target, from))
  const lead = (Math.asin(own / knots) * 180) / Math.PI
  const off = Math.abs(bow) - lead
  if (off >= 90) return undefined
  // Square to the way he moves past her, towards his track.
  const course = heading - (bow < 0 ? -1 : 1) * (90 - lead)
  return { course: (course + 360) % 360, nmi: off <= 0 ? 0 : nmi * Math.sin((off * Math.PI) / 180) }
}

/** Where an enemy should be now, by the last report of him, and how he was steering. */
function reckoned(state: SimState, contact: Contact): { at: Position; heading?: number; knots: number } {
  const heading = contact.heading ?? contact.madeGood?.heading
  const knots = contact.heading === undefined ? (contact.madeGood?.speedKnots ?? 0) : (contact.speedKnots ?? 0)
  if (heading === undefined || knots <= 0) return { at: contact.position, knots: 0 }
  return { at: destination(contact.position, heading, (knots * (state.time - contact.lastSeen)) / 3600), heading, knots }
}

/** What a report is worth to a boat's force, by what it is out after; nought for what it leaves alone. */
function worthOf(state: SimState, world: World, boats: TaskForce, contact: Contact): number {
  const { types } = contact.estimate
  if (!types) return 1
  const present = Object.entries(types).flatMap(([type, count]) => (count > 0 ? [type as ShipType] : []))
  const merchants = present.some(type => MERCHANT_TYPES.has(type))
  const best = Math.max(0, ...present.map(type => WARSHIP_VALUE[type]))
  const boat = boats.shipIds[0]
  if (boat === undefined) return 0
  if ((boats.patrol?.targets ?? (boats.side === 'japan' ? 'warships' : 'merchants')) === 'merchants') return merchants ? 4 : best >= WARSHIP_VALUE.destroyer ? best * 0.5 : 0
  // A boat sent after warships takes merchant ships by her navy's practice.
  if (present.every(type => MERCHANT_TYPES.has(type) || type === 'destroyer' || type === 'escort') && merchants) {
    const practice = practiceOf(world.data, { id: boat, side: boats.side }, state.time).merchantsWhenAfterWarships
    if (practice === 'never' || (practice === 'unescorted' && present.some(type => type === 'destroyer' || type === 'escort'))) return 0
    return 1
  }
  return best >= WARSHIP_VALUE.destroyer ? best : 0
}

/** Whether a force can be gone for at all: not lying in port, under water, or in company with her own side's guns. */
function open(state: SimState, world: World, target: TaskForce): boolean {
  return target.submerged !== true && target.shipIds.length > 0 && !inPort(state, world, target) && target.approach === undefined && !state.submarineActions.some(action => action.boatsId === target.id)
}

/** The enemy a boat's force goes for, if there is one worth it within its reach. */
function goAfter(state: SimState, world: World, boats: TaskForce): void {
  const { patrol } = boats
  const idle = patrol === undefined || patrol.task === 'lifeguard' || patrol.task === 'supply'
  const own = boatsIn(state, boats)
  if (boats.outOfFuel || own.some(boat => boat.shaken) || !own.some(boat => loadedIn(world.data, boat) > 0)) return
  const chased = new Set(patrol?.pack === undefined ? [] : state.taskForces.flatMap(other => (other !== boats && other.patrol?.pack === patrol.pack && other.approach ? [other.approach.contactId] : [])))
  let best: { contact: Contact; target: TaskForce; score: number; nmi: number } | undefined
  for (const contact of state.contacts) {
    if (contact.side !== boats.side || state.time - contact.lastSeen > STALE_SECONDS || Math.abs(contact.position.lat - boats.position.lat) * 60 > PACK_GOES_NMI) continue
    const nmi = distanceNmi(contact.position, boats.position)
    if (nmi > (idle ? COMES_TO_HER_NMI : chased.has(contact.id) ? PACK_GOES_NMI : GOES_FOR_NMI) || (boats.gaveUp?.[contact.taskForceId] ?? -Infinity) > state.time) continue
    const target = state.taskForces.find(each => each.id === contact.taskForceId)
    if (!target || !open(state, world, target)) continue
    const score = worthOf(state, world, boats, contact) / (0.5 + nmi / 8)
    if (score > (best?.score ?? 0)) best = { contact, target, score, nmi }
  }
  if (!best) return
  boats.approach = { contactId: best.contact.id, began: state.time, phase: 'closing', plotted: 0, attacks: 0, before: boats.speedKnots }
  submarineLog.on?.({ kind: 'approach', boats, target: best.target, nmi: distanceNmi(best.target.position, boats.position), knots: best.target.route.length > 0 ? best.target.speedKnots : 0, screen: best.target.shipIds.filter(id => ['destroyer', 'escort'].includes(classOf(world.data, id)?.type ?? '')).length, night: lightAt(state.time, boats.position).daylight < 0.5 })
}

/** A force of boats is done with an enemy: it goes back to what it was about, and leaves him alone for some hours. */
export function giveUp(state: SimState, world: World, boats: TaskForce, targetId: number | undefined, why: string): void {
  if (boats.approach) boats.speedKnots = boats.approach.before
  delete boats.approach
  if (targetId !== undefined) (boats.gaveUp ??= {})[targetId] = state.time + GIVEN_UP_SECONDS
  if (!rejoinRoute(world.mask, boats)) boats.route = []
  submarineLog.on?.({ kind: 'gaveUp', boats, ...(targetId !== undefined && { target: state.taskForces.find(each => each.id === targetId) as TaskForce }), why })
}

/** A place in company with an enemy: so far ahead of him and to one side. */
const beside = (at: Position, heading: number, aheadNmi: number, rightNmi: number): Position => relativePosition(at, heading, aheadNmi, rightNmi)

/** One step of a force's approach: how it steers, how fast, and whether it is up or down. */
function steerApproach(state: SimState, world: World, boats: TaskForce, seconds: number): void {
  const approach = boats.approach as NonNullable<TaskForce['approach']>
  const contact = state.contacts.find(each => each.id === approach.contactId)
  const target = contact && state.taskForces.find(each => each.id === contact.taskForceId)
  const lead = boatsIn(state, boats)[0]
  const shipClass = lead && classOf(world.data, lead.id)
  if (!contact || !target || !lead || !shipClass) return giveUp(state, world, boats, contact?.taskForceId, 'gone')
  if (state.time - contact.lastSeen > STALE_SECONDS) return giveUp(state, world, boats, target.id, 'lost touch')
  if (state.time - approach.began > LONGEST_SECONDS) return giveUp(state, world, boats, target.id, 'too long')
  if (!open(state, world, target) || worthOf(state, world, boats, contact) === 0) return giveUp(state, world, boats, target.id, 'not for her')
  const practice = practiceOf(world.data, lead, state.time)
  const night = lightAt(state.time, boats.position).daylight < 0.5
  const { at, heading, knots } = reckoned(state, contact)
  const nmi = distanceNmi(boats.position, at)
  const under = shipClass.submerged
  const best = shipClass.machinery.maxSpeedKnots - 1
  const fresh = Math.min(...boatsIn(state, boats).map(boat => boat.battery ?? 1)) > KEEPS_BATTERY
  const below = fresh ? (under?.maxSpeedKnots ?? 8) * CLOSES_AT : (under?.atKnots ?? 3)
  if (contact.held && nmi <= PLOTS_WITHIN_NMI && heading !== undefined) approach.plotted += seconds
  if (night) approach.surface ??= nextRandom(state.random, state.seed, 'submarine') < practice.nightSurface
  else delete approach.surface
  const flat = mustCharge(state, boats)
  const forcedDown = (boats.keptDown ?? -Infinity) > state.time

  // Held by his radar or his lookouts while she is up, with escorts to spare: they come for her.
  if (!boats.submerged && nmi <= DRIVEN_OFF_NMI && state.contacts.some(each => each.side === target.side && each.taskForceId === boats.id && each.held) && escortsWith(state, world, target).length > 0) {
    target.submarineAlert = state.time
    beginHunt(state, world, boats, target, boats.position, 'seen')
    return giveUp(state, world, boats, target.id, 'driven off')
  }

  // Close enough, with a fresh report: the attack.
  if (!flat && state.time - contact.lastSeen <= FRESH_SECONDS && distanceNmi(boats.position, target.position) <= ACTION_WITHIN_NMI && !state.engagements.some(engagement => engagement.taskForceIds.includes(target.id))) {
    const surfaced = night && approach.surface === true && !forcedDown
    dive(boats, !surfaced)
    openSubmarineAction(state, world, boats, target, surfaced, approach)
    return
  }

  // Which ways are open to her: on the surface out of his sight, or under water.
  const off = night ? NIGHT_OFF_NMI : STANDS_OFF_NMI
  let up = flat || (!forcedDown && (night ? approach.surface === true || nmi > off : practice.endAround && nmi > off - (approach.phase === 'ahead' ? STAYS_UP_NMI : 0.2)))
  let course = bearingDegrees(boats.position, at)
  let speed = up ? best : below
  approach.phase = 'closing'
  if (heading !== undefined && knots > 0.5) {
    // Her best speed under water lasts her an hour or so: kept for the last of it.
    const sprint = nmi <= PLOTS_WITHIN_NMI && fresh ? (under?.maxSpeedKnots ?? 8) : below
    const near = nearestCourse(boats.position, at, heading, knots, sprint)
    const direct = meet(boats.position, at, heading, knots, night && approach.surface ? best : below)
    if (direct && direct.hours <= MEETS_WITHIN_HOURS && !(up && !approach.surface && direct.hours > 2)) {
      course = direct.course
      speed = night && approach.surface ? best : below
      // Down for it once he is near enough to see her.
      if (!approach.surface && nmi > off && up) speed = best
    } else if (near && near.nmi <= PASSES_WITHIN_NMI && !flat) {
      course = near.course
      speed = sprint
      up = false
    } else if (up && best > knots * 1.1) {
      // Round him on the surface, out of sight, to a place ahead on his track.
      approach.phase = 'ahead'
      const from = offsetNmi(at, boats.position)
      const h = (heading * Math.PI) / 180
      const ahead = from.east * Math.sin(h) + from.north * Math.cos(h)
      const right = from.east * Math.cos(h) - from.north * Math.sin(h)
      const side = right < 0 ? -1 : 1
      const goal = ahead < off * 0.8 ? beside(at, heading, off, side * off) : beside(at, heading, night ? NIGHT_AHEAD_NMI : AHEAD_NMI, side)
      const way = meet(boats.position, goal, heading, knots, best)
      if (!way || way.hours > 2 * MEETS_WITHIN_HOURS) return giveUp(state, world, boats, target.id, 'too fast')
      course = way.course
      speed = best
    } else {
      // Nothing to be done by day. With the dark near she keeps after him under water, and tries again in it.
      const dark = !night && best > knots * 1.1 && lightAt(state.time + WAITS_FOR_DARK_HOURS * 3600, boats.position).daylight < 0.5
      // Where her navy runs round an enemy by day, she lets him draw off out of sight first.
      const opens = !night && practice.endAround && !forcedDown && best > knots * 1.1
      if (!dark && !opens) return giveUp(state, world, boats, target.id, forcedDown ? 'kept down' : 'could not close')
      approach.phase = 'shadowing'
      course = heading
      speed = Math.min(knots, under?.atKnots ?? 3)
    }
  } else if (!up && nmi > PLOTS_WITHIN_NMI && state.time - contact.lastSeen > LONG_SILENT_SECONDS) return giveUp(state, world, boats, target.id, 'lost touch')
  dive(boats, !(up || (night && approach.surface === true && !forcedDown)))
  if (boats.submerged) speed = Math.min(speed, under?.maxSpeedKnots ?? 8)
  boats.speedKnots = speed
  move(world, boats, course, speed, seconds)
}
/** With no course for him and nothing heard for this long, she can't tell where to go. */
const LONG_SILENT_SECONDS = 1800

/** Moves a force of boats on a course of its own, turning from the land. */
export function move(world: World, boats: TaskForce, course: number, knots: number, seconds: number): void {
  boats.heading = clearOfLand(world, boats.position, course)
  const to = destination(boats.position, boats.heading, (knots * seconds) / 3600)
  if (!isLand(world.mask, to.lat, to.lon)) boats.position = to
}

/** Whether a force of boats is about an enemy or a hunter, and not on its route: `step.ts` leaves its movement to `moveSubmarines`. */
export const offHerRoute = (boats: TaskForce): boolean => boats.approach !== undefined || boats.hunted !== undefined

/**
 * Every theatre tick: each submarine force's batteries, tubes and depth, whether it goes for an enemy, and its movement
 * when it is about one or being hunted. One in an action has its ships moved there (`submarineAction.ts`).
 */
export function moveSubmarines(state: SimState, world: World, seconds: number): void {
  for (const boats of state.taskForces) {
    if (boats.submerged === undefined || boats.shipIds.length === 0) continue
    const inAction = state.submarineActions.some(action => action.boatsId === boats.id)
    const thinks = (state.time + boats.id * 60) % DEPTH_EVERY_SECONDS === 0
    if (!inAction) {
      if (boats.hunted) evade(state, world, boats, seconds)
      else if (boats.approach) steerApproach(state, world, boats, seconds)
      else if (thinks) {
        chooseDepth(state, world, boats)
        if (!boats.charging) goAfter(state, world, boats)
      }
    }
    if (boats.gaveUp && thinks) {
      for (const [id, until] of Object.entries(boats.gaveUp)) if (until <= state.time) delete boats.gaveUp[Number(id)]
      if (Object.keys(boats.gaveUp).length === 0) delete boats.gaveUp
    }
    for (const boat of boatsIn(state, boats)) {
      const under = classOf(world.data, boat.id)?.submerged
      const knots = boat.battle?.speedKnots ?? (boats.approach && !boats.hunted ? boats.speedKnots : boats.route.length > 0 || boats.hunted ? (under?.atKnots ?? 3) : 0)
      runBattery(world.data, boat, boats.submerged === true, knots, seconds)
      if (!boats.hunted) reloadBoat(state, world.data, boat)
    }
  }
}

