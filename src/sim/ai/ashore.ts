import { SECONDS_PER_DAY } from '../core/clock.ts'
import { atCrossing } from '../land/march.ts'
import { beingTakenOff } from '../land/takeOff.ts'
import { menOf, strengthOf } from '../logistics/supply.ts'
import type { BaseState, LandForce, SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { MEN_FOR_EACH_OVERDUE, believedGarrison } from './estimate.ts'

/**
 * Attack or hold (`doc/ai.md`, "The fight ashore"): each day, before the day's fighting, each side's men on a base
 * being fought for are ordered to attack or to hold where they are, by what the staff believes is in front of them.
 * One rule for the force ashore and the garrison, of either side; the player can give the order himself.
 */

/** A side attacks with `MEN_FOR_EACH_OVERDUE` times what it believes it faces, and breaks off having lost this share of what it began with. */
const BREAK_OFF = 0.12
/** Men ashore who have held this long, out of supplies and with less than this share of what they believe they face, are to be taken off. */
const GIVE_UP_SECONDS = 21 * SECONDS_PER_DAY
const GIVE_UP_ODDS = 0.33

/** What a side believes its men on a base are fighting: men by what they are worth. */
export function facing(state: SimState, world: World, side: Side, base: BaseState): number {
  const believed = base.side === side ? state.estimates[side].ashore[base.id] : believedGarrison(state, world, side, base.id)
  return believed ? believed.men * believed.quality : 0
}

/** One side's order for the day at a base: `fresh` where its men have only just landed, and attack whatever they believe; `leaving` where a player is taking them off, and they hold. */
function decide(state: SimState, force: LandForce, men: number, strength: number, faced: number, fresh: boolean, leaving: boolean): void {
  const attacked = force.attacks === true
  // An attack once begun goes on until it has cost too much, and is then broken off for a day at the least.
  const attack = force.ordered ?? (leaving ? false : attacked ? men >= (force.began ?? men) * (1 - BREAK_OFF) : fresh || strength >= faced * MEN_FOR_EACH_OVERDUE)
  if (attack) {
    if (!attacked) force.began = men
    // Reinforced, it is a larger attack.
    force.began = Math.max(force.began ?? men, men)
    force.attacks = true
    delete force.heldSince
  } else {
    force.heldSince ??= state.time
    delete force.attacks
    delete force.began
  }
}

/** Once a day, before the fight ashore is settled. */
export function dayOfOrdersAshore(state: SimState, world: World): void {
  for (const base of state.bases) {
    const { ashore } = base
    if (!ashore) {
      delete base.defence
      continue
    }
    const defence = (base.defence ??= {})
    const men = menOf(ashore.troops)
    const strength = strengthOf(world.data, ashore.troops)
    const faced = facing(state, world, ashore.side, base)
    const leaving = beingTakenOff(state, ashore.side, base.id)
    decide(state, ashore, men, strength, faced, state.time - ashore.since < SECONDS_PER_DAY, leaving)
    decide(state, defence, menOf(base.garrison), strengthOf(world.data, base.garrison), facing(state, world, base.side, base), false, beingTakenOff(state, base.side, base.id))
    if (!leaving && ashore.heldSince !== undefined && state.time - ashore.heldSince >= GIVE_UP_SECONDS && ashore.suppliesTons <= 0 && strength < faced * GIVE_UP_ODDS) ashore.takeOff = true
    else delete ashore.takeOff
  }
  waitAtTheWater(state, world)
}

/** An army at a crossing waits for the men on the road behind it, while it is not strong enough by itself for what is believed to be over the water. */
function waitAtTheWater(state: SimState, world: World): void {
  for (const march of state.marches) {
    delete march.waits
    const base = state.bases.find(each => each.id === march.to)
    if (march.atWater === undefined || !base || base.side === march.side) continue
    const there = atCrossing(state, base.id, march.side).reduce((sum, each) => sum + strengthOf(world.data, each.troops), base.ashore?.side === march.side ? strengthOf(world.data, base.ashore.troops) : 0)
    const coming = state.marches.some(each => each.side === march.side && each.atWater === undefined && !each.halted && !each.beaten && (each.to === base.id || each.to === march.from))
    if (coming && there < facing(state, world, march.side, base) * MEN_FOR_EACH_OVERDUE) march.waits = true
  }
}

/** The player's order to their own men on a base being fought for: attack, hold, or as the staff thinks best. */
export function setLandOrders(state: SimState, side: Side, baseId: string, attack: boolean | null): string | undefined {
  const base = state.bases.find(each => each.id === baseId)
  // An army at the water is told to cross or to wait as men ashore are told to attack or to hold.
  const waiting = base && base.side !== side ? atCrossing(state, base.id, side) : []
  for (const march of waiting) {
    if (attack === null) delete march.ordered
    else march.ordered = attack
  }
  if (waiting.length > 0 && base?.ashore?.side !== side) return undefined
  if (!base?.ashore) return 'There is no fighting there.'
  const force: LandForce | undefined = base.side === side ? (base.defence ??= {}) : base.ashore.side === side ? base.ashore : undefined
  if (!force) return 'You have no men there.'
  if (attack === null && force.ordered !== undefined) {
    delete force.ordered
    // Judged afresh: an attack the player ordered is not one the staff began.
    delete force.attacks
    delete force.began
  } else if (attack !== null) force.ordered = attack
  return undefined
}
