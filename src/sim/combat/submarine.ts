import { speedMade } from '../air/advance.ts'
import { inPort } from '../air/wind.ts'
import { nextRandom } from '../core/random.ts'
import { timeOfDate } from '../data/check.ts'
import type { GameData, ShipType } from '../data/schema.ts'
import { shipRecord } from '../data/ships.ts'
import { claim, claimOnHits } from '../detect/claims.ts'
import { tell } from '../detect/messages.ts'
import { lookoutHeightM, sightingRanges } from '../detect/sighting.ts'
import { foughtFor } from '../land/targets.ts'
import { ALONGSIDE_NMI, enterPort, formTaskForce, sailTo } from '../logistics/convoy.ts'
import { classOf, rangeNmi, shipsById } from '../logistics/fuel.ts'
import { canMake, fastestToMake, toGo } from '../logistics/reach.ts'
import type { ShipState, SimState, World } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, destination, distanceNmi, interpolate } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { weatherAt } from '../world/weather.ts'
import { applyTorpedoHit, sinkShip } from './damage.ts'
import { reliability, tntKg, tubesOf } from './torpedo.ts'

/**
 * Submarines (`doc/simulation/submarines.md`). A task force of nothing but submarines is a submarine force: it
 * dives by day near the enemy, is not seen while it is down, and never joins a gun action. Its attacks are worked
 * out once an hour against whatever passes within its reach, and the escorts it attacks under hunt it afterwards.
 */

/**
 * How a boat finds a force and gets in on it (`doc/simulation/submarines.md`, "Attacks"). Its way for the coming hours is
 * run out in steps this long, and she sees what of it passes her: in each hour's steps she may find it, and she has
 * this many hours from then to get to it.
 */
const STEP_SECONDS = 300
const CLOSING_HOURS = 3
/** Nothing is looked at further off than this and what it steams in an hour: no periscope or lookout sees so far. */
const LOOKS_WITHIN_NMI = 22
/** The top of a raised periscope above the sea, and how often she puts one up, listening between. Judgement. */
const PERISCOPE_M = 1
const PERISCOPE_EVERY_SECONDS = 1800
/** How far a boat under water hears a force's screws. Judgement: I-11 and I-19 (twice) heard the carriers they went for before they saw them. */
const HEARS_NMI = 6
/** She fires from no further than this: 3,000 yards, where the recorded shots at carriers were from 765 to 4,700, most under 2,300. */
const FIRES_WITHIN_NMI = 1.5
/** Closing under water she makes this share of her best there: I-26 made 4 knots after Saratoga, half of hers, and I-168 three. */
const CLOSES_AT = 0.5
/** With this many destroyers and escorts round it, or carriers, a force can't be closed on the surface. */
const RINGED_BY = 4
/**
 * One she finds too far off to close from where she is, she follows if she makes this many times its speed on the
 * surface, and gets ahead of it by night: I-17 ran down tankers off California so, and the Americans came to do it as a drill.
 */
const FOLLOWS_AT = 1.6
/** The smoke of a merchant ship stands this much further off than her masts. Judgement. */
const SMOKE_NMI = 5
const SMOKES: ReadonlySet<ShipType> = new Set(['cargoShip', 'transport'])
/** A boat that has got to a force and not past its screen is found by it this often, and hunted. The record's I-9 and I-17 were, of some eight. */
const FOUND_OUT = 0.3
/** The forces within this of a boat are looked at each hour. */
const NEAR_NMI = 58
/** She dives by day within this of an enemy base, and at any hour within this of an enemy force. */
const DIVE_NEAR_BASE_NMI = 300
const DIVE_NEAR_FORCE_NMI = 20
/** A battery is charged in this many hours on the surface. */
const CHARGE_HOURS = 6
/** After an attack she is held down and left astern for this long. */
const AFTER_ATTACK_SECONDS = 6 * 3600
/** Each destroyer or escort screening the force cuts her chance as one more to get past. */
const SCREEN_EACH = 0.2
/**
 * How often her solution is good, by the target's speed, and otherwise her spread goes wide: of 21 attacks on carriers
 * under way 10 had a hit, where the torpedoes hit nearly one in five, so they hit or missed together.
 */
