import { orderBombardment, shareWorth } from '../combat/bombard.ts'
import { gunsKnown } from '../combat/shore.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { coversBeaches } from '../land/ground.ts'
import { gunsOf } from '../land/guns.ts'
import { stopShort } from '../logistics/convoy.ts'
import { classOf } from '../logistics/fuel.ts'
import type { BaseState, SimState, World } from '../state.ts'
import type { Mission, Side, TaskForce } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { goTo, landingOn } from './contest.ts'
import { keepWay, standOff } from './theatre.ts'

/**
 * Naval gunfire before a landing (`doc/ai.md`, "Guns over a beach"): where the enemy's coast guns cover every beach of a
 * place, the covering force's heavy ships go in and shell them, and the transports wait out of their reach until it has.
 * The same for both sides.
 */

/** They fire from here: beyond it aimed fire at guns falls off (`combat/shore.ts`). */
const SHELLS_FROM_NMI = 3
/** And again a day later, if they have fired since. */
const SHELLS_AGAIN_SECONDS = 20 * 3600
/** The fire wanted on each mount, in bombers that bomb well. */
const FIRE_A_MOUNT = 1
/** The transports wait this far outside the guns' reach. */
const CLEAR_NMI = 10
/** And no longer than this after they were to be there: without the gunfire they were to go in behind, they go home. */
export const WAITS_FOR_GUNFIRE_SECONDS = 3 * SECONDS_PER_DAY

/** The guns that cover every beach of an enemy's base, as the staff knows them: their reach, their largest calibre and how many. */
export interface BeachGuns {
  nmi: number
  calibreMm: number
  mounts: number
}

/** What the staff knows of the guns that cover every beach of an enemy's base, if any do. */
export function gunsOverBeach(state: SimState, world: World, side: Side, base: BaseState): BeachGuns | undefined {
  if (base.side === side || !coversBeaches(world.data.bases[base.id], base.side, state.time)) return undefined
  const known = gunsKnown(state, world, base)
  return known.nmi > 0 ? { ...known, mounts: gunsOf(state, world, base).reduce((sum, each) => sum + (each.record.role === 'antiAircraft' ? 0 : each.record.mounts), 0) } : undefined
}

/** Whether ships could silence such guns: those of them with heavier ones have fire enough to spare for so much on each mount, which puts out most in the open (`land/guns.ts`). */
export const couldSilence = (world: World, shipIds: readonly string[], guns: BeachGuns): boolean =>
  shipIds.reduce((sum, id) => sum + ((classOf(world.data, id)?.main ?? []).some(mount => (world.data.guns[mount.gun]?.calibreMm ?? 0) > guns.calibreMm) ? shareWorth(world.data, id) : 0), 0) >= guns.mounts * FIRE_A_MOUNT

/** Takes a covering force in to shell the guns over the beach of the landing it covers. Returns whether it is about that. */
export function shellsGuns(state: SimState, world: World, taskForce: TaskForce, mission: Extract<Mission, { kind: 'cover' }>, base: BaseState, knots: number): boolean {
  const guns = gunsOverBeach(state, world, taskForce.side, base)
  const at = world.data.bases[base.id]?.position
  if (!guns || !at || !landingOn(state, taskForce.side, base.id)) return false
  if (taskForce.bombarding) return true
  const { shelled } = mission
  if (shelled !== undefined && (state.time - shelled < SHELLS_AGAIN_SECONDS || !Object.values(base.firedOn ?? {}).some(time => time > shelled + SHELLS_AGAIN_SECONDS / 2))) return false
  if (!couldSilence(world, taskForce.shipIds, guns)) return false
  if (distanceNmi(taskForce.position, at) <= SHELLS_FROM_NMI + 0.5) {
    if (orderBombardment(state, world, taskForce, base.id, 'guns') !== undefined) return false
    mission.shelled = state.time
    return true
  }
  goTo(world, taskForce, at, SHELLS_FROM_NMI, knots)
  stopShort(taskForce, at, SHELLS_FROM_NMI)
  return taskForce.route.length > 0
}

/**
 * What a landing force that is to go in behind gunfire does this hour: `wait` out of the guns' reach until a covering force has
 * fired on them, `go` in once one has, or `home` where none is left to, or it has waited too long.
 */
export function awaitsGunfire(state: SimState, world: World, taskForce: TaskForce, mission: Extract<Mission, { kind: 'invade' }>, base: BaseState): 'go' | 'home' | 'wait' {
  if (mission.gunfire === undefined) return 'go'
  const guns = gunsOverBeach(state, world, taskForce.side, base)
  const at = world.data.bases[base.id]?.position
  const off = (guns?.nmi ?? 0) + CLEAR_NMI
  const near = at !== undefined && distanceNmi(taskForce.position, at) <= off + CLEAR_NMI * 3
  const covers = state.taskForces.filter(each => each.side === taskForce.side && each.mission?.kind === 'cover' && each.mission.base === base.id)
  if (!guns || base.ashore?.side === taskForce.side || covers.some(each => each.mission?.kind === 'cover' && each.mission.shelled !== undefined && !each.bombarding)) {
    delete mission.gunfire
    // From its beat it steers for the beach.
    if (near) taskForce.route = []
    return 'go'
  }
  // Till it is there it goes on: a covering force may yet come up.
  if (!at || !near) return 'go'
  if (state.time > mission.gunfire || !covers.some(each => couldSilence(world, each.shipIds, guns))) return 'home'
  keepWay(state, world, taskForce, standOff(world, base.id, mission.home, off + CLEAR_NMI), at, mission.home)
  return 'wait'
}

/** Until when a landing sent to a beach under guns waits for them to be shelled, by when it is to be there. */
export const gunfireBy = (state: SimState, world: World, side: Side, base: BaseState, arrive: SimTime): SimTime | undefined =>
  gunsOverBeach(state, world, side, base) ? arrive + WAITS_FOR_GUNFIRE_SECONDS : undefined
