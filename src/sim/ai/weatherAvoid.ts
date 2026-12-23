import { tell } from '../detect/messages.ts'
import type { SimState, World } from '../state.ts'
import { type TaskForce, moveTaskForce } from '../unit/taskForce.ts'
import { fromChartLon } from '../world/extent.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { isLand } from '../world/landMask.ts'
import { findRoute } from '../world/pathfinding.ts'
import { TROPICAL_STORM_KNOTS, type Typhoon, typhoonsAt } from '../world/typhoons.ts'

/**
 * The staff keeps its forces out of tropical storms (`doc/ai.md`, "Typhoons"): each hour it looks a day ahead along
 * each force's route and each storm's track, held at its present course and speed, and where they would meet it
 * steers the force away, to a point clear of the storm on the side away from its track (in the north the storm's
 * left, its navigable semicircle), and on to where it was going once that is reached. Forces the player commands
 * are the player's to keep clear.
 */

/** How far ahead the staff looks, and how often along the way. */
const LOOK_HOURS = 24
const STEP_HOURS = 2
/** How far beyond a storm's gales the staff keeps its forces. */
const MARGIN_NMI = 120
/** A force already turned away is steered afresh so often: a storm makes some 40 miles in the time. */
const AFRESH_HOURS = 3
/** How much further than that it sends a force it turns away. */
const CLEAR_NMI = 200

function stormAt(typhoon: Typhoon, hours: number): Position {
  return destination({ lat: typhoon.lat, lon: fromChartLon(typhoon.lon) }, typhoon.heading, typhoon.speedKnots * hours)
}

function danger(typhoon: Typhoon): number {
  return Math.max(150, typhoon.galeNmi) + MARGIN_NMI
}

/** The nearest a force comes to a storm over the next day, as each now steers, and when. */
function closest(taskForce: Pick<TaskForce, 'heading' | 'position' | 'route' | 'speedKnots'>, typhoon: Typhoon): { nmi: number; hours: number } {
  const ghost = { heading: taskForce.heading, position: { ...taskForce.position }, route: taskForce.route.map(point => ({ ...point })), speedKnots: taskForce.speedKnots }
  let best = { nmi: distanceNmi(ghost.position, stormAt(typhoon, 0)), hours: 0 }
  for (let hours = STEP_HOURS; hours <= LOOK_HOURS; hours += STEP_HOURS) {
    moveTaskForce(ghost, STEP_HOURS * 3600)
    const nmi = distanceNmi(ghost.position, stormAt(typhoon, hours))
    if (nmi < best.nmi) best = { nmi, hours }
  }
  return best
}

/** Whether the staff runs a force's movements. */
function staffSteers(state: SimState, taskForce: TaskForce): boolean {
  return taskForce.side !== state.human || taskForce.staff === true
}

/** Each hour: forces the staff runs that would sail into a storm are turned away from it. */
export function hourOfTyphoonAvoidance(state: SimState, world: World): void {
  const typhoons = typhoonsAt(state.seed, state.time).filter(typhoon => typhoon.windKnots >= TROPICAL_STORM_KNOTS)
  if (typhoons.length === 0) {
    for (const taskForce of state.taskForces) delete taskForce.avoiding
    return
  }
  const engaged = new Set(state.engagements.flatMap(engagement => engagement.taskForceIds))
  for (const taskForce of state.taskForces) {
    if (!staffSteers(state, taskForce) || engaged.has(taskForce.id) || taskForce.route.length === 0 || taskForce.outOfFuel) continue
    const threat = typhoons
      .map(typhoon => ({ typhoon, meeting: closest(taskForce, typhoon) }))
      .filter(({ typhoon, meeting }) => meeting.nmi < danger(typhoon))
      .sort((a, b) => a.meeting.nmi - b.meeting.nmi)[0]
    if (!threat) {
      delete taskForce.avoiding
      continue
    }
    if (taskForce.avoiding === threat.typhoon.id && state.time % (AFRESH_HOURS * 3600) !== 0) continue
    turnAway(state, world, taskForce, threat.typhoon)
  }
}

/** Whether a force about to sail a way would meet a storm in its first day. */
export function stormOnWay(state: SimState, from: Position, route: Position[], speedKnots: number): boolean {
  return typhoonsAt(state.seed, state.time).some(typhoon => typhoon.windKnots >= TROPICAL_STORM_KNOTS && closest({ heading: 0, position: from, route, speedKnots }, typhoon).nmi < danger(typhoon))
}

function turnAway(state: SimState, world: World, taskForce: TaskForce, typhoon: Typhoon): void {
  const centre = stormAt(typhoon, 0)
  const away = bearingDegrees(centre, taskForce.position)
  // Prefer the side away from the storm's track: its left in the north, its right in the south.
  const navigable = (typhoon.heading - 90 * typhoon.hemisphere + 360) % 360
  const reach = Math.max(distanceNmi(centre, taskForce.position), danger(typhoon)) + CLEAR_NMI
  const end = taskForce.route[taskForce.route.length - 1] as Position
  let best: { route: Position[]; score: number } | undefined
  for (const turn of [0, -40, 40, -80, 80]) {
    const bearing = (away + turn + 360) % 360
    const point = destination(centre, bearing, reach)
    if (isLand(world.mask, point.lat, point.lon)) continue
    const there = findRoute(world.mask, taskForce.position, point)
    if (!there) continue
    const ghost = { heading: taskForce.heading, position: { ...taskForce.position }, route: there, speedKnots: taskForce.speedKnots }
    const meeting = closest(ghost, typhoon)
    const side = Math.cos(((bearing - navigable) * Math.PI) / 180)
    const score = meeting.nmi + 60 * side
    if (!best || score > best.score) best = { route: there, score }
  }
  if (!best) return
  const onward = findRoute(world.mask, best.route[best.route.length - 1] as Position, end)
  taskForce.route = [...best.route, ...(onward ?? [])]
  if (taskForce.avoiding === typhoon.id) return
  taskForce.avoiding = typhoon.id
  if (taskForce.side === state.human && !taskForce.convoy?.trade) tell(state, { side: taskForce.side, kind: 'staffOrder', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position }, detail: `${taskForce.name} turned away from a typhoon in its path.`, staff: true })
}