const WIDE_PER_KNOT = 0.03
const LEAST_TRUE = 0.4
/** A force making this speed that she fails to get in on has passed her, and she gets no second approach at it. */
const PASSES_ABOVE_KNOTS = 10
/** For six hours after a boat has fired on it a force is alert, and another boat's chance of getting in is this share of what it was. */
const ALERT_SHARE = 0.25
/** The staff keeps a boat on her station this long. */
const ON_STATION_SECONDS = 30 * 24 * 3600
/**
 * She starts home sooner once the fuel she has left would, at her economical speed, no more than cover the way: the
 * straight line and this much again for going round the land, with this share of her endurance in hand. Judgement.
 */
const WAY_ROUND = 1.3
const IN_HAND = 0.1
/** Her speed home is one that leaves her this much over the length of the way. */
const HOME_MARGIN = 1.1
/** The staff sails no more boats than this for a side in a day. */
const PATROLS_A_DAY = 4
/** A boat is not sent to a station further off than this share of her endurance. */
const STATION_WITHIN = 0.35

const MERCHANT_TYPES: ReadonlySet<ShipType> = new Set(['cargoShip', 'oiler', 'repairShip', 'seaplaneTender', 'tender', 'transport'])
/** What a ship is worth a spread to a boat sent after warships. One per line, in name order. */
export const WARSHIP_VALUE: Record<ShipType, number> = {
  armedMerchantCruiser: 1,
  battlecruiser: 6,
  battleship: 6,
  cargoShip: 0.6,
  destroyer: 0.5,
  escort: 0.3,
  escortCarrier: 5,
  fleetCarrier: 10,
  heavyCruiser: 3,
  lightCarrier: 7,
  lightCruiser: 2,
  minelayer: 0.6,
  oiler: 1.5,
  repairShip: 1,
  seaplaneCarrier: 2.5,
  seaplaneTender: 1.5,
  submarine: 0.2,
  tender: 1,
  transport: 1.5,
}

export interface PatrolArea {
  name: string
  centre: Position
}

/**
 * Where each side's staff stations its boats: the waters each navy's submarines worked, as points of my choosing
 * in them. One per line, in name order.
 */
export const PATROL_AREAS: Record<Side, PatrolArea[]> = {
  allies: [
    { name: 'Bungo Strait', centre: { lat: 31.6, lon: 132.6 } },
    { name: 'East China Sea', centre: { lat: 30, lon: 126 } },
    { name: 'Java Sea', centre: { lat: -5.5, lon: 112 } },
    { name: 'Kii Channel', centre: { lat: 33, lon: 135.2 } },
    { name: 'Lingayen Gulf', centre: { lat: 16.6, lon: 119.2 } },
    { name: 'Luzon Strait', centre: { lat: 20.6, lon: 121 } },
    { name: 'Makassar Strait', centre: { lat: -1, lon: 118.4 } },
    { name: 'Malacca Strait', centre: { lat: 4, lon: 99.6 } },
    { name: 'Marshall Islands', centre: { lat: 9.6, lon: 166.6 } },
    { name: 'Palau', centre: { lat: 7.8, lon: 133.6 } },
    { name: 'South China Sea', centre: { lat: 12, lon: 110.4 } },
    { name: 'Tokyo Bay approaches', centre: { lat: 34.2, lon: 140.2 } },
    { name: 'Truk', centre: { lat: 6.6, lon: 151.6 } },
  ],
  japan: [
    { name: 'Aleutians', centre: { lat: 53, lon: -166 } },
    { name: 'Ceylon', centre: { lat: 5.4, lon: 81 } },
    { name: 'Coral Sea', centre: { lat: -11, lon: 148 } },
    { name: 'Fiji', centre: { lat: -19.4, lon: 178.4 } },
    { name: 'Hawaii to the west coast', centre: { lat: 28, lon: -140 } },
    { name: 'Los Angeles', centre: { lat: 33.2, lon: -119.6 } },
    { name: 'Midway', centre: { lat: 27.6, lon: -177.4 } },
    { name: 'New Caledonia', centre: { lat: -23.2, lon: 166.6 } },
    { name: 'Oahu', centre: { lat: 20.8, lon: -158.2 } },
    { name: 'Samoa', centre: { lat: -14.6, lon: -171 } },
    { name: 'San Francisco', centre: { lat: 37.4, lon: -123.6 } },
    { name: 'Solomon Islands', centre: { lat: -12, lon: 160 } },
    { name: 'Sydney', centre: { lat: -34, lon: 152.2 } },
  ],
}
export const PATROL_RADIUS_NMI = 60

