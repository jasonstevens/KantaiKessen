import { condition, modelOf } from '../combat/damage.ts'
import { gunsKnown } from '../combat/shore.ts'
import { WARSHIP_VALUE } from '../combat/submarine.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { portNow } from '../data/ports.ts'
import type { ShipType } from '../data/schema.ts'
import type { Contact } from '../detect/contacts.ts'
import { tell } from '../detect/messages.ts'
import { foughtFor } from '../land/targets.ts'
import { formTaskForce, sailTo } from '../logistics/convoy.ts'
import { classOf, maxSpeedKnots, rangeNmi, shipsById } from '../logistics/fuel.ts'
import { menOf } from '../logistics/supply.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import type { Risk } from '../unit/admiral.ts'
import { SIDES, type Mission, type Side, type TaskForce } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { isLand, segmentIsClear } from '../world/landMask.ts'
import { findRoute } from '../world/pathfinding.ts'
import { lightAt } from '../world/sky.ts'
import { duskOf, fieldsInUse, portSeen } from './estimate.ts'
import { allowed, holdPlan, notePlan } from './plans.ts'
import { bombardTonight, convoyForDawn } from './bombardment.ts'
import { shellsGuns } from './gunfire.ts'
import { runTonight } from './runs.ts'
import { DAY_DANGER_NMI, HOLDS_THE_DAY, HOURS_UNDER_AIR, NEED, addTypes, coveredByFighters, lengthOf, typesOfShips, weigh } from './risk.ts'
import { GUNSHIPS, aims, cruise, fightersAboard, fitShips, holdsCapitalShip, keepWay, nameOf, onlySubmarines, order, riskAt, standOff, staffRunsOperations, strikingForce, threat, wayLeft } from './theatre.ts'

/**
 * The contested base (`doc/ai.md`, "A contested base"): which bases the two sides are fighting for, as each staff sees
 * it, who holds the day there, and the forces that lie off one by night to meet what comes. The same for both sides,
 * and made of what the side's staff believes.
 */

/** A base one side is fighting the other for, as that side's staff sees it. */
export interface Contest {
  side: Side
  base: string
  since: SimTime
  /** `defend`: the base is the side's. `attack`: it is the enemy's. */
  role: 'attack' | 'defend'
  /** The harbour its gunships lie at (`stations.ts`), and what is wanted there. */
  station?: string
  wanted?: { cruisers: number; destroyers: number }
  /** The base its men and stores are gathered at to go in by night, and how far it is by sea (`runs.ts`). */
  staging?: string
  wayNmi?: number
  /** Men and stores are to go in by night, in warships. */
  runs?: true
  /** When a transport convoy is to be there: the dawn after a bombardment that is to put the field out (`bombardment.ts`). */
  convoyAt?: SimTime
  /** The harbour its fast battleships lie at. */
  heavies?: string
  /** The men the staff wants there of a first landing that goes in by such runs. */
  first?: number
  /** When the last run sailed, and how many in turn the enemy has met. */
  lastRun?: SimTime
  met?: number
  /** The side's men were ashore there, the last the staff knew. */
  ashore?: true
  /** When its men were last thrown back from there. */
  repulsed?: SimTime
  /** The last time it had cause to be one. */
  live: SimTime
}

const HABIT_NIGHTS = 2
const HABIT_SPAN_SECONDS = 7 * SECONDS_PER_DAY
const KEEP_TRYING_SECONDS = 60 * SECONDS_PER_DAY
const CONTEST_ENDS_SECONDS = 14 * SECONDS_PER_DAY
/** Enemy carriers placed this near in the last two days hold the day. */
const CARRIER_REACH_NMI = 300
const CARRIERS_PLACED_SECONDS = 2 * SECONDS_PER_DAY
/** Enemy transports seen this near a base in the last two days are making for it. */
const LANDING_NEAR_NMI = 300
const LANDING_SEEN_SECONDS = 2 * SECONDS_PER_DAY

