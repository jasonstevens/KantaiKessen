import type { Base } from './schema.ts'

/**
 * How far from a base's position its harbour reaches, in metres: its berths lie within it, and the chart lays out
 * the ships lying there inside it (`src/ui/chart/berths.ts`).
 */
export const HARBOUR_REACH_M = 6000

type Berth = NonNullable<Base['berths']>[number]

/** A base's berth by name. */
export function berthOf(base: Base, name: string): Berth | undefined {
  return base.berths?.find(berth => berth.name === name)
}

/** How many ships a berth takes side by side. */
export function abreastOf(berth: Berth): number {
  return berth.abreast ?? 1
}
