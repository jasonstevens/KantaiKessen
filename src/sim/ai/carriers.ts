import { runOn } from '../air/staff.ts'
import { timeOfDate } from '../data/check.ts'
import type { Base, Navy, ShipType } from '../data/schema.ts'
import type { Contact } from '../detect/contacts.ts'
import { formTaskForce, sailTo } from '../logistics/convoy.ts'
import { classOf } from '../logistics/fuel.ts'
import { SECONDS_PER_DAY } from '../logistics/supply.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import type { Mission, Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { aims, basesNear, cruise, fitShips, nameOf, order, outfit, sail, standOff, take } from './theatre.ts'

/**
 * The staff's carriers (`doc/ai.md`, "Carrier battles"). Both navies sought the other's carriers: Japan to destroy
 * them, the Americans to meet each advance with theirs. So the staff keeps its carriers at the port by the front,
 * sends them out after carriers that are sighted and to strike a landing on one of its bases, and brings them
 * home when they are outmatched or their air groups are spent.
 */

/** Carriers that fight as a fleet's: escort carriers ferry and escort. */
const FLEET_CARRIERS: ReadonlySet<ShipType> = new Set(['fleetCarrier', 'lightCarrier'])
/** What each carrier counts for when the staff weighs its own against those reported. */
const CARRIER_WEIGHT: Partial<Record<ShipType, number>> = {
  escortCarrier: 0.3,
  fleetCarrier: 1,
  lightCarrier: 0.5,
}
/** Carriers go out after carriers reported no longer ago than this, from no further than this. */
const HUNT_FRESH_SECONDS = 12 * 3600
const HUNT_FROM_NMI = 2000
/** A hunt is given up when its carriers have not been seen for this long, and in any case after this long. */
const HUNT_STALE_SECONDS = 48 * 3600
const HUNT_SECONDS = 8 * SECONDS_PER_DAY
/**
 * The staff seeks battle with at least this share of the carriers reported: Nimitz sent three against four at
 * Midway, and two against what he took for three in the Coral Sea.
 */
const SEEK_ODDS = 0.5
/** A carrier force at sea turns for home from carriers it will not fight that are this near. */
const REFUSE_NMI = 400
/** Carriers striking a landing on one of their side's bases stand this far off it, for this long. */
const CONTEST_STANDOFF_NMI = 150
const CONTEST_SECONDS = 6 * SECONDS_PER_DAY
/** Transports sighted this near a base are taken to be bound for it. */
const LANDING_NEAR_NMI = 400
/** The enemy's carriers reported within this far of the base in the last so long are reckoned to be covering the landing. */
const COVERING_NMI = 600
const COVERING_SECONDS = 72 * 3600
/** They don't stand where an enemy airfield is nearer than this. */
const CONTEST_CLEAR_NMI = 300
const LANDING_TRANSPORTS = 3
/** A carrier force with fewer strike aircraft left than this goes home. */
const FEWEST_STRIKERS = 12
/** Carriers stand off their quarry at this share of their shortest-legged strike aircraft's radius, within these bounds. */
const REACH_SHARE = 0.8
const NEAREST_NMI = 120
const FURTHEST_NMI = 220
/** No more carriers than this in one force. */
const CARRIERS_TOGETHER: Record<Side, number> = { allies: 3, japan: 4 }
/** A port is by the front for what has happened within this distance of it, in the last so many days. */
const FRONT_NMI = 1250
const FRONT_SECONDS = 60 * SECONDS_PER_DAY
/** Carriers are not kept at a port nearer an enemy airfield than this, nor one with less oil than this. */
const SAFE_NMI = 600
const STATION_OIL_TONS = 10_000
/** Nor at one this near a base the enemy has lately taken: the front is coming that way. */
const BEHIND_NMI = 900
/** A port is by a front when this much has happened near it: a base changing hands alongside, or three some way off. */
const FRONT_HEAT = 1
/** And no front counts for more than this, however many bases are falling there: one front is not worth leaving another for. */
const MOST_HEAT = 3
/** A fleet base counts for this much more than a harbour. */
const FLEET_BASE_WORTH = 1.25
/** A front twice as far off as this is worth a third as much as one alongside. */
const NEAR_NMI = 1000
/** Carriers stay where they are while their port is worth this share of the best they could go to. */
const STAY_SHARE = 0.7
/**
 * Whose ports a navy's carriers are kept at, as the commands were drawn: the American carriers in the Pacific
 * Ocean Areas and the South West Pacific, the British with the Eastern Fleet. One per line, in name order.
 */
