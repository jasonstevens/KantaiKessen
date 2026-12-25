import type { SimTime } from '../core/clock.ts'
import type { Aircraft, Torpedo } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import { practiceFor } from './practice.ts'
import { specialPractice } from './special.ts'
import { flightCount, partsOf } from './squadrons.ts'
import type { AttackKind, Flight, FlightPart } from './types.ts'

/**
 * The heights aircraft fly at, and what follows from them: which of a raid's aircraft a patrol sees, which it can
 * climb to in time, and where it is afterwards (`doc/simulation/air.md`, "Height").
 */

/**
 * A patrol sees aircraft within this height of its own, up or down. Judgement, between the recorded cases: fighters at
 * 10,000 feet met an enemy one or two thousand above them; the same did not reach bombers at 17,000, and overran
 * torpedo planes at 5,000.
 */
export const SIGHT_LEVEL_FT = 5000
/** Aircraft at or under this height are seen from the ships at the lookouts' distance (torpedo planes came in at 5,000 to 6,000 feet). */
export const LOW_FT = 6000
/** Those higher the ships see as they tip over, this long before their first bombs: about a dive from 15,000 feet (judgement). */
export const PUSH_OVER_SECONDS = 40
/** Fighters that have been in a fight find each other again in this long (judgement). */
export const REFORM_SECONDS = 300
/** A low patrol stands here, as Lexington's did against torpedo planes. */
export const LOW_PATROL_FT = 2000
/** The heights a patrol can be ordered to. */
export const PATROL_FT = { least: 1000, most: 25000 }
/** What a type climbs, on the mean to 20,000 feet, where its data doesn't say (judgement). */
export const DEFAULT_CLIMB_FT_PER_MIN = 1500

/** One height of a raid: its bombers that attack from there, and its share of the escort. */
export interface Level {
  altitudeFt: number
  kind: AttackKind
  /** The flight's parts, by index, that are its bombers here. */
  parts: number[]
  bombers: number
  escorts: number
}

/** The bomb or torpedo a section carries, and how it attacks with it; one to be flown into a ship attacks with itself. */
export function weaponOf(world: World, aircraft: Aircraft, stationary: boolean, { arms, special }: Pick<FlightPart, 'arms' | 'special'> = {}): { kind: AttackKind; torpedo: Torpedo | undefined } {
  if (special) return { kind: 'crash', torpedo: undefined }
  const torpedo = !stationary && arms !== 'bombs' && aircraft.torpedo !== undefined && aircraft.role !== 'flyingBoat' ? world.data.torpedoes[aircraft.torpedo] : undefined
  return { kind: torpedo ? 'torpedo' : aircraft.role === 'diveBomber' ? 'dive' : 'level', torpedo }
}

/** A strike's or a raid's aircraft by the height their kind of attack is flown at, the highest first; its fighters are shared among them. */
export function levelsOf(state: SimState, world: World, flight: Flight): Level[] {
  const { strike } = practiceFor(state, world, flight.home)
  const special = specialPractice(world.data, state.time)?.approach
  const heights: Record<AttackKind, number> = { crash: flight.approach === 'low' ? special?.lowFt ?? strike.torpedoFt : special?.highFt ?? strike.levelFt, dive: strike.diveFt, level: strike.levelFt, strafe: strike.diveFt, torpedo: strike.torpedoFt }
  const levels = new Map<AttackKind, Level>()
  let escorts = 0
  let bombers = 0
  for (const part of partsOf(state, world, flight)) {
    if (part.count <= 0) continue
    if (part.aircraft.role === 'fighter' && !part.special) {
      escorts += part.count
      continue
    }
    const { kind } = weaponOf(world, part.aircraft, flight.mission === 'baseAttack', part)
    const level = levels.get(kind) ?? { altitudeFt: heights[kind], kind, parts: [], bombers: 0, escorts: 0 }
    level.parts.push(part.index)
    level.bombers += part.count
    bombers += part.count
    levels.set(kind, level)
  }
  // Fighters alone come over at the height they would escort dive bombers at.
  if (bombers === 0) return escorts > 0 ? [{ altitudeFt: heights.strafe, kind: 'strafe', parts: [], bombers: 0, escorts }] : []
  const list = [...levels.values()].toSorted((a, b) => b.altitudeFt - a.altitudeFt)
  let left = escorts
  for (const [index, level] of list.entries()) {
    level.escorts = index === list.length - 1 ? left : Math.min(left, Math.round((escorts * level.bombers) / bombers))
    left -= level.escorts
  }
  return list
}

