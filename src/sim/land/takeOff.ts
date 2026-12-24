import { tell } from '../detect/messages.ts'
import { shipCalled } from './roads.ts'
import { foughtFor, menAt } from './targets.ts'
import { OFF_BASE_NMI, addTroops, capacityOf, menOf, settleCargo } from '../logistics/supply.ts'
import type { BaseState, SimState, Troops, World } from '../state.ts'
import { type Side, type TaskForce, goingBack } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'

/**
 * Bringing a side's own men away over a beach (`doc/simulation/land.md`, "Taking men off"): the staff's fast runs do it
 * for men it has given up (`ai/runs.ts`), and a player can order it of any force lying off, for which the staff leaves
 * those men alone.
 */

/** Men taken aboard from a beach in an hour, as many as are put ashore. */
export const MEN_PER_HOUR = 600

/** So many men out of a body of troops: whole formations' shares, the largest first. */
export function draw(troops: readonly Troops[], men: number): Troops[] {
  const drawn: Troops[] = []
  let left = men
  for (const each of [...troops].sort((a, b) => b.men - a.men || a.unitId.localeCompare(b.unitId))) {
    const going = Math.min(left, each.men)
    if (going > 0) drawn.push({ unitId: each.unitId, men: going })
    left -= going
  }
  return drawn
}

/** An hour's boats bring men off a beach to the ships lying there. Returns how many. */
export function embark(state: SimState, world: World, taskForce: TaskForce, base: BaseState): number {
  const there = menAt(base, taskForce.side)
  const capacity = capacityOf(state, world.data, taskForce)
  const cargo = (taskForce.cargo ??= { oilTons: 0, suppliesTons: 0, troops: [], capacity })
  const going = draw(there, Math.min(MEN_PER_HOUR, Math.max(0, capacity.troops - menOf(cargo.troops))))
  for (const each of there) each.men -= going.find(other => other.unitId === each.unitId)?.men ?? 0
  const left = there.filter(each => each.men > 0)
  if (base.side === taskForce.side) base.garrison = left
  else if (base.ashore) base.ashore.troops = left
  addTroops(cargo.troops, going)
  if (menOf(going) > 0) shipCalled(state, base, taskForce.side)
  if (left.length === 0 && base.side !== taskForce.side) {
    // The last are off: there is no one left to fight.
    delete base.ashore
    delete base.defence
  }
  return menOf(going)
}

/** Whether a player's force is taking a side's men off a base: the staff sends them nothing, doesn't attack with them, and doesn't come for them itself. */
export const beingTakenOff = (state: SimState, side: Side, baseId: string): boolean => state.taskForces.some(taskForce => taskForce.side === side && taskForce.takingOff?.base === baseId)

/** Why a force can't take men off the base it lies off, if it can't. */
export function whyNotTakeOff(state: SimState, world: World, taskForce: TaskForce, base: BaseState | undefined): string | undefined {
  const record = base && world.data.bases[base.id]
  if (!base || !record || distanceNmi(taskForce.position, record.position) > OFF_BASE_NMI) return `The task force must be within ${OFF_BASE_NMI} nautical miles of the base to take men off.`
  if (menOf(menAt(base, taskForce.side)) <= 0) return 'You have no men there.'
  if (base.side === taskForce.side && !foughtFor(base)) return 'Nobody is fighting for it: load its garrison as you form a task force there.'
  const { troops } = capacityOf(state, world.data, taskForce)
  if (troops <= 0) return 'None of its ships can carry men.'
  return troops <= menOf(taskForce.cargo?.troops ?? []) ? 'Its ships are full of men already.' : undefined
}

/** The base a force lies off with men of its side's on it who are fighting there. */
export function menOffBeach(state: SimState, world: World, taskForce: TaskForce): BaseState | undefined {
  return state.bases.find(base => {
    const record = world.data.bases[base.id]
    return record !== undefined && base.ashore !== undefined && menOf(menAt(base, taskForce.side)) > 0 && distanceNmi(taskForce.position, record.position) <= OFF_BASE_NMI
  })
}

/** Orders a force to take its side's men off the base it lies off, or to stop. Returns why it can't, if it can't. */
export function orderTakeOff(state: SimState, world: World, taskForce: TaskForce, stop: boolean): string | undefined {
  if (stop) {
    delete taskForce.takingOff
    return undefined
  }
  settleCargo(state, world.data, taskForce)
  const base = menOffBeach(state, world, taskForce)
  const why = whyNotTakeOff(state, world, taskForce, base)
  if (why !== undefined || !base) return why
  if (taskForce.takingOff?.base === base.id) return undefined
  taskForce.takingOff = { base: base.id, men: 0 }
  // It lies there for it, at its player's order and nobody else's.
  delete taskForce.landing
  delete taskForce.unloading
  delete taskForce.mission
  delete taskForce.staff
  taskForce.route = []
  return undefined
}

/** Once an hour: each force ordered to brings its side's men off. One put off the beach by a raid or a fight waits until it is back. */
export function hourOfTakingOff(state: SimState, world: World): void {
  const engaged = new Set(state.engagements.flatMap(engagement => engagement.taskForceIds))
  for (const taskForce of state.taskForces) {
    const order = taskForce.takingOff
    if (!order || engaged.has(taskForce.id) || (taskForce.battle && taskForce.layAt) || goingBack(taskForce)) continue
    settleCargo(state, world.data, taskForce)
    const base = state.bases.find(each => each.id === order.base)
    const record = world.data.bases[order.base]
    const near = base && record && distanceNmi(taskForce.position, record.position) <= OFF_BASE_NMI
    const before = base ? menOf(menAt(base, taskForce.side)) : 0
    if (near && before > 0) order.men += embark(state, world, taskForce, base)
    const left = base ? menOf(menAt(base, taskForce.side)) : 0
    const aboard = menOf(taskForce.cargo?.troops ?? [])
    const full = aboard >= capacityOf(state, world.data, taskForce).troops
    if (near && left > 0 && !full) continue
    delete taskForce.takingOff
    const figure = (men: number): string => men.toLocaleString('en-GB')
    const taken = `${figure(order.men)} men have been taken off`
    const why = left <= 0 ? (order.men > 0 ? `${taken}, and none are left there.` : 'none of our men are left there.') : near ? `${taken}. Its ships are full, and ${figure(left)} men are still there.` : `${taken}. It is no longer off the beach, and ${figure(left)} men are still there.`
    tell(state, { side: taskForce.side, kind: 'menTakenOff', baseId: order.base, taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...(record?.position ?? taskForce.position) }, detail: why })
  }
}
