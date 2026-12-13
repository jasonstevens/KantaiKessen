import { type Condition, condition, modelOf } from '../combat/damage.ts'
import { battleOrder, fittedStations } from '../combat/formation.ts'
import { OPEN_FIRE_SHARE, mainReachYards } from '../combat/gunnery.ts'
import { YARDS_PER_NMI, bearingTo, offsetNmi, rangeYards, relativePosition, turnTo } from '../combat/kinematics.ts'
import { hasTorpedoes, torpedoReachYards } from '../combat/torpedo.ts'
import type { ShipClass } from '../data/schema.ts'
import { classOf } from '../logistics/fuel.ts'
import type { ShipState, SimState, World } from '../state.ts'
import { NIGHT_AVOID_ODDS, NIGHT_SEEK_SHARE, type Objective, doctrineOf, objectiveWeight } from '../unit/admiral.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import type { Position } from '../world/geometry.ts'
import { isLand, segmentIsClear } from '../world/landMask.ts'
import type { Light } from '../world/sky.ts'

/**
 * How ships and task forces fight when no one is giving them orders (`doc/simulation/battle-ai.md`): the enemy's
 * always, and the player's own where they are left to it. It decides from what its side can see, not the truth.
 */

/** How near a force of its own side must be to count in the fight. */
const SUPPORT_YARDS = 40000
/** The range a force tries to fight at by night, in yards, by side: Japanese torpedo doctrine closed further. */
const NIGHT_RANGE = { allies: 8000, japan: 5000 }
/** A force that holds its gunfire for its torpedoes opens fire this long after launching them, or inside this range. */
const TORPEDO_RUN_SECONDS = 150
const POINT_BLANK_YARDS = 5000

export interface ForceShips {
  taskForce: TaskForce
  ships: ShipState[]
}

/** Whether a task force fights on its own: the enemy's always, the player's own where left to it. */
export function isAuto(state: SimState, taskForce: TaskForce): boolean {
  return taskForce.orders?.auto ?? (taskForce.side !== state.human || taskForce.staff === true)
}

/** How many of her main turrets can fire: in action, with shells left. */
function turretsReady(ship: ShipState, turrets: readonly boolean[]): number {
  return turrets.filter((working, index) => working && (ship.rounds === undefined || (ship.rounds[index] ?? 0) >= 1)).length
}

/** What a ship is worth in a gun action: her displacement, less what of her main battery is out of action or out of shells. Carriers count for nothing. */
function fightingValue(world: World, ship: ShipState): number {
  const found = modelOf(world.data, ship.id)
  if (!found || found.shipClass.main.length === 0) return 0
  const now = condition(found.shipClass, found.model, ship.damage)
  return found.model.displacementTons * (turretsReady(ship, now.turrets) / now.turrets.length) * (now.maxSpeedKnots > 5 ? 1 : 0.5)
}

/** The fastest a force can go together: its slowest ship still fit to keep up. */
export function forceSpeed(world: World, ships: ShipState[]): number {
  let speed = Infinity
  let fastest = 0
  const speeds = ships.map(ship => {
    const found = modelOf(world.data, ship.id)
    return found ? condition(found.shipClass, found.model, ship.damage).maxSpeedKnots : 0
  })
  for (const knots of speeds) fastest = Math.max(fastest, knots)
  // A ship that can't make half of what the others can falls out; the force doesn't wait for her.
  for (const knots of speeds) if (knots >= fastest * 0.5) speed = Math.min(speed, knots)
  return Number.isFinite(speed) ? speed : 0
}

/** A course is clear if there is no land these distances along it, as far as the ship looks. */
const LOOK_AHEAD_NMI = [0.02, 0.1, 0.3, 0.7, 1.2, 2, 3]

/**
 * Turns a course away from land close ahead, looking as far as `reachNmi` (three miles; a ship closing her station
 * looks only as far as it, so a shore beyond doesn't turn her off it). Where every course has land close ahead she
 * keeps hers, and is stopped short of the shore if she would run onto it (`engagement.ts`).
 */
