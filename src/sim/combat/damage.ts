import type { ShipState } from '../state.ts'
import { shipRecord } from '../data/ships.ts'
import { damageControlOf, portablePumpsOf } from './crews.ts'
import { burn } from './damage/fire.ts'
import { work } from './damage/girder.ts'
import { officer } from './damage/officer.ts'
import { petrolAndOrdnance } from './damage/petrol.ts'
import { type Context, condition, modelOf, refresh, tellCrippled } from './damage/state.ts'
import { drown } from './damage/repair.ts'
import { flow, pourRisers, shore } from './damage/water.ts'

/**
 * Damage and damage control (`doc/simulation/damage.md`). A ship has no hit points: her state is the water and
 * fire in her compartments and which of her systems still work, and what she can do follows from those. What the rest
 * of the simulation needs of it is here; the parts of it are in `damage/`.
 */

export { type CrashHit, SPLASH_FIRE, applyCrash, crashAlongside } from './damage/crash.ts'
export { type BombHit, type HitResult, type ShellHit, type TorpedoHit, applyBombHit, applyNearMiss, applyShellHit, applyStormDamage, applyTorpedoHit, bombPenetrationMm, torpedoAlong } from './damage/hits.ts'
export { GIRDER_CUT, girderGone } from './damage/girder.ts'
export { DECISION_LABELS, decide } from './damage/officer.ts'
export { repairBill } from './damage/repair.ts'
export { SEA_VALVES_SECONDS } from './damage/water.ts'
export { type Condition, type Context, condition, ensureDamage, gutted, modelOf, shipPosition, sinkShip, stability, struck, tellCrippled, tellStruck, working } from './damage/state.ts'

/** Carries a ship's flooding, fires and damage control forward by a number of seconds. */
export function damageStep(context: Context, ship: ShipState, seconds: number): void {
  const { state, world } = context
  const found = modelOf(world.data, ship.id)
  const damage = ship.damage
  if (!found || !damage || ship.sunk) return
  const { shipClass, model } = found
  const control = damageControlOf(world.data, shipRecord(world.data, ship.id)?.navy ?? shipClass.navy, state.time)
  // Ships alongside pass over hoses (`fire.ts`), and a pump (`disabled.ts`).
  const own = condition(shipClass, model, damage)
  // Whatever has hurt her: a bomb, a torpedo or a fire cripples as a shell does.
  tellCrippled(context, ship, shipClass, own)
  const now = damage.alongside ? { ...own, pumps: own.pumps + 1 } : own

  const portable = damage.abandoned === undefined ? portablePumpsOf(control, shipClass.type, now.power > 0) : 0
  flow(context, ship, model, damage, { fixedM3: now.pumps * model.pumpM3PerSecond * seconds, portableM3: (portable * seconds) / 60 }, seconds)
  drown(model, damage)
  pourRisers(context, model, damage, now.fireMain, seconds)
  if (!work(context, ship, model, damage, seconds)) return
  if (!burn(context, ship, shipClass, model, damage, own, control, seconds)) return
  petrolAndOrdnance(context, ship, shipClass, model, damage, seconds)
  for (const party of damage.parties) {
    if (party.task === 'flood' && party.strength > 0) shore(model, damage, party.compartment, party.strength * seconds)
    // Men are found from the rest of the crew to bring a party back to strength.
    if (party.strength < 1) party.strength = Math.min(1, party.strength + seconds / 6000)
  }

  refresh(context, ship, model, damage)
  if (ship.sunk) return
  officer(context, ship, shipClass, model, damage, own, control)
  refresh(context, ship, model, damage)
}

/** Whether a ship's damage still needs carrying forward: something burning, flooding or waiting on the captain. */
export function damageActive(ship: ShipState): boolean {
  const damage = ship.damage
  if (!damage || ship.sunk) return false
  const some = (values: readonly number[]): boolean => values.some(value => value > 0)
  return damage.decisions.length > 0 || damage.seaValves === true || some(damage.fire) || some(damage.breach) || some(damage.riddled) || some(damage.leak) || damage.girder.length > 0 || damage.fuel?.leakingSince !== undefined || some(damage.flood) || damage.deliberate.length > 0
}
