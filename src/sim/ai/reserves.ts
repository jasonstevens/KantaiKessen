import { SECONDS_PER_DAY } from '../core/clock.ts'
import { portNow } from '../data/ports.ts'
import { menOf } from '../logistics/supply.ts'
import type { BaseState, SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { underHisAir } from './contest.ts'
import { MEN_FOR_EACH, believedStrength } from './estimate.ts'
import { marchingOn } from './overland.ts'
import { FEWEST_MEN, FERRY_FOR_MEN, FERRY_MOST_MEN, LANDING_KNOTS, aims, basesNear, cargoRoom, escortsAt, expedition, ferryCargoShips, menToHold, send, spareMen, weighPassage } from './theatre.ts'
import { addTypes, typesOfShips } from './risk.ts'

/**
 * Reserves (`doc/ai.md`, "Reserves"): men at the rear brought forward, a convoy at a time, to where the landings to come
 * can be staged from, in the ships that carry men between ports and can't land them, so that those that can make the
 * short way to the beach. The same for both sides; a side with no such ships has none.
 */

/** How far ahead the staff looks for the men its landings will want. Judgement: a convoy of Liberty ships takes a month from San Francisco by way of Pearl Harbor to the Marshalls. */
const RESERVES_AHEAD_SECONDS = 60 * SECONDS_PER_DAY
/** Men this near a landing's beach are at hand for it: five days in transports at 12 knots, and as long again to come back for more. Judgement. */
const AT_HAND_NMI = 1440
/** Convoys of reserves started in a day. */
const RESERVE_CONVOYS_A_DAY = 1

/** The side's men on their way by sea to a base. */
const comingTo = (state: SimState, side: Side, baseId: string): number =>
  state.taskForces.reduce((sum, each) => sum + (each.side === side && each.mission?.kind === 'reinforce' && each.mission.base === baseId ? menOf(each.cargo?.troops ?? []) : 0), 0)

/**
 * Where men are to be brought to, how many, and from where, the nearest first: for the first of the landings to come that has too few at hand to make it with,
 * those at hand for the ones before it being theirs, the nearest base out of his aircraft's reach, a port before an anchorage.
 */
export function reservesWanted(state: SimState, world: World, side: Side): { to: BaseState; short: number; from: { base: BaseState; men: number }[] }[] {
  const wanted: { to: BaseState; short: number; from: { base: BaseState; men: number }[] }[] = []
  const left = new Map<BaseState, number>()
  const has = (base: BaseState): number => {
    let men = left.get(base)
    if (men === undefined) left.set(base, (men = Math.max(0, spareMen(state, world, base)) + comingTo(state, side, base.id)))
    return men
  }
  for (const { base: aim } of aims(state, world, side, RESERVES_AHEAD_SECONDS)) {
    const at = world.data.bases[aim.id]?.position
    if (!at || marchingOn(state, side, aim)) continue
    let need = Math.max(FEWEST_MEN, Math.ceil(believedStrength(state, world, side, aim.id) * MEN_FOR_EACH), menToHold(state, world, side, aim))
    const near = basesNear(state, world, side, at).filter(({ base, nmi }) => nmi <= AT_HAND_NMI && base !== aim)
    for (const { base } of near) {
      const men = has(base)
      if (men < FEWEST_MEN) continue
      const taken = Math.min(men, need)
      left.set(base, men - taken)
      need -= taken
      if (need <= 0) break
    }
    if (need <= 0) continue
    const safe = near.filter(({ base }) => !underHisAir(state, world, side, world.data.bases[base.id]?.position ?? at))
    const to = (safe.find(({ base }) => portNow(world.data, base, state.time) !== 'anchorage') ?? safe[0])?.base
    const toAt = to && world.data.bases[to.id]?.position
    if (!to || !toAt || wanted.some(each => each.to === to)) continue
    // From beyond there, what the landings before it leave.
    const from = basesNear(state, world, side, toAt).flatMap(({ base }) => (near.some(each => each.base === base) || base === to || has(base) < FERRY_FOR_MEN ? [] : [{ base, men: has(base) }]))
    wanted.push({ to, short: Math.max(need, FERRY_FOR_MEN), from })
  }
  return wanted
}

/** Once a day, with what the day's landings, reliefs and garrisons have left: a convoy of reserves starts, or the ships for one go to where its men are. */
export function dayOfReserves(state: SimState, world: World, side: Side): void {
  if (!state.bases.some(base => base.side === side && cargoRoom(world, base) > 0)) return
  let sent = 0
  for (const { to, short, from: rear } of reservesWanted(state, world, side)) {
    if (sent >= RESERVE_CONVOYS_A_DAY) return
    const at = world.data.bases[to.id]?.position
    if (!at) continue
    for (const { base: from, men: free } of rear) {
      const fromAt = world.data.bases[from.id]?.position
      if (!fromAt) continue
      const nmi = distanceNmi(fromAt, at)
      const men = Math.min(short, FERRY_MOST_MEN, free)
      const found = cargoRoom(world, from) >= FERRY_FOR_MEN ? expedition(state, world, from, to.id, men, 'reinforce', true, undefined, false, true) : undefined
      if (!found || menOf(found.units) < FERRY_FOR_MEN) {
        // The men are there, and no ships: they are sent for, once.
        if (cargoRoom(world, from) < FERRY_FOR_MEN && ferryCargoShips(state, world, side, from, men)) return
        continue
      }
      const ships = addTypes({ transport: 1 }, typesOfShips(world, escortsAt(state, world, side, from, nmi, to.id).ships))
      if (!weighPassage(state, world, side, fromAt, at, ships, LANDING_KNOTS, 'medium').go || !send(state, world, side, to, from, nmi, found, 'reinforce')) continue
      sent++
      break
    }
  }
}
