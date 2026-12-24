import { HEAVY_TYPES } from '../ai/estimate.ts'
import { type ForceShips, clearOfLand, routeCourse } from '../ai/battleAi.ts'
import { nextRandom } from '../core/random.ts'
import type { ShipClass, ShipType } from '../data/schema.ts'
import { shipRecord } from '../data/ships.ts'
import { claimOnHits } from '../detect/claims.ts'
import { tell } from '../detect/messages.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import { notedAt } from '../logistics/patrols.ts'
import type { ShipState, SimState, Spread, SubmarineAction, World } from '../state.ts'
import type { Approach, TaskForce } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { seaRoundNmi, segmentIsClear } from '../world/landMask.ts'
import { lightAt } from '../world/sky.ts'
import { condition, modelOf, sinkShip } from './damage.ts'
import { enterBattle } from './engagement.ts'
import { YARDS_PER_NMI, bearingTo, moveShip, offsetNmi, rangeYards, relativePosition, turnTo } from './kinematics.ts'
import { KEEPS_BATTERY, MERCHANT_TYPES, TYPE_NAMES, WARSHIP_VALUE, boatsIn, dive, submarineLog } from './submarine.ts'
import { giveUp, meet } from './submarineAi.ts'
import { beginHunt, escortsFind } from './submarineHunt.ts'
import { crewOf, practiceOf } from './submarinePractice.ts'
import { aimCourse, bearingEnd, launchSpread, loadedIn } from './submarineTubes.ts'
import type { TorpedoEvent } from './torpedo.ts'

/**
 * A submarine's attack (`doc/simulation/submarines.md`, "The attack"). Close on a force she has places and a motion like
 * its ships': she plots the one she is after, works to a place to fire from, and fires a spread of real torpedoes. Then
 * she gets away, and the escorts are after her (`submarineHunt.ts`).
 */

/** What the action thinks about this often, or each theatre tick. */
const THINKS_EVERY_SECONDS = 15
/** Where she means to fire from, off her target's track: under water, and by night on the surface. Judgement: recorded shots under water were from 765 to 4,000 yards, and Dienesch has those by night on the surface at 2,100 to 6,700. */
const FIRES_AT_YARDS = { under: 1500, surfaced: 3000 }
/** She fires with this good a solution there, and with this one from anywhere within reach once the range opens. */
const SOLVED = 0.6
const SNAP_SOLVED = 0.3
const SNAP_YARDS = 4000
/** Nearer than this her torpedoes might not arm, he coming to meet them. */
const TOO_NEAR_YARDS = 750
/** Her solution is whole after so many minutes of plotting, by her crew. Judgement. */
const SOLVES_MINUTES = { green: 20, trained: 15, veteran: 10 }
/** What she has plotted as she closed counts for no more than this much of it. */
const PLOTTED_COUNTS = 0.5
/** A turn of the target's of so many degrees halves her solution: what zigzagging costs a boat. */
const TURN_SPOILS_DEGREES = 20
/** Zigzagging, a force steers this far to each side of its course, a leg lasting so long. Judgement. */
const ZIGZAG_DEGREES = 25
const ZIGZAG_LEG_SECONDS = 480
/** For so long after a boat has fired on it a force is alert. */
const ALERT_SECONDS = 6 * 3600
/** She closes under water at this share of her best there, at her best if that is what it takes, and on the surface at no more than this. */
const CLOSES_AT = 0.5
const SURFACED_KNOTS = 15
/** The action is over when she is this far off, or has gone on so long. */
const OVER_NMI = 7
const LONGEST_SECONDS = 3 * 3600
/** A torpedo of hers that is this far past every ship and going away can hit nothing: it is dropped. */
const PAST_YARDS = 1500
/** A torpedo that circles comes back on the boat that fired it one time in eight: three boats in 24 cases. */
const CIRCLES_BACK = 0.125

