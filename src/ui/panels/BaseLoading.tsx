import type { Loading } from '../../sim/logistics/convoy.ts'
import type { BaseView, FlotillaView } from '../../sim/view.ts'
import { tip } from '../help/tip.ts'
import type { LoadingRoom } from './loadingRoom.ts'

interface BaseLoadingProps {
  base: BaseView
  flotillas: readonly FlotillaView[]
  loading: Loading
  room: LoadingRoom
  onChange: (loading: Loading) => void
}

const amount = (text: string): number => Math.max(0, Math.floor(Number(text) || 0))

function carrying(shipping: BaseView['shipping'][number]): string {
  const parts = [
    shipping.oilTons > 0 ? `${shipping.oilTons.toLocaleString('en-GB')} tons of oil` : '',
    shipping.suppliesTons > 0 ? `${shipping.suppliesTons.toLocaleString('en-GB')} tons of supplies` : '',
    shipping.troops > 0 ? `${shipping.troops.toLocaleString('en-GB')} men` : '',
  ].filter(part => part !== '')
  return parts.length > 0 ? `Each carries ${parts.join(' or ')}.` : ''
}

/** What a task force forming at a base takes with it: merchant ships, small craft, oil, supplies and troops. */
export function BaseLoading({ base, flotillas, loading, room, onChange }: BaseLoadingProps) {
  const toggle = <T,>(list: readonly T[] | undefined, item: T, on: boolean): T[] => (on ? [...(list ?? []), item] : (list ?? []).filter(each => each !== item))
  return (
    <fieldset className="loading">
      <legend>Merchant ships and cargo</legend>
      {base.shipping.map(shipping => (
        <label className="field" key={shipping.classId} {...tip(carrying(shipping))}>
          <span>{shipping.name} (of {shipping.count}){shipping.troops > 0 && <small>{shipping.troops.toLocaleString('en-GB')} men each</small>}</span>
          <input
            type="number"
            min={0}
            max={shipping.count}
            step={1}
            value={loading.merchants?.[shipping.classId] ?? ''}
            onChange={event => onChange({ ...loading, merchants: { ...loading.merchants, [shipping.classId]: Math.min(shipping.count, amount(event.target.value)) } })}
          />
        </label>
      ))}
      <label className="field">
        <span>Oil (tons)</span>
        <input type="number" min={0} max={base.stocks?.oilTons ?? 0} step="any" value={loading.oilTons ?? ''} onChange={event => onChange({ ...loading, oilTons: amount(event.target.value) })} />
      </label>
      <label className="field">
        <span>Supplies (tons)</span>
        <input type="number" min={0} max={base.stocks?.suppliesTons ?? 0} step="any" value={loading.suppliesTons ?? ''} onChange={event => onChange({ ...loading, suppliesTons: amount(event.target.value) })} />
      </label>
      {base.garrison.map(troops => (
        <label className="check" key={troops.unitId}>
          <input type="checkbox" checked={loading.units?.includes(troops.unitId) ?? false} onChange={event => onChange({ ...loading, units: toggle(loading.units, troops.unitId, event.target.checked) })} />
          <span>{troops.name} ({troops.men.toLocaleString('en-GB')} men)</span>
        </label>
      ))}
      {base.garrison.length > 0 && <p className={room.over > 0 ? 'loading-room warning' : 'loading-room'} role="status">{room.says}</p>}
      {flotillas.map(flotilla => (
        <label className="check" key={flotilla.id}>
          <input type="checkbox" checked={loading.flotillas?.includes(flotilla.id) ?? false} onChange={event => onChange({ ...loading, flotillas: toggle(loading.flotillas, flotilla.id, event.target.checked) })} />
          <span>{flotilla.name} ({flotilla.count} {flotilla.craftName})</span>
        </label>
      ))}
      <p className="hint">Cargo is loaded up to what the ships can carry and the base has. Oil goes in tankers and oilers, supplies in cargo ships and transports, troops in transports. A destroyer takes 150 men as well, and a light cruiser 300. Where none of those ships sails with them they also take 30 or 60 tons of supplies each, and leave their torpedo reloads ashore for it.</p>
    </fieldset>
  )
}
