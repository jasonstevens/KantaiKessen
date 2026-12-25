import { condition, modelOf } from '../combat/damage.ts'
import { moveShip, offsetNmi, rangeYards, turnTo } from '../combat/kinematics.ts'
import type { ShipClass } from '../data/schema.ts'
import type { ShipState, SimState, Torpedo, World } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { HIGH_DIVE_DEGREES } from './crash.ts'
import { DIVE_SECONDS } from './drop.ts'
import { PUSH_OVER_SECONDS } from './height.ts'
import type { AttackSection } from './types.ts'

/** How a captain handles his ship under air attack (`doc/simulation/air.md`, "The helm"), where the player hasn't the conn. */

/** He looks at what is coming at her this often (judgement). */
export const HELM_EVERY_SECONDS = 5
/** How far ahead he runs her track and the torpedoes' against each other (judgement). */
const HELM_LOOK_SECONDS = 75
const LOOK_STEP_SECONDS = 3
/** He steers for torpedoes he has sighted within this far. */
const TORPEDOES_NEAR_YARDS = 2500
/** The headings he weighs. */
const HEADINGS = 24
const METRES_PER_NMI = 1852

/** The heading on which the fewest of these torpedoes hit her, then on which they miss by most, then the smallest turn. */
export function headingClearOf(ship: ShipState, shipClass: ShipClass, maxKnots: number, steering: boolean, torpedoes: readonly Torpedo[]): number {
  const battle = ship.battle
  if (!battle) return 0
  const start = battle.position
  const tracks = torpedoes.map(torpedo => {
    const { east, north } = offsetNmi(start, torpedo.position)
    const h = (torpedo.course * Math.PI) / 180
    return { east, north, ve: (Math.sin(h) * torpedo.knots) / 3600, vn: (Math.cos(h) * torpedo.knots) / 3600, seconds: (torpedo.runLeftNmi / torpedo.knots) * 3600 }
  })
  const { lengthM, beamM } = shipClass.dimensions
  let best: { heading: number; hits: number; miss: number; turn: number } | undefined
  for (let each = 0; each < HEADINGS; each++) {
    const heading = (battle.heading + (each * 360) / HEADINGS) % 360
    const trial = { ...battle, orderedHeading: heading, orderedSpeed: maxKnots }
    const nearest = tracks.map(() => Infinity)
    for (let seconds = LOOK_STEP_SECONDS; seconds <= HELM_LOOK_SECONDS; seconds += LOOK_STEP_SECONDS) {
      moveShip(trial, shipClass, maxKnots, steering, LOOK_STEP_SECONDS)
      const moved = offsetNmi(start, trial.position)
      const h = (trial.heading * Math.PI) / 180
      for (const [index, track] of tracks.entries()) {
        if (seconds > track.seconds) continue
        const east = (track.east + track.ve * seconds - moved.east) * METRES_PER_NMI
        const north = (track.north + track.vn * seconds - moved.north) * METRES_PER_NMI
        const past = Math.max(0, Math.abs(east * Math.sin(h) + north * Math.cos(h)) - lengthM / 2)
        const beside = Math.max(0, Math.abs(east * Math.cos(h) - north * Math.sin(h)) - beamM / 2)
        // Between two looks a torpedo runs its own length many times over: near enough is a hit.
        nearest[index] = Math.min(nearest[index] as number, Math.hypot(past, beside))
      }
    }
    const hits = nearest.filter(metres => metres <= 15).length
    const miss = Math.min(...nearest)
    const turn = Math.abs(turnTo(battle.heading, heading))
    if (!best || hits < best.hits || (hits === best.hits && (miss > best.miss + 1 || (Math.abs(miss - best.miss) <= 1 && turn < best.turn)))) best = { heading, hits, miss, turn }
  }
  return best?.heading ?? battle.heading
}

/** Orders the helm of each ship of a force that is under attack and that the player doesn't conn: from torpedoes in the water first, then from torpedo planes coming in, then from aircraft being flown into her, then from dive bombers coming down. */
export function helmUnderAttack(state: SimState, world: World, taskForce: TaskForce, ships: readonly ShipState[]): void {
  if (state.time % HELM_EVERY_SECONDS !== 0) return
  const coming: AttackSection[] = state.flights.flatMap(flight => (flight.attack?.taskForceId === taskForce.id ? flight.attack.sections.filter(section => section.commit && !section.run) : []))
  for (const ship of ships) {
    const battle = ship.battle
    const found = modelOf(world.data, ship.id)
    if (!battle || !found || ship.conned || ship.sunk || ship.damage?.abandoned !== undefined) continue
    const torpedoes = state.torpedoes.filter(torpedo => torpedo.side !== ship.side && torpedo.sighted && rangeYards(torpedo.position, battle.position) <= TORPEDOES_NEAR_YARDS)
    const on = coming.filter(section => section.commit?.shipId === ship.id)
    let heading: number | undefined
    if (torpedoes.length > 0) {
      const now = condition(found.shipClass, found.model, ship.damage)
      heading = headingClearOf(ship, found.shipClass, ship.fuelTons > 0 ? now.maxSpeedKnots : 0, now.steering, torpedoes)
    } else {
      const torpedoPlanes = on.filter(section => section.kind === 'torpedo').toSorted((a, b) => a.at - b.at)[0]
      const crashing = on.filter(section => section.kind === 'crash').toSorted((a, b) => a.at - b.at)[0]
      const divers = on.filter(section => section.kind === 'dive' && state.time >= section.at - Math.min(DIVE_SECONDS, PUSH_OVER_SECONDS)).toSorted((a, b) => a.at - b.at)[0]
      if (torpedoPlanes?.commit) {
        // Right ahead or right astern of her, whichever is the smaller turn.
        const from = torpedoPlanes.commit.from
        heading = Math.abs(turnTo(battle.heading, from)) <= 90 ? from : (from + 180) % 360
      } else if (crashing?.commit) {
        // Beam on to one coming down from a height: the narrow target is then along his dive, and most guns bear ("a single diver abeam",
        // COMINCH P-009, chapter VII); end on to one coming in low, whose line she then crosses narrowest.
        const from = crashing.commit.from
        const [one, other] = (crashing.diveDegrees ?? 0) >= HIGH_DIVE_DEGREES ? [from + 90, from - 90] : [from, from + 180]
        heading = ((Math.abs(turnTo(battle.heading, one)) <= Math.abs(turnTo(battle.heading, other)) ? one : other) + 360) % 360
      } else if (divers?.commit) {
        // Full helm towards the side they come down from.
        heading = (battle.heading + (turnTo(battle.heading, divers.commit.from) >= 0 ? 170 : -170) + 360) % 360
      }
    }
    if (heading === undefined) continue
    battle.orderedHeading = heading
    battle.orderedSpeed = found.shipClass.machinery.maxSpeedKnots
    // Her own until the next look; then she makes for her station again (`steer`).
    battle.combingUntil = state.time + HELM_EVERY_SECONDS + 1
  }
}
