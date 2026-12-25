import { dangerous } from '../ai/keepClear.ts'
import { nightAt, underHisAir } from '../ai/contest.ts'
import { isAuto } from '../ai/battleAi.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { portNow } from '../data/ports.ts'
import { shipRecord } from '../data/ships.ts'
import { tell } from '../detect/messages.ts'
import { divideWork, joinTaskForces, newTaskForce } from '../logistics/convoy.ts'
import { TOW_KNOTS, classOf, inTow, shipsById } from '../logistics/fuel.ts'
import { endRendezvous } from '../logistics/rendezvous.ts'
import { carryingTo, shipStopped } from '../land/roads.ts'
import { splitCargo } from '../logistics/supply.ts'
import type { ShipDamage, ShipState, SimState, World } from '../state.ts'
import { flagshipFor } from '../unit/admiral.ts'
import type { DisabledChoice, DisabledShip, ScuttleMeans, ScuttleTry, Side, TaskForce } from '../unit/taskForce.ts'
import { destination, distanceNmi } from '../world/geometry.ts'
import { isLand } from '../world/landMask.ts'
import { findRoute } from '../world/pathfinding.ts'
import { weatherAt } from '../world/weather.ts'
import { SEA_VALVES_SECONDS, condition, gutted, modelOf, shipPosition } from './damage.ts'
import { ROUNDS_A_TRY, TORPEDOES_A_TRY, fireOn, meansToSink, newTry, reloadBeside, torpedoesReady } from './scuttling.ts'

/**
 * A ship disabled in battle, and what her admiral does with her (`doc/simulation/damage.md`, "Ships disabled"). Once
 * the fire has died away a ship that is abandoned, or can't make way, is left by her force with a destroyer to stand
 * by her, and her side is asked: finish her off, take her in tow, go on standing by, or leave her. Sinking her is done with what
 * there is and may fail (`scuttling.ts`); left, she drifts, and either side may come on her. A side's staff answers for the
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
/** It takes this long to take off the last men and stand clear, whether she is then sunk or left. */
const TAKE_OFF_SECONDS = 1800
/** After the last torpedo or shell she is watched this long before it is said that she will not sink. */
const WATCH_SECONDS = 3600
/** The enemy's ships are reckoned to come at this speed, and to be upon a force when they are this near. */
const COMING_KNOTS = 25
const UPON_NMI = 10
/** A hulk adrift goes down the wind at this share of its speed. */
const LEEWAY = 0.03
/** Warships that pass this near a hulk adrift, and see her, sink her if they can. */
const FINDS_NMI = 10
/** Her own side doesn't go back to a hulk it has left before this. */
const GOES_BACK_SECONDS = 3600
/** Standing by, the question is put again for an enemy who could be here within this long, and again when he could be in half the time he was put at. */
const COMING_SOON_SECONDS = 6 * 3600
/** The ship to tow her is looked for this far off, in every force of her side that is not fighting. */
const TOWER_WITHIN_NMI = 25
/** A ship can tow another up to this many times her own weight; one heavier than herself only slowly. */
const TOWS_UP_TO = 5
const HEAVY_TOW_KNOTS = 5
/** The enemy's warships are about if one of his forces was seen this near in the last hours. */
const ENEMY_NEAR_NMI = 60
const ENEMY_SEEN_SECONDS = 3 * 3600
/**
 * How long a ship is stood by where his aircraft can come by day: till it has been dark a while, in which she may raise steam or be taken in tow.
 * Destroyers stayed by the Hiei from dawn until she was given up at half past three, and by the Ryujo and the Princeton for the afternoon; the
 * Umikaze, wrecked by bombers, was towed in to Rabaul by the Asashio. A small one hit again as she lies is not worth the ship by her: the Mutsuki
 * was sunk lying by a crippled transport. One crippled after dark has the night, and is given up in time for those by her to be gone before it is light.
 */
const DARK_A_WHILE_SECONDS = 2 * 3600
const HIT_AGAIN_SECONDS = 2 * 3600
const GONE_BEFORE_DAWN_SECONDS = 3 * 3600
/** An abandoned ship's men are taken off and she is sunk without more waiting: the Langley was, half an hour after the last of them left her. */
const ABANDONED_UNDER_AIR_SECONDS = 1800
/** A large ship has two destroyers by her where the force has as many again to go on with: Arashio and Asashio by the Mikuma, and two by the Ryujo. */
const STAND_BY_LARGE = 2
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
  delete damage.seaValves
  delete damage.finishing
  damage.salvageParty = state.time
  damage.decisions = []
  const deck = found.model.compartments.find(compartment => compartment.level === 'deck')?.index ?? 0
  damage.parties = [0, 1].map(() => ({ compartment: deck, strength: 0.6, task: 'idle' as const }))
}

