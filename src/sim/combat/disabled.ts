import type { ShipClass } from '../data/schema.ts'
import { shipRecord } from '../data/ships.ts'
import { tell } from '../detect/messages.ts'
import { divideWork, joinTaskForces, newTaskForce } from '../logistics/convoy.ts'
import { TOW_KNOTS, classOf, inTow, shipsById } from '../logistics/fuel.ts'
import { endRendezvous } from '../logistics/rendezvous.ts'
import { carryingTo, shipStopped } from '../land/roads.ts'
import { splitCargo } from '../logistics/supply.ts'
import type { ShipDamage, ShipState, SimState, World } from '../state.ts'
import { flagshipFor } from '../unit/admiral.ts'
import type { DisabledChoice, DisabledShip, Side, TaskForce } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { findRoute } from '../world/pathfinding.ts'
import { condition, gutted, modelOf, shipPosition, sinkShip } from './damage.ts'

/**
 * A ship disabled in battle, and what her admiral does with her (`doc/simulation/damage.md`, "Ships disabled"). Once
 * the fire has died away a ship that is abandoned, or can't make way, is left by her force with a destroyer to stand
 * by her, and her side is asked: finish her off, take her in tow, or go on standing by. A side's staff answers for the
 * forces it runs, and for a player who hasn't by the deadline. Every figure here is judgement.
 */

/** Worked out this often. */
export const DISABLED_EVERY_SECONDS = 300
/** A ship that can't make this speed can't be got away under her own steam. */
const DISABLED_KNOTS = 5
/** The question isn't put while the guns are firing, nor for this long after. */
const QUIET_SECONDS = 600
/** The player has this long to answer. */
export const ANSWER_SECONDS = 3600
/** The staff gives up an abandoned ship after this long, when her men are off her; sooner with the enemy's ships about. */
const STAFF_WAITS_SECONDS = 3600
const STAFF_WAITS_NEAR_SECONDS = 900
/** A large ship is waited on longer while her fires burn down, in case a party can go back aboard and take a tow: Akagi burned eighteen hours. */
const STAFF_WAITS_LARGE_SECONDS = 12 * 3600
/** It takes this long to take off the last men, stand clear and sink her. */
const SCUTTLE_SECONDS = 1800
/** After standing by this long the question is put again. */
const STAND_BY_SECONDS = 6 * 3600
/** The ship to tow her is looked for this far off, in every force of her side that is not fighting. */
const TOWER_WITHIN_NMI = 25
/** A ship can tow another up to this many times her own weight; one heavier than herself only slowly. */
const TOWS_UP_TO = 5
const HEAVY_TOW_KNOTS = 5
/** The enemy's warships are about if one of his forces was seen this near in the last hours. */
const ENEMY_NEAR_NMI = 60
const ENEMY_SEEN_SECONDS = 3 * 3600
/** The staff won't tow a ship further than this to port, nor one within this distance of an enemy airfield further than to a port as near. */
const TOW_FURTHEST_NMI = 900
const ENEMY_AIR_NMI = 250
/**
 * With a carrier of her own side near to cover her, and none of the enemy's known of within his aircraft's reach in the
 * last day, she is towed from under his airfields and this far: Franklin was from off Japan, and Houston and Canberra
 * from off Formosa. No carrier of Nagumo's could have been covered so at Midway.
 */
const COVERED_TOW_NMI = 1400
const COVER_NMI = 100
const ENEMY_CARRIER_NMI = 300
const ENEMY_CARRIER_SEEN_SECONDS = 24 * 3600

const TOO_FAR_GONE = 'She is still burning or settling: no one can go aboard her to take a tow.'
const NO_TOWER = 'No ship near enough can tow her.'

const nameOf = (world: World, id: string): string => shipRecord(world.data, id)?.name ?? 'She'

function atSea(ship: ShipState): boolean {
  return ship.taskForceId !== undefined && !ship.sunk && ship.base === undefined
}