/** A force lying off a base by night steams a line across the way in, this long, this far off and at this speed. */
const BARRIER_NMI = 5
const BARRIER_LINE_NMI = 10
const BARRIER_KNOTS = 15
/** By day, where the day is the enemy's, it waits this far off. */
const WAIT_NMI = 180
/** It goes in and comes out at two knots under its slowest ship's best, up to this. */
const NIGHT_KNOTS = 28
const BARRIER_HOME_BELOW_FUEL = 0.5
/** Not worth going in for less of the night than this. */
const LEAST_NIGHT_HOURS = 1
const WARNING_FRESH_SECONDS = 3 * 3600
const WARNING_COURSE_DEGREES = 40
const WARNING_OFF_NMI = 400
/** Its speed where the report has none. */
const WARNING_KNOTS = 16
const BARRIER_ODDS = 1
const BARRIER_LEAST = 0.67
/** What oil a force must have to run home at speed, over the straight distance, and how near its port it stops running (judgement). */
const RUN_HOME_MARGIN = 1.5
const RUN_HOME_TO_NMI = 10
const BARRIER_OUT_SECONDS = 4 * SECONDS_PER_DAY
/** Forces for a barrier come from no further than a station does. */
export const STATION_FROM_NMI = 700
/** A covering force goes home this long after the landing it covers has nothing left to land. */
const COVER_AFTER_SECONDS = 2 * SECONDS_PER_DAY
const COVER_NMI = 25
/** A force pulls out when it has lost this share of what it sailed with, by its risk order: sunk, or slowed to half her speed. */
const PULL_OUT_LOST: Record<Risk, number> = { high: 0.5, low: 0.2, medium: 0.33 }
/** And when it is worth less than this share of what it would want to be sent at all, weighed again this often. */
const STAY_SHARE = 0.67
const WEIGHED_AGAIN_SECONDS = 6 * 3600
/** How long a run lies off its base, and about how long a bombardment does. */
const ONE_NIGHT_SECONDS = 3 * 3600

const CARRIERS: ReadonlySet<ShipType> = new Set(['escortCarrier', 'fleetCarrier', 'lightCarrier'])

export function contestFor(state: SimState, side: Side, baseId: string): Contest | undefined {
  return state.contests.find(contest => contest.side === side && contest.base === baseId)
}

/** Nights in the last week on which enemy ships came to a base, as a side saw them. */
export function nightsLately(state: SimState, side: Side, baseId: string): { dusk: SimTime; worth: number }[] {
  return (state.estimates[side].nights[baseId] ?? []).filter(night => state.time - night.dusk < HABIT_SPAN_SECONDS)
}

/** Once a day, before the staff plans: the bases each side's staff takes to be fought over. */
export function dayOfContests(state: SimState, world: World): void {
  for (const side of SIDES) {
    const aimed = new Set(aims(state, world, side).map(each => each.base.id))
    const landed = new Set(state.taskForces.flatMap(taskForce => (taskForce.side === side && taskForce.mission?.kind === 'invade' ? [taskForce.mission.base] : [])))
    const seenComing = new Set<string>()
    for (const contact of state.contacts) {
      if (contact.side !== side || state.time - contact.lastSeen > LANDING_SEEN_SECONDS || !((contact.estimate.types?.transport ?? 0) > 0)) continue
      let nearest: { id: string; nmi: number } | undefined
      for (const base of state.bases) {
        const at = base.side === side ? world.data.bases[base.id]?.position : undefined
        const nmi = at && distanceNmi(at, contact.position)
        if (nmi !== undefined && nmi <= LANDING_NEAR_NMI && (!nearest || nmi < nearest.nmi)) nearest = { id: base.id, nmi }
      }
      if (nearest) seenComing.add(nearest.id)
    }
    for (const base of state.bases) {
      const contest = contestFor(state, side, base.id)
      const mine = base.side === side
      const ashore = !mine && base.ashore?.side === side
      if (contest) {
        contest.role = mine ? 'defend' : 'attack'
        if (mine) delete contest.repulsed
        else if (contest.ashore && !ashore) contest.repulsed = state.time
        if (ashore) contest.ashore = true
        else delete contest.ashore
        if (mine || ashore || !aimed.has(base.id)) delete contest.first
      }
      const live = mine
        ? foughtFor(base) || seenComing.has(base.id) || nightsLately(state, side, base.id).length >= HABIT_NIGHTS
        : ashore || landed.has(base.id) || contest?.first !== undefined || (contest?.repulsed !== undefined && state.time - contest.repulsed < KEEP_TRYING_SECONDS && aimed.has(base.id))
      if (!live) continue
      if (contest) contest.live = state.time
      else state.contests.push({ side, base: base.id, since: state.time, role: mine ? 'defend' : 'attack', ...(ashore && { ashore: true as const }), live: state.time })
    }
  }
  state.contests = state.contests.filter(contest => state.time - contest.live < CONTEST_ENDS_SECONDS).sort((a, b) => a.side.localeCompare(b.side) || a.base.localeCompare(b.base))
}