const isSubmarine = (data: GameData, shipId: string): boolean => classOf(data, shipId)?.type === 'submarine'

/** Marks each task force of nothing but submarines as a submarine force, and unmarks one that no longer is. */
export function markSubmarines(state: SimState, data: GameData): void {
  for (const taskForce of state.taskForces) {
    const all = taskForce.shipIds.length > 0 && taskForce.shipIds.every(id => isSubmarine(data, id))
    if (all) taskForce.submerged ??= false
    else {
      delete taskForce.submerged
      delete taskForce.patrol
    }
  }
}

/** A submerged force's speed over the ground: what its slowest boat's battery gives. */
export function submergedKnots(data: GameData, taskForce: TaskForce): number {
  let knots = Infinity
  for (const id of taskForce.shipIds) knots = Math.min(knots, classOf(data, id)?.submerged?.atKnots ?? 3)
  return Math.min(knots, taskForce.speedKnots)
}

/** Whether the staff runs a side's submarine patrols: the other side's always, the player's unless they have taken them. */
export function staffRunsSubmarines(state: SimState, side: Side): boolean {
  return state.human !== side || state.staff.submarines
}

/** The chance one escort's hunt kills a boat that has just attacked, by whose escort and when: sonar, weapons and practice. */
function huntKills(side: Side, time: number): number {
  if (side === 'japan') return time < timeOfDate('1943-06-01') ? 0.015 : time < timeOfDate('1944-06-01') ? 0.025 : 0.04
  return time < timeOfDate('1942-10-01') ? 0.03 : time < timeOfDate('1943-10-01') ? 0.06 : 0.12
}

/** The torpedoes a boat has in her tubes, and fires `count` of them, loading again from her reloads. */
function fire(ship: ShipState, shipClass: NonNullable<ReturnType<typeof classOf>>, count: number): number {
  const tubes = tubesOf(ship, shipClass)
  const reloads = ship.reloads as number[]
  let fired = 0
  for (let group = 0; group < tubes.length && fired < count; group++) {
    const from = Math.min(tubes[group] as number, count - fired)
    tubes[group] = (tubes[group] as number) - from
    fired += from
    const loaded = Math.min(from, reloads[group] ?? 0)
    tubes[group] = (tubes[group] as number) + loaded
    reloads[group] = (reloads[group] ?? 0) - loaded
  }
  return fired
}

const torpedoesLeft = (ship: ShipState, shipClass: NonNullable<ReturnType<typeof classOf>>): number => tubesOf(ship, shipClass).reduce((sum, count) => sum + count, 0)

const TYPE_NAMES: Partial<Record<ShipType, string>> = {
  cargoShip: 'cargo ship',
  escortCarrier: 'carrier',
  fleetCarrier: 'carrier',
  heavyCruiser: 'cruiser',
  lightCarrier: 'carrier',
  lightCruiser: 'cruiser',
  oiler: 'tanker',
  seaplaneCarrier: 'seaplane carrier',
  seaplaneTender: 'tender',
}

/** What the submarine war's log is told of (`scripts/submarineWatch.ts`). One per line, in name order. */
export type SubmarineEvent =
  | { kind: 'approach'; boats: TaskForce; target: TaskForce; nmi: number; knots: number; screen: number; night: boolean; reaches: boolean; chance: number; in: boolean }
  | { kind: 'attack'; boats: TaskForce; target: TaskForce; boat: ShipState; ship: ShipState; type: ShipType; knots: number; night: boolean; fired: number; hits: number; duds: number }
  | { kind: 'lost'; boats: TaskForce; target: TaskForce; boat: ShipState; hunters: number }

/** Set by a script to follow the submarine war. It is only told: a war is the same with it on or off. */
export const submarineLog: { on?: (event: SubmarineEvent) => void } = {}

const CARRIERS: ReadonlySet<ShipType> = new Set(['escortCarrier', 'fleetCarrier', 'lightCarrier'])