const PORTS_OF: Record<Navy, readonly Navy[]> = {
  australia: ['australia', 'britain', 'newZealand', 'unitedStates'],
  britain: ['australia', 'britain', 'netherlands', 'newZealand'],
  japan: ['japan'],
  netherlands: ['australia', 'britain', 'netherlands'],
  newZealand: ['australia', 'britain', 'newZealand', 'unitedStates'],
  unitedStates: ['australia', 'newZealand', 'unitedStates'],
}
/** Carriers move forward no further than this in one passage. */
const PASSAGE_NMI = 4500

/** The navy of a side that holds a base, or last held it: the latest of its owners on that side. */
function navyAt(record: Base, side: Side, time: number): Navy | undefined {
  let navy: Navy | undefined
  for (const owner of record.owners) if (owner.side === side && (navy === undefined || timeOfDate(owner.from) <= time)) navy = owner.navy
  return navy
}

/**
 * The enemy's airfields that have aircraft on them. The staff knows where his air groups are based, as it knows
 * his order of battle; an empty strip is no danger to a carrier.
 */
function airfields(state: SimState, world: World, side: Side): Position[] {
  const manned = new Set(state.squadrons.flatMap(squadron => (squadron.side !== side && 'baseId' in squadron.home && squadron.strength > 0 ? [squadron.home.baseId] : [])))
  return state.bases.flatMap(base => (base.side !== side && manned.has(base.id) && world.data.bases[base.id] ? [world.data.bases[base.id]!.position] : []))
}

/** The carriers of a side with aircraft to fly. */
function flying(state: SimState, side: Side): Set<string> {
  return new Set(state.squadrons.flatMap(squadron => (squadron.side === side && 'shipId' in squadron.home && squadron.strength > 0 ? [squadron.home.shipId] : [])))
}

function weightOf(world: World, shipIds: string[], flies: Set<string>): number {
  let weight = 0
  for (const id of shipIds) if (flies.has(id)) weight += CARRIER_WEIGHT[classOf(world.data, id)?.type as ShipType] ?? 0
  return weight
}

/** The carriers a contact is reported to hold, by their weight. A report may be wrong: an oiler has been taken for a carrier. */
export function carriersIn(contact: Contact): number {
  let weight = 0
  for (const [type, count] of Object.entries(contact.estimate.types ?? {})) weight += (CARRIER_WEIGHT[type as ShipType] ?? 0) * count
  return weight
}

/** The fleet carriers lying fit at a base, with aircraft. */
function carriersAt(state: SimState, world: World, side: Side, baseId: string, flies: Set<string>): { fit: { ship: ShipState; type: ShipType }[]; carriers: ShipState[] } {
  const fit = fitShips(state, world.data, baseId, side)
  return { fit, carriers: fit.filter(each => FLEET_CARRIERS.has(each.type) && flies.has(each.ship.id)).slice(0, CARRIERS_TOGETHER[side]).map(each => each.ship) }
}

/** A carrier force from a base, with what escort it has, fuelled to go so far and back. */
function form(state: SimState, world: World, side: Side, base: BaseState, found: ReturnType<typeof carriersAt>, nmi: number, name: string): TaskForce | undefined {
  const able = outfit(world, base, found.fit, [...found.carriers, ...take(found.fit, 'heavyCruiser', 2), ...take(found.fit, 'lightCruiser', 1), ...take(found.fit, 'destroyer', 6)], nmi)
  if (!able.ships.some(ship => found.carriers.includes(ship))) return undefined
  const force = formTaskForce(state, world, side, base.id, able.ships, name, able.loading)
  return typeof force === 'string' ? undefined : force
}

