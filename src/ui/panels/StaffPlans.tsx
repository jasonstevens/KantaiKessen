import type { StaffPlanView } from '../../sim/staffView.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import { tip, whyTip } from '../help/tip.ts'
import { formatTime } from '../../sim/core/clock.ts'
import { StaffMark } from '../symbols/StaffMark.tsx'
import { PanelFrame } from './PanelFrame.tsx'

interface StaffPlansProps {
  side: Side
  plans: readonly StaffPlanView[]
  onRule: (planId: number, ruling: 'go' | 'hold' | null) => void
  onBase: (baseId: string) => void
  /** Which base a look would settle a plan by, and why none can be sent, if none can. */
  lookFor: (plan: StaffPlanView) => { baseId?: string; why?: string }
  onLook: (baseId: string) => void
  onClose: () => void
}

/** Where a plan stands, with the player's word on it. */
export function planStanding(plan: Pick<StaffPlanView, 'kind' | 'ruling' | 'standing' | 'weighing'>): string {
  if (plan.standing === 'done') return 'Done'
  if (plan.ruling === 'hold' && plan.standing === 'ordered' && (plan.kind === 'march' || plan.kind === 'fallBack')) return 'Halted on your order'
  if (plan.ruling === 'hold') return plan.standing === 'ordered' ? 'Held on your order, its landing too far on to stop' : 'Held on your order'
  if (plan.ruling === 'go') {
    // For a harbour to be left, what was weighed is staying in it.
    const against = plan.kind !== 'withdraw' && plan.weighing?.go === false
    return plan.standing === 'ordered' ? (against ? "Ordered against the staff's advice" : 'Ordered') : `To go on your order${against ? ", against the staff's advice" : ''}`
  }
  switch (plan.standing) {
    case 'held': return 'Held by the staff'
    case 'intended': return 'Intended'
    case 'ordered': return 'Ordered'
  }
}

function PlanLine({ plan, onRule, look, onLook }: { plan: StaffPlanView; look: ReturnType<StaffPlansProps['lookFor']>; onLook: StaffPlansProps['onLook']; onRule: StaffPlansProps['onRule'] }) {
  const done = plan.standing === 'done' && 'It is done.'
  const out = plan.standing === 'ordered' && plan.ruling === undefined && 'It has its orders already.'
  const held = plan.ruling === 'hold'
  const going = plan.ruling === 'go'
  return (
    <li className="staff-plan">
      <span className="staff-plan-standing">{planStanding(plan)}, {formatTime(plan.since)}</span>
      <p>{plan.why}</p>
      <div className="staff-plan-ruling" role="group" aria-label="Your word on it">
        <button type="button" aria-pressed={held} disabled={done !== false} {...(done ? whyTip('Hold', done) : tip(held ? 'Leave it to the staff again' : 'Hold', { line: held ? undefined : 'The staff stops it until you release it. What has sailed turns for home, unless its men are already landing; an army on the road halts.', page: 'staff' }))} onClick={() => onRule(plan.id, held ? null : 'hold')}>Hold</button>
        <button type="button" aria-pressed={going} disabled={done !== false || out !== false} {...(done || out ? whyTip('Go', done, out) : tip(going ? 'Leave it to the staff again' : 'Go', { line: going ? undefined : 'The staff does it, whatever it makes of the odds, as soon as it has the ships and men.', page: 'staff' }))} onClick={() => onRule(plan.id, going ? null : 'go')}>Go</button>
        <button type="button" className="staff-plan-look" disabled={look.baseId === undefined || look.why !== undefined} {...(look.why ? whyTip('Find out', look.why) : tip('Find out', { line: 'Send an aircraft to look into the harbour this rests on.' }))} onClick={() => look.baseId !== undefined && onLook(look.baseId)}>Find out</button>
      </div>
    </li>
  )
}

/** What the staff intends, has ordered or holds back from, by base, each with its reasons and the player's word on it. */
export function StaffPlans({ side, plans, onRule, onBase, lookFor, onLook, onClose }: StaffPlansProps) {
  const bases = [...new Map(plans.map(plan => [plan.base, plan.baseName]))]
  return (
    <PanelFrame label="The staff's plans" title="The staff's plans" mark={<StaffMark side={side} size={22} decorative />} help="staff" onClose={onClose}>
      {bases.length === 0 && <p className="hint">The staff has nothing in hand. It plans once a day, for what is left to it.</p>}
      {bases.map(([id, name]) => (
        <section key={id}>
          <h3><button type="button" className="link" onClick={() => onBase(id)}>{name}</button></h3>
          <ul className="staff-plans">{plans.filter(plan => plan.base === id).map(plan => <PlanLine key={plan.id} plan={plan} onRule={onRule} look={lookFor(plan)} onLook={onLook} />)}</ul>
        </section>
      ))}
    </PanelFrame>
  )
}
