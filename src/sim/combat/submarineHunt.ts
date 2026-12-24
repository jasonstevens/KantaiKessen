import { nextRandom } from '../core/random.ts'
import type { AswWeapon } from '../data/schema.ts'
import { claim } from '../detect/claims.ts'
import { radarFit } from '../detect/contacts.ts'
import { tell } from '../detect/messages.ts'
import { lookoutHeightM, radarRangeNmi, sightingRanges } from '../detect/sighting.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import type { ShipState, SimState, World } from '../state.ts'
import { type Side, type TaskForce, rejoinRoute } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { weatherAt } from '../world/weather.ts'
import { sinkShip } from './damage.ts'
import { YARDS_PER_NMI, rangeYards } from './kinematics.ts'
import { boatsIn, dive, mustCharge, submarineLog } from './submarine.ts'
import { move } from './submarineAi.ts'
import { antiSubmarineFor, crewOf, navyOf } from './submarinePractice.ts'

/**
 * How a submarine is found and hunted (`doc/simulation/submarines.md`, "The hunt"): by the escorts of the force she is on,
 * by small craft off a harbour, or by ships sent out for her. Each pass goes by what the navy had that day
 * (`src/data/antiSubmarine/`, `src/data/aswWeapons/`): how far and how often its sonar holds her, what is dropped, and
 * whether it reaches as deep as she can go.
 */

/** An escort finds a boat under water this often a minute while she is within its sonar's range. Judgement, set by the half to three quarters of boats coming in that a normal screen found. */
const FINDS_A_MINUTE = 0.03
/** By day a ship this near a boat at periscope depth sees her periscope this often a minute. Judgement. */
const PERISCOPE_SEEN = { yards: 1500, aMinute: 0.03 }
/** By night a ship's lookouts that could make out a boat on the surface do so this often a minute; radar always does. Judgement: she comes in bows on and trimmed down. */
const LOOKOUTS_A_MINUTE = 0.3
/** A pass is made this often. */
const PASS_SECONDS = 600
/** One escort in so many leaves the force to hunt, and always one. Judgement. */
const ONE_IN = 3
/** With nobody having had her on so many passes, the hunt is given up. */
const LOST_PASSES = 3
/** With no contact, patterns are dropped where she was thought to be on the first passes only, and do this share of what one in contact does. Judgement. */
const BLIND_PASSES = 2
const BLIND_SHARE = 0.1
/** A veteran crew lying deep is held this share as often. Judgement. */
const VETERAN_HELD = 0.75
/** A boat already hurt is this many times as easily sunk. Judgement. */
const HURT_SINKS = 2
/** Below the deepest setting she is out of reach by so much, and the charge's own reach. */
const BURST_REACH_M = 8
const REACH_FADES_M = 20
/** At periscope depth. */
const PERISCOPE_DEPTH_M = 18
/** A hunter this close that sees her come up has her under its guns. */
const GUNS_NMI = 6
/** Small craft work together as one escort for so many, and no more than four. Judgement. */
export const CRAFT_AS_ONE = 6
const MOST_CRAFT_PARTIES = 4

const isEscort = (world: World, id: string): 'destroyer' | 'escort' | undefined => {
  const type = classOf(world.data, id)?.type
  return type === 'destroyer' || type === 'escort' ? type : undefined
}

/** The destroyers and escorts of a force that are with it: not sunk, nor off hunting a boat. */
export function escortsWith(state: SimState, world: World, force: TaskForce): ShipState[] {
  const index = shipsById(state)
  const away = new Set(state.taskForces.flatMap(boats => boats.hunted?.shipIds ?? []))
  return force.shipIds.flatMap(id => (isEscort(world, id) && !away.has(id) ? (index.get(id) ?? []) : [])).filter(ship => !ship.sunk && ship.damage?.abandoned === undefined)
}

/** How far a ship makes out a submarine on the surface where she is: by eye or by radar, in nautical miles. */
function seesBoatNmi(state: SimState, world: World, ship: ShipState, at: Position): number {
  const type = classOf(world.data, ship.id)?.type ?? 'cargoShip'
  return Math.max(sightingRanges(lookoutHeightM(type), ship.side, 'submarine', lightAt(state.time, at), weatherAt(state.seed, state.time, at)).detected, radarRangeNmi(radarFit(world.data, ship.id, state.time).rangeNmi, 'submarine'))
}

