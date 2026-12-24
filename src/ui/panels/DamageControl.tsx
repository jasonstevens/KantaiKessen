import { Fragment } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { DecisionKind } from '../../sim/state.ts'
import type { CompartmentView, ShipDetail, ShipView, SystemView } from '../../sim/view.ts'
import { recordOf } from '../chart/ships/sprite.ts'
import { formatDuration } from '../format.ts'
import type { PanelTile } from './PanelFrame.tsx'
import { shipTitle } from './ShipList.tsx'
import { tip } from '../help/tip.ts'

interface DamageControlProps {
  ship: ShipView
  detail: ShipDetail
  /** The larger view: wide, over the chart, with every space named. */
  large?: boolean
  /** Opens the larger view from the panel, and shuts it from itself. */
  onLarge: (large: boolean) => void
  time: number
  /** Whether the player has the conn, and so the captain's decisions. */
  conned: boolean
  onDecide: (decisionId: number, accept: boolean) => void
}

/** One per line, in name order. */
const COMPARTMENT_LABELS: Record<CompartmentView['kind'], string> = {
  boilerRoom: 'Boiler room',
  engineRoom: 'Engine room',
  fuel: 'Fuel',
  hangar: 'Hangar',
  magazine: 'Magazine',
  quarters: 'Quarters',
  steering: 'Steering gear',
  stores: 'Stores',
  void: 'Void',
}

/** One per line, in name order. */
const DECISION_BUTTONS: Record<DecisionKind, string> = {
  abandonShip: 'Abandon ship',
  counterFlood: 'Counter-flood',
  floodMagazine: 'Flood the magazine',
  jettisonTorpedoes: 'Jettison torpedoes',
  salvageParty: 'Take off all but a salvage party',
}

/** The groups the systems are shown in, in the order steam and power flow. One per line. */
const SYSTEM_GROUPS: { label: string; kinds: SystemView['kind'][] }[] = [
  { label: 'Steam', kinds: ['boiler'] },
  { label: 'Engines', kinds: ['turbine'] },
  { label: 'Power', kinds: ['generator', 'dieselGenerator'] },
  { label: 'Pumps and fire main', kinds: ['pump', 'fireMain'] },
  { label: 'Steering', kinds: ['steering'] },
  { label: 'Fire control', kinds: ['bridge', 'director', 'radar'] },
  { label: 'Armament', kinds: ['turret', 'magazine', 'torpedoMount'] },
  { label: 'Aviation', kinds: ['aviationFuel'] },
]

/** A space's kind in a few letters, for the larger view. One per line, in name order. */
const COMPARTMENT_SHORT: Record<CompartmentView['kind'], string> = {
  boilerRoom: 'Boiler',
  engineRoom: 'Engine',
  fuel: 'Fuel',
  hangar: 'Hangar',
  magazine: 'Mag',
  quarters: '',
  steering: 'Steer',
  stores: '',
  void: '',
}

const STATE_LABELS: Record<SystemView['state'], string> = { destroyed: 'destroyed', out: 'out of action', working: 'working' }
const TASK_LABELS = { fire: 'Fighting fire', flood: 'Stopping flooding', idle: 'Standing by' }
/** One per line, in name order. */
const SIDE_LABELS: Record<CompartmentView['side'], string> = {
  centre: 'centre',
  centrePort: 'to port of the centreline bulkhead',
  centreStarboard: 'to starboard of the centreline bulkhead',
  port: 'port',
  starboard: 'starboard',
}

function describeCompartment(compartment: CompartmentView): string {
  const where = `Section ${compartment.section + 1}, ${compartment.level === 'deck' ? 'above the waterline' : SIDE_LABELS[compartment.side]}: ${COMPARTMENT_LABELS[compartment.kind].toLowerCase()}`
  const state = [
    compartment.flood > 0.02 ? `${Math.round(compartment.flood * 100)}% flooded` : '',
    compartment.breached ? 'open to the sea' : '',
    compartment.riddled ? 'holed above the waterline' : '',
    compartment.deliberate ? 'flooded on purpose' : '',
    compartment.fire > 0.05 ? (compartment.fire > 0.6 ? 'burning fiercely' : 'on fire') : '',
  ].filter(Boolean)
  return state.length > 0 ? `${where}. ${state.join(', ')}.` : `${where}. Intact.`
}