/** Where a force will be, each step from now, as long as it is at sea: along its route, or on the course it is steering. */
function wayOf(state: SimState, world: World, target: TaskForce, knots: number, steps: number): Position[] {
  const way = [target.position]
  const stepNmi = (knots * STEP_SECONDS) / 3600
  const off = target.intoWind ?? target.keepingClear
  const route = off ? [] : [...target.route]
  let at = target.position
  while (way.length <= steps) {
    if (stepNmi === 0) {
      way.push(at)
      continue
    }
    if (off) {
      at = destination(at, off.heading, stepNmi)
      way.push(at)
      continue
    }
    let left = stepNmi
    while (route[0] && left > 0) {
      const nmi = distanceNmi(at, route[0])
      if (nmi > left) {
        at = interpolate(at, route[0], left / nmi)
        left = 0
      } else {
        at = route.shift() as Position
        left -= nmi
      }
    }
    // Its journey ends in port, where she can't follow, or it lies where it ends.
    if (route.length === 0 && state.bases.some(base => base.side === target.side && distanceNmi(world.data.bases[base.id]?.position ?? target.position, at) <= ALONGSIDE_NMI)) break
    way.push(at)
  }
  return way
}

/** What a boat makes of a force that comes by her in the next hour: how near it was as she found it, and whether she can get to it. */
interface Finding {
  nmi: number
  knots: number
  screen: number
  reaches: boolean
}

/**
 * Whether a boat finds a force in the next hour, and if so whether she can get within range of it from where she is.
 * By day on her station or near the enemy's bases she is under water and puts up a periscope now and then; with a
 * carrier's aircraft over the force she keeps deep, and has only what she hears. On the surface her lookouts see it.
 * She can get to it if it comes at any time within range of where she could be by then: one faster than she is only
 * where it comes nearly over her.
 */
function finds(state: SimState, world: World, boats: TaskForce, boat: ShipState, target: TaskForce, night: boolean): Finding | undefined {
  const data = world.data
  const shipClass = classOf(data, boat.id)
  // What it is making, not what is ordered: one lying dead or stopped for oil is a target that doesn't move.
  const knots = speedMade(state, data, target)
  if (!shipClass || distanceNmi(target.position, boats.position) > LOOKS_WITHIN_NMI + knots || inPort(state, world, target)) return undefined
  const index = shipsById(state)
  const types = target.shipIds.flatMap(id => (index.get(id)?.sunk ? [] : classOf(data, id)?.type ?? []))
  const screen = types.filter(type => type === 'destroyer' || type === 'escort').length
  const carriers = types.some(type => CARRIERS.has(type))
  const overhead = !night && carriers && state.squadrons.some(squadron => 'shipId' in squadron.home && squadron.strength > 0 && target.shipIds.includes(squadron.home.shipId))
  const down = !night && (overhead || staysDownByDay(state, data, boats))
  const light = lightAt(state.time, boats.position)
  const weather = weatherAt(state.seed, state.time, boats.position)
  const seen = Math.max(0, ...types.map(type => {
    const masts = sightingRanges(down ? PERISCOPE_M : lookoutHeightM('submarine'), boats.side, type, light, weather).detected
    return night || !SMOKES.has(type) ? masts : Math.min(weather.visibilityNmi, masts + SMOKE_NMI)
  }))
  const hourSteps = 3600 / STEP_SECONDS
  const looks = PERISCOPE_EVERY_SECONDS / STEP_SECONDS
  const firstLook = Math.floor(nextRandom(state.random, state.seed, 'submarine') * looks)
  const way = wayOf(state, world, target, knots, hourSteps * (1 + CLOSING_HOURS))
  // She works her station to and fro as she looks, and that brings her on more of what is slow than of what is fast.
  const course = nextRandom(state.random, state.seed, 'submarine') * 360
  const patrols = boats.patrol?.onStation ? (down ? (shipClass.submerged?.atKnots ?? 3) : shipClass.fuel.atKnots) : 0
  const from = (step: number): Position => (patrols === 0 ? boats.position : destination(boats.position, course, (patrols * step * STEP_SECONDS) / 3600))
  let found: number | undefined
  for (let step = 0; step < hourSteps && step < way.length && found === undefined; step++) {
    const nmi = distanceNmi(way[step] as Position, from(step))
    if ((down && nmi <= HEARS_NMI) || (nmi <= seen && (!down || (!overhead && step % looks === firstLook)))) found = step
  }
  if (found === undefined) return undefined
  const her = from(found)
  const open = !carriers && screen < RINGED_BY
  const closing = open && !down ? shipClass.machinery.maxSpeedKnots : (shipClass.submerged?.maxSpeedKnots ?? 8) * CLOSES_AT
  const reaches = (open && shipClass.machinery.maxSpeedKnots >= FOLLOWS_AT * knots) || way.slice(found).some((at, step) => distanceNmi(at, her) - (closing * step * STEP_SECONDS) / 3600 <= FIRES_WITHIN_NMI)
  return { nmi: distanceNmi(way[found] as Position, her), knots, screen, reaches }
}

