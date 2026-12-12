import { useState } from 'react'
import type { Home } from '../../sim/air/types.ts'
import type { Command } from '../../sim/command.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { BaseView, SquadronView } from '../../sim/view.ts'
import { type Position, distanceNmi } from '../../sim/world/geometry.ts'
import { formatNmi } from '../format.ts'
import { shortAircraft } from './airLabels.ts'
import { whyTip } from '../help/tip.ts'

interface AirTransferProps {
  squadrons: readonly SquadronView[]
  bases: readonly BaseView[]
  side: Side
  at: Position
  onCommand: (command: Command) => void
}

const keyOf = (home: Home): string => ('shipId' in home ? `ship:${home.shipId}` : `base:${home.baseId}`)

/** Whether any of these squadrons has aircraft that can be sent to a new home. */
export function canTransfer(squadrons: readonly SquadronView[]): boolean {
  return squadrons.some(squadron => squadron.ready > 0 && !squadron.cannot && squadron.role !== 'floatplane')
}

/** Moves aircraft to a new home: one of the side's bases, or another ship of the task force. */
export function AirTransfer({ squadrons, bases, side, at, onCommand }: AirTransferProps) {
  const [to, setTo] = useState('')
  const [send, setSend] = useState<Record<number, string>>({})
  const able = squadrons.filter(squadron => squadron.ready > 0 && !squadron.cannot && squadron.role !== 'floatplane')
  const ships = [...new Map(squadrons.filter(squadron => 'shipId' in squadron.home).map(squadron => [keyOf(squadron.home), squadron])).values()]
  const near = bases.filter(base => base.side === side)
    .map(base => ({ base, nmi: distanceNmi(at, base.position) }))
    .filter(each => each.nmi > 1 && each.nmi <= 2500)
    .sort((a, b) => a.nmi - b.nmi)
    .slice(0, 40)
  const chosen = able.flatMap(squadron => {
    const count = Math.min(squadron.ready, Math.floor(Number(send[squadron.id] ?? 0)))
    return count > 0 && keyOf(squadron.home) !== to ? [{ squadron, count }] : []
  })
  if (able.length === 0) return null

  function order(): void {
    const [kind, id] = to.split(':') as [string, string]
    const home: Home = kind === 'ship' ? { shipId: id } : { baseId: id }
    const byHome = new Map<string, { squadronId: number; count: number }[]>()
    for (const { squadron, count } of chosen) byHome.set(keyOf(squadron.home), [...(byHome.get(keyOf(squadron.home)) ?? []), { squadronId: squadron.id, count }])
    for (const parts of byHome.values()) onCommand({ type: 'OrderTransfer', squadrons: parts, home })
    setSend({})
  }

  return (
    <form
      className="air-form"
      onSubmit={event => {
        event.preventDefault()
        order()
      }}
    >
      <label className="field">
        <span>To</span>
        <select value={to} required onChange={event => setTo(event.target.value)}>
          <option value="">Choose where</option>
          {ships.map(squadron => <option key={keyOf(squadron.home)} value={keyOf(squadron.home)}>{squadron.homeName}</option>)}
          {near.map(({ base, nmi }) => <option key={base.id} value={`base:${base.id}`}>{base.name} ({formatNmi(nmi)})</option>)}
        </select>
      </label>
      <table className="air-squadrons air-send">
        <thead>
          <tr><th scope="col">Squadron</th><th scope="col" className="number">Ready</th><th scope="col" className="number">Send</th></tr>
        </thead>
        <tbody>
          {able.map(squadron => (
            <tr key={squadron.id}>
              <td><span className="air-roster-name">{squadron.name}</span><span className="air-roster-sub">{shortAircraft(squadron.aircraftName)}</span></td>
              <td className="number">{squadron.ready}</td>
              <td className="number"><input type="number" aria-label={`Transfer from ${squadron.name}`} min={0} max={squadron.ready} step={1} value={send[squadron.id] ?? ''} onChange={event => setSend({ ...send, [squadron.id]: event.target.value })} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="panel-buttons">
        <button type="submit" disabled={chosen.length === 0 || to === ''} {...whyTip('Order transfer', to === '' && 'Choose where they go.', chosen.length === 0 && 'Put a number in "Send" for at least one squadron.')}>Order transfer</button>
      </div>
      <p className="hint">Aircraft fly one way to their new home and stay. Seaplanes need a seaplane base, or an anchorage with a tender lying in it.</p>
    </form>
  )
}
