import { SECONDS_PER_DAY } from '../core/clock.ts'
import { PORTS_OF, portNow, recordNow } from '../data/ports.ts'
import { believedShare, fieldsInUse, portSeen, vacated } from './estimate.ts'
import { allowed, holdPlan, notePlan } from './plans.ts'
import { type Weighing, lengthOf, riskOrderFor, typesOfShips, weigh } from './risk.ts'
import { runOn } from '../air/aim.ts'
import { navyAt } from '../data/check.ts'
import type { Navy, ShipType } from '../data/schema.ts'
import type { Contact } from '../detect/contacts.ts'
import { foughtFor } from '../land/targets.ts'
import { formTaskForce, sailTo } from '../logistics/convoy.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import { STANDARD_DOCTRINE, doctrineOf } from '../unit/admiral.ts'
import type { Mission, Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { shortestWay } from './contest.ts'
import { type CarrierGroup, type Choice, anotherWay, carrierGroups, fitForPassage, fitForward, flyingFrom, goBy, standClear } from './massing.ts'
import { CARRIERS_FROM_NMI, aims, basesNear, cruise, fightersAboard, fitShips, keepWay, nameOf, order, sail, standOff } from './theatre.ts'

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
/**
 * Carriers go out after carriers reported no longer ago than this, from no further than this: about two and a half
 * days' steaming, since a sighting is given up after two days unseen. From further off they got there to find
 * nothing, and lay for days in the enemy's waters.
 */
const HUNT_FRESH_SECONDS = 12 * 3600
const HUNT_FROM_NMI = 1200
/** And against a landing from no further than this, which is three days' steaming: a landing lasts longer than a sighting. */
const CONTEST_FROM_NMI = 1500
/** A hunt is given up when its carriers have not been seen for this long, and in any case after this long. */
const HUNT_STALE_SECONDS = 48 * 3600
const HUNT_SECONDS = 8 * SECONDS_PER_DAY
/**
 * The staff seeks battle with at least this share of the carriers reported (`STANDARD_DOCTRINE`); carriers already
 * at sea go by their admiral's doctrine. Read when asked for: `unit/admiral.ts` imports its way round to this file.
 */
const seekOdds = (): number => STANDARD_DOCTRINE.seekOdds
/** A carrier force at sea turns for home from carriers it will not fight that are this near. */
const REFUSE_NMI = 400
/** Carriers striking a landing on one of their side's bases stand this far off it, for this long. */
const CONTEST_STANDOFF_NMI = 150
const CONTEST_SECONDS = 6 * SECONDS_PER_DAY
/** And this far off one that has been bombed from the air in the last so long. */
const CLOSE_STANDOFF_NMI = 40
const BOMBED_SECONDS = 36 * 3600
/** Transports sighted this near a base are taken to be bound for it. */
const LANDING_NEAR_NMI = 400
/** The enemy's carriers reported within this far of the base in the last so long are reckoned to be covering the landing. */
const COVERING_NMI = 600
const COVERING_SECONDS = 72 * 3600
/** They don't stand where an enemy airfield is nearer than this. */
const CONTEST_CLEAR_NMI = 300
const LANDING_TRANSPORTS = 3
/** What a carrier force is weighed as doing: coming at this speed, and staying off a landing for this long. */
const CARRIER_KNOTS = 20
const CONTEST_WEIGHED_SECONDS = 2 * SECONDS_PER_DAY
/** Carriers leaving a base that is being landed on fall back on a port no nearer it than this. */
const REFUGE_NMI = 300
/** Warning of a landing from the enemy's signals is acted on for this long. */
const WARNING_SECONDS = 20 * SECONDS_PER_DAY
/**
 * Carriers stand off their quarry at a share of their shortest-legged strike aircraft's radius (the admiral's
 * `reachShare`, 0.8 in the staff's doctrine), within these bounds; the furthest grows with a larger share.
 */
const NEAREST_NMI = 120
const FURTHEST_NMI = 220
/** Groups of one operation keep company this near each other, and are weighed together. */
const COMPANY_NMI = 60
/** A port is by the front for what has happened within this distance of it, in the last so many days. */
const FRONT_NMI = 1600
const FRONT_SECONDS = 60 * SECONDS_PER_DAY
/** Carriers are not kept at a port nearer an enemy airfield than this, nor one with less oil than this. */
export const SAFE_NMI = 800
export const STATION_OIL_TONS = 10_000
/** Nor at one this near one of the enemy's fleet bases. */
const FLEET_BASE_NMI = 1000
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
 * A port none of the landings held for want of ships or of cover in the air is within a carrier force's reach of counts for
 * this much of what it otherwise would, while there are such landings (judgement), and carriers don't stay in it for choice.
 */
const NO_WORK_SHARE = 0.3
/** Carriers go for choice where the oil would fill this share of the tanks of what goes and of the carriers there: less than half is burned on a passage. */
const TANKS_FILLED = 0.5
/**
 * A forward base is near what the side means to take next within this distance of it, less for the further off (judgement: Majuro is 1,156
 * miles from Truk, Eniwetok 996 from Saipan and Ulithi 869 from Leyte). Carriers go up to one that is this near in
 * all (one place 1,000 miles off is enough), a fleet base before a harbour, and this many times nearer than where they lie.
 */
const NEXT_NMI = 1200
const NEXT_NEAR = 0.15
const NEXT_NEARER = 2
/** Carriers move forward no further than this in one passage. */
const PASSAGE_NMI = 4500

/** The enemy's airfields the staff believes in use (`estimate.ts`): an empty strip is no danger to a carrier. */
export function airfields(state: SimState, world: World, side: Side): Position[] {
  return fieldsInUse(state, side).flatMap(({ base }) => world.data.bases[base.id]?.position ?? [])
}

/** Aircraft based this near a port cover the ships in it. */
const COVERED_FROM_NMI = 200
/**
 * Whether a side's own aircraft hold the air over a place: more of them within reach to cover it than the enemy is
 * believed to have within reach to strike it. Where the kinds he flies from a field are known, those are his ship-killers
 * that reach so far; where they aren't, all he has there.
 */
export function heldFromTheAir(state: SimState, world: World, side: Side, at: Position): boolean {
  let balance = 0
  for (const { base, aircraft, strikers } of fieldsInUse(state, side)) {
    const nmi = distanceNmi(world.data.bases[base.id]?.position ?? at, at)
    if (nmi < Math.min(SAFE_NMI, strikers?.reachNmi ?? SAFE_NMI)) balance -= strikers?.aircraft ?? aircraft
  }
  for (const squadron of state.squadrons) {
    const field = squadron.side === side && 'baseId' in squadron.home ? world.data.bases[squadron.home.baseId]?.position : undefined
    if (field && distanceNmi(field, at) <= COVERED_FROM_NMI) balance += squadron.strength
  }
  return balance > 0
}

/** Whether the staff places heavy ships of the enemy's at a port of his: one it has seen empty, or that its bombers have made too hot for them, has none. */
const fleetLies = (state: SimState, side: Side, baseId: string): boolean =>
  state.estimates[side].groups.reduce((sum, group) => sum + (group.baseId === baseId ? believedShare(state, group) * Object.values(group.types).reduce((all, count) => all + count, 0) : 0), 0) >= 1

/** Tells whether a place is out of the enemy's reach: far from every airfield he has aircraft on and from his fleet bases, where his own fleet lies, whatever aircraft are known to be on them; `seen`: only from those the staff places it in. */
export function outOfReach(state: SimState, world: World, side: Side, seen = false): (at: Position) => boolean {
  const fields = airfields(state, world, side)
  const fleets = state.bases.flatMap(base => (base.side !== side && portSeen(state, world, side, base) === 'fleetBase' && (!seen || fleetLies(state, side, base.id)) ? [world.data.bases[base.id]!.position] : []))
  return at => fields.every(field => distanceNmi(field, at) >= SAFE_NMI) && fleets.every(each => distanceNmi(each, at) >= FLEET_BASE_NMI)
}

/** The enemy's fields whose aircraft are believed to keep a side's carriers out of a fleet base of its own that has the oil for them. */
export function denying(state: SimState, world: World, side: Side): Set<string> {
  const fields = fieldsInUse(state, side)
  const found = new Set<string>()
  for (const base of state.bases) {
    const at = world.data.bases[base.id]?.position
    if (!at || base.side !== side || base.oilTons < STATION_OIL_TONS || foughtFor(base) || portNow(world.data, base, state.time) !== 'fleetBase') continue
    const near = fields.filter(field => distanceNmi(world.data.bases[field.base.id]?.position ?? at, at) < SAFE_NMI)
    if (near.length > 0 && !heldFromTheAir(state, world, side, at)) for (const field of near) found.add(field.base.id)
  }
  return found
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

/** The weight of the carriers in a side's groups. */
const weightOfAll = (world: World, groups: readonly CarrierGroup[], flies: Set<string>): number => weightOf(world, groups.flatMap(group => group.carriers.map(ship => ship.id)), flies)

/** The groups the fleet carriers lying fit at a base could sail in, fuelled to go so far and back. */
const groupsAt = (state: SimState, world: World, side: Side, base: BaseState, flies: Set<string>, nmi: number, choice: Omit<Choice, 'types'> = {}): CarrierGroup[] => carrierGroups(state, world, side, base, flies, nmi, { ...choice, types: FLEET_CARRIERS })

const tanksOf = (world: World, ships: readonly ShipState[]): number => ships.reduce((sum, ship) => sum + (classOf(world.data, ship.id)?.fuel.tons ?? 0), 0)

/** Sails groups of carriers. */
function form(state: SimState, world: World, side: Side, groups: readonly CarrierGroup[], name: string): TaskForce[] {
  return groups.flatMap(({ base, ships, loading }) => {
    const force = formTaskForce(state, world, side, base.id, ships, name, loading)
    return typeof force === 'string' ? [] : [force]
  })
}

/** The strike aircraft a force has left, and how far off its quarry it stands to use them at a share of their radius. */
export function strikers(state: SimState, world: World, taskForce: TaskForce, share = STANDARD_DOCTRINE.reachShare): { count: number; reach: number } {
  let count = 0
  let shortest = Infinity
  for (const squadron of state.squadrons) {
    if (!('shipId' in squadron.home) || !taskForce.shipIds.includes(squadron.home.shipId) || squadron.strength <= 0) continue
    const aircraft = world.data.aircraft[squadron.aircraft]
    if (!aircraft || aircraft.role === 'fighter' || !(aircraft.bombs || aircraft.torpedo)) continue
    count += squadron.strength
    shortest = Math.min(shortest, aircraft.radiusNmi)
  }
  const furthest = (FURTHEST_NMI * share) / STANDARD_DOCTRINE.reachShare
  return { count, reach: Math.min(furthest, Math.max(NEAREST_NMI, (Number.isFinite(shortest) ? shortest : furthest) * share)) }
}

/** Weighs sending the groups found at a port to a place for so long. */
function weighCarriers(state: SimState, world: World, side: Side, groups: readonly CarrierGroup[], base: BaseState, to: Position, stay: number): Weighing {
  const from = world.data.bases[base.id]?.position ?? to
  const ships = groups.flatMap(group => group.ships)
  // A hunt goes the shortest way (`sail`).
  const way = shortestWay(world, from, to) ?? [from, to]
  const arrive = state.time + (lengthOf(way) / CARRIER_KNOTS) * 3600
  return weigh(state, world, { side, at: to, from, way, arrive, leave: arrive + stay, ships: typesOfShips(world, ships), speedKnots: CARRIER_KNOTS, risk: riskOrderFor(state, side, 'striking'), carrierFighters: fightersAboard(state, world, ships) })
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
      if (weightOf(world, taskForce.shipIds, flies) <= 0) continue
      // With the other groups that keep company with it: each of them is asked in its turn.
      const ours = weightOf(world, state.taskForces.flatMap(each => (each.side === side && (each.mission?.kind === 'raid' || each.mission?.kind === 'hunt') && distanceNmi(each.position, taskForce.position) <= COMPANY_NMI ? each.shipIds : [])), flies)
      if (nmi > HUNT_FROM_NMI || ours <= 0) continue
      if (ours >= theirs * doctrineOf(state, world, taskForce).seekOdds) {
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
        const found = groupsAt(state, world, side, base, flies, nmi)
        const ours = weightOfAll(world, found, flies)
        if (ours <= 0 || ours < theirs * seekOdds() || !fitForward(state, world, found)) continue
        const area = basesNear(state, world, side, contact.position)[0]?.base.id ?? base.id
        const weighing = weighCarriers(state, world, side, found, base, runOn(contact, state.time, 3600), HUNT_SECONDS / 4)
        if (!allowed(state, side, 'carriers', area, weighing.go)) {
          holdPlan(state, world, side, 'carriers', area, `the attack on the carriers of contact ${contact.id}`, weighing)
          continue
        }
        const forces = form(state, world, side, found, `${nameOf(world, base.id)} carrier striking force`)
        if (forces.length === 0) continue
        notePlan(state, world, { side, kind: 'carriers', base: area, standing: 'ordered', why: `Carriers from ${nameOf(world, base.id)} are to attack those of contact ${contact.id}. ${weighing.why}`, weighing, taskForceIds: forces.map(force => force.id) })
        const at = runOn(contact, state.time, 3600)
        for (const force of forces) {
          order(state, world, force, { kind: 'hunt', contactId: contact.id, home: base.id, until }, `The staff has sent carriers from ${nameOf(world, base.id)} to seek battle with the carriers of contact ${contact.id}.`)
          if (sail(state, world, force, destination(at, bearingDegrees(at, force.position), FURTHEST_NMI), base.id, 24)) sent = true
        }
        if (sent) break
      }
    }
    if (sent) hunted.add(contact.id)
  }
}

