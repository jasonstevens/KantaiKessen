import { DOWN_SECONDS } from '../combat/submarine.ts'
import { caughtUp } from './antiSubmarine.ts'
import { shipRecord } from '../data/ships.ts'
import { applyBombHit, applyNearMiss, applyTorpedoHit, condition, modelOf, torpedoAlong } from '../combat/damage.ts'
import { rangeYards } from '../combat/kinematics.ts'
import { reliability, tntKg } from '../combat/torpedo.ts'
import type { Aircraft, ShipClass, ShipType } from '../data/schema.ts'
import { stations } from '../combat/formation.ts'
import { fieldUsed, merchantsSeen, raidStruck, raidedFrom } from '../ai/estimate.ts'
import { worthAshore } from '../ai/risk.ts'
import { type CrashReport, crashReport, crashSection, runCrash } from './crash.ts'
import type { RaidReport, StrikeReport } from '../detect/afterAction.ts'
import { attackedFromAir, claimFromAir, claimedWorth, hitsClaimedText, madeOut } from '../detect/claims.ts'
import { tell } from '../detect/messages.ts'
import { crowding, runwaysOf } from '../land/fields.ts'
import { fireOn, flakAt, shellGuns } from '../land/guns.ts'
import { hitLocks } from '../logistics/canal.ts'
import { classOf } from '../logistics/fuel.ts'
import { merchantsLying } from '../logistics/turning.ts'
import type { ShipState, SimState, World } from '../state.ts'
import { objectiveWeight, objectivesOfShip } from '../unit/admiral.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { type Weather, weatherAt } from '../world/weather.ts'
import { speedMade } from './advance.ts'
import { dropBombs, dropTorpedoes } from './drop.ts'
import { type Flak, HEAVY_CALIBRE_MM, gunFlak, heavyFlak, servedBy } from './flak.ts'
import { practiceFor } from './practice.ts'
import { readinessOf } from './readiness.ts'
import { TURNS_ASIDE } from './special.ts'
import { EXPERIENCE_FACTOR, chance, comeBack, flightCount, homeFields, homeKey, isAirborne, lose, partsOf, roll, sawAction, squadronOf } from './squadrons.ts'
import { type Level, LOW_FT, climbOf, commit, freeFighters, levelsOf, lowFighters, moveOn, reach, seesLevel, stationOf, weaponOf } from './height.ts'
import { directed, heightKnown, watcherOver } from './direction.ts'
import type { AttackKind, AttackSection, Flight, MetLevel, SectionRun, StrikeMeeting } from './types.ts'
import { type BaseTarget, burnStores, shellTroops } from '../land/targets.ts'

/** A fighter patrol meets a raid on what it covers within this far of it. */
export const CAP_COVER_NMI = 25
/** A strike begins its attack this close to the ships it has found. */
export const ATTACK_NMI = 3

/**
 * When each kind of attack strikes, from the moment the strike reaches the force, and how far apart its sections go
 * in, in seconds: the moment a section's bombs fall on her or its torpedoes reach her, when its run is worked out.
 * Judgement from the recorded attacks of 1942 (from memory, UNSURE): at Midway the three dive bomber squadrons came
 * down on Kaga, Akagi and Soryu in about five minutes, a squadron of seventeen in three or four; Hiryu's torpedo
 * bombers split to come at Yorktown from both bows and went in over about three minutes. Dive bombers need a minute
 * or two to reach the point where they tip over from height; torpedo bombers longer, letting down and splitting to
 * the bows; level bombers make one run in formation.
 */
export const RELEASE: Record<AttackKind, { first: number; apart: number }> = {
  // "Planes commenced individual attacks" (COMINCH P-009, chapter V); the times are judgement.
  crash: { first: 90, apart: 15 },
  dive: { first: 120, apart: 30 },
  level: { first: 150, apart: 15 },
  // A raid's fighters with nothing to fight go down on the field once the bombers have begun (judgement, UNSURE).
  strafe: { first: 200, apart: 20 },
  torpedo: { first: 180, apart: 40 },
}

/** The share of the fighters sent that reach a raid found by radar or sighted in time; and of a patrol that meet one it was not shown, or that went by it. */
const WARNED_SHARE = 1
/**
 * Of fighters sent up on the plot's word to a height they can't see from their station, the share that find it before the
 * bombs: 11 of the 38 whose fights were gone into after Eastern Solomons (`doc/simulation/carrier-battles-record.md`).
 */
const PLOTTED_SHARE = 0.3
export const SURPRISED_SHARE = 0.4
/** A gate or a lock's wall is a small target: the share of the bombers bombing well that hit one. */
const LOCK_HITS_PER_BOMBER = 0.15

/** How easily a type is shot down: less with armour and self-sealing tanks. */
function fragility(aircraft: Aircraft): number {
  return (aircraft.armour ? 0.8 : 1.1) * (aircraft.selfSealingTanks ? 0.75 : 1.15)
}

interface Group {
  flight: Flight
  indices: number[]
  count: number
  rating: number
  fragility: number
  gunners: number
}

/** Some of a flight's aircraft as one body. */
function group(state: SimState, world: World, flight: Flight, which: (part: ReturnType<typeof partsOf>[number]) => boolean): Group {
  const parts = partsOf(state, world, flight).filter(which)
  let count = 0
  let rating = 0
  let fragile = 0
  let gunners = 0
  for (const part of parts) {
    count += part.count
    rating += part.count * part.aircraft.airCombat * EXPERIENCE_FACTOR[part.squadron.experience]
    fragile += part.count * fragility(part.aircraft)
    gunners += part.count * part.aircraft.flexibleGuns
  }
  return { flight, indices: parts.map(part => part.index), count, rating: count > 0 ? rating / count : 0, fragility: count > 0 ? fragile / count : 1, gunners: count > 0 ? gunners / count : 0 }
}

/** A patrol as one body: every aircraft of it fights, dive bombers too. */
const patrolGroup = (state: SimState, world: World, patrol: Flight): Group => group(state, world, patrol, () => true)

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))

export interface Interception {
  /** Fighters of the patrol that got into the raid. */
  engaged: number
  raidLost: number
  patrolLost: number
  levels: MetLevel[]
}

/** A raid's escorts not yet taken up at each height, in one meeting: two of them hold off two or three fighters, and not as many again from every patrol. */
type Screen = Map<AttackKind, number>