/** Who holds the air over a base by day, as a side's staff has it. */
export function dayAir(state: SimState, world: World, side: Side, baseId: string): 'both' | 'neither' | 'ours' | 'theirs' {
  const at = world.data.bases[baseId]?.position
  if (!at) return 'neither'
  const theirs = fieldsInUse(state, side).reduce((sum, { base, aircraft }) => {
    const field = world.data.bases[base.id]?.position
    return field !== undefined && distanceNmi(field, at) <= DAY_DANGER_NMI ? sum + aircraft : sum
  }, 0) >= HOLDS_THE_DAY || state.estimates[side].groups.some(group => group.from !== 'list' && state.time - (group.asOf ?? -Infinity) <= CARRIERS_PLACED_SECONDS && [...CARRIERS].some(type => (group.types[type] ?? 0) >= 0.5) && distanceNmi(group.at, at) <= CARRIER_REACH_NMI)
  const ours = coveredByFighters(state, world, side, at, DAY_DANGER_NMI) || state.taskForces.some(taskForce =>
    taskForce.side === side && taskForce.mission !== undefined && taskForce.mission.kind !== 'retire' && 'base' in taskForce.mission && taskForce.mission.base === baseId && taskForce.shipIds.some(id => CARRIERS.has(classOf(world.data, id)?.type as ShipType)))
  return theirs ? (ours ? 'both' : 'theirs') : ours ? 'ours' : 'neither'
}

/** The night at a place that a time falls in, or the next one: when it is dark from and to. */
export function nightAt(time: SimTime, at: Position): { dusk: SimTime; dawn: SimTime } {
  const step = 1800
  const dark = (when: SimTime): boolean => lightAt(when, at).daylight < 0.5
  let dusk = time
  if (dark(time)) while (dark(dusk - step) && time - dusk < SECONDS_PER_DAY) dusk -= step
  else while (!dark(dusk) && dusk - time < SECONDS_PER_DAY) dusk += step
  let dawn = Math.max(time, dusk)
  while (dark(dawn) && dawn - time < 2 * SECONDS_PER_DAY) dawn += step
  return { dusk, dawn }
}

/**
 * When a force that makes so many knots is in the enemy's reach by day for a base's sake: it comes in so as not to be
 * within `DAY_DANGER_NMI` sooner than half the hours of daylight its risk order allows before dusk, and is out of it
 * by the other half after dawn. Undefined where that leaves it nothing of the night worth having.
 */
export function nightHours(time: SimTime, at: Position, knots: number, risk: Risk): { enter: SimTime; leave: SimTime } | undefined {
  const { dusk, dawn } = nightAt(time, at)
  const half = (HOURS_UNDER_AIR[risk] / 2) * 3600
  const across = (DAY_DANGER_NMI / knots) * 3600
  const enter = dusk - half
  const leave = Math.min(dawn, dawn + half - across)
  return leave - (enter + across) >= LEAST_NIGHT_HOURS * 3600 ? { enter, leave } : undefined
}

/** The way the enemy would come to a base: the bearing of his nearest harbour. */
function bearingOfEnemy(state: SimState, world: World, side: Side, at: Position): number {
  let nearest: { at: Position; nmi: number } | undefined
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side === side || !record || portSeen(state, world, side, base) === 'anchorage') continue
    const nmi = distanceNmi(at, record.position)
    if (nmi > 0 && (!nearest || nmi < nearest.nmi)) nearest = { at: record.position, nmi }
  }
  return nearest ? bearingDegrees(at, nearest.at) : 0
}

/** What of a force's fighting worth is left to it: its ships that can still make half their speed. */
function worthLeft(state: SimState, world: World, taskForce: TaskForce): number {
  const index = shipsById(state)
  let worth = 0
  for (const id of taskForce.shipIds) {
    const ship = index.get(id)
    const shipClass = classOf(world.data, id)
    if (!ship || ship.sunk || !shipClass) continue
    const model = ship.damage && modelOf(world.data, id)?.model
    if (model && condition(shipClass, model, ship.damage).maxSpeedKnots < shipClass.machinery.maxSpeedKnots / 2) continue
    worth += WARSHIP_VALUE[shipClass.type]
  }
  return worth
}

/**
 * Why a force sent to a contested base pulls out before its work is done, if it does: it has lost too much of what it
 * sailed with, or what the staff now believes it would meet is more than it could stand up to. Weighed by what the
 * side's staff knows of its own ships and believes of the enemy's, by one rule for both sides.
 */
