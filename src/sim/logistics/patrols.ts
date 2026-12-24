import { order, sail } from '../ai/theatre.ts'
import { shipRecord } from '../data/ships.ts'
import { tell } from '../detect/messages.ts'
import { CRAFT_AS_ONE, beginHunt, escortsWith, huntOffHarbour } from '../combat/submarineHunt.ts'
import { type NamedArea, antiSubmarineFor, navyOf, patrolAreasOf, practiceOf } from '../combat/submarinePractice.ts'
import { PATROL_RADIUS_NMI, boatsIn, staffRunsSubmarines } from '../combat/submarine.ts'
import { offHerRoute } from '../combat/submarineAi.ts'
import { torpedoesLeft } from '../combat/submarineTubes.ts'
import { YARDS_PER_NMI } from '../combat/kinematics.ts'
import { nextRandom } from '../core/random.ts'
import { cutOff, daysOfSupplies } from '../land/cutOff.ts'
import { portNow } from '../data/ports.ts'
import { hasStrip } from '../land/fields.ts'
import { foughtFor } from '../land/targets.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import type { Patrol, Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi, samplePath } from '../world/geometry.ts'
import { isLand, segmentIsClear } from '../world/landMask.ts'
import { findRoute, routeLengthNmi } from '../world/pathfinding.ts'
import { lightAt } from '../world/sky.ts'
import { ALONGSIDE_NMI, enterPort, formTaskForce, sailTo } from './convoy.ts'
import { classOf, rangeNmi, shipsById } from './fuel.ts'
import { canMake, fastestToMake, toGo } from './reach.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'

/**
 * Submarines' patrols (`doc/simulation/submarines.md`, "Patrols"): which waters each boat is sent to, the line she works
 * there, when she turns for home and how long she lies in port after it; and the other work boats are given, taking stores
 * to garrisons nothing else reaches and lying off a target to pick up airmen. The ships sent out after enemy
 * boats, and the small craft that keep a harbour's approaches, are here too.
 */

/** A boat put on a station by no staff order, or opening the war on one, keeps it this long. */
const ON_STATION_SECONDS = 30 * SECONDS_PER_DAY
/**
 * She starts home while the fuel she has left covers the way by sea and this much of it again, with this share of her
 * endurance in hand. Judgement.
 */
const WAY_AND = 1.25
const IN_HAND = 0.05
/** Her speed home is one that leaves her this much over the length of the way. */
const HOME_MARGIN = 1.1
/** The staff sails no more boats than this for a side in a day. */
const PATROLS_A_DAY = 4
/** She steams about this far in a day on her line, and is not sent where she could work fewer days than this. */
const LINE_NMI_A_DAY = 180
const LEAST_DAYS = 5
/** What an area is worth: one, and so much for each force lately found in it and each torpedoed, neither counted past the most. Judgement. */
const FOUND_COUNTS = { seen: 0.5, seenMost: 8, hit: 2, hitMost: 4 }
/** What was found in an area counts for half as much after so long. */
const FORGETS_SECONDS = 30 * SECONDS_PER_DAY
/** A line keeps this far off an enemy's base. Judgement. */
const OFF_GUNS_NMI = 15
/** The boats of a pack work lines this far apart, and those of a picket line stations. Judgement. */
const PACK_APART_NMI = 20
const PICKET_APART_NMI = 30
/** A port that can't refit boats is used by them only this far from any airfield of the enemy's: the figure the design has for tenders sent forward. Judgement. */
const CLEAR_OF_FIELDS_NMI = 800
/** Coming home, she goes to another port with oil where it is this much nearer than her own. */
const NEARER_BY_NMI = 800
const PORT_OIL_TONS = 5000
/** A refit takes this much longer where there is no fleet base or tender. */
const NO_TENDER = 1.5
/** Why a boat is laid up that nothing is wrong with. */
const REFIT = 'Refit after patrol'
/** A boat hurt by depth charges is this long in the yard. Judgement. */
const HURT_DAYS = 60
/** The stores a boat takes to a garrison, where her class has no figure: 20 to 30 tons for a fleet boat off Guadalcanal. */
const STORES_TONS = 25
/** The staff sends stores by boat to a garrison cut off with fewer days' than this, one boat a day to a base, and no more than this share of its boats at sea on it. */
const SHORT_DAYS = 10
const MOST_SUPPLYING = 0.5
/** A boat is not sent with stores further than this share of her endurance. */
const SUPPLY_WITHIN = 0.35
/** A boat within this of a target of her side's carriers is sent to lie this far off it. */
const LIFEGUARD_FROM_NMI = 300
const LIFEGUARD_OFF_NMI = 30
/** Ships sent out after a submarine: from no further off than this, for a report no older than this, and how many. Judgement. */
const HUNT_WITHIN_NMI = 200
const HUNT_FRESH_SECONDS = 12 * 3600
const HUNTERS = { least: 2, most: 4 }
/** They search with this space between ships, at this speed, a circle that has widened since she was reported at a boat's speed under water. */
const SEARCH_KNOTS = 12
const SLIPS_KNOTS = 3
/** A harbour's craft search this far out, a third of them at a time and at this speed. */
const HARBOUR_NMI = 10
const CRAFT_OUT = 1 / 3
const CRAFT_KNOTS = 8

