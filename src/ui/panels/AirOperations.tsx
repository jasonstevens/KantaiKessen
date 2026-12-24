import { useState } from 'react'
import { TargetMark, TargetPlot } from './TargetPlot.tsx'
import { type BasePart, PART_LABELS, escortLine, fillSend, judgeTarget, oneWay, seenText, sendPace, shortfall, specialLine, strikeReach, strikeSquadrons, strikeTargets, typeCode } from './strikeTargets.ts'
import { AirTransfer, canTransfer } from './AirTransfer.tsx'
import type { Command } from '../../sim/command.ts'
import type { SpecialAttackView } from '../../sim/air/special.ts'
import { formatTime } from '../../sim/core/clock.ts'
import type { FlightTimes } from '../../sim/air/flightTimes.ts'
import { PATROL_FT } from '../../sim/air/height.ts'
import type { FlightPart, Home } from '../../sim/air/types.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { AirOrderView, BaseView, ContactView, FlightView, SquadronView, TaskForceView } from '../../sim/view.ts'
import type { Position } from '../../sim/world/geometry.ts'
import { formatBearing, formatNmi } from '../format.ts'
import { deckLine, whenLine } from './airWhen.ts'
import { EXPERIENCE_LABELS, MISSION_LABELS, PHASE_LABELS, ROLE_LABELS, shortAircraft } from './airLabels.ts'
import { RoleSymbol } from '../symbols/RoleSymbol.tsx'
import { StaffMark } from '../symbols/StaffMark.tsx'
import { StaffToggle } from '../symbols/StaffToggle.tsx'
import { Switch } from '../symbols/Switch.tsx'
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
  /** The task force's or base's name, for the target plot. */
  name: string
  /** Now, to run a contact on to where a strike would find it. */
  time: number
  onCommand: (command: Command) => void
  /** The flight being watched, if one of the side's own is (`doc/interface.md`, "Watching a strike"). */
  watching?: number | undefined
  /** "Watch": follow a strike out and see it go in. */
  onWatch?: ((flightId: number) => void) | undefined
  /** The task force, where these are its ships' squadrons: its order to turn into the wind for its carriers. */
  taskForce?: TaskForceView | undefined
  /** Where the side stands on special attack, if it can come to it, and the player's order about it. */
  special?: SpecialAttackView | undefined
  onSpecial?: ((authorised: boolean) => void) | undefined
}

/** What the line in Air operations says of each standing. */
const STANDING_LABELS: Record<SpecialAttackView['standing'], string> = { authorised: 'Authorised', notProposed: 'Not proposed', proposed: 'Proposed', refused: 'Refused' }

/** Where the side stands on special attack, and the button that authorises or withdraws it. Its room is kept from the war's first day. */
function SpecialLine({ special, onSpecial }: { special: SpecialAttackView; onSpecial: (authorised: boolean) => void }) {
  const { standing, since } = special
  const authorised = standing === 'authorised'
  return (
    <div className={standing === 'notProposed' ? 'field air-cap air-special off' : 'field air-cap air-special'} role="group" aria-label="Kamikaze attacks">
      <span>Kamikaze attacks<span className="hint">{STANDING_LABELS[standing]}{since !== undefined && ` ${formatTime(since).split(',')[0]}`}</span></span>
      <button type="button" disabled={standing === 'notProposed'} {...whyTip('Authorise', standing === 'notProposed' && 'The staff has not proposed it.')} onClick={() => onSpecial(!authorised)}>{authorised ? 'Withdraw' : 'Authorise'}</button>
    </div>
  )
}

/** A force's flight operations and the wind, in a line: the wind over the deck, and where it holds a deck up, how and why. */
export function windLine(taskForce: TaskForceView): { text: string; held: boolean } | undefined {
  const ops = taskForce.flightOps
  if (!ops) return undefined
  const wind = `Wind over the deck ${ops.windOverDeckKnots} knots`
  if (taskForce.intoWind) return { text: `Into the wind for flight operations, ${formatBearing(taskForce.intoWind.heading)} at ${taskForce.intoWind.speedKnots} knots. ${wind}.`, held: false }
  if (ops.held && ops.need) {
    const wanted = ops.need === 'launch' ? ops.launchKnots : ops.recoverKnots
    const doing = ops.need === 'launch' ? 'launch' : 'land'
    const how = ops.held.pace === 0 ? `too little to ${doing} on (${wanted} wanted)` : `each aircraft takes twice as long to ${doing} (${wanted} wanted)`
    return { text: `${wind}: ${how}.${ops.held.why ? ` Why? ${ops.held.why}` : ''}`, held: true }
  }
  return { text: `${wind}; ${ops.launchKnots} wanted to launch, ${ops.recoverKnots} to land.`, held: false }
}