/** Opens an action: the boats and the ships they are on have places of their own. */
export function openSubmarineAction(state: SimState, world: World, boats: TaskForce, target: TaskForce, surfaced: boolean, approach: Approach): void {
  const own = boatsIn(state, boats)
  const boat = [...own].sort((a, b) => loadedIn(world.data, b) - loadedIn(world.data, a))[0]
  if (!boat || loadedIn(world.data, boat) === 0) return giveUp(state, world, boats, target.id, 'no torpedoes')
  const index = shipsById(state)
  const ships = target.shipIds.flatMap(id => index.get(id) ?? [])
  enterBattle(world, target, ships)
  enterBattle(world, boats, own)
  for (const each of own) if (each.battle) {
    each.battle.position = { ...boats.position }
    each.battle.heading = boats.heading
    each.battle.speedKnots = boats.speedKnots
    each.battle.solution = Math.min(PLOTTED_COUNTS, approach.plotted / (60 * SOLVES_MINUTES[crewOf(each)]))
  }
  followRoute(state, world, target)
  state.submarineActions.push({ boatsId: boats.id, targetId: target.id, opened: state.time, boatId: boat.id, ...(surfaced && { surfaced: true as const }) })
}

/** The forces with a submarine on them, by id, and the boats. */
export const inSubmarineAction = (state: SimState): number[] => state.submarineActions.flatMap(action => [action.targetId, action.boatsId])

/**
 * Whether a force is zigzagging. By day any with a destroyer or an escort, or a cruiser or bigger, does; by night one that
 * was fired on in the last hours. A merchant ship alone steers straight until she has been. Judgement.
 */
export function zigzags(state: SimState, world: World, force: TaskForce, day: boolean): boolean {
  if (force.submerged !== undefined || force.speedKnots < 6 || force.outOfFuel || force.tows) return false
  if (force.submarineAlert !== undefined && state.time - force.submarineAlert < ALERT_SECONDS) return true
  return day && force.shipIds.some(id => !MERCHANT_TYPES.has(classOf(world.data, id)?.type ?? 'cargoShip'))
}

/** Has a force that is in no other action steam on along its route while a boat is on it: into the wind or clear of the enemy if it was, and weaving if it zigzags. */
export function followRoute(state: SimState, world: World, force: TaskForce): void {
  const off = force.intoWind ?? force.keepingClear
  const course = off ? undefined : routeCourse(world, force, force.position)
  if (!off && course === undefined && force.route.length === 0 && force.battle && force.battle.speedKnots > 0 && !force.staff && !force.mission) tell(state, { side: force.side, kind: 'taskForceArrived', taskForceId: force.id, taskForceName: force.name, position: { ...force.position } })
  let heading = off?.heading ?? course ?? force.heading
  const speedKnots = force.outOfFuel ? 0 : (off?.speedKnots ?? (course === undefined ? 0 : force.speedKnots))
  if (course !== undefined && zigzags(state, world, force, lightAt(state.time, force.position).daylight >= 0.5)) {
    // Each force's legs begin at their own minute, so its turns can't be told from the clock.
    const leg = Math.floor((state.time + force.id * 131) / ZIGZAG_LEG_SECONDS)
    heading = clearOfLand(world, force.position, heading + (leg % 2 === 0 ? ZIGZAG_DEGREES : -ZIGZAG_DEGREES))
  }
  force.battle = { heading, speedKnots, mode: 'orders', gunsFree: true }
}

/** The ship a boat is after in a force: the one worth most to what she hunts. */
function choose(state: SimState, world: World, boats: TaskForce, target: TaskForce): ShipState | undefined {
  const wants = boats.patrol?.targets ?? (boats.side === 'japan' ? 'warships' : 'merchants')
  const index = shipsById(state)
  let best: { ship: ShipState; worth: number } | undefined
  for (const id of target.shipIds) {
    const ship = index.get(id)
    const type = classOf(world.data, id)?.type
    if (!ship || ship.sunk || !type) continue
    const worth = (wants === 'merchants' && MERCHANT_TYPES.has(type) ? 4 : WARSHIP_VALUE[type]) * (0.5 + nextRandom(state.random, state.seed, 'submarine'))
    if (!best || worth > best.worth) best = { ship, worth }
  }
  return best?.ship
}

const salvoKind = (type: ShipType): 'capital' | 'cruiser' | 'escort' | 'merchant' =>
  MERCHANT_TYPES.has(type) ? 'merchant' : WARSHIP_VALUE[type] >= WARSHIP_VALUE.escortCarrier ? 'capital' : WARSHIP_VALUE[type] >= 1 ? 'cruiser' : 'escort'

