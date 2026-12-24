import type { BaseView, TaskForceView } from '../../sim/view.ts'
import { distanceNmi } from '../../sim/world/geometry.ts'

/** A base a landing could be mounted from: its men, and how many the transports lying there can carry. */
export interface LandFrom {
  id: string
  name: string
  nmi: number
  men: number
  lift: number
}

/** A force of the player's with men aboard that could be sent. */
export interface LandWith {
  taskForce: TaskForceView
  nmi: number
  men: number
}

/** The nearest so many of each: bases with men, bases with transports, forces with men aboard. */
const NEAREST = 3
/** Fewer men than this are an atoll's keepers, and no landing force. */
const LEAST_MEN = 500

/** The bases a landing at another could be mounted from: the nearest with men, and the nearest with transports, together and nearest first. */
export function landFrom(target: BaseView, bases: readonly BaseView[], side: BaseView['side']): LandFrom[] {
  const own = bases
    .filter(base => base.side === side)
    .map(base => ({
      id: base.id,
      name: base.name,
      nmi: distanceNmi(base.position, target.position),
      men: base.garrison.reduce((sum, troops) => sum + troops.men, 0),
      lift: base.shipping.reduce((sum, ship) => sum + ship.count * ship.troops, 0),
    }))
    .sort((a, b) => a.nmi - b.nmi || a.name.localeCompare(b.name))
  const near = new Set([...own.filter(each => each.men >= LEAST_MEN).slice(0, NEAREST), ...own.filter(each => each.lift > 0).slice(0, NEAREST)])
  return own.filter(each => near.has(each))
}

/** The nearest forces of the player's own with men aboard. */
export function landWith(target: BaseView, taskForces: readonly TaskForceView[]): LandWith[] {
  return taskForces
    .filter(each => !each.staff && (each.landingParty?.aboard ?? 0) > 0)
    .map(taskForce => ({ taskForce, nmi: distanceNmi(taskForce.position, target.position), men: taskForce.landingParty?.aboard ?? 0 }))
    .sort((a, b) => a.nmi - b.nmi || a.taskForce.name.localeCompare(b.taskForce.name))
    .slice(0, NEAREST)
}
