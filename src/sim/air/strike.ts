import type { SimTime } from '../core/clock.ts'
import type { SimState, World } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { bearingDegrees, distanceNmi } from '../world/geometry.ts'
import { weatherAt } from '../world/weather.ts'
import { type AttackResult, CAP_COVER_NMI, addRun, divedAway, meetRaid, planSections, reportAttack, runSection, shipTargets } from './attack.ts'
import { chance, flightCount } from './squadrons.ts'
import type { AttackKind, Flight } from './types.ts'

/**
 * A strike on ships at sea, followed as it went in (`doc/simulation/air.md`, "Strikes as they went in"): the target's
 * fighter patrol meets it on the way in, then it goes in section by section over the next minutes, each section at
 * its own moment and from its own bearing, until the last is through and it turns for home. The arithmetic of each
 * part is `attack.ts`'s; this file gives it its timeline and its places.
 */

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
  dive: { first: 120, apart: 30 },
  level: { first: 150, apart: 15 },
  torpedo: { first: 180, apart: 40 },
}

/** Torpedo bombers come in on either bow this far off the force's heading, alternately, so she can't turn away from both. */
const TORPEDO_BOW_DEGREES = 40
/** Dive bomber sections come down from bearings spread this far either side of the way the strike came in. */
const DIVE_SPREAD_DEGREES = 20

/**
 * The hits a section's crews believe they made beyond those they did, for each aircraft that went in: claims ran well
 * ahead of hits. Each section claims hits of its own kind (judgement; until 12 December 2026 a strike claimed 0.06
 * false bomb hits and 0.03 false torpedo hits for each aircraft whatever it carried, which these add up to).
 */
const FALSE_CLAIMS = 0.09

/**
 * On its way in on a force it has found: once the raid has been seen coming and is within the patrol's reach, the
 * patrol meets it. A raid not seen in time is met only as it begins its attack, by the share of the patrol that
 * happens to be placed for it.
 */
export function approach(state: SimState, world: World, flight: Flight, taskForce: TaskForce): void {
  if (flight.met || !flight.armed || flight.detected === undefined) return
  if (distanceNmi(flight.position, taskForce.position) > CAP_COVER_NMI) return
  flight.met = meetRaid(state, world, flight, taskForce)
}

/** The strike has reached the force: the patrol meets it now if it hasn't yet, and its sections are told off for their runs. */
export function beginAttack(state: SimState, world: World, flight: Flight, taskForce: TaskForce): void {
  if (divedAway(state, world, flight, taskForce)) {
    flight.armed = false
    turnHomeAfter(flight)
    return
  }
  const before = flightCount(flight) + (flight.met?.raidLost ?? 0)
  flight.met ??= meetRaid(state, world, flight, taskForce)
  const began = state.time
  const from = bearingDegrees(taskForce.position, flight.position)
  const way = Number.isFinite(from) ? from : 0
  const sections = shipTargets(state, world, taskForce).length === 0 ? [] : planSections(state, world, flight, false, (kind, nth) => ({ at: releaseTime(began, kind, nth), from: comesInFrom(kind, nth, way, taskForce.heading) }))
  flight.attack = { taskForceId: taskForce.id, began, approach: way, before, sections }
  flight.phase = 'attacking'
  stepAttack(state, world, flight)
}

/** When a section of a kind strikes: the first of its kind after the time it takes to get placed, the rest after it. */
export function releaseTime(began: SimTime, kind: AttackKind, nth: number): SimTime {
  return began + RELEASE[kind].first + nth * RELEASE[kind].apart
}

/** The bearing from the target a section comes in on. */
export function comesInFrom(kind: AttackKind, nth: number, approachBearing: number, heading: number): number {
  if (kind === 'torpedo') return (heading + (nth % 2 === 0 ? TORPEDO_BOW_DEGREES : -TORPEDO_BOW_DEGREES) + 360) % 360
  if (kind === 'dive') return (approachBearing + ((nth % 3) - 1) * DIVE_SPREAD_DEGREES + 360) % 360
  return approachBearing
}

/** Over the force: each section whose moment has come goes in, and once the last is through the strike turns for home. */
export function stepAttack(state: SimState, world: World, flight: Flight): void {
  const attack = flight.attack
  if (!attack || attack.ended !== undefined) return
  const taskForce = state.taskForces.find(candidate => candidate.id === attack.taskForceId)
  if (taskForce) flight.position = { ...taskForce.position }
  const due = attack.sections.filter(section => !section.run && section.at <= state.time).sort((a, b) => a.at - b.at)
  if (taskForce && due.length > 0) {
    // Her speed and guns as they are now: a ship slowed or silenced by the sections before is easier for the next.
    const targets = shipTargets(state, world, taskForce)
    const weather = weatherAt(state.seed, state.time, taskForce.position)
    for (const section of due) {
      const run = runSection(state, world, flight, section, targets, flight.met?.harried ?? false, false, weather)
      if (!run) continue
      run.claimed = run.bombHits + run.torpedoHits + chance(state, run.dropped * FALSE_CLAIMS)
      section.run = run
    }
  }
  // Done when every section has gone in, or there is nothing left to go in against.
  const waiting = attack.sections.some(section => !section.run && section.at > state.time)
  if (taskForce && waiting && shipTargets(state, world, taskForce).some(target => !target.ship.sunk)) return
  finishAttack(state, world, flight, taskForce)
}

/** The last section is through: the reports go out and the strike turns for home. */
function finishAttack(state: SimState, world: World, flight: Flight, taskForce: TaskForce | undefined): void {
  const attack = flight.attack
  if (!attack) return
  attack.ended = state.time
  const result: AttackResult = { bombHits: 0, torpedoHits: 0, flakLost: 0, attacked: 0, hit: new Map() }
  const claimed = { bombs: 0, torpedoes: 0 }
  for (const section of attack.sections) {
    if (!section.run) continue
    addRun(result, section.run)
    const falsely = section.run.claimed - section.run.bombHits - section.run.torpedoHits
    claimed.bombs += section.run.bombHits + (section.kind === 'torpedo' ? 0 : falsely)
    claimed.torpedoes += section.run.torpedoHits + (section.kind === 'torpedo' ? falsely : 0)
  }
  if (taskForce) reportAttack(state, world, flight, taskForce, result, claimed, attack.before, flight.met)
  else flight.report = 'The ships it went for were gone.'
  flight.armed = false
  turnHomeAfter(flight)
}

function turnHomeAfter(flight: Flight): void {
  flight.phase = 'returning'
  flight.waypoints = []
  delete flight.shadowing
}
