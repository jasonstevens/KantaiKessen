import type { BaseView, SideView, TaskForceView } from '../../sim/view.ts'
import { type Position, distanceNmi, samplePath } from '../../sim/world/geometry.ts'
import { formatDuration, formatNmi, formatPosition } from '../format.ts'

/** Where a task force's route ends, in the words a player would use of it. */
export interface Bound {
  /** "Hilo", "170 nmi off Wake Island", or a position out at sea. */
  where: string
  /** The base it goes to or stops off. */
  base?: BaseView
  /** How far off an enemy base it stops; undefined where it goes right in, or to a base of its own side's. */
  offNmi?: number
}

/** A route to a base ends on the base's own position. */
const AT_BASE_NMI = 1
/** A route cut short of a base ends within this of the distance it was cut to (`sim/logistics/convoy.ts`, `stopShort`): inside it, and hardly at all outside. */
const CUT_INSIDE_NMI = 0.6
const CUT_OUTSIDE_NMI = 0.05

/** A base's name without what stands after it in brackets: "Palau" for "Palau (Malakal Harbour)". */
export const plainName = (name: string): string => name.replace(/ \(.*/, '')

/** Where a force is bound, worked out from its route's last point: nothing of it is kept in the war. */
export function boundOf(taskForce: Pick<TaskForceView, 'route' | 'side' | 'standOffNmi'>, bases: readonly BaseView[]): Bound | undefined {
  const last = taskForce.route.at(-1)
  if (!last) return undefined
  let at: { base: BaseView; miss: number; offNmi?: number } | undefined
  for (const base of bases) {
    const nmi = distanceNmi(last, base.position)
    if (nmi <= AT_BASE_NMI && (!at || at.offNmi !== undefined || nmi < at.miss)) at = { base, miss: nmi }
    const inside = taskForce.standOffNmi - nmi
    if (base.side === taskForce.side || taskForce.standOffNmi <= 0 || inside > CUT_INSIDE_NMI || inside < -CUT_OUTSIDE_NMI) continue
    if (!at || (at.offNmi !== undefined && Math.abs(inside) < at.miss)) at = { base, miss: Math.abs(inside), offNmi: taskForce.standOffNmi }
  }
  if (!at) return { where: formatPosition(last) }
  const name = plainName(at.base.name)
  return at.offNmi === undefined ? { where: name, base: at.base } : { where: `${formatNmi(at.offNmi)} off ${name}`, base: at.base, offNmi: at.offNmi }
}

/** The way is looked at every so far for the enemy's bombers. */
const STEP_NMI = 20

/**
 * How long a force's way lies within reach of the enemy's bombers, from the airfields and the reach the chart draws
 * (`enemyAir`), which is what the side knows and no more. It names the field that covers most of the way. Undefined for a way clear of them all.
 */
export function reachLine(from: Position, route: readonly Position[], knots: number, enemyAir: SideView['enemyAir'], bases: readonly BaseView[]): string | undefined {
  if (!enemyAir || route.length === 0) return undefined
  const known = new Set(enemyAir.baseIds)
  const fields = bases.filter(base => known.has(base.id)).map(base => ({ base, nmi: 0 }))
  const radius = enemyAir.radiusNmi
  const within = (point: Position): boolean => fields.some(field => distanceNmi(field.base.position, point) <= radius)
  let inReach = 0
  let total = 0
  let start = from
  for (const point of route) {
    const steps = samplePath(start, point, STEP_NMI)
    for (let index = 1; index < steps.length; index++) {
      const before = steps[index - 1] as Position
      const after = steps[index] as Position
      const leg = distanceNmi(before, after)
      let most = 0
      for (const field of fields) {
        const [near, far] = [distanceNmi(field.base.position, before), distanceNmi(field.base.position, after)].sort((one, other) => one - other) as [number, number]
        // A leg the edge of the reach crosses counts for the part inside it.
        const share = far <= radius ? 1 : near >= radius ? 0 : (radius - near) / (far - near)
        field.nmi += leg * share
        most = Math.max(most, share)
      }
      inReach += leg * most
      total += leg
    }
    start = point
  }
  const first = within(from)
  const last = within(start)
  if (inReach < 1) return undefined
  const over = fields.filter(field => field.nmi > 0).sort((a, b) => b.nmi - a.nmi)
  const others = over.length - 1
  const whose = `${plainName((over[0] as (typeof over)[number]).base.name)}${others > 0 ? ` and ${others} ${others === 1 ? 'other' : 'others'}` : ''} (${formatNmi(radius)})`
  if (inReach >= total - 1) return `Within reach of bombers from ${whose} all the way.`
  const length = knots > 0 ? formatDuration((inReach / knots) * 3600) : formatNmi(inReach)
  const speed = knots > 0 ? ` at ${knots.toLocaleString('en-GB')} knots` : ''
  return `Within reach of bombers from ${whose} for ${first && !last ? 'the first ' : last && !first ? 'the last ' : ''}${length}${first === last ? ' of the way' : ''}${speed}.`
}
