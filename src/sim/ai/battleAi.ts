import { type Condition, condition, modelOf } from '../combat/damage.ts'
import { finished } from '../combat/finished.ts'
import { battleOrder, fittedStations } from '../combat/formation.ts'
import { OPEN_FIRE_SHARE, mainReachYards } from '../combat/gunnery.ts'
import { YARDS_PER_NMI, bearingTo, offsetNmi, rangeYards, relativePosition, turnTo } from '../combat/kinematics.ts'
import { type NightDoctrine, nightDoctrine } from '../combat/light.ts'
import { RELOAD_SECONDS, hasTorpedoes, torpedoReachYards } from '../combat/torpedo.ts'
import type { ShipClass, ShipType } from '../data/schema.ts'
import { shipRecord } from '../data/ships.ts'
import { type Contact, radarFit } from '../detect/contacts.ts'
import { classOf } from '../logistics/fuel.ts'
import type { ShipState, SimState, World } from '../state.ts'
import { NIGHT_AVOID_ODDS, NIGHT_SEEK_SHARE, type Objective, STANDARD_DOCTRINE, doctrineOf, objectiveWeight } from '../unit/admiral.ts'
import { tellArrived } from '../detect/messages.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import type { Position } from '../world/geometry.ts'
import { isLand, seaRoundNmi, segmentIsClear } from '../world/landMask.ts'
import type { Light } from '../world/sky.ts'
import { dangerous, hasCarrier } from './keepClear.ts'

/**
 * How ships and task forces fight when no one is giving them orders (`doc/simulation/battle-ai.md`): the enemy's
 * always, and the player's own where they are left to it. It decides from what its side can see, not the truth.
 */

/** How near a force of its own side must be to count in the fight. */
const SUPPORT_YARDS = 40000
/** A ship known only by the flash of her guns is taken for no more than this, in tons. */
const FLASH_TONS = 4000
/** What a ship of a type reported is reckoned at, in tons, and one of no known type. */
const REPORTED_TONS: Partial<Record<ShipType, number>> = { battlecruiser: 32000, battleship: 35000, destroyer: 2300, escort: 1200, heavyCruiser: 12000, lightCruiser: 7500 }
const UNKNOWN_TONS = 4000
/** What destroyers with their torpedoes aboard weigh against an enemy, as so many times their guns, by night and by day. */
const TORPEDO_WORTH = { day: 2, night: 6 }
/** The range a force tries to fight at by night, in yards, by side: Japanese torpedo doctrine closed further. */
const NIGHT_RANGE = { allies: 8000, japan: 5000 }
/**
 * With a radar plot and guns laid by radar, it fights by night at this share of their reach instead, within these
 * limits: beyond the further its fall of shot can't be seen, and Washington's battle with Kirishima was at 8,400.
 */
const PLOT_REACH_SHARE = 0.45
const PLOT_YARDS = [10000, 12000] as const
/** By day it fights at this share of its guns' reach, within these limits: closing further costs more than it gains. */
const DAY_REACH_SHARE = 0.75
const DAY_YARDS = [10000, 26000] as const
/** A force that holds its gunfire for its torpedoes opens fire this long after launching them, or inside this range. */
const TORPEDO_RUN_SECONDS = 150
const POINT_BLANK_YARDS = 3000
/**
 * Torpedoes are fired inside this range, in yards, by day and by night and by side: a destroyer attack closes to it and
 * no further. Japan's torpedoes ran further and were fired from further off: at 15,000 yards by day in the Java Sea,
 * and at 9,000 by her cruisers that night, by the American narrative of it.
 */
const TORPEDO_YARDS = { allies: { day: 9000, night: 7500 }, japan: { day: 16000, night: 9000 } }
/** Destroyers that have fired turn away and keep this far off, by night and by day, until their tubes are loaded again. */
const STAND_OFF_YARDS = { day: 16000, night: 12000 }
/** By night a force drawing off fires its guns only at an enemy nearer than this: their flashes would give it away. */
const DRAWING_OFF_FIRE_YARDS = 5000
/**
 * How long a night action holds together for a force: it is broken off after this many seconds in action with nothing
 * going wrong, and sooner as things do (`confuse`). The actions of 1942 were over in 25 to 40 minutes.
 */