/** The strike aircraft a force has left, and how far off its quarry it stands to use them. */
function strikers(state: SimState, world: World, taskForce: TaskForce): { count: number; reach: number } {
  let count = 0
  let shortest = Infinity
  for (const squadron of state.squadrons) {
    if (!('shipId' in squadron.home) || !taskForce.shipIds.includes(squadron.home.shipId) || squadron.strength <= 0) continue
    const aircraft = world.data.aircraft[squadron.aircraft]
    if (!aircraft || aircraft.role === 'fighter' || !(aircraft.bombs || aircraft.torpedo)) continue
    count += squadron.strength
    shortest = Math.min(shortest, aircraft.radiusNmi)
  }
  return { count, reach: Math.min(FURTHEST_NMI, Math.max(NEAREST_NMI, (Number.isFinite(shortest) ? shortest : FURTHEST_NMI) * REACH_SHARE)) }
}

/** Sends carriers after the enemy's that are sighted, where it has the odds to fight them. */
function seek(state: SimState, world: World, side: Side, flies: Set<string>): void {
  const hunted = new Set(state.taskForces.flatMap(taskForce => (taskForce.side === side && taskForce.mission?.kind === 'hunt' && taskForce.mission.contactId !== undefined ? [taskForce.mission.contactId] : [])))
  for (const contact of state.contacts) {
    if (contact.side !== side || contact.level === 'detected' || state.time - contact.lastSeen > HUNT_FRESH_SECONDS || hunted.has(contact.id)) continue
    const theirs = carriersIn(contact)
    if (theirs <= 0) continue
    const until = state.time + HUNT_SECONDS
    let sent = false
    // Carriers already at sea on a raid, or standing off a base, first.
    for (const taskForce of state.taskForces) {
      const mission = taskForce.mission
      if (taskForce.side !== side || !mission || !(mission.kind === 'raid' || (mission.kind === 'hunt' && mission.contactId === undefined))) continue
      const nmi = distanceNmi(taskForce.position, contact.position)
      const ours = weightOf(world, taskForce.shipIds, flies)
      if (nmi > HUNT_FROM_NMI || ours <= 0) continue
      if (ours >= theirs * SEEK_ODDS) {
        order(state, world, taskForce, { kind: 'hunt', contactId: contact.id, home: mission.home, until, ...(mission.kind === 'hunt' && mission.base !== undefined && { base: mission.base }) }, `The staff has turned ${taskForce.name} against the carriers of contact ${contact.id}.`)
        taskForce.route = []
        sent = true
      } else if (nmi < REFUSE_NMI) {
        order(state, world, taskForce, { kind: 'retire', base: mission.home }, `The staff has recalled ${taskForce.name}: the carriers of contact ${contact.id} are too many for it.`)
        taskForce.route = []
      }
    }
    if (!sent) {
      for (const { base, nmi } of basesNear(state, world, side, contact.position)) {
        if (nmi > HUNT_FROM_NMI) break
        const found = carriersAt(state, world, side, base.id, flies)
        const ours = weightOf(world, found.carriers.map(ship => ship.id), flies)
        if (ours <= 0 || ours < theirs * SEEK_ODDS) continue
        const force = form(state, world, side, base, found, nmi, `${nameOf(world, base.id)} carrier striking force`)
        if (!force) continue
        order(state, world, force, { kind: 'hunt', contactId: contact.id, home: base.id, until }, `The staff has sent carriers from ${nameOf(world, base.id)} to seek battle with the carriers of contact ${contact.id}.`)
        const at = runOn(contact, state.time, 3600)
        sent = sail(state, world, force, destination(at, bearingDegrees(at, force.position), FURTHEST_NMI), base.id, 24)
        if (sent) break
      }
    }
    if (sent) hunted.add(contact.id)
  }
}