/** The standing patrol's orders: how many are kept up, the height most of them stand at, and how many are kept low for torpedo planes. */
const PATROL_FIELDS = [
  { name: 'cap', label: 'Fighters aloft', least: 0, most: 99, step: 1 },
  { name: 'capFt', label: 'Patrol height (feet)', least: PATROL_FT.least, most: PATROL_FT.most, step: 1000 },
  { name: 'lowCap', label: 'Of them, kept low', least: 0, most: 99, step: 1 },
] as const

/** The orders that can be given, one shown at a time. One per line, in the order they are shown. */
type OrderTab =
  | 'search'
  | 'strike'
  | 'transfer'

const ORDER_TABS: readonly OrderTab[] = ['search', 'strike', 'transfer']
const ORDER_LABELS: Record<OrderTab, string> = { search: 'Search', strike: 'Strike', transfer: 'Transfer' }
/** The most aircraft drawn one by one as ready; the rest are counted. */
const DRAWN = 120

const keyOf = (home: Home): string => ('shipId' in home ? `ship:${home.shipId}` : `base:${home.baseId}`)

/** Flights that read the same in the list: one line for a search's aircraft, not one each. */
function flightLines(flights: readonly FlightView[], time: number): { key: string; text: string; when: string; ids: number[]; verb: 'Cancel' | 'Recall' | undefined; watchable: boolean }[] {
  const lines = new Map<string, { key: string; text: string; ids: number[]; aircraft: number; verb: 'Cancel' | 'Recall' | undefined; flight: FlightView; times: FlightTimes[] }>()
  for (const flight of flights) {
    const target = flight.target?.contactId !== undefined ? ` on contact ${flight.target.contactId}` : flight.target?.baseName ? flight.target.what === 'patrol' ? ` over ${flight.target.baseName}` : ` on ${flight.target.what === 'locks' ? 'the Panama Canal locks' : `${flight.target.baseName}${flight.target.what === 'airfield' || !flight.target.what ? '' : flight.target.what === 'ships' ? ' harbour' : `'s ${flight.target.what}`}`}` : flight.held ? '' : flight.mission === 'strike' ? ' on a reported position' : ''
    // A carrier's strike goes a deckload at a time, each a flight of its own.
    const load = flight.deckload !== undefined && flights.some(other => other !== flight && other.deckload !== undefined && other.deckload !== flight.deckload && other.mission === flight.mission && keyOf(other.home) === keyOf(flight.home)) ? `, deckload ${flight.deckload + 1}` : ''
    const key = `${keyOf(flight.home)}|${flight.mission}|${flight.phase}|${flight.held}|${flight.changing}|${target}${load}`
    const verb = flight.phase === 'arming' || flight.phase === 'spotting' || flight.phase === 'ready' ? 'Cancel' as const : flight.phase === 'formingUp' || flight.phase === 'outbound' || flight.phase === 'onStation' ? 'Recall' as const : undefined
    const line = lines.get(key) ?? { key, text: '', ids: [], aircraft: 0, verb, flight, times: [] }
    if (flight.times) line.times.push(flight.times)
    line.ids.push(flight.id)
    line.aircraft += flight.aircraft
    const state = flight.held ? `held armed for ${flight.load === 'land' ? 'a target on land' : 'ships'}` : flight.changing ? `changing its load for ${flight.load === 'land' ? 'bombs' : 'ships'}` : waits(flight, flights) ? 'waiting for the rest' : PHASE_LABELS[flight.phase]
    line.text = `${flight.homeName}: ${MISSION_LABELS[flight.mission].toLowerCase()}${target}${load}, ${line.aircraft} aircraft, ${state}${flight.staff ? ' (staff)' : ''}`
    lines.set(key, line)
  }
  return [...lines.values()].map(({ key, text, ids, verb, flight, times }) => ({ key, text, when: whenLine(times, time), ids, verb, watchable: watchable(flight) }))
}

