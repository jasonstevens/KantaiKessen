import type { BaseView } from '../../sim/view.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import { formatPosition } from '../format.ts'
import { SIDE_LABELS } from '../labels.ts'
import { ShipList } from './ShipList.tsx'

interface BasePanelProps {
  base: BaseView
  /** The side looking at it. */
  side: Side
}

export function BasePanel({ base, side }: BasePanelProps) {
  return (
    <aside className="panel" aria-label="Base">
      <h2>{base.name}</h2>
      <dl>
        <dt>Held by</dt>
        <dd>{SIDE_LABELS[base.side]}</dd>
        <dt>Position</dt>
        <dd>{formatPosition(base.position)}</dd>
      </dl>
      {base.side === side && (base.ships.length > 0 ? <ShipList ships={base.ships} /> : <p className="hint">No ships in port.</p>)}
    </aside>
  )
}
