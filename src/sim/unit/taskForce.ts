import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'

export type Side = 'allies' | 'japan'

export const SIDES: readonly Side[] = ['allies', 'japan']

export const MAX_SPEED_KNOTS = 40

export interface TaskForce {
  id: number
  side: Side
  name: string
  position: Position
  /** Degrees true; the course made good on the last tick, or the last one sailed while stopped. */
  heading: number
  speedKnots: number
  /** Its ships, by their ids in the data. */
  shipIds: string[]
  /** A ship of it has run dry, so it can't make way. Brought up to date each hour. */
  outOfFuel: boolean
  /** Waypoints still to reach, the destination last. Empty when the task force has none. */
  route: Position[]
}

/** Sails a task force along its route for a number of seconds, by great circle from waypoint to waypoint. */
export function moveTaskForce(taskForce: TaskForce, seconds: number): void {
  let remaining = (taskForce.speedKnots * seconds) / 3600
  while (remaining > 0) {
    const waypoint = taskForce.route[0]
    if (!waypoint) return
    const toWaypoint = distanceNmi(taskForce.position, waypoint)
    if (toWaypoint > 1e-6) taskForce.heading = bearingDegrees(taskForce.position, waypoint)
    if (toWaypoint <= remaining) {
      taskForce.position = { ...waypoint }
      taskForce.route.shift()
      remaining -= toWaypoint
    } else {
      taskForce.position = destination(taskForce.position, taskForce.heading, remaining)
      remaining = 0
    }
  }
}