/** Fighters get into one height of a raid: its escorts hold off what they can, and the rest get among its bombers. */
function fight(state: SimState, world: World, raid: Flight, patrol: Flight, kind: AttackKind, engaged: number, result: Interception, screen: Screen): boolean {
  const level = levelsOf(state, world, raid).find(each => each.kind === kind)
  const fighters = patrolGroup(state, world, patrol)
  if (!level || engaged <= 0 || fighters.rating <= 0) return false
  result.engaged += engaged
  for (const flight of [raid, patrol]) for (const part of partsOf(state, world, flight)) sawAction(state, part.squadron)
  const escorts = group(state, world, raid, part => part.aircraft.role === 'fighter' && !part.special)
  const edge = level.escorts > 0 ? clamp(fighters.rating / Math.max(0.5, escorts.rating), 0.4, 2.5) : 2.5
  const screening = Math.min(level.escorts, screen.get(kind) ?? level.escorts)
  const pairs = Math.min(engaged, screening)
  const swing = (): number => 0.5 + roll(state)
  result.raidLost += lose(state, raid, escorts.indices, chance(state, pairs * 0.15 * edge * escorts.fragility * swing()))
  result.patrolLost += lose(state, patrol, fighters.indices, chance(state, pairs * 0.15 * (1 / edge) * fighters.fragility * swing()))
  // How many one of them holds off.
  const each = clamp(1 / edge, 0.5, 1.5)
  const free = Math.max(0, engaged - Math.round(screening * each))
  screen.set(kind, Math.max(0, screening - (engaged - free) / each))
  const bombers = group(state, world, raid, part => level.parts.includes(part.index))
  if (free <= 0 || bombers.count <= 0) return false
  result.raidLost += lose(state, raid, bombers.indices, chance(state, free * 0.4 * (fighters.rating / 7) * bombers.fragility * swing()))
  result.patrolLost += lose(state, patrol, fighters.indices, chance(state, free * 0.012 * bombers.gunners * fighters.fragility * swing()))
  return true
}

/** The raids besides this one coming in on a place that a patrol knows of and has not met: all on the plot for one directed, those it or the ships see for one that isn't. */
function otherRaids(state: SimState, world: World, raid: Flight, over: Position, stationFt: number, plotted: boolean): number {
  let aircraft = 0
  for (const flight of state.flights) {
    if (flight === raid || flight.side !== raid.side || !flight.armed || flight.met || flight.detected === undefined || (flight.mission !== 'strike' && flight.mission !== 'baseAttack') || !isAirborne(flight) || distanceNmi(flight.position, over) > CAP_COVER_NMI) continue
    if (plotted || levelsOf(state, world, flight).some(level => level.altitudeFt <= LOW_FT || seesLevel(stationFt, level.altitudeFt))) aircraft += flightCount(flight)
  }
  return aircraft
}

/**
 * The fighters over a place meet a raid on it, height by height (`doc/simulation/air.md`, "Height"). A level a patrol
 * sees it meets on the way in, as many as can climb to it; a low one it doesn't, over the ships that do; a high one it
 * doesn't see goes by, to be met in retirement (`meetRetiring`).
 *
 * A patrol a director sends goes by the plot: it is shared among the raids on it, and only those sent are committed.
 * One that nobody directs goes for what it is shown, the low raid the ships are firing at first, with all it has.
 */
export function intercept(state: SimState, world: World, raid: Flight, patrols: Flight[], over: Position = raid.position): Interception {
  const result: Interception = { engaged: 0, raidLost: 0, patrolLost: 0, levels: levelsOf(state, world, raid).map(level => ({ altitudeFt: level.altitudeFt, kind: level.kind, seen: false, engaged: 0, when: 'retiring', harried: false })) }
  const warned = raid.detected !== undefined
  const watcher = watcherOver(state, world, raid.side === 'allies' ? 'japan' : 'allies', over)
  const toGo = warned ? (Math.max(0, distanceNmi(raid.position, over) - ATTACK_NMI) / Math.max(1, raid.knots)) * 3600 : 0
  const lastDrop = state.time + toGo + lastRelease(state, world, raid)
  const screen: Screen = new Map()
  for (const patrol of patrols) {
    const station = stationOf(state, world, patrol)
    const sent = directed(state, world, watcher, patrol)
    const levels = levelsOf(state, world, raid)
    const known = warned && heightKnown(state, world, watcher, patrol)
    const seen = warned ? levels.filter(level => known || seesLevel(station, level.altitudeFt)) : []
    const low = levels.filter(level => !seen.includes(level) && (level.altitudeFt <= LOW_FT || (!warned && seesLevel(station, level.altitudeFt))))
    if (seen.length + low.length === 0) continue
    const aircraft = flightCount(raid)
    const share = aircraft / (aircraft + otherRaids(state, world, raid, over, station, sent))
    const free = Math.round(freeFighters(state, patrol) * share)
    // Those down among an earlier low raid when this one comes in as low go on to it.
    let again = levels.some(level => level.altitudeFt <= LOW_FT) ? Math.round(lowFighters(state, world, patrol, state.time + toGo) * share) : 0
    if (free + again <= 0) continue
    // Nobody directs them: all that were warned go for the lowest, which the ships show them.
    const drawn = !sent && warned && levels.some(level => level.altitudeFt <= LOW_FT)
    const going = drawn ? levels.filter(level => level.altitudeFt <= LOW_FT) : seen
    const climb = climbOf(state, world, patrol)
    let left = free
    let moved = 0
    let deepest: { count: number; altitudeFt: number } | undefined
    const goFor = (level: Level, count: number, engaged: number, when: 'approach' | 'over'): void => {
      const entry = result.levels.find(each => each.kind === level.kind)
      if (count <= 0 || !entry) return
      left -= count
      const before = result.engaged
      const among = fight(state, world, raid, patrol, level.kind, engaged, result, screen)
      const met = result.engaged - before
      if (met > 0) {
        entry.engaged += met
        entry.harried ||= among
        if (entry.when === 'retiring' || when === 'approach') entry.when = when
      }
      if (sent) commit(state, world, patrol, raid, count, level.altitudeFt, lastDrop)
      if (!deepest || count > deepest.count) deepest = { count, altitudeFt: level.altitudeFt }
    }
    /** Of the low ones, those that go for a level: all of them for a low one. */
    const stayLow = (level: Level): number => {
      if (level.altitudeFt > LOW_FT || again <= 0) return 0
      const count = again
      again = 0
      left += count
      moved += count
      moveOn(state, world, patrol, state.time + toGo, count)
      return count
    }
    let total = going.reduce((sum, level) => sum + level.bombers + level.escorts, 0)
    for (const level of going) {
      const size = level.bombers + level.escorts
      const count = Math.min(left, chance(state, total > 0 ? (left * size) / total : 0))
      total -= size
      const entry = result.levels.find(each => each.kind === level.kind)
      if (entry && seen.includes(level)) entry.seen = true
      const already = stayLow(level)
      goFor(level, count + already, already + chance(state, count * (known && !seesLevel(station, level.altitudeFt) ? PLOTTED_SHARE : WARNED_SHARE) * reach(climb, (toGo + RELEASE[level.kind].first) / 60, station, level.altitudeFt)), 'approach')
    }
    for (const level of low) {
      if (going.includes(level)) continue
      const count = Math.min(left, chance(state, (left * SURPRISED_SHARE) / low.length))
      const already = stayLow(level)
      goFor(level, count + already, count + already, 'over')
    }
    // Undirected, the rest have gone after it too, whether or not they got into the fight.
    if (!sent && deepest) commit(state, world, patrol, raid, free + moved, deepest.altitudeFt, lastDrop)
  }
  return result
}

