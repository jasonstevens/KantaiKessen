import { defenceFor } from '../air/specialDefence.ts'
import { applyCommand } from '../command.ts'
import { classOf } from '../logistics/fuel.ts'
import type { SimState, World } from '../state.ts'
import type { Mission, Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'

/**
 * Picket ships (`doc/ai.md`, "Kamikaze attacks"): destroyers a side's staff puts out toward the enemy's fields once its ships
 * have met special attack, from its carrier forces and from those off a landing. They are where a raid from there first meets ships.
 */

/** An enemy field this near is one to put pickets out toward (judgement: Kyushu's are 357 miles from Okinawa). */
const PICKET_THREAT_NMI = 400
/** A carrier force keeps this many destroyers by it. */
const DESTROYERS_KEPT = 4
/** Ships within this of a base lie off it. */
const LIES_OFF_NMI = 60
/** A picket this far from where it should be goes there; nearer, it steams up and down. */
export const ON_STATION_NMI = 10

export type Picket = Extract<Mission, { kind: 'picket' }>

/** The enemy's fields that threaten a place, the nearest first. */
function threats(state: SimState, world: World, side: Side, at: Position): { id: string; position: Position }[] {
  return state.bases.flatMap(base => {
    const record = world.data.bases[base.id]
    const nmi = record?.airfield && base.side !== side && base.ashore?.side !== side ? distanceNmi(at, record.position) : Infinity
    return record && nmi <= PICKET_THREAT_NMI ? [{ id: base.id, position: record.position, nmi }] : []
  }).sort((a, b) => a.nmi - b.nmi || a.id.localeCompare(b.id))
}

const destroyersOf = (world: World, taskForce: TaskForce): string[] => taskForce.shipIds.filter(id => classOf(world.data, id)?.type === 'destroyer')
const hasCarrier = (world: World, taskForce: TaskForce): boolean => taskForce.shipIds.some(id => classOf(world.data, id)?.aircraft.flightDeck !== undefined)
const homeOf = (taskForce: TaskForce): string | undefined => (taskForce.mission && 'home' in taskForce.mission ? taskForce.mission.home : undefined)

/** Destroyers of a force go off as a picket of their own. */
function detach(state: SimState, world: World, from: TaskForce, ships: string[], mission: Picket, name: string): void {
  const next = state.nextId
  if (!applyCommand(state, world, from.side, { type: 'DetachShips', taskForceId: from.id, shipIds: ships, name }, 'staff').ok) return
  const picket = state.taskForces.find(each => each.id >= next && each.shipIds.includes(ships[0]!))
  if (picket) Object.assign(picket, { mission, staff: true, route: [] })
}

/** Once a day: the pickets a side's staff puts out, if it has met what they are for. */
export function dayOfPickets(state: SimState, world: World, side: Side): void {
  const wanted = defenceFor(state, world, side)?.pickets
  if (!wanted) return
  const out = state.taskForces.flatMap(each => (each.side === side && each.mission?.kind === 'picket' ? [each.mission] : []))
  const { force, landing } = wanted
  for (const taskForce of force ? [...state.taskForces] : []) {
    const home = homeOf(taskForce)
    if (!force || taskForce.side !== side || home === undefined || taskForce.mission?.kind === 'picket' || !hasCarrier(world, taskForce) || out.some(each => each.taskForceId === taskForce.id)) continue
    const destroyers = destroyersOf(world, taskForce)
    const field = destroyers.length >= force.ships + DESTROYERS_KEPT ? threats(state, world, side, taskForce.position)[0] : undefined
    if (field) detach(state, world, taskForce, destroyers.slice(0, force.ships), { kind: 'picket', taskForceId: taskForce.id, toward: field.id, nmi: force.nmi, home }, `${taskForce.name} pickets`)
  }
  for (const base of landing ? state.bases : []) {
    const at = world.data.bases[base.id]
    if (!landing || !at || base.side === side || base.ashore?.side !== side) continue
    const there = state.taskForces.filter(each => each.side === side && each.mission?.kind !== 'picket' && homeOf(each) !== undefined && !hasCarrier(world, each) && distanceNmi(each.position, at.position) <= LIES_OFF_NMI)
    for (const field of threats(state, world, side, at.position).filter(each => each.id !== base.id).slice(0, landing.stations)) {
      if (out.some(each => each.base === base.id && each.toward === field.id)) continue
      const from = there.map(taskForce => ({ taskForce, destroyers: destroyersOf(world, taskForce) })).sort((a, b) => b.destroyers.length - a.destroyers.length || a.taskForce.id - b.taskForce.id)[0]
      // Those that lie there keep as many as go.
      if (!from || from.destroyers.length < landing.ships * 2) break
      detach(state, world, from.taskForce, from.destroyers.slice(0, landing.ships), { kind: 'picket', base: base.id, toward: field.id, nmi: landing.nmi, home: homeOf(from.taskForce) as string }, `${at.name} picket`)
    }
  }
}

/** Where a picket should be now; `join`, back with its force; or nothing, when it is done and goes home. */
export function picketStation(state: SimState, world: World, taskForce: TaskForce, mission: Picket): { at: Position; facing: Position } | { join: TaskForce } | undefined {
  const field = state.bases.find(base => base.id === mission.toward && base.side !== taskForce.side)
  const toward = world.data.bases[mission.toward]?.position
  const force = state.taskForces.find(each => each.id === mission.taskForceId && each.side === taskForce.side && each.mission)
  const landing = state.bases.find(base => base.id === mission.base && base.ashore?.side === taskForce.side)
  const from = force?.position ?? (landing && world.data.bases[landing.id]?.position)
  if (!from) return undefined
  if (!field || !toward || distanceNmi(from, toward) > PICKET_THREAT_NMI) return force && { join: force }
  // Not past the field itself.
  return { at: destination(from, bearingDegrees(from, toward), Math.min(mission.nmi, distanceNmi(from, toward) / 2)), facing: toward }
}
