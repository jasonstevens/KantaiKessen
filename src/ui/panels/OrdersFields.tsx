import { OBJECTIVES, type Objective, POSTURES, type Posture, RISKS, type Risk } from '../../sim/unit/admiral.ts'
import type { FleetOrders } from '../../sim/unit/fleet.ts'
import { whyTip } from '../help/tip.ts'
import { OBJECTIVE_LABELS, POSTURE_LABELS, RISK_LABELS } from './admiralLabels.ts'

interface OrdersFieldsProps {
  orders: FleetOrders
  /** Why they can't be changed here, if they can't. */
  why?: string | false | undefined
  onChange: (change: Partial<FleetOrders>) => void
}

/** Posture, risk and the order of objectives: an admiral's own, or a fleet commander's for every task force under him. */
export function OrdersFields({ orders, why, onChange }: OrdersFieldsProps) {
  const { objectives } = orders
  const setObjective = (index: number, value: string): void => {
    const next = objectives.slice(0, index)
    if (value !== '') next.push(value as Objective)
    onChange({ objectives: next })
  }
  const fixed = typeof why === 'string'
  return (
    <>
      <label className="field">
        <span>Posture</span>
        <select value={orders.posture} disabled={fixed} {...whyTip('Posture', why)} onChange={event => onChange({ posture: event.target.value as Posture })}>
          {POSTURES.map(each => <option key={each} value={each}>{POSTURE_LABELS[each]}</option>)}
        </select>
      </label>
      <label className="field">
        <span>Risk</span>
        <select value={orders.risk} disabled={fixed} {...whyTip('Risk', why)} onChange={event => onChange({ risk: event.target.value as Risk })}>
          {RISKS.map(each => <option key={each} value={each}>{RISK_LABELS[each]}</option>)}
        </select>
      </label>
      {[0, 1, 2].map(index => (
        <label key={index} className="field">
          <span>{['First objective', 'Then', 'Then'][index]}</span>
          <select value={objectives[index] ?? ''} disabled={fixed || index > objectives.length} {...whyTip('Objective', why, index > objectives.length && 'Choose the one before first.')} onChange={event => setObjective(index, event.target.value)}>
            <option value="">{index === 0 ? 'As the staff would' : 'Nothing more'}</option>
            {OBJECTIVES.filter(each => each === objectives[index] || !objectives.slice(0, index).includes(each)).map(each => <option key={each} value={each}>{OBJECTIVE_LABELS[each]}</option>)}
          </select>
        </label>
      ))}
    </>
  )
}
