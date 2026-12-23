import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { tell } from '../detect/messages.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Weighing, restsOn } from './risk.ts'

/** What a plan is for. One per line, in name order. */
export const PLAN_KINDS = [
  'airMove',
  'barrier',
  'bombard',
  'carriers',
  'convoy',
  'fallBack',
  'landing',
  'march',
  'run',
  'station',
  'troopMove',
  'withdraw',
] as const

export type PlanKind = (typeof PLAN_KINDS)[number]

/** Something a side's staff intends, holds back from or has ordered (`doc/ai.md`, "The staff's plans"). */
export interface StaffPlan {
  id: number
  side: Side
  kind: PlanKind
  /** The base it concerns. */
  base: string
  standing: 'done' | 'held' | 'intended' | 'ordered'
  /** What and why, in a sentence or two, with the weighing's figures. */
  why: string
  weighing?: Weighing
  taskForceIds: number[]
  /** Its armies on the road. */
  marchIds?: number[]
  /** The squadrons on their way there, by name, stops on the way counted. */
  squadrons?: string[]
  /** A landing kept in port until then, to have more of its way by night. */
  sails?: SimTime
  /** The player's word: `hold` stops it, `go` has it done against the staff's judgement. */
  ruling?: 'go' | 'hold'
  since: SimTime
  /** When the staff last had it in mind. */
  renewed: SimTime
}

/** A plan that is done, or that the staff no longer has in mind, is dropped after this. */
const DROPPED_AFTER_SECONDS = 3 * SECONDS_PER_DAY
/** One the staff has only thought of goes when it has not thought of it for this long. */
const FORGOTTEN_AFTER_SECONDS = 1.5 * SECONDS_PER_DAY

export function planFor(state: SimState, side: Side, kind: PlanKind, base: string): StaffPlan | undefined {
  return state.plans.find(plan => plan.side === side && plan.kind === kind && plan.base === base && plan.standing !== 'done')
}

/** Whether a weighed operation goes: as the player has ruled, else as the weighing says. */
export function allowed(state: SimState, side: Side, kind: PlanKind, base: string, go: boolean): boolean {
  const ruling = planFor(state, side, kind, base)?.ruling
  return ruling === undefined ? go : ruling === 'go'
}

/** Notes an operation the staff holds back from, by its weighing: "Holding the landing on Guam. The enemy is believed...". */
export function holdPlan(state: SimState, world: World, side: Side, kind: PlanKind, base: string, what: string, weighing: Weighing): void {
  const ruled = planFor(state, side, kind, base)?.ruling === 'hold'
  const rests = restsOn(state, world, weighing)
  notePlan(state, world, { side, kind, base, standing: 'held', why: `${ruled ? 'Held on your order' : 'Holding'}${ruled ? ': ' : ' '}${what}. ${weighing.why}${rests ? ` ${rests}` : ''}`, weighing })
}

/** Puts a plan on the side's list, or brings the one it has up to date. The player is told of one the staff holds, once. */
export function notePlan(state: SimState, world: World, plan: Pick<StaffPlan, 'base' | 'kind' | 'side' | 'standing' | 'why'> & { weighing?: Weighing; marchIds?: number[]; taskForceIds?: number[] }): StaffPlan {
  let kept = planFor(state, plan.side, plan.kind, plan.base)
  const before = kept?.standing
  if (kept) {
    // One ordered stays so while its forces are out, whatever the staff thinks of sending more.
    if (kept.standing !== 'ordered' || plan.standing === 'ordered') {
      if (kept.standing !== plan.standing) kept.since = state.time
      kept.standing = plan.standing
      kept.why = plan.why
      if (plan.weighing) kept.weighing = plan.weighing
      else delete kept.weighing
    }
    kept.taskForceIds = [...new Set([...kept.taskForceIds, ...(plan.taskForceIds ?? [])])]
    if (plan.marchIds) kept.marchIds = [...new Set([...(kept.marchIds ?? []), ...plan.marchIds])]
    delete kept.sails
    kept.renewed = state.time
  } else {
    kept = { id: state.nextId++, side: plan.side, kind: plan.kind, base: plan.base, standing: plan.standing, why: plan.why, ...(plan.weighing && { weighing: plan.weighing }), taskForceIds: plan.taskForceIds ?? [], ...(plan.marchIds && { marchIds: [...plan.marchIds] }), since: state.time, renewed: state.time }
    state.plans.push(kept)
  }
  const at = world.data.bases[plan.base]?.position
  if (kept.standing === 'held' && before !== 'held' && plan.side === state.human) tell(state, { side: plan.side, kind: 'staffOrder', baseId: plan.base, ...(at && { position: { ...at } }), detail: kept.why, staff: true })
  return kept
}

/** Once a day, before the staff plans: orders carried out are done, and what is over with is dropped. */
export function dayOfPlans(state: SimState): void {
  const at = new Map(state.taskForces.map(taskForce => [taskForce.id, taskForce]))
  for (const plan of state.plans) {
    // A force ordered is out on it until it turns for home.
    plan.taskForceIds = plan.taskForceIds.filter(id => {
      const mission = at.get(id)?.mission
      return mission !== undefined && (mission.kind !== 'retire' || mission.base === plan.base) && !(mission.kind === 'run' && mission.back) && !(mission.kind === 'bombard' && mission.fired)
    })
    // An army is on it until it is off the road; and one that has turned back is not.
    if (plan.marchIds) plan.marchIds = plan.marchIds.filter(id => state.marches.some(march => march.id === id))
    if (plan.standing === 'ordered' && !plan.marchIds?.length && plan.taskForceIds.length === 0 && !((plan.squadrons?.length ?? 0) > 0)) {
      plan.standing = 'done'
      plan.since = state.time
    }
  }
  state.plans = state.plans.filter(plan => {
    if (plan.standing === 'done') return state.time - plan.since < DROPPED_AFTER_SECONDS
    return plan.standing === 'ordered' || plan.ruling !== undefined || state.time - plan.renewed < FORGOTTEN_AFTER_SECONDS
  })
}

/**
 * The player's word on a plan. Held, what has sailed on it goes home: its landing not begun, and the rest of its
 * forces with it. Released, or told to go, the staff takes it up again in its next day.
 */
export function rulePlan(state: SimState, side: Side, planId: number, ruling: 'go' | 'hold' | null): string | undefined {
  const plan = state.plans.find(each => each.id === planId && each.side === side)
  if (!plan) return 'No such plan.'
  if (plan.standing === 'done') return 'That is done.'
  if (ruling === null) delete plan.ruling
  else plan.ruling = ruling
  // An army on the road halts where it is, and goes on when it is let go.
  for (const march of state.marches) {
    if (march.side !== side || !plan.marchIds?.includes(march.id)) continue
    if (ruling === 'hold') march.halted = true
    else delete march.halted
  }
  if (ruling !== 'hold') return undefined
  for (const taskForce of state.taskForces) {
    const { mission } = taskForce
    if (!plan.taskForceIds.includes(taskForce.id) || !mission || !('home' in mission) || taskForce.landing) continue
    taskForce.mission = { kind: 'retire', base: mission.home }
    taskForce.route = []
  }
  plan.taskForceIds = plan.taskForceIds.filter(id => state.taskForces.some(taskForce => taskForce.id === id && taskForce.landing))
  if (plan.standing === 'ordered' && !plan.marchIds?.length && plan.taskForceIds.length === 0 && !((plan.squadrons?.length ?? 0) > 0)) {
    plan.standing = 'held'
    plan.since = state.time
  }
  return undefined
}