const NIGHT_ACTION_SECONDS = 2700
/** A force that has fought at night and seen nothing of the enemy for this long lets him go. */
const LOST_HIM_SECONDS = 480
/** A ship that can't make this share of her force's speed, or has lost this share of what she fights with, falls out. */
const FALLS_OUT_SPEED = 0.6
/** Until the enemy has once been this near, a force's grip on a night action loosens at only this rate: it spars from good order. */
const SPARRING_YARDS = 9000
const SPARRING_RATE = 0.35
/** A force in action holds its course until it wants to alter by this much, in degrees. */
const STEADY_DEGREES = 15
/**
 * How long the commander of a force caught unready by night goes on as he was when other ships than his own are hit,
 * not knowing friend from enemy. The searchlights came on the northern cruisers at Savo at 01:55, Riefkohl thought they
 * might be friendly, and Vincennes began her turn at 02:00 (ONI's narrative of the battle).
 */
const GRASPS_SECONDS = 300
/** With the enemy no further than this from the beam, and the range no further than this share from what it wants, it stands on. */
const HOLDS_ABEAM_DEGREES = 45
const HOLDS_RANGE_SHARE = 0.3
/**
 * A line of battle fights by night at this share of its best speed: Callaghan's, Scott's and Wright's went in at 18 to
 * 20 knots, Lee's at 17 to 26, and Mikawa's and Goto's at 26.
 */
const NIGHT_SPEED = 0.7
/** In choosing which way to turn, a degree away from the enemy's own course counts as this much of a degree of helm. */
const WITH_THE_ENEMY = 0.75
/** And a degree away from the way it was going, this much: it fights along its way when it can. */
const ON_HIS_WAY = 0.5
/** Enemies nearer than this at night are in among the force, in yards. */
const MELEE_YARDS = 4000

export interface ForceShips {
  taskForce: TaskForce
  ships: ShipState[]
}

/** Whether a task force fights on its own: the enemy's always, the player's own where left to it. */
export function isAuto(state: SimState, taskForce: TaskForce): boolean {
  return taskForce.orders?.auto ?? (taskForce.side !== state.human || taskForce.staff === true)
}