/** The hunt for a boat a force has found: each escort has its chance at her, and a flotilla of small craft in company counts as one more. */
function hunt(state: SimState, world: World, boats: TaskForce, boat: ShipState, target: TaskForce): void {
  const data = world.data
  const index = shipsById(state)
  let hunters = 0
  for (const id of target.shipIds) {
    const ship = index.get(id)
    const type = classOf(data, id)?.type
    if (ship && !ship.sunk && (type === 'destroyer' || type === 'escort')) hunters++
  }
  for (const flotilla of state.flotillas) if (flotilla.taskForceId === target.id && flotilla.count > 0 && data.craft[flotilla.craft]?.depthCharges !== undefined) hunters++
  const escapes = (1 - huntKills(target.side, state.time)) ** hunters
  if (hunters === 0 || nextRandom(state.random, state.seed, 'submarine') <= escapes) return
  sinkShip({ state, world }, boat, 'Depth charged')
  submarineLog.on?.({ kind: 'lost', boats, target, boat, hunters })
  // Her own side learns only that she does not come back.
  const told = state.messages.findLast(message => message.kind === 'shipSunk' && message.shipId === boat.id)
  if (told) {
    told.kind = 'submarineLost'
    delete told.detail
  }
  // Told already as she sank where they held a contact on her.
  if (!boat.sunk?.seen) claim(state, world, target.side, boat, { by: 'ships', grounds: 'seen', position: target.position }, undefined, `${target.name}'s escorts: a submarine`)
}

