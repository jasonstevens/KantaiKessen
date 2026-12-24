import { timeOfDate } from '../data/check.ts'
import { type Message, tell } from '../detect/messages.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, distanceNmi } from '../world/geometry.ts'
import { LOW_FT, levelsOf, seesLevel, stationOf } from './height.ts'
import { practiceFor } from './practice.ts'
import { flightCount, roll } from './squadrons.ts'
import type { Flight } from './types.ts'

/**
 * What a force or a base can do with its fighters by radar and radio (`doc/simulation/air.md`, "Fighter direction").
 * All of it is here, each a function of who is watching and the day, for the fighter direction to come to replace.
 */

/** How far off lookouts see aircraft by day, without radar. */
export const SIGHT_AIRCRAFT_NMI = 12

/** A force or a base looking out for aircraft. */
export interface Watcher {
  side: Side
  position: Position
  /** How far its radar finds a single aircraft; 0 with none that can. */
  radarNmi: number
  taskForceId?: number
  taskForceName?: string
  baseId?: string
}

/**
 * The chance, at each five-minute check, that a section sent after a snooper in reach finds it and shoots it down.
 * Judgement, from Eastern Solomons: three shot down in a day by a patrol of 38 to 53 with radar, while Japan's contact
 * lasted hours. It gives a snooper in reach an hour, on average.
 */
const SNOOPER_CAUGHT = 0.08

/** The chance at a check that a patrol over a force shoots down a snooper in its reach: a section goes after it, whatever the patrol's size. */
export function snooperCaught(_state: SimState, _world: World, _watcher: Watcher, _patrol: Flight, _snooper: Flight): number {
  return SNOOPER_CAUGHT
}

const airRadar = new WeakMap<object, Map<string, { from: number; until: number; rangeNmi: number }[]>>()

/** How far a ship's radar finds a single aircraft on a day; 0 with none that can. */
function airRadarNmi(world: World, shipId: string, time: number): number {
  let byShip = airRadar.get(world.data)
  if (!byShip) {
    byShip = new Map()
    for (const [id, ship] of Object.entries(world.data.ships)) {
      const sets = (ship.sensors ?? []).flatMap(fit => {
        const range = world.data.sensors[fit.sensor]?.airRangeNmi
        return range ? [{ from: timeOfDate(fit.from), until: fit.until ? timeOfDate(fit.until) : Infinity, rangeNmi: range }] : []
      })
      if (sets.length > 0) byShip.set(id, sets)
    }
    airRadar.set(world.data, byShip)
  }
  let best = 0
  for (const set of byShip.get(shipId) ?? []) if (set.from <= time && time < set.until) best = Math.max(best, set.rangeNmi)
  return best
}

/** Every force and base there is, and what its radar finds. */
export function allWatchers(state: SimState, world: World): Watcher[] {
  const watchers: Watcher[] = []
  for (const taskForce of state.taskForces) {
    let radarNmi = 0
    for (const id of taskForce.shipIds) radarNmi = Math.max(radarNmi, airRadarNmi(world, id, state.time))
    watchers.push({ side: taskForce.side, position: taskForce.position, radarNmi, taskForceId: taskForce.id, taskForceName: taskForce.name })
  }
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (!record) continue
    const warning = record.airWarning && timeOfDate(record.airWarning.from) <= state.time ? record.airWarning.rangeNmi : 0
    watchers.push({ side: base.side, position: record.position, radarNmi: warning, baseId: base.id })
  }
  return watchers
}

/** One force's radar serves those near it: "the Lexington fighter director, who was directing fighters for both carriers". */
const SHARED_PLOT_NMI = 25

/** The watch over a place: the nearest force or base of a side, with the best radar of those near. */
export function watcherOver(state: SimState, world: World, side: Side, at: Position): Watcher | undefined {
  const near = allWatchers(state, world).filter(watcher => watcher.side === side && Math.abs(watcher.position.lat - at.lat) < 1 && distanceNmi(watcher.position, at) <= SHARED_PLOT_NMI).toSorted((a, b) => distanceNmi(a.position, at) - distanceNmi(b.position, at))
  return near[0] && { ...near[0], radarNmi: Math.max(...near.map(watcher => watcher.radarNmi)) }
}

/** Whether a patrol is sent by a director off a plot: there is a radar that finds aircraft, and its navy's practice has one. */
export function directed(state: SimState, world: World, watcher: Watcher | undefined, patrol: Flight): boolean {
  return (watcher?.radarNmi ?? 0) > 0 && practiceFor(state, world, patrol.home).patrol.directed
}

/**
 * Whether the watch can tell a patrol how high a raid is, by its navy's practice (`patrol.plotsHeight`): "not determined"
 * on 8 May 1942, "estimated at 12,000 feet" that 24 August. A director's mistakes, and how many raids a plot can hold,
 * are not here yet.
 */