/** The way by sea from a base to a place, in nautical miles; undefined with none. The land never changes, so it is found once. */
const ways = new WeakMap<World, Map<string, number | undefined>>()
function seaNmi(world: World, baseId: string, to: Position): number | undefined {
  let found = ways.get(world)
  if (!found) ways.set(world, (found = new Map()))
  const key = `${baseId}|${to.lat.toFixed(1)}|${to.lon.toFixed(1)}`
  if (!found.has(key)) {
    const from = world.data.bases[baseId]?.position
    const at = { lat: Number(to.lat.toFixed(1)), lon: Number(to.lon.toFixed(1)) }
    const route = from && findRoute(world.mask, from, isLand(world.mask, at.lat, at.lon) ? to : at)
    found.set(key, from && route ? routeLengthNmi(from, route) : undefined)
  }
  return found.get(key)
}

/** What a side has lately found and hit in one of its areas. */
function lately(state: SimState, side: Side, id: string): { seen: number; hit: number } {
  const log = state.patrolLog[side][id]
  if (!log) return { seen: 0, hit: 0 }
  const kept = 0.5 ** ((state.time - log.at) / FORGETS_SECONDS)
  return { seen: log.seen * kept, hit: log.hit * kept }
}

/** Notes something found or hit in whichever of a side's areas it was in. */
export function notedAt(state: SimState, world: World, side: Side, at: Position, what: 'hit' | 'seen'): void {
  for (const area of patrolAreasOf(world.data, side)) {
    if (Math.abs(area.centre.lat - at.lat) * 60 > area.radiusNmi || distanceNmi(area.centre, at) > area.radiusNmi) continue
    const now = lately(state, side, area.id)
    now[what]++
    state.patrolLog[side][area.id] = { ...now, at: state.time }
  }
}

/** The two ends of the line a patrol works: across the way ships pass where that is known, or across the way to the enemy's nearest port; so far along that way from the middle. */
function lineOf(state: SimState, world: World, side: Side, centre: Position, radiusNmi: number, lane?: number, alongNmi = 0): [Position, Position] {
  let way = lane
  if (way === undefined) {
    let nearest: { at: Position; nmi: number } | undefined
    for (const base of state.bases) {
      const record = world.data.bases[base.id]
      if (base.side === side || !record || portNow(world.data, base, state.time) === 'anchorage') continue
      const nmi = distanceNmi(centre, record.position)
      if (!nearest || nmi < nearest.nmi) nearest = { at: record.position, nmi }
    }
    way = nearest ? bearingDegrees(centre, nearest.at) : 0
  }
  // Clear of the guns of the enemy's bases.
  const enemy = state.bases.flatMap(base => (base.side === side ? [] : (world.data.bases[base.id]?.position ?? [])))
  const clear = (to: Position): Position => {
    const base = enemy.find(each => distanceNmi(each, to) < OFF_GUNS_NMI)
    return base ? destination(base, bearingDegrees(base, to), OFF_GUNS_NMI) : to
  }
  const middle = clear(alongNmi === 0 ? centre : destination(centre, way, alongNmi))
  const at = isLand(world.mask, middle.lat, middle.lon) ? centre : middle
  const end = (bearing: number): Position => {
    for (let nmi = radiusNmi; nmi > 5; nmi *= 0.7) {
      const to = destination(at, bearing, nmi)
      if (!isLand(world.mask, to.lat, to.lon) && segmentIsClear(world.mask, at, to) && !samplePath(at, to, 5).some(point => enemy.some(base => distanceNmi(base, point) < OFF_GUNS_NMI))) return to
    }
    return at
  }
  return [end((way + 90) % 360), end((way + 270) % 360)]
}