/** Whether a ship is past getting away by herself: abandoned, or unable to make way. */
export function isDisabled(world: World, ship: ShipState): boolean {
  if (!ship.damage || ship.sunk) return false
  if (ship.damage.abandoned !== undefined) return true
  const found = modelOf(world.data, ship.id)
  if (!found || found.shipClass.type === 'submarine') return false
  return condition(found.shipClass, found.model, ship.damage).maxSpeedKnots < Math.min(DISABLED_KNOTS, found.shipClass.machinery.maxSpeedKnots * 0.4)
}

/** Whether a force is lying by a disabled ship that isn't in tow, and so can't be sent anywhere with her. */
export function heldByDisabled(taskForce: TaskForce): boolean {
  return taskForce.disabled !== undefined && !inTow(taskForce, taskForce.disabled.shipId)
}

/** Whether men could be put back aboard a ship that was abandoned: upright, well afloat, her fires burnt down, and not gutted: Akagi, Kaga and Hiryu floated for hours and were past anyone's use. */
export function salvageable(world: World, ship: ShipState): boolean {
  const found = modelOf(world.data, ship.id)
  const damage = ship.damage
  if (!found || !damage) return false
  return Math.abs(damage.list) < 18 && damage.floodTons < found.model.reserveTons * 0.65 && damage.fire.every(fire => fire < 0.4) && !gutted(found.model, damage)
}

/** Whether a ship's own people could never get her under way again: her fires are down, and they or the hits have destroyed every boiler or every engine she had. What is only flooded or smoked out may come back. */
function machineryGone(world: World, ship: ShipState): boolean {
  const found = modelOf(world.data, ship.id)
  const damage = ship.damage
  if (!found || !damage || damage.fire.some(fire => fire >= 0.4)) return false
  return (['boiler', 'turbine'] as const).some(kind => found.model.systems.every(system => system.kind !== kind || (damage.systems[system.index] as number) < 0.5))
}

/** Whether a line could be passed to a ship: not while she burns. Northampton's went to Hornet once her fires were out. One abandoned must be fit for a party to go back aboard. */
function towable(world: World, ship: ShipState): boolean {
  return ship.damage !== undefined && (ship.damage.abandoned === undefined ? ship.damage.fire.every(fire => fire < 0.4) : salvageable(world, ship))
}

/** Whether a ship is a hulk not worth a tow: burnt out, and with no machinery left. Akagi, Kaga and Soryu were sunk by their own destroyers with nobody trying one. */
function hulk(world: World, ship: ShipState): boolean {
  const found = modelOf(world.data, ship.id)
  return found !== undefined && ship.damage !== undefined && gutted(found.model, ship.damage) && machineryGone(world, ship)
}

/** A salvage party goes back aboard: two parties, the pumps and hoses of the ships alongside. */
function reboard(state: SimState, world: World, ship: ShipState, damage: ShipDamage): void {
  const found = modelOf(world.data, ship.id)
  if (!found) return
  delete damage.abandoned
  damage.salvageParty = state.time
  damage.decisions = []
  const deck = found.model.compartments.find(compartment => compartment.level === 'deck')?.index ?? 0
  damage.parties = [0, 1].map(() => ({ compartment: deck, strength: 0.6, task: 'idle' as const }))
}

/** The force's destroyer or escort to stand by a disabled ship: one with torpedoes to finish her with before one without. */
function standsBy(world: World, taskForce: TaskForce, ships: Map<string, ShipState>, hullId: string): ShipState | undefined {
  let best: { ship: ShipState; score: number } | undefined
  for (const id of taskForce.shipIds) {
    const ship = ships.get(id)
    const type = classOf(world.data, id)?.type
    if (id === hullId || !ship || ship.sunk || (type !== 'destroyer' && type !== 'escort') || inTow(taskForce, id) || isDisabled(world, ship)) continue
    const score = ((ship.tubes ?? [1]).some(count => count > 0) ? 2 : 0) - (ship.damage ? 1 : 0)
    if (!best || score > best.score) best = { ship, score }
  }
  return best?.ship
}