export function pullsOut(state: SimState, world: World, taskForce: TaskForce, mission: Extract<Mission, { kind: 'barrier' | 'bombard' | 'cover' | 'raid' | 'run' }>): string | undefined {
  const base = state.bases.find(each => each.id === mission.base)
  const at = world.data.bases[mission.base]?.position
  if (!base || !at) return undefined
  // Carriers on a raid lie off it, and it is there that they are weighed, with their fighters against what flies ashore.
  const raid = mission.kind === 'raid'
  const risk = riskAt(state, world, taskForce.side, base, raid ? 'striking' : 'landing')
  const left = worthLeft(state, world, taskForce)
  mission.sailed ??= left
  if (left < mission.sailed * (1 - PULL_OUT_LOST[risk])) return `it has lost ${Math.round((1 - left / mission.sailed) * 100)}% of what it sailed with`
  if (state.time % WEIGHED_AGAIN_SECONDS !== 0 || distanceNmi(taskForce.position, at) > WARNING_OFF_NMI) return undefined
  const others = state.taskForces.filter(each => each !== taskForce && each.side === taskForce.side && each.mission !== undefined && each.mission.kind !== 'retire' && 'base' in each.mission && each.mission.base === mission.base)
  // A run or a bombardment is there for a few hours of one night, and is weighed for those, as it was when it sailed.
  const oneNight = mission.kind === 'run' || mission.kind === 'bombard'
  const arrive = oneNight ? state.time + (wayLeft(taskForce, at) / Math.max(BARRIER_KNOTS, taskForce.speedKnots)) * 3600 : state.time
  const weighing = weigh(state, world, {
    side: taskForce.side, at: raid ? taskForce.position : at, from: taskForce.position, arrive, leave: arrive + (oneNight ? ONE_NIGHT_SECONDS : SECONDS_PER_DAY), risk,
    speedKnots: oneNight ? Math.max(BARRIER_KNOTS, taskForce.speedKnots) : BARRIER_KNOTS,
    ships: typesOfShips(world, [taskForce, ...others].flatMap(each => each.shipIds.map(id => ({ id })))),
    ...(raid && { carrierFighters: fightersAboard(state, world, [taskForce, ...others].flatMap(each => each.shipIds.map(id => ({ id })))) }),
  })
  if (weighing.odds !== undefined && weighing.odds < NEED[risk] * STAY_SHARE) return `the enemy near it is now believed too strong (worth ${weighing.theirs} to its ${weighing.ours})`
  return undefined
}

/** Whether a landing or a relief still has men or stores to put ashore at a base, or is on its way there. */
export function landingOn(state: SimState, side: Side, baseId: string): boolean {
  return state.taskForces.some(taskForce => taskForce.side === side && (taskForce.mission?.kind === 'invade' || taskForce.mission?.kind === 'reinforce') && taskForce.mission.base === baseId && (menOf(taskForce.cargo?.troops ?? []) > 0 || (taskForce.cargo?.suppliesTons ?? 0) > 0))
}

/** Sails a force to a point, or keeps it on its way there, at so many knots. */
export function goTo(world: World, taskForce: TaskForce, to: Position, within: number, knots: number): boolean {
  if (distanceNmi(taskForce.position, to) <= within) return true
  const end = taskForce.route.at(-1)
  if ((!end || distanceNmi(end, to) > Math.max(3, within + 1)) && !sailTo(world, taskForce, to)) return false
  taskForce.speedKnots = knots
  return false
}

/** Whether his aircraft ashore are believed to come at ships at a place by day: near a field of his, or as far off as those seen to sink ships reach. */
export function underHisAir(state: SimState, world: World, side: Side, position: Position): boolean {
  let near = 0
  for (const { base, aircraft, strikers } of fieldsInUse(state, side)) {
    const field = world.data.bases[base.id]?.position
    const nmi = field ? distanceNmi(field, position) : Infinity
    near += nmi <= DAY_DANGER_NMI ? aircraft : nmi <= (strikers?.reachNmi ?? 0) ? (strikers?.aircraft ?? 0) : 0
  }
  return near >= HOLDS_THE_DAY
}

/**
 * A force done off a base runs for home at the speed it was sent at while his bombers are believed to reach it, and is
 * handed over to go home at its ease once clear of them, or where it has not the oil to run. Returns whether it runs.
 */