/** Sends carriers to strike a landing on one of the side's bases: the enemy ashore there, or his transports sighted near it. */
function contest(state: SimState, world: World, side: Side, flies: Set<string>): void {
  const data = world.data
  const contested = new Set(state.taskForces.flatMap(taskForce => (taskForce.side === side && taskForce.mission?.kind === 'hunt' && taskForce.mission.base !== undefined ? [taskForce.mission.base] : [])))
  const wanted = new Set<string>()
  for (const base of state.bases) if (base.side === side && base.ashore) wanted.add(base.id)
  for (const contact of state.contacts) {
    if (contact.side !== side || state.time - contact.lastSeen > HUNT_FRESH_SECONDS || (contact.estimate.types?.transport ?? 0) < LANDING_TRANSPORTS) continue
    const nearest = basesNear(state, world, side, contact.position)[0]
    if (nearest && nearest.nmi <= LANDING_NEAR_NMI) wanted.add(nearest.base.id)
  }
  const fields = airfields(state, world, side)
  for (const id of wanted) {
    const at = data.bases[id]?.position
    if (!at || contested.has(id)) continue
    let covering = 0
    for (const contact of state.contacts) if (contact.side === side && state.time - contact.lastSeen <= COVERING_SECONDS && distanceNmi(contact.position, at) <= COVERING_NMI) covering += carriersIn(contact)
    for (const { base, nmi } of basesNear(state, world, side, at)) {
      if (nmi > HUNT_FROM_NMI) break
      if (base.id === id) continue
      const found = carriersAt(state, world, side, base.id, flies)
      if (found.carriers.length === 0) continue
      // Not against carriers it would not seek battle with.
      if (weightOf(world, found.carriers.map(ship => ship.id), flies) < covering * SEEK_ODDS) continue
      const stand = standOff(world, id, base.id, CONTEST_STANDOFF_NMI)
      if (fields.some(field => distanceNmi(field, stand) < CONTEST_CLEAR_NMI)) continue
      const force = form(state, world, side, base, found, nmi, `${nameOf(world, id)} carrier force`)
      if (!force) continue
      order(state, world, force, { kind: 'hunt', base: id, home: base.id }, `The staff has sent carriers from ${nameOf(world, base.id)} to strike the enemy's landing at ${nameOf(world, id)}.`)
      if (sail(state, world, force, stand, base.id, 24)) break
    }
  }
}

/**
 * Moves carriers lying in the rear to a port by a front: one near bases that have lately changed hands, that the
 * side means to take next or that have the enemy ashore, out of reach of his airfields. Each group weighs how
 * much is happening at a front against how far off it is.
 */
function station(state: SimState, world: World, side: Side, flies: Set<string>): void {
  const data = world.data
  const fields = airfields(state, world, side)
  const lost: Position[] = []
  const events: { at: Position; weight: number }[] = []
  for (const base of state.bases) {
    const record = data.bases[base.id]
    if (!record) continue
    if (base.taken !== undefined && state.time - base.taken <= FRONT_SECONDS) {
      events.push({ at: record.position, weight: 1 })
      if (base.side !== side) lost.push(record.position)
    }
    if (base.side === side && base.ashore) events.push({ at: record.position, weight: 3 })
  }
  for (const { base, due } of aims(state, world, side)) {
    const record = data.bases[base.id]
    if (record && due <= state.time + FRONT_SECONDS / 2) events.push({ at: record.position, weight: 1 })
  }
  if (events.length === 0) return
  const heat = (at: Position): number => {
    let sum = 0
    for (const event of events) {
      const nmi = distanceNmi(at, event.at)
      if (nmi <= FRONT_NMI) sum += event.weight * (1 - (0.75 * nmi) / FRONT_NMI)
    }
    return sum
  }
  const safe = (at: Position): boolean => fields.every(field => distanceNmi(field, at) >= SAFE_NMI) && lost.every(each => distanceNmi(each, at) >= BEHIND_NMI)
  // The ports by a front: enough has happened near them, and they are out of the enemy's reach.
  const ports: { base: BaseState; at: Position; fleetBase: boolean; safe: boolean; heat: number; navy: Navy | undefined }[] = []
  for (const base of state.bases) {
    const record = data.bases[base.id]
    if (base.side !== side || !record || record.port === 'anchorage' || base.ashore) continue
    const here = base.oilTons >= STATION_OIL_TONS ? Math.min(MOST_HEAT, heat(record.position)) * (record.port === 'fleetBase' ? FLEET_BASE_WORTH : 1) : 0
    ports.push({ base, at: record.position, fleetBase: record.port === 'fleetBase', safe: safe(record.position), heat: here, navy: navyAt(record, side, state.time) })
  }
  const fronts = ports.filter(port => port.safe && port.heat >= FRONT_HEAT)
  if (fronts.length === 0) return
  // A front is worth going to for what is happening there, less for how far off it is.
  const worth = (front: (typeof fronts)[number], from: Position): number => front.heat / (NEAR_NMI + distanceNmi(from, front.at))
  for (const port of ports) {
    const found = carriersAt(state, world, side, port.base.id, flies)
    const navy = found.carriers[0] && world.data.ships[found.carriers[0].id]?.navy
    if (!navy) continue
    // Carriers of one navy go together, to a port their navy uses.
    found.carriers = found.carriers.filter(ship => world.data.ships[ship.id]?.navy === navy)
    const open = (other: { navy: Navy | undefined }): boolean => other.navy === undefined || PORTS_OF[navy].includes(other.navy)
    let best: (typeof fronts)[number] | undefined
    for (const front of fronts) if (open(front) && (!best || worth(front, port.at) > worth(best, port.at))) best = front
    if (!best) continue
    if (best.base.id === port.base.id || (port.safe && port.heat / NEAR_NMI >= worth(best, port.at) * STAY_SHARE)) continue
    let to: { base: BaseState; at: Position } = best
    const whole = distanceNmi(port.at, best.at)
    if (whole > PASSAGE_NMI) {
      // Too far in one passage: to the fleet base on the way that is nearest it.
      let stage: { base: BaseState; at: Position; nmi: number } | undefined
      for (const other of ports) {
        const on = distanceNmi(other.at, best.at)
        if (!other.fleetBase || !other.safe || !open(other) || other.base.id === port.base.id || distanceNmi(port.at, other.at) > PASSAGE_NMI || on > whole - 500) continue
        if (!stage || on < stage.nmi) stage = { base: other.base, at: other.at, nmi: on }
      }
      if (!stage) continue
      to = stage
    }
    // One way: `outfit` reckons on a passage out and back.
    const force = form(state, world, side, port.base, found, distanceNmi(port.at, to.at) / 2, `${nameOf(world, to.base.id)} carrier force`)
    if (!force) continue
    order(state, world, force, { kind: 'retire', base: to.base.id }, `The staff has moved carriers from ${nameOf(world, port.base.id)} forward to ${nameOf(world, to.base.id)}.`)
    return
  }
}