/** The ship that would tow her: the heaviest near enough that isn't herself hurt, towing or in a fight, short of a carrier. */
export function towerNear(state: SimState, world: World, force: TaskForce, hull: ShipState): { ship: ShipState; force: TaskForce; knots: number } | undefined {
  const hullClass = classOf(world.data, hull.id)
  if (!hullClass) return undefined
  const ships = shipsById(state)
  const engaged = new Set(state.engagements.filter(engagement => state.time - (engagement.lastFire ?? -Infinity) < QUIET_SECONDS).flatMap(engagement => engagement.taskForceIds))
  let best: { ship: ShipState; force: TaskForce; tons: number } | undefined
  for (const other of state.taskForces) {
    if (other.side !== force.side || other.submerged !== undefined || engaged.has(other.id) || (other !== force && (other.disabled || distanceNmi(other.position, force.position) > TOWER_WITHIN_NMI))) continue
    for (const id of other.shipIds) {
      const ship = ships.get(id)
      const shipClass = classOf(world.data, id)
      if (!ship || !shipClass || ship === hull || ship.sunk || ship.conned || shipClass.aircraft.flightDeck || shipClass.type === 'battleship' || shipClass.type === 'battlecruiser') continue
      if (inTow(other, id) || other.tows?.some(tow => tow.byId === id) || ship.fuelTons < shipClass.fuel.tons * 0.25 || isDisabled(world, ship)) continue
      const found = modelOf(world.data, id)
      if (!found || condition(found.shipClass, found.model, ship.damage).maxSpeedKnots < 12) continue
      const tons = shipClass.displacement.fullLoadTons
      if (tons * TOWS_UP_TO < hullClass.displacement.fullLoadTons) continue
      if (!best || tons > best.tons || (tons === best.tons && other === force && best.force !== force)) best = { ship, force: other, tons }
    }
  }
  return best && { ship: best.ship, force: best.force, knots: best.tons >= hullClass.displacement.fullLoadTons * 0.8 ? TOW_KNOTS : HEAVY_TOW_KNOTS }
}

/** Whether a disabled ship can be taken in tow now, by which ship and how fast, or why she can't. */
export function towOffered(state: SimState, world: World, force: TaskForce): { by: string; knots: number } | { refused: string } | undefined {
  const hull = force.disabled && shipsById(state).get(force.disabled.shipId)
  if (!hull?.damage || force.disabled?.scuttleAt !== undefined) return undefined
  if (!towable(world, hull)) return { refused: TOO_FAR_GONE }
  const tower = towerNear(state, world, force, hull)
  return tower ? { by: nameOf(world, tower.ship.id), knots: tower.knots } : { refused: NO_TOWER }
}

function enemyNear(state: SimState, side: Side, force: TaskForce): boolean {
  return state.contacts.some(contact => contact.side === side && state.time - contact.lastSeen < ENEMY_SEEN_SECONDS && distanceNmi(contact.position, force.position) < ENEMY_NEAR_NMI)
}

/** Whether a carrier of a force's side that can still fly is near enough to cover it, and the enemy has none known of that could reach it. */
function coveredFromAir(state: SimState, world: World, force: TaskForce): boolean {
  const known = state.contacts.some(({ side, lastSeen, position, estimate }) => side === force.side && state.time - lastSeen < ENEMY_CARRIER_SEEN_SECONDS && ((estimate.types?.fleetCarrier ?? 0) + (estimate.types?.lightCarrier ?? 0) > 0) && distanceNmi(position, force.position) < ENEMY_CARRIER_NMI)
  if (known) return false
  const near = new Set(state.taskForces.filter(other => other.side === force.side && distanceNmi(other.position, force.position) <= COVER_NMI).map(other => other.id))
  return state.ships.some(ship => ship.taskForceId !== undefined && near.has(ship.taskForceId) && !ship.sunk && classOf(world.data, ship.id)?.aircraft.flightDeck !== undefined && (ship.damage?.deckOutUntil ?? -Infinity) <= state.time && !isDisabled(world, ship))
}

/** The nearest port of a force's side that could take a ship in, and how far. */
function portFor(state: SimState, world: World, force: TaskForce): { id: string; nmi: number } | undefined {
  let best: { id: string; nmi: number } | undefined
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side !== force.side || !record || record.port === 'anchorage' || base.ashore) continue
    const nmi = distanceNmi(force.position, record.position)
    if (!best || nmi < best.nmi) best = { id: base.id, nmi }
  }
  return best
}

