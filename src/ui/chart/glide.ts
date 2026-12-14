import { type Position, bearingDegrees, destination, distanceNmi } from '../../sim/world/geometry.ts'
import { inChart } from '../../sim/world/extent.ts'

/**
 * Things on the sea and in the air glided between views (`doc/interface.md`, "Ships glided between views"). The war
 * steps a minute at a time out of action and a second at a time in it, and the chart has only where each view put
 * a thing. Between views each thing that is under way is carried on along its own course and speed by the war's
 * clock, never further than one of its steps; when the next view comes, what was drawn is eased onto where the view
 * puts it, or put there at once where the difference is more than carrying on could have made. Nothing in the war
 * reads any of it.
 */

/** The war's steps: out of action, and in action (`src/sim/step.ts`). A thing is carried on no further than one. */
export const THEATRE_TICK_SECONDS = 60
export const ENGAGEMENT_TICK_SECONDS = 1
/** How long, by the page's clock, a difference at a new view takes to ease out. */
export const BLEND_MS = 300
/** A difference smaller than this is no difference, in nautical miles. */
const NO_DIFFERENCE_NMI = 1e-6
/** Allowed over what carrying on could explain, for rounding: in nautical miles. */
const SLACK_NMI = 0.01

/** How a thing is moving: along a course at a speed, and along a route where it follows one (turning at each waypoint and stopping at its last). */
export interface Motion {
  heading: number
  knots: number
  route?: readonly Position[]
}

/** One thing as a view gives it. */
export interface Mover {
  position: Position
  /** Undefined when it isn't under way. */
  motion: Motion | undefined
  /** The war's step its position is moved by: it is carried on no further than this from when the position was new. */
  tickSeconds: number
  /** An aircraft, which may be carried over land; a ship is not. */
  overLand?: boolean
  /** Its course and speed aren't in the view: they are taken from where the last view and this one put it. */
  observed?: boolean
}

/** A thing as the chart keeps it between views. */
export interface Track {
  position: Position
  motion: Motion | undefined
  tickSeconds: number
  overLand: boolean
  /** The war's time of the view it is from. */
  viewTime: number
  /** The war's time its position was first seen: a position the war moves only once a minute stays the same through views a second apart. */
  since: number
  /** What was drawn at the view less where the view put it, eased out from the page's time `at`. */
  error?: { bearing: number; nmi: number; at: number }
}

/** The war's clock as the view left it: the war's time of the view, when it arrived by the page's clock (ms), and the war's seconds to a second of the page's (0 while paused). */
export interface GlideClock {
  time: number
  at: number
  rate: number
}

/** The war's time by a clock, at a moment by the page's clock. */
export function gameTime(clock: GlideClock, page: number): number {
  return clock.time + (Math.max(0, page - clock.at) / 1000) * clock.rate
}

/** How far along a route a thing gets in so many miles, from where it is, as the war moves a task force (`moveTaskForce`). */
function alongRoute(from: Position, heading: number, route: readonly Position[], nmi: number): Position {
  let at = from
  let course = heading
  let left = nmi
  for (const waypoint of route) {
    if (left <= 0) return at
    const toWaypoint = distanceNmi(at, waypoint)
    if (toWaypoint > 1e-6) course = bearingDegrees(at, waypoint)
    if (toWaypoint <= left) {
      at = waypoint
      left -= toWaypoint
    } else {
      return destination(at, course, left)
    }
  }
  return at
}

/** Where a thing is carried on to at a moment of the war, from where its view put it: no further than one step. */
export function carry(track: Pick<Track, 'position' | 'motion' | 'since' | 'tickSeconds'>, time: number): Position {
  const { motion } = track
  const seconds = Math.min(track.tickSeconds, time - track.since)
  if (!motion || motion.knots <= 0 || seconds <= 0) return track.position
  const nmi = (motion.knots * seconds) / 3600
  return motion.route ? alongRoute(track.position, motion.heading, motion.route, nmi) : destination(track.position, motion.heading, nmi)
}