/** When the last section of a raid will have dropped, in seconds from when it reaches its target. */
function lastRelease(state: SimState, world: World, raid: Flight): number {
  let last = 0
  for (const part of partsOf(state, world, raid)) {
    if ((part.aircraft.role === 'fighter' && !part.special) || part.count <= 0) continue
    const { first, apart } = RELEASE[weaponOf(world, part.aircraft, raid.mission === 'baseAttack', part).kind]
    last = Math.max(last, first + (Math.ceil(part.count / (part.special ? 1 : 3)) - 1) * apart)
  }
  return last
}

/** A raid's high bombers that no one met on the way in are met on the way out, their bombs gone, by the fighters not away after another raid. */
export function meetRetiring(state: SimState, world: World, raid: Flight, over: Position): void {
  const met = raid.met
  if (!met) return
  const passed = met.levels.filter(level => level.engaged === 0)
  if (passed.length === 0) return
  const result: Interception = { engaged: 0, raidLost: 0, patrolLost: 0, levels: [] }
  const screen: Screen = new Map()
  for (const patrol of patrolsOver(state, raid.side, over)) {
    for (const level of passed) {
      const engaged = chance(state, (freeFighters(state, patrol, raid.id) * SURPRISED_SHARE) / passed.length)
      const before = result.engaged
      fight(state, world, raid, patrol, level.kind, engaged, result, screen)
      level.engaged += result.engaged - before
    }
  }
  if (result.engaged === 0) return
  if (met.engaged === 0) Object.assign(met, { time: state.time, position: { ...raid.position } })
  met.engaged += result.engaged
  met.raidLost += result.raidLost
  met.patrolLost += result.patrolLost
}

/**
 * A flight that is over a field as it forms up, or comes in to land, or that has come to stand over it, meets the other side's
 * fighters that stand there: they are above it and have it in plain sight.
 */
export function meetOverField(state: SimState, world: World, flight: Flight): void {
  const result: Interception = { engaged: 0, raidLost: 0, patrolLost: 0, levels: [] }
  const screen: Screen = new Map()
  for (const patrol of patrolsOver(state, flight.side, flight.position)) {
    const levels = levelsOf(state, world, flight)
    const free = freeFighters(state, patrol)
    if (free <= 0 || flightCount(flight) <= 0) continue
    // Two to each of them, if there are so many.
    const engaged = Math.min(free, flightCount(flight) * 2)
    const size = levels.reduce((sum, level) => sum + level.bombers + level.escorts, 0)
    for (const level of levels) fight(state, world, flight, patrol, level.kind, chance(state, (engaged * (level.bombers + level.escorts)) / size), result, screen)
    commit(state, world, patrol, flight, engaged, LOW_FT, state.time)
  }
  flight.parts = flight.parts.filter(part => part.count > 0 || flight.parts.every(each => each.count <= 0))
}

/** The fighter patrols of the other side over a place. */
function patrolsOver(state: SimState, side: Side, at: { lat: number; lon: number }): Flight[] {
  return state.flights.filter(flight => flight.side !== side && flight.mission === 'cap' && flight.phase === 'onStation' && distanceNmi(flight.position, at) <= CAP_COVER_NMI)
}

/** A ship's anti-aircraft fire: its heavy guns, which reach aircraft at a height and cover her neighbours, and its light ones. */
export function flakOf(world: World, shipClass: ShipClass, side: Side, time: number): Flak {
  let heavy = 0
  let light = 0
  for (const battery of shipClass.batteries) {
    const gun = world.data.guns[battery.gun]
    if (!gun || !battery.antiAircraft) continue
    const flak = gunFlak(gun, battery.mounts * battery.barrels)
    heavy += flak.heavy
    light += flak.light
  }
  // A main battery that elevates high enough is a heavy anti-aircraft battery too.
  for (const turret of shipClass.main) {
    const gun = world.data.guns[turret.gun]
    if (gun && turret.maxElevationDegrees >= 70 && gun.calibreMm <= 135 && gun.calibreMm >= HEAVY_CALIBRE_MM) heavy += heavyFlak(gun, turret.barrels)
  }
  return servedBy(side === 'japan' ? 'japan' : shipClass.navy, { heavy, light }, time)
}

/** How much a type of ship is worth a bomb, beside the others in sight. */
const TARGET_VALUE: Record<ShipType, number> = {
  armedMerchantCruiser: 1,
  battlecruiser: 5,
  battleship: 5,
  cargoShip: 1,
  destroyer: 0.4,
  escort: 0.3,
  escortCarrier: 6,
  fleetCarrier: 12,
  heavyCruiser: 2,
  lightCarrier: 8,
  lightCruiser: 1.2,
  minelayer: 0.5,
  oiler: 2.5,
  repairShip: 1.5,
  seaplaneCarrier: 3,
  seaplaneTender: 2,
  submarine: 0.6,
  tender: 1.5,
  transport: 2,
}

export interface Target {
  ship: ShipState
  shipClass: ShipClass
  /** Where she is: on her station in her task force, or where she has steered to in action. */
  position: Position
  knots: number
  value: number
  flak: Flak
  /** Of it, for a ship in harbour, the base's guns' share. */
  shore?: Flak
}

export interface AttackResult {
  bombHits: number
  torpedoHits: number
  flakLost: number
  attacked: number
  hit: Map<string, { bombs: number; crashes: number; torpedoes: number }>
}

/** A hit on a carrier wrecks aircraft aboard her: those waiting to go, and those below. */
export function wreckAboard(state: SimState, shipId: string, share: number): void {
  const key = homeKey({ shipId })
  for (const flight of [...state.flights]) {
    if (homeKey(flight.home) !== key || isAirborne(flight) || flight.phase === 'landing' || flight.phase === 'launching') continue
    lose(state, flight, flight.parts.map((_, index) => index), chance(state, flightCount(flight) * share))
  }
  for (const squadron of state.squadrons) {
    if (!('shipId' in squadron.home) || squadron.home.shipId !== shipId) continue
    let out = 0
    for (const flight of state.flights) for (const part of flight.parts) if (part.squadronId === squadron.id) out += part.count
    const gone = Math.min(squadron.strength - out, chance(state, (squadron.strength - out) * share))
    squadron.strength -= gone
    // Their crews were not in them.
    comeBack(squadron, gone)
  }
}

/**
 * A raid's attack broken into its sections of three, squadron by squadron, each with the moment it releases
 * (`releaseAt`, by its kind and its place among its squadron's sections) and the bearing it comes in on.
 * Fighters, and aircraft with nothing to drop, make no runs. Those to be flown into ships go in one by one.
 */