/** What the staff does with a disabled ship: undefined while it waits to see. */
export function staffChoice(state: SimState, world: World, force: TaskForce, hull: ShipState, asked: DisabledShip): DisabledChoice | undefined {
  const damage = hull.damage as ShipDamage
  const waited = state.time - asked.since
  const near = enemyNear(state, force.side, force)
  const port = portFor(state, world, force)
  const enemyAir = state.bases.reduce((least, base) => {
    const record = world.data.bases[base.id]
    return base.side !== force.side && record?.airfield ? Math.min(least, distanceNmi(record.position, force.position)) : least
  }, Infinity)
  const underAirfields = enemyAir < ENEMY_AIR_NMI && port !== undefined && port.nmi > enemyAir
  const reachable = port !== undefined && !near && ((port.nmi <= TOW_FURTHEST_NMI && !underAirfields) || (port.nmi <= COVERED_TOW_NMI && coveredFromAir(state, world, force)))
  const small = (modelOf(world.data, hull.id)?.model.displacementTons ?? 0) < 4000
  const tower = towerNear(state, world, force, hull)
  if (damage.abandoned !== undefined) {
    if (waited < (near ? STAFF_WAITS_NEAR_SECONDS : STAFF_WAITS_SECONDS)) return undefined
    if (!small && reachable && tower && salvageable(world, hull)) return 'tow'
    // Fires burn down, and floating ships can be boarded again; one settling, alight from end to end, or out of reach of a port or a tow, won't be.
    const model = modelOf(world.data, hull.id)?.model
    const settling = Math.abs(damage.list) >= 18 || (model !== undefined && damage.floodTons >= model.reserveTons * 0.65)
    const ablaze = damage.fire.filter(fire => fire > 0.6).length > damage.fire.length / 2
    if (!small && reachable && tower && !settling && !ablaze && waited < STAFF_WAITS_LARGE_SECONDS) return undefined
    return 'scuttle'
  }
  const burnt = hulk(world, hull) && !coveredFromAir(state, world, force)
  if (reachable && tower && !burnt && towable(world, hull)) return 'tow'
  // Still manned: her own people may get steam up again, and she is given up only when they have not. With no machinery
  // left and no tow there is nothing to wait for, and she isn't left for the enemy: Akagi, burnt out, was sunk by her own destroyers within the day.
  if (machineryGone(world, hull) && waited >= (near ? STAFF_WAITS_NEAR_SECONDS : STAFF_WAITS_SECONDS)) return 'scuttle'
  if (waited < (near ? 3 : 24) * 3600) return 'standBy'
  return 'scuttle'
}

/** Puts a ship and those with her in the hands of the staff to take home, or leaves them to the player. */
function bringHome(state: SimState, world: World, force: TaskForce): void {
  const port = portFor(state, world, force)
  // A convoy that has had to lie by a ship is one no longer: it takes what it carries to the port it makes for.
  const to = carryingTo(force)
  if (to !== undefined) shipStopped(state, to, force.side, 'turnedBack')
  delete force.convoy
  if (force.staff) {
    if (port) force.mission = { kind: 'retire', base: port.id }
    force.route = []
    return
  }
  const at = port && world.data.bases[port.id]?.position
  force.route = (at && findRoute(world.mask, force.position, at)) ?? []
}

/** A disabled ship is let go by the ship towing her, and the force lies by her again. */
function castOff(force: TaskForce, shipId: string): void {
  if (!inTow(force, shipId)) return
  force.tows = force.tows?.filter(tow => tow.shipId !== shipId)
  if (force.tows?.length === 0) delete force.tows
  delete force.mission
  force.route = []
}