/** One boat's helm, plot and firing, `seconds` after the last time. */
function conn(state: SimState, world: World, action: SubmarineAction, boats: TaskForce, target: TaskForce, boat: ShipState, shipClass: ShipClass, seconds: number): void {
  const own = boat.battle
  if (!own) return
  const best = action.surfaced ? Math.min(SURFACED_KNOTS, shipClass.machinery.maxSpeedKnots) : (boat.battery ?? 1) > KEEPS_BATTERY ? (shipClass.submerged?.maxSpeedKnots ?? 8) : (shipClass.submerged?.atKnots ?? 3)
  if (action.done) {
    // Away from him: on the surface as fast as she will go, below as quietly as she can.
    own.orderedHeading = clearOfLand(world, own.position, (bearingTo(own.position, target.position) + 180) % 360)
    own.orderedSpeed = action.surfaced ? shipClass.machinery.maxSpeedKnots : (shipClass.submerged?.atKnots ?? 3)
    return
  }
  const index = shipsById(state)
  let ship = action.shipId === undefined ? undefined : index.get(action.shipId)
  if (!ship || ship.sunk || !ship.battle || ship.taskForceId !== target.id) {
    ship = choose(state, world, boats, target)
    if (!ship?.battle) return void (action.done = true)
    action.shipId = ship.id
    delete action.yards
    delete action.course
  }
  const enemy = ship.battle as NonNullable<ShipState['battle']>
  const yards = rangeYards(own.position, enemy.position)
  const night = lightAt(state.time, own.position).daylight < 0.5
  const practice = practiceOf(world.data, boat, state.time)
  // Her plot of him.
  own.solution = Math.min(1, own.solution + seconds / 60 / SOLVES_MINUTES[crewOf(boat)])
  action.course ??= enemy.heading
  if (Math.abs(turnTo(action.course, enemy.heading)) > TURN_SPOILS_DEGREES) {
    own.solution /= 2
    action.course = enemy.heading
  }
  const opening = action.yards !== undefined && yards > action.yards + 5
  action.yards = yards
  // To a place off his track to fire from, forward of his beam, that moves with him.
  const wanted = action.surfaced ? FIRES_AT_YARDS.surfaced : FIRES_AT_YARDS.under
  const from = offsetNmi(enemy.position, own.position)
  const h = (enemy.heading * Math.PI) / 180
  const right = from.east * Math.cos(h) - from.north * Math.sin(h)
  const place = relativePosition(enemy.position, enemy.heading, (wanted * 0.4) / YARDS_PER_NMI, ((right < 0 ? -1 : 1) * wanted) / YARDS_PER_NMI)
  const end = bearingEnd(world, boat, shipClass, ship, practice.plot)
  const there = yards <= wanted + 300
  const quiet = best * (action.surfaced ? 1 : CLOSES_AT)
  const way = meet(own.position, place, enemy.heading, enemy.speedKnots, quiet) ?? meet(own.position, place, enemy.heading, enemy.speedKnots, best)
  // A shot taken as the range opens is one she has no better to hope for: not on the surface with the speed to get ahead again.
  const lastChance = opening && yards <= SNAP_YARDS && !way
  if (yards > TOO_NEAR_YARDS && end !== undefined && (own.solution >= SOLVED ? there || lastChance : lastChance && own.solution >= SNAP_SOLVED)) {
    fire(state, world, action, boats, target, boat, shipClass, ship, end, night)
    return
  }
  if (opening && yards > SNAP_YARDS * 1.2 && !way) {
    // He has gone by her.
    action.done = true
    return
  }
  const aim = aimCourse(world, boat, shipClass, ship)
  // Near enough, and her plot coming on, she turns to bring her tubes on.
  if (aim !== undefined && (there || (yards < wanted * 1.7 && own.solution >= SNAP_SOLVED && !opening) || !way)) {
    own.orderedHeading = clearOfLand(world, own.position, aim)
    own.orderedSpeed = way ? Math.min(3, best) : best
  } else if (way) {
    own.orderedHeading = clearOfLand(world, own.position, way.course)
    own.orderedSpeed = way.hours * 60 < 4 ? Math.min(3, best) : quiet >= enemy.speedKnots || meet(own.position, place, enemy.heading, enemy.speedKnots, quiet) ? quiet : best
  }
}

