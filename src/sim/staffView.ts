import { type BelievedField, type BelievedGarrison, type PlacedGroup, afloat, believedGarrison, claimedSunk, listed, worthOf } from './ai/estimate.ts'
import type { StaffPlan } from './ai/plans.ts'
import type { ShipType } from './data/schema.ts'
import { shipRecord } from './data/ships.ts'
import type { Claim } from './detect/claims.ts'
import type { SimTime } from './core/clock.ts'
import { FILM_SECONDS, type Look } from './intel/looks.ts'
import type { SimState, World } from './state.ts'
import type { Side } from './unit/taskForce.ts'

/** What a side's staff makes of the enemy and means to do about him, for its own player (`doc/interface.md`). */

/** Some of the enemy's heavy ships as the staff places them; a share of a ship where it can't say which base holds her. */
export interface PlacedShips extends PlacedGroup {
  baseName?: string
}

/** One type of the enemy's ships as the staff counts them. */
export interface EnemyTypeView {
  type: ShipType
  listed: number
  claimed: number
  afloat: number
}

export interface ClaimView extends Omit<Claim, 'of'> {
  /** Her name, where she was known. */
  name?: string
}

export interface EnemyFleetView {
  types: EnemyTypeView[]
  /** Where his heavy ships are thought to be, those worth the most first. */
  places: PlacedShips[]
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
    })),
    places: estimate.groups.map(group => {
      const baseName = group.baseId === undefined ? undefined : world.data.bases[group.baseId]?.name.replace(/ \(.*/, '')
      return { ...group, at: { ...group.at }, types: { ...group.types }, ...(baseName !== undefined && { baseName }) }
    }).sort((a, b) => worthOf(b.types) - worthOf(a.types)),
    claims: estimate.claims.map(made => {
      const { of: _of, ...claim } = made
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
      ...(weighing && { weighing: { ...weighing, ...(weighing.rests && { rests: weighing.rests.map(rest => ({ ...rest, at: { ...rest.at } })) }) } }),
      ...(ruling && { ruling }),
    }))
    .sort((a, b) => a.baseName.localeCompare(b.baseName) || a.kind.localeCompare(b.kind) || a.id - b.id)
}

/** What the staff believes of an enemy base, or of the enemy ashore on one of its own. */
export interface BelievedBase {
  garrison?: Omit<BelievedGarrison, 'quality'>
  ashore?: Omit<BelievedGarrison, 'quality'>
  field?: BelievedField
  /** The last two looks into an enemy base, the newer first. */
  looks?: Look[]
  /** The latest look sent to an enemy base and not over with: on its way, or its film to be read at a time. */
  looking?: { filmAt?: SimTime }
  /** When the enemy was last seen to look at one of the side's own bases, while the staff has it in mind. */
  lookedAt?: SimTime
}

export function believedBase(state: SimState, world: World, side: Side, base: { id: string; side: Side }): BelievedBase {
  const estimate = state.estimates[side]
  const shown = ({ men, asOf, from }: BelievedGarrison): Omit<BelievedGarrison, 'quality'> => ({ men, asOf, from })
  if (base.side === side) {
    const lookedAt = estimate.lookedAt[base.id]
    return { ...(estimate.ashore[base.id] && { ashore: shown(estimate.ashore[base.id] as BelievedGarrison) }), ...(lookedAt !== undefined && { lookedAt }) }
  }
  const looks = estimate.looks[base.id]
  const looking = state.looks.findLast(out => out.side === side && out.baseId === base.id && (out.landed === undefined || out.film !== undefined))
  return {
    ...(looks && { looks: looks.map(look => ({ ...look, types: { ...look.types } })) }),
    ...(looking && { looking: { ...(looking.landed !== undefined && { filmAt: looking.landed + FILM_SECONDS }) } }),
    garrison: shown(believedGarrison(state, world, side, base.id)), ...(estimate.fields[base.id] && { field: { ...(estimate.fields[base.id] as BelievedField) } }),
  }
}
