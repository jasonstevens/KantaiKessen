import { applyCrash, crashAlongside } from '../combat/damage.ts'
import { YARDS_PER_NMI, rangeYards, relativePosition, turnTo } from '../combat/kinematics.ts'
import type { Aircraft, Gun, ShipClass, SpecialDefence } from '../data/schema.ts'
import type { ShipBattle, SimState, World } from '../state.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import type { Weather } from '../world/weather.ts'
import { type Target, neighbourShare, wreckAboard } from './attack.ts'
import { DIVE_SECONDS, TORPEDO_RUN_IN_SECONDS, bellRoll, onHull, sightOn } from './drop.ts'
import { HEAVY_CALIBRE_MM, proximityFuzed } from './flak.ts'
import { PUSH_OVER_SECONDS } from './height.ts'
import { readinessOf } from './readiness.ts'
import { specialOf } from './special.ts'
import { defenceFor } from './specialDefence.ts'
import { EXPERIENCE_FACTOR, flightCount, homeInfo, lose, roll, squadronOf } from './squadrons.ts'
import type { AttackSection, Flight, GunClass, SectionRun } from './types.ts'

/**
 * An aircraft flown into a ship (`doc/simulation/air.md`, "Special attack"): it is steered until it strikes, so there is no chance
 * to hit. The ships' guns stop it or don't, by the rounds they fire at it while it is in their reach; then there is where it
 * comes down, shot out of control or not, and whether her hull is there.
 */

/** They come from several bearings: each up to this far either side of the way the flight came in (judgement, for COMINCH P-009, chapter III). */
const CRASH_SPREAD_DEGREES = 60
/** The angles a high one comes down at, and a low one (P-009, chapter III). */
const HIGH_DEGREES = [20, 45] as const
const LOW_DEGREES = [5, 10] as const
/** One coming down at this or more is a diver to her captain, and less a low flyer. */
export const HIGH_DIVE_DEGREES = 15
/** What a pilot and stiff controls take to answer her turning (judgement). */
export const CRASH_LAG_SECONDS = 3
/**
 * How far from where he meant he comes down, in metres, for a trained crew. Judgement, set once by the arithmetic: with no guns
 * such a crew strikes a fleet carrier 86 times in 100 ("virtually 100 percent" was said of any ship, P-009, chapter I) and a
 * destroyer about half the time.
 */
const CRASH_SIGMA_M = 8
/** Above this Japanese aircraft were "extremely stiff on the controls" (P-009, chapter VII); the figure is judgement. */
const CRASH_STIFF_KNOTS = 250
/** Height is held more nearly flying level over the sea than a dive's angle is (judgement). */
const LEVEL_STEADY = 0.5
/** The height of a ship's upper works as a share of her beam, within bounds (judgement; the data has no heights): what he aims at, and flies through before the water. */
const UPPERWORKS_SHARE = 0.6
const UPPERWORKS_LEAST_M = 6
const UPPERWORKS_MOST_M = 18
/** One that comes down this near her is close aboard (judgement). */
const CRASH_NEAR_M = 10

/** A piloted bomb is let go this far off: 14,000 yards once (P-009, chapter I), and it could go 20 miles; judgement between them. */
export const OHKA_RELEASE_NMI = 8
/** A glide steepening into a dive (judgement). */
const OHKA_DIVE_DEGREES = 30

/**
 * A ship's guns by calibre: the least of each class, the ranges in yards at which it opens and stops firing, and the rounds the
 * record gives to stop one aircraft (P-009, chapter II, suicide actions of October 1944 to January 1945). The ranges: 10,000
 * (chapter IV), 4,000 and 2,500 (Lunga Point's, chapter V); the others are judgement.
 */
