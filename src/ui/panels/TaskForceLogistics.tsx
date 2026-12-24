import { SHORE_TARGETS, type ShoreTarget } from '../../sim/land/targets.ts'
import { UNLOADING_LABELS } from '../../sim/logistics/unloading.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { BaseView, FlotillaView, TaskForceView } from '../../sim/view.ts'
import { formatDuration } from '../format.ts'
import { tip } from '../help/tip.ts'
import { type PatrolOrder, SubmarinePatrol } from './SubmarinePatrol.tsx'

interface TaskForceLogisticsProps {
  taskForce: TaskForceView
  side: Side
  bases: readonly BaseView[]
  /** The side's flotillas in company with it. */
  flotillas: readonly FlotillaView[]
  /** Which of it to show: what it carries, on the "Supply" sheet, or what it can be ordered to do with it, on "Orders". */
  part: 'carried' | 'orders'
  onBombard: (baseId: string, what: ShoreTarget, stop?: true) => void
  onLand: (baseId: string) => void
  onPatrol: (patrol: PatrolOrder | null) => void
}

const SHORE_LABELS: Record<ShoreTarget, { name: string; line: string }> = {
  airfield: { name: 'Airfield', line: 'Aircraft on the ground are wrecked, the field cratered and some stores burned. Guns of 120 mm or more fire up to 61 rounds each and keep a quarter of what they have. Press again to stop.' },
  guns: { name: 'Guns', line: 'Coast and anti-aircraft guns are put out, for days or for good. Close in, by day, for aimed fire: beyond three miles it falls away fast. Press again to stop.' },
  stores: { name: 'Stores', line: 'Supplies and oil are burned in their dumps and tanks. Press again to stop.' },
  troops: { name: 'Troops', line: 'Men are lost, and the enemy ashore fights the worse for it that day. Close in, by day, for aimed fire. Press again to stop.' },
}

/** Why ships can't fire at some part of the base they lie off. */
function cannotFireAt(off: BaseView | undefined, side: Side, what: ShoreTarget): string | undefined {
  if (!off) return 'It lies off no enemy base.'
  if (off.side === side) return what === 'troops' ? (off.ashore ? undefined : 'No enemy is ashore there.') : 'The base is yours.'
  return what === 'airfield' && !off.airfield ? 'There is no airfield there.' : undefined
}

const tons = (amount: number): string => `${Math.round(amount).toLocaleString('en-GB')} tons`

/** What a task force carries (cargo and troops, a convoy's run, small craft in company), or what it is ordered to do with it: a landing, a submarine's patrol. */
export function TaskForceLogistics({ taskForce, side, bases, flotillas, part, onBombard, onLand, onPatrol }: TaskForceLogisticsProps) {
  const nameOf = (id: string | undefined): string => bases.find(base => base.id === id)?.name ?? ''
  const cargo = taskForce.cargo
  const convoy = taskForce.convoy
  const off = bases.find(base => base.id === taskForce.offBase)
  const men = taskForce.troops.reduce((sum, troops) => sum + troops.men, 0)
  const submarines = taskForce.submerged !== undefined
  const landable = men > 0 && !taskForce.landing
  const shellable = off !== undefined && !submarines
  if (part === 'orders') {
    if (!taskForce.staff && !landable && !submarines && !shellable && !taskForce.bombarding) return null
    return (
      <section aria-label="Landing and patrol">
        {taskForce.staff && <p className="hint">Run by the staff. Give it a route to take it over.</p>}
        {off && landable && <button type="button" className="primary" onClick={() => onLand(off.id)}>Land troops at {off.name}</button>}
        {(shellable || taskForce.bombarding) && (
          <>
            <h4>Bombard {taskForce.bombarding ? nameOf(taskForce.bombarding.base) : off?.name}</h4>
            <div className="bombard-targets" role="group" aria-label="What to bombard">
              {SHORE_TARGETS.map(what => {
                const on = taskForce.bombarding?.what === what
                const why = on ? undefined : cannotFireAt(off, side, what)
                return (
                  <button key={what} type="button" aria-pressed={on} disabled={why !== undefined} {...tip(SHORE_LABELS[what].name, { line: SHORE_LABELS[what].line, why: why })} onClick={() => (on ? onBombard(taskForce.bombarding!.base, what, true) : off && onBombard(off.id, what))}>
                    {SHORE_LABELS[what].name}
                  </button>
                )
              })}
            </div>
            <p>{!taskForce.bombarding ? 'Not firing.' : taskForce.bombarding.rounds === 0 ? 'Ordered to fire: the guns open within the hour.' : `${taskForce.bombarding.rounds.toLocaleString('en-GB')} rounds fired in ${formatDuration(taskForce.bombarding.minutes * 60)}.`}</p>
          </>
        )}
        {landable && !off && <p className="hint">To land troops, bring the task force within 10 nautical miles of an enemy base, or of one of yours with the enemy ashore. At any other of your own, enter port.</p>}
        {submarines && <SubmarinePatrol taskForce={taskForce} side={side} onPatrol={onPatrol} />}
      </section>
    )
  }
  if (!cargo && !convoy && !taskForce.landing && men === 0 && flotillas.length === 0) return null
  return (
    <section aria-label="Cargo">
      {(cargo || convoy || taskForce.landing || taskForce.unloading) && (
        <dl>
          {convoy && (
            <>
              <dt>Convoy</dt>
              <dd>{convoy.trade === 'light' ? `Going empty to ${nameOf(convoy.from)}, to load for the home islands` : convoy.back ? `Returning to ${nameOf(convoy.from)}` : `Bound for ${nameOf(convoy.to)}`}</dd>
            </>
          )}
          {taskForce.sheltering && (
            <>
              <dt>Sheltering</dt>
              <dd>{taskForce.route.length > 0 ? 'Putting into' : 'Lying at'} {nameOf(taskForce.sheltering.base)} till a typhoon has passed</dd>
            </>
          )}
          {cargo && cargo.oilTons > 0 && (
            <>
              <dt>Oil carried</dt>
              <dd>{tons(cargo.oilTons)}</dd>
            </>
          )}
          {cargo && cargo.suppliesTons > 0 && (
            <>
              <dt>Supplies carried</dt>
              <dd>{tons(cargo.suppliesTons)}</dd>
            </>
          )}
          {taskForce.unloading && (
            <>
              <dt>Unloading</dt>
              <dd>{UNLOADING_LABELS[taskForce.unloading.over]} at {nameOf(taskForce.unloading.base)}, about {formatDuration(taskForce.unloading.hours * 3600)} to go</dd>
            </>
          )}
          {taskForce.landing && (
            <>
              <dt>Landing</dt>
              <dd>Going ashore at {nameOf(taskForce.landing.base)}</dd>
            </>
          )}
        </dl>
      )}
      {taskForce.troops.length > 0 && (
        <>
          <h3>Troops aboard</h3>
          <ul className="plain-list">
            {taskForce.troops.map(troops => <li key={troops.unitId}>{troops.name}: {troops.men.toLocaleString('en-GB')} men</li>)}
          </ul>
        </>
      )}
      {flotillas.length > 0 && (
        <>
          <h3>Small craft in company</h3>
          <ul className="plain-list">
            {flotillas.map(flotilla => <li key={flotilla.id}>{flotilla.name}: {flotilla.count} {flotilla.craftName}</li>)}
          </ul>
        </>
      )}
    </section>
  )
}
