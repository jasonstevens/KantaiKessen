import { boatsIn, dive } from '../combat/submarine.ts'
import { loseBoat, shake } from '../combat/submarineHunt.ts'
import { antiSubmarineFor, crewOf, practiceOf } from '../combat/submarinePractice.ts'
import { nextRandom } from '../core/random.ts'
import type { AircraftRole, Navy } from '../data/schema.ts'
import { shipRecord } from '../data/ships.ts'
import { reportBoats } from '../detect/contacts.ts'
import type { SimState, World } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { nearbyOf } from '../world/nearby.ts'
import { lightAt } from '../world/sky.ts'
import { weatherAt } from '../world/weather.ts'
import { available } from './squadrons.ts'

/**
 * Aircraft against submarines (`doc/simulation/air.md`, "Against submarines"). The patrols a field or a carrier keeps up
 * over the water about it, and over its side's forces in reach, are reckoned by the hour as so much sea looked over: a
 * boat on the surface in it may be seen. Most see the aircraft first and dive; one caught is attacked. Either way she is
 * down for a while, and that does her more harm than the bombs: down she can't charge, nor run round a convoy.
 */

/** A field keeps this share of the aircraft it has for it flying at once by day, and a carrier no more than so many. Judgement. */
const UP_SHARE = 1 / 6
const CARRIER_UP = 3
/** A field's cover the sea this far out, or half of them the sea about the forces of their side within that; a carrier's, the sea about her own. Judgement. */
const COVERS_NMI = 150
const ABOUT_FORCE_NMI = 20
/** How far off an aircraft makes out a boat on the surface, at most, and how fast it patrols. Judgement. */
const SEES_NMI = 5
const PATROL_KNOTS = 110
/** A boat is still on the surface when the aircraft reaches her this often; half as often with a radar that warns her, and half as often again with a green crew. Judgement. */
const CAUGHT = 0.25
const WARNED_CAUGHT = 0.5
const GREEN_CAUGHT = 1.5
/** She stays under this long after. */
export const DOWN_SECONDS = 1800

/** The roles that fly against submarines from a field; from a carrier's deck any but fighters do. */
const FROM_FIELDS: ReadonlySet<AircraftRole> = new Set(['floatplane', 'flyingBoat', 'levelBomber'])

/** Whether an aircraft that comes on a boat finds her still up. */
export function caughtUp(state: SimState, world: World, boats: TaskForce): boolean {
  const boat = boatsIn(state, boats)[0]
  if (!boat) return false
  const chance = CAUGHT * (practiceOf(world.data, boat, state.time).airWarning ? WARNED_CAUGHT : 1) * (crewOf(boat) === 'green' ? GREEN_CAUGHT : 1)
  return nextRandom(state.random, state.seed, 'submarine') < chance
}

/** Those who look over a piece of sea: where, how far round, how many aircraft at once, and whose. */
interface Patrol {
  position: Position
  radiusNmi: number
  up: number
  navy: Navy
  force?: TaskForce
}