/** One boat's attack on a force she has found. */
function attack(state: SimState, world: World, boats: TaskForce, boat: ShipState, target: TaskForce, { nmi, knots: targetKnots, screen, reaches }: Finding, night: boolean): void {
  const data = world.data
  const index = shipsById(state)
  const shipClass = classOf(data, boat.id)
  const tubes = shipClass?.torpedoes[0]
  const torpedo = tubes && data.torpedoes[tubes.torpedo]
  if (!shipClass || !torpedo || torpedoesLeft(boat, shipClass) === 0) return
  const roll = (): number => nextRandom(state.random, state.seed, 'submarine')
  // A force a boat has lately fired on is alert: zigzagging, its screen hunting.
  const alert = target.submarineAlert !== undefined && state.time - target.submarineAlert < AFTER_ATTACK_SECONDS ? ALERT_SHARE : 1
  // Each destroyer or escort of its screen is one more she must get past.
  const approach = reaches ? alert / (1 + SCREEN_EACH * screen) : 0
  const gotIn = roll() <= approach
  submarineLog.on?.({ kind: 'approach', boats, target, nmi, knots: targetKnots, screen, night, reaches, chance: approach, in: gotIn })
  if (!gotIn) {
    // A force under way that she could not get in on has gone by: she is left astern of it.
    if (targetKnots >= PASSES_ABOVE_KNOTS) boats.passedBy = { taskForceId: target.id, time: state.time }
    if (reaches && screen > 0 && roll() < FOUND_OUT) hunt(state, world, boats, boat, target)
    return
  }
  const wants = boats.patrol?.targets ?? (boat.side === 'japan' ? 'warships' : 'merchants')
  let best: { ship: ShipState; type: ShipType; worth: number } | undefined
  for (const id of target.shipIds) {
    const ship = index.get(id)
    const type = classOf(data, id)?.type
    if (!ship || ship.sunk || !type) continue
    const worth = (wants === 'merchants' && MERCHANT_TYPES.has(type) ? 4 : WARSHIP_VALUE[type]) * (0.5 + roll())
    if (!best || worth > best.worth) best = { ship, type, worth }
  }
  if (!best) return
  const fired = fire(boat, shipClass, WARSHIP_VALUE[best.type] >= 2 ? 6 : 3)
  if (fired === 0) return
  const works = reliability(torpedo, state.time)
  // Her torpedoes hit about one time in three against a target lying still, fewer the faster it is and at night; but a
  // spread fired on a wrong speed or course goes wide as one, and one fired on the right ones hits the more.
  const solved = Math.max(LEAST_TRUE, 1 - WIDE_PER_KNOT * targetKnots)
  const chance = roll() < solved ? (0.32 * Math.max(0.3, 1 - targetKnots / 50) * (night ? 0.8 : 1)) / solved : 0
  let hits = 0
  let duds = 0
  for (let each = 0; each < fired; each++) {
    if (roll() > chance) continue
    if (roll() > works) {
      duds++
      continue
    }
    hits++
    applyTorpedoHit({ state, world }, best.ship, { along: 0.1 + 0.8 * roll(), from: roll() < 0.5 ? 'port' : 'starboard', warheadKg: tntKg(torpedo) })
  }
  submarineLog.on?.({ kind: 'attack', boats, target, boat, ship: best.ship, type: best.type, knots: targetKnots, night, fired, hits, duds })
  const what = TYPE_NAMES[best.type] ?? best.type
  const name = shipRecord(data, best.ship.id)?.name ?? `a ${what}`
  const claimed = hits === 0 ? (duds > 0 ? 'torpedoes heard to hit and fail' : 'no hits') : hits === 1 ? 'one hit' : `${hits} hits`
  tell(state, { side: boat.side, kind: 'submarineAttack', shipId: boat.id, taskForceId: boats.id, taskForceName: boats.name, position: { ...boats.position }, detail: `fired ${fired} torpedoes at a ${what}: ${claimed}.` })
  tell(state, {
    side: target.side,
    kind: 'submarineAttacked',
    taskForceId: target.id,
    taskForceName: target.name,
    position: { ...target.position },
    detail: hits > 0 ? `${name} torpedoed${hits > 1 ? ` ${hits} times` : ''}.` : duds > 0 ? `a torpedo struck ${name} and failed to explode.` : 'torpedo tracks sighted, and no ship hit.',
  })
  // Seen to go down, by the boat that hit her.
  const seen = best.ship.sunk?.seen && state.estimates[boat.side].claims.findLast(each => each.time === state.time)
  if (seen) seen.by = 'submarine'
  claimOnHits(state, world, boat.side, best.ship, 'submarine', { torpedoes: hits, bombs: 0 }, target.position)
  boats.attackedAt = state.time
  boats.submerged = true
  target.submarineAlert = state.time
  hunt(state, world, boats, boat, target)
}

/** Whether a submarine force keeps under by day where it is: on its station, or within reach of an enemy base's aircraft. */
function staysDownByDay(state: SimState, data: GameData, boats: TaskForce): boolean {
  return boats.patrol?.onStation === true || state.bases.some(base => {
    const record = data.bases[base.id]
    return base.side !== boats.side && record !== undefined && Math.abs(record.position.lat - boats.position.lat) < 6 && distanceNmi(record.position, boats.position) <= DIVE_NEAR_BASE_NMI
  })
}

/** Has a submarine force that keeps under by day where it is go under now, where it is day: as a war opens. */
export function openSubmerged(state: SimState, data: GameData, boats: TaskForce): void {
  if (lightAt(state.time, boats.position).daylight >= 0.5 && staysDownByDay(state, data, boats)) boats.submerged = true
}