/** The nearest port of the side's that carriers can fall back on from a place: not an anchorage, not under attack, and out of reach of the enemy's airfields. */
export function refuge(state: SimState, world: World, side: Side, from: Position, fields: Position[], unfit: (baseId: string) => boolean = () => false): BaseState | undefined {
  for (const { base, nmi } of basesNear(state, world, side, from)) {
    const record = world.data.bases[base.id]
    if (nmi < REFUGE_NMI || !record || portNow(world.data, base, state.time) === 'anchorage' || foughtFor(base) || unfit(base.id)) continue
    if (fields.every(field => distanceNmi(field, record.position) >= SAFE_NMI)) return base
  }
  return undefined
}

/** Sends carriers to strike a landing on one of the side's bases: the enemy ashore there, or his transports sighted near it. */
function contest(state: SimState, world: World, side: Side, flies: Set<string>): void {
  const data = world.data
  const contested = new Set(state.taskForces.flatMap(taskForce => (taskForce.side === side && taskForce.mission?.kind === 'hunt' && taskForce.mission.base !== undefined ? [taskForce.mission.base] : [])))
  const wanted = new Set<string>()
  for (const base of state.bases) if (base.side === side && foughtFor(base)) wanted.add(base.id)
  // A landing the codebreakers have given warning of is met before it is sighted.
  const warned = state.drawOut?.known && state.time - state.drawOut.time <= WARNING_SECONDS ? state.bases.find(base => base.id === state.drawOut?.base) : undefined
  if (warned?.side === side) wanted.add(warned.id)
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
    // With warning there is time to bring the carriers from across the ocean, as they were brought back for Midway;
    // they fall back on the fleet base nearest the place, and every port's carriers come.
    const early = warned?.id === id
    const rear = early ? basesNear(state, world, side, at).find(each => each.base.id !== id && portNow(data, each.base, state.time) === 'fleetBase' && !foughtFor(each.base))?.base.id : undefined
    // The base's own carriers first: a base with the enemy ashore is not among those near it.
    const here = state.bases.find(base => base.id === id)
    const from = [...(here ? [{ base: here, nmi: 0 }] : []), ...basesNear(state, world, side, at).filter(each => each.base.id !== id)]
    for (const { base, nmi } of from) {
      if (nmi > (early ? PASSAGE_NMI : CONTEST_FROM_NMI)) break
      if (!state.ships.some(ship => ship.base === base.id && flies.has(ship.id))) continue
      // Carriers lying in the base itself put to sea: they fight from its far side, towards the port they will fall back on.
      const home = base.id === id ? refuge(state, world, side, at, fields)?.id : (rear ?? base.id)
      if (home === undefined) continue
      const clear = standClear(state, world, side, id, home, CONTEST_STANDOFF_NMI)
      const stand = clear ?? standOff(world, id, home, CONTEST_STANDOFF_NMI)
      // Not against carriers it would not seek battle with, nor under his airfields.
      const leg = Math.max(nmi, distanceNmi(at, data.bases[home]?.position ?? at) / 2)
      const found = groupsAt(state, world, side, base, flies, leg)
      const could = clear !== undefined && fitForPassage(state, world, found) && weightOfAll(world, found, flies) >= covering * seekOdds() && !fields.some(field => distanceNmi(field, stand) < CONTEST_CLEAR_NMI)
      const weighing = could ? weighCarriers(state, world, side, found, base, stand, CONTEST_WEIGHED_SECONDS) : undefined
      const fights = weighing !== undefined && allowed(state, side, 'carriers', id, weighing.go)
      if (weighing && !fights) holdPlan(state, world, side, 'carriers', id, `the carriers' attack on the landing at ${nameOf(world, id)}`, weighing)
      if (!fights && base.id !== id) continue
      const forces = form(state, world, side, fights ? found : groupsAt(state, world, side, base, flies, leg, { alone: true }), `${nameOf(world, fights ? id : home)} carrier force`)
      if (forces.length === 0) continue
      if (!fights || !weighing) {
        for (const force of forces) order(state, world, force, { kind: 'retire', base: home }, `The staff has sent the carriers at ${nameOf(world, id)} away to ${nameOf(world, home)}: the enemy is landing there.`)
        continue
      }
      notePlan(state, world, { side, kind: 'carriers', base: id, standing: 'ordered', why: `Carriers from ${nameOf(world, base.id)} are to strike the enemy's landing at ${nameOf(world, id)}. ${weighing.why}`, weighing, taskForceIds: forces.map(force => force.id) })
      let sailed = false
      for (const force of forces) {
        order(state, world, force, { kind: 'hunt', base: id, home }, `The staff has sent carriers from ${nameOf(world, base.id)} to strike the enemy's landing at ${nameOf(world, id)}.`)
        if (sail(state, world, force, stand, home, 24)) sailed = true
      }
      if (sailed && !early) break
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
  const lost: Position[] = []
  const events: { at: Position; weight: number }[] = []
  for (const base of state.bases) {
    const record = data.bases[base.id]
    if (!record) continue
    if (base.taken !== undefined && state.time - base.taken <= FRONT_SECONDS) {
      events.push({ at: record.position, weight: 1 })
      if (base.side !== side) lost.push(record.position)
    }
    if (base.side === side && foughtFor(base)) events.push({ at: record.position, weight: 3 })
  }
  const next: Position[] = []
  for (const { base, due } of aims(state, world, side)) {
    const record = data.bases[base.id]
    if (!record || due > state.time + FRONT_SECONDS / 2) continue
    events.push({ at: record.position, weight: 1 })
    next.push(record.position)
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
  // The landings that wait for ships or for cover: carriers lie where they can go with one.
  const waiting = state.plans.flatMap(plan => (plan.side === side && plan.kind === 'landing' && plan.standing === 'held' && state.time - plan.renewed < 2 * SECONDS_PER_DAY && (plan.weighing?.wantsShips || plan.weighing?.wantsAir) ? (data.bases[plan.base]?.position ?? []) : []))
  /** How near a place is to what carriers are wanted for next: the landings that wait for them, or with none waiting all the side means to take. */
  const nextTo = (at: Position): number => (waiting.length > 0 ? waiting : next).reduce((sum, each) => sum + Math.max(0, 1 - distanceNmi(at, each) / NEXT_NMI), 0)
  const work = (at: Position): number => (waiting.length === 0 || waiting.some(each => distanceNmi(at, each) <= CARRIERS_FROM_NMI) ? 1 : NO_WORK_SHARE)
  const clear = outOfReach(state, world, side)
  const clearOfFleet = outOfReach(state, world, side, true)
  // A base that has grown was made one because it is near the enemy: it is as safe as its own aircraft make it, and as the fleet the staff thinks is there to
  // come out against it. Where they hold the air, a base lost that is to be taken back at once is what the carriers are there for, and no sign of an advance.
  const behind = (at: Position, bases: Position[]): boolean => bases.every(each => distanceNmi(each, at) >= BEHIND_NMI)
  const coming = lost.filter(each => !next.includes(each))
  const safe = (at: Position, grown: boolean): boolean => (grown && heldFromTheAir(state, world, side, at) ? behind(at, coming) : (grown ? clearOfFleet : clear)(at) && behind(at, lost))
  // The ports by a front: enough has happened near them, and they are out of the enemy's reach.
  const ports: { base: BaseState; at: Position; fleetBase: boolean; safe: boolean; heat: number; navy: Navy | undefined; forward: number }[] = []
  for (const base of state.bases) {
    const record = data.bases[base.id]
    if (base.side !== side || !record || portNow(world.data, base, state.time) === 'anchorage' || foughtFor(base)) continue
    const now = recordNow(record, base, state.time)
    const [fleetBase, grown] = [now.port === 'fleetBase', now !== record]
    const here = base.oilTons >= STATION_OIL_TONS ? Math.min(MOST_HEAT, heat(record.position)) * work(record.position) * (fleetBase ? FLEET_BASE_WORTH : 1) : 0
    ports.push({ base, at: record.position, fleetBase, safe: safe(record.position, grown) && !vacated(state, side, base.id), heat: here, navy: navyAt(record, side, state.time), forward: grown ? nextTo(record.position) : 0 })
  }
  const fronts = ports.filter(port => port.safe && port.heat >= FRONT_HEAT)
  if (fronts.length === 0) return
  // A front is worth going to for what is happening there, less for how far off it is.
  const worth = (front: (typeof fronts)[number], from: Position): number => front.heat / (NEAR_NMI + distanceNmi(from, front.at))
  for (const port of ports) {
    const first = fitShips(state, data, port.base.id, side).find(each => FLEET_CARRIERS.has(each.type) && flies.has(each.ship.id))
    const navy = first && data.ships[first.ship.id]?.navy
    if (!navy) continue
    const open = (other: { navy: Navy | undefined }): boolean => other.navy === undefined || PORTS_OF[navy].includes(other.navy)
    // What goes with them is as it would sail to a port next door.
    const going = tanksOf(world, groupsAt(state, world, side, port.base, flies, 0, { oneNavy: true }).flatMap(group => group.ships))
    const filled = (front: (typeof fronts)[number]): boolean => front.base.oilTons >= TANKS_FILLED * (going + tanksOf(world, state.ships.filter(ship => ship.base === front.base.id && flies.has(ship.id))))
    // The best front it can get to: one too far for a single passage is reached by way of a fleet base.
    let to: { base: BaseState; at: Position } | undefined
    // First a forward base near what is to be taken next, if it is much nearer than here: a front counts for no more than so much, so any busy one would do else.
    const up = (front: (typeof fronts)[number]): boolean => front.forward >= NEXT_NEAR && front.forward >= NEXT_NEARER * nextTo(port.at) && filled(front) && work(front.at) >= work(port.at)
    for (const best of fronts.filter(open).sort((x, y) => Number(up(y)) - Number(up(x)) || (up(x) && up(y) ? Number(y.fleetBase) - Number(x.fleetBase) || y.forward - x.forward : 0) || Number(filled(y)) - Number(filled(x)) || worth(y, port.at) - worth(x, port.at) || x.base.id.localeCompare(y.base.id))) {
      if (best.base.id === port.base.id || (!up(best) && port.safe && work(port.at) >= work(best.at) && port.heat / NEAR_NMI >= worth(best, port.at) * STAY_SHARE)) break
      const whole = distanceNmi(port.at, best.at)
      if (whole <= PASSAGE_NMI) {
        to = best
        break
      }
      let stage: { base: BaseState; at: Position; nmi: number } | undefined
      for (const other of ports) {
        const on = distanceNmi(other.at, best.at)
        if (!other.fleetBase || !other.safe || !open(other) || other.base.id === port.base.id || distanceNmi(port.at, other.at) > PASSAGE_NMI || on > whole - 500) continue
        if (!stage || on < stage.nmi) stage = { base: other.base, at: other.at, nmi: on }
      }
      if (stage) {
        to = stage
        break
      }
    }
    if (!to) continue
    // Carriers of one navy go together, to a port their navy uses, and with their screens; those short of one wait for
    // the destroyers they are sent (`dayOfScreens`). One way: `outfit` reckons on a passage out and back.
    const found = groupsAt(state, world, side, port.base, flies, distanceNmi(port.at, to.at) / 2, { oneNavy: true })
    if (!fitForPassage(state, world, found)) continue
    const forces = form(state, world, side, found, `${nameOf(world, to.base.id)} carrier force`)
    if (forces.length === 0) continue
    const way = anotherWay(state, world, side, port.at, to.at)
    for (const force of forces) {
      order(state, world, force, { kind: 'retire', base: to.base.id }, `The staff has moved carriers from ${nameOf(world, port.base.id)} forward to ${nameOf(world, to.base.id)}.`)
      if (way && sail(state, world, force, to.at, port.base.id, 16)) goBy(force, way)
    }
    return
  }
}

/** The day's carrier operations for one side. */
export function dayOfCarriers(state: SimState, world: World, side: Side): void {
  const flies = flyingFrom(state, side)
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
  const doctrine = doctrineOf(state, world, taskForce)
  const left = strikers(state, world, taskForce, doctrine.reachShare)
  if ((mission.until !== undefined && state.time >= mission.until) || left.count < doctrine.fewestStrikers) return true
  // An admiral who will take only so much damage brings his carriers home once one can't work her aircraft.
  if (doctrine.damageLimit !== undefined && taskForce.shipIds.some(id => (shipsById(state).get(id)?.damage?.deckOutUntil ?? -Infinity) > state.time)) return true
  const steer = (to: Position, within: number, facing: Position): boolean => {
    const nmi = distanceNmi(taskForce.position, to)
    if (nmi <= within) {
      keepWay(state, world, taskForce, to, facing, mission.home)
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
      return !steer(destination(at, bearingDegrees(at, taskForce.position), left.reach), 15, at)
    }
    // Lost: back to the base it was defending, or home.
    if (mission.base === undefined) return true
    delete mission.contactId
  }
  if (mission.base === undefined) return true
  const base = state.bases.find(candidate => candidate.id === mission.base)
  // The base has fallen, or the enemy is gone from it and nothing is near: the carriers have done what they could.
  if (!base || base.side !== taskForce.side) return true
  // A base his aircraft have lately bombed has his carriers within their reach of it: the force closes in to find them.
  const bombed = state.messages.some(message => message.kind === 'baseBombed' && message.side === taskForce.side && message.baseId === base.id && state.time - message.time <= BOMBED_SECONDS)
  const stand = standClear(state, world, taskForce.side, base.id, mission.home, bombed ? CLOSE_STANDOFF_NMI : CONTEST_STANDOFF_NMI)
  // A submarine has torpedoed one of the side's wherever it might stand.
  if (!stand) return true
  // Its days on station are counted from when it gets there.
  // A landing it had warning of is waited for as long as the warning holds.
  const warned = state.drawOut?.known && state.drawOut.base === base.id ? state.drawOut.time + WARNING_SECONDS : 0
  if (distanceNmi(taskForce.position, stand) <= 15) mission.until ??= Math.max(state.time + CONTEST_SECONDS, warned)
  return !steer(stand, 15, world.data.bases[base.id]?.position ?? stand)
}
