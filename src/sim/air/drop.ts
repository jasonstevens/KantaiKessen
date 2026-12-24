import { applyNearMiss } from '../combat/damage.ts'
import { YARDS_PER_NMI, bearingTo, offsetNmi, relativePosition } from '../combat/kinematics.ts'
import { leadCourse, reliability } from '../combat/torpedo.ts'
import type { Experience, Torpedo } from '../data/schema.ts'
import { classOf } from '../logistics/fuel.ts'
import type { ShipBattle, ShipState, SimState, World } from '../state.ts'
import { type Position, destination } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { EXPERIENCE_FACTOR, roll } from './squadrons.ts'
import type { AttackSection, Flight, SectionRun } from './types.ts'

/**
 * Bombs and torpedoes let go at a ship under way (`doc/simulation/air.md`, "The air action"): a dive bomber's bomb
 * falls where its pilot judged she would be, and hits if her hull is there; a torpedo goes into the water at a place
 * and on a course, and runs like any other. Neither has a chance to hit of its own: her helm and their errors make it.
 */

/** A dive section tips over on her this long before its bombs fall (judgement: a dive from about 15,000 feet). */
export const DIVE_SECONDS = 35
/** The last moment a dive bomber's sight is on her before its bomb strikes: the pull on the release, and about five seconds' fall from 1,500 to 2,000 feet (judgement). */
export const BOMB_LAG_SECONDS = 8
/** How wrong he is in what she will run in that time, as a share of it (judgement). */
const LEAD_ERROR = 0.2
/**
 * How far his bomb falls from where he meant it, across the line of his dive and along it. Judgement, set by thirteen
 * recorded attacks on carriers together, in which about 15 in 100 of those that went in hit (`action.test.ts`), and not by
 * how any battle comes out. In peace their mean error was half this: 40 to 45 metres in HMS Glorious's trials of 1939
 * (Smith, Dive Bomber!, as Wikipedia, "Dive bomber", quotes it).
 */
const DIVE_SIGMA_ACROSS_M = 40
const DIVE_SIGMA_ALONG_M = 95
/** A bomb this near her side is a near miss (judgement). */
const NEAR_MISS_M = 15

/** A torpedo section settles on its ship and turns in on her this long before it drops (judgement); the ship sees it. */
export const TORPEDO_RUN_IN_SECONDS = 60
/** Its aircraft drop this far apart, abreast (judgement). */
const TORPEDO_ABREAST_YARDS = 100
/**
 * How near a crew comes before it drops, and how much sooner it drops for each unit of the fire it flies through.
 * Judgement within the recorded drops of 1942: 500 to 1,200 yards at Lexington, 300 to 800 and over 1,000 at Hornet,
 * 1,000 to 2,000 at Enterprise, and one at Yorktown from 2,000 "in the face of the fire".
 */
const DROP_YARDS: Record<Experience, number> = { green: 800, trained: 500, veteran: 300 }
const DROP_YARDS_PER_FIRE = 20
const DROP_LEAST_YARDS = 300
const DROP_MOST_YARDS = 2000
/**
 * How wrong a pilot judges her speed (a share of it) and her heading, and how far he allows for the turn he sees.
 * Judgement, set by four recorded attacks (`action.test.ts`).
 */
const AIM_SPEED_ERROR = 0.4
const AIM_HEADING_ERROR_DEGREES = 30
const TURN_SEEN = 0
/** How far a torpedo runs off the course it was dropped on (judgement). */
const AIR_GYRO_DEGREES = 2

const METRES_PER_NMI = 1852

/** A roll round nothing with a spread of one, in a bell: twelve rolls summed, less six. */
export function bellRoll(state: SimState): number {
  let sum = -6
  for (let each = 0; each < 12; each++) sum += roll(state)
  return sum
}

/** A place against a ship's hull, in metres: forward of her middle, and to starboard. */
export function onHull(battle: Pick<ShipBattle, 'heading' | 'position'>, at: Position): { along: number; across: number } {
  const { east, north } = offsetNmi(battle.position, at)
  const h = (battle.heading * Math.PI) / 180
  return { along: (east * Math.sin(h) + north * Math.cos(h)) * METRES_PER_NMI, across: (east * Math.cos(h) - north * Math.sin(h)) * METRES_PER_NMI }
}

/** Where a pilot's sight comes off a ship so many seconds before he strikes, a dive bomber's unless given: on the place she will be if she holds on. */
export function sightOn(state: SimState, battle: Pick<ShipBattle, 'heading' | 'position' | 'speedKnots'>, lagSeconds = BOMB_LAG_SECONDS): Position {
  return destination(battle.position, battle.heading, ((battle.speedKnots * lagSeconds) / 3600) * (1 + LEAD_ERROR * bellRoll(state)))
}

