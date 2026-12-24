import type { BaseView, SideView, SquadronView } from '../../sim/view.ts'
import type { StaffPlanView } from '../../sim/staffView.ts'
import { flyingSeconds, lookLeaves } from '../../sim/intel/lookTimes.ts'
import { type Position, distanceNmi } from '../../sim/world/geometry.ts'

/** Which of a side's squadrons can look into an enemy base, and when they would be over it, by its own view. */

type Seen = Pick<SideView, 'bases' | 'squadrons' | 'taskForces' | 'time'>

/** Arming and taking off, for one or a few aircraft: what the simulation takes, near enough for an hour to be shown. */
const AWAY_SECONDS = 900
/** One looked at within this many days need not be again, for a plan. */
const STALE_SECONDS = 3 * 24 * 3600

export interface Looker {
  squadron: SquadronView
  nmi: number
  /** When it would be over the base, if ordered now. */
  over: number
}

const placeOf = (view: Seen, squadron: SquadronView): Position | undefined => {
  const { home } = squadron
  if ('baseId' in home) return view.bases.find(base => base.id === home.baseId)?.position
  return view.taskForces.find(taskForce => taskForce.id === squadron.taskForceId)?.position
}

/** The squadrons that reach a base with aircraft free to go: the nearest first, fighters last. */
export function lookers(view: Seen, base: BaseView): Looker[] {
  return view.squadrons.flatMap(squadron => {
    const at = placeOf(view, squadron)
    const nmi = at ? distanceNmi(at, base.position) : Infinity
    if (!at || squadron.ready <= 0 || squadron.cannot !== undefined || nmi > squadron.radiusNmi) return []
    const seconds = AWAY_SECONDS + flyingSeconds(at, base.position, squadron.cruiseKnots)
    return [{ squadron, nmi, over: lookLeaves(view.time, base.position, seconds) + seconds }]
  }).sort((a, b) => Number(a.squadron.role === 'fighter') - Number(b.squadron.role === 'fighter') || a.nmi - b.nmi || a.squadron.id - b.squadron.id)
}

const miles = (nmi: number): string => Math.round(nmi).toLocaleString('en-GB')

/** Why nothing can be sent to look into a base, or nothing if something can. */
export function whyNoLook(view: Seen, base: BaseView | undefined): string | undefined {
  if (!base) return 'There is no harbour to look into.'
  if (lookers(view, base).length > 0) return undefined
  let nearest: { squadron: SquadronView; nmi: number } | undefined
  for (const squadron of view.squadrons) {
    const at = placeOf(view, squadron)
    if (!at || squadron.strength <= 0) continue
    const nmi = distanceNmi(at, base.position)
    if (!nearest || nmi - squadron.radiusNmi < nearest.nmi - nearest.squadron.radiusNmi) nearest = { squadron, nmi }
  }
  if (!nearest) return 'No aircraft could go.'
  const { squadron, nmi } = nearest
  if (nmi > squadron.radiusNmi) return `Out of reach: ${squadron.name} at ${squadron.homeName.replace(/ \(.*/, '')} can go ${miles(squadron.radiusNmi)} nautical miles and it is ${miles(nmi)}.`
  return squadron.cannot ?? `${squadron.name} reaches it, and has no aircraft free to go.`
}

/** The base a plan rests on that a look would settle, and why it can't be had, if it can't. */
export function lookForPlan(view: Seen, plan: Pick<StaffPlanView, 'standing' | 'weighing'>): { baseId?: string; why?: string } {
  if (plan.standing !== 'held') return { why: 'It is not held back, so there is nothing to find out.' }
  const doubtful = (plan.weighing?.rests ?? []).filter(rest => rest.baseId !== undefined && (rest.from === 'list' || (rest.from !== 'signals' && view.time - (rest.asOf ?? -Infinity) > STALE_SECONDS)))
  if (doubtful.length === 0) return { why: 'It does not rest on ships in a harbour that nobody has seen lately.' }
  let why: string | undefined
  for (const { baseId } of doubtful) {
    const refused = whyNoLook(view, view.bases.find(base => base.id === baseId))
    if (refused === undefined) return { baseId: baseId as string }
    why ??= refused
  }
  return { ...(doubtful[0]?.baseId !== undefined && { baseId: doubtful[0].baseId }), ...(why !== undefined && { why }) }
}