const GUNS: Record<GunClass, { fromMm: number; opens: number; stops: number; rounds: number }> = {
  close: { fromMm: 19, opens: 2500, stops: 0, rounds: 8972 },
  heavy: { fromMm: 100, opens: 10_000, stops: 1000, rounds: 1162 },
  machineGun: { fromMm: 0, opens: 1000, stops: 0, rounds: 28_069 },
  medium: { fromMm: 27, opens: 4000, stops: 0, rounds: 2272 },
  threeInch: { fromMm: HEAVY_CALIBRE_MM, opens: 6000, stops: 800, rounds: 710 },
}
const BY_CALIBRE = (Object.keys(GUNS) as GunClass[]).sort((a, b) => GUNS[b].fromMm - GUNS[a].fromMm)
/** The rounds of a heavy gun with proximity fuzes (P-009, chapter II), and the share fired with them where a navy has them: 25 in 100 in 1943, 31 in 1944, 41 in 1945 (Antiaircraft Action Summary, World War II, chapter II). */
const PROXIMITY_ROUNDS = 310
const VT_SHARE = 0.3
/** So the guns shot in the Philippines; a side's practice may have come to better (`data/specialDefence/`). */
const GUNNERY: NonNullable<SpecialDefence['gunnery']> = {
  proximity: { rounds: PROXIMITY_ROUNDS, share: VT_SHARE },
  rounds: { close: GUNS.close.rounds, heavy: GUNS.heavy.rounds, machineGun: GUNS.machineGun.rounds, medium: GUNS.medium.rounds, threeInch: GUNS.threeInch.rounds },
}
/** How long after a raid no one had seen turns in the guns open (judgement). */
const REACT_SECONDS = 5
/** Within this of her bow or her stern only half her centreline guns bear (judgement). */
const END_ON_DEGREES = 30
/** Nearer than this every round that would hit does (judgement, from the many stopped at 20 to 100 yards). */
const SURE_YARDS = 300
/** How far about his mark one shot out of control comes down, as a share of how far off he was (judgement, checked once against the 28 in 100 of those stopped or missing that still did damage: P-009, chapter II). */
const WRECK_SPREAD = 0.3

/** What a type weighed and what petrol it left with, where the data has none: one engine, or two; and petrol's share of it (judgement, about what the types with figures come to). */
const DEFAULT_LOADED_KG = { one: 2700, two: 10_000 }
const FUEL_SHARE = 0.15
/** However far it has come, this share of its petrol is left (judgement). */
const FUEL_LEFT = 0.2
/** The share of a carrier's aircraft one that strikes her wrecks: as a bomb's hit does (`attack.ts`). */
const WRECKED_ABOARD = 0.25
/** Of those shot down within so many yards, the share that look to their escorts to have struck (judgement: 81 ships were claimed sunk and 195 damaged, for 46 and about 300). */
const CLAIMED_STOPPED = 0.5
const CLAIMED_YARDS = 1000

const METRES_PER_YARD = 0.9144
const METRES_PER_NMI = 1852
/** Yards a second for each knot. */
const YARDS_A_SECOND = YARDS_PER_NMI / 3600

const clamp = (value: number, least: number, most: number): number => Math.min(most, Math.max(least, value))
const between = (state: SimState, [least, most]: readonly [number, number]): number => least + (most - least) * roll(state)
const twoEngined = (aircraft: Aircraft): boolean => aircraft.role === 'levelBomber' || aircraft.role === 'flyingBoat'

/** One aircraft of a flight to be flown into a ship, or the piloted bomb it carries: its bearing, its angle, and how long it is seen coming. */
export function crashSection(state: SimState, world: World, raid: Flight, part: number, aircraft: Aircraft, { at, from }: { at: number; from: number }): AttackSection {
  const bearing = (from + CRASH_SPREAD_DEGREES * (2 * roll(state) - 1) + 360) % 360
  const bomb = aircraft.carries === undefined ? undefined : world.data.aircraft[aircraft.carries]
  const dive = bomb ? { diveDegrees: OHKA_DIVE_DEGREES, runIn: Math.round((OHKA_RELEASE_NMI / bomb.maxKnots) * 3600) } : raid.approach === 'low' ? { diveDegrees: between(state, LOW_DEGREES), runIn: TORPEDO_RUN_IN_SECONDS } : { diveDegrees: between(state, HIGH_DEGREES), runIn: PUSH_OVER_SECONDS }
  return { part, count: 1, kind: 'crash', at, from: bearing, ...dive }
}

