import type { ShipType } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import { CARRIERS_STAND_OFF_NMI, type TaskForce, WARSHIPS_STAND_OFF_NMI } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { isLand } from '../world/landMask.ts'
import { findRoute } from '../world/pathfinding.ts'
import { stopShort } from './convoy.ts'
import { classOf } from './fuel.ts'
import { menOf } from './supply.ts'

const CARRIERS: ReadonlySet<ShipType | undefined> = new Set(['escortCarrier', 'fleetCarrier', 'lightCarrier'])
/** What the staff sends a force to a base for that puts men or stores ashore there, or shells it. */
const COMES_IN: ReadonlySet<string> = new Set(['bombard', 'invade', 'reinforce', 'run'])

/** How far off an enemy base this force stops of itself: nothing where it has men or stores to put ashore. */
export function standOffNmi(world: World, taskForce: TaskForce): number {
  if (menOf(taskForce.cargo?.troops ?? []) > 0 || (taskForce.cargo?.suppliesTons ?? 0) > 0) return 0
  return taskForce.shipIds.some(id => CARRIERS.has(classOf(world.data, id)?.type)) ? CARRIERS_STAND_OFF_NMI : WARSHIPS_STAND_OFF_NMI
}

/** Whether a force already has orders to land at a base, shell it or bring its men off: sending it there again changes nothing. */
export function ordersAt(taskForce: TaskForce, baseId: string): boolean {
  const { mission } = taskForce
  return taskForce.landing?.base === baseId || taskForce.bombarding?.base === baseId || taskForce.takingOff?.base === baseId || (mission !== undefined && 'base' in mission && COMES_IN.has(mission.kind) && mission.base === baseId)
}

/** The degrees either side of the bearing it lies on in which a force already too near looks for sea to open out to. */
const LOOK_ROUND = [0, 15, -15, 30, -30, 45, -45, 60, -60, 90, -90, 120, -120, 150, -150, 180]

/**
 * The way to so far off a base: along the way there and stopped short, or, for a force nearer than that already, out to it.
 * Undefined where there is no way by sea.
 */
export function routeOff(world: World, taskForce: TaskForce, base: Position, nmi: number): Position[] | undefined {
  if (distanceNmi(taskForce.position, base) > nmi) {
    const route = findRoute(world.mask, taskForce.position, base)
    if (!route) return undefined
    const way = { position: taskForce.position, route }
    stopShort(way, base, nmi)
    return way.route
  }
  const bearing = bearingDegrees(base, taskForce.position)
  for (const turn of LOOK_ROUND) {
    const to = destination(base, (bearing + turn + 360) % 360, nmi)
    const route = isLand(world.mask, to.lat, to.lon) ? undefined : findRoute(world.mask, taskForce.position, to)
    if (route) return route
  }
  return undefined
}

/** The way a force takes when it is sent to a base: right in to its own side's, or where told to; off an enemy's, short of it. */
export function routeToBase(state: SimState, world: World, taskForce: TaskForce, baseId: string, rightIn: boolean): Position[] | undefined {
  const at = world.data.bases[baseId]?.position
  if (!at) return undefined
  const enemy = state.bases.some(base => base.id === baseId && base.side !== taskForce.side)
  const nmi = enemy && !rightIn ? standOffNmi(world, taskForce) : 0
  return nmi > 0 ? routeOff(world, taskForce, at, nmi) : findRoute(world.mask, taskForce.position, at)
}
