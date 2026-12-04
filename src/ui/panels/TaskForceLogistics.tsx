import type { Side } from '../../sim/unit/taskForce.ts'
import type { BaseView, FlotillaView, TaskForceView } from '../../sim/view.ts'
import { type PatrolOrder, SubmarinePatrol } from './SubmarinePatrol.tsx'

interface TaskForceLogisticsProps {
  taskForce: TaskForceView
  side: Side
  bases: readonly BaseView[]
  /** The side's flotillas in company with it. */
  flotillas: readonly FlotillaView[]
  onLand: (baseId: string) => void
  onPatrol: (patrol: PatrolOrder | null) => void
}

const tons = (amount: number): string => `${Math.round(amount).toLocaleString('en-GB')} tons`

/** What a task force carries and is about: cargo and troops, a convoy's run, a landing, small craft in company, a submarine's patrol. */
export function TaskForceLogistics({ taskForce, side, bases, flotillas, onLand, onPatrol }: TaskForceLogisticsProps) {
  const nameOf = (id: string | undefined): string => bases.find(base => base.id === id)?.name ?? ''
  const cargo = taskForce.cargo
  const convoy = taskForce.convoy
  const off = bases.find(base => base.id === taskForce.offBase)
  const men = taskForce.troops.reduce((sum, troops) => sum + troops.men, 0)
  const submarines = taskForce.submerged !== undefined
  if (!cargo && !convoy && !taskForce.landing && !taskForce.staff && flotillas.length === 0 && !submarines) return null
  return (
    <section aria-label="Cargo and orders">
      {taskForce.staff && <p className="hint">Run by the staff. Give it a route to take it over.</p>}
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
      {off && men > 0 && !taskForce.landing && (
        <button type="button" className="primary" onClick={() => onLand(off.id)}>Land troops at {off.name}</button>
      )}
      {men > 0 && !off && !taskForce.landing && <p className="hint">To land troops, bring the task force within 10 nautical miles of an enemy base. At one of your own, enter port.</p>}
      {submarines && <SubmarinePatrol taskForce={taskForce} side={side} onPatrol={onPatrol} />}
    </section>
  )
}