/** Whether boats can be refitted at a base as at home: it is a fleet base, or has a tender lying there. */
function tendsBoats(state: SimState, world: World, base: BaseState): boolean {
  return portNow(world.data, base, state.time) === 'fleetBase' || state.ships.some(ship => ship.base === base.id && ship.side === base.side && !ship.sunk && !ship.laidUp && classOf(world.data, ship.id)?.type === 'tender')
}

/** Whether a port will do for boats to lie in for weeks: they can be refitted there, or it is well clear of the enemy's airfields. */
function boatsMayLie(state: SimState, world: World, base: BaseState): boolean {
  const at = world.data.bases[base.id]?.position
  return at !== undefined && (tendsBoats(state, world, base) || !state.bases.some(enemy => enemy.side !== base.side && hasStrip(enemy) && distanceNmi(world.data.bases[enemy.id]?.position ?? at, at) < CLEAR_OF_FIELDS_NMI))
}

/** A boat is in from a patrol: her crew has one more behind it, and she is laid up for her refit, or for her hurts. */
export function endPatrol(state: SimState, world: World, boat: ShipState, base: BaseState): void {
  if (!boat.patrolled && !boat.shaken) return
  const practice = practiceOf(world.data, boat, state.time)
  const days = Math.max(boat.patrolled ? practice.refitDays * (tendsBoats(state, world, base) ? 1 : NO_TENDER) : 0, boat.shaken ? HURT_DAYS : 0)
  if (boat.patrolled) boat.patrols = (boat.patrols ?? 0) + 1
  const until = state.time + days * SECONDS_PER_DAY
  if (days > 0 && (boat.laidUp?.until ?? -Infinity) < until) boat.laidUp = { until, why: boat.shaken ? 'Under repair after depth charges' : REFIT }
  delete boat.patrolled
  delete boat.shaken
}

/**
 * Sends a force back to its patrol's home port, or to one much nearer with oil, if boats may lie there; or, there being
 * none in reach by sea, to the nearest port of its side's that isn't under attack and can be reached. With none to go to it lies
 * where it is, still bound home, and looks for one again each hour (`hourOfPatrols`).
 */
function comeHome(state: SimState, world: World, boats: TaskForce): void {
  const patrol = boats.patrol
  if (!patrol) return
  delete patrol.onStation
  delete patrol.line
  patrol.back = true
  const homeAt = state.bases.some(base => base.id === patrol.home && base.side === boats.side) ? world.data.bases[patrol.home as string]?.position : undefined
  const homeNmi = homeAt && distanceNmi(boats.position, homeAt)
  const lies = (id: string): boolean => {
    const base = state.bases.find(each => each.id === id)
    return base !== undefined && boatsMayLie(state, world, base)
  }
  const ports = state.bases
    .flatMap(base => {
      const record = world.data.bases[base.id]
      if (base.side !== boats.side || !record) return []
      const nmi = distanceNmi(boats.position, record.position)
      if (base.id === patrol.home) return [{ id: base.id, at: record.position, nmi: nmi - NEARER_BY_NMI }]
      return portNow(world.data, base, state.time) !== 'anchorage' && !foughtFor(base) && (homeNmi === undefined || base.oilTons >= PORT_OIL_TONS) ? [{ id: base.id, at: record.position, nmi }] : []
    })
    .sort((a, b) => a.nmi - b.nmi)
  boats.route = []
  const reached = ({ at }: { at: Position }): boolean => distanceNmi(boats.position, at) <= ALONGSIDE_NMI || sailTo(world, boats, at)
  const port = ports.find(each => lies(each.id) && reached(each)) ?? ports.find(reached)
  if (!port) return
  patrol.home = port.id
  // At the speed she was sent out at if her fuel will do it, and otherwise at the fastest it will.
  const nmi = (toGo(boats)?.nmi ?? 0) * HOME_MARGIN
  if (!canMake(state, world.data, boats, nmi, boats.speedKnots)) {
    const economical = Math.min(...boats.shipIds.map(id => classOf(world.data, id)?.fuel.atKnots ?? boats.speedKnots))
    boats.speedKnots = Math.min(boats.speedKnots, fastestToMake(state, world.data, boats, nmi) ?? economical)
  }
}