function fire(state: SimState, world: World, action: SubmarineAction, boats: TaskForce, target: TaskForce, boat: ShipState, shipClass: ShipClass, ship: ShipState, end: 'bow' | 'stern', night: boolean): void {
  const type = classOf(world.data, ship.id)?.type ?? 'cargoShip'
  const practice = practiceOf(world.data, boat, state.time)
  const own = boat.battle as NonNullable<ShipState['battle']>
  const { solution } = own
  const fired = launchSpread(state, world, boat, shipClass, ship, end, practice.salvo[salvoKind(type)], practice.plot, night)
  if (!fired) return
  state.spreads.push({ id: fired.spread, boatsId: boats.id, boatId: boat.id, targetId: target.id, shipId: ship.id, type, fired: fired.count, hits: {}, duds: 0, at: state.time, from: { ...own.position }, night, surfaced: action.surfaced === true, knots: ship.battle?.speedKnots ?? 0, yards: Math.round(rangeYards(own.position, (ship.battle as NonNullable<ShipState['battle']>).position)), solution })
  boats.attackedAt = state.time
  if (boats.approach) boats.approach.attacks++
  action.done = true
  if (!action.surfaced) dive(boats, true, true)
  // One with its rudder jammed may come round on her before she is down.
  for (const torpedo of state.torpedoes) if (torpedo.spread === fired.spread && torpedo.circles !== undefined && nextRandom(state.random, state.seed, 'submarine') < CIRCLES_BACK) {
    sinkShip({ state, world }, boat, 'Sunk by her own torpedo')
    submarineLog.on?.({ kind: 'lost', boats, target, boat, hunters: 0, by: 'own torpedo' })
    break
  }
}

/** A torpedo of a spread has struck: counted for its boat, and a ship seen to go down is hers. */
export function spreadStruck(state: SimState, event: TorpedoEvent): void {
  const spread = state.spreads.find(each => each.id === event.spread)
  if (!spread) return
  if (event.kind === 'dud') spread.duds++
  else spread.hits[event.shipId] = (spread.hits[event.shipId] ?? 0) + 1
  const ship = shipsById(state).get(event.shipId)
  const side = event.side
  if (event.kind === 'hit' && ship) submarineLog.on?.({ kind: 'hit', ship })
  const seen = ship?.sunk?.seen && ship.sunk.time === state.time && state.estimates[side].claims.findLast(each => each.time === state.time)
  if (seen) seen.by = 'submarine'
}