/** What a contact out of sight is reckoned to weigh in a gun action, from its report. */
function estimatedTons(contact: Contact | undefined): number {
  const types = contact?.estimate.types
  if (!types) return (contact?.estimate.count ?? 1) * UNKNOWN_TONS
  return Object.entries(types).reduce((sum, [type, count]) => sum + count * (REPORTED_TONS[type as ShipType] ?? 0), 0)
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
  if (Math.max(...looks) < seaRoundNmi(world.mask, from)) return (heading + 360) % 360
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
export function routeCourse(world: World, taskForce: TaskForce, from: Position): number | undefined {
  while (taskForce.route[0] && rangeYards(from, taskForce.route[0]) < 1000) taskForce.route.shift()
  const next = taskForce.route[0]
  if (!next) return undefined
  const bearing = bearingTo(from, next)
  return segmentIsClear(world.mask, from, next) ? bearing : clearOfLand(world, from, bearing)
}

/** A force's guide in action: the first ship of its battle order with it and not conned by the player, else any ship with it. */
export function guideOf(world: World, force: ForceShips): ShipState | undefined {
  const byId = new Map(force.ships.map(ship => [ship.id, ship]))
  return battleOrder(world.data, force.taskForce).map(id => byId.get(id)).find(ship => ship?.battle && !ship.conned && !ship.battle.fallenOut && ship.damage?.abandoned === undefined) ?? force.ships.find(ship => ship.battle)
}

/** Whether a force is destroyers alone, or with a light cruiser or two to lead them: one that fights with torpedoes. */
function torpedoCraft(world: World, ships: readonly ShipState[]): boolean {
  let destroyers = 0
  let leaders = 0
  for (const ship of ships) {
    const shipClass = classOf(world.data, ship.id)
    if (shipClass?.type === 'destroyer') destroyers++
    else if (shipClass?.type === 'lightCruiser' && shipClass.torpedoes.length > 0) leaders++
    else return false
  }
  return destroyers >= 2 && destroyers >= leaders * 2
}

/** The night doctrine of a force: that of the navy of its guide. */
function nightDoctrineOf(state: SimState, world: World, guide: ShipState): NightDoctrine | undefined {
  const navy = shipRecord(world.data, guide.id)?.navy
  return navy && nightDoctrine(world.data, navy, state.time, guide.id)
}

/** Whether a ship is too badly hurt to keep her place in action: she can't keep up, or has nothing left to fight with. */
function mustFallOut(world: World, ship: ShipState, topSpeed: number): boolean {
  const found = modelOf(world.data, ship.id)
  if (!found || !ship.damage) return false
  const now = condition(found.shipClass, found.model, ship.damage)
  if (now.maxSpeedKnots < topSpeed * FALLS_OUT_SPEED) return true
  return found.shipClass.main.length > 0 && turretsReady(ship, now.turrets) === 0 && !(hasTorpedoes(ship, found.shipClass) && now.torpedoMounts.some(Boolean))
}

/**
 * How much further a night action has gone to pieces for a force since it was last asked, as a share of the whole. It
 * goes by the time in action, and faster with ships out of touch of their guide, ships lost or hurt, and the enemy in
 * among them; slower for a force with a radar plot, which knows where everyone is.
 */
function confuse(force: ForceShips, guide: ShipState, yards: number, closed: boolean, lostShare: number, plot: boolean, seconds: number): number {
  const at = (guide.battle as NonNullable<ShipState['battle']>).position
  const reach = 2000 + 700 * force.ships.length
  const astray = force.ships.filter(ship => ship.battle && rangeYards(at, ship.battle.position) > reach).length / Math.max(1, force.ships.length)
  const guideHurt = guide.damage === undefined ? 0 : Math.min(1, guide.damage.shellHits / 15 + guide.damage.torpedoHits / 2)
  const rate = (closed ? 1 : SPARRING_RATE) + 1.5 * astray + (yards < MELEE_YARDS ? 0.75 : 0) + 2 * lostShare + 0.75 * guideHurt
  return ((seconds / NIGHT_ACTION_SECONDS) * rate) / (plot ? 2.5 : 1)
}

/** The course that opens the range from every enemy in sight, the nearer counting the more; from the one known of, right away. */
function awayFrom(from: Position, seen: readonly ShipState[], bearing: number): number {
  let east = 0
  let north = 0
  for (const ship of seen) {
    const offset = offsetNmi(from, (ship.battle as NonNullable<ShipState['battle']>).position)
    const nmi = Math.max(0.5, Math.hypot(offset.east, offset.north))
    east -= offset.east / nmi ** 2
    north -= offset.north / nmi ** 2
  }
  return Math.hypot(east, north) < 1e-6 ? (bearing + 180) % 360 : ((Math.atan2(east, north) * 180) / Math.PI + 360) % 360
}

/** Decides what a task force does in an engagement: the course and speed its guide steers, and whether its guns are free. */
export function forceAi(state: SimState, world: World, force: ForceShips, enemies: ForceShips[], light: Light, friends: ForceShips[] = []): void {
  const { taskForce, ships } = force
  const previous = taskForce.battle
  const orders = taskForce.orders
  const moving = taskForce.route.length > 0 && !taskForce.outOfFuel
  const topSpeed = forceSpeed(world, ships.filter(ship => ship.damage?.abandoned === undefined))
  // A ship too badly hurt falls out, the guide too: the next astern leads on, and the force doesn't stop with her.
  for (const ship of ships) {
    if (!ship.battle) continue
    if (mustFallOut(world, ship, topSpeed)) ship.battle.fallenOut = true
    else delete ship.battle.fallenOut
  }
  const guide = guideOf(world, force)
  if (!guide?.battle) return
  const leader = guide.battle

  if (!isAuto(state, taskForce)) {
    // A course ordered is steered clear of land; the route's way is clear water already.
    const along = orders?.heading === undefined ? routeCourse(world, taskForce, leader.position) : undefined
    // There, with the enemy near: its side is told as it would be with nobody about.
    if (moving && taskForce.route.length === 0) tellArrived(state, taskForce)
    const heading = along ?? clearOfLand(world, guide.battle.position, orders?.heading ?? guide.battle.heading)
    const speedKnots = taskForce.outOfFuel ? 0 : (orders?.speedKnots ?? (along !== undefined || orders?.heading !== undefined ? taskForce.speedKnots : 0))
    taskForce.battle = { heading, speedKnots: Math.min(speedKnots, topSpeed), mode: 'orders', gunsFree: true }
    return
  }

  // A force caught unready goes on as it was until it is hit, and by night until its commander has grasped by whom,
  // which he does at once when it is his own ship; then it turns away while its crews close up.
  const grasps = light.daylight < 0.5 && guide.damage === undefined ? GRASPS_SECONDS : 0
  const unready = (taskForce.readyAt ?? Infinity) > state.time
  const caught = unready && ships.some(ship => ship.damage !== undefined) && state.time - (taskForce.caughtAt ?? state.time) >= grasps
  const inSight = (unready && !caught ? [] : enemies.flatMap(enemy => enemy.ships).filter(ship => ships.some(own => own.battle?.sees?.[ship.id])))
  // What its own ships can make out: a commander doesn't know what others see. Ships still fighting come first; a force all of whose ships in sight are finished is left for the next.
  const seen = inSight.filter(ship => !finished(ship))
  const done = new Set(enemies.filter(enemy => enemy.ships.some(ship => ship.battle?.seen) && enemy.ships.every(ship => !ship.battle?.seen || finished(ship))).map(enemy => enemy.taskForce.id))
  const from = guide.battle.position
  const contact = (unready && !caught && taskForce.readyAt !== undefined && taskForce.readyAt > state.time + 600 ? [] : state.contacts)
    .filter(candidate => candidate.side === taskForce.side && candidate.held && !done.has(candidate.taskForceId) && enemies.some(enemy => enemy.taskForce.id === candidate.taskForceId))
    .sort((a, b) => rangeYards(from, a.position) - rangeYards(from, b.position) || a.id - b.id)[0]
  const night = light.daylight < 0.5
  if (seen.length === 0 && !contact) {
    // Nothing known of the enemy: carry on.
    const along = previous?.mode === 'retire' ? undefined : routeCourse(world, taskForce, leader.position)
    if (moving && taskForce.route.length === 0) tellArrived(state, taskForce)
    const heading = along ?? clearOfLand(world, guide.battle.position, previous?.mode === 'retire' ? previous.heading : guide.battle.heading)
    taskForce.battle = { ...previous, heading, speedKnots: previous?.mode === 'retire' ? topSpeed : moving ? Math.min(taskForce.speedKnots, topSpeed) : 0, mode: previous?.mode === 'retire' ? 'retire' : 'close', gunsFree: previous?.gunsFree ?? !(night && nightDoctrineOf(state, world, guide)?.torpedoesFirst) }
    return
  }

  const mine = ships.reduce((sum, ship) => sum + fightingValue(world, ship), 0)
  // It weighs the fight with the forces of its own side that are in it and standing: destroyers do not run from
  // battleships their own battle line is there to meet.
  const beside = friends
    .filter(friend => friend.taskForce.battle?.mode !== 'retire' && friend.ships.some(ship => ship.battle && rangeYards(from, ship.battle.position) < SUPPORT_YARDS))
    .reduce((sum, friend) => sum + friend.ships.reduce((value, ship) => value + fightingValue(world, ship), 0), 0)
  // By night he doesn't know what has become of his ships once the action is joined: he counts on those he took into
  // it, and what is lost tells on him by the confusion it makes.
  const counted = night && previous?.closed === true ? Math.max(mine, previous.opening ?? mine) : mine
  const own = mine === 0 ? 0 : counted + beside
  const against = seen.length > 0 ? seen.reduce((sum, ship) => sum + (ships.some(own => own.battle?.sees?.[ship.id] !== undefined && own.battle.sees[ship.id] !== 'flash') ? fightingValue(world, ship) : Math.min(FLASH_TONS, fightingValue(world, ship))), 0) : estimatedTons(contact)
  const far = (ship: ShipState): number => rangeYards(from, (ship.battle as NonNullable<typeof ship.battle>).position)
  const nearest = seen.reduce<ShipState | undefined>((best, ship) => (!best || far(ship) < far(best) ? ship : best), undefined)
  const aim = nearest?.battle?.position ?? (contact as NonNullable<typeof contact>).position
  const yards = rangeYards(guide.battle.position, aim)
  const bearing = bearingTo(guide.battle.position, aim)
  // The admiral's character and standing orders (`doc/admirals.md`): the odds he will fight at, by day and by
  // night, and the damage he will take before he breaks off.
  const doctrine = doctrineOf(state, world, taskForce)
  const opening = previous?.opening ?? mine
  const ratio = doctrine.retireRatio * (night && doctrine.night === 'seek' ? NIGHT_SEEK_SHARE : 1)
  const shunsNight = night && doctrine.night === 'avoid' && own < against * NIGHT_AVOID_ODDS
  const lostShare = opening > 0 ? Math.max(0, 1 - mine / opening) : 0
  const hurt = doctrine.damageLimit !== undefined && mine < opening * (1 - doctrine.damageLimit)
  const drill = nightDoctrineOf(state, world, guide)
  // One ship with the plot tells the rest where to go, whichever of them leads.
  const plot = ships.some(ship => radarFit(world.data, ship.id, state.time).gunnery && nightDoctrineOf(state, world, ship)?.radarPlot === true)
  // By day the force knows where it is; by night the action goes to pieces, and a bolder commander bears more of that.
  const fighting = ships.some(ship => ship.damage !== undefined || (ship.battle?.firedAt !== undefined && state.time - ship.battle.firedAt < 300))
  const seconds = previous?.at === undefined ? 0 : Math.min(60, state.time - previous.at)
  const closed = previous?.closed === true || yards < SPARRING_YARDS
  const confusion = (previous?.confusion ?? 0) + (night && fighting ? confuse(force, guide, yards, closed, lostShare, plot, seconds) : 0)
  const holds = Math.max(0.6, Math.min(1.6, STANDARD_DOCTRINE.retireRatio / ratio))
  const lastSaw = seen.length > 0 ? state.time : (previous?.lastSaw ?? state.time)
  const lostHim = night && fighting && state.time - lastSaw > LOST_HIM_SECONDS
  const kept = { opening, ...(closed && { closed: true as const }), enemyBearing: bearing, confusion, at: state.time, lastSaw, ...(previous?.torpedoesAt !== undefined && { torpedoesAt: previous.torpedoesAt }) }
  const away = clearOfLand(world, guide.battle.position, awayFrom(leader.position, seen, bearing))
  const coverFire = !night || (nearest !== undefined && yards < DRAWING_OFF_FIRE_YARDS)

  // Destroyers with torpedoes to fire are worth more against a larger enemy than their guns.
  const craft = torpedoCraft(world, ships)
  const loaded = ships.filter(ship => {
    const shipClass = classOf(world.data, ship.id)
    return shipClass !== undefined && hasTorpedoes(ship, shipClass)
  }).length / ships.length
  const reloading = ships.some(ship => ship.reloadAt !== undefined)
  const strength = own * (craft && loaded > 0.3 ? (night ? TORPEDO_WORTH.night : TORPEDO_WORTH.day) : 1)

  // A force with a carrier has no business in a gun action with warships, whatever the odds: it draws off (`ai/keepClear.ts`).
  const shunsGuns = hasCarrier(world, ships) && dangerous(seen.length > 0 ? Object.fromEntries(seen.flatMap(ship => classOf(world.data, ship.id)?.type ?? []).map(type => [type, 1])) : contact?.estimate.types)
  if (previous?.mode === 'retire' || shunsGuns || strength < against * ratio || own === 0 || (shunsNight && !craft) || hurt || confusion >= holds || lostHim) {
    taskForce.battle = { ...kept, heading: away, speedKnots: topSpeed, mode: 'retire', gunsFree: coverFire }
    return
  }
  if (caught) {
    taskForce.battle = { ...kept, heading: away, speedKnots: topSpeed, mode: 'openOut', gunsFree: true }
    return
  }

  let reach = 0
  let torpedoes = false
  for (const ship of ships) {
    const shipClass = classOf(world.data, ship.id)
    if (!shipClass) continue
    reach = Math.max(reach, mainReachYards(world.data, shipClass))
    if (hasTorpedoes(ship, shipClass)) torpedoes = true
  }

  // In the dark a force in line goes no faster than its ships can keep station at; destroyers alone attack at full speed.
  const fightsAt = night && !craft ? topSpeed * NIGHT_SPEED : topSpeed

  // Destroyers attack with torpedoes: in to the range to fire them, then away out of gun range, and in again only once
  // the tubes are loaded. By night one attack is all there is unless they carry reloads.
  const standOff = STAND_OFF_YARDS[night ? 'night' : 'day']
  const firedAll = craft && previous?.torpedoesAt !== undefined && (loaded < 0.3 || state.time - previous.torpedoesAt > 90)
  if (firedAll && !(loaded >= 0.6 && previous?.mode === 'openOut' && state.time - (previous.torpedoesAt as number) > RELOAD_SECONDS)) {
    if (night && !reloading) {
      taskForce.battle = { ...kept, heading: away, speedKnots: topSpeed, mode: 'retire', gunsFree: coverFire }
      return
    }
    const broadside = (bearing + (Math.abs(turnTo(leader.heading, bearing + 90)) <= Math.abs(turnTo(leader.heading, bearing - 90)) ? 90 : -90) + 360) % 360
    taskForce.battle = { ...kept, heading: yards < standOff ? away : clearOfLand(world, leader.position, broadside), speedKnots: topSpeed, mode: 'openOut', gunsFree: coverFire }
    return
  }
  if (firedAll) delete kept.torpedoesAt
  const attacking = craft && loaded > 0.3

  const preferred = attacking
    ? TORPEDO_YARDS[taskForce.side][night ? 'night' : 'day'] * 0.85
    : night
      ? plot ? Math.min(PLOT_YARDS[1], Math.max(PLOT_YARDS[0], reach * PLOT_REACH_SHARE)) : NIGHT_RANGE[taskForce.side]
      : Math.min(DAY_YARDS[1], Math.max(DAY_YARDS[0], reach * DAY_REACH_SHARE))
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
    // The smaller turn, but sooner the way the enemy is going than against him: on opposite courses the two are soon out of each other's reach.
    const enemyHeading = nearest?.battle?.heading
    const onward = moving && taskForce.route[0] ? bearingTo(from, taskForce.route[0]) : undefined
    const cost = (course: number): number => Math.abs(turnTo(leader.heading, course)) + (enemyHeading === undefined ? 0 : Math.abs(turnTo(enemyHeading, course)) * WITH_THE_ENEMY) + (onward === undefined ? 0 : Math.abs(turnTo(onward, course)) * ON_HIS_WAY)
    heading = cost(toStarboard) <= cost(toPort) ? toStarboard : toPort
    mode = 'engage'
  }

  // He steadies on a course, which is what his own guns' solutions want: he alters only for a large change, and not at
  // all while his broadside bears and the range is about what he wants.
  if (previous?.mode === mode) {
    const abeam = Math.abs(Math.abs(turnTo(previous.heading, bearing)) - 90)
    const holds = mode === 'engage' && abeam < HOLDS_ABEAM_DEGREES && Math.abs(yards / preferred - 1) < HOLDS_RANGE_SHARE
    if (holds || Math.abs(turnTo(previous.heading, heading)) < STEADY_DEGREES) heading = previous.heading
  }

  // Night doctrine, Japan's always and the United States' from 1943: torpedoes first, and no gunfire to give the force away until they are running.
  const torpedoesAt = kept.torpedoesAt
  let gunsFree = previous?.gunsFree ?? !(night && torpedoes && drill?.torpedoesFirst && (craft || taskForce.side === 'japan'))
  if (!gunsFree) {
    const own = new Set(ships.map(ship => ship.id))
    const firedOn = state.salvos.some(salvo => own.has(salvo.targetId)) || ships.some(ship => ship.damage !== undefined)
    gunsFree = firedOn || yards < POINT_BLANK_YARDS || (torpedoesAt !== undefined && state.time - torpedoesAt >= TORPEDO_RUN_SECONDS) || !torpedoes
  }
  taskForce.battle = { ...kept, heading: clearOfLand(world, guide.battle.position, heading), speedKnots: fightsAt, mode, gunsFree }
}