/** A boat with stores is off the garrison she brings them to: she puts them ashore in the dark, and goes home. */
function landStores(state: SimState, world: World, boats: TaskForce, patrol: Patrol): void {
  const base = state.bases.find(each => each.id === patrol.to)
  const at = base && world.data.bases[base.id]?.position
  if (!base || !at || base.side !== boats.side || !patrol.stores) return comeHome(state, world, boats)
  if (distanceNmi(boats.position, at) > ALONGSIDE_NMI) {
    if (boats.route.length === 0 && !boats.outOfFuel && !sailTo(world, boats, at)) comeHome(state, world, boats)
    return
  }
  if (lightAt(state.time, at).daylight >= 0.5) return
  base.suppliesTons += patrol.stores
  delete patrol.stores
  for (const boat of boatsIn(state, boats)) boat.patrolled = true
  comeHome(state, world, boats)
}

/** Once an hour: patrols reach their stations, work their lines, and come home when their time, fuel or torpedoes are spent. */
export function hourOfPatrols(state: SimState, world: World): void {
  // With the enemy ashore a refit is broken off, so the boat can get away if the port falls.
  for (const ship of state.ships) if (ship.laidUp?.why === REFIT && state.bases.some(base => base.id === ship.base && foughtFor(base))) delete ship.laidUp
  const data = world.data
  // What each side has found in the last hour, in the waters it was found in.
  for (const contact of state.contacts) if (state.time - contact.firstSeen < 3600 && !contact.estimate.types?.submarine) notedAt(state, world, contact.side, contact.position, 'seen')
  for (const boats of [...state.taskForces]) {
    const patrol = boats.patrol
    if (!patrol || boats.submerged === undefined) continue
    if (offHerRoute(boats) || state.submarineActions.some(action => action.boatsId === boats.id)) continue
    if (patrol.back) {
      const base = state.bases.find(candidate => candidate.id === patrol.home && candidate.side === boats.side)
      const record = base && data.bases[base.id]
      if (!base || !record) comeHome(state, world, boats)
      else if (distanceNmi(boats.position, record.position) <= ALONGSIDE_NMI) enterPort(state, world, boats, base)
      else if (boats.route.length === 0 && !boats.outOfFuel && !sailTo(world, boats, record.position)) comeHome(state, world, boats)
      continue
    }
    const hurt = boatsIn(state, boats).some(boat => boat.shaken)
    if (hurt && boats.staff) {
      comeHome(state, world, boats)
      continue
    }
    if (patrol.task === 'supply') {
      landStores(state, world, boats, patrol)
      continue
    }
    if (!patrol.onStation) {
      if (distanceNmi(boats.position, patrol.centre) > patrol.radiusNmi) {
        if (boats.route.length === 0 && !boats.outOfFuel && !sailTo(world, boats, patrol.centre)) delete boats.patrol
        continue
      }
      patrol.onStation = true
      patrol.until = patrol.leaves ?? (patrol.sailed === undefined ? state.time + ON_STATION_SECONDS : Math.max(state.time + SECONDS_PER_DAY, 2 * patrol.sailed - state.time + Math.max(...boats.shipIds.map(id => practiceOf(data, { id, side: boats.side }, state.time).patrolDays)) * SECONDS_PER_DAY))
      patrol.line ??= lineOf(state, world, boats.side, patrol.centre, patrol.radiusNmi)
      boats.route = []
      for (const boat of boatsIn(state, boats)) boat.patrolled = true
      const first = boats.shipIds[0]
      tell(state, { side: boats.side, kind: 'submarineOnStation', taskForceId: boats.id, taskForceName: boats.name, position: { ...boats.position }, ...(first !== undefined && { shipId: first }) })
    } else if (boats.route.length === 0 && patrol.line && !boats.outOfFuel) {
      // To the end of her line further from her, and back.
      const [a, b] = patrol.line
      const to = distanceNmi(boats.position, a) > distanceNmi(boats.position, b) ? a : b
      if (distanceNmi(boats.position, to) > 1) sailTo(world, boats, to)
    }
    if (!boats.staff || patrol.home === undefined) continue
    patrol.homeNmi ??= seaNmi(world, patrol.home, patrol.centre) ?? Infinity
    const homeAt = data.bases[patrol.home]?.position
    const wayHome = Math.min(homeAt ? distanceNmi(boats.position, homeAt) * 2 : Infinity, patrol.homeNmi) * WAY_AND
    const spent = boatsIn(state, boats).every(ship => {
      const shipClass = classOf(data, ship.id)
      return !shipClass || torpedoesLeft(data, ship) === 0 || rangeNmi(shipClass, ship.fuelTons, shipClass.fuel.atKnots) < wayHome + shipClass.fuel.enduranceNmi * IN_HAND
    })
    if (!spent && (patrol.until === undefined || state.time < patrol.until)) continue
    // Sent on to another station, by the record, or home.
    const { then } = patrol
    delete patrol.then
    delete patrol.leaves
    if (spent || !then || !sailTo(world, boats, then.centre)) {
      comeHome(state, world, boats)
      continue
    }
    delete patrol.onStation
    delete patrol.until
    delete patrol.line
    delete patrol.homeNmi
    patrol.centre = { ...then.centre }
    if (then.leaves !== undefined) patrol.leaves = then.leaves
  }
  hourOfLifeguards(state, world)
  hourOfHunters(state, world)
}

