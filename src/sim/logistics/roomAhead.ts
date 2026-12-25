import { carries } from '../data/lift.ts'
import { recordNow } from '../data/ports.ts'
import type { GameData } from '../data/schema.ts'
import type { BaseState, SimState, World } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { classOf, rangeNmi } from './fuel.ts'
import { dailyUse, fleetOil, homeUse, roomOf, suppliesRoom } from './supply.ts'

/**
 * What a base will have room for when a convoy gets there, and the ships to load for it (`doc/simulation/logistics.md`,
 * "Room at the far end"). The staff's convoys and the home islands' trade load by it.
 */

export type Kind = 'oil' | 'supplies'

/** The base a force is taking its cargo to, where that is known: a convoy's, the one it is unloading or landing at, or the one its staff has sent it to. */
function boundFor({ convoy, unloading, landing, mission }: TaskForce): string | undefined {
  if (convoy) return convoy.back ? undefined : convoy.to
  if (unloading ?? landing) return (unloading ?? landing)?.base
  return mission && (mission.kind === 'reinforce' || (mission.kind === 'run' && !mission.back && !mission.off)) ? mission.base : undefined
}

/** What is at sea for each of a side's bases, in tons. */
export function comingTo(state: SimState, side: Side, kind: Kind): Map<string, number> {
  const coming = new Map<string, number>()
  for (const taskForce of state.taskForces) {
    if (taskForce.side !== side || !taskForce.cargo) continue
    const to = boundFor(taskForce)
    const tons = kind === 'oil' ? taskForce.cargo.oilTons : taskForce.cargo.suppliesTons
    if (to !== undefined && tons > 0) coming.set(to, (coming.get(to) ?? 0) + tons)
  }
  for (const base of state.bases) {
    if (base.side !== side) continue
    for (const lot of base.visiting ?? []) {
      const tons = kind === 'oil' ? lot.oilTons : lot.suppliesTons
      if (tons > 0 && !lot.over) coming.set(base.id, (coming.get(base.id) ?? 0) + tons)
    }
  }
  return coming
}

/** What a base will have room for in so many days' time: what it holds and what is at sea for it, less what it uses by then and what the ships lying there want to fill their tanks. What others will draw nobody can tell. */
export function roomAhead(state: SimState, world: World, base: BaseState, kind: Kind, coming: number, days: number): number {
  const written = world.data.bases[base.id]
  const record = written && recordNow(written, base, state.time)
  const oil = kind === 'oil'
  // Where the tanks hold less than the ships that use the port want, tankers lie there as tanks.
  const room = oil ? Math.max(roomOf(record).oilTons, fleetOil(base)) : suppliesRoom(state, world.data, record, base)
  // What the forces draw is counted in the country's use, not on top of it (`dayOfSupply`).
  const use = oil ? homeUse(record, kind) + (base.fleet?.oilTons ?? 0) / 7 : Math.max(homeUse(record, kind), dailyUse(state, world.data, base))
  const made = (oil ? record?.oil?.perDay : record?.suppliesPerDay) ?? 0
  const thirsty = oil ? state.ships.reduce((sum, ship) => sum + (ship.base === base.id && !ship.sunk && !ship.elsewhere ? Math.max(0, (classOf(world.data, ship.id)?.fuel.tons ?? 0) - ship.fuelTons) : 0), 0) : 0
  return Math.max(0, room - Math.max(0, (oil ? base.oilTons : base.suppliesTons) + coming - thirsty - (use - made) * days))
}

/** A ship more isn't sent for less than this share of what she carries. */
export const LOAD_LEAST = 0.75

/** The ships of one class to send, and what to put in them. */
export interface Lift {
  classId: string
  ships: number
  tons: number
}

/**
 * The ships to take from those lying at a port for a load: the biggest a load fills, or, for one that fills none, the
 * smallest that carries it, so the big ones are left for work that fills them. Those built to carry men are left for
 * them unless no other lies there, and one that can't steam the way (`needsNmi`) is not sent while another can.
 */
export function shipsFor(data: GameData, shipping: Readonly<Record<string, number>>, kind: Kind, { need, room, spare, most, needsNmi }: { need: number; room: number; spare: number; most: number; needsNmi: number }): Lift | undefined {
  const load = Math.min(room, spare)
  if (load < 1) return undefined
  let lying = Object.entries(shipping).flatMap(([classId, count]) => {
    const shipClass = data.classes[classId]
    if (!shipClass || count <= 0) return []
    const lift = carries(shipClass)
    const each = kind === 'oil' ? lift.oilTons : lift.suppliesTons
    return each > 0 ? [{ classId, count, each, men: lift.troops > 0, reaches: rangeNmi(shipClass, shipClass.fuel.tons, shipClass.machinery.maxSpeedKnots) >= needsNmi }] : []
  }).sort((a, b) => b.each - a.each || a.classId.localeCompare(b.classId))
  for (const better of [lying.filter(each => each.reaches), lying.filter(each => each.reaches && !each.men)]) if (better.length > 0) lying = better
  const fills = Math.min(load, Math.max(need, 1))
  const pick = lying.find(({ each }) => each <= fills) ?? lying.at(-1)
  if (!pick || spare < Math.min(pick.each * 0.5, room)) return undefined
  const ships = Math.max(1, Math.min(pick.count, most, Math.ceil(need / pick.each), Math.floor(load / pick.each + 1 - LOAD_LEAST)))
  return { classId: pick.classId, ships, tons: Math.min(load, ships * pick.each) }
}
