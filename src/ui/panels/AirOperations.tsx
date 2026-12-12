import { useState } from 'react'
import { AirTransfer, canTransfer } from './AirTransfer.tsx'
import type { Command } from '../../sim/command.ts'
import type { Home } from '../../sim/air/types.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { AirOrderView, BaseView, ContactView, FlightView, SquadronView } from '../../sim/view.ts'
import { type Position, bearingDegrees, distanceNmi } from '../../sim/world/geometry.ts'
import { formatBearing, formatNmi } from '../format.ts'
import { describeContact } from '../intel/describe.ts'
import { EXPERIENCE_LABELS, MISSION_LABELS, PHASE_LABELS, ROLE_LABELS, shortAircraft } from './airLabels.ts'
import { RoleSymbol } from '../symbols/RoleSymbol.tsx'
import { StaffMark } from '../symbols/StaffMark.tsx'
import { StaffToggle } from '../symbols/StaffToggle.tsx'
import { tip, whyTip } from '../help/tip.ts'

interface AirOperationsProps {
  /** The squadrons of the task force's ships, or of the base. */
  squadrons: readonly SquadronView[]
  /** Every flight of the side's; those from here are picked out. */
  flights: readonly FlightView[]
  orders: readonly AirOrderView[]
  contacts: readonly ContactView[]
  bases: readonly BaseView[]
  side: Side
  /** Where the task force or base is, to give each target's bearing and distance. */
  at: Position
  onCommand: (command: Command) => void
  /** The flight being watched, if one of the side's own is (`doc/interface.md`, "Watching a strike"). */
  watching?: number | undefined
  /** "Watch": follow a strike out and see it go in. */
  onWatch?: ((flightId: number) => void) | undefined
}

/** The orders that can be given, one shown at a time. One per line, in the order they are shown. */
type OrderTab =
  | 'search'
  | 'strike'
  | 'transfer'

const ORDER_LABELS: Record<OrderTab, string> = { search: 'Search', strike: 'Strike', transfer: 'Transfer' }
/** The most aircraft drawn one by one as ready; the rest are counted. */
const DRAWN = 120

const keyOf = (home: Home): string => ('shipId' in home ? `ship:${home.shipId}` : `base:${home.baseId}`)

/** Flights that read the same in the list: one line for a search's aircraft, not one each. */
function flightLines(flights: readonly FlightView[]): { key: string; text: string; ids: number[]; verb: 'Cancel' | 'Recall' | undefined; watchable: boolean }[] {
  const lines = new Map<string, { key: string; text: string; ids: number[]; aircraft: number; verb: 'Cancel' | 'Recall' | undefined; flight: FlightView }>()
  for (const flight of flights) {
    const target = flight.target?.contactId !== undefined ? ` on contact ${flight.target.contactId}` : flight.target?.baseName ? ` on ${flight.target.what === 'locks' ? 'the Panama Canal locks' : `${flight.target.baseName}${flight.target.what === 'ships' ? ' harbour' : ''}`}` : flight.mission === 'strike' ? ' on a reported position' : ''
    const key = `${keyOf(flight.home)}|${flight.mission}|${flight.phase}|${target}`
    const verb = flight.phase === 'arming' || flight.phase === 'spotting' || flight.phase === 'ready' ? 'Cancel' as const : flight.phase === 'formingUp' || flight.phase === 'outbound' || flight.phase === 'onStation' ? 'Recall' as const : undefined
    const line = lines.get(key) ?? { key, text: '', ids: [], aircraft: 0, verb, flight }
    line.ids.push(flight.id)
    line.aircraft += flight.aircraft
    line.text = `${flight.homeName}: ${MISSION_LABELS[flight.mission].toLowerCase()}${target}, ${line.aircraft} aircraft, ${PHASE_LABELS[flight.phase]}${flight.staff ? ' (staff)' : ''}`
    lines.set(key, line)
  }
  return [...lines.values()].map(({ key, text, ids, verb, flight }) => ({ key, text, ids, verb, watchable: watchable(flight) }))
}

/** A strike once it is taking off, until it is home. */
const watchable = (flight: FlightView): boolean => (flight.mission === 'strike' || flight.mission === 'baseAttack') && flight.aloft

