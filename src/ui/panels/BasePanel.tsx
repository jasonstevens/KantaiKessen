import { type ReactNode, useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { Loading } from '../../sim/logistics/convoy.ts'
import type { BaseView, FlotillaView } from '../../sim/view.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import { formatPosition } from '../format.ts'
import { PORT_LABELS, SIDE_LABELS } from '../labels.ts'
import { BaseFields } from './BaseFields.tsx'
import { BaseLoading } from './BaseLoading.tsx'
import { BaseStocks } from './BaseStocks.tsx'
import { loadingRoom, stillThere } from './loadingRoom.ts'
import { airfieldTile, underAttack } from './baseTiles.ts'
import { PanelFrame, type PanelTab, type PanelTile } from './PanelFrame.tsx'
import { ShipList } from './ShipList.tsx'
import { whyTip } from '../help/tip.ts'

interface BasePanelProps {
  base: BaseView
  /** The side looking at it. */
  side: Side
  /** The name offered for a task force formed here. */
  suggestedName: string
  /** The side's flotillas lying here, and all the bases, to send one on. */
  flotillas: readonly FlotillaView[]
  bases: readonly BaseView[]
  time: number
  /** The order to form one has been given and not yet answered. */
  forming: boolean
  onForm: (shipIds: string[], name: string, loading: Loading) => void
  /** The landing there, where the side has men ashore or a force with men lying off. */
  landing?: ReactNode
  /** What a landing on an enemy's base could be made with. */
  landHere?: ReactNode
  onMarch: (to: string, units: string[]) => void
  onMoveFlotilla: (flotillaId: number, baseId: string, suppliesTons: number, men: number) => void
  onRebuild: (shipId: string, classId: string) => void
  onDeferRefit: (shipId: string, defer: boolean) => void
  onKeepShip: (shipId: string, keep: boolean) => void
  onPatchShip: (shipId: string, patch: boolean) => void
  /** Its air operations, where the side has aircraft there, and how many of them are free to fly. */
  air?: ReactNode
  aircraftReady?: number | undefined
  /** The tab it opens on: "Ships" unless told otherwise. */
  openOn?: BaseTab
  /** What is known of an enemy base from the air, and the order for a look at it. */
  look?: ReactNode
  onClose: () => void
}

/** The base panel's tabs. One per line, in the order they are shown. */
export type BaseTab =
  | 'ships'
  | 'air'
  | 'stocks'
  | 'garrison'

export function BasePanel(props: BasePanelProps) {
  const { base, side, suggestedName, onForm, air, flotillas } = props
  const [entered, setLoading] = useState<Loading>({})
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set())
  // The name being typed; undefined shows the one suggested.
  const [typed, setTyped] = useState<string>()
  const able = base.ships.filter(ship => !ship.laidUp)
  // Ships that have sailed since they were ticked no longer count.
  const picked = able.filter(ship => chosen.has(ship.id)).map(ship => ship.id)
  const name = typed ?? suggestedName
  const loading = stillThere(entered, base, flotillas)
  const room = loadingRoom(base, chosen, loading)
  const merchants = Object.values(loading.merchants ?? {}).reduce((sum, count) => sum + count, 0)
  const sailing = picked.length + merchants
  const hasCargo = base.shipping.length > 0 || base.garrison.length > 0 || flotillas.length > 0
  const own = base.side === side
  // A field still being built shows there before it has any aircraft.
  const hasAir = props.aircraftReady !== undefined || (base.fields?.each.length ?? 0) > 0
  // One with the enemy ashore opens on its garrison: that is what there is to see to.
  const [tab, setTab] = useState<BaseTab>(props.openOn && (props.openOn !== 'air' || hasAir) ? props.openOn : own && underAttack(base, side) ? 'garrison' : 'ships')
  const tabs: PanelTab<BaseTab>[] = own
    ? [
        { id: 'ships', label: 'Ships' },
        ...(hasAir ? [{ id: 'air' as const, label: 'Air operations' }] : []),
        { id: 'stocks', label: 'Stocks' },
        { id: 'garrison', label: 'Garrison' },
      ]
    : []
  const damage = base.airfield?.damage ?? 0
  const under = own && underAttack(base, side)
  const laidUp = base.ships.length - able.length
  const tiles: PanelTile[] = [
    ...(own ? [{ label: 'Ships', value: base.ships.length, ...(laidUp > 0 && { note: `${laidUp} laid up` }) }] : [{ label: 'Held by', value: SIDE_LABELS[base.side] }]),
    ...(props.aircraftReady !== undefined ? [{ label: 'Aircraft', value: props.aircraftReady, note: 'ready' }] : []),
    { label: 'Port', value: PORT_LABELS[base.port], ...(base.grows && { note: `${PORT_LABELS[base.grows.port].toLowerCase()} from ${formatTime(base.grows.time).split(',')[0]}` }) },
    {
      label: 'Airfield',
      ...airfieldTile(base, own),
    },
    ...(base.canal && own ? [{ label: 'Panama Canal', value: base.canal.shutUntil === undefined ? 'Open' : 'Shut', ...(base.canal.shutUntil !== undefined && { note: `until about ${formatTime(base.canal.shutUntil).split(',')[0]}` }) }] : []),
  ]
  const canForm = own && (able.length > 0 || base.shipping.length > 0)

  return (
    <PanelFrame
      help="supply"
      label="Base"
      title={base.name}
      sub={<>{SIDE_LABELS[base.side]} · {formatPosition(base.position)}{under && <> · <span className="warning">the enemy is ashore</span></>}</>}
      tiles={tiles}
      tabs={tabs}
      tab={tab}
      onTab={setTab}
      onClose={props.onClose}
      footer={canForm && tab === 'ships' && (
        <form
          className="panel-foot-form"
          onSubmit={event => {
            event.preventDefault()
            // Nothing is cleared: a refused order leaves the form as it was, and once the force is formed its own panel opens.
            if (!props.forming) onForm(picked, name.trim(), loading)
          }}
        >
          <label className="field">
            <span>Name</span>
            <input type="text" required value={name} onChange={event => setTyped(event.target.value)} />
          </label>
          <button type="submit" className="primary" disabled={sailing === 0 || name.trim() === '' || room.over > 0} {...whyTip('Form task force', sailing === 0 && 'Tick the ships to sail first.', name.trim() === '' && 'Give the task force a name.', room.over > 0 && 'The troops ticked do not fit in the ships chosen.')}>
            Form task force{sailing > 0 ? ` (${sailing})` : ''}
          </button>
        </form>
      )}
    >
      {!own && props.look}
      {own && base.believed.lookedAt !== undefined && <p className="base-looked-at">An enemy aircraft was overhead on {formatTime(base.believed.lookedAt).replace(', ', ' at ')}.</p>}
      {!own && <BaseStocks part="garrison" base={base} side={side} flotillas={flotillas} bases={props.bases} time={props.time} onMoveFlotilla={props.onMoveFlotilla} landing={props.landing} onMarch={props.onMarch} />}
      {!own && props.landHere}
      {own && tab === 'ships' && (
        <>
          {base.ships.length === 0 && <p className="hint">No ships in port.</p>}
          {able.length > 0 && (
            <div className="panel-buttons">
              <span className="hint">{picked.length === 0 ? 'Tick the ships to sail.' : `${picked.length} ${picked.length === 1 ? 'ship' : 'ships'} ticked to sail.`}</span>
              <button type="button" onClick={() => setChosen(new Set(able.map(ship => ship.id)))}>Select all</button>
              <button type="button" disabled={picked.length === 0} {...whyTip('Select none', picked.length === 0 && 'None are ticked.')} onClick={() => setChosen(new Set())}>Select none</button>
            </div>
          )}
          {base.ships.length > 0 && (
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
              onDeferRefit={props.onDeferRefit}
              onKeepShip={props.onKeepShip}
              onPatchShip={props.onPatchShip}
            />
          )}
          {base.ships.length > 0 && <p className="hint">Ships in port take on fuel.</p>}
          {canForm && hasCargo && <BaseLoading base={base} flotillas={flotillas} loading={loading} room={room} onChange={setLoading} />}
        </>
      )}
      {own && tab === 'air' && base.fields && <BaseFields fields={base.fields} damage={damage} time={props.time} />}
      {own && tab === 'air' && air}
      {own && tab === 'stocks' && <BaseStocks part="stocks" base={base} side={side} flotillas={flotillas} bases={props.bases} time={props.time} onMoveFlotilla={props.onMoveFlotilla} landing={props.landing} onMarch={props.onMarch} />}
      {own && tab === 'garrison' && <BaseStocks part="garrison" base={base} side={side} flotillas={flotillas} bases={props.bases} time={props.time} onMoveFlotilla={props.onMoveFlotilla} landing={props.landing} onMarch={props.onMarch} />}
    </PanelFrame>
  )
}