export function clearOfLand(world: World, from: Position, heading: number, reachNmi = 3): number {
  const looks = LOOK_AHEAD_NMI.filter((nmi, index) => index === 0 || nmi <= reachNmi)
  for (const turn of [0, 30, -30, 60, -60, 90, -90, 135, -135, 180]) {
    const course = (heading + turn + 360) % 360
    if (looks.every(nmi => {
      const ahead = relativePosition(from, course, nmi, 0)
      return !isLand(world.mask, ahead.lat, ahead.lon)
    })) return course
  }
  return heading
}

/**
 * The course for a force's guide to steer along its route, from where she is: waypoints she has reached are passed.
 * Where the way to the next is clear water she steers straight for it; where land lies across it (she has been
 * fighting off her route) she heads for it all the same, turning from the land she meets, and the route is found
 * afresh by sea once the force is out of action (`rejoinRoute`). Undefined when it has no route left.
 */
function routeCourse(world: World, taskForce: TaskForce, from: Position): number | undefined {
  while (taskForce.route[0] && rangeYards(from, taskForce.route[0]) < 1000) taskForce.route.shift()
  const next = taskForce.route[0]
  if (!next) return undefined
  const bearing = bearingTo(from, next)
  return segmentIsClear(world.mask, from, next) ? bearing : clearOfLand(world, from, bearing)
}

/** A ship plainly finished: abandoned, or stopped and burning. Ships and forces leave her for those still fighting. */
export function finished(ship: ShipState): boolean {
  return ship.damage?.abandoned !== undefined || ((ship.battle?.speedKnots ?? 0) < 2 && (ship.damage?.fire.some(fire => fire > 0.5) ?? false))
}

/** A force's guide in action: the first ship of its battle order with it and not conned by the player, else any ship with it. */
export function guideOf(world: World, force: ForceShips): ShipState | undefined {
  const byId = new Map(force.ships.map(ship => [ship.id, ship]))
  return battleOrder(world.data, force.taskForce).map(id => byId.get(id)).find(ship => ship?.battle && !ship.conned) ?? force.ships.find(ship => ship.battle)
}

