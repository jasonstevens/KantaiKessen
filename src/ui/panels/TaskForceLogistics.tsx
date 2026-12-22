import type { Side } from '../../sim/unit/taskForce.ts'
import type { BaseView, FlotillaView, TaskForceView } from '../../sim/view.ts'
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
  onBombard: (baseId: string, stop?: true) => void
  onLand: (baseId: string) => void
  onPatrol: (patrol: PatrolOrder | null) => void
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
  const shellable = off !== undefined && off.side !== side && off.airfield !== undefined && !submarines
  if (part === 'orders') {
    if (!taskForce.staff && !landable && !submarines && !shellable && !taskForce.bombarding) return null
    return (
      <section aria-label="Landing and patrol">
        {taskForce.staff && <p className="hint">Run by the staff. Give it a route to take it over.</p>}
        {off && landable && <button type="button" className="primary" onClick={() => onLand(off.id)}>Land troops at {off.name}</button>}
        {(shellable || taskForce.bombarding) && (
          <>
            <button type="button" aria-pressed={taskForce.bombarding !== undefined} onClick={() => (taskForce.bombarding ? onBombard(taskForce.bombarding.base, true) : off && onBombard(off.id))} {...tip('Bombardment', { line: 'Guns of 120 mm or more fire up to 61 rounds each, in an hour and a half at the most, and keep a quarter of what they have: aircraft on the ground are wrecked, the field cratered and stores burned. Press again to stop.' })}>
              Bombard the airfield at {taskForce.bombarding ? nameOf(taskForce.bombarding.base) : off?.name}
            </button>
            <p>{taskForce.bombarding ? `${taskForce.bombarding.rounds.toLocaleString('en-GB')} rounds fired in ${Math.round(taskForce.bombarding.minutes)} minutes.` : 'Not firing.'}</p>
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
      {(cargo || convoy || taskForce.landing) && (
        <dl>
          {convoy && (
            <>
              <dt>Convoy</dt>
              <dd>{convoy.back ? `Returning to ${nameOf(convoy.from)}` : `Bound for ${nameOf(convoy.to)}`}</dd>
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