/** Destroyers that have fired their torpedoes lie this far off the heavier ships' disengaged side, in nautical miles. */
const DISENGAGED_NMI = 1.5

/** A destroyer in company with heavier ships that has no torpedo left has nothing to do ahead of them: she goes to their disengaged side. */
function behindTheLine(world: World, taskForce: TaskForce, guide: ShipState, ship: ShipState): { ahead: number; right: number; heading?: number } | undefined {
  const bearing = taskForce.battle?.enemyBearing
  const mode = taskForce.battle?.mode
  if (bearing === undefined || (mode !== 'close' && mode !== 'engage') || !guide.battle) return undefined
  if (!ship.tubes || ship.tubes.some(count => count > 0) || classOf(world.data, ship.id)?.type !== 'destroyer' || classOf(world.data, guide.id)?.type === 'destroyer') return undefined
  const relative = ((bearing + 180 - guide.battle.heading) * Math.PI) / 180
  // In a line of their own there, in the order of the force.
  const astern = taskForce.shipIds.indexOf(ship.id) * 0.25
  return { ahead: DISENGAGED_NMI * Math.cos(relative) - astern * Math.abs(Math.sin(relative)), right: DISENGAGED_NMI * Math.sin(relative) }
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
    // Hurt too badly to keep her place, she gets clear of the enemy as best she can.
    if (battle.fallenOut && ship !== guide && intent.enemyBearing !== undefined) {
      battle.orderedHeading = clearOfLand(world, battle.position, (intent.enemyBearing + 180) % 360)
      battle.orderedSpeed = intent.speedKnots
      continue
    }
    if (ship === guide) {
      battle.orderedHeading = intent.heading
      battle.orderedSpeed = intent.speedKnots
      continue
    }
    const place = behindTheLine(world, taskForce, guide, ship) ?? places.get(ship.id)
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
    // Ahead of her station she eases, and doesn't lie to and wait.
    battle.orderedSpeed = Math.max(guide.battle.speedKnots * 0.6, guide.battle.speedKnots + Math.max(-8, Math.min(8, alongNmi * 40)))
  }
}