/** A spread has run out: both sides are told what came of it, and the escorts go after her. */
function runOut(state: SimState, world: World, spread: Spread): void {
  const data = world.data
  const index = shipsById(state)
  const boat = index.get(spread.boatId)
  const ship = index.get(spread.shipId)
  const boats = state.taskForces.find(each => each.id === spread.boatsId)
  const target = state.taskForces.find(each => each.id === spread.targetId)
  if (!boat || !ship) return
  const hits = Object.values(spread.hits).reduce((sum, count) => sum + count, 0)
  if (boats && target) submarineLog.on?.({ kind: 'attack', boats, target, boat, ship, type: spread.type, knots: spread.knots, night: spread.night, surfaced: spread.surfaced, yards: spread.yards, solution: spread.solution, fired: spread.fired, hits, duds: spread.duds })
  const what = TYPE_NAMES[spread.type] ?? spread.type
  const place = target?.position ?? ship.sunk?.position ?? spread.from
  const claimed = hits === 0 ? (spread.duds > 0 ? 'torpedoes heard to hit and fail' : 'no hits') : hits === 1 ? 'one hit' : `${hits} hits`
  if (!boat.sunk) tell(state, { side: boat.side, kind: 'submarineAttack', shipId: boat.id, ...(boats && { taskForceId: boats.id, taskForceName: boats.name }), position: { ...spread.from }, detail: `fired ${spread.fired} ${spread.fired === 1 ? 'torpedo' : 'torpedoes'} at a ${what}: ${claimed}.` })
  const struck = Object.entries(spread.hits).map(([id, count]) => `${shipRecord(data, id)?.name ?? `a ${TYPE_NAMES[classOf(data, id)?.type ?? 'cargoShip'] ?? 'ship'}`} torpedoed${count > 1 ? ` ${count} times` : ''}`)
  const known = hits > 0 || spread.duds > 0 || spread.sighted
  if (known) tell(state, {
    side: ship.side,
    kind: 'submarineAttacked',
    ...(target && { taskForceId: target.id, taskForceName: target.name }),
    position: { ...place },
    detail: hits > 0 ? `${struck.join('; ')}.` : spread.duds > 0 ? `a torpedo struck ${shipRecord(data, ship.id)?.name ?? `a ${what}`} and failed to explode.` : 'torpedo tracks sighted, and no ship hit.',
  })
  for (const [id, count] of Object.entries(spread.hits)) {
    const hit = index.get(id)
    if (!hit) continue
    if (HEAVY_TYPES.includes(classOf(data, id)?.type ?? 'cargoShip')) state.estimates[ship.side].torpedoed.push({ at: { ...place }, time: state.time })
    notedAt(state, world, boat.side, place, 'hit')
    if (!boat.sunk) claimOnHits(state, world, boat.side, hit, 'submarine', { torpedoes: count, bombs: 0 }, place)
  }
  if (!target || !known) return
  target.submarineAlert = state.time
  // A track seen by day shows where she fired from; else the escorts have only the ship hit to go by.
  if (boats && !boat.sunk) beginHunt(state, world, boats, target, spread.sighted && !spread.night ? spread.from : ship.battle?.position ?? place, 'fired')
}

/** Carries every submarine action on, before the ships move: each theatre tick, and each second while torpedoes run. */
export function submarineActionStep(state: SimState, world: World): void {
  if (state.submarineActions.length === 0 && state.spreads.length === 0) return
  const index = shipsById(state)
  // Torpedoes past every ship are dropped, and a spread with none left is reckoned up.
  if (state.spreads.length > 0) {
    for (const torpedo of state.torpedoes) if (torpedo.spread !== undefined && torpedo.sighted) {
      const spread = state.spreads.find(each => each.id === torpedo.spread)
      if (spread) spread.sighted = true
    }
    if (state.time % 5 === 0) state.torpedoes = state.torpedoes.filter(torpedo => {
      if (torpedo.spread === undefined) return true
      const target = state.taskForces.find(each => each.id === state.spreads.find(spread => spread.id === torpedo.spread)?.targetId)
      if (!target || torpedo.circles !== undefined) return false
      return target.shipIds.some(id => {
        const at = index.get(id)?.battle?.position
        return at !== undefined && (rangeYards(torpedo.position, at) < PAST_YARDS || Math.abs(turnTo(torpedo.course, bearingTo(torpedo.position, at))) < 90)
      })
    })
    const running = new Set(state.torpedoes.map(torpedo => torpedo.spread))
    const over = state.spreads.filter(spread => !running.has(spread.id))
    if (over.length > 0) {
      state.spreads = state.spreads.filter(spread => running.has(spread.id))
      for (const spread of over) runOut(state, world, spread)
    }
  }
  if (state.time % THINKS_EVERY_SECONDS !== 0) return
  const seconds = state.hot ? THINKS_EVERY_SECONDS : 60
  const kept: SubmarineAction[] = []
  for (const action of state.submarineActions) {
    const boats = state.taskForces.find(each => each.id === action.boatsId)
    const target = state.taskForces.find(each => each.id === action.targetId)
    const boat = index.get(action.boatId)
    const shipClass = classOf(world.data, action.boatId)
    const firing = state.spreads.some(spread => spread.targetId === action.targetId && spread.boatsId === action.boatsId)
    if (!boats) {
      // Lost while her torpedoes run: the ships they are for keep their places till they have.
      if (firing && target) kept.push(action)
      continue
    }
    if (!target || target.shipIds.length === 0 || !boat || boat.sunk || !shipClass || target.submerged === true || (!firing && (action.done || state.time - action.opened > LONGEST_SECONDS || distanceNmi(boats.position, target.position) > OVER_NMI))) {
      close(state, world, action, boats, target)
      continue
    }
    kept.push(action)
    // His escorts may find her first. With a plot of him she fires at once; without, she is driven off.
    if (!action.done && state.time % 60 === 0) {
      const how = escortsFind(state, world, boats, boat, target, action.surfaced === true)
      if (how) {
        const ship = action.shipId === undefined ? undefined : index.get(action.shipId)
        const end = ship?.battle && (boat.battle?.solution ?? 0) >= SNAP_SOLVED && rangeYards(ship.battle.position, boat.battle?.position ?? boats.position) <= SNAP_YARDS ? bearingEnd(world, boat, shipClass, ship, practiceOf(world.data, boat, state.time).plot) : undefined
        if (ship && end) fire(state, world, action, boats, target, boat, shipClass, ship, end, lightAt(state.time, boats.position).daylight < 0.5)
        action.done = true
        delete action.surfaced
        dive(boats, true, true)
        target.submarineAlert = state.time
        beginHunt(state, world, boats, target, boats.position, how)
      }
    }
    conn(state, world, action, boats, target, boat, shipClass, seconds)
  }
  state.submarineActions = kept
}