/** The plan's own space: a hundred units from stern to bow, and so many from the centreline to her side. */
const HALF = 9

interface PlanRow {
  label: string
  pick: (compartment: CompartmentView) => boolean
}

interface HullPlanProps {
  ship: ShipView
  detail: ShipDetail
  rows: PlanRow[]
  /** Draw her main turrets, and a carrier's flight deck, over the spaces. */
  topside?: boolean
  /** Name each space's kind in it, where there is room. */
  named?: boolean
  label: string
}

/**
 * Her spaces inside her outline from above, bow to the right as her picture has her, port uppermost. The outline is
 * her class's own waterline, drawn broader than life so each space is large enough to read.
 */
function HullPlan({ ship, detail, rows, topside, named, label }: HullPlanProps) {
  const hull = recordOf({ classId: ship.classId, type: ship.type, lengthM: ship.lengthM, beamM: ship.beamM, outline: ship.outline }).hull
  const widest = Math.max(...hull.map(point => point[1]))
  const side = hull.map(([along, wide]) => [along, (wide / widest) * HALF] as const)
  const path = `M${side.map(([along, wide]) => `${along.toFixed(2)} ${(-wide).toFixed(2)}`).join('L')}L${side.toReversed().map(([along, wide]) => `${along.toFixed(2)} ${wide.toFixed(2)}`).join('L')}Z`
  const long = 100 / detail.sections
  const nameSize = Math.min(1.9, long * 0.26)
  /** Whether her side at a space is far enough out for its name to be read there. */
  const hasRoom = (x: number, y: number, name: string): boolean => {
    const reach = (name.length * nameSize * 0.6) / 2
    return [x - reach, x + reach].every(at => {
      const next = side.findIndex(([along], index) => index > 0 && Math.min(along, side[index - 1]![0]) <= at && at <= Math.max(along, side[index - 1]![0]))
      const [a, b] = [side[next - 1], side[next]]
      return a !== undefined && b !== undefined && a[1] + ((b[1] - a[1]) * (at - a[0])) / (b[0] - a[0] || 1) >= Math.abs(y) + nameSize / 2
    })
  }
  const clip = `hull-${ship.id}-${rows.length}-${topside ? 'deck' : 'hold'}`
  return (
    <svg className={named ? 'dc-plan named' : 'dc-plan'} viewBox={`-1 ${-HALF - 3.4} 102 ${2 * HALF + 4.4}`} role="group" aria-label={label}>
      <defs>
        <clipPath id={clip}><path d={path} /></clipPath>
      </defs>
      {Array.from({ length: detail.sections }, (_, section) => (
        <text key={section} className="dc-number" x={100 - (section + 0.5) * long} y={-HALF - 1}>{section + 1}</text>
      ))}
      <path className="dc-hull" d={path} />
      <g clipPath={`url(#${clip})`}>
        {rows.flatMap((row, index) => detail.compartments.filter(row.pick).map(compartment => {
          // The two halves of a space with a centreline bulkhead share its cell, port above.
          const halved = compartment.side === 'centrePort' || compartment.side === 'centreStarboard'
          const deep = (2 * HALF) / rows.length / (halved ? 2 : 1)
          const x = 100 - (compartment.section + 1) * long
          const y = -HALF + ((index + (compartment.side === 'centreStarboard' ? 0.5 : 0)) * 2 * HALF) / rows.length
          const text = describeCompartment(compartment)
          return (
            <g key={`${index}:${compartment.section}:${compartment.side}`} role="img" aria-label={text}>
              <title>{text}</title>
              <rect className={`dc-cell dc-${compartment.kind}${compartment.deliberate ? ' dc-deliberate' : ''}`} x={x} y={y} width={long} height={deep} />
              {compartment.flood > 0.02 && <rect className="dc-water" x={x} y={y + deep * (1 - compartment.flood)} width={long} height={deep * compartment.flood} />}
              {compartment.fire > 0.05 && <rect className="dc-flame" x={x} y={y} width={long} height={deep} opacity={0.4 + 0.6 * compartment.fire} />}
              {compartment.breached && <rect className="dc-breached" x={x + 0.3} y={y + 0.3} width={long - 0.6} height={deep - 0.6} />}
              {compartment.riddled && !compartment.breached && <rect className="dc-breached dc-riddled" x={x + 0.3} y={y + 0.3} width={long - 0.6} height={deep - 0.6} />}
              {named && long >= 5 && (deep >= 4 || halved) && hasRoom(x + long / 2, y + deep / 2, COMPARTMENT_SHORT[compartment.kind]) && <text className="dc-kind" fontSize={nameSize} x={x + long / 2} y={y + deep / 2}>{COMPARTMENT_SHORT[compartment.kind]}</text>}
            </g>
          )
        }))}
        {topside && ship.outline.deck && <rect className="dc-topside" x={50 - ship.outline.deck.length * 50} y={-HALF * ship.outline.deck.width} width={ship.outline.deck.length * 100} height={2 * HALF * ship.outline.deck.width} />}
        {topside && ship.outline.turrets.map((turret, index) => {
          const x = 100 - turret.station * 100
          const y = turret.side * HALF * 0.5
          const forward = turret.station < 0.5 ? 1 : -1
          return (
            <g key={index} className="dc-topside">
              <circle cx={x} cy={y} r={2.2} />
              <path d={`M${x} ${y}h${forward * 4.2}`} />
            </g>
          )
        })}
      </g>
      <path className="dc-hull-line" d={path} />
    </svg>
  )
}

