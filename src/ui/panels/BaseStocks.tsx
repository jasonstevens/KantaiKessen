import { useState } from 'react'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { BaseView, FlotillaView } from '../../sim/view.ts'
import { distanceNmi } from '../../sim/world/geometry.ts'
import { formatNmi } from '../format.ts'
import { CRAFT_KIND_LABELS, SHIP_TYPE_LABELS } from '../labels.ts'
import { whyTip } from '../help/tip.ts'

interface BaseStocksProps {
  /** Which half to show: its oil, supplies, merchant ships and small craft, or its troops and any fight ashore. */
  part: 'stocks' | 'garrison'
  base: BaseView
  /** The side looking at it. */
  side: Side
  /** The side's flotillas lying there, and its bases, to send one to another. */
  flotillas: readonly FlotillaView[]
  bases: readonly BaseView[]
  onMoveFlotilla: (flotillaId: number, baseId: string, suppliesTons: number) => void
}

const tons = (amount: number): string => `${Math.round(amount).toLocaleString('en-GB')} tons`
const men = (count: number): string => `${count.toLocaleString('en-GB')} men`

/** One flotilla lying at a base, with the order to send it to another. */
function FlotillaRow({ flotilla, base, bases, onMove }: { flotilla: FlotillaView; base: BaseView; bases: readonly BaseView[]; onMove: (baseId: string, suppliesTons: number) => void }) {
  const [to, setTo] = useState('')
  const [supplies, setSupplies] = useState('')
  const reach = flotilla.enduranceNmi ?? 0
  const near = bases
    .filter(other => other.side === base.side && other.id !== base.id)
    .map(other => ({ other, nmi: distanceNmi(base.position, other.position) }))
    .filter(each => each.nmi <= reach)
    .sort((a, b) => a.nmi - b.nmi)
  const carries = flotilla.carriesTons ?? 0
  return (
    <li>
      <span>{flotilla.name}: {flotilla.count} {flotilla.craftName}</span>
      {near.length > 0 && (
        <form
          className="panel-form"
          onSubmit={event => {
            event.preventDefault()
            if (to !== '') onMove(to, Math.max(0, Number(supplies) || 0))
            setTo('')
            setSupplies('')
          }}
        >
          <label className="field">
            <span>Send to</span>
            <select value={to} required onChange={event => setTo(event.target.value)}>
              <option value="">Choose a base</option>
              {near.map(({ other, nmi }) => <option key={other.id} value={other.id}>{other.name} ({formatNmi(nmi)})</option>)}
            </select>
          </label>
          {carries > 0 && (
            <label className="field">
              <span>Supplies (tons)</span>
              <input type="number" min={0} max={carries} step="any" value={supplies} onChange={event => setSupplies(event.target.value)} />
            </label>
          )}
          <button type="submit" disabled={to === ''} {...whyTip('Send flotilla', to === '' && 'Choose a base to send it to.')}>Send flotilla</button>
          {carries > 0 && <p className="hint">These craft carry {tons(carries)} between them.</p>}
        </form>
      )}
    </li>
  )
}

/** What a base holds: oil and supplies, its garrison, the merchant ships and small craft lying there, and any fight ashore. */
export function BaseStocks({ part, base, side, flotillas, bases, onMoveFlotilla }: BaseStocksProps) {
  const own = base.side === side
  const ashore = base.ashore
  return (
    part === 'garrison' ? (
      <section aria-label="Garrison">
        {ashore && ashore.side !== side && <p className="warning">The enemy is ashore here, and the garrison is fighting.</p>}
        {ashore?.side === side && <p className="hint">Our troops are ashore here: {men(ashore.men ?? 0)}.</p>}
        {!own && !ashore && <p className="hint">Held by the enemy: what it holds is not known.</p>}
        {own && base.garrison.length === 0 && <p className="hint">No troops here.</p>}
        {own && (
          <ul className="plain-list">
            {base.garrison.map(troops => <li key={troops.unitId}>{troops.name}: {men(troops.men)}</li>)}
          </ul>
        )}
      </section>
    ) : (
    <section aria-label="Stocks">
      {own && !base.stocks && <p className="hint">No stocks are kept here.</p>}
      {own && base.stocks && (
        <>
          <dl>
            <dt>Oil</dt>
            <dd>{tons(base.stocks.oilTons)} of {tons(base.stocks.roomOilTons)}</dd>
            <dt>Supplies</dt>
            <dd>{tons(base.stocks.suppliesTons)} of {tons(base.stocks.roomSuppliesTons)}</dd>
            {base.building !== undefined && (
              <>
                <dt>Airstrip</dt>
                <dd>Being built, {Math.round(base.building * 100)}% done</dd>
              </>
            )}
          </dl>
          {base.shipping.length > 0 && (
            <>
              <h3>Merchant ships</h3>
              <ul className="plain-list">
                {base.shipping.map(shipping => (
                  <li key={shipping.classId}>
                    {shipping.count} × {shipping.name} ({(shipping.count === 1 ? SHIP_TYPE_LABELS[shipping.type].one : SHIP_TYPE_LABELS[shipping.type].many).toLowerCase()})
                  </li>
                ))}
              </ul>
            </>
          )}
          {flotillas.length > 0 && (
            <>
              <h3>Small craft</h3>
              <ul className="plain-list">
                {flotillas.map(flotilla => <FlotillaRow key={flotilla.id} flotilla={flotilla} base={base} bases={bases} onMove={(baseId, suppliesTons) => onMoveFlotilla(flotilla.id, baseId, suppliesTons)} />)}
              </ul>
              <p className="hint">{[...new Set(flotillas.map(flotilla => CRAFT_KIND_LABELS[flotilla.kind].many))].join(', ')}. Tick a flotilla under "Ships" to send it with a task force.</p>
            </>
          )}
        </>
      )}
    </section>
    )
  )
}