/** The rounds a minute of each class of a ship's guns for aircraft: those on the centreline, which bear on either side, and those split between the two. */
export type Rates = Partial<Record<GunClass, { centreline: number; sides: number }>>

const armament = new WeakMap<ShipClass, Rates>()

export function ratesOf(world: World, shipClass: ShipClass): Rates {
  const known = armament.get(shipClass)
  if (known) return known
  const found: Rates = {}
  const add = (gun: Gun | undefined, barrels: number, placing: 'centreline' | 'sides'): void => {
    if (!gun) return
    const name = BY_CALIBRE.find(each => gun.calibreMm >= GUNS[each].fromMm) as GunClass
    ;(found[name] ??= { centreline: 0, sides: 0 })[placing] += barrels * gun.roundsPerMinute
  }
  for (const battery of shipClass.batteries) if (battery.antiAircraft) add(world.data.guns[battery.gun], battery.mounts * battery.barrels, battery.placing)
  // As `flakOf` counts a main battery that elevates high enough.
  for (const turret of shipClass.main) {
    const gun = world.data.guns[turret.gun]
    if (gun && turret.maxElevationDegrees >= 70 && gun.calibreMm <= 135 && gun.calibreMm >= HEAVY_CALIBRE_MM) add(gun, turret.barrels, 'centreline')
  }
  armament.set(shipClass, found)
  return found
}

/** An aircraft, or a section of them, coming at a ship: when it is on her, how fast it comes, and how long before that it is seen. */
export interface Coming {
  shipId: string
  count: number
  at: number
  /** Yards a second; nothing for a dive bomber's or a torpedo plane's section, which is in every gun's reach from when it turns in. */
  yardsASecond?: number
  /** Seconds before `at` that fire can open on it. */
  seen: number
}

/** The seconds before it strikes between which a class of guns fires at one coming. */
function windowOf(coming: Coming, name: GunClass): { opens: number; stops: number } {
  if (coming.yardsASecond === undefined) return { opens: coming.seen, stops: 0 }
  return { opens: Math.min(coming.seen, GUNS[name].opens / coming.yardsASecond), stops: GUNS[name].stops / coming.yardsASecond }
}

/** A ship firing at one coming: herself, or a neighbour. */
export interface Firing {
  shipId: string
  rates: Rates
  /** The share of her guns that can help: all of them at one coming at herself. */
  support: number
  /** Whether the aircraft is nearly end on to her: only half of those on the centreline bear. */
  endOn: boolean
  proximity: boolean
}

/** Whether one coming from a bearing is nearly end on to a ship on a heading. */
export function isEndOn(heading: number, from: number): boolean {
  const off = Math.abs(turnTo(heading, from))
  return off <= END_ON_DEGREES || off >= 180 - END_ON_DEGREES
}

/**
 * The rounds fired at one aircraft by class, and by them the stops to be looked for, counted second by second: a gun can't fire the
 * same round at two. A ship shares a class among those coming at her in its reach that second; only with none of those does she help
 * her neighbours. `supports`: how near a ship is to help another.
 */