/** Decides what a task force does in an engagement: the course and speed its guide steers, and whether its guns are free. */
export function forceAi(state: SimState, world: World, force: ForceShips, enemies: ForceShips[], light: Light, friends: ForceShips[] = []): void {
  const { taskForce, ships } = force
  const guide = ships.find(ship => ship.battle)
  if (!guide?.battle) return
  // The ship that steers the force's course (`steer`), from whose place a route is followed.
  const leader = (guideOf(world, force) ?? guide).battle ?? guide.battle
  const previous = taskForce.battle
  const orders = taskForce.orders
  const moving = taskForce.route.length > 0 && !taskForce.outOfFuel
  const topSpeed = forceSpeed(world, ships)

  if (!isAuto(state, taskForce)) {
    // A course ordered is steered clear of land; the route's way is clear water already.
    const along = orders?.heading === undefined ? routeCourse(world, taskForce, leader.position) : undefined
    const heading = along ?? clearOfLand(world, guide.battle.position, orders?.heading ?? guide.battle.heading)
    const speedKnots = taskForce.outOfFuel ? 0 : (orders?.speedKnots ?? (along !== undefined || orders?.heading !== undefined ? taskForce.speedKnots : 0))
    taskForce.battle = { heading, speedKnots: Math.min(speedKnots, topSpeed), mode: 'orders', gunsFree: true }
    return
  }

  const inSight = enemies.flatMap(enemy => enemy.ships).filter(ship => ship.battle?.seen)
  // Ships still fighting come first; a force all of whose ships in sight are finished is left for the next.
  const seen = inSight.filter(ship => !finished(ship))
  const done = new Set(enemies.filter(enemy => enemy.ships.some(ship => ship.battle?.seen) && enemy.ships.every(ship => !ship.battle?.seen || finished(ship))).map(enemy => enemy.taskForce.id))
  const from = guide.battle.position
  const contact = state.contacts
    .filter(candidate => candidate.side === taskForce.side && candidate.held && !done.has(candidate.taskForceId) && enemies.some(enemy => enemy.taskForce.id === candidate.taskForceId))
    .sort((a, b) => rangeYards(from, a.position) - rangeYards(from, b.position) || a.id - b.id)[0]
  if (seen.length === 0 && !contact) {
    // Nothing known of the enemy: carry on.
    const along = previous?.mode === 'retire' ? undefined : routeCourse(world, taskForce, leader.position)
    const heading = along ?? clearOfLand(world, guide.battle.position, previous?.mode === 'retire' ? previous.heading : guide.battle.heading)
    taskForce.battle = { heading, speedKnots: previous?.mode === 'retire' ? topSpeed : moving ? Math.min(taskForce.speedKnots, topSpeed) : 0, mode: previous?.mode === 'retire' ? 'retire' : 'close', gunsFree: previous?.gunsFree ?? !(taskForce.side === 'japan' && light.daylight < 0.5), ...(previous?.torpedoesAt !== undefined && { torpedoesAt: previous.torpedoesAt }), ...(previous?.opening !== undefined && { opening: previous.opening }) }
    return
  }

  const mine = ships.reduce((sum, ship) => sum + fightingValue(world, ship), 0)
  // It weighs the fight with the forces of its own side that are in it and standing: destroyers do not run from
  // battleships their own battle line is there to meet.
  const beside = friends
    .filter(friend => friend.taskForce.battle?.mode !== 'retire' && friend.ships.some(ship => ship.battle && rangeYards(from, ship.battle.position) < SUPPORT_YARDS))
    .reduce((sum, friend) => sum + friend.ships.reduce((value, ship) => value + fightingValue(world, ship), 0), 0)
  const own = mine === 0 ? 0 : mine + beside
  const against = seen.length > 0 ? seen.reduce((sum, ship) => sum + fightingValue(world, ship), 0) : (contact?.estimate.count ?? 1) * 6000
  const far = (ship: ShipState): number => rangeYards(from, (ship.battle as NonNullable<typeof ship.battle>).position)
  const nearest = seen.reduce<ShipState | undefined>((best, ship) => (!best || far(ship) < far(best) ? ship : best), undefined)
  const aim = nearest?.battle?.position ?? (contact as NonNullable<typeof contact>).position
  const yards = rangeYards(guide.battle.position, aim)
  const bearing = bearingTo(guide.battle.position, aim)
  const night = light.daylight < 0.5
  // The admiral's character and standing orders (`doc/admirals.md`): the odds he will fight at, by day and by
  // night, and the damage he will take before he breaks off.
  const doctrine = doctrineOf(state, world, taskForce)
  const opening = previous?.opening ?? mine
  const ratio = doctrine.retireRatio * (night && doctrine.night === 'seek' ? NIGHT_SEEK_SHARE : 1)
  const shunsNight = night && doctrine.night === 'avoid' && own < against * NIGHT_AVOID_ODDS
  const hurt = doctrine.damageLimit !== undefined && opening > 0 && mine < opening * (1 - doctrine.damageLimit)

  if (previous?.mode === 'retire' || own < against * ratio || own === 0 || shunsNight || hurt) {
    taskForce.battle = { heading: clearOfLand(world, guide.battle.position, (bearing + 180) % 360), speedKnots: topSpeed, mode: 'retire', gunsFree: true, opening }
    return
  }

  let reach = 0
  let torpedoReach = 0
  let torpedoes = false
  for (const ship of ships) {
    const shipClass = classOf(world.data, ship.id)
    if (!shipClass) continue
    reach = Math.max(reach, mainReachYards(world.data, shipClass))
    if (hasTorpedoes(ship, shipClass)) {
      torpedoes = true
      torpedoReach = Math.max(torpedoReach, torpedoReachYards(world, shipClass))
    }
  }
  const preferred = night ? NIGHT_RANGE[taskForce.side] : Math.min(20000, Math.max(10000, reach * 0.6))
  let heading: number
  let mode: 'close' | 'engage'
  // Once broadside on, it stays so until the range has opened well beyond what it wants.
  if (yards > preferred * (previous?.mode === 'engage' ? 1.6 : 1.2)) {
    heading = bearing
    mode = 'close'
  } else {
    // Broadside on, on whichever side is the smaller turn, edging in or out to hold the range.
    const edge = Math.max(-30, Math.min(30, ((yards - preferred) / preferred) * 90))
    const toStarboard = (bearing + 90 - edge + 360) % 360
    const toPort = (bearing - 90 + edge + 360) % 360
    heading = Math.abs(turnTo(guide.battle.heading, toStarboard)) <= Math.abs(turnTo(guide.battle.heading, toPort)) ? toStarboard : toPort
    mode = 'engage'
  }

  // Japanese night doctrine: torpedoes first, and no gunfire to give the force away until they are running.
  const torpedoesAt = previous?.torpedoesAt
  let gunsFree = previous?.gunsFree ?? !(taskForce.side === 'japan' && night && torpedoes)
  if (!gunsFree) {
    const own = new Set(ships.map(ship => ship.id))
    const firedOn = state.salvos.some(salvo => own.has(salvo.targetId)) || ships.some(ship => ship.damage !== undefined)
    gunsFree = firedOn || yards < POINT_BLANK_YARDS || (torpedoesAt !== undefined && state.time - torpedoesAt >= TORPEDO_RUN_SECONDS) || !torpedoes
  }
  taskForce.battle = { heading: clearOfLand(world, guide.battle.position, heading), speedKnots: topSpeed, mode, gunsFree, opening, ...(torpedoesAt !== undefined && { torpedoesAt }) }
}