/** The force's destroyers or escorts to stand by a disabled ship, one or for a large ship two: those with torpedoes to finish her with before those without. */
function standsBy(world: World, taskForce: TaskForce, ships: Map<string, ShipState>, hull: ShipState): ShipState[] {
  const able: { ship: ShipState; score: number }[] = []
  for (const id of taskForce.shipIds) {
    const ship = ships.get(id)
    const type = classOf(world.data, id)?.type
    if (id === hull.id || !ship || ship.sunk || (type !== 'destroyer' && type !== 'escort') || inTow(taskForce, id) || taskForce.tows?.some(tow => tow.byId === id) || isDisabled(world, ship)) continue
    able.push({ ship, score: ((ship.tubes ?? [1]).some(count => count > 0) ? 2 : 0) - (ship.damage ? 1 : 0) })
  }
  const count = !isSmall(world, hull) && able.length >= 2 * STAND_BY_LARGE ? STAND_BY_LARGE : 1
  return able.sort((a, b) => b.score - a.score).slice(0, count).map(each => each.ship)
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

/** Whether one of his carriers was made out within a day's reach of a force in the last day. */
function hisCarrierNear(state: SimState, force: TaskForce): boolean {
  return state.contacts.some(({ side, lastSeen, position, estimate }) => side === force.side && state.time - lastSeen < ENEMY_CARRIER_SEEN_SECONDS && ((estimate.types?.fleetCarrier ?? 0) + (estimate.types?.lightCarrier ?? 0) > 0) && distanceNmi(position, force.position) < ENEMY_CARRIER_NMI)
}

/** Whether a carrier of a force's side that can still fly is near enough to cover it, and the enemy has none known of that could reach it. */
function coveredFromAir(state: SimState, world: World, force: TaskForce): boolean {
  if (hisCarrierNear(state, force)) return false
  const near = new Set(state.taskForces.filter(other => other.side === force.side && distanceNmi(other.position, force.position) <= COVER_NMI).map(other => other.id))
  return state.ships.some(ship => ship.taskForceId !== undefined && near.has(ship.taskForceId) && canFly(state, world, ship))
}

/** The nearest port of a force's side that could take a ship in, and how far. */
function portFor(state: SimState, world: World, force: TaskForce): { id: string; nmi: number } | undefined {
  let best: { id: string; nmi: number } | undefined
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side !== force.side || !record || portNow(world.data, base, state.time) === 'anchorage' || base.ashore) continue
    const nmi = distanceNmi(force.position, record.position)
    if (!best || nmi < best.nmi) best = { id: base.id, nmi }
  }
  return best
}

/** The ships by a hulk that could sink her. */
function shipsBy(state: SimState, world: World, force: TaskForce, hull: ShipState): ShipState[] {
  const ships = shipsById(state)
  return force.shipIds.flatMap(id => ships.get(id) ?? []).filter(ship => ship !== hull && !ship.sunk && !isDisabled(world, ship))
}

/** The nearest of the enemy's warships as a side last knew them, and how soon they could be on a force; undefined if none has been seen in the last hours. */
export function enemyComing(state: SimState, force: TaskForce): { nmi: number; seen: number; arrivesSeconds: number } | undefined {
  let best: { nmi: number; seen: number; arrivesSeconds: number } | undefined
  for (const { side, lastSeen, position, speedKnots, estimate } of state.contacts) {
    const seen = state.time - lastSeen
    if (side !== force.side || seen >= ENEMY_SEEN_SECONDS || (estimate.types !== undefined && !dangerous(estimate.types))) continue
    const nmi = distanceNmi(position, force.position)
    const arrivesSeconds = Math.max(0, (Math.max(0, nmi - UPON_NMI) / Math.max(COMING_KNOTS, speedKnots ?? 0)) * 3600 - seen)
    if (!best || arrivesSeconds < best.arrivesSeconds) best = { nmi, seen, arrivesSeconds }
  }
  return best
}