/** She is clear of him. With torpedoes loaded, on the surface by night and not hunted, she goes after him again. */
function close(state: SimState, world: World, action: SubmarineAction, boats: TaskForce, target: TaskForce | undefined): void {
  const { approach } = boats
  if (!approach) return
  const again = target !== undefined && action.done && !boats.hunted && action.surfaced === true && approach.attacks > 0 && boatsIn(state, boats).some(boat => loadedIn(world.data, boat) > 0)
  if (again) {
    // She has his course and speed already.
    approach.phase = 'ahead'
    approach.plotted = 60 * SOLVES_MINUTES.green
  } else giveUp(state, world, boats, action.targetId, approach.attacks > 0 ? 'attacked' : action.done ? 'could not get in' : 'action over')
}

/** Moves the forces with a submarine on them that no one else moves, and the boats. `moved` are those already moved. */
export function moveInSubmarineActions(state: SimState, world: World, seconds: number, moved: ReadonlySet<number>, sail: (force: ForceShips) => void): void {
  const index = shipsById(state)
  const done = new Set(moved)
  for (const action of state.submarineActions) {
    const target = state.taskForces.find(each => each.id === action.targetId)
    if (target && !done.has(target.id)) {
      done.add(target.id)
      if (seconds > 1 || state.time % 5 === 0 || !target.battle) followRoute(state, world, target)
      sail({ taskForce: target, ships: target.shipIds.flatMap(id => index.get(id) ?? []) })
    }
    const boats = state.taskForces.find(each => each.id === action.boatsId)
    if (!boats) continue
    for (const boat of boatsIn(state, boats)) {
      const found = modelOf(world.data, boat.id)
      if (!boat.battle || !found) continue
      if (boat.id !== action.boatId) {
        const lead = index.get(action.boatId)?.battle
        if (lead) Object.assign(boat.battle, { orderedHeading: lead.orderedHeading, orderedSpeed: lead.orderedSpeed })
      }
      const now = condition(found.shipClass, found.model, boat.damage)
      const before = boat.battle.position
      moveShip(boat.battle, found.shipClass, boat.fuelTons > 0 || boats.submerged ? Math.min(now.maxSpeedKnots, boats.submerged ? (found.shipClass.submerged?.maxSpeedKnots ?? 8) : Infinity) : 0, now.steering, seconds)
      if (boat.battle.position !== before && distanceNmi(before, boat.battle.position) >= seaRoundNmi(world.mask, before) && !segmentIsClear(world.mask, before, boat.battle.position)) {
        boat.battle.position = before
        boat.battle.speedKnots = 0
      }
    }
    const lead = index.get(action.boatId)?.battle ?? boatsIn(state, boats)[0]?.battle
    if (lead) {
      boats.position = { ...lead.position }
      boats.heading = lead.heading
      boats.speedKnots = lead.speedKnots
    }
  }
}