export function planSections(state: SimState, world: World, raid: Flight, stationary: boolean, releaseAt: (kind: AttackKind, nth: number) => { at: number; from: number }): AttackSection[] {
  const sections: AttackSection[] = []
  for (const part of partsOf(state, world, raid)) {
    // Each squadron goes in on its own, alongside the others: its sections follow one another.
    let nth = 0
    const { aircraft, squadron } = part
    if (part.special) {
      sawAction(state, squadron)
      for (; nth < part.count; nth++) sections.push(crashSection(state, world, raid, part.index, aircraft, releaseAt('crash', nth)))
      continue
    }
    if (aircraft.role === 'fighter' || (!aircraft.bombs && !aircraft.torpedo)) continue
    sawAction(state, squadron)
    const { kind } = weaponOf(world, aircraft, stationary, part)
    let left = part.count
    while (left > 0) {
      const count = Math.min(3, left)
      left -= count
      sections.push({ part: part.index, count, kind, ...releaseAt(kind, nth++) })
    }
  }
  return sections
}

/** A squadron's ship is one worth at least this share of the most any there is worth (judgement: with carriers there, the carriers). */
export const COUNTS_SHARE = 0.6
/**
 * The chance a section goes for its squadron's ship; else it takes what it finds. That some went at escorts is
 * recorded (one bomb each on South Dakota and San Juan at Santa Cruz, ten dive bombers on North Carolina at Eastern
 * Solomons); the figure is judgement.
 */
const FOLLOW_SHARE = 0.85

/**
 * What a raid's crews think a ship worth: one of the objectives of the admiral whose carrier flew it counts the more,
 * as she counts the nearer to his guns (`doc/admirals.md`).
 */
function worthTo(state: SimState, world: World, raid: Flight): (target: Target) => number {
  const objectives = 'shipId' in raid.home ? objectivesOfShip(state, world, raid.home.shipId) : []
  return target => (objectives.length === 0 ? target.value : target.value / objectiveWeight(objectives, target.shipClass.type))
}

/**
 * "In attacking convoys suicide planes concentrate on the destroyer screen, but do not hesitate to crash into amphibious ships on occasion" (COMINCH
 * P-009, chapter III): with no carrier there, crews are told off among the screen, and those that turn aside or lose their ship take what they come to.
 */
const SCREEN: ReadonlySet<ShipType> = new Set<ShipType>(['destroyer', 'escort'])
const MERCHANTS: ReadonlySet<ShipType> = new Set<ShipType>(['cargoShip', 'oiler', 'transport'])

/**
 * Tells each squadron of a strike off for a ship, and each aircraft to be flown into one for its own (the first five, on 25 October 1944,
 * went for four carriers between them): the largest first, each to the ship with the fewest aircraft already
 * told off for her for her worth, those of other strikes on the same force counted, and the nearest where two are alike.
 */
export function tellOff(state: SimState, world: World, raid: Flight, sections: AttackSection[], targets: readonly Target[], taskForceId: number): void {
  const worth = worthTo(state, world, raid)
  const live = targets.filter(target => !target.ship.sunk).map(target => ({ target, worth: worth(target), nmi: distanceNmi(raid.position, target.position), aircraft: 0 }))
  const most = Math.max(0, ...live.map(each => each.worth))
  const count = live.filter(each => each.worth >= most * COUNTS_SHARE)
  if (count.length === 0) return
  // In a convoy those to be flown into ships go for its screen.
  const screen = live.some(each => MERCHANTS.has(each.target.shipClass.type)) && !live.some(each => each.target.shipClass.aircraft.flightDeck !== undefined) ? live.filter(each => SCREEN.has(each.target.shipClass.type)) : []
  for (const flight of state.flights) {
    if (flight === raid || flight.phase !== 'attacking' || flight.attack?.taskForceId !== taskForceId) continue
    for (const section of flight.attack.sections) for (const each of live) if (each.target.ship.id === section.aim) each.aircraft += section.count
  }
  const squadrons = new Map<AttackSection | number, AttackSection[]>()
  for (const section of sections) {
    const key = section.kind === 'crash' ? section : section.part
    squadrons.set(key, [...(squadrons.get(key) ?? []), section])
  }
  const sizeOf = (list: AttackSection[]): number => list.reduce((sum, section) => sum + section.count, 0)
  for (const list of [...squadrons.values()].toSorted((a, b) => sizeOf(b) - sizeOf(a))) {
    const ship = (list[0]?.kind === 'crash' && screen.length > 0 ? screen : count).reduce((best, each) => {
      const less = each.aircraft / each.worth - best.aircraft / best.worth
      return less < 0 || (less === 0 && each.nmi < best.nmi) ? each : best
    })
    ship.aircraft += sizeOf(list)
    for (const section of list) section.aim = ship.target.ship.id
  }
}

/** A ship on fire draws the eye: "a ship, once hit, is likely to be singled out" (COMINCH P-009, chapter III; the figure is judgement). */
const BURNING_DRAWS = 1.5
const BURNING = 0.3

/**
 * The ship a section goes for: its squadron's, most of the time, while she is afloat and worth it; else one by lot, by worth. One to be
 * flown into a ship takes the nearest if fighters have been at it, or if its crew turns aside, and in the lot is drawn to one that burns.
 */
export function chooseShip(state: SimState, world: World, raid: Flight, section: AttackSection, live: readonly Target[], harried = false): Target {
  const crash = section.kind === 'crash'
  if (crash && (harried || roll(state) < TURNS_ASIDE[squadronOf(state, raid.parts[section.part]?.squadronId ?? -1)?.experience ?? 'green'])) {
    const from = destination(raid.position, section.from, ATTACK_NMI)
    return live.reduce((best, each) => (distanceNmi(from, each.position) < distanceNmi(from, best.position) ? each : best))
  }
  const told = section.aim === undefined ? undefined : live.find(target => target.ship.id === section.aim && !finished(target.ship))
  if (told && roll(state) < FOLLOW_SHARE) return told
  const worthOf = worthTo(state, world, raid)
  const worth = (target: Target): number => worthOf(target) * (crash && target.ship.damage?.fire.some(fire => fire > BURNING) ? BURNING_DRAWS : 1)
  let total = 0
  for (const target of live) total += worth(target)
  let pick = roll(state) * total
  return live.find(candidate => (pick -= worth(candidate)) < 0) ?? (live[0] as Target)
}

/**
 * The height at which a bomb dropped on a ship under way hits at the rate below: Japan's bombers', whose recorded attacks
 * it agrees with. A bombsight's error is an angle and she moves for as long as the bomb falls, so the miss grows with the
 * height and the chance falls with its square: from the Army's 20,000 feet, a little over half.
 */
const LEVEL_RATE_FT = 15000