/** How long it takes to have a hulk sunk: her men taken off, unless that is done, and the firing or the flooding, but not the watch to see if she goes. */
function sinkingSeconds(means: ScuttleMeans, tried: boolean): number {
  return (tried ? 0 : TAKE_OFF_SECONDS) + (means === 'seaValves' ? SEA_VALVES_SECONDS : means === 'torpedoes' ? (TORPEDOES_A_TRY - 1) * DISABLED_EVERY_SECONDS : 5 * DISABLED_EVERY_SECONDS)
}

/** What a disabled ship could be sunk with now, if anything. */
function meansFor(state: SimState, world: World, force: TaskForce, hull: ShipState): ScuttleMeans | undefined {
  return meansToSink({ state, world }, shipsBy(state, world, force, hull), hull.damage?.abandoned === undefined)
}

/**
 * Whether the staff sinks a hulk it has given up, or leaves her. It goes on with torpedoes while there are any and then with guns once, as
 * Mustin and Anderson did with Hornet; and it leaves her where the enemy could be on the ships by her before they had done.
 */
function sinkOrLeave(state: SimState, world: World, force: TaskForce, hull: ShipState, asked: DisabledShip): DisabledChoice {
  const means = meansFor(state, world, force, hull)
  const tried = asked.tries ?? []
  if (means === undefined || (means !== 'torpedoes' && tried.some(each => each.means === means))) return 'leave'
  if (force.shipIds.length === 1) return 'scuttle'
  const coming = enemyComing(state, force)
  return coming && coming.arrivesSeconds < sinkingSeconds(means, tried.length > 0) ? 'leave' : 'scuttle'
}

/** Whether a side's staff would try to bring a ship in from where she lies: a port near enough, and neither the enemy's ships nor his airfields in the way. */
function couldBringIn(state: SimState, world: World, force: TaskForce, near: boolean): boolean {
  const port = portFor(state, world, force)
  const enemyAir = state.bases.reduce((least, base) => {
    const record = world.data.bases[base.id]
    return base.side !== force.side && record?.airfield ? Math.min(least, distanceNmi(record.position, force.position)) : least
  }, Infinity)
  const underAirfields = enemyAir < ENEMY_AIR_NMI && port !== undefined && port.nmi > enemyAir
  return port !== undefined && !near && ((port.nmi <= TOW_FURTHEST_NMI && !underAirfields) || (port.nmi <= COVERED_TOW_NMI && coveredFromAir(state, world, force)))
}

/** Ships under this tonnage the staff doesn't try to save once they are abandoned. */
const SMALL_TONS = 4000
const isSmall = (world: World, hull: ShipState): boolean => (modelOf(world.data, hull.id)?.model.displacementTons ?? 0) < SMALL_TONS

/** Whether his aircraft are to be looked for by day where a force lies by a cripple: he is believed to have fields or carriers in reach, or has bombed her within the day, with no carrier of its own side's to cover it. */
function underHisAircraft(state: SimState, world: World, force: TaskForce, hull: ShipState): boolean {
  if (coveredFromAir(state, world, force)) return false
  return underHisAir(state, world, force.side, force.position) || hisCarrierNear(state, force) || (hull.damage !== undefined && hull.damage.bombHits > 0 && state.time - (hull.damage.toldHit ?? -Infinity) < SECONDS_PER_DAY)
}

/** When a crippled ship lying under his aircraft is given up, if she has neither got under way nor been taken in tow. */
function standsByUntil(world: World, force: TaskForce, hull: ShipState, since: SimTime): SimTime {
  const { dusk, dawn } = nightAt(since, force.position)
  if (isSmall(world, hull) && (hull.damage?.toldHit ?? -Infinity) > since + DISABLED_EVERY_SECONDS) return since + HIT_AGAIN_SECONDS
  // Crippled by day, when it has been dark a while; by night, before it is light.
  if (since < dusk) return dusk + DARK_A_WHILE_SECONDS
  return Math.max(since + DARK_A_WHILE_SECONDS, dawn - GONE_BEFORE_DAWN_SECONDS)
}