/** Boats near a target of their side's carriers are sent to lie off it for airmen who come down, and go back to their patrols after. */
function hourOfLifeguards(state: SimState, world: World): void {
  for (const boats of state.taskForces) {
    if (boats.patrol?.task === 'lifeguard' && !state.taskForces.some(force => force.side === boats.side && force.mission?.kind === 'raid' && force.mission.base === boats.patrol?.to)) {
      const { pickedUp, to } = boats.patrol
      if (pickedUp !== undefined && to !== undefined) tell(state, { side: boats.side, kind: 'airmenPickedUp', taskForceId: boats.id, taskForceName: boats.name, baseId: to, position: { ...boats.position }, aircraft: pickedUp })
      delete boats.patrol.pickedUp
      delete boats.patrol.task
      delete boats.patrol.to
      if (!offHerRoute(boats)) boats.route = []
    }
  }
  for (const force of state.taskForces) {
    if (force.mission?.kind !== 'raid' || !staffRunsSubmarines(state, force.side)) continue
    const target = force.mission.base
    const at = world.data.bases[target]?.position
    if (!at || state.taskForces.some(boats => boats.patrol?.task === 'lifeguard' && boats.patrol.to === target)) continue
    let nearest: { boats: TaskForce; nmi: number } | undefined
    for (const boats of state.taskForces) {
      const boat = boats.shipIds[0]
      if (boats.side !== force.side || boats.submerged === undefined || !boats.staff || !boats.patrol?.onStation || boats.patrol.task === 'supply' || offHerRoute(boats) || boat === undefined || !practiceOf(world.data, { id: boat, side: boats.side }, state.time).lifeguard) continue
      const nmi = distanceNmi(boats.position, at)
      if (nmi <= LIFEGUARD_FROM_NMI && (!nearest || nmi < nearest.nmi)) nearest = { boats, nmi }
    }
    if (!nearest?.boats.patrol) continue
    const off = destination(at, bearingDegrees(at, nearest.boats.position), LIFEGUARD_OFF_NMI)
    if (isLand(world.mask, off.lat, off.lon) || !sailTo(world, nearest.boats, off)) continue
    nearest.boats.patrol.task = 'lifeguard'
    nearest.boats.patrol.to = target
  }
}

/** The chance a sweep of so many square miles finds one thing in a circle. */
const sweepFinds = (sweptNmi2: number, radiusNmi: number): number => 1 - Math.exp(-sweptNmi2 / (Math.PI * radiusNmi ** 2))

