import type { ShipDamage, ShipState } from '../../state.ts'
import type { ShipModel } from '../shipModel.ts'
import { type Context, fraction, note, report, roll, sinkShip } from './state.ts'
import { holeSide, seaAt } from './water.ts'

/**
 * The hull's girder: what a torpedo, a mine or a magazine takes of the strength that holds a ship together, how she
 * loses an end, and how she breaks in two, at once or hours on (`doc/simulation/damage.md`).
 */

/** A hole's length against half the girth of the hull: this many metres to the cube root of a warhead's kilograms. A Type 93 takes 0.8 of a Fletcher and half of a New Orleans. */
const HOLE_M = 1.5
/** The ends are finer and give more easily: a hit in the first or last fifth of her length counts half as much again. */
const END_SHARE = 0.2
const END_WEAKER = 1.5
/** With this much gone an end is wrecked, and amidships she may break as she works. */
export const GIRDER_CUT = 0.6
/** She breaks at once never with this much gone, always with this much more: Hambleton held at 0.71 and Bristol didn't, La Vallette held at 0.63 and Akizuki at 0.70, Hamakaze broke at 0.82. */
const BREAKS_FROM = 0.67
const BREAKS_OVER = 0.2
/** The chance in an hour that a ship with 0.8 gone breaks as she works, less with less and none at 0.6: Akizuki, Hambleton, La Vallette, Naka and Yubari went days and never did. */
const GIRDER_HAZARD = 0.01
/**
 * With more machinery spaces flooded than her size bears, so many times that. Small ships with more than two flooded broke twice in some six hours of
 * it (Beatty and Fechteler), which is oftener still.
 */
const OVERLOADED = 20
const HEAVY_WEATHER = 3
const DRIVEN = 2
const AT_REST = 0.25
/** The shafts go with a wrecked stern this often (Takao was towed; judgement). */
const SHAFTS_LOST = 0.7

/** The most of her strength that is gone anywhere amidships: holes add as they overlap along her length (Helena's two, 3.7 m apart, broke her; Atago's four, spread along her, didn't). */
export function girderGone(damage: ShipDamage): number {
  return damage.girder.reduce((most, one) => Math.max(most, damage.girder.reduce((sum, other) => sum + other.loss * Math.max(0, 1 - Math.abs(one.atM - other.atM) / ((one.holeM + other.holeM) / 2)), 0)), 0)
}

/** Everything beyond a hit near one end is gone or open to the sea, and the ship goes on without it. */
export function wreckEnd(context: Context, ship: ShipState, model: ShipModel, damage: ShipDamage, end: 'bow' | 'stern', section: number): void {
  const ends = (damage.ends ??= {})
  const had = ends[end]
  if (had !== undefined && (end === 'bow' ? had >= section : had <= section)) return
  ends[end] = section
  const beyond = (at: number): boolean => (end === 'bow' ? at < section : at > section)
  for (const c of model.compartments) {
    if (!beyond(c.section)) continue
    if (c.level === 'hold') {
      damage.breach[c.index] = Math.max(damage.breach[c.index] as number, 4)
      damage.flood[c.index] = c.floodableM3
    } else holeSide(damage, c.index, Math.max(0, 4 - (damage.riddled[c.index] as number)))
    damage.fire[c.index] = 0
  }
  for (const system of model.systems) if (beyond((model.compartments[system.compartment] as (typeof model.compartments)[number]).section)) damage.systems[system.index] = 0
  if (end === 'stern') {
    const shafts = roll(context) < SHAFTS_LOST
    for (const system of model.systems) if (system.kind === 'steering' || (shafts && system.kind === 'turbine')) damage.systems[system.index] = 0
  }
  const lost = end === 'bow' ? 'Bow lost' : 'Stern lost'
  note(context.state, damage, `${lost}.`)
  if (had === undefined) report(context.state, ship, `${lost}: she goes on without it`)
}

/** An explosion against or under the hull cuts into its girder. Returns false if it broke her in two. */
export function cutGirder(context: Context, ship: ShipState, model: ShipModel, damage: ShipDamage, along: number, tntKg: number): boolean {
  const section = Math.min(model.sections - 1, Math.floor(along * model.sections))
  const loss = Math.min(0.97, (HOLE_M * Math.cbrt(tntKg)) / (model.draughtM + model.freeboardM + model.beamM / 2))
  if (along < END_SHARE || along > 1 - END_SHARE) {
    if (loss * END_WEAKER >= GIRDER_CUT) wreckEnd(context, ship, model, damage, along < 0.5 ? 'bow' : 'stern', section)
    return true
  }
  damage.girder.push({ atM: along * model.lengthM, loss, holeM: HOLE_M * Math.cbrt(tntKg) })
  const gone = girderGone(damage)
  if (gone < 1 && roll(context) >= (gone - BREAKS_FROM) / BREAKS_OVER) return true
  sinkShip(context, ship, 'Broken in two')
  return false
}

/** A ship with her girder cut may break as she works in the sea. Returns false if she did. */
export function work(context: Context, ship: ShipState, model: ShipModel, damage: ShipDamage, seconds: number): boolean {
  const gone = girderGone(damage)
  if (gone <= GIRDER_CUT) return true
  const flooded = new Set(model.compartments.filter(c => (c.kind === 'boilerRoom' || c.kind === 'engineRoom') && fraction(model, damage, c.index) >= 0.6).map(c => c.section)).size
  let hazard = GIRDER_HAZARD * Math.min(1, (gone - GIRDER_CUT) / BREAKS_OVER)
  if (flooded > (model.displacementTons < 2600 ? 2 : 3)) hazard *= OVERLOADED
  const taskForce = context.state.taskForces.find(candidate => candidate.id === ship.taskForceId)
  if (!taskForce) hazard *= AT_REST
  else {
    if (seaAt(context, ship) >= 0.8) hazard *= HEAVY_WEATHER
    if ((ship.battle?.speedKnots ?? taskForce.speedKnots) > 10) hazard *= DRIVEN
  }
  if (roll(context) >= (hazard * seconds) / 3600) return true
  sinkShip(context, ship, 'Broken in two')
  return false
}
