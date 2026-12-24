import { nextRandom } from '../core/random.ts'
import type { GameData, ShipClass } from '../data/schema.ts'
import { classOf } from '../logistics/fuel.ts'
import type { ShipState, SimState, World } from '../state.ts'
import { YARDS_PER_NMI, bearingTo, rangeYards, turnTo } from './kinematics.ts'
import { ARMING_YARDS, GYRO_DEGREES, JUDGED, SNAP_SHOT, leadCourse, settingFor, tubesOf } from './torpedo.ts'

/**
 * A submarine's tubes (`doc/simulation/torpedoes.md`, "A submarine's"). Her first group fires ahead and her second astern,
 * as her class has them; any other, as the Dutch boats' outside the hull, fires ahead.
 */

export type End = 'bow' | 'stern'
const endOf = (group: number): End => (group === 1 ? 'stern' : 'bow')

/** An end bears within this of the target's meeting course with a computer that sets each torpedo's turn, and within this without one (judgement). */
const BEARS_WITH_PLOT = 60
const BEARS_WITHOUT = 20
/** A spread covers this many of the target's lengths. Judgement. */
const COVERS_LENGTHS = 1.2
/** Each end loads a torpedo from its reloads in so long. Judgement. */
const LOADS_EVERY_SECONDS = 600

/** The torpedoes loaded at an end, or at both. */
export function loadedIn(data: GameData, boat: ShipState, end?: End): number {
  const shipClass = classOf(data, boat.id)
  return shipClass ? tubesOf(boat, shipClass).reduce((sum, count, group) => sum + (end === undefined || endOf(group) === end ? count : 0), 0) : 0
}

/** All the torpedoes she has left. */
export function torpedoesLeft(data: GameData, boat: ShipState): number {
  return loadedIn(data, boat) + (boat.reloads ?? []).reduce((sum, count) => sum + count, 0)
}

/** A boat loads her tubes again, one torpedo at a time at each end. */
export function reloadBoat(state: SimState, data: GameData, boat: ShipState): void {
  const shipClass = classOf(data, boat.id)
  if (!shipClass || !boat.tubes || !boat.reloads) return
  shipClass.torpedoes.forEach((group, index) => {
    const tubes = boat.tubes as number[]
    const reloads = boat.reloads as number[]
    if ((tubes[index] ?? 0) >= group.mounts * group.tubes || (reloads[index] ?? 0) <= 0) return
    const loads = (boat.loadsAt ??= shipClass.torpedoes.map(() => null))
    if (loads[index] == null) loads[index] = state.time + LOADS_EVERY_SECONDS
    else if (loads[index] <= state.time) {
      tubes[index]!++
      reloads[index]!--
      loads[index] = null
    }
  })
}

/** The end that bears on a target now, with torpedoes loaded in it and the target within their run; the better aimed of two. */
export function bearingEnd(world: World, boat: ShipState, shipClass: ShipClass, target: ShipState, plot: boolean): End | undefined {
  if (!boat.battle || !target.battle) return undefined
  const yards = rangeYards(boat.battle.position, target.battle.position)
  let best: { end: End; off: number } | undefined
  shipClass.torpedoes.forEach((group, index) => {
    const torpedo = world.data.torpedoes[group.torpedo]
    const setting = torpedo && (boat.tubes?.[index] ?? group.mounts * group.tubes) > 0 ? settingFor(torpedo, yards) : undefined
    if (!setting || !boat.battle || !target.battle) return
    const course = leadCourse(boat.battle.position, target.battle.position, target.battle.heading, target.battle.speedKnots, setting.knots)
    if (course === undefined) return
    const end = endOf(index)
    const off = Math.abs(turnTo((boat.battle.heading + (end === 'stern' ? 180 : 0)) % 360, course))
    if (off <= (plot ? BEARS_WITH_PLOT : BEARS_WITHOUT) && (!best || off < best.off)) best = { end, off }
  })
  return best?.end
}