/** A section's bombs fall at a ship: each about its pilot's mark, hits and near misses where her hull is now. `steady` is 1 for a trained crew nothing has spoiled the aim of. */
export function dropBombs(state: SimState, world: World, section: AttackSection, ship: ShipState, run: SectionRun, steady: number, bombKg: number, hit: (along: number) => void, warned: boolean): void {
  // The merchantmen that are only counts have no record of their own.
  const shipClass = classOf(world.data, ship.id)
  const battle = ship.battle
  if (!shipClass || !battle) return
  const mark = section.commit?.mark ?? sightOn(state, battle)
  const line = section.commit?.line ?? battle.heading
  const spread = 1 / Math.sqrt(Math.max(0.05, steady))
  const { lengthM, beamM } = shipClass.dimensions
  for (let plane = 0; plane < run.dropped; plane++) {
    if (ship.sunk) break
    const across = DIVE_SIGMA_ACROSS_M * spread * bellRoll(state)
    const along = DIVE_SIGMA_ALONG_M * spread * bellRoll(state)
    const on = onHull(battle, relativePosition(mark, line, along / METRES_PER_NMI, across / METRES_PER_NMI))
    const past = Math.max(0, Math.abs(on.along) - lengthM / 2)
    const beside = Math.max(0, Math.abs(on.across) - beamM / 2)
    const where = Math.min(1, Math.max(0, 0.5 - on.along / lengthM))
    if (past === 0 && beside === 0) {
      hit(where)
      run.bombHits++
    } else if (Math.hypot(past, beside) <= NEAR_MISS_M) {
      applyNearMiss({ state, world }, ship, bombKg, where, on.across > 0 ? 'starboard' : 'port', Math.hypot(past, beside), warned)
      run.nearMisses++
    }
  }
}

/** How far off a section drops, by its crews and the fire it flies through. */
export function dropRange(state: SimState, experience: Experience, fire: number): number {
  return Math.min(DROP_MOST_YARDS, Math.max(DROP_LEAST_YARDS, DROP_YARDS[experience] + DROP_YARDS_PER_FIRE * fire)) * (0.75 + 0.5 * roll(state))
}

/** A section's torpedoes go into the water at a ship. One that fails breaks up, dives or runs wild, and is not there. */
export function dropTorpedoes(state: SimState, raid: Flight, section: AttackSection, ship: ShipState, run: SectionRun, torpedoId: string, torpedo: Torpedo, experience: Experience): void {
  const battle = ship.battle
  const setting = torpedo.settings[0]
  const index = raid.attack?.sections.indexOf(section) ?? -1
  if (!battle || !setting) return
  const from = section.commit?.from ?? section.from
  const yards = section.dropYards ??= dropRange(state, experience, run.fire)
  const place = destination(battle.position, from, yards / YARDS_PER_NMI)
  run.from = place
  const skill = EXPERIENCE_FACTOR[experience]
  const seconds = (yards / YARDS_PER_NMI / setting.knots) * 3600
  const sighted = lightAt(state.time, battle.position).level === 'day'
  for (let plane = 0; plane < run.dropped; plane++) {
    if (roll(state) >= reliability(torpedo, state.time)) continue
    const position = destination(place, from + 90, ((plane - (run.dropped - 1) / 2) * TORPEDO_ABREAST_YARDS) / YARDS_PER_NMI)
    const knots = Math.max(0, battle.speedKnots * (1 + (AIM_SPEED_ERROR * bellRoll(state)) / skill))
    const heading = battle.heading + (AIM_HEADING_ERROR_DEGREES * bellRoll(state)) / skill + (TURN_SEEN * battle.turnRate * seconds) / 2
    const course = leadCourse(position, battle.position, heading, knots, setting.knots) ?? bearingTo(position, battle.position)
    state.torpedoes.push({
      id: state.nextId++,
      side: raid.side,
      firerId: 'shipId' in raid.home ? raid.home.shipId : raid.home.baseId,
      torpedo: torpedoId,
      position,
      course: (course + AIR_GYRO_DEGREES * bellRoll(state) + 360) % 360,
      knots: setting.knots,
      runLeftNmi: setting.rangeYards / YARDS_PER_NMI,
      ...(sighted && { sighted: true }),
      air: { flightId: raid.id, section: index },
    })
  }
}
