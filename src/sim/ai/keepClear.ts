import { runOn } from '../air/aim.ts'
import { holdsCourse, inPort } from '../air/wind.ts'
import { underAirAttack } from '../air/action.ts'
import type { ShipType } from '../data/schema.ts'
import { type Contact, DETECT_EVERY_SECONDS } from '../detect/contacts.ts'
import { TOW_KNOTS, classOf, maxSpeedKnots } from '../logistics/fuel.ts'
import type { ShipState, SimState, World } from '../state.ts'
import { type Mission, type TaskForce, rejoinRoute } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { segmentIsClear } from '../world/landMask.ts'
import { isAuto } from './battleAi.ts'

/**
 * Carriers keep out of gun range (`doc/ai.md`, "Carriers keep clear"). A carrier fights with her aircraft, and her
 * commander kept enemy surface ships at a distance: Spruance stood east on the night of 4 June 1942, not "justified in
 * risking a night encounter with possibly superior enemy forces"; Fletcher put aside a surface attack on 7 May and
 * again on the 8th; Nagumo turned north at Santa Cruz "to open range"; and the American carriers drew off south from
 * the Japanese battleships on the night of 24 August.
 */

/**
 * How far a force with a carrier keeps from enemy warships it knows of, in nautical miles. Judgement: a gun action
 * opens at 50 (`combat/engagement.ts`), and the other 50 are what a force of 30 knots covers in the hour and three
 * quarters it takes to bring a strike down and get away. It is less than the 120 the staff ever strikes from.
 */
export const KEEP_CLEAR_NMI = 100
/** A report older than this no longer says where the enemy is well enough to steer by (judgement). */
const STALE_SECONDS = 6 * 3600
/** How far ahead he looks: at each of these times the enemy must still be far enough off. */
const LOOKS_SECONDS = [1800, 3600]
/** Nearer than this share of the distance, he goes at his best speed. */
const PRESSED_SHARE = 0.75
/** What he keeps clear at otherwise, if his force is slower than that on its route. */
const CLEARING_KNOTS = 20
/** Warships that could sink a carrier with guns or torpedoes. In name order. */
const DANGEROUS: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship', 'destroyer', 'heavyCruiser', 'lightCruiser'])
/** What can't be put off for it: a landing, and ships that go with others or to them. In name order. */
const BOUND: ReadonlySet<Mission['kind']> = new Set(['escort', 'fuel', 'invade', 'leave', 'reinforce'])

/** Whether a force has a carrier to lose: a ship with a flight deck, not abandoned. */
export function hasCarrier(world: World, ships: readonly ShipState[]): boolean {
  return ships.some(ship => ship.damage?.abandoned === undefined && classOf(world.data, ship.id)?.aircraft.flightDeck !== undefined)
}

/** Whether ships of these types, as reported, are ones to keep a carrier from; ships of no known type are. */
export function dangerous(types: Partial<Record<ShipType, number>> | undefined): boolean {
  return types === undefined || Object.entries(types).some(([type, count]) => count > 0 && DANGEROUS.has(type as ShipType))
}

/** How near the enemy would come over the next hour, at its nearest, if the force steered so. */
function nearest(threats: readonly Contact[], time: number, from: Position, heading: number, knots: number): number {
  let least = Infinity
  for (const seconds of LOOKS_SECONDS) {
    const at = destination(from, heading, (knots * seconds) / 3600)
    for (const threat of threats) least = Math.min(least, distanceNmi(at, runOn(threat, time, seconds)))
  }
  return least
}

/** The course and speed that keep a force clear of what it knows of, or undefined where its own way does. */
function clearing(state: SimState, world: World, taskForce: TaskForce): { heading: number; speedKnots: number } | undefined {
  const from = taskForce.position
  const reach = KEEP_CLEAR_NMI + 80
  const threats = state.contacts.filter(contact => contact.side === taskForce.side && (contact.held || state.time - contact.lastSeen <= STALE_SECONDS) && Math.abs(contact.position.lat - from.lat) < 7 && dangerous(contact.estimate.types) && distanceNmi(from, runOn(contact, state.time, 0)) < reach)
  if (threats.length === 0) return undefined
  const next = taskForce.route[0]
  const under = next !== undefined && taskForce.speedKnots > 0
  const wanted = next && distanceNmi(from, next) > 1e-6 ? bearingDegrees(from, next) : taskForce.heading
  if (nearest(threats, state.time, from, wanted, under ? taskForce.speedKnots : 0) >= KEEP_CLEAR_NMI) return undefined
  const top = Math.min(maxSpeedKnots(world.data, taskForce) ?? taskForce.speedKnots, taskForce.tows ? TOW_KNOTS : Infinity)
  const now = Math.min(...threats.map(threat => distanceNmi(from, runOn(threat, state.time, 0))))
  const speedKnots = now < KEEP_CLEAR_NMI * PRESSED_SHARE ? top : Math.min(top, Math.max(CLEARING_KNOTS, taskForce.speedKnots))
  let best: { heading: number; nmi: number } | undefined
  // The smallest turn from its way that keeps the distance; or, where none does, the one that keeps the most of it.
  for (let turn = 0; turn <= 180; turn += 15) {
    for (const heading of turn === 0 || turn === 180 ? [wanted + turn] : [wanted + turn, wanted - turn]) {
      const course = (heading + 360) % 360
      if (!segmentIsClear(world.mask, from, destination(from, course, speedKnots))) continue
      const nmi = nearest(threats, state.time, from, course, speedKnots)
      if (!best || nmi > best.nmi) best = { heading: course, nmi }
    }
    if (best && best.nmi >= KEEP_CLEAR_NMI) break
  }
  return best && { heading: best.heading, speedKnots }
}

/**
 * Turns each force with a carrier that fights on its own away from enemy warships it knows of, before they are near,
 * or back to its way once they aren't. Looked at as often as sightings are. Its route is never changed, only waited on.
 */
export function keepClear(state: SimState, world: World): void {
  if (state.time % DETECT_EVERY_SECONDS !== 0) return
  const engaged = new Set([...state.engagements.flatMap(engagement => engagement.taskForceIds), ...underAirAttack(state)])
  for (const taskForce of state.taskForces) {
    const before = taskForce.keepingClear
    if (!before && !taskForce.shipIds.some(id => classOf(world.data, id)?.aircraft.flightDeck)) continue
    const free = isAuto(state, taskForce) && !taskForce.landing && !taskForce.convoy && !(taskForce.mission && BOUND.has(taskForce.mission.kind)) && holdsCourse(state, world, taskForce, engaged) === undefined && !inPort(state, world, taskForce)
    const run = free && hasCarrier(world, state.ships.filter(ship => ship.taskForceId === taskForce.id)) ? clearing(state, world, taskForce) : undefined
    if (run) taskForce.keepingClear = { ...run, since: before?.since ?? state.time }
    else if (before) {
      delete taskForce.keepingClear
      rejoinRoute(world.mask, taskForce)
    }
  }
}
