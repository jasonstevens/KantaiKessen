import type { GameData, LandRoute } from '../data/schema.ts'
import type { BaseState, March, SimState, World } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'

/**
 * The roads between bases (`doc/simulation/land.md`, "Marching overland"): which lead from a base, which are open to a
 * side, which bases they join into one pocket, and when ships last called at them (`cutOff.ts` has when a pocket is cut off).
 */

/** A road as it leads out of a base. */
export interface Road {
  id: string
  route: LandRoute
  /** The base at its other end. */
  to: string
}

const known = new WeakMap<GameData, Map<string, Road[]>>()

/** The roads out of a base, in the name order of their files. */
export function roadsFrom(data: GameData, baseId: string): readonly Road[] {
  let roads = known.get(data)
  if (!roads) {
    known.set(data, (roads = new Map()))
    for (const id of Object.keys(data.landRoutes).sort()) {
      const route = data.landRoutes[id] as LandRoute
      const [first, second] = route.between
      roads.set(first, [...(roads.get(first) ?? []), { id, route, to: second }])
      roads.set(second, [...(roads.get(second) ?? []), { id, route, to: first }])
    }
  }
  return roads.get(baseId) ?? []
}

/** The road out of a base that leads straight to another. */
export const roadBetween = (data: GameData, from: string, to: string): Road | undefined => roadsFrom(data, from).find(road => road.to === to)

/** Whether an army of the enemy's is anywhere on a road. */
const enemyOn = (state: SimState, side: Side, road: string): boolean => state.marches.some(march => march.road === road && march.side !== side)

/** Whether a road out of a base is open to a side: the base at its other end is that side's, and no enemy is on it. */
export function isOpen(state: SimState, side: Side, road: Road): boolean {
  return state.bases.some(base => base.id === road.to && base.side === side) && !enemyOn(state, side, road.id)
}

/** Every base of a side's that open roads join to one of its own, that one first. */
export function pocketOf(state: SimState, world: World, side: Side, baseId: string): string[] {
  const pocket = [baseId]
  for (const at of pocket) {
    for (const road of roadsFrom(world.data, at)) if (!pocket.includes(road.to) && isOpen(state, side, road)) pocket.push(road.to)
  }
  return pocket
}

/** A ship of a side's has come in to a base or gone out, or put men or stores ashore or taken men off. */
export function shipCalled(state: SimState, base: BaseState, side: Side): void {
  base.lastShip = { ...base.lastShip, [side]: state.time }
}

/** When a ship of a side's last called at any of some bases: the war's opening, if none has. */
export function lastShipAt(state: SimState, side: Side, bases: readonly string[]): number {
  return state.bases.reduce((last, base) => (bases.includes(base.id) ? Math.max(last, base.lastShip?.[side] ?? state.startTime) : last), state.startTime)
}

/** The base a force is taking men, stores or oil to for its side, if it is: a convoy going out, a relief, or a run by night. */
export function carryingTo(taskForce: Pick<TaskForce, 'cargo' | 'convoy' | 'mission'>): string | undefined {
  const { cargo, convoy, mission } = taskForce
  if (!cargo || (cargo.oilTons <= 0 && cargo.suppliesTons <= 0 && !cargo.troops.some(each => each.men > 0))) return undefined
  if (convoy) return convoy.back ? undefined : convoy.to
  return mission?.kind === 'reinforce' || (mission?.kind === 'run' && !mission.back && !mission.off) ? mission.base : undefined
}

/**
 * Ships bound for a base of a side's with something to put ashore have been stopped by the enemy: the last of those that
 * carried it sunk, or the force turned back; or its staff would send stores there and finds every way shut by his airfields.
 */
export function shipStopped(state: SimState, baseId: string, side: Side, how: 'held' | 'sunk' | 'turnedBack'): void {
  const base = state.bases.find(each => each.id === baseId)
  if (base) base.shipStopped = { ...base.shipStopped, [side]: { time: state.time, how } }
}

/** Whether a road crosses the water at the base it comes to, so that whoever comes by it comes in boats. */
export const crossesTo = (route: LandRoute, baseId: string): boolean => route.crossing?.to === baseId

/** The men ashore at an enemy's base who came there by road and over no water: the ground is not dug in against them. */
export function cameOverLand(data: GameData, base: BaseState): boolean {
  const from = base.ashore?.byRoad
  const road = from === undefined ? undefined : roadBetween(data, base.id, from)
  return road !== undefined && !crossesTo(road.route, base.id)
}

/** Where on the chart an army is, so many miles along its road from the base it left. */
export function placeOf(data: GameData, march: Pick<March, 'doneNmi' | 'from' | 'road'>): Position {
  const route = data.landRoutes[march.road]
  if (!route) return { lat: 0, lon: 0 }
  const path = route.between[0] === march.from ? route.path : route.path.toReversed()
  const legs = path.slice(1).map((point, index) => distanceNmi(path[index] as Position, point))
  // A road whose length is on record may be longer than its line on the chart.
  let left = (march.doneNmi / route.nmi) * legs.reduce((sum, leg) => sum + leg, 0)
  for (const [index, leg] of legs.entries()) {
    const [a, b] = [path[index] as Position, path[index + 1] as Position]
    if (left <= leg) return { lat: a.lat + ((b.lat - a.lat) * left) / Math.max(leg, 1e-9), lon: a.lon + ((b.lon - a.lon) * left) / Math.max(leg, 1e-9) }
    left -= leg
  }
  return { ...(path.at(-1) as Position) }
}

/** Patrols see an enemy army within this of a base or an army of their own. */
const SEEN_NMI = 10

/** Whether a side sees an army on the road: its own always; an enemy's within ten miles of a base or an army of its own. */
export function seesMarch(state: SimState, world: World, side: Side, march: March): boolean {
  if (march.side === side) return true
  const at = placeOf(world.data, march)
  const near = (where: Position | undefined): boolean => where !== undefined && Math.abs(where.lat - at.lat) < 0.5 && distanceNmi(where, at) <= SEEN_NMI
  const route = world.data.landRoutes[march.road] as LandRoute
  return (
    // A base stands where its road begins, which may be a few miles from where its ships lie.
    route.between.some((id, index) => state.bases.some(base => base.id === id && base.side === side) && near(route.path.at(index === 0 ? 0 : -1))) ||
    state.bases.some(base => base.side === side && near(world.data.bases[base.id]?.position)) ||
    state.marches.some(other => other.side === side && near(placeOf(world.data, other)))
  )
}