/** A ship combing torpedo tracks looks this far ahead for land: a minute's steaming. */
const COMBING_LOOK_NMI = 0.7

/** Fire is drawn to a ship lit up, and away from one known only by the flash of her guns: each counts as so much nearer or further. */
const LIT_DRAWS = 0.6
const FLASH_DRAWS = 1.5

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
  const visible = enemies.filter(enemy => enemy.battle && !enemy.sunk && battle.sees?.[enemy.id])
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
    const plain = battle.sees?.[enemy.id] === 'flash' ? FLASH_DRAWS : enemy.battle?.lit ? LIT_DRAWS : 1
    const score = yards * plain * (1 + 0.15 * others) * (mine ? 0.6 : 1) * (finished(enemy) ? 4 : 1) * (10000 / tons) * weight
    if (score < bestScore) {
      best = enemy.id
      bestScore = score
    }
  }
  return best
}

/** A torpedo is not wasted on a small ship while a large one that she sees is within this many times the range to fire at. */
const WORTH_WAITING = 1.6

/**
 * The enemy ship a ship should fire her torpedoes at now, if any: the best worth them that she can make out herself,
 * the heavier the better, inside the range her navy fired at. A force breaking off fires them too, to cover its turn
 * away, as Tanaka's destroyers did off Tassafaronga.
 */