function runsHome(state: SimState, world: World, taskForce: TaskForce, home: string, knots: number): boolean {
  const to = state.bases.some(each => each.id === home && each.side === taskForce.side) ? world.data.bases[home]?.position : undefined
  if (!to || taskForce.tows?.length || !underHisAir(state, world, taskForce.side, taskForce.position)) return false
  const nmi = distanceNmi(taskForce.position, to)
  const index = shipsById(state)
  const oil = taskForce.shipIds.every(id => {
    const [ship, shipClass] = [index.get(id), classOf(world.data, id)]
    return !ship || ship.sunk || !shipClass || rangeNmi(shipClass, ship.fuelTons, knots) >= nmi * RUN_HOME_MARGIN
  })
  return oil && nmi > RUN_HOME_TO_NMI && (goTo(world, taskForce, to, RUN_HOME_TO_NMI, knots) || taskForce.route.length > 0)
}

/** An hour of a barrier or covering force's work. Returns why it goes home, where it does: '' when it is simply done. */
export function hourOffBase(state: SimState, world: World, taskForce: TaskForce, mission: Extract<Mission, { kind: 'barrier' | 'cover' }>): string | undefined {
  const { side } = taskForce
  const base = state.bases.find(each => each.id === mission.base)
  const at = world.data.bases[mission.base]?.position
  if (!base || !at) return ''
  const knots = Math.max(BARRIER_KNOTS, Math.min(NIGHT_KNOTS, (maxSpeedKnots(world.data, taskForce) ?? BARRIER_KNOTS) - 2))
  if (state.time >= mission.until) return runsHome(state, world, taskForce, mission.home, knots) ? undefined : ''
  if (mission.kind === 'cover' && !landingOn(state, side, mission.base)) mission.until = Math.min(mission.until, state.time + COVER_AFTER_SECONDS)
  if (mission.kind === 'barrier') {
    const index = shipsById(state)
    if (taskForce.shipIds.some(id => (index.get(id)?.fuelTons ?? 0) < (classOf(world.data, id)?.fuel.tons ?? 0) * BARRIER_HOME_BELOW_FUEL)) {
      mission.until = state.time
      return runsHome(state, world, taskForce, mission.home, knots) ? undefined : ''
    }
  }
  const why = pullsOut(state, world, taskForce, mission)
  if (why !== undefined) {
    if (!runsHome(state, world, taskForce, mission.home, knots)) return why
    mission.until = state.time
    tellPullingOut(state, world, taskForce, mission.base, why)
    return undefined
  }
  const bearing = mission.bearing ?? bearingOfEnemy(state, world, side, at)
  const night = lightAt(state.time, at).daylight < 0.5
  const nmi = distanceNmi(taskForce.position, at)
  const steady = (to: Position): number => cruise(state, world, taskForce, (distanceNmi(taskForce.position, to) + distanceNmi(to, world.data.bases[mission.home]?.position ?? to)) * 1.15, 18)
  const theirs = dayAir(state, world, side, mission.base) === 'theirs'
  if (theirs) {
    const hours = nightHours(state.time, at, knots, riskAt(state, world, side, base, 'landing'))
    const approach = (Math.max(0, nmi - DAY_DANGER_NMI) / knots) * 3600
    if (!hours || state.time < hours.enter - approach || state.time >= hours.leave) {
      // By day it waits out of reach, on the side of its own port.
      const wait = standOff(world, mission.base, mission.home, WAIT_NMI)
      const out = nmi < DAY_DANGER_NMI + 5
      if (goTo(world, taskForce, wait, 15, out ? knots : steady(wait))) keepWay(state, world, taskForce, wait, at, mission.home)
      return undefined
    }
  }
  // The guns over the beach are shelled by day, or by night where that is the only time it can be there.
  if (mission.kind === 'cover' && (theirs || !night) && shellsGuns(state, world, taskForce, mission, base, knots)) return undefined
  if (!theirs && mission.kind === 'cover' && !night) {
    const stand = standOff(world, mission.base, mission.home, COVER_NMI)
    if (goTo(world, taskForce, stand, 15, steady(stand))) keepWay(state, world, taskForce, stand, at, mission.home)
    return undefined
  }
  // On its line across the way in, from one end of it to the other.
  // Out of reach of an enemy base's guns, on the side of its own port if the way in is land.
  const guns = base.side === side ? 0 : gunsKnown(state, world, base).nmi
  const clear = guns > 0 ? guns + 1 : 0
  const off = destination(at, bearing, Math.max(BARRIER_NMI, clear))
  const middle = !isLand(world.mask, off.lat, off.lon) ? off : guns > 0 ? standOff(world, mission.base, mission.home, Math.max(COVER_NMI, clear)) : at
  if (distanceNmi(taskForce.position, middle) > BARRIER_LINE_NMI) {
    if (!goTo(world, taskForce, middle, 2, nmi > DAY_DANGER_NMI * 2 ? steady(middle) : knots) && taskForce.route.length === 0) goTo(world, taskForce, at, Math.max(8, clear), knots)
    return undefined
  }
  const bound = taskForce.route.at(-1)
  if (bound && taskForce.speedKnots > 0 && !(guns > 0 && distanceNmi(bound, at) <= guns)) return undefined
  const ends = [90, -90].map(turn => destination(middle, (bearing + turn + 360) % 360, BARRIER_LINE_NMI / 2)).sort((a, b) => distanceNmi(taskForce.position, b) - distanceNmi(taskForce.position, a))
  taskForce.speedKnots = BARRIER_KNOTS
  const end = ends.find(each => !isLand(world.mask, each.lat, each.lon) && segmentIsClear(world.mask, taskForce.position, each))
  if (end) taskForce.route = [end]
  return undefined
}