/** The helm of each ship of a task force: the guide steers the force's course, the rest keep station on her. */
export function steer(state: SimState, world: World, force: ForceShips): void {
  const { taskForce, ships } = force
  const intent = taskForce.battle
  if (!intent) return
  const guide = guideOf(world, force)
  if (!guide?.battle) return
  // Stations fitted to the water about the guide where she is now: the formation narrows or forms column in confined water.
  const places = new Map(fittedStations(world.data, world.mask, taskForce, guide.battle.position, guide.battle.heading, guide.id).map(station => [station.shipId, station]))
  for (const ship of ships) {
    const battle = ship.battle
    if (!battle) continue
    if (ship.conned && ship.helm) {
      battle.orderedHeading = ship.helm.heading
      battle.orderedSpeed = ship.helm.speedKnots
      continue
    }
    if (battle.combingUntil !== undefined) {
      // Combing the tracks, she still keeps off the shore close ahead.
      if (battle.combingUntil > state.time) {
        battle.orderedHeading = clearOfLand(world, battle.position, battle.orderedHeading, COMBING_LOOK_NMI)
        continue
      }
      delete battle.combingUntil
    }
    if (ship === guide) {
      battle.orderedHeading = intent.heading
      battle.orderedSpeed = intent.speedKnots
      continue
    }
    const place = places.get(ship.id)
    if (!place) continue
    const course = place.heading ?? guide.battle.heading
    const station = relativePosition(guide.battle.position, guide.battle.heading, place.ahead, place.right)
    const error = offsetNmi(battle.position, station)
    const h = (course * Math.PI) / 180
    const alongNmi = error.east * Math.sin(h) + error.north * Math.cos(h)
    const offNmi = Math.hypot(error.east, error.north)
    if (offNmi < 0.03) {
      battle.orderedHeading = course
      battle.orderedSpeed = guide.battle.speedKnots
      continue
    }
    // Steer for a point ahead of the station, so she slides into it on her course there, looking no further for land than it.
    const aim = relativePosition(station, course, Math.max(0.3, offNmi), 0)
    battle.orderedHeading = clearOfLand(world, battle.position, bearingTo(battle.position, aim), offNmi)
    battle.orderedSpeed = Math.max(0, guide.battle.speedKnots + Math.max(-8, Math.min(8, alongNmi * 40)))
  }
}

