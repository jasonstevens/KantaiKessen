import type { BattleView, FlightView, FlotillaView, RaidView, ShipView, TaskForceView } from '../../sim/view.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../../sim/world/geometry.ts'
import { ENGAGEMENT_TICK_SECONDS, type GlideClock, type Mover, THEATRE_TICK_SECONDS, type Track, carrying, drawnAt, easing, gameTime, retrack } from './glide.ts'

/**
 * What of a view is glided between views (`glide.ts`): task forces under way, ships and the enemy's in action and the
 * torpedoes running, aircraft in the air and flotillas on passage, each by a key of its own. Contacts are where they
 * were last reported, and stay there.
 */
export interface Glidable {
  taskForces: readonly TaskForceView[]
  battle: BattleView
  flights: readonly FlightView[]
  raids: readonly RaidView[]
  flotillas: readonly FlotillaView[]
}

/** The ship a task force in action, on the surface or under attack from the air, is where: its guide, as the war has it (`combat/engagement.ts`). */
function guideOf(taskForce: TaskForceView): ShipView | undefined {
  return taskForce.ships.find(ship => ship.battle && !ship.conned) ?? taskForce.ships.find(ship => ship.battle)
}

/** Flights carried on between views: on their way out, back, or hunting over a target; a patrol over its own force sits there. */
function flightMover(flight: FlightView): Mover {
  const flying = flight.aloft && (flight.phase === 'outbound' || flight.phase === 'returning' || (flight.phase === 'onStation' && flight.mission !== 'cap'))
  const onLegs = flight.waypoints.length > 0 && flight.phase !== 'returning'
  return {
    position: flight.position,
    motion: flying && flight.knots > 0 ? { heading: flight.heading, knots: flight.knots, ...(onLegs && { route: flight.waypoints }) } : undefined,
    tickSeconds: THEATRE_TICK_SECONDS,
    overLand: true,
  }
}

/** Everything in a view that can be glided, by its key. */
export function moversOf(view: Glidable): Map<string, Mover> {
  const movers = new Map<string, Mover>()
  for (const taskForce of view.taskForces) {
    for (const ship of taskForce.ships) {
      const battle = ship.battle
      if (battle) movers.set(`ship:${ship.id}`, { position: battle.position, motion: battle.speedKnots > 0 ? { heading: battle.heading, knots: battle.speedKnots } : undefined, tickSeconds: ENGAGEMENT_TICK_SECONDS })
    }
    // In action a task force is where its guide is, and is glided with her.
    if (guideOf(taskForce)) continue
    const under = taskForce.route.length > 0 && taskForce.speedKnots > 0 && !taskForce.outOfFuel
    // A boat under water makes what her battery gives, which the view doesn't say: her way is taken from the views.
    if (under && taskForce.submerged) movers.set(`tf:${taskForce.id}`, { position: taskForce.position, motion: undefined, tickSeconds: THEATRE_TICK_SECONDS, observed: true })
    else movers.set(`tf:${taskForce.id}`, { position: taskForce.position, motion: under ? { heading: taskForce.heading, knots: taskForce.speedKnots, route: taskForce.route } : undefined, tickSeconds: THEATRE_TICK_SECONDS })
  }
  for (const mark of view.battle.marks) movers.set(`mark:${mark.mark}`, { position: mark.position, motion: mark.speedKnots > 0 ? { heading: mark.heading, knots: mark.speedKnots } : undefined, tickSeconds: ENGAGEMENT_TICK_SECONDS })
  for (const torpedo of view.battle.torpedoes) movers.set(`torpedo:${torpedo.id}`, { position: torpedo.position, motion: torpedo.knots > 0 ? { heading: torpedo.course, knots: torpedo.knots } : undefined, tickSeconds: ENGAGEMENT_TICK_SECONDS })
  for (const flight of view.flights) movers.set(`flight:${flight.id}`, flightMover(flight))
  for (const raid of view.raids) {
    const over = raid.attack !== undefined && raid.attack.ended === undefined
    movers.set(`raid:${raid.id}`, { position: raid.position, motion: !over && raid.knots > 0 ? { heading: raid.heading, knots: raid.knots } : undefined, tickSeconds: THEATRE_TICK_SECONDS, overLand: true })
  }
  // The side's own craft lying at a base stay there, and those with a task force go with it; the rest (the side's on
  // passage, the enemy's as sighted) have no course in the view, so it is taken from the views.
  for (const flotilla of view.flotillas) {
    if (flotilla.own && (flotilla.base !== undefined || flotilla.taskForceId !== undefined)) continue
    movers.set(`flotilla:${flotilla.id}`, { position: flotilla.position, motion: undefined, tickSeconds: THEATRE_TICK_SECONDS, observed: true })
  }
  return movers
}