export function gunfire(it: Coming, all: readonly Coming[], ships: readonly Firing[], supports: (shipId: string, other: string) => boolean, gunnery = GUNNERY): { rounds: Partial<Record<GunClass, number>>; stops: Partial<Record<GunClass, number>>; expected: number } {
  const rounds: Partial<Record<GunClass, number>> = {}
  const stops: Partial<Record<GunClass, number>> = {}
  let expected = 0
  for (const name of BY_CALIBRE) {
    const mine = windowOf(it, name)
    if (mine.opens <= mine.stops) continue
    // The others in this class's reach while it is, by when.
    const others = all.flatMap(other => {
      if (other === it) return []
      const window = windowOf(other, name)
      const [from, to] = [other.at - window.opens, other.at - window.stops]
      return to > it.at - mine.opens && from < it.at - mine.stops ? [{ shipId: other.shipId, count: other.count, from, to }] : []
    })
    for (const ship of ships) {
      const has = ship.rates[name]
      if (!has || ship.support <= 0) continue
      const own = others.filter(other => other.shipId === ship.shipId)
      const near = ship.shipId === it.shipId ? [] : others.filter(other => other.shipId !== ship.shipId && (other.shipId === it.shipId || supports(ship.shipId, other.shipId)))
      let seconds = 0
      if (own.length === 0 && near.length === 0) seconds = mine.opens - mine.stops
      else {
        const sharers = ship.shipId === it.shipId ? own : near
        // The last second may be a part of one.
        for (let back = mine.opens; back > mine.stops; back--) {
          const step = Math.min(1, back - mine.stops)
          const now = it.at - back + step / 2
          if (ship.shipId !== it.shipId && own.some(other => now >= other.from && now < other.to)) continue
          let sharing = it.count
          for (const other of sharers) if (now >= other.from && now < other.to) sharing += other.count
          seconds += step / sharing
        }
      }
      const fired = ((has.centreline * (ship.endOn ? 0.5 : 1) + has.sides * 0.5) / 60) * ship.support * seconds
      if (fired <= 0) continue
      const stopped = name === 'heavy' && ship.proximity ? fired * (gunnery.proximity.share / gunnery.proximity.rounds + (1 - gunnery.proximity.share) / gunnery.rounds.heavy) : fired / gunnery.rounds[name]
      rounds[name] = (rounds[name] ?? 0) + fired
      stops[name] = (stops[name] ?? 0) + stopped
      expected += stopped
    }
  }
  return { rounds, stops, expected }
}

/** How far off automatic weapons stop one, in yards: the likelier the nearer, as the square, until every round hits. `at` is a roll. */
export function stoppedAt(opens: number, at: number): number {
  const sure = Math.min(SURE_YARDS, opens / 2)
  const u = at * (2 / sure - 1 / opens)
  return u < 1 / sure ? u * sure * sure : 1 / (2 / sure - u)
}

/** How long before it strikes one is fired on: from when it is seen, which if no one had before it turned in is only then. */
function seenFor(section: AttackSection, raid: Flight): number {
  if (raid.met?.warned ?? raid.detected !== undefined) return Infinity
  return Math.max(0, (section.commit ? section.at - section.commit.time : section.runIn ?? 0) - REACT_SECONDS)
}

/** Whatever is coming at ships of a force or in a harbour, from every flight attacking there. */
function comingAt(state: SimState, world: World, raid: Flight): Map<AttackSection, Coming> {
  const found = new Map<AttackSection, Coming>()
  for (const flight of state.flights) {
    if (flight.side !== raid.side || !flight.attack || flight.attack.taskForceId !== raid.attack?.taskForceId || flight.attack.baseId !== raid.attack?.baseId) continue
    for (const section of flight.attack.sections) {
      const shipId = section.run?.shipId ?? section.commit?.shipId ?? section.aim
      if (shipId === undefined || section.count <= 0) continue
      if (section.kind === 'crash') found.set(section, { shipId, count: 1, at: section.at, yardsASecond: speedOf(state, world, flight, section) * YARDS_A_SECOND, seen: seenFor(section, flight) })
      else if (section.kind === 'dive' || section.kind === 'torpedo') found.set(section, { shipId, count: section.count, at: section.at, seen: section.commit ? section.at - section.commit.time : section.kind === 'dive' ? DIVE_SECONDS : TORPEDO_RUN_IN_SECONDS })
    }
  }
  return found
}

/** What strikes: the piloted bomb an aircraft carries, or itself. */
function strikerOf(state: SimState, world: World, flight: Flight, section: AttackSection): Aircraft | undefined {
  const aircraft = world.data.aircraft[squadronOf(state, flight.parts[section.part]?.squadronId ?? -1)?.aircraft ?? '']
  return aircraft?.carries === undefined ? aircraft : world.data.aircraft[aircraft.carries]
}

const speedOf = (state: SimState, world: World, flight: Flight, section: AttackSection): number => strikerOf(state, world, flight, section)?.maxKnots ?? 300

type Hull = Pick<ShipBattle, 'heading' | 'position' | 'speedKnots'>