/** Once an hour: each submarine force dives or surfaces, charges or drains, and attacks what is in its reach. */
export function hourOfSubmarines(state: SimState, world: World): void {
  const data = world.data
  markSubmarines(state, data)
  const boatsOf = state.taskForces.filter(taskForce => taskForce.submerged !== undefined)
  if (boatsOf.length === 0) return
  const index = shipsById(state)
  const engaged = new Set(state.engagements.flatMap(engagement => engagement.taskForceIds))
  for (const boats of boatsOf) {
    const enemies = state.taskForces.filter(other => other.side !== boats.side && other.submerged === undefined && Math.abs(other.position.lat - boats.position.lat) < 1 && distanceNmi(other.position, boats.position) <= NEAR_NMI)
    const night = lightAt(state.time, boats.position).daylight < 0.5
    const held = boats.attackedAt !== undefined && state.time - boats.attackedAt < AFTER_ATTACK_SECONDS
    let flat = false
    for (const id of boats.shipIds) {
      const ship = index.get(id)
      const under = classOf(data, id)?.submerged
      if (!ship) continue
      ship.battery ??= 1
      if (boats.submerged) ship.battery = Math.max(0, ship.battery - (under ? under.atKnots / under.enduranceNmi : 1 / 24))
      else ship.battery = Math.min(1, ship.battery + 1 / CHARGE_HOURS)
      if (ship.battery <= 0.05) flat = true
    }
    const wantsDown = held || enemies.some(other => distanceNmi(other.position, boats.position) <= DIVE_NEAR_FORCE_NMI) || (!night && staysDownByDay(state, data, boats))
    boats.submerged = wantsDown && !flat
    if (held || enemies.length === 0) continue
    const near = enemies.filter(other => !engaged.has(other.id)).sort((a, b) => distanceNmi(a.position, boats.position) - distanceNmi(b.position, boats.position))
    for (const id of [...boats.shipIds]) {
      const boat = index.get(id)
      if (!boat || boat.sunk) continue
      const passed = boats.passedBy && state.time - boats.passedBy.time < AFTER_ATTACK_SECONDS ? boats.passedBy.taskForceId : undefined
      for (const target of near) {
        if (target.id === passed || target.shipIds.length === 0) continue
        const found = finds(state, world, boats, boat, target, night)
        if (!found) continue
        attack(state, world, boats, boat, target, found, night)
        break
      }
    }
  }
}

/**
 * Sends a force back to its patrol's home port or, that being the enemy's or out of reach by sea, to the nearest port
 * of its side's that isn't under attack and can be reached. With none to go to it lies where it is, still bound home,
 * and looks for one again each hour (`hourOfPatrols`).
 */
function comeHome(state: SimState, world: World, boats: TaskForce): void {
  const patrol = boats.patrol
  if (!patrol) return
  delete patrol.onStation
  patrol.back = true
  const ports = state.bases
    .flatMap(base => {
      const record = world.data.bases[base.id]
      if (base.side !== boats.side || !record) return []
      const home = base.id === patrol.home
      return home || (record.port !== 'anchorage' && !foughtFor(base)) ? [{ id: base.id, at: record.position, nmi: home ? -1 : distanceNmi(boats.position, record.position) }] : []
    })
    .sort((a, b) => a.nmi - b.nmi)
  boats.route = []
  const port = ports.find(({ at }) => distanceNmi(boats.position, at) <= ALONGSIDE_NMI || sailTo(world, boats, at))
  if (!port) return
  patrol.home = port.id
  // At the speed she was sent out at if her fuel will do it, and otherwise at the fastest it will.
  const nmi = (toGo(boats)?.nmi ?? 0) * HOME_MARGIN
  if (!canMake(state, world.data, boats, nmi, boats.speedKnots)) {
    const economical = Math.min(...boats.shipIds.map(id => classOf(world.data, id)?.fuel.atKnots ?? boats.speedKnots))
    boats.speedKnots = Math.min(boats.speedKnots, fastestToMake(state, world.data, boats, nmi) ?? economical)
  }
}