/**
 * One section goes in: it goes for its squadron's ship or picks one among those afloat by her worth, flies through her fire and her
 * neighbours', and each aircraft left drops by its chance. Undefined when there is nothing left afloat to attack.
 */
export function runSection(state: SimState, world: World, raid: Flight, section: AttackSection, targets: Target[], harried: boolean, stationary: boolean, weather: Weather): SectionRun | undefined {
  const context = { state, world }
  const squadron = squadronOf(state, raid.parts[section.part]?.squadronId ?? -1)
  const aircraft = squadron && world.data.aircraft[squadron.aircraft]
  if (!squadron || !aircraft) return undefined
  const live = targets.filter(target => !target.ship.sunk)
  if (live.length === 0) return undefined
  const { torpedo } = weaponOf(world, aircraft, stationary, raid.parts[section.part])
  const dive = aircraft.role === 'diveBomber'
  const level = !torpedo && !dive
  const target = live.find(candidate => candidate.ship.id === section.commit?.shipId) ?? chooseShip(state, world, raid, section, live, harried)
  if (section.kind === 'crash') return runCrash(state, world, raid, section, target, targets, harried, weather)
  let neighbours = 0
  for (const other of targets) if (other !== target) neighbours += other.flak.heavy * neighbourShare(rangeYards(other.position, target.position))
  // Her own guns, and a share of her neighbours' heavy ones; level bombers fly above the light guns.
  const fire = (level ? 0.5 * target.flak.heavy : target.flak.heavy + target.flak.light) + neighbours * (level ? 0.5 : 1)
  const exposure = torpedo ? 1.5 : 1
  const downed = lose(state, raid, [section.part], chance(state, section.count * Math.min(0.5, 1 - Math.exp((-fire * exposure) / 400)) * fragility(aircraft) * (0.5 + roll(state))))
  const dropping = section.count - downed
  const run: SectionRun = { shipId: target.ship.id, position: { ...target.position }, fire, downed, dropped: dropping, bombHits: 0, torpedoHits: 0, nearMisses: 0, claimed: 0 }
  // A dive bomber is committed once it tips over, and comes down through a gap in the cloud; fire and cloud spoil it least.
  const spoiled = (1 - Math.min(dive ? 0.25 : 0.4, fire / 150)) * (harried ? 0.85 : 1) * (1 - 0.4 * weather.cloud * (torpedo ? 0.3 : dive ? 0.6 : 1))
  const bombKg = raid.bombKg ?? aircraft.bombs?.kg ?? 100
  const warned = raid.met?.warned ?? raid.detected !== undefined
  const hit = (along: number): void => {
    const carrier = target.shipClass.aircraft.flightDeck !== undefined
    const readiness = carrier ? readinessOf(state, world, target.ship.id, warned) : undefined
    applyBombHit(context, target.ship, { bombKg, along, level, aircraft: readiness?.fireLoad ?? 0, warned, ...(readiness && { readiness }) })
    if (carrier) wreckAboard(state, target.ship.id, 0.25)
  }
  // At a ship with a place and a motion of her own, what is let go falls or runs where it was aimed (`drop.ts`).
  if (target.ship.battle && !stationary && !level) {
    if (torpedo && aircraft.torpedo) dropTorpedoes(state, raid, section, target.ship, run, aircraft.torpedo, torpedo, squadron.experience)
    else dropBombs(state, world, section, target.ship, run, EXPERIENCE_FACTOR[squadron.experience] * spoiled, bombKg, hit, warned)
    return run
  }
  // Else by its kind of attack, its crew, her size and how she can turn away, the fire it flew through and the cloud.
  // A bomb dropped from height on a ship lying still hits about one time in fifty; on one under way, far fewer.
  const base = torpedo ? 0.11 : dive ? 0.25 : target.knots < 1 ? 0.02 : 0.008 * (LEVEL_RATE_FT / practiceFor(state, world, raid.home).strike.levelFt) ** 2
  const size = clamp(target.shipClass.dimensions.lengthM / 240, 0.35, 1.2) * (target.shipClass.type === 'destroyer' ? 0.6 : 1)
  const evading = level && target.knots < 1 ? 1 : target.knots >= 20 ? 1 : target.knots >= 8 ? 1.4 : 2
  const each = Math.min(0.9, base * EXPERIENCE_FACTOR[squadron.experience] * size * evading * spoiled)
  const drops = torpedo ? 1 : (aircraft.bombs?.count ?? 1)
  for (let plane = 0; plane < dropping; plane++) {
    if (target.ship.sunk) break
    if (torpedo) {
      if (roll(state) < each && roll(state) < reliability(torpedo, state.time)) {
        applyTorpedoHit(context, target.ship, { along: torpedoAlong(roll(state)), from: roll(state) < 0.5 ? 'port' : 'starboard', warheadKg: tntKg(torpedo), warned })
        run.torpedoHits++
      }
      continue
    }
    // A dive bomber or a pattern lands one of its bombs, or none; the rest fall wide, and one now and then close alongside.
    if (roll(state) < Math.min(0.9, each * (level ? drops : 1))) {
      hit(0.05 + 0.9 * roll(state))
      run.bombHits++
    } else if (roll(state) < 0.12) {
      applyNearMiss(context, target.ship, bombKg, 0.05 + 0.9 * roll(state), roll(state) < 0.5 ? 'port' : 'starboard', undefined, warned)
      run.nearMisses++
    }
  }
  return run
}

/**
 * The share of a neighbour's heavy guns that cover a ship, by how far off she is: New Orleans at 4,300 yards was "too
 * far away to render effective assistance", and the lesson drawn at Coral Sea put the screen at 1,500 to 2,500.
 */
const NEIGHBOUR_SHARE = 0.3
const NEIGHBOUR_NEAR_YARDS = 2500
const NEIGHBOUR_FAR_YARDS = 5000

export function neighbourShare(yards: number): number {
  return NEIGHBOUR_SHARE * clamp((NEIGHBOUR_FAR_YARDS - yards) / (NEIGHBOUR_FAR_YARDS - NEIGHBOUR_NEAR_YARDS), 0, 1)
}

/** A section's run counted into a raid's totals. */
export function addRun(result: AttackResult, run: SectionRun): void {
  result.flakLost += run.downed
  result.attacked += run.dropped
  result.bombHits += run.bombHits
  result.torpedoHits += run.torpedoHits
  // A section that went in counts against its ship, hit or not, as the loop over each aircraft did.
  if ((run.dropped > 0 || run.crashed) && run.shipId !== undefined) {
    const entry = result.hit.get(run.shipId) ?? { bombs: 0, crashes: 0, torpedoes: 0 }
    entry.bombs += run.bombHits
    entry.crashes += run.crashed ?? 0
    entry.torpedoes += run.torpedoHits
    result.hit.set(run.shipId, entry)
  }
}