/** What the staff does with a disabled ship: undefined while it waits to see. */
export function staffChoice(state: SimState, world: World, force: TaskForce, hull: ShipState, asked: DisabledShip): DisabledChoice | undefined {
  const damage = hull.damage as ShipDamage
  const waited = state.time - asked.since
  const near = enemyNear(state, force.side, force)
  // Given up already, and still afloat after it.
  if (asked.tries?.length) return sinkOrLeave(state, world, force, hull, asked)
  const reachable = couldBringIn(state, world, force, near)
  const small = isSmall(world, hull)
  const underAir = underHisAircraft(state, world, force, hull)
  const tower = towerNear(state, world, force, hull)
  if (damage.abandoned !== undefined) {
    if (waited < (near ? STAFF_WAITS_NEAR_SECONDS : underAir ? ABANDONED_UNDER_AIR_SECONDS : STAFF_WAITS_SECONDS)) return undefined
    if (!small && reachable && tower && salvageable(world, hull)) return 'tow'
    // Fires burn down, and floating ships can be boarded again; one settling, alight from end to end, or out of reach of a port or a tow, won't be.
    const model = modelOf(world.data, hull.id)?.model
    const settling = Math.abs(damage.list) >= 18 || (model !== undefined && damage.floodTons >= model.reserveTons * 0.65)
    const ablaze = damage.fire.filter(fire => fire > 0.6).length > damage.fire.length / 2
    if (!small && reachable && tower && !settling && !ablaze && waited < STAFF_WAITS_LARGE_SECONDS) return undefined
    return sinkOrLeave(state, world, force, hull, asked)
  }
  const burnt = hulk(world, hull) && !coveredFromAir(state, world, force)
  if (reachable && tower && !burnt && towable(world, hull)) return 'tow'
  // Still manned: her own people may get steam up again, and she is given up only when they have not. With no machinery
  // left and no tow there is nothing to wait for, and she isn't left for the enemy: Akagi, burnt out, was sunk by her own destroyers within the day.
  if (machineryGone(world, hull) && waited >= (near ? STAFF_WAITS_NEAR_SECONDS : STAFF_WAITS_SECONDS)) return sinkOrLeave(state, world, force, hull, asked)
  if (waited < (near ? 3 : 24) * 3600 && !(underAir && state.time >= standsByUntil(world, force, hull, asked.since))) return 'standBy'
  return sinkOrLeave(state, world, force, hull, asked)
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

const ALREADY_SINKING = 'She is already being sunk. Leave her to break it off.'
const NOBODY_BY_HER = 'No ship is by her. Send one, and have it join her.'
const NO_MEANS = 'Nothing by her has a torpedo or a gun to sink her with, and her men are off her.'
const NOBODY_TO_TAKE_THEM_OFF = 'No ship is by her to take off her men.'
const ALREADY_LEFT = 'She has been left.'

/** Why a disabled ship can't be stood by, sunk or left now, where she can't. */
function whyNot(state: SimState, world: World, force: TaskForce, hull: ShipState, asked: DisabledShip, choice: Exclude<DisabledChoice, 'tow'>): string | undefined {
  const alone = shipsBy(state, world, force, hull).length === 0
  if (choice === 'leave') return asked.left !== undefined ? ALREADY_LEFT : alone && hull.damage?.abandoned === undefined ? NOBODY_TO_TAKE_THEM_OFF : undefined
  if (asked.scuttleAt !== undefined) return ALREADY_SINKING
  if (asked.left !== undefined && alone) return NOBODY_BY_HER
  return choice === 'scuttle' && meansFor(state, world, force, hull) === undefined ? NO_MEANS : undefined
}

/** The ships that lay by a disabled ship under her name take one of their own; a force that lay by one of its own keeps its name. */
function ownName(world: World, force: TaskForce, hullId: string): void {
  const [first] = force.shipIds
  if (first === undefined || force.name !== `${nameOf(world, hullId)}, disabled`) return
  force.name = force.shipIds.length === 1 ? nameOf(world, first) : `${nameOf(world, first)} and ${force.shipIds.length - 1} more`
}

/** The nobody-aboard hulk is left: the ships by her go, and she is a force of her own that nobody can give orders to. */
function castAdrift(state: SimState, world: World, force: TaskForce, hull: ShipState, asked: DisabledShip): void {
  const damage = hull.damage as ShipDamage
  damage.abandoned ??= state.time
  damage.parties = []
  delete damage.alongside
  // Her open sea valves go on sinking her; torpedoes and shells have done what they will.
  if (!damage.seaValves) delete damage.finishing
  delete asked.scuttleAt
  delete asked.leaveAt
  delete asked.told
  asked.choice = 'leave'
  asked.left = state.time
  const others = force.shipIds.filter(id => id !== hull.id)
  const adrift = `${nameOf(world, hull.id)}, adrift`
  if (others.length > 0) {
    force.shipIds = others
    const alone = newTaskForce(state, world, force.side, adrift, shipPosition(state, hull) ?? force.position, force.heading, [hull])
    splitCargo(state, world.data, force, alone)
    divideWork(state, world, force, alone)
    if (force.staff) alone.staff = true
    ownName(world, force, hull.id)
    alone.speedKnots = 0
    alone.outOfFuel = false
    if (force.staff) bringHome(state, world, force)
  } else {
    force.name = adrift
    force.route = []
    force.speedKnots = 0
  }
}

/** What bears on whether a ship is still to be stood by. */
function howItStands(state: SimState, world: World, force: TaskForce, hull: ShipState): NonNullable<DisabledShip['stoodBy']> {
  const coming = enemyComing(state, force)
  return { tow: towable(world, hull) && towerNear(state, world, force, hull) !== undefined, abandoned: hull.damage?.abandoned !== undefined, since: state.time, ...(coming && { arrivesSeconds: coming.arrivesSeconds }) }
}

/** What has changed since a ship was ordered stood by that her side would want to be asked about, in words; undefined if nothing has. */
function changed(state: SimState, world: World, force: TaskForce, hull: ShipState, asked: DisabledShip): string | undefined {
  const was = asked.stoodBy
  const now = howItStands(state, world, force, hull)
  if (!was) return ''
  if (now.abandoned && !was.abandoned) return 'Her men have left her.'
  if ((hull.damage?.toldHit ?? -Infinity) > was.since) return 'She has been hit again.'
  if (now.arrivesSeconds !== undefined && now.arrivesSeconds < Math.min(COMING_SOON_SECONDS, (was.arrivesSeconds ?? Infinity) / 2)) return 'The enemy is nearer.'
  return now.tow && !was.tow ? 'A ship near enough can now tow her.' : undefined
}

/** Carries out a choice for a disabled ship. Returns why it can't be done, if it can't. */
export function decideDisabled(state: SimState, world: World, force: TaskForce, choice: DisabledChoice): string | undefined {
  const asked = force.disabled
  const hull = asked && shipsById(state).get(asked.shipId)
  if (!asked || !hull?.damage) return 'There is no decision waiting.'
  if (hull.sunk || !force.shipIds.includes(hull.id)) return `${nameOf(world, hull.id)} is no longer with ${force.name}.`
  if (choice !== 'tow') {
    const why = whyNot(state, world, force, hull, asked, choice)
    if (why !== undefined) return why
    castOff(force, hull.id)
  } else if (asked.scuttleAt !== undefined) return ALREADY_SINKING
  if (choice === 'leave') {
    if (hull.damage.abandoned !== undefined) castAdrift(state, world, force, hull, asked)
    else {
      asked.choice = 'leave'
      asked.leaveAt ??= state.time + TAKE_OFF_SECONDS
    }
    return undefined
  }
  if (choice === 'scuttle') {
    if (hull.damage.abandoned === undefined) asked.crewAboard = true
    hull.damage.abandoned ??= state.time
    hull.damage.parties = []
    delete hull.damage.alongside
    delete asked.leaveAt
    asked.choice = 'scuttle'
    asked.scuttleAt = state.time + (asked.tries?.length ? 0 : TAKE_OFF_SECONDS)
    return undefined
  }
  if (choice === 'standBy') {
    asked.choice = 'standBy'
    delete asked.leaveAt
    asked.stoodBy = howItStands(state, world, force, hull)
    delete asked.told
    if (force.shipIds.length > 1) hull.damage.alongside = true
    return undefined
  }
  if (!towable(world, hull)) return TOO_FAR_GONE
  const tower = towerNear(state, world, force, hull)
  if (!tower) return NO_TOWER
  if (hull.damage.abandoned !== undefined) reboard(state, world, hull, hull.damage)
  // Men are aboard her again: what was fired at her is no guide to what is done if she is given up another time.
  delete asked.tries
  delete asked.crewAboard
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
  force.name = force.name.replace(/, adrift$/, ', disabled')
  asked.choice = 'tow'
  delete asked.leaveAt
  delete asked.left
  delete asked.finders
  bringHome(state, world, force)
  return undefined
}

/** Whether a ship is a carrier that can still fly her aircraft. */
function canFly(state: SimState, world: World, ship: ShipState): boolean {
  return !ship.sunk && classOf(world.data, ship.id)?.aircraft.flightDeck !== undefined && (ship.damage?.deckOutUntil ?? -Infinity) <= state.time && !isDisabled(world, ship)
}

/** Whether a force has work that it doesn't leave for a cripple: a landing, or what it carries to a base. */
const boundToLand = (force: TaskForce): boolean => force.landing !== undefined || force.mission?.kind === 'invade' || force.mission?.kind === 'reinforce' || carryingTo(force) !== undefined

/**
 * Whom the staff keeps by a large ship it means to bring in, besides her destroyers. A force with another carrier to cover her closes round her
 * and takes her out, as Franklin's did in March 1945; any other leaves her a ship that can tow her, as Birmingham stayed by Princeton and Wichita by
 * Canberra. One that couldn't be brought in has her destroyers only.
 */
function staysToo(state: SimState, world: World, taskForce: TaskForce, hull: ShipState, ships: Map<string, ShipState>): ShipState[] {
  if (isSmall(world, hull) || (taskForce.side === state.human && !taskForce.staff) || !couldBringIn(state, world, taskForce, enemyNear(state, taskForce.side, taskForce))) return []
  const others = taskForce.shipIds.flatMap(id => ships.get(id) ?? []).filter(ship => ship !== hull && !ship.sunk)
  if (!taskForce.disabled && !boundToLand(taskForce) && !hisCarrierNear(state, taskForce) && others.some(ship => canFly(state, world, ship))) return others
  const tower = towerNear(state, world, taskForce, hull)
  return tower?.force === taskForce ? [tower.ship] : []
}

/** A disabled ship leaves her force, with a destroyer or two to stand by her and whoever else stays, and her side is asked what to do with her. */
function leaveBehind(state: SimState, world: World, taskForce: TaskForce, hull: ShipState, ships: Map<string, ShipState>): void {
  const name = nameOf(world, hull.id)
  let force = taskForce
  const leaving = [...new Set([hull, ...standsBy(world, taskForce, ships, hull), ...staysToo(state, world, taskForce, hull, ships)])]
  // A force that lies by one ship already parts with another only while it has ships to leave with her.
  if (taskForce.disabled && leaving.length >= taskForce.shipIds.length - 1) return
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
    // Parted by the game and not by an order of the player's: the staff may take them, where it runs the fleet.
    else if (force.side === state.human) force.opening = true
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

/** What is known of a disabled ship's plight, for whoever must choose: what each choice would take, and why it can't be made where it can't. */
export interface DisabledOutlook {
  /** The port she would be towed to, how far it is and how long the tow, where there is a ship to tow her. */
  tow?: { port: string; nmi: number; seconds: number }
  /** What she would be sunk with, how much of it, and how long until the last of it is fired or her holds are full. */
  sink?: { means: ScuttleMeans; count: number; ready: number; seconds: number }
  /** How long until the ships by her are away, leaving her. */
  leaveSeconds: number
  /** The nearest of the enemy's warships by the side's reports, how old the report is, and how soon they could be here. */
  enemy?: { nmi: number; seen: number; arrivesSeconds: number }
  refused: Partial<Record<Exclude<DisabledChoice, 'tow'>, string>>
}

export function disabledOutlook(state: SimState, world: World, force: TaskForce): DisabledOutlook | undefined {
  const asked = force.disabled
  const hull = asked && shipsById(state).get(asked.shipId)
  if (!asked || !hull?.damage) return undefined
  const context = { state, world }
  const by = shipsBy(state, world, force, hull)
  const tried = (asked.tries?.length ?? 0) > 0
  const means = meansFor(state, world, force, hull)
  const ready = means === 'torpedoes' ? by.reduce((sum, ship) => sum + torpedoesReady(context, ship), 0) : 0
  const tower = towable(world, hull) ? towerNear(state, world, force, hull) : undefined
  const port = tower && portFor(state, world, force)
  const enemy = enemyComing(state, force)
  const refused: DisabledOutlook['refused'] = {}
  for (const choice of ['leave', 'scuttle', 'standBy'] as const) {
    const why = whyNot(state, world, force, hull, asked, choice)
    if (why !== undefined) refused[choice] = why
  }
  return {
    ...(port && tower && { tow: { port: (world.data.bases[port.id]?.name ?? port.id).replace(/ \(.*/, ''), nmi: port.nmi, seconds: (port.nmi / tower.knots) * 3600 } }),
    ...(means && { sink: { means, count: means === 'torpedoes' ? Math.min(TORPEDOES_A_TRY, ready) : means === 'guns' ? ROUNDS_A_TRY : 0, ready, seconds: sinkingSeconds(means, tried) } }),
    leaveSeconds: hull.damage.abandoned === undefined ? TAKE_OFF_SECONDS : 0,
    ...(enemy && { enemy }),
    refused,
  }
}

/** What she has had put into her at the last go, for the news that she will not sink. */
function spent({ means, fired, worked }: ScuttleTry): string {
  if (means === 'seaValves') return 'Her sea valves are open'
  if (means === 'guns') return `${fired} rounds have been fired into her`
  return `${fired === 1 ? 'One torpedo was' : `${fired} torpedoes were`} fired at her and ${worked === 0 ? 'none' : worked === fired ? 'all' : worked} went off`
}

function ask(state: SimState, world: World, force: TaskForce, hull: ShipState, news = ''): void {
  const asked = force.disabled as DisabledShip
  const last = asked.tries?.at(-1)
  asked.told = true
  asked.deadline = state.time + ANSWER_SECONDS
  tell(state, { side: force.side, kind: 'shipDisabled', taskForceId: force.id, taskForceName: force.name, shipId: hull.id, position: { ...force.position }, detail: `${last?.failed && hull.damage?.abandoned !== undefined ? `She will not sink. ${spent(last)}, and ${nameOf(world, hull.id)} is still afloat.` : hull.damage?.abandoned !== undefined ? `${nameOf(world, hull.id)} is abandoned and still afloat.` : `${nameOf(world, hull.id)} can't make way.`}${news === '' ? '' : ` ${news}`}` })
}

/** The ship is no longer to be dealt with: sunk, or under way again. What is left of the force goes home, or waits for orders. */
function settle(state: SimState, world: World, force: TaskForce): void {
  const towed = force.disabled?.shipId
  delete force.disabled
  force.tows = force.tows?.filter(tow => tow.shipId !== towed)
  if (force.tows?.length === 0) delete force.tows
  if (towed !== undefined) ownName(world, force, towed)
  if (force.shipIds.length > 0 && force.staff) bringHome(state, world, force)
}

/** Another look at a hulk ordered sunk: the next torpedo or shells, or the wait to see her go. */
function sinkHer(state: SimState, world: World, force: TaskForce, hull: ShipState, asked: DisabledShip): void {
  const context = { state, world }
  const damage = hull.damage as ShipDamage
  const by = shipsBy(state, world, force, hull)
  let now = asked.tries?.at(-1)
  if (!now || now.failed) {
    const means = meansToSink(context, by, asked.crewAboard === true)
    if (means === undefined) {
      delete asked.scuttleAt
      delete asked.choice
      delete asked.told
      return
    }
    now = newTry(context, means)
    ;(asked.tries ??= []).push(now)
    if (means === 'seaValves') {
      damage.seaValves = true
      damage.finishing = 'Scuttled by her own crew'
      now.last = state.time + SEA_VALVES_SECONDS
    }
  }
  if (now.means !== 'seaValves') {
    const next = fireOn(context, by, hull, now, 'Scuttled by')
    if (next) return
  }
  if (state.time - now.last < WATCH_SECONDS) return
  // If she goes later of what she has had, she was scuttled all the same.
  now.failed = true
  delete asked.scuttleAt
  delete asked.choice
  delete asked.told
}

/** Warships that come on a hulk adrift, the enemy's or her own side's with no hope of bringing her in, sink her if they can. */
function foundAdrift(state: SimState, world: World, force: TaskForce, hull: ShipState, asked: DisabledShip, firing: ReadonlySet<number>): void {
  const context = { state, world }
  const ships = shipsById(state)
  for (const other of state.taskForces) {
    if (other === force || other.submerged !== undefined || other.disabled || firing.has(other.id) || !isAuto(state, other) || other.orders?.holdFire) continue
    if (Math.abs(other.position.lat - force.position.lat) > FINDS_NMI / 60 || distanceNmi(other.position, force.position) > FINDS_NMI) continue
    if (other.side === force.side ? state.time - (asked.left as number) < GOES_BACK_SECONDS || enemyNear(state, other.side, other) : !state.contacts.some(contact => contact.side === other.side && contact.held && contact.taskForceId === force.id)) continue
    const by = other.shipIds.flatMap(id => ships.get(id) ?? []).filter(ship => !ship.sunk && !isDisabled(world, ship))
    if (asked.finders?.taskForceId !== other.id) asked.finders = { taskForceId: other.id, shots: [] }
    const { shots } = asked.finders
    for (const means of ['torpedoes', 'guns'] as const) {
      let now = shots.find(each => each.means === means)
      if (!now) shots.push((now = newTry(context, means)))
      if (!now.failed && fireOn(context, by, hull, now, 'Found adrift and sunk by')) return
      now.failed = true
    }
  }
}

/** A hulk left to herself, at another look: she goes down the wind, may be found, and may be gone back for. */
function driftOn(state: SimState, world: World, force: TaskForce, hull: ShipState, asked: DisabledShip, firing: ReadonlySet<number>): void {
  if (!force.battle) {
    const { windFrom, windKnots } = weatherAt(state.seed, state.time, force.position)
    const to = destination(force.position, (windFrom + 180) % 360, (windKnots * LEEWAY * DISABLED_EVERY_SECONDS) / 3600)
    // Ashore, she stays there.
    if (!isLand(world.mask, to.lat, to.lon)) force.position = to
  }
  // The staff takes her in tow after all where one of its ships comes back this way and the enemy has gone.
  if (force.staff && state.time % GOES_BACK_SECONDS === 0 && state.time - (asked.left as number) >= GOES_BACK_SECONDS && !isSmall(world, hull) && salvageable(world, hull) && !hulk(world, hull) && couldBringIn(state, world, force, enemyNear(state, force.side, force))) {
    const tower = towerNear(state, world, force, hull)
    if (tower && isAuto(state, tower.force) && decideDisabled(state, world, force, 'tow') === undefined) return
  }
  foundAdrift(state, world, force, hull, asked, firing)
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
    if (taskForce.disabled?.left !== undefined || taskForce.submerged !== undefined || firing.has(taskForce.id)) continue
    const hull = taskForce.shipIds.map(id => ships.get(id)).find(ship => ship && ship.id !== taskForce.disabled?.shipId && !inTow(taskForce, ship.id) && isDisabled(world, ship))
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
    const players = force.side === state.human && !force.staff
    reloadBeside({ state, world }, shipsBy(state, world, force, hull))
    if (asked.left !== undefined) {
      if (force.shipIds.length === 1) {
        driftOn(state, world, force, hull, asked, firing)
        continue
      }
      // Ships of her side have come to her, and the question is put again.
      delete asked.left
      delete asked.choice
      delete asked.finders
      force.name = force.name.replace(/, adrift$/, ', disabled')
    }
    if (asked.scuttleAt !== undefined) {
      const coming = players ? undefined : enemyComing(state, force)
      // The staff breaks off with the enemy as good as on the ships by her.
      if (coming && coming.arrivesSeconds < TAKE_OFF_SECONDS && force.shipIds.length > 1 && state.time >= asked.scuttleAt) castAdrift(state, world, force, hull, asked)
      else if (state.time >= asked.scuttleAt && !firing.has(force.id)) {
        sinkHer(state, world, force, hull, asked)
        if (hull.sunk) settle(state, world, force)
      }
      continue
    }
    if (!isDisabled(world, hull)) {
      delete hull.damage.alongside
      settle(state, world, force)
      continue
    }
    if (asked.leaveAt !== undefined) {
      if (state.time >= asked.leaveAt) castAdrift(state, world, force, hull, asked)
      continue
    }
    if (asked.choice === 'tow' && force.tows?.some(tow => tow.shipId === hull.id && force.shipIds.includes(tow.byId))) {
      // The staff lets go one that is burnt out since the line was passed, hit again as Hornet was, unless its carriers cover her.
      if (players || !hulk(world, hull) || coveredFromAir(state, world, force)) continue
      castOff(force, hull.id)
      delete asked.choice
    }
    if (asked.choice === 'tow') {
      // The tow has parted: the ship towing her is gone.
      delete asked.choice
      delete asked.told
      delete force.tows
      force.route = []
    }
    if (players) {
      // Standing by, the ships by her put a party back aboard once her fires are down.
      if (asked.choice === 'standBy' && hull.damage.abandoned !== undefined && force.shipIds.length > 1 && salvageable(world, hull)) {
        reboard(state, world, hull, hull.damage)
        delete asked.tries
        delete asked.crewAboard
        if (asked.stoodBy) asked.stoodBy.abandoned = false
      }
      const news = asked.choice === 'standBy' ? changed(state, world, force, hull, asked) : ''
      if (news === undefined) continue
      if (!asked.told) {
        delete asked.choice
        delete asked.stoodBy
        ask(state, world, force, hull, news)
        continue
      }
      if (state.time < asked.deadline) continue
    }
    const choice = staffChoice(state, world, force, hull, asked)
    if (choice === undefined || (choice === asked.choice && choice === 'standBy')) continue
    if (decideDisabled(state, world, force, choice) !== undefined) decideDisabled(state, world, force, 'standBy')
  }
}
