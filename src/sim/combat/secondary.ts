import type { GameData, RangeTable, ShipClass } from '../data/schema.ts'
import type { ShipDamage, ShipState } from '../state.ts'
import { finished } from './finished.ts'
import { rangeYards, turnTo } from './kinematics.ts'
import type { Compartment, ShipModel } from './shipModel.ts'

/**
 * Secondary batteries in surface fire (`doc/simulation/gunnery.md`, "Secondary batteries"): a battleship's or cruiser's
 * 4- to 6-inch guns, trained apart from her main battery at whatever comes nearest, destroyers before all. Every
 * figure here is judgement, except what the class's data gives.
 */

type Battery = ShipClass['batteries'][number]

/** Guns of this calibre and more fire at ships; lighter ones are for aircraft. */
const SURFACE_CALIBRE_MM = 100
/** They open inside this share of their greatest range, and no further off than this: their directors are small. */
const REACH_SHARE = 0.7
const FURTHEST_YARDS = 12000
/** A mount bears no nearer the bow or the stern than this, in degrees. */
const CLEAR_OF_ENDS = 20
/** Rounds a gun; the classes' data gives none for these guns. */
export const SECONDARY_ROUNDS = 200

const surface = new WeakMap<ShipClass, number[]>()

/** The batteries of a class that fire at ships, by their place in its `batteries`. */
export function secondaryBatteries(data: GameData, shipClass: ShipClass): number[] {
  let found = surface.get(shipClass)
  if (!found) {
    found = shipClass.batteries.flatMap((battery, index) => ((data.guns[battery.gun]?.calibreMm ?? 0) >= SURFACE_CALIBRE_MM && data.rangeTables[battery.gun] ? [index] : []))
    surface.set(shipClass, found)
  }
  return found
}

/** How far off a battery's guns open fire. */
export function secondaryReach(table: RangeTable): number {
  return Math.min(FURTHEST_YARDS, (table.lines.at(-1)?.rangeYards ?? 0) * REACH_SHARE)
}

/** How many of a battery's guns bear on a relative bearing: one side's, where its mounts are along the sides. */
export function secondaryBarrels(battery: Battery, relativeBearing: number): number {
  const off = Math.abs(turnTo(0, relativeBearing))
  if (off < CLEAR_OF_ENDS || off > 180 - CLEAR_OF_ENDS) return 0
  return (battery.placing === 'sides' ? Math.floor(battery.mounts / 2) : battery.mounts) * battery.barrels
}

/**
 * The share of a ship's secondary guns still in action. The model has no system for each mount, so it is told from the
 * upper works amidships they stand on: a section burning or burnt out has lost its guns.
 */
export function secondaryWorking(shipClass: ShipClass, model: ShipModel, damage: ShipDamage | undefined): number {
  if (!damage) return 1
  if (damage.abandoned !== undefined || Math.abs(damage.list) >= 15) return 0
  const [first, last] = model.citadel
  let sections = 0
  let whole = 0
  for (const compartment of model.compartments as Compartment[]) {
    if (compartment.level !== 'deck' || compartment.section < first || compartment.section > last) continue
    sections++
    if ((damage.fire[compartment.index] as number) < 0.3 && (damage.burnt[compartment.index] as number) < 0.5) whole++
  }
  const crew = Math.max(0.2, Math.min(1, 1.1 - (1.8 * damage.crewLost) / shipClass.crew))
  return sections === 0 ? 0 : (whole / sections) * crew
}

/** The enemy a ship's secondary guns fire on: the nearest in reach that she sees, a destroyer before a larger ship as near. */
export function secondaryTarget(data: GameData, ship: ShipState, shipClass: ShipClass, enemies: readonly ShipState[], small: (enemy: ShipState) => boolean): string | undefined {
  const battle = ship.battle
  const reach = Math.max(0, ...secondaryBatteries(data, shipClass).map(index => secondaryReach(data.rangeTables[(shipClass.batteries[index] as Battery).gun] as RangeTable)))
  if (!battle || reach === 0) return undefined
  let best: string | undefined
  let bestScore = Infinity
  for (const enemy of enemies) {
    if (!enemy.battle || enemy.sunk || !battle.sees?.[enemy.id] || finished(enemy)) continue
    const yards = rangeYards(battle.position, enemy.battle.position)
    if (yards > reach) continue
    const score = yards * (small(enemy) ? 0.6 : 1) * (enemy.id === battle.secondary?.targetId ? 0.6 : 1)
    if (score < bestScore) {
      best = enemy.id
      bestScore = score
    }
  }
  return best
}