/** A task force's or a base's air operations: its squadrons, what is flying, and orders for searches, fighter patrols and strikes. */
export function AirOperations({ squadrons, flights, orders, contacts, bases, side, at, onCommand, watching, onWatch }: AirOperationsProps) {
  const [searchSquadron, setSearchSquadron] = useState<number>()
  const [search, setSearch] = useState({ aircraft: '4', from: '0', to: '360', range: '250' })
  const [target, setTarget] = useState('')
  const [send, setSend] = useState<Record<number, string>>({})
  const [caps, setCaps] = useState<Record<string, string>>({})
  /** The carrier or airfield whose squadrons are shown, and the order being written. */
  const [homeKey, setHomeKey] = useState<string>()
  const [orderTab, setOrderTab] = useState<OrderTab>()
  const homes = [...new Map(squadrons.map(squadron => [keyOf(squadron.home), squadron])).values()]
  const homeKeys = new Set(homes.map(squadron => keyOf(squadron.home)))
  const ours = flights.filter(flight => homeKeys.has(keyOf(flight.home)))
  const scouts = squadrons.filter(squadron => squadron.ready > 0 && !squadron.cannot && squadron.role !== 'fighter')
  const scout = scouts.find(squadron => squadron.id === searchSquadron) ?? scouts[0]
  const able = squadrons.filter(squadron => squadron.ready > 0 && !squadron.cannot && (squadron.strikes || squadron.role === 'fighter') && squadron.role !== 'floatplane')
  const held = contacts.filter(contact => contact.held || contact.lastSeen !== undefined).slice(0, 12)
  const enemyBases = bases.filter(base => base.side !== side && base.airfield)
    .map(base => ({ base, nmi: distanceNmi(at, base.position) }))
    .filter(each => each.nmi <= 1000)
    .sort((a, b) => a.nmi - b.nmi)
  const where = (position: Position): string => `${formatNmi(distanceNmi(at, position))}, ${formatBearing(bearingDegrees(at, position))}`
  const chosen = able.flatMap(squadron => {
    const count = Math.min(squadron.ready, Math.floor(Number(send[squadron.id] ?? 0)))
    return count > 0 ? [{ squadron, count }] : []
  })

  function orderStrike(): void {
    // One flight from each ship: each carrier ranges and launches her own.
    const byHome = new Map<string, { squadronId: number; count: number }[]>()
    for (const { squadron, count } of chosen) byHome.set(keyOf(squadron.home), [...(byHome.get(keyOf(squadron.home)) ?? []), { squadronId: squadron.id, count }])
    const [kind, id, what] = target.split(':') as [string, string, string | undefined]
    for (const parts of byHome.values()) {
      if (kind === 'contact') onCommand({ type: 'OrderStrike', squadrons: parts, contactId: Number(id) })
      else onCommand({ type: 'OrderBaseAttack', squadrons: parts, baseId: id, what: what === 'ships' || what === 'locks' ? what : 'airfield' })
    }
    setSend({})
  }

  if (squadrons.length === 0) return null
  const first = homes.find(squadron => keyOf(squadron.home) === homeKey) ?? homes[0]!
  const key = keyOf(first.home)
  const order = orders.find(each => keyOf(each.home) === key)
  const here = squadrons.filter(squadron => keyOf(squadron.home) === key)
  const cannot = here.find(squadron => squadron.cannot)?.cannot
  const fighters = here.some(squadron => squadron.role === 'fighter')
  const staffed = order?.staff ?? false
  const orderTabs: OrderTab[] = [...(scout ? ['search' as const] : []), ...(able.length > 0 ? ['strike' as const] : []), ...(canTransfer(squadrons) ? ['transfer' as const] : [])]
  const tab = orderTab !== undefined && orderTabs.includes(orderTab) ? orderTab : orderTabs[0]
  return (
    <section className="air-operations" aria-label="Air operations">
      <h3>Air operations</h3>
      {homes.length > 1 && (
        <div className="air-homes" role="group" aria-label="Ships and airfields">
          <StaffToggle
            side={side}
            label="Staff runs all air operations"
            text="All ships"
            on={homes.every(each => orders.find(other => keyOf(other.home) === keyOf(each.home))?.staff)}
            onChange={on => {
              for (const each of homes) onCommand({ type: 'SetAirOrders', home: each.home, staff: on })
            }}
          />
          {homes.map(each => {
            const its = keyOf(each.home)
            const count = squadrons.filter(squadron => keyOf(squadron.home) === its).reduce((sum, squadron) => sum + squadron.ready, 0)
            return (
              <button key={its} type="button" aria-pressed={its === key} onClick={() => setHomeKey(its)}>
                <span>{each.homeName}</span>
                <span className="air-home-count">{count}</span>
                <span className={orders.find(other => keyOf(other.home) === its)?.staff ? 'air-home-mark' : 'air-home-mark none'}><StaffMark side={side} size={18} /></span>
              </button>
            )
          })}
        </div>
      )}
      <div className="air-home">
        <h4 className="marked">{first.homeName}<StaffToggle side={side} label="Staff runs air operations" guide="air-staff" on={staffed} onChange={on => onCommand({ type: 'SetAirOrders', home: first.home, staff: on })} /></h4>
        {cannot && <p className="hint">{cannot}</p>}
        {/* Every ship's squadrons are laid out at once, one over another, so what is below stays where it is from ship to ship. */}
        <div className="air-order-stack">
          {homes.map(each => {
            const its = squadrons.filter(squadron => keyOf(squadron.home) === keyOf(each.home))
            const count = its.reduce((sum, squadron) => sum + squadron.ready, 0)
            const icons = its.flatMap(squadron => Array.from({ length: squadron.ready }, (_, index) => ({ key: `${squadron.id}:${index}`, role: squadron.role }))).slice(0, DRAWN)
            return (
              <div key={keyOf(each.home)} className="air-order" inert={keyOf(each.home) !== key}>
        <table className="air-squadrons">
          <thead>
            <tr><th scope="col">Squadron</th><th scope="col">Aircraft</th><th scope="col">Crews</th><th scope="col" className="number">Ready</th><th scope="col" className="number">Aloft</th><th scope="col" className="number">Strength</th></tr>
          </thead>
          <tbody>
            {its.map(squadron => (
              <tr key={squadron.id}>
                <td>{squadron.name}</td>
                <td {...tip(`${squadron.aircraftName} (${ROLE_LABELS[squadron.role]}), radius ${formatNmi(squadron.radiusNmi)}`)}><span className="air-type"><RoleSymbol role={squadron.role} />{shortAircraft(squadron.aircraftName)}</span></td>
                <td>{EXPERIENCE_LABELS[squadron.experience]}</td>
                <td className="number">{squadron.reequipping ? 'Working up' : squadron.ready}</td>
                <td className="number">{squadron.aloft}</td>
                <td className="number">{squadron.strength < squadron.establishment ? `${squadron.strength} of ${squadron.establishment}` : squadron.strength}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {count > 0 && (
          <p className="air-ready" role="img" aria-label={`Ready: ${count} aircraft`}>
            {icons.map(each => <RoleSymbol key={each.key} role={each.role} size={13} />)}
            {count > DRAWN && <span className="hint">and {count - DRAWN} more</span>}
          </p>
        )}
              </div>
            )
          })}
        </div>
        <label className="field air-cap" {...whyTip('Fighters aloft', !fighters && 'No fighters here.', staffed && 'The staff sets the fighter patrol while it runs air operations.')}>
          <span>Fighters aloft</span>
          <input
            type="number"
            min={0}
            step={1}
            disabled={!fighters || staffed}
            value={caps[key] ?? order?.cap ?? 0}
            onChange={event => setCaps({ ...caps, [key]: event.target.value })}
            onBlur={() => {
              const typed = caps[key]
              if (typed !== undefined && typed.trim() !== '' && Number(typed) >= 0) onCommand({ type: 'SetAirOrders', home: first.home, cap: Math.floor(Number(typed)) })
              const { [key]: _done, ...rest } = caps
              setCaps(rest)
            }}
            onKeyDown={event => {
              if (event.key === 'Enter') event.currentTarget.blur()
            }}
          />
        </label>
        <h4>Flights</h4>
        {ours.length === 0 && <p className="hint">Nothing is flying or being readied.</p>}
        <ul className="air-flights">
          {flightLines(ours).map(line => (
            <li key={line.key}>
              <span>{line.text}</span>
              {line.watchable && onWatch && <button type="button" aria-pressed={line.ids.includes(watching ?? -1)} onClick={() => onWatch(line.ids[0]!)}>Watch</button>}
              {line.verb && <button type="button" onClick={() => line.ids.forEach(flightId => onCommand({ type: 'CancelFlight', flightId }))}>{line.verb}</button>}
            </li>
          ))}
        </ul>
      </div>

      {tab && (
        <div className="air-orders">
          <div className="air-order-tabs" role="tablist" aria-label="Orders">
            {orderTabs.map(each => <button key={each} type="button" role="tab" aria-selected={each === tab} onClick={() => setOrderTab(each)}>{ORDER_LABELS[each]}</button>)}
          </div>
          {/* All of them are laid out at once, one over another, so the box is as large as the largest and never changes. */}
          <div className="air-order-stack">
          {orderTabs.includes('search') && scout && (
            <div className="air-order" inert={tab !== 'search'}>
            <form
              className="panel-form"
              aria-label="Order search"
              onSubmit={event => {
                event.preventDefault()
                onCommand({ type: 'OrderSearch', squadronId: scout.id, aircraft: Math.floor(Number(search.aircraft)), fromBearing: Number(search.from), toBearing: Number(search.to), rangeNmi: Number(search.range) })
              }}
            >
              <label className="field">
                <span>Squadron</span>
                <select value={scout.id} onChange={event => setSearchSquadron(Number(event.target.value))}>
                  {scouts.map(squadron => <option key={squadron.id} value={squadron.id}>{squadron.name} ({squadron.ready} {shortAircraft(squadron.aircraftName)})</option>)}
                </select>
              </label>
              <div className="conn-fields">
                <label className="field"><span>Aircraft</span><input type="number" min={1} max={scout.ready} step={1} required value={search.aircraft} onChange={event => setSearch({ ...search, aircraft: event.target.value })} /></label>
                <label className="field"><span>Range (nautical miles)</span><input type="number" min={10} max={Math.round(scout.radiusNmi * 1.2)} step={10} required value={search.range} onChange={event => setSearch({ ...search, range: event.target.value })} /></label>
                <label className="field"><span>From bearing (degrees)</span><input type="number" min={0} max={360} step={1} required value={search.from} onChange={event => setSearch({ ...search, from: event.target.value })} /></label>
                <label className="field"><span>To bearing (degrees)</span><input type="number" min={0} max={360} step={1} required value={search.to} onChange={event => setSearch({ ...search, to: event.target.value })} /></label>
              </div>
              <p className="hint">Each aircraft flies its own leg out, across and back, clockwise from the first bearing to the second. Its radius is {formatNmi(scout.radiusNmi)}.</p>
              <div className="panel-buttons"><button type="submit" className="primary">Order search</button></div>
            </form>
            </div>
          )}
          {orderTabs.includes('strike') && (
            <div className="air-order" inert={tab !== 'strike'}>
            <form
              className="panel-form"
              aria-label="Order strike"
              onSubmit={event => {
                event.preventDefault()
                orderStrike()
              }}
            >
              <label className="field">
                <span>Target</span>
                <select value={target} required onChange={event => setTarget(event.target.value)}>
                  <option value="">Choose a target</option>
                  {held.map(contact => <option key={contact.id} value={`contact:${contact.id}`}>Contact {contact.id}: {describeContact(contact)} ({where(contact.position)})</option>)}
                  {enemyBases.flatMap(({ base }) => [
                    <option key={`${base.id}a`} value={`base:${base.id}:airfield`}>{base.name} airfield ({where(base.position)})</option>,
                    <option key={`${base.id}s`} value={`base:${base.id}:ships`}>{base.name} harbour ({where(base.position)})</option>,
                    ...(base.canal ? [<option key={`${base.id}l`} value={`base:${base.id}:locks`}>Panama Canal locks ({where(base.position)})</option>] : []),
                  ])}
                </select>
              </label>
              <table className="air-squadrons">
                <thead>
                  <tr><th scope="col">Squadron</th><th scope="col" className="number">Radius</th><th scope="col" className="number">Ready</th><th scope="col" className="number">Send</th></tr>
                </thead>
                <tbody>
                  {able.map(squadron => (
                    <tr key={squadron.id}>
                      <td><span className="air-type"><RoleSymbol role={squadron.role} />{squadron.name} <span className="hint">{shortAircraft(squadron.aircraftName)}</span></span></td>
                      <td className="number">{formatNmi(squadron.radiusNmi)}</td>
                      <td className="number">{squadron.ready}</td>
                      <td className="number"><input type="number" aria-label={`Send from ${squadron.name}`} min={0} max={squadron.ready} step={1} value={send[squadron.id] ?? ''} onChange={event => setSend({ ...send, [squadron.id]: event.target.value })} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="panel-buttons">
                <button type="button" onClick={() => setSend(Object.fromEntries(able.map(squadron => [squadron.id, String(squadron.role === 'fighter' ? Math.floor(squadron.ready / 2) : squadron.ready)])))}>Fill with all ready</button>
                <button type="submit" className="primary" disabled={chosen.length === 0 || target === ''} {...whyTip('Order strike', target === '' && 'Choose a target first.', chosen.length === 0 && 'Put a number in "Send" for at least one squadron.')}>Order strike</button>
              </div>
              <p className="hint">Fighters sent go as escort. A strike flies to where the contact should be when it arrives, and hunts round it if the sea is empty.</p>
            </form>
            </div>
          )}
          {orderTabs.includes('transfer') && <div className="air-order" inert={tab !== 'transfer'}><AirTransfer squadrons={squadrons} bases={bases} side={side} at={at} onCommand={onCommand} /></div>}
          </div>
        </div>
      )}
    </section>
  )
}