/** Where one comes down about its mark, and what it meets on the way: her deck or her side, and where along her; the water close aboard; or nothing. */
export function comesDown(state: SimState, shipClass: ShipClass, hull: Hull, mark: Position, from: number, diveDegrees: number, spread: { across: number; along: number }): { onto: 'deck' | 'side'; along: number; side: 'port' | 'starboard' } | { near: number; along: number; side: 'port' | 'starboard' } | undefined {
  const { lengthM, beamM } = shipClass.dimensions
  const course = (from + 180) % 360
  // Below her upper works he has been flying over this much of his path before he meets the water, and it is they he aims at.
  const low = clamp(beamM * UPPERWORKS_SHARE, UPPERWORKS_LEAST_M, UPPERWORKS_MOST_M) / Math.tan((diveDegrees * Math.PI) / 180)
  const end = onHull(hull, relativePosition(mark, course, (low / 2 + spread.along * bellRoll(state)) / METRES_PER_NMI, (spread.across * bellRoll(state)) / METRES_PER_NMI))
  const way = ((course - hull.heading) * Math.PI) / 180
  const start = { along: end.along - low * Math.cos(way), across: end.across - low * Math.sin(way) }
  const place = (at: { along: number; across: number }): { along: number; side: 'port' | 'starboard' } => ({ along: clamp(0.5 - at.along / lengthM, 0, 1), side: at.across > 0 ? 'starboard' : 'port' })
  const enters = meets(start, end, lengthM / 2, beamM / 2)
  const off = (at: { along: number; across: number }): number => Math.hypot(Math.max(0, Math.abs(at.along) - lengthM / 2), Math.max(0, Math.abs(at.across) - beamM / 2))
  if (enters !== undefined) {
    const at = { along: start.along + (end.along - start.along) * enters, across: start.across + (end.across - start.across) * enters }
    return { onto: off(end) === 0 ? 'deck' : 'side', ...place(at) }
  }
  const [near, at] = off(end) <= off(start) ? [off(end), end] : [off(start), start]
  return near <= CRASH_NEAR_M ? { near, ...place(at) } : undefined
}

/** How far along a stretch it first meets a hull, from 0 to 1, if it does. */
function meets(start: { along: number; across: number }, end: { along: number; across: number }, halfLength: number, halfBeam: number): number | undefined {
  let first = 0
  let last = 1
  for (const [from, to, half] of [[start.along, end.along, halfLength], [start.across, end.across, halfBeam]] as const) {
    const run = to - from
    if (Math.abs(run) < 1e-9) {
      if (Math.abs(from) > half) return undefined
      continue
    }
    const [one, other] = [(-half - from) / run, (half - from) / run]
    first = Math.max(first, Math.min(one, other))
    last = Math.min(last, Math.max(one, other))
  }
  return first <= last ? first : undefined
}

/** How far off his mark a pilot comes down, across his line and along it, in metres. `steady` is 1 for a trained crew nothing has spoiled the aim of. */
export function spreadOf(knots: number, diveDegrees: number, steady: number): { across: number; along: number } {
  const across = (CRASH_SIGMA_M * Math.max(1, knots / CRASH_STIFF_KNOTS)) / Math.sqrt(Math.max(0.05, steady))
  return { across, along: (across * (diveDegrees < HIGH_DIVE_DEGREES ? LEVEL_STEADY : 1)) / Math.sin((diveDegrees * Math.PI) / 180) }
}