export interface Fired {
  spread: number
  count: number
}

/**
 * Fires a spread from one end at a target, by the boat's solution on her: the errors a destroyer's director makes of the
 * target's course and speed, halved by a computer that plots her. The spread covers a little more than her length.
 */
export function launchSpread(state: SimState, world: World, boat: ShipState, shipClass: ShipClass, target: ShipState, end: End, wanted: number, plot: boolean, night: boolean): Fired | undefined {
  const own = boat.battle
  const enemy = target.battle
  const lengthM = classOf(world.data, target.id)?.dimensions.lengthM ?? 120
  if (!own || !enemy) return undefined
  const tubes = tubesOf(boat, shipClass)
  const yards = rangeYards(own.position, enemy.position)
  const random = (): number => nextRandom(state.random, state.seed, 'submarine')
  const judged = JUDGED[night ? 'night' : 'day']
  const wrong = (plot ? 0.5 : 1) * (SNAP_SHOT - (SNAP_SHOT - 1) * Math.min(1, own.solution / 0.6))
  const heading = enemy.heading + (random() + random() - 1) * judged.course * wrong
  const knots = enemy.speedKnots * (1 + (random() + random() - 1) * judged.speed * wrong)
  const spread = state.nextId++
  const loads = shipClass.torpedoes.map((_, index) => (endOf(index) === end ? (tubes[index] ?? 0) : 0))
  const count = Math.min(wanted, loads.reduce((sum, each) => sum + each, 0))
  let n = 0
  shipClass.torpedoes.forEach((group, index) => {
    const torpedo = world.data.torpedoes[group.torpedo]
    const setting = torpedo && settingFor(torpedo, yards)
    if (!torpedo || !setting) return
    const course = leadCourse(own.position, enemy.position, heading, knots, setting.knots)
    if (course === undefined) return
    // Seen from where she fires, her target is as wide as she lies across the torpedoes' way.
    const across = Math.max(0.3, Math.abs(Math.sin(((course - enemy.heading) * Math.PI) / 180)))
    const wide = (Math.atan2(lengthM * 1.0936 * COVERS_LENGTHS * across, yards) * 180) / Math.PI
    const circles = torpedo.faults.find(fault => fault.effect === 'circular')?.share ?? 0
    for (let left = loads[index] as number; left > 0 && n < count; left--, n++) {
      const astray = circles > 0 && random() < circles
      state.torpedoes.push({
        id: state.nextId++,
        side: boat.side,
        firerId: boat.id,
        torpedo: group.torpedo,
        position: { ...own.position },
        course: (course + (random() * 2 - 1) * GYRO_DEGREES + (count > 1 ? (n / (count - 1) - 0.5) * wide : 0) + 360) % 360,
        knots: setting.knots,
        runLeftNmi: setting.rangeYards / YARDS_PER_NMI,
        armsInNmi: ARMING_YARDS / YARDS_PER_NMI,
        spread,
        ...(astray && { circles: random() < 0.5 ? -CIRCLES_DEGREES : CIRCLES_DEGREES }),
      })
      tubes[index]!--
    }
  })
  return n > 0 ? { spread, count: n } : undefined
}
/** A torpedo with its rudder jammed turns this fast, in degrees a second: a circle of some 300 yards at 46 knots. Judgement. */
const CIRCLES_DEGREES = 5

/** The meeting course of a boat's torpedoes, for her to point an end at. */
export function aimCourse(world: World, boat: ShipState, shipClass: ShipClass, target: ShipState): number | undefined {
  const group = shipClass.torpedoes[0]
  const torpedo = group && world.data.torpedoes[group.torpedo]
  if (!torpedo || !boat.battle || !target.battle) return undefined
  const setting = settingFor(torpedo, rangeYards(boat.battle.position, target.battle.position))
  return setting ? leadCourse(boat.battle.position, target.battle.position, target.battle.heading, target.battle.speedKnots, setting.knots) : bearingTo(boat.battle.position, target.battle.position)
}