/** A ship combing torpedo tracks looks this far ahead for land: a minute's steaming. */
const COMBING_LOOK_NMI = 0.7

/**
 * The enemy ship a ship fires on: one her side can see and her guns reach, the nearest that others aren't already
 * on, a ship of her admiral's objectives counting as nearer.
 */
export function chooseTarget(world: World, taskForce: TaskForce, ship: ShipState, shipClass: ShipClass, enemies: ShipState[], firingOn: Map<string, number>, objectives: readonly Objective[] = []): string | undefined {
  const battle = ship.battle
  if (!battle) return undefined
  // Only what she could fire on now: inside the range her guns open at with shells left for them, or her torpedoes' run.
  const found = modelOf(world.data, ship.id)
  const shells = found !== undefined && turretsReady(ship, condition(found.shipClass, found.model, ship.damage).turrets) > 0
  const reach = Math.max(shells ? mainReachYards(world.data, shipClass) * OPEN_FIRE_SHARE : 0, hasTorpedoes(ship, shipClass) ? Math.min(torpedoReachYards(world, shipClass) * 0.5, 12000) : 0)
  if (reach === 0 || ship.damage?.abandoned !== undefined) return undefined
  const visible = enemies.filter(enemy => enemy.battle?.seen && !enemy.sunk)
  if (ship.conned && ship.orderedTargetId !== undefined && visible.some(enemy => enemy.id === ship.orderedTargetId)) return ship.orderedTargetId
  const ordered = taskForce.orders?.targetTaskForceId
  const preferred = ordered === undefined ? [] : visible.filter(enemy => enemy.taskForceId === ordered)
  let best: string | undefined
  let bestScore = Infinity
  for (const enemy of preferred.length > 0 ? preferred : visible) {
    const yards = rangeYards(battle.position, (enemy.battle as NonNullable<typeof enemy.battle>).position)
    if (yards > reach) continue
    // A ship that is finished is left to sink while others still fight.
    // She stays on the target she has unless another is much the better: a new one means finding the range again.
    const mine = enemy.id === battle.targetId
    const others = (firingOn.get(enemy.id) ?? 0) - (mine ? 1 : 0)
    // The heavier ship is the greater danger and the better target: a cruiser is fired on before a destroyer several times nearer.
    const tons = modelOf(world.data, enemy.id)?.model.displacementTons ?? 10000
    const weight = objectives.length === 0 ? 1 : objectiveWeight(objectives, classOf(world.data, enemy.id)?.type)
    const score = yards * (1 + 0.15 * others) * (mine ? 0.6 : 1) * (finished(enemy) ? 4 : 1) * (10000 / tons) * weight
    if (score < bestScore) {
      best = enemy.id
      bestScore = score
    }
  }
  return best
}

/** Whether a ship left to herself should fire her torpedoes at her target now. */
export function shouldLaunch(state: SimState, world: World, taskForce: TaskForce, ship: ShipState, shipClass: ShipClass, state_: Condition, target: ShipState): boolean {
  if (!ship.battle || !target.battle || !hasTorpedoes(ship, shipClass) || !state_.torpedoMounts.some(Boolean)) return false
  const yards = rangeYards(ship.battle.position, target.battle.position)
  const reach = torpedoReachYards(world, shipClass)
  const ordered = taskForce.orders?.launchOrdered
  if (ordered !== undefined && state.time - ordered < 600) return yards < reach * 0.8
  if (!isAuto(state, taskForce) || ship.conned) return false
  // At a target worth them, inside half their run, and not at one that is already finished. A force breaking off
  // fires them too, to cover its turn away, as Tanaka's destroyers did off Tassafaronga.
  return yards < Math.min(reach * 0.5, 12000) && target.damage?.abandoned === undefined
}

export { YARDS_PER_NMI }