/** What the captain must decide, or what the damage control officer has advised her own captain. */
export function Decisions({ detail, time, conned, onDecide }: Pick<DamageControlProps, 'detail' | 'time' | 'conned' | 'onDecide'>) {
  if (detail.decisions.length === 0) return null
  return (
    <div className="dc-decisions">
      {detail.decisions.map(decision => (
        <div key={decision.id} className="dc-decision">
          <h4>
            {conned ? "Captain's decision" : "The damage control officer's recommendation"}
            {conned && <span className="hint">{formatDuration(Math.max(0, decision.deadline - time))} to decide</span>}
          </h4>
          <p>{decision.reason}.</p>
          {conned ? (
            <div className="panel-buttons">
              <button type="button" onClick={() => onDecide(decision.id, false)}>Not now</button>
              <button type="button" className="primary" onClick={() => onDecide(decision.id, true)}>{DECISION_BUTTONS[decision.kind]}</button>
            </div>
          ) : (
            <p className="hint">Her captain is deciding.</p>
          )}
        </div>
      ))}
    </div>
  )
}

/** What the losses have taken with them, in the order steam, power and what power drives. */
function consequences(detail: ShipDetail): string[] {
  const { condition } = detail
  const lines: string[] = []
  if (condition.steam === 0) lines.push('No steam: the engines and turbo-generators have stopped.')
  else if (condition.steam < 1) lines.push(`Steam from ${Math.round(condition.steam * 100)}% of the boilers.`)
  if (condition.steam > 0 && condition.engines < 1) lines.push(condition.engines === 0 ? 'No engine can turn.' : `${Math.round(condition.engines * 100)}% of the engines can turn.`)
  if (condition.power === 0) lines.push('No power: turrets, pumps, the fire main and the steering gear are dead.')
  else if (condition.power < 1) lines.push('On the emergency diesels: pumps and guns at a third of their power.')
  if (condition.power > 0 && !condition.steering) lines.push('Steering gear out: steering by the engines.')
  if (condition.power > 0 && !condition.fireMain) lines.push('No fire main pressure: fires are fought by hand.')
  if (condition.directors === 0) lines.push('No director: turrets are in local control.')
  return lines
}

/** Her systems by what they do: a block for each, numbered, green while it works, amber out of action, red destroyed. */
function Systems({ detail }: { detail: ShipDetail }) {
  const lost = consequences(detail)
  return (
    <>
      {lost.map(line => <p key={line} className="warning">{line}</p>)}
      <div className="dc-systems">
        {SYSTEM_GROUPS.map(group => {
          const systems = detail.systems.filter(system => group.kinds.includes(system.kind))
          if (systems.length === 0) return null
          return (
            <div key={group.label} className="dc-group">
              <span className="dc-group-label">{group.label}</span>
              <ul>
                {systems.map((system, index) => {
                  const text = `${system.name}: ${STATE_LABELS[system.state]} (section ${system.section + 1})`
                  return <li key={system.name} className={`dc-system dc-${system.state}`} {...tip(text)} aria-label={text}>{index + 1}</li>
                })}
              </ul>
            </div>
          )
        })}
      </div>
    </>
  )
}