function patrolsOf(state: SimState, world: World, side: TaskForce['side']): Patrol[] {
  const navy: Navy = side === 'japan' ? 'japan' : 'unitedStates'
  const patrols: Patrol[] = []
  const fields = new Map<string, number>()
  const decks = new Map<string, number>()
  for (const squadron of state.squadrons) {
    if (squadron.side !== side || squadron.strength === 0) continue
    const role = world.data.aircraft[squadron.aircraft]?.role
    if (!role) continue
    if ('baseId' in squadron.home) {
      if (FROM_FIELDS.has(role)) fields.set(squadron.home.baseId, (fields.get(squadron.home.baseId) ?? 0) + available(state, squadron))
    } else if (role !== 'fighter') decks.set(squadron.home.shipId, (decks.get(squadron.home.shipId) ?? 0) + available(state, squadron))
  }
  const forces = state.taskForces.filter(force => force.side === side && force.submerged === undefined)
  for (const [shipId, count] of decks) {
    const force = forces.find(each => each.shipIds.includes(shipId))
    if (force) patrols.push({ position: force.position, radiusNmi: ABOUT_FORCE_NMI, up: Math.min(CARRIER_UP, count * UP_SHARE), navy: shipRecord(world.data, shipId)?.navy ?? navy, force })
  }
  for (const [baseId, count] of fields) {
    const base = state.bases.find(each => each.id === baseId && each.side === side)
    const at = world.data.bases[baseId]?.position
    if (!base || !at || count === 0) continue
    const up = count * UP_SHARE
    // Half of them over the forces in reach, shared among them.
    const covered = forces.filter(force => force.route.length > 0 && Math.abs(force.position.lat - at.lat) * 60 <= COVERS_NMI && distanceNmi(force.position, at) <= COVERS_NMI)
    for (const force of covered) patrols.push({ position: force.position, radiusNmi: ABOUT_FORCE_NMI, up: up / 2 / covered.length, navy, force })
    patrols.push({ position: at, radiusNmi: COVERS_NMI, up: covered.length > 0 ? up / 2 : up, navy })
  }
  return patrols
}

/** Each hour of daylight: the aircraft that look for submarines find some of those on the surface, attack a few, and keep them down. */
export function hourOfAntiSubmarine(state: SimState, world: World): void {
  const up = state.taskForces.filter(boats => boats.submerged === false && boats.shipIds.length > 0 && lightAt(state.time, boats.position).daylight >= 0.5)
  if (up.length === 0) return
  for (const side of ['allies', 'japan'] as const) {
    const theirs = up.filter(boats => boats.side !== side)
    if (theirs.length === 0) continue
    const patrols = patrolsOf(state, world, side)
    const near = nearbyOf(patrols, COVERS_NMI / 60, lat => (COVERS_NMI * 1.1) / 60 / Math.max(0.01, Math.cos((Math.min(85, Math.abs(lat) + 2.5) * Math.PI) / 180)))
    for (const boats of theirs) {
      const sees = Math.min(SEES_NMI, weatherAt(state.seed, state.time, boats.position).visibilityNmi / 2)
      let missed = 1
      let by: Patrol | undefined
      for (const patrol of near(boats.position)) {
        if (distanceNmi(patrol.position, boats.position) > patrol.radiusNmi) continue
        missed *= Math.exp((-patrol.up * 2 * sees * PATROL_KNOTS) / (Math.PI * patrol.radiusNmi ** 2))
        by ??= patrol
      }
      const roll = nextRandom(state.random, state.seed, 'submarine')
      if (!by || roll < missed) continue
      found(state, world, boats, by)
    }
  }
}

/** An aircraft has come on a boat: she goes down, in time or not. */
function found(state: SimState, world: World, boats: TaskForce, by: Patrol): void {
  const side = boats.side === 'japan' ? 'allies' : 'japan'
  const caught = caughtUp(state, world, boats)
  reportBoats(state, side, boats)
  if (caught) attackBoat(state, world, boats, side, by.navy)
  if (!state.taskForces.includes(boats)) return
  dive(boats, true, true)
  boats.keptDown = state.time + DOWN_SECONDS
}

/** One aircraft's attack on a boat it has caught on the surface. */
export function attackBoat(state: SimState, world: World, boats: TaskForce, side: TaskForce['side'], navy: Navy, count = 1): void {
  const boat = boatsIn(state, boats)[0]
  if (!boat) return
  const { sinks, damages } = antiSubmarineFor(world.data, navy, state.time).aircraft
  const kills = 1 - (1 - sinks) ** count
  const roll = nextRandom(state.random, state.seed, 'submarine')
  if (roll < kills) loseBoat(state, world, boats, boat, side, 'Bombed by aircraft', { by: 'aircraft', hunters: 0 }, 'Aircraft: a submarine', 'aircraft')
  else if (roll > 1 - (1 - (1 - damages) ** count)) shake(state, boat, boats)
}