/** The day's carrier operations for one side. */
export function dayOfCarriers(state: SimState, world: World, side: Side): void {
  const flies = flying(state, side)
  if (flies.size === 0) return
  seek(state, world, side, flies)
  contest(state, world, side, flies)
  station(state, world, side, flies)
}

/**
 * An hour of a hunt: the force closes to its aircraft's reach of the carriers it is after and keeps there, or
 * stands off the base it is defending. Returns whether it is to go home.
 */
export function hourOfHunt(state: SimState, world: World, taskForce: TaskForce, mission: Extract<Mission, { kind: 'hunt' }>, toHome: number): boolean {
  const left = strikers(state, world, taskForce)
  if ((mission.until !== undefined && state.time >= mission.until) || left.count < FEWEST_STRIKERS) return true
  const steer = (to: Position, within: number): boolean => {
    const nmi = distanceNmi(taskForce.position, to)
    if (nmi <= within) {
      taskForce.route = []
      return true
    }
    if (taskForce.route.length > 0 && state.time % 7200 !== 0) return true
    if (!sailTo(world, taskForce, to)) return false
    taskForce.speedKnots = cruise(state, world, taskForce, (nmi + toHome) * 1.2, 24)
    return true
  }
  if (mission.contactId !== undefined) {
    const contact = state.contacts.find(candidate => candidate.id === mission.contactId && candidate.side === taskForce.side)
    if (contact && state.time - contact.lastSeen <= HUNT_STALE_SECONDS) {
      const at = runOn(contact, state.time, 0)
      return !steer(destination(at, bearingDegrees(at, taskForce.position), left.reach), 15)
    }
    // Lost: back to the base it was defending, or home.
    if (mission.base === undefined) return true
    delete mission.contactId
  }
  if (mission.base === undefined) return true
  const base = state.bases.find(candidate => candidate.id === mission.base)
  // The base has fallen, or the enemy is gone from it and nothing is near: the carriers have done what they could.
  if (!base || base.side !== taskForce.side) return true
  const stand = standOff(world, base.id, mission.home, CONTEST_STANDOFF_NMI)
  // Its days on station are counted from when it gets there.
  if (distanceNmi(taskForce.position, stand) <= 15) mission.until ??= state.time + CONTEST_SECONDS
  return !steer(stand, 15)
}