/** Formed up, and circling until the rest of its wave has. */
const waits = (flight: FlightView, flights: readonly FlightView[]): boolean => flight.wave !== undefined && flight.phase === 'formingUp' && flights.some(other => other.wave === flight.wave && BEFORE_FORMED.has(other.phase))
const BEFORE_FORMED: ReadonlySet<FlightView['phase']> = new Set(['arming', 'spotting', 'ready', 'launching'])

/** A strike once it is taking off, until it is home. */
const watchable = (flight: FlightView): boolean => (flight.mission === 'strike' || flight.mission === 'baseAttack') && flight.aloft

/** A task force's or a base's air operations: its squadrons, what is flying, and orders for searches, fighter patrols and strikes. */
export function AirOperations({ squadrons, flights, orders, contacts, bases, side, at, name, time, onCommand, watching, onWatch, taskForce, special, onSpecial }: AirOperationsProps) {
  const [searchSquadron, setSearchSquadron] = useState<number>()
  const [search, setSearch] = useState({ aircraft: '4', from: '0', to: '360', range: '250' })
  const [target, setTarget] = useState<{ key: string; part?: BasePart }>()
  const [plotting, setPlotting] = useState(false)
  const [strikeForm, setStrikeForm] = useState<HTMLFormElement | null>(null)
  const [send, setSend] = useState<Record<number, string>>({})
  /** Those of each squadron to be flown into ships, and the height they come in at. */
  const [sendSpecial, setSendSpecial] = useState<Record<number, string>>({})
  const [approach, setApproach] = useState<'high' | 'low'>('high')
  const [caps, setCaps] = useState<Record<string, string>>({})
  /** The carrier or airfield whose squadrons are shown, and the order being written. */
  const [homeKey, setHomeKey] = useState<string>()
  const [orderTab, setOrderTab] = useState<OrderTab>()
  const homes = [...new Map(squadrons.map(squadron => [keyOf(squadron.home), squadron])).values()]
  const homeKeys = new Set(homes.map(squadron => keyOf(squadron.home)))
  const ours = flights.filter(flight => homeKeys.has(keyOf(flight.home)))
  const scouts = squadrons.filter(squadron => squadron.ready > 0 && !squadron.cannot && squadron.role !== 'fighter')
  const scout = scouts.find(squadron => squadron.id === searchSquadron) ?? scouts[0]
  // Aircraft held armed go with the next strike ordered, so they count as ready for one.
  const able = strikeSquadrons(squadrons.map(squadron => (squadron.held > 0 ? { ...squadron, ready: squadron.ready + squadron.held } : squadron)))
  // The aim moves with what is sent, so it is reckoned on what is typed; what can't reach is then left out.
  const typed = new Map(able.flatMap(squadron => {
    const count = Math.min(squadron.ready, Math.floor(Number(send[squadron.id] ?? 0)))
    return count > 0 ? [[squadron.id, count] as const] : []
  }))
  const mayBeSpecial = special?.standing === 'authorised'
  const typedSpecial = new Map(able.flatMap(squadron => {
    const count = mayBeSpecial && squadron.specialNmi !== undefined ? Math.min(squadron.ready - (typed.get(squadron.id) ?? 0), Math.floor(Number(sendSpecial[squadron.id] ?? 0))) : 0
    return count > 0 ? [[squadron.id, count] as const] : []
  }))
  const all = new Map(able.flatMap(squadron => {
    const count = (typed.get(squadron.id) ?? 0) + (typedSpecial.get(squadron.id) ?? 0)
    return count > 0 ? [[squadron.id, count] as const] : []
  }))
  const targets = strikeTargets(contacts, bases, side, at, time, sendPace(able, all, orders))
  const aimed = target && targets.find(each => each.key === target.key)
  // Special attack is flown only against ships.
  const atShips = !aimed || aimed.kind === 'contact' || target?.part === 'ships'
  // What can't reach the target is not sent: its row is disabled, and anything typed in it before is left out.
  const reaches = (squadron: SquadronView): boolean => !aimed || shortfall(squadron, aimed) <= 0
  const sending = new Map(able.flatMap(squadron => {
    const count = typed.get(squadron.id)
    return count && reaches(squadron) ? [[squadron.id, count] as const] : []
  }))
  const specialReaches = (squadron: SquadronView): boolean => !aimed || (squadron.specialNmi !== undefined && Math.round(aimed.nmi - squadron.specialNmi) <= 0)
  const sendingSpecial = new Map([...typedSpecial].filter(([id]) => atShips && specialReaches(able.find(squadron => squadron.id === id)!)))
  const ways = [...able, ...oneWay(able, sendingSpecial)]
  const reach = strikeReach(ways, new Map([...sending, ...[...sendingSpecial].map(([id, count]) => [-id, count] as const)]))
  const verdicts = new Map(targets.map(each => [each.key, judgeTarget(each, ways, reach)]))
  const verdict = aimed && verdicts.get(aimed.key)
  const escort = sendingSpecial.size > 0 ? specialLine(able, sending, sendingSpecial) : escortLine(able, sending, aimed)
  const holdFor = aimed?.kind === 'base' && target?.part !== 'ships' ? 'land' as const : 'ships' as const

  function chooseTarget(key: string, part?: BasePart): void {
    setTarget({ key, ...(part && { part }) })
    setPlotting(false)
  }

  function orderStrike(): void {
    if (!aimed) return
    // One flight from each ship: each carrier ranges and launches her own.
    const byHome = new Map<string, FlightPart[]>()
    for (const squadron of able) {
      const count = sending.get(squadron.id)
      const flown = sendingSpecial.get(squadron.id)
      const parts: FlightPart[] = [...(count ? [{ squadronId: squadron.id, count }] : []), ...(flown ? [{ squadronId: squadron.id, count: flown, special: true as const }] : [])]
      if (parts.length > 0) byHome.set(keyOf(squadron.home), [...(byHome.get(keyOf(squadron.home)) ?? []), ...parts])
    }
    for (const parts of byHome.values()) {
      const height = parts.some(part => part.special) ? { approach } : {}
      if (aimed.contactId !== undefined) onCommand({ type: 'OrderStrike', squadrons: parts, contactId: aimed.contactId, ...height })
      else if (aimed.baseId !== undefined) onCommand({ type: 'OrderBaseAttack', squadrons: parts, baseId: aimed.baseId, what: target?.part ?? 'airfield', ...height })
    }
    setSend({})
    setSendSpecial({})
  }

  /** Arms what is typed and holds it: for the target chosen if that is on land, else for ships. */
  function holdArmed(): void {
    const byHome = new Map<string, { squadronId: number; count: number }[]>()
    for (const squadron of able) {
      const count = typed.get(squadron.id)
      if (count) byHome.set(keyOf(squadron.home), [...(byHome.get(keyOf(squadron.home)) ?? []), { squadronId: squadron.id, count }])
    }
    for (const parts of byHome.values()) onCommand({ type: 'HoldStrike', squadrons: parts, load: holdFor })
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
  // Every order keeps its tab, disabled while no aircraft could go on it: what was there a minute ago is not gone.
  const idle = squadrons.filter(squadron => squadron.strength > 0)
  const busy = squadrons.every(squadron => squadron.cannot) ? cannot : 'No aircraft here is free: they are flying, being readied or held armed.'
  const whyNot: Record<OrderTab, string | undefined> = {
    search: scout ? undefined : idle.length > 0 && idle.every(squadron => squadron.role === 'fighter') ? 'Only fighters are based here.' : busy,
    strike: able.length > 0 ? undefined : busy,
    transfer: canTransfer(squadrons) ? undefined : idle.length > 0 && idle.every(squadron => squadron.role === 'floatplane') ? 'Floatplanes stay with their ships.' : busy,
  }
  const tab = orderTab !== undefined && !whyNot[orderTab] ? orderTab : ORDER_TABS.find(each => !whyNot[each]) ?? orderTab ?? 'search'
  // The one shown stays in sight, dim, where nothing here could carry it out; the others are only laid out.
  const laidOut = (each: OrderTab) => ({ className: whyNot[each] && each === tab ? 'air-order cannot' : 'air-order', inert: each !== tab || whyNot[each] !== undefined })
  return (
    <section className="air-operations" aria-label="Air operations">
      <h3>Air operations</h3>
      {homes.length > 1 && (
        <div className="air-homes" role="group" aria-label="Ships and airfields">
          <StaffToggle
            side={side}
            label="Staff runs all air operations"
            text="The staff flies all of them"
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
        <table className="air-squadrons air-roster">
          <thead>
            <tr><th scope="col">Squadron</th><th scope="col" className="number">Ready</th><th scope="col" className="number">Aloft</th><th scope="col" className="number">Strength</th></tr>
          </thead>
          <tbody>
            {its.map(squadron => (
              <tr key={squadron.id}>
                <td>
                  <span className="air-roster-name">{squadron.name}</span>
                  <span className="air-roster-sub" {...tip(`${squadron.aircraftName} (${ROLE_LABELS[squadron.role]}), radius ${formatNmi(squadron.radiusNmi)}`)}><span className="air-type"><RoleSymbol role={squadron.role} />{shortAircraft(squadron.aircraftName)}</span><span>{EXPERIENCE_LABELS[squadron.experience]} crews</span></span>
                </td>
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
        <h4>Flights</h4>
        {PATROL_FIELDS.map(field => (
          <label key={field.name} className="field air-cap" {...whyTip(field.label, !fighters && 'No fighters here.', staffed && 'The staff sets the fighter patrol while it runs air operations.')}>
            <span>{field.label}</span>
            <input
              type="number"
              min={field.least}
              max={field.most}
              disabled={!fighters || staffed}
              step={field.step}
              value={caps[`${key}:${field.name}`] ?? order?.[field.name] ?? 0}
              onChange={event => setCaps({ ...caps, [`${key}:${field.name}`]: event.target.value })}
              onBlur={() => {
                const typed = caps[`${key}:${field.name}`]
                if (typed !== undefined && typed.trim() !== '' && Number(typed) >= field.least) onCommand({ type: 'SetAirOrders', home: first.home, [field.name]: Math.min(field.most, Math.floor(Number(typed))) })
                const { [`${key}:${field.name}`]: _done, ...rest } = caps
                setCaps(rest)
              }}
              onKeyDown={event => {
                if (event.key === 'Enter') event.currentTarget.blur()
              }}
            />
          </label>
        ))}
        {special && onSpecial && <SpecialLine special={special} onSpecial={onSpecial} />}
        {taskForce?.flightOps && (
          <div className="air-wind">
            <Switch
              className="layer-switch"
              label="Turn into the wind for flight operations"
              text="Turn into the wind"
              title={`On, the task force turns into the wind while its carriers launch or land, steaming as fast as it needs to and its ships can, then takes up its route again. Off, it holds its course, and its carriers launch and land on the wind they have: slower, or not at all, with too little.`}
              page="air"
              guide="air-into-wind"
              mark={<span className="switch-track" aria-hidden><span className="switch-knob" /></span>}
              on={!taskForce.holdCourse}
              onChange={on => onCommand({ type: 'SetFlightOpsCourse', taskForceId: taskForce.id, course: on ? 'automatic' : 'hold' })}
            />
            {(() => {
              const line = windLine(taskForce)
              return line && <p className={line.held ? 'warning air-wind-line' : 'hint air-wind-line'}>{line.text}</p>
            })()}
          </div>
        )}
        {order?.next && <p className="hint air-deck-line">{deckLine(order.next, time)}</p>}
        {ours.length === 0 && <p className="hint air-flights-none">Nothing is flying or being readied.</p>}
        <ul className="air-flights">
          {flightLines(ours, time).map(line => (
            <li key={line.key}>
              <span>{line.text}{line.when && <span className="air-when">{line.when}</span>}</span>
              {line.watchable && onWatch && <button type="button" aria-pressed={line.ids.includes(watching ?? -1)} onClick={() => onWatch(line.ids[0]!)}>Watch</button>}
              {line.verb && <button type="button" onClick={() => line.ids.forEach(flightId => onCommand({ type: 'CancelFlight', flightId }))}>{line.verb}</button>}
            </li>
          ))}
        </ul>
      </div>

        <div className="air-orders">
          <h4>Orders</h4>
          <div className="air-order-tabs" role="tablist" aria-label="Orders">
            {ORDER_TABS.map(each => <button key={each} type="button" role="tab" aria-selected={each === tab} disabled={whyNot[each] !== undefined} {...whyTip(ORDER_LABELS[each], whyNot[each])} onClick={() => setOrderTab(each)}>{ORDER_LABELS[each]}</button>)}
          </div>
          {/* All of them are laid out at once, one over another, so the box is as large as the largest and never changes. */}
          <div className="air-order-stack">
            <div {...laidOut('search')}>
            <form
              className="panel-form"
              aria-label="Order search"
              onSubmit={event => {
                event.preventDefault()
                if (scout) onCommand({ type: 'OrderSearch', squadronId: scout.id, aircraft: Math.floor(Number(search.aircraft)), fromBearing: Number(search.from), toBearing: Number(search.to), rangeNmi: Number(search.range) })
              }}
            >
              <label className="field">
                <span>Squadron</span>
                <select value={scout?.id ?? ''} onChange={event => setSearchSquadron(Number(event.target.value))}>
                  {!scout && <option value="">None can go</option>}
                  {scouts.map(squadron => <option key={squadron.id} value={squadron.id}>{squadron.name} ({squadron.ready} {shortAircraft(squadron.aircraftName)})</option>)}
                </select>
              </label>
              <div className="conn-fields">
                <label className="field"><span>Aircraft</span><input type="number" min={1} max={scout?.ready ?? 1} step={1} required value={search.aircraft} onChange={event => setSearch({ ...search, aircraft: event.target.value })} /></label>
                <label className="field"><span>Range (nautical miles)</span><input type="number" min={10} max={Math.round((scout?.radiusNmi ?? 250) * 1.2)} step={10} required value={search.range} onChange={event => setSearch({ ...search, range: event.target.value })} /></label>
                <label className="field"><span>From bearing (degrees)</span><input type="number" min={0} max={360} step={1} required value={search.from} onChange={event => setSearch({ ...search, from: event.target.value })} /></label>
                <label className="field"><span>To bearing (degrees)</span><input type="number" min={0} max={360} step={1} required value={search.to} onChange={event => setSearch({ ...search, to: event.target.value })} /></label>
              </div>
              <p className="hint">Each aircraft flies its own leg out, across and back, clockwise from the first bearing to the second.{scout ? ` Its radius is ${formatNmi(scout.radiusNmi)}.` : ''}</p>
              <div className="panel-buttons"><button type="submit" className="primary">Order search</button></div>
            </form>
            </div>
            <div {...laidOut('strike')}>
            <form
              ref={setStrikeForm}
              className="panel-form strike-form"
              aria-label="Order strike"
              onSubmit={event => {
                event.preventDefault()
                orderStrike()
              }}
            >
              {/* The target: the same size chosen or not, so nothing below it moves. */}
              <div className={aimed ? 'strike-target' : 'strike-target none'} role="group" aria-label="Target">
                <TargetMark target={aimed} size={18} />
                {aimed ? (
                  <>
                    <span className="strike-target-what"><b>{aimed.kind === 'base' && target?.part ? `${aimed.name} ${PART_LABELS[target.part].toLowerCase()}` : aimed.name}</b>{aimed.what && ` · ${aimed.what}`}</span>
                    <span className="strike-target-where">{formatNmi(aimed.nmi)}, {formatBearing(aimed.bearing)}{aimed.moves ? ' at arrival' : ''}{aimed.kind === 'contact' ? ` · ${seenText(aimed)}` : ''}</span>
                  </>
                ) : (
                  <>
                    <span className="strike-target-what">No target chosen</span>
                    <span className="strike-target-where">A strike needs one.</span>
                  </>
                )}
                <button type="button" aria-expanded={plotting} onClick={() => setPlotting(!plotting)}>{aimed ? 'Change' : 'Choose target'}</button>
              </div>
              <div className="strike-squadrons">
                <table className="air-squadrons air-send">
                  <thead>
                    <tr><th scope="col">Squadron</th><th scope="col" className="number">Radius</th><th scope="col" className="number">To spare</th><th scope="col" className="number">Ready</th><th scope="col" className="number">Send</th>{special && <th scope="col" className="number">Kamikaze</th>}</tr>
                  </thead>
                  <tbody>
                    {able.map(squadron => {
                      const plain = aimed ? shortfall(squadron, aimed) : undefined
                      const plainly = squadron.strikes || squadron.role === 'fighter'
                      const cannot = !plainly || (plain !== undefined && plain > 0)
                      // With only aircraft to be flown into ships typed for it, the row gives how far those go.
                      const way = squadron.specialNmi !== undefined && typedSpecial.has(squadron.id) && !typed.has(squadron.id) ? squadron.specialNmi : squadron.radiusNmi
                      const short = aimed ? Math.round(aimed.nmi - way) : undefined
                      const isShort = short !== undefined && short > 0
                      const noSpecial = squadron.specialNmi === undefined ? `${typeCode(squadron)}s can't be flown so.` : !mayBeSpecial ? 'Kamikaze attacks have not been authorised.' : !atShips ? 'Kamikaze attacks are flown only against ships.' : !specialReaches(squadron) && 'The target is beyond them even one way.'
                      return (
                        <tr key={squadron.id} className={isShort ? 'short' : undefined}>
                          <td><span className="air-roster-name">{squadron.name}</span><span className="air-roster-sub" {...tip(`${squadron.aircraftName} (${ROLE_LABELS[squadron.role]})`)}><span className="air-type"><RoleSymbol role={squadron.role} />{shortAircraft(squadron.aircraftName)}</span></span></td>
                          <td className="number">{formatNmi(way)}</td>
                          <td className={isShort ? 'number shortfall' : 'number'}>{short === undefined ? '–' : isShort ? `${short} short` : formatNmi(-short)}</td>
                          <td className="number">{squadron.ready}</td>
                          <td className="number" {...whyTip(`Send from ${squadron.name}`, !plainly && `${typeCode(squadron)}s carry nothing for an ordinary strike.`, cannot && `${squadron.name}'s ${typeCode(squadron)}s fall ${plain} nmi short of the target.`)}><input type="number" aria-label={`Send from ${squadron.name}`} min={0} max={squadron.ready} step={1} disabled={cannot} value={cannot ? '' : send[squadron.id] ?? ''} onChange={event => setSend({ ...send, [squadron.id]: event.target.value })} /></td>
                          {special && <td className="number" {...whyTip(`Kamikaze from ${squadron.name}`, noSpecial)}><input type="number" aria-label={`Kamikaze from ${squadron.name}`} min={0} max={squadron.ready - (typed.get(squadron.id) ?? 0)} step={1} disabled={noSpecial !== false} value={noSpecial === false ? sendSpecial[squadron.id] ?? '' : ''} onChange={event => setSendSpecial({ ...sendSpecial, [squadron.id]: event.target.value })} /></td>}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              {special && (
                <div className={mayBeSpecial ? 'field air-special' : 'field air-special off'}>
                  <span>Kamikazes come in<span className="hint">They do not return; range is one way.</span></span>
                  <span role="group" aria-label="Kamikazes come in">
                    {(['high', 'low'] as const).map(each => <button key={each} type="button" aria-pressed={approach === each} disabled={!mayBeSpecial} {...whyTip(each === 'high' ? 'High' : 'Low', !mayBeSpecial && 'Kamikaze attacks have not been authorised.')} onClick={() => setApproach(each)}>{each === 'high' ? 'High' : 'Low'}</button>)}
                  </span>
                </div>
              )}
              <p className={`strike-escort ${escort.tone}`}><i />{escort.text}</p>
              <div className="panel-buttons">
                <button type="button" onClick={() => setSend(Object.fromEntries([...fillSend(able, aimed)].map(([id, count]) => [id, String(count)])))}>Fill with all ready</button>
                <button type="button" disabled={typed.size === 0} onClick={holdArmed} {...whyTip(`Arms them for ${holdFor === 'land' ? 'a target on land' : 'ships'} and holds them below. The next strike ordered takes them first, about half an hour sooner; a carrier hit with them aboard burns the worse, and a change of load takes half as long again as arming.`, typed.size === 0 && 'Put a number in "Send" for at least one squadron.')}>Hold armed</button>
                <button type="submit" className="primary" disabled={!aimed || sending.size + sendingSpecial.size === 0 || !verdict?.ok} {...whyTip('Order strike', !aimed && 'Choose a target first.', sending.size + sendingSpecial.size === 0 && 'Put a number in "Send" for at least one squadron.', verdict && !verdict.ok && verdict.why)}>Order strike</button>
              </div>
            </form>
            {plotting && tab === 'strike' && reach && (
              <TargetPlot
                forceName={name}
                at={at}
                targets={targets}
                verdicts={verdicts}
                reach={reach}
                able={ways}
                chosen={target}
                anchor={strikeForm}
                onChoose={chooseTarget}
                onClose={() => setPlotting(false)}
              />
            )}
            </div>
          <div {...laidOut('transfer')}><AirTransfer squadrons={squadrons} bases={bases} side={side} at={at} onCommand={onCommand} /></div>
          </div>
        </div>
    </section>
  )
}