/** Carries out a choice for a disabled ship. Returns why it can't be done, if it can't. */
export function decideDisabled(state: SimState, world: World, force: TaskForce, choice: DisabledChoice): string | undefined {
  const asked = force.disabled
  const hull = asked && shipsById(state).get(asked.shipId)
  if (!asked || !hull?.damage) return 'There is no decision waiting.'
  if (hull.sunk || !force.shipIds.includes(hull.id)) return `${nameOf(world, hull.id)} is no longer with ${force.name}.`
  if (asked.scuttleAt !== undefined) return 'She is already being sunk.'
  if (choice !== 'tow') castOff(force, hull.id)
  if (choice === 'scuttle') {
    hull.damage.abandoned ??= state.time
    hull.damage.parties = []
    delete hull.damage.alongside
    asked.choice = 'scuttle'
    asked.scuttleAt = state.time + SCUTTLE_SECONDS
    return undefined
  }
  if (choice === 'standBy') {
    asked.choice = 'standBy'
    asked.deadline = state.time + STAND_BY_SECONDS
    delete asked.told
    if (force.shipIds.length > 1) hull.damage.alongside = true
    return undefined
  }
  if (!towable(world, hull)) return TOO_FAR_GONE
  const tower = towerNear(state, world, force, hull)
  if (!tower) return NO_TOWER
  if (hull.damage.abandoned !== undefined) reboard(state, world, hull, hull.damage)
  hull.damage.alongside = true
  if (tower.force !== force) {
    // She comes over with what she carries: with her craft and all where she was alone, else as a detachment of her force.
    let from = tower.force
    if (from.shipIds.length > 1) {
      from.shipIds = from.shipIds.filter(id => id !== tower.ship.id)
      const alone = newTaskForce(state, world, from.side, from.name, from.position, from.heading, [tower.ship])
      splitCargo(state, world.data, from, alone)
      divideWork(state, world, from, alone)
      from = alone
    } else endRendezvous(state, world, from)
    joinTaskForces(state, world, from, force)
  }
  ;(force.tows ??= []).push({ shipId: hull.id, byId: tower.ship.id, speedKnots: tower.knots, disabled: true })
  force.speedKnots = tower.knots
  force.outOfFuel = false
  asked.choice = 'tow'
  bringHome(state, world, force)
  return undefined
}

/** A disabled ship leaves her force, with a destroyer to stand by her, and her side is asked what to do with her. */
function leaveBehind(state: SimState, world: World, taskForce: TaskForce, hull: ShipState, ships: Map<string, ShipState>): void {
  const name = nameOf(world, hull.id)
  let force = taskForce
  const escort = standsBy(world, taskForce, ships, hull.id)
  const leaving = [hull, ...(escort ? [escort] : [])]
  // Where those are all there is, the force itself lies by her.
  if (leaving.length < taskForce.shipIds.length) {
    const position = shipPosition(state, hull) ?? taskForce.position
    for (const admiral of state.admirals) {
      if (admiral.flagship !== hull.id || admiral.killed) continue
      const next = flagshipFor(state, world, taskForce, leaving.map(ship => ship.id))
      if (!next) continue
      admiral.flagship = next
      tell(state, { side: hull.side, kind: 'admiral', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...position }, detail: `The flag has shifted from ${name}, disabled, to ${nameOf(world, next)}.` })
    }
    taskForce.shipIds = taskForce.shipIds.filter(id => !leaving.some(ship => ship.id === id))
    for (const ship of leaving) {
      delete ship.conned
      delete ship.helm
      delete ship.orderedTargetId
    }
    force = newTaskForce(state, world, taskForce.side, `${name}, disabled`, position, taskForce.heading, leaving)
    if (taskForce.staff) force.staff = true
    splitCargo(state, world.data, taskForce, force)
    divideWork(state, world, taskForce, force)
  } else {
    if (force.rendezvous) endRendezvous(state, world, force)
    delete force.mission
    delete force.landing
    if (force.side !== state.human) force.staff = true
  }
  if (force.side !== state.human) force.staff = true
  force.route = []
  force.disabled = { id: state.nextId++, shipId: hull.id, since: hull.damage?.abandoned ?? state.time, deadline: state.time + ANSWER_SECONDS }
}