/** Whether the force a boat is on finds her in this minute, and how: its ships' sonar while she is under, their eyes and radar while she is up. */
export function escortsFind(state: SimState, world: World, boats: TaskForce, boat: ShipState, target: TaskForce, surfaced: boolean): 'seen' | 'sonar' | undefined {
  const at = boat.battle?.position ?? boats.position
  const index = shipsById(state)
  if (surfaced) {
    const day = lightAt(state.time, at).daylight >= 0.5
    let could = false
    for (const id of target.shipIds) {
      const ship = index.get(id)
      if (!ship?.battle || ship.sunk) continue
      const nmi = rangeYards(ship.battle.position, at) / YARDS_PER_NMI
      if (nmi <= radarRangeNmi(radarFit(world.data, id, state.time).rangeNmi, 'submarine')) return 'seen'
      could ||= nmi <= seesBoatNmi(state, world, ship, at)
    }
    return could && (day || nextRandom(state.random, state.seed, 'submarine') < LOOKOUTS_A_MINUTE) ? 'seen' : undefined
  }
  let misses = 1
  const day = !boats.deep && lightAt(state.time, at).daylight >= 0.5
  let unseen = 1
  for (const ship of escortsWith(state, world, target)) {
    if (!ship.battle) continue
    if (day && rangeYards(ship.battle.position, at) <= PERISCOPE_SEEN.yards) unseen *= 1 - PERISCOPE_SEEN.aMinute
    const { sonar } = antiSubmarineFor(world.data, navyOf(world.data, ship), state.time)
    if (ship.battle.speedKnots <= sonar.maxKnots && rangeYards(ship.battle.position, at) <= sonar.rangeYards) misses *= 1 - FINDS_A_MINUTE
  }
  if (unseen < 1 && nextRandom(state.random, state.seed, 'submarine') > unseen) return 'seen'
  return misses < 1 && nextRandom(state.random, state.seed, 'submarine') > misses ? 'sonar' : undefined
}

/** The small craft with depth charges sailing with a force. */
const craftWith = (state: SimState, world: World, force: TaskForce): number =>
  state.flotillas.reduce((sum, flotilla) => sum + (flotilla.taskForceId === force.id && world.data.craft[flotilla.craft]?.depthCharges !== undefined ? flotilla.count : 0), 0)

/** Starts a hunt for a force of boats by some of a force's escorts: those of a force she has fired on or been found by, or all of a force sent out for her. */
export function beginHunt(state: SimState, world: World, boats: TaskForce, force: TaskForce, datum: Position, why: 'fired' | 'found' | 'seen' | 'sonar', all = false): void {
  if (boats.hunted) return
  const with_ = escortsWith(state, world, force)
  const craft = craftWith(state, world, force)
  if (with_.length === 0 && craft === 0) return
  // On the surface in the dark, and nobody has seen her: she is gone before they know where to look.
  if (why === 'fired' && !boats.submerged && !with_.some(ship => distanceNmi(ship.battle?.position ?? force.position, boats.position) <= seesBoatNmi(state, world, ship, boats.position))) return
  const near = [...with_].sort((a, b) => distanceNmi(a.battle?.position ?? force.position, datum) - distanceNmi(b.battle?.position ?? force.position, datum))
  const hunters = all ? near : near.slice(0, Math.max(1, Math.ceil(near.length / ONE_IN)))
  const lead = hunters[0]
  const limit = antiSubmarineFor(world.data, lead ? navyOf(world.data, lead) : force.side === 'japan' ? 'japan' : 'unitedStates', state.time).huntPasses
  boats.hunted = { side: force.side, forceId: force.id, shipIds: hunters.map(ship => ship.id), craft, datum: { ...datum }, next: state.time + PASS_SECONDS, passes: 0, missed: 0, ...(!all && { limit }) }
  dive(boats, true, true)
  submarineLog.on?.({ kind: 'hunt', boats, target: force, hunters: hunters.length + (craft > 0 ? 1 : 0), why })
}