/** The base an enemy force is making for, by its course as reported: one the side is fighting for before any other. */
export function boundFor(state: SimState, world: World, contact: Contact): { base: BaseState; nmi: number; hours: number } | undefined {
  const heading = contact.madeGood?.heading ?? contact.heading
  if (heading === undefined) return undefined
  const { side } = contact
  const knots = Math.max(5, contact.madeGood?.speedKnots ?? contact.speedKnots ?? WARNING_KNOTS)
  let best: { base: BaseState; nmi: number; hours: number; fought: boolean; off: number } | undefined
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    const fought = contestFor(state, side, base.id) !== undefined
    if (!record || (!fought && (base.side !== side || (menOf(base.garrison) === 0 && !record.airfield && portNow(world.data, base, state.time) === 'anchorage')))) continue
    const nmi = distanceNmi(contact.position, record.position)
    if (nmi > WARNING_OFF_NMI) continue
    const off = Math.abs(((bearingDegrees(contact.position, record.position) - heading + 540) % 360) - 180)
    if (off > WARNING_COURSE_DEGREES) continue
    if (!best || (fought && !best.fought) || (fought === best.fought && (off < best.off || (off === best.off && base.id < best.base.id)))) best = { base, nmi, hours: nmi / knots, fought, off }
  }
  return best && { base: best.base, nmi: best.nmi, hours: best.hours }
}

/** Whether the side has a force out to meet the enemy off a base. */
const metAt = (state: SimState, side: Side, baseId: string): boolean => state.taskForces.some(taskForce => taskForce.side === side && (taskForce.mission?.kind === 'barrier' || taskForce.mission?.kind === 'cover') && taskForce.mission.base === baseId)

/** How far it is by sea from one place to another. */
export function wayBySea(world: World, from: Position, to: Position): number {
  return lengthOf(shortestWay(world, from, to) ?? [from, { lat: -from.lat, lon: from.lon }])
}

/** The shortest way by sea, both ends on it, if there is one: how a force goes that is to be there at a set hour. */
export function shortestWay(world: World, from: Position, to: Position): Position[] | undefined {
  const route = findRoute(world.mask, from, to)
  return route && [from, ...route]
}

/** How finely a way is looked along for guns, in nautical miles. */
const GUNS_LOOK_NMI = 2
/** Guns no further than this from where a force is bound lie across its way in; those further off it can stand clear of. */
const GUNS_ACROSS_NMI = 30

/**
 * Whether ships going from one place to another by sea would pass under coast guns as heavy as their own at an enemy
 * base other than the one they are bound for, as Corregidor's lie across the way in to Manila.
 */
