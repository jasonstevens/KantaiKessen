import type { GameData } from '../data/schema.ts'
import { strengthOf } from '../logistics/supply.ts'
import type { BaseState, Troops } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'

/**
 * What of a base can be shelled or bombed besides its ships, and what fire does to its stores and to men there
 * (`doc/simulation/land.md`, "Fire on a base"). Effect is counted in bombers that bomb well, as it is on a field.
 */

/** What ships' guns can be ordered to fire at. One per line, in name order. */
export const SHORE_TARGETS = [
  'airfield',
  'guns',
  'stores',
  'troops',
] as const
export type ShoreTarget = (typeof SHORE_TARGETS)[number]

/** What a raid can be sent at. One per line, in name order. */
export type BaseTarget =
  | 'airfield'
  | 'guns'
  | 'locks'
  /** Its field, for fighters to stand over (`air/specialDefence.ts`): nothing is dropped. */
  | 'patrol'
  | 'ships'
  | 'stores'
  | 'troops'

/** Tons of supplies, and of oil, burned by a unit of effect; never more than half of what is there at a time. */
export const STORES_BURNED_TONS = 20
/** Men lost to a unit of effect that falls among them, and to one that falls on a field they are beside; and the most in a day, as a share of them. */
const MEN_A_UNIT = 1
export const MEN_BESIDE = 0.25
const MEN_MOST = 0.1
/** How far fire on one side's men tilts the day's fight for the other: at most this much, from so many units for each hundred of them. */
const SUPPORT_MOST = 0.25
const SUPPORT_FULL = 0.3

/** Burns supplies and oil in a base's dumps and tanks. Returns the tons gone. */
export function burnStores(base: BaseState, effect: number): number {
  const supplies = Math.min(base.suppliesTons / 2, effect * STORES_BURNED_TONS)
  const oil = Math.min(base.oilTons / 2, effect * STORES_BURNED_TONS)
  base.suppliesTons -= supplies
  base.oilTons -= oil
  return supplies + oil
}

/** A side's men at a base: its garrison, or its men ashore on the enemy's. */
export function menAt(base: BaseState, side: Side): Troops[] {
  return base.side === side ? base.garrison : base.ashore?.side === side ? base.ashore.troops : []
}

/** Takes men off a list of troops, each formation in its share, and drops those with none left. Returns the list. */
export function lose(troops: Troops[], men: number): Troops[] {
  const all = troops.reduce((sum, each) => sum + each.men, 0)
  if (all <= 0) return []
  const share = Math.max(0, 1 - men / all)
  for (const each of troops) each.men = Math.floor(each.men * share)
  return troops.filter(each => each.men > 0)
}

/** Fire falls on one side's men at a base: men are lost, and the day's fight is tilted against them. Returns the men lost. */
export function shellTroops(base: BaseState, side: Side, effect: number, aim: number): number {
  const there = menAt(base, side)
  const men = there.reduce((sum, each) => sum + each.men, 0)
  const fallen = effect * aim
  if (men <= 0 || fallen <= 0) return 0
  const before = base.fire?.[side] ?? 0
  const gone = Math.min(fallen * MEN_A_UNIT, Math.max(0, men * MEN_MOST - before * MEN_A_UNIT))
  const left = gone > 0 ? lose(there, gone) : there
  if (base.side === side) base.garrison = left
  else if (base.ashore) base.ashore.troops = left
  base.fire = { ...base.fire, [side]: before + fallen }
  return men - left.reduce((sum, each) => sum + each.men, 0)
}

/** What the fire of the day on a side's men is worth to those they are fighting: 1 with none, a quarter more at the most. */
export function supportAgainst(base: BaseState, side: Side): number {
  const men = menAt(base, side).reduce((sum, each) => sum + each.men, 0)
  const fire = base.fire?.[side] ?? 0
  return fire <= 0 || men <= 0 ? 1 : 1 + SUPPORT_MOST * Math.min(1, (fire * 100) / (men * SUPPORT_FULL))
}

/**
 * Whether a base is being fought for: the enemy is ashore there, and not only as a beaten garrison that has fallen back
 * inland and holds. Those are hunted by men left behind for it, while the base works for whoever has it.
 */
export const foughtFor = (base: Pick<BaseState, 'ashore'>): boolean => base.ashore !== undefined && !(base.ashore.fellBack === true && !base.ashore.attacks)

/**
 * Whether the enemy's men ashore are as strong as the garrison: then the base is a battlefield, its port and field
 * under fire and nothing done there. Fewer don't stop its work, nor do a beaten garrison's in the hills until they attack.
 */
export function pressed(data: GameData, base: BaseState): boolean {
  return base.ashore !== undefined && foughtFor(base) && strengthOf(data, base.ashore.troops) >= strengthOf(data, base.garrison)
}