/** Starts a hunt by a harbour's small craft. */
export function huntOffHarbour(state: SimState, world: World, boats: TaskForce, side: Side, craft: number): void {
  if (boats.hunted) return
  boats.hunted = { side, shipIds: [], craft, datum: { ...boats.position }, next: state.time + PASS_SECONDS, passes: 0, missed: 0, limit: antiSubmarineFor(world.data, side === 'japan' ? 'japan' : 'unitedStates', state.time).huntPasses }
  dive(boats, true, true)
  submarineLog.on?.({ kind: 'hunt', boats, hunters: Math.ceil(craft / CRAFT_AS_ONE), why: 'harbour' })
}

/** How deep a boat lies: as deep as she is built for when she has gone down, or at periscope depth. */
export function depthOf(world: World, boats: TaskForce, boat: ShipState): number {
  return boats.deep ? (classOf(world.data, boat.id)?.submerged?.testDepthM ?? 60) : PERISCOPE_DEPTH_M
}

/** Whether a weapon reaches a depth, as a share: whole down to a charge's deepest setting and its burst's reach, and none well below it. One that bursts on touching her reaches any. */
export function reachAt(weapon: AswWeapon, depthM: number): number {
  return weapon.kind === 'aheadThrown' ? 1 : Math.max(0, Math.min(1, 1 - (depthM - Math.max(0, ...weapon.depthsM) - BURST_REACH_M) / REACH_FADES_M))
}

/** A boat goes down to the enemy. Her own side learns only that she does not come back. */
export function loseBoat(state: SimState, world: World, boats: TaskForce, boat: ShipState, side: Side, how: string, log: { by: string; hunters: number }, who: string, claimed: 'aircraft' | 'ships', target?: TaskForce): void {
  const at = { ...boats.position }
  submarineLog.on?.({ kind: 'lost', boats, ...(target && { target }), boat, ...log })
  sinkShip({ state, world }, boat, how)
  const told = state.messages.findLast(message => message.kind === 'shipSunk' && message.shipId === boat.id)
  if (told) {
    told.kind = 'submarineLost'
    delete told.detail
  }
  // Told already as she sank where they held a contact on her.
  if (!boat.sunk?.seen) claim(state, world, side, boat, { by: claimed, grounds: 'seen', position: at }, undefined, { told: who })
}

/** A boat is hurt and not sunk: she goes home. */
export function shake(state: SimState, boat: ShipState, boats: TaskForce): void {
  if (boat.shaken) return
  boat.shaken = true
  tell(state, { side: boat.side, kind: 'shipHit', shipId: boat.id, position: { ...boats.position }, detail: 'by depth charges: she must go home for repairs' })
}

