import { useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { GroundKind, GunRole } from '../../sim/data/schema.ts'
import { UNLOADING_LABELS } from '../../sim/logistics/unloading.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { BaseView, FlotillaView } from '../../sim/view.ts'
import { distanceNmi } from '../../sim/world/geometry.ts'
import { contactAge } from '../chart/draw.ts'
import { formatNmi } from '../format.ts'
import { CRAFT_KIND_LABELS, SHIP_TYPE_LABELS } from '../labels.ts'
import { tip, whyTip } from '../help/tip.ts'
import { ByLand, SiegeLines } from './ByLand.tsx'

interface BaseStocksProps {
  /** Which half to show: its oil, supplies, merchant ships and small craft, or its troops and any fight ashore. */
  part: 'stocks' | 'garrison'
  base: BaseView
  /** The side looking at it. */
  side: Side
  /** The side's flotillas lying there, and its bases, to send one to another. */
  flotillas: readonly FlotillaView[]
  bases: readonly BaseView[]
  time: number
  onLandOrders: (attack: boolean | null) => void
  /** Marches men there along a road, the whole garrison where every formation is named. */
  onMarch: (to: string, units: string[]) => void
  onMoveFlotilla: (flotillaId: number, baseId: string, suppliesTons: number, men: number) => void
}

const tons = (amount: number): string => `${Math.round(amount).toLocaleString('en-GB')} tons`
/** "9 days", "over a year". */
const daysLeft = (days: number): string => (days > 365 ? 'over a year' : days < 1 ? 'less than a day' : `${Math.floor(days)} ${Math.floor(days) === 1 ? 'day' : 'days'}`)
const men = (count: number): string => `${count.toLocaleString('en-GB')} men`

const LEARNT_FROM = { fought: 'from the fighting', landingSeen: 'from what was seen to go in', patrols: 'from patrols by road' }

/** How the staff comes by a figure for the enemy's men, and how old it is. */
function learnt({ from, asOf }: { from: 'fought' | 'landingSeen' | 'patrols' | 'record'; asOf: number }, time: number): string {
  if (from === 'record') return ' (from the lists as the war opened)'
  return ` (${LEARNT_FROM[from]}, ${contactAge(time - asOf)} ago)`
}

/** One flotilla lying at a base, with the order to send it to another. */
function FlotillaRow({ flotilla, base, bases, onMove }: { flotilla: FlotillaView; base: BaseView; bases: readonly BaseView[]; onMove: (baseId: string, suppliesTons: number, men: number) => void }) {
  const [to, setTo] = useState('')
  const [supplies, setSupplies] = useState('')
  const [troops, setTroops] = useState('')
  const reach = flotilla.enduranceNmi ?? 0
  const berths = Math.min(flotilla.carriesMen ?? 0, base.garrison.reduce((sum, each) => sum + each.men, 0))
  const aboard = Math.max(0, Math.min(berths, Number(troops) || 0))
  const near = bases
    // An enemy's base only for craft that carry men to land there, near enough to come back from.
    .filter(other => other.id !== base.id && (other.side === base.side || berths > 0))
    .map(other => ({ other, nmi: distanceNmi(base.position, other.position), enemy: other.side !== base.side }))
    .filter(each => each.nmi * (each.enemy ? 2 : 1) <= reach)
    .sort((a, b) => a.nmi - b.nmi)
  const carries = flotilla.carriesTons ?? 0
  const unmanned = near.some(each => each.other.id === to && each.enemy) && aboard === 0
  return (
    <li>
      <span>{flotilla.name}: {flotilla.count} {flotilla.craftName}</span>
      {near.length > 0 && (
        <form
          className="panel-form"
          onSubmit={event => {
            event.preventDefault()
            if (to !== '' && !unmanned) onMove(to, Math.max(0, Number(supplies) || 0), aboard)
            setTo('')
            setSupplies('')
            setTroops('')
          }}
        >
          <label className="field">
            <span>Send to</span>
            <select value={to} required onChange={event => setTo(event.target.value)}>
              <option value="">Choose a base</option>
              {near.map(({ other, nmi, enemy }) => <option key={other.id} value={other.id}>{enemy ? `Land on ${other.name}` : other.name} ({formatNmi(nmi)})</option>)}
            </select>
          </label>
          {carries > 0 && (
            <label className="field">
              <span>Supplies (tons)</span>
              <input type="number" min={0} max={carries} step="any" value={supplies} onChange={event => setSupplies(event.target.value)} />
            </label>
          )}
          {(flotilla.carriesMen ?? 0) > 0 && (
            <label className="field">
              <span>Troops (men)</span>
              <input type="number" min={0} max={berths} step={1} value={troops} disabled={berths === 0} {...whyTip('Troops', berths === 0 && 'There are no men here to send.')} onChange={event => setTroops(event.target.value)} />
            </label>
          )}
          <button type="submit" disabled={to === '' || unmanned} {...whyTip('Send flotilla', to === '' ? 'Choose a base to send it to.' : unmanned && 'It needs men aboard to land there.')}>Send flotilla</button>
          {(carries > 0 || (flotilla.carriesMen ?? 0) > 0) && <p className="hint">These craft carry {[carries > 0 && tons(carries), (flotilla.carriesMen ?? 0) > 0 && men(flotilla.carriesMen ?? 0)].filter(Boolean).join(' and ')} between them.</p>}
        </form>
      )}
    </li>
  )
}

export const LAND_ORDERS = [
  { label: 'Attack', attack: true, line: 'Your men attack each day until you say otherwise, whatever it costs. Those attacked are dug in.' },
  { label: 'Hold', attack: false, line: 'Your men hold where they are, dug in. If the enemy holds too, few are lost on either side.' },
  { label: 'Leave to the staff', attack: null, line: 'The staff attacks where it believes it has half as many men again as the enemy, and breaks off when one in eight is lost.' },
] as const

/** Who is attacking ashore, and the player's order to their own men there. */
function LandFight({ base, side, onLandOrders }: { base: BaseView; side: Side; onLandOrders: BaseStocksProps['onLandOrders'] }) {
  const { ashore } = base
  if (!ashore) return null
  const [ours, his] = base.side === side ? [ashore.sallies, ashore.attacks] : [ashore.attacks, ashore.sallies]
  return (
    <>
      <p>{ours && his ? 'Both sides are attacking.' : ours ? 'Our men are attacking, and the enemy is dug in.' : his ? 'The enemy is attacking, and our men are dug in.' : 'Neither side is attacking.'}</p>
      <div className="land-orders" role="group" aria-label="Orders to our men ashore">
        {LAND_ORDERS.map(each => <button key={each.label} type="button" aria-pressed={ashore.ordered === each.attack} {...tip(each.label, { line: each.line })} onClick={() => onLandOrders(each.attack)}>{each.label}</button>)}
      </div>
    </>
  )
}

/** What the ground means for a fight over it (`doc/simulation/land.md`, "The ground"). */
const GROUND_WORDS: Record<GroundKind, string> = {
  broken: 'Broken ground, hills or jungle: a fight here is slow, and a garrison that loses the base falls back and fights on.',
  islet: 'A small island: a fight here is quick, and there is nowhere to fall back to.',
  open: 'Open ground: a garrison that loses the base falls back and fights on.',
}

const ROLE_WORDS: Record<GunRole, string> = { antiAircraft: 'Anti-aircraft', coast: 'Coast', dualPurpose: 'Both' }

/** The guns of its defence: each battery, what its guns are, how many work and what they fire on. */
function Guns({ guns }: { guns: NonNullable<BaseView['guns']> }) {
  return (
    <>
      <h3>Guns</h3>
      {guns.batteries.length === 0 && !guns.generated ? <p className="hint">No guns here.</p> : (
        <table className="air-squadrons base-guns">
          <thead>
            <tr><th scope="col">Battery</th><th scope="col">Fires on</th><th scope="col" className="number">Working</th></tr>
          </thead>
          <tbody>
            {guns.batteries.map(each => (
              <tr key={each.entry}>
                <td><span className="air-roster-name">{each.battery}</span><span className="air-roster-sub">{each.gun}</span></td>
                <td {...tip(ROLE_WORDS[each.role], { line: each.role === 'coast' ? 'Ships and landing craft.' : each.role === 'antiAircraft' ? 'Aircraft.' : 'Aircraft, and ships off the shore.' })}>{ROLE_WORDS[each.role]}</td>
                <td className="number">{each.working} of {each.mounts}</td>
              </tr>
            ))}
            {guns.generated && <tr><td>Anti-aircraft guns of the garrison (no record)</td><td>Anti-aircraft</td><td className="number">–</td></tr>}
          </tbody>
        </table>
      )}
    </>
  )
}

const REPAIRS_AS: Record<BaseView['port'], string> = { anchorage: 'By her own crew only', fleetBase: 'A yard for any work', harbour: 'A harbour’s, twice a yard’s time' }
const PORT_WORDS: Record<BaseView['port'], string> = { anchorage: 'An anchorage', fleetBase: 'A fleet base', harbour: 'A harbour' }

/** What a base holds: oil and supplies, its garrison, the merchant ships and small craft lying there, and any fight ashore. */
export function BaseStocks({ part, base, side, flotillas, bases, time, onLandOrders, onMarch, onMoveFlotilla }: BaseStocksProps) {
  const own = base.side === side
  const ashore = base.ashore
  const suppliesUsed = (base.stocks?.usedDaily ?? 0) + (base.home?.suppliesTons ?? 0)
  return (
    part === 'garrison' ? (
      <section aria-label="Garrison">
        {ashore && ashore.side !== side && (ashore.heldOut ? <p className="hint">The enemy's old garrison holds out inland. The port and the field are in use.</p> : <p className="warning">The enemy is ashore here, and the garrison is fighting.</p>)}
        {ashore?.side === side && <p className="hint">Our troops are ashore here: {men(ashore.men ?? 0)}.</p>}
        <LandFight base={base} side={side} onLandOrders={onLandOrders} />
        {(own || base.siege) && <SiegeLines siege={base.siege} />}
        {base.believed.ashore && <p>The staff believes he has {men(base.believed.ashore.men)} ashore{learnt(base.believed.ashore, time)}.</p>}
        {!own && base.believed.garrison && <p>Garrison believed {men(base.believed.garrison.men)}{learnt(base.believed.garrison, time)}.</p>}
        {!own && base.airfield && <p>{base.believed.field ? `Airfield believed in use: ${base.believed.field.counted ? `about ${base.believed.field.aircraft} aircraft counted on it` : `${base.believed.field.aircraft} aircraft or more`} (${contactAge(time - base.believed.field.asOf)} ago).` : 'Airfield believed empty: nothing has been seen to fly from it lately.'}</p>}
        <p className="hint">{GROUND_WORDS[base.ground.kind]}{base.ground.works ? ' Our men have fortified works here, which are worth three times their number while they hold them.' : ''}</p>
        {own && base.garrison.length === 0 && <p className="hint">No troops here.</p>}
        {own && (
          <ul className="plain-list">
            {base.garrison.map(troops => <li key={troops.unitId}>{troops.name}: {men(troops.men)}</li>)}
          </ul>
        )}
        {(own || base.roads.length > 0) && <ByLand base={base} side={side} onMarch={onMarch} />}
        {own && base.guns && <Guns guns={base.guns} />}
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
            <dt>Supplies last</dt>
            <dd>{suppliesUsed > 0 ? `${daysLeft(base.stocks.suppliesTons / suppliesUsed)} at this week's flying` : 'Nothing draws on them'}</dd>
            {base.home && (
              <>
                <dt>The country uses</dt>
                <dd>{[base.home.oilTons > 0 && `${tons(base.home.oilTons)} of oil`, base.home.suppliesTons > 0 && `${tons(base.home.suppliesTons)} of supplies`].filter(Boolean).join(' and ')} a day</dd>
              </>
            )}
            {base.fromTheGround !== undefined && (
              <>
                <dt>For the home islands</dt>
                <dd>{tons(base.fromTheGround)} a day of ore, coal and food, counted as supplies</dd>
              </>
            )}
            <dt>Unloading</dt>
            <dd>{tons(base.unloading.tonsPerDay)} a day {UNLOADING_LABELS[base.unloading.over]}</dd>
            {base.repairs && (
              <>
                <dt>Repairs</dt>
                <dd>{REPAIRS_AS[base.repairs.as]}{base.repairs.dockTons !== undefined && `, docks to ${tons(base.repairs.dockTons)}`}</dd>
              </>
            )}
            {base.grows && (
              <>
                <dt>Becomes</dt>
                <dd>{PORT_WORDS[base.grows.port]} on {formatTime(base.grows.time).split(',')[0]}, if still held</dd>
              </>
            )}
          </dl>
          {(base.shipping.length > 0 || base.turning > 0) && (
            <>
              <h3>Merchant ships</h3>
              <ul className="plain-list">
                {base.shipping.map(shipping => (
                  <li key={shipping.classId}>
                    {shipping.count} × {shipping.name} ({(shipping.count === 1 ? SHIP_TYPE_LABELS[shipping.type].one : SHIP_TYPE_LABELS[shipping.type].many).toLowerCase()})
                  </li>
                ))}
                {base.turning > 0 && <li>{base.turning} more in port between voyages of the home trade</li>}
              </ul>
            </>
          )}
          {flotillas.length > 0 && (
            <>
              <h3>Small craft</h3>
              <ul className="plain-list">
                {flotillas.map(flotilla => <FlotillaRow key={flotilla.id} flotilla={flotilla} base={base} bases={bases} onMove={(baseId, suppliesTons, troops) => onMoveFlotilla(flotilla.id, baseId, suppliesTons, troops)} />)}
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