export function passesGuns(state: SimState, world: World, side: Side, from: Position, target: BaseState, ships: readonly ShipState[]): boolean {
  const { data } = world
  const to = data.bases[target.id]?.position
  if (!to) return false
  const own = Math.max(0, ...ships.flatMap(ship => (classOf(data, ship.id)?.main ?? []).map(mount => data.guns[mount.gun]?.calibreMm ?? 0)))
  const batteries = state.bases.flatMap(base => {
    const at = base.side !== side && base !== target ? (data.bases[base.id]?.marker ?? data.bases[base.id]?.position) : undefined
    const known = at && gunsKnown(state, world, base)
    return at && known && known.nmi > 0 && distanceNmi(at, to) <= GUNS_ACROSS_NMI && known.calibreMm >= own ? [{ at, nmi: known.nmi }] : []
  })
  if (batteries.length === 0) return false
  let last = from
  for (const point of findRoute(world.mask, from, to) ?? []) {
    const nmi = distanceNmi(last, point)
    for (const { at, nmi: reach } of batteries) {
      // Only a leg that could come within their reach is looked along.
      if (distanceNmi(last, at) - nmi > reach) continue
      for (let along = 0; along < nmi + GUNS_LOOK_NMI; along += GUNS_LOOK_NMI) {
        if (distanceNmi(destination(last, bearingDegrees(last, point), Math.min(along, nmi)), at) <= reach) return true
      }
    }
    last = point
  }
  return false
}

/**
 * Forms and sails a barrier force for a base, of the lightest ships that are enough for what is expected, from the
 * base's station or another port near it, if it can be there in so many hours and the weighing lets it go.
 */
function sendBarrier(state: SimState, world: World, side: Side, base: BaseState, expected: { worth: number; heavies: boolean; hours: number; bearing?: number; until: SimTime; what: string }): boolean {
  const data = world.data
  const at = data.bases[base.id]?.position
  if (!at) return false
  const station = contestFor(state, side, base.id)?.station
  const ports = state.bases.flatMap(port => {
    const record = data.bases[port.id]
    const nmi = record ? distanceNmi(record.position, at) : Infinity
    return record && port.side === side && port.id !== base.id && !foughtFor(port) && nmi <= STATION_FROM_NMI ? [{ port, nmi, from: record.position }] : []
  }).sort((a, b) => Number(b.port.id === station) - Number(a.port.id === station) || a.nmi - b.nmi || a.port.id.localeCompare(b.port.id))
  const risk = riskAt(state, world, side, base, 'landing')
  for (const { port, nmi: straight, from } of ports) {
    if (straight / Math.max(0.1, expected.hours - 1) > NIGHT_KNOTS) continue
    const knots = straight / Math.max(0.1, expected.hours - 1)
    const fit = fitShips(state, data, port.id, side, base.id).filter(each => {
      const shipClass = classOf(data, each.ship.id)
      return shipClass !== undefined && GUNSHIPS.has(each.type) && shipClass.machinery.maxSpeedKnots >= Math.max(knots, BARRIER_KNOTS) + 2 && rangeNmi(shipClass, each.ship.fuelTons, 20) >= straight * 2.4
    })
    const least = expected.worth * (risk === 'high' ? BARRIER_LEAST * BARRIER_LEAST : BARRIER_LEAST)
    let ships = strikingForce(fit, expected.worth * BARRIER_ODDS, expected.heavies)
    if (ships.length === 0) ships = strikingForce(fit, least, expected.heavies)
    if (ships.length === 0) continue
    if (passesGuns(state, world, side, from, base, ships)) continue
    const speed = Math.max(knots, Math.min(24, ...ships.map(ship => (classOf(data, ship.id)?.machinery.maxSpeedKnots ?? 24) - 2)))
    // By sea it can be far longer: Maizuru to Osaka is round half of Honshu.
    const way = shortestWay(world, from, at)
    if (!way || lengthOf(way) / speed > Math.max(straight / speed, expected.hours - 1) + 0.5) continue
    const arrive = state.time + (lengthOf(way) / speed) * 3600
    const { dawn } = nightAt(arrive, at)
    // Where it would lie off by day within reach of his ship-killers and nobody's cover, it is out for the one night.
    const waits = weigh(state, world, { side, at: standOff(world, base.id, port.id, WAIT_NMI), from: standOff(world, base.id, port.id, WAIT_NMI), arrive: dawn, leave: dawn + SECONDS_PER_DAY / 2, ships: typesOfShips(world, ships), speedKnots: speed, risk: 'low' })
    const out = state.taskForces.filter(each => each.side === side && each.mission !== undefined && each.mission.kind !== 'retire' && 'base' in each.mission && each.mission.base === base.id).flatMap(each => each.shipIds.map(id => ({ id })))
    const going = { side, at, from, way, arrive, ships: addTypes(typesOfShips(world, ships), typesOfShips(world, out)), speedKnots: speed, risk }
    // The way out and the run home count by day as far as his bombers are believed to reach. Where to stay till dawn would
    // leave too much of the run home for daylight, it leaves so much sooner, if that is worth going in for.
    let leave = Math.max(arrive, dawn)
    let weighing = weigh(state, world, { ...going, leave })
    for (let sooner = leave - 3600; weighing.wantsAir && !weighing.wantsShips && sooner >= arrive + ONE_NIGHT_SECONDS; sooner -= 3600) {
      const other = weigh(state, world, { ...going, leave: sooner })
      if (!other.go) continue
      weighing = other
      leave = sooner
    }
    const until = waits.wantsAir || leave < dawn ? Math.min(expected.until, leave) : expected.until
    if (!allowed(state, side, 'barrier', base.id, weighing.go)) {
      holdPlan(state, world, side, 'barrier', base.id, `the force to meet ${expected.what} off ${nameOf(world, base.id)}`, weighing)
      return false
    }
    const force = formTaskForce(state, world, side, port.id, ships, `${nameOf(world, base.id)} night force`)
    if (typeof force === 'string') continue
    order(state, world, force, { kind: 'barrier', base: base.id, home: port.id, until: until, ...(expected.bearing !== undefined && { bearing: expected.bearing }) }, `The staff has sent a force from ${nameOf(world, port.id)} to meet ${expected.what} off ${nameOf(world, base.id)}.`)
    if (!sailTo(world, force, at)) continue
    force.speedKnots = speed
    notePlan(state, world, { side, kind: 'barrier', base: base.id, standing: 'ordered', why: `A force from ${nameOf(world, port.id)} is to lie off ${nameOf(world, base.id)} by night and meet ${expected.what}. ${weighing.why}`, weighing, taskForceIds: [force.id] })
    return true
  }
  return false
}