/** How much of a difference is left a while after a new view, easing from 1 to 0. */
export function fade(elapsedMs: number): number {
  if (elapsedMs <= 0) return 1
  if (elapsedMs >= BLEND_MS) return 0
  const share = elapsedMs / BLEND_MS
  return 1 - share * share * (3 - 2 * share)
}

/** Where a thing is drawn at a moment: carried on, and the difference at its view easing out. */
export function drawnAt(track: Track, time: number, page: number): Position {
  const at = carry(track, time)
  const { error } = track
  if (!error) return at
  const left = fade(page - error.at)
  return left > 0 ? destination(at, error.bearing, error.nmi * left) : at
}

/** Whether a thing is being carried on at a moment, with the clock running. */
export function carrying(track: Track, time: number, rate: number): boolean {
  return rate > 0 && track.motion !== undefined && track.motion.knots > 0 && time - track.since < track.tickSeconds
}

/** Whether a difference at its view is still easing out at a moment by the page's clock. */
export function easing(track: Track, page: number): boolean {
  return track.error !== undefined && page - track.error.at < BLEND_MS
}

function samePlace(a: Position, b: Position): boolean {
  return a.lat === b.lat && a.lon === b.lon
}

/**
 * A thing's track from a new view, given its track from the last, where that was drawn as this view came, and a test
 * of whether a line between two places is clear of land. Where carrying on would take it over land or off the chart
 * it is held where the view put it; where the view puts it further from what was drawn than carrying on could explain
 * (it is new, or the war's time went back, or it turned or changed speed by more than a step's worth, or the way
 * between would cross land) it is put there at once; otherwise what was drawn eases onto it.
 */
export function retrack(previous: Track | undefined, mover: Mover, viewTime: number, page: number, drawnBefore: Position | undefined, clear: ((from: Position, to: Position) => boolean) | undefined): Track {
  const overLand = mover.overLand ?? false
  const forward = previous !== undefined && viewTime >= previous.viewTime
  const unmoved = forward && samePlace(previous.position, mover.position)
  let motion = mover.motion
  if (mover.observed) {
    motion = undefined
    if (unmoved) motion = previous.motion
    else if (forward && previous.position) {
      // Its course and speed from where the last position was new to this one.
      const seconds = viewTime - previous.since
      const nmi = distanceNmi(previous.position, mover.position)
      if (seconds > 0 && seconds <= 2 * mover.tickSeconds && nmi > NO_DIFFERENCE_NMI) motion = { heading: bearingDegrees(previous.position, mover.position), knots: (nmi / seconds) * 3600 }
    }
  }
  // A position that hasn't changed since the last view was new when that one's was, if it was under way then too.
  const since = unmoved && previous.motion !== undefined && motion !== undefined ? previous.since : viewTime
  const track: Track = { position: mover.position, motion, tickSeconds: mover.tickSeconds, overLand, viewTime, since }
  if (motion && motion.knots > 0) {
    const furthest = carry(track, since + mover.tickSeconds)
    if (!inChart(furthest.lat, furthest.lon) || (!overLand && clear && !clear(mover.position, furthest))) track.motion = undefined
  }
  if (!previous || !drawnBefore || !forward) return track
  const now = carry(track, viewTime)
  const nmi = distanceNmi(now, drawnBefore)
  if (nmi <= NO_DIFFERENCE_NMI) return track
  const knots = Math.max(previous.motion?.knots ?? 0, track.motion?.knots ?? 0)
  const explained = (knots * Math.max(previous.tickSeconds, track.tickSeconds)) / 3600 + SLACK_NMI
  if (nmi > explained) return track
  if (!overLand && clear && !clear(drawnBefore, now)) return track
  track.error = { bearing: bearingDegrees(now, drawnBefore), nmi, at: page }
  return track
}