export function torpedoTarget(state: SimState, world: World, taskForce: TaskForce, ship: ShipState, shipClass: ShipClass, now: Condition, enemies: readonly ShipState[], night: boolean): ShipState | undefined {
  const battle = ship.battle
  if (!battle || !hasTorpedoes(ship, shipClass) || !now.torpedoMounts.some(Boolean)) return undefined
  const reach = torpedoReachYards(world, shipClass)
  const ordered = taskForce.orders?.launchOrdered
  const told = ordered !== undefined && state.time - ordered < 600
  if (!told && (!isAuto(state, taskForce) || ship.conned)) return undefined
  const limit = told ? reach * 0.8 : Math.min(reach * 0.6, TORPEDO_YARDS[taskForce.side][night ? 'night' : 'day'])
  let best: ShipState | undefined
  let bestScore = Infinity
  let largeNear = false
  for (const enemy of enemies) {
    if (!enemy.battle || enemy.sunk || !battle.sees?.[enemy.id] || finished(enemy)) continue
    const yards = rangeYards(battle.position, enemy.battle.position)
    const tons = modelOf(world.data, enemy.id)?.model.displacementTons ?? 10000
    if (tons >= 4000 && yards < limit * WORTH_WAITING) largeNear = true
    if (yards > limit) continue
    // Of ships as good she keeps to the one her guns are on.
    const score = yards * (10000 / tons) * (enemy.id === battle.targetId ? 0.7 : 1)
    if (score < bestScore) {
      best = enemy
      bestScore = score
    }
  }
  if (best && largeNear && !told && (modelOf(world.data, best.id)?.model.displacementTons ?? 0) < 4000) return undefined
  return best
}

export { YARDS_PER_NMI }