/** One aircraft is flown at a ship: her guns and her neighbours', then where it comes down and what it does there. It is lost whatever it does, but one that let go a piloted bomb turns for home. */
export function runCrash(state: SimState, world: World, raid: Flight, section: AttackSection, target: Target, targets: readonly Target[], harried: boolean, weather: Weather): SectionRun | undefined {
  const squadron = squadronOf(state, raid.parts[section.part]?.squadronId ?? -1)
  const aircraft = squadron && world.data.aircraft[squadron.aircraft]
  const striker = strikerOf(state, world, raid, section)
  if (!squadron || !aircraft || !striker) return undefined
  const context = { state, world }
  const { ship, shipClass } = target
  const released = aircraft.carries !== undefined
  const from = section.commit?.from ?? section.from
  const dive = section.diveDegrees ?? HIGH_DIVE_DEGREES
  const hull: Hull = ship.battle ?? { heading: 360 * roll(state), position: target.position, speedKnots: target.knots }
  // The guns: hers, and those near her.
  const all = comingAt(state, world, raid)
  const it: Coming = { shipId: ship.id, count: 1, at: section.at, yardsASecond: striker.maxKnots * YARDS_A_SECOND, seen: seenFor(section, raid) }
  all.set(section, it)
  const places = new Map(targets.map(each => [each.ship.id, each.position]))
  const helps = (one: string, other: string): number => {
    const [a, b] = [places.get(one), places.get(other)]
    return a && b ? neighbourShare(rangeYards(a, b)) : 0
  }
  const firing = targets.flatMap((each): Firing[] => {
    if (each.ship.sunk || each.ship.damage?.abandoned !== undefined) return []
    const support = each === target ? 1 : helps(each.ship.id, ship.id)
    return support <= 0 ? [] : [{ shipId: each.ship.id, rates: ratesOf(world, each.shipClass), support, endOn: isEndOn(each.ship.battle?.heading ?? hull.heading, from), proximity: each.ship.side !== 'japan' && proximityFuzed(each.shipClass.navy, state.time) }]
  })
  const fire = gunfire(it, [...all.values()], firing, (one, other) => helps(one, other) > 0, defenceFor(state, world, ship.side)?.gunnery)
  // A harbour's own guns, by the same reckoning as at any raid on it.
  const ashore = target.shore ? (target.shore.heavy + target.shore.light) / 400 : 0
  const expected = fire.expected + ashore
  const run: SectionRun = { shipId: ship.id, position: { ...target.position }, fire: expected * 100, downed: 0, dropped: 0, bombHits: 0, torpedoHits: 0, nearMisses: 0, claimed: 0, crashed: 0, ...(released && { released: true as const }) }
  if (released && raid.sent) raid.sent.released = (raid.sent.released ?? 0) + 1
  else if (!released) {
    // He isn't one of the crews shot down, some of whom come back (`wear.ts`).
    const { downed } = squadron
    lose(state, raid, [section.part], 1)
    if (downed === undefined) delete squadron.downed
    else squadron.downed = downed
  }
  let spread: { across: number; along: number } | undefined
  if (roll(state) < 1 - Math.exp(-expected)) {
    let pick = roll(state) * expected - ashore
    const by = pick < 0 ? 'heavy' : BY_CALIBRE.find(name => (pick -= fire.stops[name] ?? 0) < 0) ?? 'heavy'
    const opens = Math.min(GUNS[by].opens, it.seen * (it.yardsASecond as number))
    run.stoppedBy = by
    if (by === 'heavy' || by === 'threeInch') run.stoppedYards = GUNS[by].stops + Math.max(0, opens - GUNS[by].stops) * roll(state)
    else {
      run.stoppedYards = stoppedAt(opens, roll(state))
      const metres = WRECK_SPREAD * run.stoppedYards * METRES_PER_YARD
      spread = { across: metres, along: metres }
    }
  } else {
    const steady = EXPERIENCE_FACTOR[squadron.experience] * (harried ? 0.85 : 1) * (1 - 0.4 * weather.cloud * 0.6)
    spread = spreadOf(striker.maxKnots, dive, steady)
    run.dropped = 1
  }
  const mark = section.commit?.mark ?? sightOn(state, hull, CRASH_LAG_SECONDS)
  const met = spread && comesDown(state, shipClass, hull, mark, from, dive, spread)
  if (met) strike(context, raid, aircraft, striker, dive, target, met, run)
  else if (run.stoppedBy !== undefined) run.downed = 1
  run.claimed = met || (run.stoppedYards !== undefined && run.stoppedYards < CLAIMED_YARDS && roll(state) < CLAIMED_STOPPED) ? 1 : 0
  const { ledger } = specialOf(state)
  ledger.expended++
  if (met) ledger[run.crashed ? 'crashed' : 'nearMisses']++
  else if (run.stoppedBy !== undefined) ledger.shotDown++
  return run
}

