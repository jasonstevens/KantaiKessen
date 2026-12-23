import { type BelievedField, type BelievedGarrison, type PlacedGroup, HEAVY_TYPES, afloat, believedGarrison, claimedSunk, listed } from './ai/estimate.ts'
import type { StaffPlan } from './ai/plans.ts'
import type { ShipType } from './data/schema.ts'
import { shipRecord } from './data/ships.ts'
import type { Claim } from './detect/claims.ts'
import type { SimState, World } from './state.ts'
import type { Side } from './unit/taskForce.ts'

/** What a side's staff makes of the enemy and means to do about him, for its own player (`doc/interface.md`). */

/** Where the staff places some of the enemy's ships of a type. */
export interface PlacedShips extends Omit<PlacedGroup, 'types'> {
  baseName?: string
  /** How many; a share of a ship where the staff can't say which base holds her. */
  count: number
}

/** One type of the enemy's ships as the staff counts them. */
export interface EnemyTypeView {
  type: ShipType
  listed: number
  claimed: number
  afloat: number
  /** Where they are thought to be: the heavy types only. */
  places: PlacedShips[]
}

export interface ClaimView extends Claim {
  /** Her name, where she was known. */
  name?: string
}

export interface EnemyFleetView {
  types: EnemyTypeView[]
  /** The latest first. */
  claims: ClaimView[]
}

export function enemyFleetView(state: SimState, world: World, side: Side): EnemyFleetView {
  const estimate = state.estimates[side]
  const onList = listed(world.data, state.scenario, side, state.time)
  const now = afloat(state, world, side)
  return {
    types: (Object.keys(now) as ShipType[]).map(type => ({
      type,
      listed: onList[type] ?? 0,
      claimed: claimedSunk(state, side, type),
      afloat: now[type] ?? 0,
      places: !HEAVY_TYPES.includes(type) ? [] : estimate.groups.flatMap(({ types, ...group }) => {
        const count = types[type] ?? 0
        const baseName = group.baseId === undefined ? undefined : world.data.bases[group.baseId]?.name
        return count > 0 ? [{ ...group, at: { ...group.at }, count, ...(baseName !== undefined && { baseName }) }] : []
      }),
    })),
    claims: estimate.claims.map(claim => {
      const name = claim.shipId === undefined ? undefined : shipRecord(world.data, claim.shipId)?.name
      return { ...claim, position: { ...claim.position }, ...(name !== undefined && { name }) }
    }).reverse(),
  }
}

/** One of the staff's plans, for its player. */
export interface StaffPlanView extends Omit<StaffPlan, 'renewed' | 'sails' | 'side'> {
  baseName: string
}

/** The side's own plans, by the name of their base; never the other's. */
export function plansView(state: SimState, world: World, side: Side): StaffPlanView[] {
  return state.plans
    .filter(plan => plan.side === side)
    .map(({ id, kind, base, standing, why, weighing, taskForceIds, ruling, since }) => ({
      id, kind, base, standing, why, taskForceIds: [...taskForceIds], since,
      baseName: (world.data.bases[base]?.name ?? base).replace(/ \(.*/, ''),
      ...(weighing && { weighing: { ...weighing } }),
      ...(ruling && { ruling }),
    }))
    .sort((a, b) => a.baseName.localeCompare(b.baseName) || a.kind.localeCompare(b.kind) || a.id - b.id)
}

/** What the staff believes of an enemy base, or of the enemy ashore on one of its own. */
export interface BelievedBase {
  garrison?: Omit<BelievedGarrison, 'quality'>
  ashore?: Omit<BelievedGarrison, 'quality'>
  field?: BelievedField
}

export function believedBase(state: SimState, world: World, side: Side, base: { id: string; side: Side }): BelievedBase {
  const estimate = state.estimates[side]
  const shown = ({ men, asOf, from }: BelievedGarrison): Omit<BelievedGarrison, 'quality'> => ({ men, asOf, from })
  if (base.side === side) return estimate.ashore[base.id] ? { ashore: shown(estimate.ashore[base.id] as BelievedGarrison) } : {}
  return { garrison: shown(believedGarrison(state, world, side, base.id)), ...(estimate.fields[base.id] && { field: { ...(estimate.fields[base.id] as BelievedField) } }) }
}