/**
 * A ship a strike's crews can see is past being worth their bombs: abandoned, or a carrier with her hangar alight from
 * end to end. Hornet's dive bombers found Hiryu "burning so fiercely that it was no longer a useful target", and went
 * for a battleship and a cruiser (Office of Naval Intelligence, Combat Narrative: The Battle of Midway).
 */
const finished = (ship: ShipState): boolean => ship.damage?.abandoned !== undefined || ship.damage?.ablazeSince !== undefined
/** What such a ship is worth to them of what she was (judgement). */
const FINISHED_SHARE = 0.1

function targetsOf(state: SimState, world: World, ships: ShipState[], knotsOf: (ship: ShipState) => number, positionOf: (ship: ShipState) => Position): Target[] {
  return ships.flatMap(ship => {
    const shipClass = classOf(world.data, ship.id)
    if (!shipClass || ship.sunk) return []
    const found = modelOf(world.data, ship.id)
    const limit = found && ship.damage ? condition(shipClass, found.model, ship.damage).maxSpeedKnots : Infinity
    const silent = ship.damage?.abandoned !== undefined
    return [{ ship, shipClass, position: positionOf(ship), knots: Math.min(knotsOf(ship), limit), value: TARGET_VALUE[shipClass.type] * (finished(ship) ? FINISHED_SHARE : 1), flak: silent ? { heavy: 0, light: 0 } : flakOf(world, shipClass, ship.side, state.time) }]
  })
}

/** Where a ship of a task force is: where she has steered to in action, else on her station on its guide. */
export function shipPosition(world: World, taskForce: TaskForce, ship: ShipState): Position {
  if (ship.battle) return { ...ship.battle.position }
  const station = stations(world.data, taskForce).find(each => each.shipId === ship.id)
  if (!station) return { ...taskForce.position }
  const along = station.ahead === 0 ? taskForce.position : destination(taskForce.position, station.ahead < 0 ? taskForce.heading + 180 : taskForce.heading, Math.abs(station.ahead))
  return station.right === 0 ? { ...along } : destination(along, station.right < 0 ? taskForce.heading - 90 : taskForce.heading + 90, Math.abs(station.right))
}

/** The ships of a task force a strike can go for, as they are now: ships at sea work up to speed as a raid comes in, as far as their engines let them. */
export function shipTargets(state: SimState, world: World, taskForce: TaskForce): Target[] {
  const wanted = new Set(taskForce.shipIds)
  const byId = new Map<string, ShipState>()
  for (const ship of state.ships) if (wanted.has(ship.id)) byId.set(ship.id, ship)
  const ships = taskForce.shipIds.flatMap(id => byId.get(id) ?? [])
  const knots = speedMade(state, world.data, taskForce)
  return targetsOf(state, world, ships, ship => Math.max(ship.battle?.speedKnots ?? knots, 0.75 * (classOf(world.data, ship.id)?.machinery.maxSpeedKnots ?? 20)), ship => shipPosition(world, taskForce, ship))
}

/** What the ships under a raid saw of it. */
export function suffered(world: World, result: AttackResult): string {
  const parts: string[] = []
  for (const [id, hits] of result.hit) {
    if (hits.bombs + hits.crashes + hits.torpedoes === 0) continue
    const name = shipRecord(world.data, id)?.name ?? 'a ship'
    if (hits.crashes > 0) parts.push(`${name} struck by ${hits.crashes} aircraft`)
    if (hits.bombs + hits.torpedoes === 0) continue
    const what = [hits.bombs > 0 ? `${hits.bombs} bomb${hits.bombs === 1 ? '' : 's'}` : '', hits.torpedoes > 0 ? `${hits.torpedoes} torpedo${hits.torpedoes === 1 ? '' : 'es'}` : ''].filter(Boolean).join(' and ')
    parts.push(`${name} hit by ${what}`)
  }
  return parts.length > 0 ? parts.join('; ') : 'no hits'
}

/** What the defending fighters did, for their side's report. */
export function fought(met: { engaged: number; patrolLost: number }): string {
  return met.engaged > 0 ? `; ${met.engaged} of our fighters met them and ${met.patrolLost === 0 ? 'none were' : met.patrolLost === 1 ? '1 was' : `${met.patrolLost} were`} lost` : ''
}

/**
 * Submarines dive as a raid comes in, and it has nothing to attack unless it catches one on the surface. True when
 * the boats went down and the strike's attack is over before it began.
 */
export function divedAway(state: SimState, world: World, raid: Flight, taskForce: TaskForce): boolean {
  if (taskForce.shipIds.length === 0 || !taskForce.shipIds.every(id => classOf(world.data, id)?.type === 'submarine') || (taskForce.submerged !== true && caughtUp(state, world, taskForce))) return false
  taskForce.submerged = true
  taskForce.keptDown = state.time + DOWN_SECONDS
  raid.report = 'The submarine dived before the attack.'
  tell(state, { side: raid.side, kind: 'strikeAttacked', position: { ...taskForce.position }, detail: raid.report, ...homeFields(raid.home), staff: raid.staff === true })
  return true
}

/** A task force's or a base's fighter patrol meets a strike coming in on it. */
export function meetRaid(state: SimState, world: World, raid: Flight, over: Position): StrikeMeeting {
  const warned = raid.detected !== undefined
  const met = intercept(state, world, raid, patrolsOver(state, raid.side, over), over)
  return { time: state.time, position: { ...raid.position }, from: { ...over }, warned, ...met }
}

/** A strike as its own side reports it, and as the side it fell on does. Those flown into ships are not among the lost, but told apart. */
const strikeReport = (state: SimState, raid: Flight, aircraft: number, lost: number, special: CrashReport, attacked: StrikeReport['attacked']): StrikeReport => ({
  time: state.time, from: { ...raid.home }, aircraft, lost, attacked,
  ...(special.wentIn > 0 && { special: { wentIn: special.wentIn, ...(special.silent && { silent: true as const }) } }),
})
const raidReport = (state: SimState, aircraft: number, shotDown: number, special: CrashReport, met: StrikeMeeting | undefined, result: AttackResult): RaidReport => ({
  time: state.time, aircraft, shotDown, met: met?.engaged ?? 0, fightersLost: met?.patrolLost ?? 0, ...(special.known > 0 && { special: special.known }),
  hits: [...result.hit].flatMap(([shipId, { bombs, crashes, torpedoes }]) => (bombs + crashes + torpedoes > 0 ? [{ shipId, bombs, torpedoes, ...(crashes > 0 && { crashes }) }] : [])),
})

/** What a strike's side is told of it: those flown into ships first, by themselves. */
function strikeInWords(world: World, special: CrashReport, attacked: StrikeReport['attacked'], lost: number): string {
  const others = special.wentIn === 0 ? `; ${lost} aircraft lost over the target` : lost > 0 ? `${special.silent ? ' ' : '; '}${lost === 1 ? '1 other' : `${lost} others`} lost over the target` : ''
  if (special.silent) return `${special.theirs}${others && `${others}.`}`
  return `${special.theirs}${special.theirs && ' '}${hitsClaimedText(world, attacked)}${others}.`
}
/** What a side is told the first time it meets one. */
const FIRST_MET = ' At least one aircraft was flown at a ship deliberately, the first kamikaze attack.'