/** It has struck her, or the water close aboard. */
function strike(context: { state: SimState; world: World }, raid: Flight, aircraft: Aircraft, striker: Aircraft, diveDegrees: number, { ship, shipClass, position }: Target, met: NonNullable<ReturnType<typeof comesDown>>, run: SectionRun): void {
  const { state, world } = context
  const special = specialOf(state)
  const warned = raid.met?.warned ?? raid.detected !== undefined
  const released = striker !== aircraft
  const whole = striker.loadedKg ?? (twoEngined(striker) ? DEFAULT_LOADED_KG.two : DEFAULT_LOADED_KG.one)
  const petrol = striker.fuelKg ?? whole * FUEL_SHARE
  const home = homeInfo(state, world, raid.home)
  const flown = home ? distanceNmi(home.position, position) : 0
  const fuelKg = petrol * Math.max(FUEL_LEFT, 1 - flown / striker.rangeNmi)
  const bombKg = striker.specialBombKg ?? striker.bombs?.kg
  const what = { fuelKg, along: met.along, from: met.side, warned, ...(bombKg !== undefined && { bombKg }) }
  if ('near' in met) {
    crashAlongside(context, ship, what, met.near)
    run.nearMisses = 1
  } else {
    const carrier = shipClass.aircraft.flightDeck !== undefined
    const readiness = carrier ? readinessOf(state, world, ship.id, warned) : undefined
    applyCrash(context, ship, { ...what, weightKg: whole - (petrol - fuelKg), knots: striker.maxKnots, diveDegrees, onto: met.onto, aircraft: readiness?.fireLoad ?? 0, ...(released && { delayed: true }), ...(readiness && { readiness }) })
    if (carrier) wreckAboard(state, ship.id, WRECKED_ABOARD)
    run.crashed = 1
    special.struck[ship.id] = state.time
  }
  if (special.met === undefined) {
    special.met = state.time
    if (raid.attack) raid.attack.first = true
  }
}

/** The part of both sides' reports of a strike that is about those flown into ships; nothing for a strike with none. */
export interface CrashReport {
  /** Aircraft that went in and are gone, and of them those the guns brought down clear of any ship. */
  expended: number
  shotDown: number
  /** Whether there was nothing else in the strike to tell of; and whether none came away to tell. */
  only: boolean
  silent: boolean
  /** What their own side is told. */
  theirs: string
  /** What the side they went for says of them: how many of the raid they were, and that the first was meant. */
  among: string
  first: string
}

/** Reads a strike's sections for the reports, once it is over, and puts what its side claims to the account. */
export function crashReport(state: SimState, raid: Flight): CrashReport {
  const sections = raid.attack?.sections ?? []
  const runs = sections.flatMap(section => (section.kind === 'crash' && section.run ? [section.run] : []))
  if (runs.length === 0) return { expended: 0, shotDown: 0, only: false, silent: false, theirs: '', among: '', first: '' }
  const silent = flightCount(raid) === 0
  const released = runs.filter(run => run.released).length
  const claimed = silent ? 0 : runs.reduce((sum, run) => sum + run.claimed, 0)
  specialOf(state).ledger.claimed += claimed
  const went = released > 0 ? `${released} piloted bomb${released === 1 ? '' : 's'} let go` : `${runs.length} aircraft went in`
  const told = silent ? '. None returned to report.' : `; ${released > 0 ? 'their carriers claim' : 'the escort claims'} ${claimed === 0 ? 'no hits' : `${claimed} struck ships`}.`
  const first = raid.attack?.first === true
  const met = specialOf(state).met !== undefined && !first
  return {
    expended: runs.length - released,
    shotDown: runs.reduce((sum, run) => sum + run.downed, 0) - (released > 0 ? runs.reduce((sum, run) => sum + (run.released ? run.downed : 0), 0) : 0),
    only: sections.every(section => section.kind === 'crash'),
    silent,
    theirs: `Special attack: ${went}${told}`,
    among: met ? (released > 0 ? `, ${released} with piloted bombs` : `, ${runs.length} of them suicide aircraft`) : '',
    first: first ? ' It was flown into her deliberately.' : '',
  }
}
