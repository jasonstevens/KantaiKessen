import { formatTime } from '../../sim/core/clock.ts'
import type { MarchView } from '../../sim/marchView.ts'
import { tip, whyTip } from '../help/tip.ts'
import { LAND_ORDERS } from './BaseStocks.tsx'
import { PanelFrame } from './PanelFrame.tsx'

interface MarchPanelProps {
  march: MarchView
  time: number
  onTurn: (order: 'back' | 'halt' | 'on') => void
  /** Cross the water, hold there, or as the staff thinks best. */
  onLandOrders: (attack: boolean | null) => void
  onBase: (baseId: string) => void
  onClose: () => void
}

const dayOf = (time: number): string => formatTime(time).split(',')[0] as string

/** A day short enough for a tile's one line. */
const shortDay = (time: number): string => dayOf(time).replace(/^(\d+ \w{3})\w*.*/, '$1')

/** What an army on the road is doing, and what holds it up. */
function doing(march: MarchView, time: number): string {
  if (march.halted) return 'Halted on your order.'
  if (march.atWater) {
    if (march.heldUntil !== undefined && march.heldUntil > time) return `At the water, gathering boats until ${dayOf(march.heldUntil)}.`
    if (march.ordered === false) return 'At the water, holding on your order.'
    return march.waits && march.ordered !== true ? 'At the water, waiting for the men coming up behind.' : 'At the water, about to cross.'
  }
  if (march.heldUntil !== undefined && march.heldUntil > time) return `Bridging the rivers until ${dayOf(march.heldUntil)}.`
  return march.beaten ? 'Falling back, beaten.' : 'Marching.'
}

/** An army of the side's on the road: who is in it, where it is going and when it will be there, and its orders. */
export function MarchPanel({ march, time, onTurn, onLandOrders, onBase, onClose }: MarchPanelProps) {
  const supplies = march.suppliesDays ?? 0
  const crossing = march.atWater && march.attacks
  return (
    <PanelFrame
      help="supply"
      label="Army"
      title={`${march.fromName} to ${march.toName}`}
      sub={doing(march, time)}
      tiles={[
        { label: 'Men', value: (march.men ?? 0).toLocaleString('en-GB') },
        { label: 'Supplies', value: supplies < 0.1 ? 'None' : `${supplies < 1 ? 'Under 1' : Math.floor(supplies)} ${supplies < 2 ? 'day' : 'days'}` },
        { label: 'There on', value: march.arrives === undefined ? (march.halted ? 'Halted' : 'Waiting') : shortDay(march.arrives), note: `${Math.round(march.doneNmi ?? 0)} of ${Math.round(march.nmi ?? 0)} nmi` },
      ]}
      onClose={onClose}
    >
      <div className="land-orders" role="group" aria-label="Orders on the road">
        <button type="button" disabled={march.halted} {...(march.halted ? whyTip('Halt', 'It is halted already.') : tip('Halt', { line: 'It stops where it is, and eats what it has.' }))} onClick={() => onTurn('halt')}>Halt</button>
        <button type="button" disabled={!march.halted} {...(march.halted ? tip('Go on') : whyTip('Go on', 'It is on its way.'))} onClick={() => onTurn('on')}>Go on</button>
        <button type="button" {...tip('Turn back', { line: `It goes back to ${march.fromName}.` })} onClick={() => onTurn('back')}>Turn back</button>
      </div>
      <h3>At the water</h3>
      <div className="land-orders" role="group" aria-label="Orders at the water">
        {LAND_ORDERS.map(each => (
          <button key={each.label} type="button" aria-pressed={crossing === true && march.ordered === each.attack} disabled={!crossing} {...(crossing ? tip(each.label, { line: each.attack === null ? 'The staff crosses once the boats are there, or waits for men coming up behind if it is too weak alone.' : each.attack ? 'It crosses as soon as it has the boats.' : 'It stays on this side of the water.' }) : whyTip(each.label, 'It is not at a crossing to an enemy base.'))} onClick={() => onLandOrders(each.attack)}>{each.label}</button>
        ))}
      </div>
      <h3>Troops</h3>
      <ul className="plain-list">
        {march.troops?.map(troops => <li key={troops.unitId}>{troops.name}: {troops.men.toLocaleString('en-GB')} men</li>)}
      </ul>
      <p className="panel-buttons">
        <button type="button" className="link" onClick={() => onBase(march.from)}>{march.fromName}</button>
        <button type="button" className="link" onClick={() => onBase(march.to)}>{march.toName}</button>
      </p>
    </PanelFrame>
  )
}