/** Once an hour: patrols reach their stations, keep them, and come home when their time, fuel or torpedoes are spent. */
export function hourOfPatrols(state: SimState, world: World): void {
  const data = world.data
  const index = shipsById(state)
  for (const boats of [...state.taskForces]) {
    const patrol = boats.patrol
    if (!patrol || boats.submerged === undefined) continue
    if (patrol.back) {
      const base = state.bases.find(candidate => candidate.id === patrol.home && candidate.side === boats.side)
      const record = base && data.bases[base.id]
      if (!base || !record) comeHome(state, world, boats)
      else if (distanceNmi(boats.position, record.position) <= ALONGSIDE_NMI) enterPort(state, world, boats, base)
      else if (boats.route.length === 0 && !boats.outOfFuel && !sailTo(world, boats, record.position)) comeHome(state, world, boats)
      continue
    }
    if (!patrol.onStation) {
      if (distanceNmi(boats.position, patrol.centre) > patrol.radiusNmi) {
        if (boats.route.length === 0 && !boats.outOfFuel && !sailTo(world, boats, patrol.centre)) delete boats.patrol
        continue
      }
      patrol.onStation = true
      patrol.until = patrol.leaves ?? state.time + ON_STATION_SECONDS
      boats.route = []
      const first = boats.shipIds[0]
      tell(state, { side: boats.side, kind: 'submarineOnStation', taskForceId: boats.id, taskForceName: boats.name, position: { ...boats.position }, ...(first !== undefined && { shipId: first }) })
    }
    if (!boats.staff || patrol.home === undefined) continue
    const homeAt = data.bases[patrol.home]?.position
    const wayHome = homeAt ? distanceNmi(boats.position, homeAt) * WAY_ROUND : 0
    const spent = boats.shipIds.every(id => {
      const ship = index.get(id)
      const shipClass = classOf(data, id)
      return !ship || !shipClass || torpedoesLeft(ship, shipClass) === 0 || rangeNmi(shipClass, ship.fuelTons, shipClass.fuel.atKnots) < wayHome + shipClass.fuel.enduranceNmi * IN_HAND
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
    patrol.centre = { ...then.centre }
    if (then.leaves !== undefined) patrol.leaves = then.leaves
  }
}

/** Once a day each side's staff sails the boats lying ready in its ports for the stations least watched. */
export function dayOfPatrols(state: SimState, world: World): void {
  const data = world.data
  for (const side of ['allies', 'japan'] as const) {
    if (!staffRunsSubmarines(state, side)) continue
    const watched = new Map<string, number>()
    for (const taskForce of state.taskForces) {
      if (taskForce.side !== side || !taskForce.patrol || taskForce.patrol.back) continue
      const area = PATROL_AREAS[side].find(each => each.centre.lat === taskForce.patrol?.centre.lat && each.centre.lon === taskForce.patrol.centre.lon)
      if (area) watched.set(area.name, (watched.get(area.name) ?? 0) + 1)
    }
    let sailed = 0
    // A station no boat can get to from a port is not tried from it again that day.
    const noWay = new Set<string>()
    for (const ship of state.ships) {
      if (sailed >= PATROLS_A_DAY) break
      if (ship.side !== side || ship.base === undefined || ship.laidUp || ship.sunk || ship.elsewhere || ship.withdraw || ship.damage) continue
      const shipClass = classOf(data, ship.id)
      const record = data.bases[ship.base]
      if (shipClass?.type !== 'submarine' || !record || ship.fuelTons < shipClass.fuel.tons * 0.9 || torpedoesLeft(ship, shipClass) === 0) continue
      const base = state.bases.find(candidate => candidate.id === ship.base)
      if (!base || foughtFor(base)) continue
      const home = ship.base
      let best: { area: PatrolArea; score: number } | undefined
      for (const area of PATROL_AREAS[side]) {
        const nmi = distanceNmi(record.position, area.centre)
        if (nmi > shipClass.fuel.enduranceNmi * STATION_WITHIN || noWay.has(`${home}|${area.name}`)) continue
        const score = (watched.get(area.name) ?? 0) * 4000 + nmi
        if (!best || score < best.score) best = { area, score }
      }
      if (!best) continue
      const name = shipRecord(data, ship.id)?.name ?? 'Submarine'
      const boats = formTaskForce(state, world, side, home, [ship], `${name}, ${best.area.name}`)
      if (typeof boats === 'string') continue
      boats.submerged = false
      boats.staff = true
      boats.speedKnots = Math.min(boats.speedKnots, shipClass.fuel.atKnots + 2)
      boats.patrol = { centre: { ...best.area.centre }, radiusNmi: PATROL_RADIUS_NMI, targets: side === 'japan' ? 'warships' : 'merchants', home }
      if (!sailTo(world, boats, best.area.centre)) {
        const lying = state.bases.find(candidate => candidate.id === home)
        if (lying) enterPort(state, world, boats, lying)
        noWay.add(`${home}|${best.area.name}`)
        continue
      }
      watched.set(best.area.name, (watched.get(best.area.name) ?? 0) + 1)
      sailed++
    }
  }
}
