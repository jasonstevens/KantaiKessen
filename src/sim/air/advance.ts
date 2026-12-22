import type { GameData } from '../data/schema.ts'
import { classOf, isUnderWay, knotsMade, maxSpeedKnots } from '../logistics/fuel.ts'
import type { SimState } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { bearingDegrees } from '../world/geometry.ts'
import { weatherAt } from '../world/weather.ts'
import { flightCount, isAirborne } from './squadrons.ts'
import { DECK_WIND_KNOTS, TURN_BEFORE_SECONDS, WIND_HOLD_SECONDS, windOverDeck } from './wind.ts'

/**
 * A carrier force's advance (`doc/simulation/air.md`, "Into the wind"): with aircraft of its own up, it steams its
 * route between turns into the wind faster than it was ordered, to be where it was ordered to be in the end. It keeps
 * no reckoning of the ground lost: it goes by the share of the time that its flights' work will hold it to the wind.
 */

/** How long a carrier's flight is away, launch to landing: the middle of the five carrier battles' flights as they are flown here is 3 to 4 hours, a patrol's longer. */
const AWAY_SECONDS = 4 * 3600
/** Of a flight's launch and landing: each aircraft's off and on again, launched at 30 seconds and landed at 40 (`flights.ts`). */
const EACH_SECONDS = 70
/** No force reckons on more of its time into the wind than this: beyond it, the ground is lost (judgement). */
const MOST_TURNED = 0.6
/** The most it steams at to make good its advance: what a carrier force kept up for hours, not its trial speed (judgement). */
const MAKING_GOOD_KNOTS = 25

/** The share of its time a force's flights now up will have it into the wind: its busiest carrier's, as they turn together. */
function shareTurned(state: SimState, data: GameData, taskForce: TaskForce): number {
  const decks = taskForce.shipIds.filter(id => classOf(data, id)?.aircraft.flightDeck)
  if (decks.length === 0) return 0
  const work = new Map<string, number>()
  const turns = new Set<string>()
  for (const flight of state.flights) {
    if (flight.side !== taskForce.side || !('shipId' in flight.home) || !isAirborne(flight)) continue
    const id = flight.home.shipId
    if (!decks.includes(id)) continue
    // A search goes up together and is a flight for each of its lines: one turn for all.
    const turn = `${id} ${flight.mission}`
    work.set(id, (work.get(id) ?? 0) + flightCount(flight) * EACH_SECONDS + (turns.has(turn) ? 0 : TURN_BEFORE_SECONDS + 2 * WIND_HOLD_SECONDS))
    turns.add(turn)
  }
  return Math.min(MOST_TURNED, Math.max(0, ...work.values()) / AWAY_SECONDS)
}

/** The speed a force makes now: `knotsMade`, or more along its route where its carriers' turns into the wind have to be made good. */
export function speedMade(state: SimState, data: GameData, taskForce: TaskForce): number {
  const ordered = knotsMade(taskForce)
  const next = taskForce.route[0]
  if (!next || !isUnderWay(taskForce) || taskForce.intoWind || taskForce.keepingClear || taskForce.holdCourse || taskForce.submerged || taskForce.tows || ordered >= MAKING_GOOD_KNOTS) return ordered
  const share = shareTurned(state, data, taskForce)
  if (share === 0) return ordered
  const weather = weatherAt(state.seed, state.time, taskForce.position)
  const heading = bearingDegrees(taskForce.position, next)
  // With the wind it wants on its own course it never turns.
  if (windOverDeck(ordered, heading, weather) >= DECK_WIND_KNOTS.launch) return ordered
  const turned = Math.max(ordered, DECK_WIND_KNOTS.launch - weather.windKnots)
  const along = turned * Math.cos(((weather.windFrom - heading) * Math.PI) / 180)
  const wanted = (ordered - share * along) / (1 - share)
  return Math.max(ordered, Math.min(wanted, MAKING_GOOD_KNOTS, maxSpeedKnots(data, taskForce) ?? ordered))
}