/** Each hour ships sent after a submarine search where she may have got to, and a harbour's craft its approaches. */
function hourOfHunters(state: SimState, world: World): void {
  const data = world.data
  for (const force of state.taskForces) {
    const { mission } = force
    if (mission?.kind !== 'intercept') continue
    const contact = state.contacts.find(each => each.id === mission.contactId)
    const boats = contact && state.taskForces.find(each => each.id === contact.taskForceId && each.submerged !== undefined)
    if (!contact || !boats || boats.hunted) continue
    const radius = Math.max(4, ((state.time - contact.lastSeen) / 3600) * SLIPS_KNOTS)
    if (distanceNmi(force.position, contact.position) > radius + 10 || distanceNmi(boats.position, contact.position) > radius) continue
    const swept = escortsWith(state, world, force).reduce((sum, ship) => {
      const { sonar } = antiSubmarineFor(data, navyOf(data, ship), state.time)
      return sum + (2 * sonar.rangeYards * SEARCH_KNOTS) / YARDS_PER_NMI
    }, 0)
    if (swept > 0 && nextRandom(state.random, state.seed, 'submarine') < sweepFinds(swept, radius)) beginHunt(state, world, boats, force, boats.position, 'found', true)
  }
  const lying = new Map<string, number>()
  for (const flotilla of state.flotillas) if (flotilla.base !== undefined && flotilla.count > 0 && data.craft[flotilla.craft]?.depthCharges !== undefined) lying.set(flotilla.base, (lying.get(flotilla.base) ?? 0) + flotilla.count)
  if (lying.size === 0) return
  const bases = state.bases.flatMap(base => {
    const at = data.bases[base.id]?.position
    const craft = lying.get(base.id)
    return at && craft ? [{ base, at, craft }] : []
  })
  for (const boats of state.taskForces) {
    if (boats.submerged === undefined || boats.hunted) continue
    for (const { base, at, craft } of bases) {
      if (base.side === boats.side || Math.abs(at.lat - boats.position.lat) * 60 > HARBOUR_NMI || distanceNmi(at, boats.position) > HARBOUR_NMI) continue
      const { sonar } = antiSubmarineFor(data, base.side === 'japan' ? 'japan' : 'unitedStates', state.time)
      const out = craft * CRAFT_OUT
      if (nextRandom(state.random, state.seed, 'submarine') < sweepFinds((out * 2 * sonar.rangeYards * CRAFT_KNOTS) / YARDS_PER_NMI, HARBOUR_NMI)) huntOffHarbour(state, world, boats, base.side, Math.max(CRAFT_AS_ONE, Math.round(out)))
      break
    }
  }
}

/** A boat lying in port that could sail today. */
interface Ready {
  ship: ShipState
  base: BaseState
}

function readyBoats(state: SimState, world: World, side: Side): Ready[] {
  const bases = new Map(state.bases.map(base => [base.id, base]))
  return state.ships.flatMap(ship => {
    if (ship.side !== side || ship.base === undefined || ship.laidUp || ship.sunk || ship.elsewhere || ship.withdraw || ship.damage) return []
    const shipClass = classOf(world.data, ship.id)
    const base = bases.get(ship.base)
    if (shipClass?.type !== 'submarine' || !base || base.side !== side || foughtFor(base) || ship.fuelTons < shipClass.fuel.tons * 0.9) return []
    return [{ ship, base }]
  })
}

/** Forms a force of one boat and gives it a patrol; undefined where she can't sail for it. */
function sailBoat(state: SimState, world: World, { ship, base }: Ready, name: string, patrol: Patrol, to: Position): TaskForce | undefined {
  const called = shipRecord(world.data, ship.id)?.name ?? 'Submarine'
  const boats = formTaskForce(state, world, ship.side, base.id, [ship], `${called}, ${name}`)
  if (typeof boats === 'string') return undefined
  boats.submerged = false
  boats.staff = true
  boats.speedKnots = Math.min(boats.speedKnots, classOf(world.data, ship.id)?.fuel.atKnots ?? boats.speedKnots)
  boats.patrol = { ...patrol, home: base.id, sailed: state.time }
  if (sailTo(world, boats, to)) return boats
  enterPort(state, world, boats, base)
  return undefined
}