/** The height a flight goes at, for its side to see: a strike's highest. */
export function altitudeOf(state: SimState, world: World, flight: Flight): number | undefined {
  if (flight.altitudeFt !== undefined) return flight.altitudeFt
  return flight.mission === 'strike' || flight.mission === 'baseAttack' ? levelsOf(state, world, flight)[0]?.altitudeFt : undefined
}

/** What the aircraft of a patrol climb on the mean, in feet a minute. */
export function climbOf(state: SimState, world: World, flight: Flight): number {
  let sum = 0
  let count = 0
  for (const part of partsOf(state, world, flight)) {
    sum += part.count * (part.aircraft.climbFtPerMin ?? DEFAULT_CLIMB_FT_PER_MIN)
    count += part.count
  }
  return count > 0 ? sum / count : DEFAULT_CLIMB_FT_PER_MIN
}

/** The share of a patrol's fighters that get up to a height in the time there is. At their own height or under it, all of them. */
export function reach(climbFtPerMin: number, minutes: number, fromFt: number, toFt: number): number {
  return toFt <= fromFt ? 1 : Math.min(1, (climbFtPerMin * Math.max(0, minutes)) / (toFt - fromFt))
}

/** The height a patrol stands at. */
export function stationOf(state: SimState, world: World, patrol: Flight): number {
  return patrol.altitudeFt ?? practiceFor(state, world, patrol.home).patrol.capFt
}

/** Whether a patrol standing at a height sees aircraft at another. */
export const seesLevel = (stationFt: number, altitudeFt: number): boolean => Math.abs(altitudeFt - stationFt) <= SIGHT_LEVEL_FT

/** A patrol's fighters not in a fight, or finding their way back to station from one. */
export function freeFighters(state: SimState, patrol: Flight, besides?: number): number {
  let busy = 0
  for (const each of patrol.committed ?? []) if (each.until > state.time && each.raid !== besides) busy += each.count
  return Math.max(0, flightCount(patrol) - busy)
}

/** When fighters committed to a raid are through with it, before they form up and climb back. */
const throughAt = (state: SimState, world: World, patrol: Flight, each: { altitudeFt: number; until: SimTime }): SimTime => each.until - REFORM_SECONDS - (Math.max(0, stationOf(state, world, patrol) - each.altitudeFt) / climbOf(state, world, patrol)) * 60

/**
 * A patrol's fighters that will be through with an earlier low raid by a time, and are still down there: out of place for
 * anything high, and well placed for the next low raid. At Midway the same patrol met Torpedo Eight, then Torpedo Six
 * and Torpedo Three within the hour, and was not back at height for the dive bombers.
 */
export function lowFighters(state: SimState, world: World, patrol: Flight, by: SimTime): number {
  let low = 0
  for (const each of patrol.committed ?? []) if (each.until > state.time && each.altitudeFt <= LOW_FT && throughAt(state, world, patrol, each) <= by) low += each.count
  return Math.min(low, flightCount(patrol) - freeFighters(state, patrol))
}

/** Takes so many of them off the raid they were on, to be committed to the next. */
export function moveOn(state: SimState, world: World, patrol: Flight, by: SimTime, count: number): void {
  let left = count
  patrol.committed = (patrol.committed ?? []).flatMap(each => {
    if (left <= 0 || each.altitudeFt > LOW_FT || throughAt(state, world, patrol, each) > by) return [each]
    const taken = Math.min(left, each.count)
    left -= taken
    return taken < each.count ? [{ ...each, count: each.count - taken }] : []
  })
}

/** Commits fighters to a raid at a height until its last drop, and until they have formed up and climbed back. */
export function commit(state: SimState, world: World, patrol: Flight, raid: Flight, count: number, altitudeFt: number, lastDrop: SimTime): void {
  if (count <= 0) return
  const up = Math.max(0, stationOf(state, world, patrol) - altitudeFt) / climbOf(state, world, patrol)
  const until = lastDrop + REFORM_SECONDS + up * 60
  patrol.committed = [...(patrol.committed ?? []).filter(each => each.until > state.time), { raid: raid.id, count, altitudeFt, until }]
}