export function heightKnown(state: SimState, world: World, watcher: Watcher | undefined, patrol: Flight): boolean {
  return directed(state, world, watcher, patrol) && practiceFor(state, world, patrol.home).patrol.plotsHeight === true
}

/** Whether a force's lookouts, or its patrol's eyes, find a flight this near: a strike all of it high goes over unseen until it tips over. */
export function inPlainSight(state: SimState, world: World, watcher: Watcher, flight: Flight): boolean {
  if (flight.detected !== undefined || !flight.armed || (flight.mission !== 'strike' && flight.mission !== 'baseAttack')) return true
  const levels = levelsOf(state, world, flight)
  if (levels.some(level => level.altitudeFt <= LOW_FT)) return true
  return state.flights.some(patrol => patrol.side === watcher.side && patrol.mission === 'cap' && patrol.phase === 'onStation' && distanceNmi(patrol.position, watcher.position) < 5 && levels.some(level => seesLevel(stationOf(state, world, patrol), level.altitudeFt)))
}

/** A raid whose course is within this many degrees of its watcher is taken to be coming there. */
const COMING_HERE_DEGREES = 30

/**
 * What the watch can say of a raid as it finds it: where it is, when it would be overhead at the speed it is plotted at
 * (to ten knots), if it is coming that way, and the fighters on station there. Nothing of where it was sent.
 */
function raidReport(state: SimState, watcher: Watcher, flight: Flight, nmi: number, bearing: number): NonNullable<Message['raid']> {
  const off = Math.abs(((bearing + 180 - flight.heading + 540) % 360) - 180)
  const knots = Math.max(10, Math.round(flight.knots / 10) * 10)
  const fighters = state.flights.reduce((sum, patrol) => sum + (patrol.side === watcher.side && patrol.mission === 'cap' && patrol.phase === 'onStation' && distanceNmi(patrol.position, watcher.position) <= SHARED_PLOT_NMI ? flightCount(patrol) : 0), 0)
  return { nmi: Math.round(nmi), bearing: Math.round(bearing) % 360, ...(off <= COMING_HERE_DEGREES && { overheadAt: state.time + Math.round(((nmi / knots) * 3600) / 60) * 60 }), fighters }
}

/** A raid heading within this many degrees of a force, no further off than this, may be coming for it; one this near may whatever its heading. */
const COMING_FOR_DEGREES = 15
const COMING_FOR_NMI = 150
const NEAR_NMI = 30

/**
 * Whether a raid may be coming in on a force the player commands, as its track shows. Whoever finds it, the player is
 * told of it as theirs: a base the staff runs may have the radar that sees it first.
 */
function comingForPlayer(state: SimState, side: Side, flight: Flight): boolean {
  if (state.human !== side) return false
  return state.taskForces.some(force => {
    if (force.side !== side || force.staff || force.submerged || Math.abs(force.position.lat - flight.position.lat) * 60 > COMING_FOR_NMI) return false
    const nmi = distanceNmi(flight.position, force.position)
    if (nmi <= NEAR_NMI) return true
    const off = Math.abs(((bearingDegrees(flight.position, force.position) - flight.heading + 540) % 360) - 180)
    return nmi <= COMING_FOR_NMI && off <= COMING_FOR_DEGREES
  })
}

/** A watcher finds a flight: its side is told the first time. */
export function foundBy(state: SimState, watcher: Watcher, flight: Flight, onRadar: boolean): void {
  const first = flight.detected === undefined
  flight.detected = state.time
  if (!first) return
  const nmi = distanceNmi(watcher.position, flight.position)
  const about = Math.max(1, Math.round(flightCount(flight) * (0.7 + 0.6 * roll(state))))
  const bearing = bearingDegrees(watcher.position, flight.position)
  const where = { position: { ...flight.position }, aircraft: about, by: onRadar && nmi > SIGHT_AIRCRAFT_NMI ? 'radar' as const : 'visual' as const, detail: nmi < 1 ? 'overhead' : `${Math.round(nmi)} nautical miles off, bearing ${String(Math.round(bearing)).padStart(3, '0')}°`, ...(watcher.taskForceId !== undefined && { taskForceId: watcher.taskForceId, taskForceName: watcher.taskForceName as string }), ...(watcher.baseId !== undefined && { baseId: watcher.baseId }) }
  const raid = flight.armed && flight.phase !== 'returning'
  tell(state, { side: watcher.side, kind: raid ? 'airRaidDetected' : 'aircraftSighted', flightId: flight.id, ...where, ...(raid && (nmi < 1 ? { alertKind: 'airRaidOverhead' as const } : { raid: raidReport(state, watcher, flight, nmi, bearing) })), ...(raid && comingForPlayer(state, watcher.side, flight) && { staff: false }) })
}