function Parties({ detail }: { detail: ShipDetail }) {
  if (detail.parties.length === 0) return <p className="hint">None left aboard.</p>
  if (detail.parties.every(party => party.task === 'idle' && party.strength >= 0.95)) {
    return <p className="hint">{detail.parties.length} {detail.parties.length === 1 ? 'party' : 'parties'} standing by. Nothing to fight.</p>
  }
  return (
    <dl className="dc-parties">
      {detail.parties.map((party, index) => (
        <div key={index}>
          <dt>Party {index + 1}</dt>
          <dd>{TASK_LABELS[party.task]}{party.task !== 'idle' && party.section >= 0 ? `, section ${party.section + 1}` : ''}{party.strength < 0.95 ? `, at ${Math.round(party.strength * 100)}% strength` : ''}</dd>
        </div>
      ))}
    </dl>
  )
}

function Log({ detail }: { detail: ShipDetail }) {
  if (detail.log.length === 0) return <p className="hint">Nothing has happened to her.</p>
  return (
    <ol className="dc-log">
      {detail.log.toReversed().map((entry, index) => <li key={index}><time>{formatTime(entry.time).split(', ')[1] ?? formatTime(entry.time)}</time> {entry.text}</li>)}
    </ol>
  )
}

const LEGEND = (
  <p className="dc-legend">
    <span><i className="dc-key water" />Water</span>
    <span><i className="dc-key fire" />Fire</span>
    <span><i className="dc-key open" />Open to the sea</span>
    <span><i className="dc-key riddled" />Holed above the water</span>
  </p>
)

/** The figures whose note is a second statement, set off from the first by a comma in the panel's list. */
const COMMA_BEFORE_NOTE = new Set(['Hits', 'Hull', 'Petrol system'])

const PETROL_LABELS = { inUse: 'In use', purged: 'Purged', secured: 'Secured' }

/** The state of her hull's strength in a few words. */
function hullState({ hull }: ShipDetail): string {
  const ends = hull.bowLost && hull.sternLost ? 'Bow and stern lost' : hull.bowLost ? 'Bow lost' : hull.sternLost ? 'Stern lost' : ''
  if (!hull.strained) return ends || 'Sound'
  return ends ? `${ends}, strained` : 'Strained'
}

/** What is wrong with her as a whole. Each is always there, so that none moves the rest when it changes. */
function assessment(detail: ShipDetail): PanelTile[] {
  return [
    { label: 'Hull', value: hullState(detail), ...(detail.hull.strained && { note: 'she may break in a sea or at speed' }) },
    ...(detail.hasPetrol ? [{ label: 'Petrol system', value: detail.petrol?.spent ? 'Burnt out' : detail.petrol ? PETROL_LABELS[detail.petrol.state] : 'Sound', ...(detail.petrol?.vapour && { note: 'petrol vapour in the ship' }) }] : []),
    { label: 'Fire-fighting water', value: `${Math.round(detail.fireWaterTons).toLocaleString('en-GB')} tons`, note: 'put into her' },
    { label: 'Aboard', value: detail.abandoned ? 'No one' : detail.salvageParty ? 'Salvage party' : 'Her company' },
  ]
}

/** Her state in figures: the first three for the panel, all of them for the larger view. */
function figures(detail: ShipDetail): PanelTile[] {
  const buoyancy = Math.max(0, Math.round((1 - detail.floodTons / detail.reserveTons) * 100))
  return [
    { label: 'List', value: Math.abs(detail.list) < 0.5 ? 'None' : `${Math.abs(detail.list).toFixed(0)}° to ${detail.list > 0 ? 'starboard' : 'port'}` },
    { label: 'Trim', value: Math.abs(detail.trimM) < 0.1 ? 'Level' : `${Math.abs(detail.trimM).toFixed(1)} m`, ...(Math.abs(detail.trimM) >= 0.1 && { note: `by the ${detail.trimM > 0 ? 'bow' : 'stern'}` }) },
    { label: 'Buoyancy', value: `${buoyancy}%`, note: 'in reserve' },
    { label: 'Water aboard', value: `${Math.round(detail.floodTons).toLocaleString('en-GB')} tons` },
    { label: 'Hits', value: `${detail.shellHits} shell`, note: `${detail.bombHits} bomb, ${detail.torpedoHits} torpedo` },
    { label: 'Casualties', value: detail.crewLost.toLocaleString('en-GB'), note: `of ${detail.crew.toLocaleString('en-GB')}` },
    { label: 'Best speed', value: `${Math.round(detail.condition.maxSpeedKnots)} knots` },
  ]
}

