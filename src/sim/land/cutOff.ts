import type { GameData } from '../data/schema.ts'
import { weigh } from '../ai/risk.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { menTons } from '../logistics/needs.ts'
import { daysLeftAt } from '../logistics/supply.ts'
import type { BaseState, March, SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { carryingTo, lastShipAt, pocketOf } from './roads.ts'

/**
 * When a side's men at a base are cut off (`doc/simulation/land.md`, "Cut off"): no ship has come to any port their roads
 * lead to for a week, and that because ships can't get through, or their supplies are running out. A quiet
 * base that no ship has been sent to, with stores in hand, is not. The same rule for both sides and every base.
 */

/** A pocket with no ship to any of its ports for this long may be cut off; and ships stopped longer ago than this no longer tell. */
export const BLOCKADED_DAYS = 7
/**
 * Supplies are running out with less than this many days of them left at what is used: the staff's own measure of men in want of
 * stores (`ai/runs.ts`, `STORES_DAYS`), and as long as they have been without a ship: another such week would end them.
 */
export const RUNNING_OUT_DAYS = 7

/** What the staff weighs sending where nothing is on its way: a small supply convoy, lying there for a day. */
const SUPPLY_CONVOY = { cargoShip: 1, destroyer: 2 } as const

export interface CutOff {
  /** Whether ships can't get through to them, or they could but the supplies are running out. */
  why: 'ships' | 'stores'
  /** When a ship last came: unset where none has since the war opened. */
  since?: SimTime
  /** The days of supplies they have left. */
  daysLeft: number
}

/**
 * Whether ships of a side's can't get through to a base: in the last week, and since any came, one bound there was sunk or turned
 * back, or its stores were held; or the staff holds a sailing there now, or with nothing on its way would hold a small convoy, by
 * its own weighing of what the enemy has at sea and in the air there. That none was wanted or sent is not in it.
 */
function noneGetsThrough(state: SimState, world: World, side: Side, baseId: string): boolean {
  const base = state.bases.find(each => each.id === baseId)
  const at = world.data.bases[baseId]?.position
  if (!base || !at) return true
  const stopped = base.shipStopped?.[side]
  if (stopped && stopped.time > (base.lastShip?.[side] ?? state.startTime) && state.time - stopped.time <= BLOCKADED_DAYS * SECONDS_PER_DAY) return true
  if (state.plans.some(plan => plan.side === side && plan.base === baseId && plan.standing === 'held' && plan.weighing?.go === false && plan.ruling !== 'hold' && (plan.kind === 'convoy' || plan.kind === 'run' || plan.kind === 'troopMove'))) return true
  // One already on its way, and not turned back, the staff thinks may get there; a hulk left adrift never will.
  if (state.taskForces.some(taskForce => taskForce.side === side && taskForce.disabled?.left === undefined && carryingTo(taskForce) === baseId)) return false
  return !weigh(state, world, { side, at, from: at, way: [at], stays: true, arrive: state.time, leave: state.time + SECONDS_PER_DAY, ships: SUPPLY_CONVOY, speedKnots: 1, risk: 'medium' }).go
}

/** The days of supplies a side's men at a base have left, at what they use. */
export function daysOfSupplies(state: SimState, data: GameData, side: Side, base: BaseState): number {
  if (base.side === side) return daysLeftAt(state, data, base)
  const [tons, used] = [base.ashore?.suppliesTons ?? 0, menTons(data, base.ashore?.troops ?? [], 'battle')]
  return tons <= 0 ? 0 : used > 0 ? tons / used : Infinity
}

/** How a side's men at a base are cut off, if they are. Men holding out inland at a base they have lost have no road. */
export function cutOff(state: SimState, world: World, side: Side, base: BaseState): CutOff | undefined {
  const pocket = base.side === side ? pocketOf(state, world, side, base.id) : [base.id]
  const last = lastShipAt(state, side, pocket)
  if (state.time - last <= BLOCKADED_DAYS * SECONDS_PER_DAY) return undefined
  const daysLeft = daysOfSupplies(state, world.data, side, base)
  const why = pocket.every(id => noneGetsThrough(state, world, side, id)) ? 'ships' : daysLeft < RUNNING_OUT_DAYS || (base.side === side && base.waterCut !== undefined) ? 'stores' : undefined
  return why && { why, ...(last > state.startTime && { since: last }), daysLeft }
}

/** Whether an army on the road is cut off: it is of the pocket of the base it is going to, or else of the one it left, and of none if both are the enemy's. */
export function marchCutOff(state: SimState, world: World, march: March): boolean {
  const base = [march.to, march.from].map(id => state.bases.find(each => each.id === id)).find(each => each?.side === march.side)
  return !base || cutOff(state, world, march.side, base) !== undefined
}
