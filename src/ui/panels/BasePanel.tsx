import { type ReactNode, useState } from 'react'
import type { Loading } from '../../sim/logistics/convoy.ts'
import type { BaseView, FlotillaView } from '../../sim/view.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import { formatPosition } from '../format.ts'
import { SIDE_LABELS } from '../labels.ts'
import { BaseLoading } from './BaseLoading.tsx'
import { BaseStocks } from './BaseStocks.tsx'
import { ShipList } from './ShipList.tsx'

interface BasePanelProps {
  base: BaseView
  /** The side looking at it. */
  side: Side
  /** The name offered for a task force formed here. */
  suggestedName: string
  /** The side's flotillas lying here, and all the bases, to send one on. */
  flotillas: readonly FlotillaView[]
  bases: readonly BaseView[]
  onForm: (shipIds: string[], name: string, loading: Loading) => void
  onMoveFlotilla: (flotillaId: number, baseId: string, suppliesTons: number) => void
  onRebuild: (shipId: string, classId: string) => void
  /** Its air operations, where the side has aircraft there. */
  air?: ReactNode
}

export function BasePanel(props: BasePanelProps) {
  const { base, side, suggestedName, onForm, air, flotillas } = props
  const [loading, setLoading] = useState<Loading>({})
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set())
  // The name being typed; undefined shows the one suggested.
  const [typed, setTyped] = useState<string>()
  const able = base.ships.filter(ship => !ship.laidUp)
  // Ships that have sailed since they were ticked no longer count.
  const picked = able.filter(ship => chosen.has(ship.id)).map(ship => ship.id)
  const name = typed ?? suggestedName
  const merchants = Object.values(loading.merchants ?? {}).reduce((sum, count) => sum + count, 0)
  const sailing = picked.length + merchants
  const hasCargo = base.shipping.length > 0 || base.garrison.length > 0 || flotillas.length > 0

  return (
    <aside className="panel" aria-label="Base">
      <h2>{base.name}</h2>
      <dl>
        <dt>Held by</dt>
        <dd>{SIDE_LABELS[base.side]}</dd>
        <dt>Position</dt>
        <dd>{formatPosition(base.position)}</dd>
        {base.airfield && (
          <>
            <dt>Airfield</dt>
            <dd>{base.airfield.land ? (base.airfield.seaplanes ? 'Land aircraft and seaplanes' : 'Land aircraft') : 'Seaplanes only'}{(base.airfield.damage ?? 0) >= 0.5 ? '; out of action' : (base.airfield.damage ?? 0) > 0.05 ? '; cratered' : ''}</dd>
          </>
        )}
      </dl>
      {air}
      <BaseStocks base={base} side={side} flotillas={flotillas} bases={props.bases} onMoveFlotilla={props.onMoveFlotilla} />
      {base.side === side && base.ships.length === 0 && <p className="hint">No ships in port.</p>}
      {base.side === side && base.ships.length > 0 && (
        <ShipList
          ships={base.ships}
          chosen={chosen}
          onChoose={(shipId, on) => {
            const next = new Set(chosen)
            if (on) next.add(shipId)
            else next.delete(shipId)
            setChosen(next)
          }}
          onRebuild={props.onRebuild}
        />
      )}
      {base.side === side && (able.length > 0 || base.shipping.length > 0) && (
        <form
          className="panel-form"
          onSubmit={event => {
            event.preventDefault()
            onForm(picked, name.trim(), loading)
            setChosen(new Set())
            setTyped(undefined)
            setLoading({})
          }}
        >
          {able.length > 0 && (
            <div className="panel-buttons">
              <button type="button" onClick={() => setChosen(new Set(able.map(ship => ship.id)))}>Select all</button>
              <button type="button" disabled={picked.length === 0} onClick={() => setChosen(new Set())}>Select none</button>
            </div>
          )}
          {hasCargo && <BaseLoading base={base} flotillas={flotillas} loading={loading} onChange={setLoading} />}
          <label className="field">
            <span>Name</span>
            <input type="text" required value={name} onChange={event => setTyped(event.target.value)} />
          </label>
          <button type="submit" className="primary" disabled={sailing === 0 || name.trim() === ''}>
            Form task force{sailing > 0 ? ` (${sailing})` : ''}
          </button>
          <p className="hint">Tick the ships to sail. Ships in port take on fuel.</p>
        </form>
      )}
    </aside>
  )
}