/** Boats sent with stores to garrisons of the side's that are cut off and running out, before any go out to fight. */
function sailStores(state: SimState, world: World, side: Side, ready: Ready[]): number {
  const out = state.taskForces.filter(force => force.side === side && force.patrol)
  let supplying = out.filter(force => force.patrol?.task === 'supply').length
  let sailed = 0
  const short = state.bases.filter(base => base.side === side && base.garrison.length > 0 && daysOfSupplies(state, side, base) < SHORT_DAYS && !foughtFor(base) && cutOff(state, world, side, base) !== undefined)
  for (const base of short) {
    if (sailed >= PATROLS_A_DAY || supplying >= Math.max(1, (out.length + sailed) * MOST_SUPPLYING)) break
    const at = world.data.bases[base.id]?.position
    if (!at) continue
    const near = ready
      .flatMap(each => {
        const shipClass = classOf(world.data, each.ship.id)
        const nmi = seaNmi(world, each.base.id, at)
        return shipClass && nmi !== undefined && each.base.id !== base.id && each.base.suppliesTons > 1000 && nmi <= shipClass.fuel.enduranceNmi * SUPPLY_WITHIN ? [{ each, nmi, tons: shipClass.carries?.cargoTons ?? STORES_TONS }] : []
      })
      .sort((a, b) => b.tons - a.tons || a.nmi - b.nmi)[0]
    if (!near) continue
    ready.splice(ready.indexOf(near.each), 1)
    const boats = sailBoat(state, world, near.each, `stores for ${world.data.bases[base.id]?.name.replace(/ \(.*/, '') ?? base.id}`, { centre: { ...at }, radiusNmi: ALONGSIDE_NMI, targets: 'warships', task: 'supply', to: base.id, stores: near.tons }, at)
    if (!boats) continue
    near.each.base.suppliesTons -= near.tons
    // Her spare torpedoes are landed to make room.
    near.each.ship.reloads = classOf(world.data, near.each.ship.id)?.torpedoes.map(() => 0) ?? []
    supplying++
    sailed++
  }
  return sailed
}

/** Once a day each side's staff sails the boats lying ready in its ports, for the waters where most is to be found for the days they could work there. */
export function dayOfPatrols(state: SimState, world: World): void {
  for (const side of ['allies', 'japan'] as const) {
    if (staffRunsSubmarines(state, side)) {
      const ready = readyBoats(state, world, side)
      if (ready.length > 0) sailPatrols(state, world, side, ready)
    }
  }
  dayOfHunters(state, world)
  // Boats with nobody's orders, as those that got away from a port that fell, are brought in.
  for (const boats of state.taskForces) {
    if (boats.submerged === undefined || boats.patrol || boats.route.length > 0 || boats.mission || !staffRunsSubmarines(state, boats.side) || (boats.side === state.human && !boats.staff) || offHerRoute(boats)) continue
    boats.patrol = { centre: { ...boats.position }, radiusNmi: PATROL_RADIUS_NMI, targets: boats.side === 'japan' ? 'warships' : 'merchants', back: true }
    comeHome(state, world, boats)
  }
}