/** Both sides' reports of a strike on a task force, once its last section has gone in. */
export function reportAttack(state: SimState, world: World, raid: Flight, taskForce: TaskForce, result: AttackResult, before: number, met: StrikeMeeting | undefined): void {
  raidedFrom(state, world, taskForce.side, raid, before, taskForce.position)
  const special = crashReport(state, raid)
  const lost = before - flightCount(raid) - special.expended
  const contact = state.contacts.find(candidate => candidate.side === raid.side && candidate.taskForceId === taskForce.id)
  // With none of them left to tell of it, nothing is claimed.
  const attacked = special.silent ? [] : attackedFromAir(state, world, raid.attack?.sections ?? [], contact)
  raid.report = strikeInWords(world, special, attacked, lost)
  const { report } = tell(state, { side: raid.side, kind: 'strikeAttacked', position: { ...taskForce.position }, detail: raid.report, ...(contact && { contactId: contact.id }), ...homeFields(raid.home), staff: raid.staff === true }, { enemy: contact ? [madeOut(contact)] : [], strike: strikeReport(state, raid, before, lost, special, attacked) })
  if (!special.silent) claimFromAir(state, world, raid.side, raid.attack?.sections ?? [], contact, { ...(report !== undefined && { report }) })
  const shotDown = lost + special.shotDown
  tell(state, { side: taskForce.side, kind: 'airAttack', ...(special.first && { alertKind: 'firstSpecialAttack' as const }), flightId: raid.id, taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position }, detail: `${before} aircraft${special.among}: ${suffered(world, result)}; ${shotDown} shot down${met ? fought(met) : ''}.${special.first ? FIRST_MET : ''}` }, { enemy: [], raid: raidReport(state, before, shotDown, special, met, result) })
}

/** The ships of the other side lying at a base, as a raid on its harbour finds them now: still, under the base's guns as well as their own. */
export function harbourTargets(state: SimState, world: World, raid: Flight, baseId: string): Target[] {
  const record = world.data.bases[baseId]
  if (!record) return []
  const ships = state.ships.filter(ship => ship.base === baseId && !ship.sunk && ship.side !== raid.side)
  const targets = targetsOf(state, world, ships, () => 0, () => ({ ...record.position }))
  const base = state.bases.find(each => each.id === baseId)
  if (!base) return targets
  // The harbour's share of the base's guns, spread over the ships there.
  const flak = flakAt(state, world, base)
  for (const target of targets) {
    target.shore = { heavy: flak.heavy / targets.length, light: flak.light / targets.length }
    target.flak.heavy += target.shore.heavy
    target.flak.light += target.shore.light
  }
  return targets
}

/** The false hits a section on ships in harbour claims for each aircraft that went in, whatever it carried: bombs, and torpedoes. */
const HARBOUR_FALSE_BOMBS = 0.06
const HARBOUR_FALSE_TORPEDOES = 0.03

/** A section's run on ships in harbour, with what its crews claim: its hits, and false ones of both kinds. */
export function runOnHarbour(state: SimState, world: World, raid: Flight, section: AttackSection, targets: Target[], harried: boolean, weather: Weather): SectionRun | undefined {
  const run = runSection(state, world, raid, section, targets, harried, true, weather)
  if (!run || section.kind === 'crash') return run
  const torpedoes = run.torpedoHits + chance(state, run.dropped * HARBOUR_FALSE_TORPEDOES)
  run.claimed = run.bombHits + chance(state, run.dropped * HARBOUR_FALSE_BOMBS) + torpedoes
  run.claimedTorpedoes = torpedoes
  return run
}

/** Of a raid's parts, those that drop bombs on a field or a canal's locks: torpedo bombers carry bombs for it, fighters nothing. */
export function bombsOnField(state: SimState, world: World, raid: Flight, part: number): boolean {
  const squadron = squadronOf(state, raid.parts[part]?.squadronId ?? -1)
  const aircraft = squadron && world.data.aircraft[squadron.aircraft]
  return aircraft !== undefined && aircraft.role !== 'fighter' && aircraft.bombs !== undefined
}

/**
 * What bombs or shells do to a field: aircraft on the ground wrecked, fewer where they are dispersed, and the field
 * cratered. `effect` is in bombers that bomb well; `strafing` is the fighters shooting up the field. Returns the aircraft wrecked.
 */
export function damageField(state: SimState, world: World, baseId: string, effect: number, dispersed: boolean, strafing = 0): number {
  const base = state.bases.find(candidate => candidate.id === baseId)
  if (!base) return 0
  let wrecked = 0
  const crowded = crowding(state, world, base)
  const key = homeKey({ baseId })
  for (const own of state.squadrons) {
    if (homeKey(own.home) !== key) continue
    let up = 0
    for (const flight of state.flights) if (isAirborne(flight)) for (const part of flight.parts) if (part.squadronId === own.id) up += part.count
    const grounded = own.strength - up
    const gone = Math.min(grounded, chance(state, grounded * Math.min(0.6, (effect * 0.008 + strafing * 0.004) * crowded * (dispersed ? 0.4 : 1) * (0.5 + roll(state)))))
    own.strength -= gone
    comeBack(own, gone)
    wrecked += gone
    // Those wrecked come first from flights not yet off.
    for (const flight of state.flights) {
      if (isAirborne(flight) || flight.phase === 'landing') continue
      for (const part of flight.parts) if (part.squadronId === own.id) part.count = Math.min(part.count, Math.max(0, own.strength - up))
    }
  }
  // A field's craters are spread over its runways: five take five times the bombs one does.
  base.airfieldDamage = Math.min(1, (base.airfieldDamage ?? 0) + (effect * 0.008) / Math.max(1, runwaysOf(world, base)))
  base.bombed = state.time
  return wrecked
}

/**
 * A section's run on a base's airfield or its canal's locks: the base's fire, then each bomber that bombs well wrecks
 * aircraft on the ground and craters the field, or has its chance of a hit on a gate or a lock wall; or fighters
 * strafing the field. `dispersed`: the field was bombed before this raid, and its aircraft are dispersed and in pens.
 * The locks' hits are counted in the run, and shut the canal as the raid leaves (`hitLocks`).
 */
