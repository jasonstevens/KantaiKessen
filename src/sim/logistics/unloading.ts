import { GENERATED_UNLOADING, recordNow } from '../data/ports.ts'
import type { Base, GameData, UnloadingOver } from '../data/schema.ts'
import type { BaseState, SimState, World } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { addTroops, menOf, roomOf, settleCargo, suppliesRoom } from './supply.ts'

/**
 * Cargo goes ashore at the rate the port can work it (`doc/simulation/logistics.md`, "Unloading"): over a beach, by
 * lighter from an anchorage, or across wharves. The rate is on the base's file, and is shared by the forces there.
 */

export const generatedUnloading = (port: Base['port']): NonNullable<Base['unloading']> => ({ ...GENERATED_UNLOADING[port], fix: 'generated' })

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
export const hourAt = (record: Base): HourLeft => ({ men: MEN_AN_HOUR[record.unloading.over], oilTons: record.unloading.oilTonsPerDay === undefined ? OIL_AN_HOUR[record.unloading.over] : record.unloading.oilTonsPerDay / 24, suppliesTons: record.unloading.tonsPerDay / 24 })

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

/** What a base has room for as it stands. */
export const spaceIn = (state: SimState, data: GameData, record: Base, base: BaseState): { oilTons: number; suppliesTons: number } => ({ oilTons: Math.max(0, roomOf(record).oilTons - base.oilTons), suppliesTons: Math.max(0, suppliesRoom(state, data, record, base) - base.suppliesTons) })

/**
 * The tons of oil and stores a base can still take from a force: any that are over stay in the ships. Those of a force on its way
 * into the port are worked all the same, and what is over lies in the ships there, counted with the base's.
 */
const spaceFor = (state: SimState, data: GameData, record: Base, base: BaseState, taskForce: TaskForce): { oilTons: number; suppliesTons: number } =>
  taskForce.unloading?.enters
    ? { oilTons: Infinity, suppliesTons: Infinity }
    : spaceIn(state, data, record, base)

/** Stores come ashore. At a port whose own supplies are ore and coal they are counted apart, to be sent on. */
export function landedByShip(record: Base, base: BaseState, tons: number): void {
  base.suppliesTons += tons
  if (tons > 0 && record.suppliesFromTheGround) base.stores = (base.stores ?? 0) + tons
}

/** Whether a base of its side's has a use for anything a force lying off it carries: men, or oil or stores there is room for. */
export function takes(state: SimState, world: World, taskForce: TaskForce, base: BaseState): boolean {
  const written = world.data.bases[base.id]
  const { cargo } = taskForce
  if (!cargo || !written) return false
  const space = spaceFor(state, world.data, recordNow(written, base, state.time), base, taskForce)
  return menOf(cargo.troops) > 0 || Math.min(cargo.oilTons, space.oilTons) >= 1 || Math.min(cargo.suppliesTons, space.suppliesTons) >= 1
}

/** How many hours a force's cargo takes to go ashore at a base with the port to itself. */
export function hoursToUnload(state: SimState, world: World, taskForce: TaskForce, record: Base): number {
  const cargo = taskForce.cargo
  if (!cargo) return 0
  const hour = hourAt(record)
  const craft = craftOf(state, world, taskForce, record)
  const base = state.bases.find(each => each.id === taskForce.unloading?.base)
  const space = base && spaceFor(state, world.data, recordNow(record, base, state.time), base, taskForce)
  const supplies = Math.min(cargo.suppliesTons, space?.suppliesTons ?? Infinity)
  const oil = Math.min(cargo.oilTons, space?.oilTons ?? Infinity)
  return Math.ceil(Math.max(menOf(cargo.troops) / (hour.men + craft.men), oil / hour.oilTons, supplies / (hour.suppliesTons + craft.suppliesTons)))
}

/** An hour's unloading of one force, out of what the port has left of the hour. Returns whether it is done: empty, or with only oil and stores left that there is no room for. */
export function unloadHour(state: SimState, world: World, taskForce: TaskForce, base: BaseState, left: HourLeft): boolean {
  settleCargo(state, world.data, taskForce)
  const cargo = taskForce.cargo
  const written = world.data.bases[base.id]
  if (!cargo || !written) return true
  const record = recordNow(written, base, state.time)
  const craft = craftOf(state, world, taskForce, record)
  const space = spaceFor(state, world.data, record, base, taskForce)
  const oil = Math.min(cargo.oilTons, left.oilTons, space.oilTons)
  const supplies = Math.min(cargo.suppliesTons, left.suppliesTons + craft.suppliesTons, space.suppliesTons)
  let men = Math.floor(left.men + craft.men)
  left.oilTons -= oil
  left.suppliesTons -= Math.max(0, supplies - craft.suppliesTons)
  cargo.oilTons -= oil
  cargo.suppliesTons -= supplies
  base.oilTons += oil
  landedByShip(record, base, supplies)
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
  if (cargo.troops.length > 0) return false
  if (cargo.oilTons > 0.01 || cargo.suppliesTons > 0.01) return (cargo.oilTons <= 0.01 || space.oilTons - oil <= 0.01) && (cargo.suppliesTons <= 0.01 || space.suppliesTons - supplies <= 0.01)
  delete taskForce.cargo
  return true
}