function sailPatrols(state: SimState, world: World, side: Side, ready: Ready[]): void {
  const data = world.data
  const areas = patrolAreasOf(data, side)
  let sailed = sailStores(state, world, side, ready)
  const watching = new Map<string, number>()
  const out = { commerce: 0, fleet: 0 }
  for (const force of state.taskForces) {
    const { patrol } = force
    if (force.side !== side || !patrol || patrol.back || patrol.task === 'supply') continue
    out[patrol.task === 'fleet' || (patrol.task === undefined && patrol.targets === 'warships') ? 'fleet' : 'commerce']++
    const area = areas.find(each => distanceNmi(each.centre, patrol.centre) <= each.radiusNmi)
    if (area) watching.set(area.id, (watching.get(area.id) ?? 0) + 1)
  }
  while (sailed < PATROLS_A_DAY) {
    const first = ready.shift()
    if (!first) break
    const { ship, base } = first
    const shipClass = classOf(data, ship.id)
    if (!shipClass || torpedoesLeft(data, ship) === 0) continue
    const practice = practiceOf(data, ship, state.time)
    // The task furthest below its share of the boats now out.
    const total = out.commerce + out.fleet + 1
    const short = practice.tasks.commerce * total - out.commerce >= practice.tasks.fleet * total - out.fleet ? 'commerce' : 'fleet'
    const range = rangeNmi(shipClass, ship.fuelTons, shipClass.fuel.atKnots)
    const best = (task: 'commerce' | 'fleet'): NamedArea | undefined => {
      let chosen: { area: NamedArea; score: number } | undefined
      for (const area of areas) {
        if (area.task !== task || distanceNmi(data.bases[base.id]?.position ?? area.centre, area.centre) * (1 + WAY_AND) > range) continue
        const nmi = seaNmi(world, base.id, area.centre)
        if (nmi === undefined) continue
        const days = Math.min((range - nmi * (1 + WAY_AND) - shipClass.fuel.enduranceNmi * IN_HAND) / LINE_NMI_A_DAY, practice.patrolDays - (2 * nmi) / (shipClass.fuel.atKnots * 24))
        if (days < LEAST_DAYS) continue
        const { seen, hit } = lately(state, side, area.id)
        const score = ((1 + FOUND_COUNTS.seen * Math.min(FOUND_COUNTS.seenMost, seen) + FOUND_COUNTS.hit * Math.min(FOUND_COUNTS.hitMost, hit)) * days) / (1 + (watching.get(area.id) ?? 0))
        if (!chosen || score > chosen.score) chosen = { area, score }
      }
      return chosen?.area
    }
    const area = best(short) ?? best(short === 'commerce' ? 'fleet' : 'commerce')
    if (!area) continue
    // The boats that go together: hers, and others ready at her base with the legs for it.
    const pack = [first]
    for (const other of [...ready]) {
      if (pack.length >= practice.packSize || area.task === 'fleet') break
      const theirs = classOf(data, other.ship.id)
      if (other.base.id !== base.id || !theirs || theirs.fuel.enduranceNmi < shipClass.fuel.enduranceNmi * 0.9 || torpedoesLeft(data, other.ship) === 0) continue
      pack.push(other)
      ready.splice(ready.indexOf(other), 1)
    }
    let lead: TaskForce | undefined
    for (const [index, each] of pack.entries()) {
      const already = watching.get(area.id) ?? 0
      const place = Math.ceil((area.line ? already : index) / 2) * ((area.line ? already : index) % 2 === 1 ? 1 : -1)
      const line = lineOf(state, world, side, area.centre, area.radiusNmi, area.lane, area.line ? place * PICKET_APART_NMI : pack.length > 1 ? place * PACK_APART_NMI : 0)
      const boats = sailBoat(state, world, each, area.name, { centre: { ...area.centre }, radiusNmi: area.radiusNmi, targets: area.task === 'fleet' ? 'warships' : 'merchants', task: area.task, line }, area.centre)
      if (!boats) continue
      lead ??= boats
      if (pack.length > 1 && boats.patrol) boats.patrol.pack = lead.id
      watching.set(area.id, already + 1)
      out[area.task]++
      sailed++
    }
  }
}

/** Escorts lying ready near where an enemy submarine was lately reported go out after her: one group to a boat, and one out from a base at a time. */
function dayOfHunters(state: SimState, world: World): void {
  const data = world.data
  const index = shipsById(state)
  const hunted = new Set(state.taskForces.flatMap(force => (force.mission?.kind === 'intercept' ? [force.mission.contactId] : [])))
  const busy = new Set(state.taskForces.flatMap(force => (force.mission?.kind === 'intercept' ? [force.mission.home] : [])))
  for (const contact of state.contacts) {
    if (hunted.has(contact.id) || state.time - contact.lastSeen > HUNT_FRESH_SECONDS || (contact.side === state.human && !state.staff.operations)) continue
    const boats = state.taskForces.find(each => each.id === contact.taskForceId)
    if (boats?.submerged === undefined) continue
    for (const base of state.bases) {
      const at = data.bases[base.id]?.position
      if (base.side !== contact.side || !at || busy.has(base.id) || foughtFor(base) || Math.abs(at.lat - contact.position.lat) * 60 > HUNT_WITHIN_NMI || distanceNmi(at, contact.position) > HUNT_WITHIN_NMI) continue
      const lying = state.ships.filter(ship => ship.base === base.id && ship.side === base.side && !ship.sunk && !ship.laidUp && !ship.elsewhere && !ship.withdraw && !ship.damage && index.has(ship.id) && classOf(data, ship.id)?.type === 'escort')
      if (lying.length < HUNTERS.least) continue
      const force = formTaskForce(state, world, base.side, base.id, lying.slice(0, HUNTERS.most), `${data.bases[base.id]?.name.replace(/ \(.*/, '') ?? base.id} hunting group`)
      if (typeof force === 'string') continue
      order(state, world, force, { kind: 'intercept', contactId: contact.id, home: base.id }, `The staff has sent escorts from ${data.bases[base.id]?.name ?? base.id} after a submarine, contact ${contact.id}.`)
      sail(state, world, force, contact.position, base.id, SEARCH_KNOTS + 4)
      busy.add(base.id)
      break
    }
  }
}

