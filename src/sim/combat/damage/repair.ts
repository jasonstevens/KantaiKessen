import type { ShipDamage } from '../../state.ts'
import type { Compartment, ShipModel, SystemKind } from '../shipModel.ts'
import { GIRDER_CUT, girderGone } from './girder.ts'
import { fraction } from './state.ts'

/**
 * What a ship's damage costs in the yard: worked out from what is wrong with her, not from how often she was hit, in
 * days at a fleet base (`doc/simulation/damage.md`, "The repair bill").
 */

/** The first hold a torpedo, mine or close near miss opened, and each more: La Vallette 114 days in the yard, New Orleans about 120, Houston 196 for two hits. */
const FIRST_HOLD_DAYS = 90
const FURTHER_HOLD_DAYS = 20
/** Each section of machinery the water stood in: Houston's four. */
const DROWNED_DAYS = 15
/** A lost end: New Orleans. */
const END_DAYS = 30
/** Her girder cut: Hambleton, a year from the hit to service. */
const GIRDER_DAYS = 60
/** Each bomb that burst inside her (judgement; Enterprise's three took 27 days). */
const BOMB_DAYS = 12
/** Each space burnt out: Franklin, 88 days from October 1944's hit to service. */
const BURNT_DAYS = 8
const BURNT_HANGAR_DAYS = 15
/** Each shell, and the most they come to together (judgement; A. W. Grant's 22 took four months). */
const SHELL_DAYS = 3
const SHELLS_MOST_DAYS = 60
/** Each system destroyed (judgement), those not named the least. */
const SYSTEM_DAYS: Partial<Record<SystemKind, number>> = { boiler: 10, dieselGenerator: 10, generator: 10, turbine: 10, turret: 30 }
const OTHER_SYSTEM_DAYS = 5

/** This full, a section's machinery has stood in the water. */
const DROWNED = 0.6

/** Marks the sections of machinery the water has got into, which pumping out does not put right. */
export function drown(model: ShipModel, damage: ShipDamage): void {
  for (const c of model.compartments) {
    if ((c.kind === 'boilerRoom' || c.kind === 'engineRoom') && !damage.drowned.includes(c.section) && fraction(model, damage, c.index) >= DROWNED) damage.drowned.push(c.section)
  }
}

/** The largest piece of work, and half of all the rest: a yard works in several places at once (judgement). */
export function repairBill(model: ShipModel, damage: ShipDamage): number {
  const kindOf = (index: number): Compartment['kind'] => (model.compartments[index] as Compartment).kind
  const work = [
    ...Array.from({ length: damage.opened }, (_, index) => (index === 0 ? FIRST_HOLD_DAYS : FURTHER_HOLD_DAYS)),
    ...damage.drowned.map(() => DROWNED_DAYS),
    ...Object.keys(damage.ends ?? {}).map(() => END_DAYS),
    ...(girderGone(damage) >= GIRDER_CUT ? [GIRDER_DAYS] : []),
    ...Array.from({ length: damage.bombsInside }, () => BOMB_DAYS),
    ...damage.burnt.flatMap((burnt, index) => (burnt > 0.5 ? [kindOf(index) === 'hangar' ? BURNT_HANGAR_DAYS : BURNT_DAYS] : [])),
    Math.min(SHELLS_MOST_DAYS, damage.shellHits * SHELL_DAYS),
    ...damage.systems.flatMap((state, index) => (state < 0.5 ? [SYSTEM_DAYS[(model.systems[index] as (typeof model.systems)[number]).kind] ?? OTHER_SYSTEM_DAYS] : [])),
    damage.stormDays ?? 0,
  ]
  const largest = Math.max(...work)
  return largest + (work.reduce((sum, days) => sum + days, 0) - largest) / 2
}