function Tiles({ tiles }: { tiles: PanelTile[] }) {
  return (
    <dl className={`panel-tiles dc-tiles-${tiles.length}`}>
      {tiles.map(tile => (
        <div key={tile.label} className="panel-tile">
          <dt>{tile.label}</dt>
          <dd>{tile.value}</dd>
          {tile.note !== undefined && <dd className="panel-tile-note">{tile.note}</dd>}
        </div>
      ))}
    </dl>
  )
}

/**
 * A ship's damage and the fight against it: her spaces inside her outline, stability, systems, parties and what
 * happened. In the panel it is one column; the larger view is a sheet over the chart with every space named.
 */
export function DamageControl({ ship, detail, time, conned, onDecide, large, onLarge }: DamageControlProps) {
  const hold: PlanRow[] = detail.wide
    ? [
        { label: 'Port', pick: compartment => compartment.level === 'hold' && compartment.side === 'port' },
        { label: 'Centre', pick: compartment => compartment.level === 'hold' && compartment.side !== 'port' && compartment.side !== 'starboard' },
        { label: 'Starboard', pick: compartment => compartment.level === 'hold' && compartment.side === 'starboard' },
      ]
    : [{ label: 'Below the waterline', pick: compartment => compartment.level === 'hold' }]
  const deck: PlanRow[] = [{ label: 'Above the waterline', pick: compartment => compartment.level === 'deck' }]
  const all = figures(detail)
  const whole = assessment(detail)
  const below = detail.wide ? 'Below the waterline: port above, starboard below' : 'Below the waterline'
  const plans = (
    <>
      <p className="dc-plan-label">Above the waterline{large ? ': one space to a section, her main turrets drawn over them' : ''}</p>
      <HullPlan ship={ship} detail={detail} rows={deck} topside label="Above the waterline" {...(large && { named: true })} />
      <p className="dc-plan-label">{below}</p>
      <HullPlan ship={ship} detail={detail} rows={hold} label="Below the waterline" {...(large && { named: true })} />
    </>
  )
  if (large) {
    return (
      <section className="sheet dc-large" aria-label="Damage control, larger view">
        <header>
          <h3>Damage control: {shipTitle(ship)}</h3>
          <button type="button" onClick={() => onLarge(false)}>Close</button>
        </header>
        <Tiles tiles={all} />
        <Tiles tiles={whole} />
        {detail.abandoned && <p className="warning">Abandoned: no one is fighting the damage.</p>}
        <div className="dc-columns">
          <div className="dc-spaces">
            <h4>Compartments <span className="hint">Sections are numbered from the bow, at the right.</span></h4>
            {plans}
            {LEGEND}
          </div>
          <div className="dc-told">
            <h4>As it happened</h4>
            <Log detail={detail} />
          </div>
          <div className="dc-side">
            <h4>Steam, power and systems</h4>
            <Systems detail={detail} />
            <h4>Repair parties</h4>
            <Parties detail={detail} />
          </div>
        </div>
        <Decisions detail={detail} time={time} conned={conned} onDecide={onDecide} />
      </section>
    )
  }
  return (
    <section className="damage-control" aria-label="Damage control">
      {detail.abandoned && <p className="warning">Abandoned: no one is fighting the damage.</p>}
      <Tiles tiles={all.slice(0, 3)} />
      <h3>Compartments</h3>
      {plans}
      <div className="dc-under">
        {LEGEND}
        <button type="button" onClick={() => onLarge(true)}>Larger view</button>
      </div>
      <dl>
        {[...all.slice(3), ...whole].map(tile => (
          <Fragment key={tile.label}>
            <dt>{tile.label}</dt>
            <dd>{tile.value}{tile.note !== undefined && <>{COMMA_BEFORE_NOTE.has(tile.label) ? ', ' : ' '}{tile.note}</>}</dd>
          </Fragment>
        ))}
      </dl>
      <h3>Steam, power and systems</h3>
      <Systems detail={detail} />
      <h3>Repair parties</h3>
      <Parties detail={detail} />
      <h3>As it happened</h3>
      <Log detail={detail} />
    </section>
  )
}