function ask(state: SimState, world: World, force: TaskForce, hull: ShipState): void {
  const asked = force.disabled as DisabledShip
  asked.told = true
  asked.deadline = state.time + ANSWER_SECONDS
  tell(state, { side: force.side, kind: 'shipDisabled', taskForceId: force.id, taskForceName: force.name, shipId: hull.id, position: { ...force.position }, detail: hull.damage?.abandoned !== undefined ? `${nameOf(world, hull.id)} is abandoned and still afloat.` : `${nameOf(world, hull.id)} can't make way.` })
}

/** The ship is no longer to be dealt with: sunk, or under way again. What is left of the force goes home, or waits for orders. */
function settle(state: SimState, world: World, force: TaskForce): void {
  const towed = force.disabled?.shipId
  delete force.disabled
  force.tows = force.tows?.filter(tow => tow.shipId !== towed)
  if (force.tows?.length === 0) delete force.tows
  if (force.shipIds.length > 0 && force.staff) bringHome(state, world, force)
}

/** Every few minutes: the ships disabled at sea are left with a ship to stand by them, and what was decided for them is done. */
export function disabledShips(state: SimState, world: World): void {
  if (!state.ships.some(ship => ship.damage && atSea(ship))) {
    for (const force of state.taskForces) if (force.disabled) settle(state, world, force)
    return
  }
  const ships = shipsById(state)
  const firing = new Set(state.engagements.filter(engagement => state.time - (engagement.lastFire ?? -Infinity) < QUIET_SECONDS).flatMap(engagement => engagement.taskForceIds))
  for (const taskForce of [...state.taskForces]) {
    if (taskForce.disabled || taskForce.submerged !== undefined || firing.has(taskForce.id)) continue
    const hull = taskForce.shipIds.map(id => ships.get(id)).find(ship => ship && !inTow(taskForce, ship.id) && isDisabled(world, ship))
    if (hull) leaveBehind(state, world, taskForce, hull, ships)
  }
  for (const force of [...state.taskForces]) {
    const asked = force.disabled
    if (!asked) continue
    const hull = ships.get(asked.shipId)
    if (!hull?.damage || hull.sunk || !force.shipIds.includes(hull.id)) {
      settle(state, world, force)
      continue
    }
    if (asked.scuttleAt !== undefined) {
      if (state.time < asked.scuttleAt) continue
      const by = force.shipIds.map(id => ships.get(id)).find(ship => ship && ship !== hull && !isDisabled(world, ship) && (classOf(world.data, ship.id) as ShipClass).main.length + (classOf(world.data, ship.id) as ShipClass).torpedoes.length > 0)
      const doomed = hull.damage
      sinkShip({ state, world }, hull, by ? `Scuttled by ${nameOf(world, by.id)}` : 'Scuttled by her own crew')
      doomed.parties = []
      settle(state, world, force)
      continue
    }
    if (!isDisabled(world, hull)) {
      delete hull.damage.alongside
      settle(state, world, force)
      continue
    }
    const players = force.side === state.human && !force.staff
    if (asked.choice === 'tow' && force.tows?.some(tow => tow.shipId === hull.id && force.shipIds.includes(tow.byId))) {
      // The staff lets go one that is burnt out since the line was passed, hit again as Hornet was, unless its carriers cover her.
      if (players || !hulk(world, hull) || coveredFromAir(state, world, force)) continue
      castOff(force, hull.id)
      delete asked.choice
    }
    if (asked.choice === 'tow') {
      // The tow has parted: the ship towing her is gone.
      delete asked.choice
      delete force.tows
      force.route = []
    }
    if (players) {
      if (asked.choice === 'standBy' && state.time < asked.deadline) {
        // The ships by her put a party back aboard once her fires are down.
        if (hull.damage.abandoned !== undefined && force.shipIds.length > 1 && salvageable(world, hull)) reboard(state, world, hull, hull.damage)
        continue
      }
      if (!asked.told) {
        delete asked.choice
        ask(state, world, force, hull)
        continue
      }
      if (state.time < asked.deadline) continue
    }
    const choice = staffChoice(state, world, force, hull, asked)
    if (choice === undefined || (choice === asked.choice && choice === 'standBy')) continue
    if (decideDisabled(state, world, force, choice) !== undefined) decideDisabled(state, world, force, 'standBy')
  }
}