export function runOnField(state: SimState, world: World, raid: Flight, section: AttackSection, baseId: string, what: Exclude<BaseTarget, 'ships'>, harried: boolean, dispersed: boolean): SectionRun | undefined {
  const base = state.bases.find(candidate => candidate.id === baseId)
  const record = world.data.bases[baseId]
  const squadron = squadronOf(state, raid.parts[section.part]?.squadronId ?? -1)
  const aircraft = squadron && world.data.aircraft[squadron.aircraft]
  if (!base || !record || !squadron || !aircraft) return undefined
  const strafing = section.kind === 'strafe'
  // The guns themselves are met all together; men ashore on the raider's own base brought none.
  const fire = base.side === raid.side ? 0 : fireOn(flakAt(state, world, base, what === 'guns'), section.kind)
  const downed = lose(state, raid, [section.part], chance(state, section.count * Math.min(0.5, 1 - Math.exp(-fire / 400)) * fragility(aircraft) * (0.5 + roll(state))))
  const dropping = section.count - downed
  const run: SectionRun = { position: { ...record.position }, fire, downed, dropped: dropping, bombHits: 0, torpedoHits: 0, nearMisses: 0, claimed: 0 }
  const effective = strafing ? 0 : dropping * 0.5 * EXPERIENCE_FACTOR[squadron.experience] * (harried ? 0.8 : 1) * Math.min(1.5, ((aircraft.bombs?.kg ?? 0) * (aircraft.bombs?.count ?? 0)) / 500)
  if (what === 'locks') {
    run.bombHits = chance(state, effective * LOCK_HITS_PER_BOMBER)
    run.claimed = run.bombHits
    return run
  }
  if (what !== 'airfield') {
    run.done = what === 'guns' ? shellGuns(state, world, base, effective, AIR_AIM) : what === 'stores' ? burnStores(base, effective) : shellTroops(base, enemyOf(raid.side), effective, 1)
    return run
  }
  const wrecked = damageField(state, world, baseId, effective, dispersed, strafing ? dropping : 0)
  run.wrecked = wrecked
  run.claimed = wrecked + chance(state, wrecked * 0.4)
  return run
}

/** Bombs at guns ashore that fall where they were meant: judgement. */
const AIR_AIM = 0.5
const enemyOf = (side: Side): Side => (side === 'allies' ? 'japan' : 'allies')
const BOMBED = {
  guns: { what: 'the guns', done: 'put out of action' },
  stores: { what: 'the dumps and tanks', done: 'tons burned' },
  troops: { what: 'the troops', done: 'men lost' },
} as const

/** Cloud that hides a harbour from those over it, as it does from an aircraft sent to look (`intel/looks.ts`). */
const HIDES_HARBOUR = 0.7

/** Both sides' reports of a raid on a base, once its last section has gone in; and a canal's locks hit, shut. */
export function reportBaseAttack(state: SimState, world: World, raid: Flight, baseId: string, what: BaseTarget, sections: AttackSection[], before: number, met: StrikeMeeting | undefined): void {
  const base = state.bases.find(candidate => candidate.id === baseId)
  const record = world.data.bases[baseId]
  if (!base || !record) return
  const under = enemyOf(raid.side)
  raidedFrom(state, world, under, raid, before, record.position)
  // Airmen over a base see what merchantmen lie in its harbour, unless cloud hides it.
  if (base.side === under && weatherAt(state.seed, state.time, record.position).cloud < HIDES_HARBOUR && lightAt(state.time, record.position).level !== 'night') merchantsSeen(state, raid.side, baseId, merchantsLying(state, world, base))
  if (base.side === under) fieldUsed(state, raid.side, baseId, met?.engaged ?? 0)
  const special = crashReport(state, raid)
  const lost = before - flightCount(raid) - special.expended
  const runs = sections.flatMap(section => section.run ?? [])
  const sum = (of: (run: SectionRun) => number): number => runs.reduce((total, run) => total + of(run), 0)
  if ('shipId' in raid.home) raidStruck(state, raid.side, baseId, raid.home.shipId, what === 'ships' ? claimedWorth(state, world, sections) : what === 'airfield' ? worthAshore(sum(run => run.claimed)) : 0, worthAshore(lost))
  let detail: string
  // Of ships in harbour both sides have a report to keep; the rest of a siege is only told.
  let struck: StrikeReport | undefined
  let suffers: RaidReport | undefined
  if (what === 'ships') {
    const result: AttackResult = { bombHits: 0, torpedoHits: 0, flakLost: 0, attacked: 0, hit: new Map() }
    for (const run of runs) addRun(result, run)
    const attacked = special.silent ? [] : attackedFromAir(state, world, sections, undefined)
    if (special.wentIn > 0 || attacked.some(each => each.bombs + each.torpedoes > 0)) struck = strikeReport(state, raid, before, lost, special, attacked)
    const raided = raidReport(state, before, lost + special.shotDown, special, met, result)
    if (raided.hits.length > 0) suffers = raided
    raid.report = strikeInWords(world, special, attacked, lost)
    detail = `ships in harbour attacked by ${before} aircraft${special.among}: ${suffered(world, result)}`
  } else if (what === 'locks') {
    const hits = sum(run => run.bombHits)
    hitLocks(state, world, base, hits)
    raid.report = `Claims ${hits === 0 ? 'no hits' : `${hits} ${hits === 1 ? 'hit' : 'hits'}`} on the Panama Canal's locks; ${lost} aircraft lost over the target.`
    detail = `locks bombed by ${before} aircraft: ${hits === 0 ? 'no hits' : `${hits} ${hits === 1 ? 'hit' : 'hits'}, and the canal is shut`}`
  } else if (what !== 'airfield' && what !== 'patrol') {
    const done = Math.round(sum(run => run.done ?? 0)).toLocaleString('en-GB')
    raid.report = `Bombed ${BOMBED[what].what}; ${lost} aircraft lost over the target.`
    detail = `${BOMBED[what].what} bombed by ${before} aircraft: ${done} ${BOMBED[what].done}`
  } else {
    raid.report = `Claims ${sum(run => run.claimed)} aircraft destroyed on the ground; ${lost} aircraft lost over the target.`
    detail = `airfield bombed by ${before} aircraft: ${sum(run => run.wrecked ?? 0)} aircraft wrecked on the ground${(base.airfieldDamage ?? 0) >= 0.5 ? ', and the field is out of action' : ''}`
  }
  const { report } = tell(state, { side: raid.side, kind: 'strikeAttacked', position: { ...record.position }, baseId, flownFrom: { ...raid.home }, detail: raid.report, staff: raid.staff === true }, struck && { enemy: [], strike: struck })
  if (what === 'ships' && !special.silent) claimFromAir(state, world, raid.side, sections, undefined, { ...(report !== undefined && { report }) })
  tell(state, { side: under, kind: 'baseBombed', ...(special.first && { alertKind: 'firstSpecialAttack' as const }), baseId, flightId: raid.id, position: { ...record.position }, detail: `${detail}; ${lost + special.shotDown} shot down${met ? fought(met) : ''}.${special.first ? FIRST_MET : ''}` }, suffers && { enemy: [], raid: suffers })
}
