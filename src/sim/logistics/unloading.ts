import type { Base, UnloadingOver } from '../data/schema.ts'
import type { BaseState, SimState, World } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { addTroops, menOf, roomOf, settleCargo, suppliesRoom } from './supply.ts'

/**
 * Cargo goes ashore at the rate the port can work it (`doc/simulation/logistics.md`, "Unloading"): over a beach, by
 * lighter from an anchorage, or across wharves. The rate is on the base's file, and is shared by the forces there.
 */

/** What a port with nothing on record can put ashore in a day, by its kind, and over what (`doc/data/sources.md`, "Unloading"). One per line, in name order. */
const GENERATED: Readonly<Record<Base['port'], { over: UnloadingOver; tonsPerDay: number }>> = {
  anchorage: { over: 'beach', tonsPerDay: 1200 },
  fleetBase: { over: 'wharves', tonsPerDay: 10_000 },
  harbour: { over: 'lighters', tonsPerDay: 2500 },
}
export const generatedUnloading = (port: Base['port']): NonNullable<Base['unloading']> => ({ ...GENERATED[port], fix: 'generated' })

/** How a port's cargo goes ashore, in words. */
export const UNLOADING_LABELS: Readonly<Record<UnloadingOver, string>> = { beach: 'over the beach', lighters: 'by lighter', wharves: 'at the wharves' }

/** Men, and tons of oil, ashore in an hour: neither is on record for a port, so each follows from what they go in over. */
const MEN_AN_HOUR: Readonly<Record<UnloadingOver, number>> = { beach: 600, lighters: 1200, wharves: 5000 }
const OIL_AN_HOUR: Readonly<Record<UnloadingOver, number>> = { beach: 100, lighters: 200, wharves: 1000 }
/** A landing craft or barge in company makes this many runs in an hour. */
export const RUNS_PER_HOUR = 0.5

/** What a port can still put ashore this hour. */
export interface HourLeft {
  men: number
  oilTons: number
  suppliesTons: number
}
export const hourAt = (record: Base): HourLeft => ({ men: MEN_AN_HOUR[record.unloading.over], oilTons: OIL_AN_HOUR[record.unloading.over], suppliesTons: record.unloading.tonsPerDay / 24 })

/** What the small craft in company with a force add in an hour, off a beach or an anchorage; alongside a wharf they add nothing. */
function craftOf(state: SimState, world: World, taskForce: TaskForce, record: Base): { men: number; suppliesTons: number } {
  const adds = { men: 0, suppliesTons: 0 }
  if (record.unloading.over === 'wharves') return adds
  for (const flotilla of state.flotillas) {
    if (flotilla.taskForceId !== taskForce.id) continue
    const carries = world.data.craft[flotilla.craft]?.carries
    adds.men += flotilla.count * (carries?.troops ?? 0) * RUNS_PER_HOUR
    adds.suppliesTons += flotilla.count * (carries?.cargoTons ?? 0) * RUNS_PER_HOUR
  }
  return adds
}

export const hasCargo = (taskForce: TaskForce): boolean => taskForce.cargo !== undefined && (taskForce.cargo.oilTons > 0 || taskForce.cargo.suppliesTons > 0 || menOf(taskForce.cargo.troops) > 0)

/** How many hours a force's cargo takes to go ashore at a base with the port to itself. */
export function hoursToUnload(state: SimState, world: World, taskForce: TaskForce, record: Base): number {
  const cargo = taskForce.cargo
  if (!cargo) return 0
  const hour = hourAt(record)
  const craft = craftOf(state, world, taskForce, record)
  return Math.ceil(Math.max(menOf(cargo.troops) / (hour.men + craft.men), cargo.oilTons / hour.oilTons, cargo.suppliesTons / (hour.suppliesTons + craft.suppliesTons)))
}

/** An hour's unloading of one force, out of what the port has left of the hour. Returns whether it is empty. */
export function unloadHour(state: SimState, world: World, taskForce: TaskForce, base: BaseState, left: HourLeft): boolean {
  settleCargo(state, world.data, taskForce)
  const cargo = taskForce.cargo
  const record = world.data.bases[base.id]
  if (!cargo || !record) return true
  const craft = craftOf(state, world, taskForce, record)
  const oil = Math.min(cargo.oilTons, left.oilTons)
  const supplies = Math.min(cargo.suppliesTons, left.suppliesTons + craft.suppliesTons)
  let men = Math.floor(left.men + craft.men)
  left.oilTons -= oil
  left.suppliesTons -= Math.max(0, supplies - craft.suppliesTons)
  cargo.oilTons -= oil
  cargo.suppliesTons -= supplies
  const room = roomOf(record)
  base.oilTons = Math.max(base.oilTons, Math.min(room.oilTons, base.oilTons + oil))
  base.suppliesTons = Math.max(base.suppliesTons, Math.min(suppliesRoom(state, record, base), base.suppliesTons + supplies))
  for (const each of cargo.troops) {
    const going = Math.min(each.men, men)
    if (going <= 0) continue
    each.men -= going
    men -= going
    left.men = Math.max(0, left.men - going)
    addTroops(base.garrison, [{ unitId: each.unitId, men: going }])
  }
  cargo.troops = cargo.troops.filter(each => each.men > 0)
  // The last few hundredweight are not another hour's work.
  if (cargo.oilTons > 0.01 || cargo.suppliesTons > 0.01 || cargo.troops.length > 0) return false
  delete taskForce.cargo
  return true
}