/** One pass of the hunt: each hunter has its chance of holding her and drops what it has. */
function pass(state: SimState, world: World, boats: TaskForce, hunt: NonNullable<TaskForce['hunted']>): void {
  const data = world.data
  const index = shipsById(state)
  const force = state.taskForces.find(each => each.id === hunt.forceId)
  hunt.passes++
  const roll = (): number => nextRandom(state.random, state.seed, 'submarine')
  const parties: { navy: ReturnType<typeof navyOf>; type: 'destroyer' | 'escort'; ship?: ShipState }[] = hunt.shipIds.flatMap(id => {
    const ship = index.get(id)
    const type = isEscort(world, id)
    return ship && !ship.sunk && type && force?.shipIds.includes(id) ? [{ navy: navyOf(data, ship), type, ship }] : []
  })
  for (let party = 0; party < Math.min(MOST_CRAFT_PARTIES, Math.ceil(hunt.craft / CRAFT_AS_ONE)); party++) parties.push({ navy: hunt.side === 'japan' ? 'japan' : 'unitedStates', type: 'escort' })
  let held = false
  for (const { navy, type, ship } of parties) {
    const boat = boatsIn(state, boats)[0]
    if (!boat) return
    const gear = antiSubmarineFor(data, navy, state.time)
    const depthM = depthOf(world, boats, boat)
    const has = roll() < gear.sonar.holds * (boats.deep && crewOf(boat) === 'veteran' ? VETERAN_HELD : 1)
    if (has) {
      held = true
      hunt.datum = { ...boats.position }
    } else if (hunt.passes > BLIND_PASSES) continue
    const left = ship ? (ship.depthCharges ??= gear.stowage[type].aboard) : gear.stowage.escort.pattern
    const charge = data.aswWeapons[gear.charge]
    const dropped = Math.min(left, gear.stowage[type].pattern)
    if (ship) ship.depthCharges = left - dropped
    const share = has ? 1 : BLIND_SHARE
    let sinks = 0
    let damages = 0
    if (charge && dropped > 0) {
      const does = share * reachAt(charge, depthM) * Math.min(1, dropped / charge.fullPattern)
      sinks = charge.sinks * does
      damages = charge.damages * does
    }
    const ahead = has && gear.ahead?.types.includes(type) ? data.aswWeapons[gear.ahead.weapon] : undefined
    if (ahead) {
      sinks = 1 - (1 - sinks) * (1 - ahead.sinks)
      damages = 1 - (1 - damages) * (1 - ahead.damages)
    }
    if (sinks === 0 && damages === 0) continue
    const chance = roll()
    if (chance < sinks * (boat.shaken ? HURT_SINKS : 1)) {
      const by = force?.name ?? 'Harbour craft'
      loseBoat(state, world, boats, boat, hunt.side, 'Depth charged', { by: 'depth charged', hunters: parties.length }, `${by}${force ? '\'s escorts' : ''}: a submarine`, 'ships', force)
      if (boatsIn(state, boats).length === 0) return
    } else if (chance > 1 - damages) shake(state, boat, boats)
  }
  hunt.missed = held ? 0 : hunt.missed + 1
}

/** The hunt is over: she has crept off her route, and finds her way back to it by sea. */
function getsAway(world: World, boats: TaskForce): void {
  delete boats.hunted
  if (!rejoinRoute(world.mask, boats)) boats.route = []
}

/** A hunted force of boats creeps away deep, and the hunt goes on over it till they lose her, give it up, or have her. */
export function evade(state: SimState, world: World, boats: TaskForce, seconds: number): void {
  const hunt = boats.hunted as NonNullable<TaskForce['hunted']>
  const boat = boatsIn(state, boats)[0]
  if (!boat) return
  if (mustCharge(state, boats)) {
    // Her battery is flat and she has to come up among them. In the dark she may get off unseen.
    dive(boats, false)
    getsAway(world, boats)
    const force = state.taskForces.find(each => each.id === hunt.forceId)
    const index = shipsById(state)
    const guns = hunt.shipIds.flatMap(id => index.get(id) ?? []).filter(ship => !ship.sunk)
    const seen = guns.some(ship => Math.min(GUNS_NMI, distanceNmi(hunt.datum, boats.position)) <= seesBoatNmi(state, world, ship, boats.position)) || (guns.length === 0 && lightAt(state.time, boats.position).daylight >= 0.5)
    if (seen) for (const each of boatsIn(state, boats)) loseBoat(state, world, boats, each, hunt.side, 'Forced up and sunk by gunfire', { by: 'forced up', hunters: guns.length }, `${force?.name ?? 'Harbour craft'}: a submarine`, 'ships', force)
    return
  }
  dive(boats, true, true)
  const knots = classOf(world.data, boat.id)?.submerged?.atKnots ?? 3
  move(world, boats, distanceNmi(hunt.datum, boats.position) < 0.05 ? boats.heading : bearingDegrees(hunt.datum, boats.position), knots, seconds)
  if (state.time < hunt.next) return
  hunt.next = state.time + PASS_SECONDS
  pass(state, world, boats, hunt)
  if (boatsIn(state, boats).length === 0 || !state.taskForces.includes(boats)) return
  if (hunt.missed >= LOST_PASSES || (hunt.limit !== undefined && hunt.passes >= hunt.limit) || (hunt.shipIds.length === 0 && hunt.craft === 0)) {
    getsAway(world, boats)
    boats.keptDown = state.time + 1800
  }
}