/** The tracks kept between views, and the clock of the view they are from. */
export interface GlideStore {
  tracks: Map<string, Track>
  clock: GlideClock
}

/**
 * The tracks for a new view: each thing's from its track at the last view and where it was drawn as this view came
 * (`retrack`). `clear` says whether a line is clear of land; without it, nothing is held back from land.
 */
export function retrackView(previous: GlideStore | undefined, view: Glidable, clock: GlideClock, clear: ((from: Position, to: Position) => boolean) | undefined): GlideStore {
  const tracks = new Map<string, Track>()
  const before = previous && gameTime(previous.clock, clock.at)
  for (const [key, mover] of moversOf(view)) {
    const last = previous?.tracks.get(key)
    const drawn = last && before !== undefined ? drawnAt(last, before, clock.at) : undefined
    tracks.set(key, retrack(last, mover, clock.time, clock.at, drawn, clear))
  }
  return { tracks, clock }
}

/** What is still changing at a moment: whether anything is, the fastest thing being carried on, and the largest difference still easing out. */
export function glideStatus(store: GlideStore, page: number): { changing: boolean; carryingKnots: number; easingNmi: number } {
  const time = gameTime(store.clock, page)
  let any = false
  let carryingKnots = 0
  let easingNmi = 0
  for (const track of store.tracks.values()) {
    if (carrying(track, time, store.clock.rate)) {
      any = true
      carryingKnots = Math.max(carryingKnots, track.motion?.knots ?? 0)
    }
    if (easing(track, page)) {
      any = true
      easingNmi = Math.max(easingNmi, track.error?.nmi ?? 0)
    }
  }
  return { changing: any, carryingKnots, easingNmi }
}

/** A view with everything glided drawn where it is at a moment by the page's clock. */
export function glided<View extends Glidable>(view: View, store: GlideStore, page: number): View {
  const time = gameTime(store.clock, page)
  const at = (key: string, position: Position): Position => {
    const track = store.tracks.get(key)
    return track ? drawnAt(track, time, page) : position
  }
  const forceMoved = new Map<number, { bearing: number; nmi: number }>()
  const taskForces = view.taskForces.map(taskForce => {
    let changed = false
    const ships = taskForce.ships.map(ship => {
      if (!ship.battle) return ship
      const position = at(`ship:${ship.id}`, ship.battle.position)
      if (position === ship.battle.position) return ship
      changed = true
      return { ...ship, battle: { ...ship.battle, position } }
    })
    const guide = guideOf(taskForce)
    const position = guide ? at(`ship:${guide.id}`, taskForce.position) : at(`tf:${taskForce.id}`, taskForce.position)
    if (position !== taskForce.position) {
      changed = true
      forceMoved.set(taskForce.id, { bearing: bearingDegrees(taskForce.position, position), nmi: distanceNmi(taskForce.position, position) })
    }
    return changed ? { ...taskForce, position, ships } : taskForce
  })
  const marks = view.battle.marks.map(mark => {
    const position = at(`mark:${mark.mark}`, mark.position)
    return position === mark.position ? mark : { ...mark, position }
  })
  const torpedoes = view.battle.torpedoes.map(torpedo => {
    const position = at(`torpedo:${torpedo.id}`, torpedo.position)
    return position === torpedo.position ? torpedo : { ...torpedo, position }
  })
  const flights = view.flights.map(flight => {
    const position = at(`flight:${flight.id}`, flight.position)
    return position === flight.position ? flight : { ...flight, position }
  })
  const raids = view.raids.map(raid => {
    const position = at(`raid:${raid.id}`, raid.position)
    return position === raid.position ? raid : { ...raid, position }
  })
  const flotillas = view.flotillas.map(flotilla => {
    // Those with a task force are where it is, so go as it goes.
    const moved = flotilla.own && flotilla.taskForceId !== undefined ? forceMoved.get(flotilla.taskForceId) : undefined
    const position = moved ? destination(flotilla.position, moved.bearing, moved.nmi) : at(`flotilla:${flotilla.id}`, flotilla.position)
    return position === flotilla.position ? flotilla : { ...flotilla, position }
  })
  return { ...view, taskForces, battle: { ...view.battle, marks, torpedoes }, flights, raids, flotillas }
}