/** Once an hour: a force goes out to meet the enemy where he is seen coming, and where he has come by night before. */
export function hourOfContest(state: SimState, world: World): void {
  for (const side of SIDES) {
    if (!staffRunsOperations(state, side)) continue
    const coming = state.contacts
      .filter(contact => contact.side === side && contact.level !== 'detected' && state.time - contact.lastSeen <= WARNING_FRESH_SECONDS && !onlySubmarines(contact) && threat(contact) > 0)
      .sort((a, b) => threat(b) - threat(a) || a.id - b.id)
    for (const contact of coming) {
      const bound = boundFor(state, world, contact)
      if (!bound || metAt(state, side, bound.base.id)) continue
      const at = world.data.bases[bound.base.id]?.position as Position
      const hours = bound.hours - (state.time - contact.lastSeen) / 3600
      sendBarrier(state, world, side, bound.base, { worth: threat(contact), heavies: holdsCapitalShip(contact), hours, bearing: bearingDegrees(at, contact.position), until: state.time + Math.max(0, hours) * 3600 + SECONDS_PER_DAY, what: `contact ${contact.id}` })
    }
    for (const contest of state.contests) {
      if (contest.side !== side) continue
      if (contest.convoyAt !== undefined) convoyForDawn(state, world, contest)
      else if (contest.runs) runTonight(state, world, contest)
    }
    // At noon there, for the night to come.
    for (const contest of state.contests) {
      const at = contest.side === side ? world.data.bases[contest.base]?.position : undefined
      const base = state.bases.find(each => each.id === contest.base)
      if (!at || !base || duskOf(state.time, at) === duskOf(state.time - 3600, at)) continue
      if (bombardTonight(state, world, contest)) continue
      const nights = nightsLately(state, side, contest.base)
      if (nights.length < HABIT_NIGHTS || metAt(state, side, contest.base)) continue
      const worth = Math.max(...nights.map(night => night.worth))
      const { dusk } = nightAt(state.time, at)
      sendBarrier(state, world, side, base, { worth, heavies: worth >= WARSHIP_VALUE.battleship * 1.5, hours: Math.max(12, (dusk - state.time) / 3600 + 24), until: state.time + BARRIER_OUT_SECONDS, what: 'the ships that have come there by night' })
    }
  }
}

/** Tells the player that a force the staff runs is pulling out, and why. */
export function tellPullingOut(state: SimState, world: World, taskForce: TaskForce, baseId: string, why: string): void {
  if (taskForce.side !== state.human) return
  tell(state, { side: taskForce.side, kind: 'staffOrder', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position }, detail: `The staff has ordered ${taskForce.name} home from ${nameOf(world, baseId)}: ${why}.`, staff: true })
}
