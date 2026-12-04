import { formatTime } from '../../sim/core/clock.ts'
import type { DecisionKind } from '../../sim/state.ts'
import type { CompartmentView, ShipDetail, SystemView } from '../../sim/view.ts'
import { formatDuration } from '../format.ts'

interface DamageControlProps {
  detail: ShipDetail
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

const STATE_LABELS: Record<SystemView['state'], string> = { destroyed: 'destroyed', out: 'out of action', working: 'working' }
const TASK_LABELS = { fire: 'Fighting fire', flood: 'Stopping flooding', idle: 'Standing by' }
const SIDE_LABELS = { centre: 'centre', port: 'port', starboard: 'starboard' }

function describeCompartment(compartment: CompartmentView): string {
  const where = `Section ${compartment.section + 1}, ${compartment.level === 'deck' ? 'above the waterline' : SIDE_LABELS[compartment.side]}: ${COMPARTMENT_LABELS[compartment.kind].toLowerCase()}`
  const state = [
    compartment.flood > 0.02 ? `${Math.round(compartment.flood * 100)}% flooded` : '',
    compartment.breached ? 'open to the sea' : '',
    compartment.deliberate ? 'flooded on purpose' : '',
    compartment.fire > 0.05 ? (compartment.fire > 0.6 ? 'burning fiercely' : 'on fire') : '',
  ].filter(Boolean)
  return state.length > 0 ? `${where}. ${state.join(', ')}.` : `${where}. Intact.`
}

function Cell({ compartment }: { compartment: CompartmentView | undefined }) {
  if (!compartment) return <span className="dc-cell dc-none" />
  const label = describeCompartment(compartment)
  return (
    <span className={`dc-cell dc-${compartment.kind}${compartment.fire > 0.05 ? ' dc-fire' : ''}${compartment.breached ? ' dc-breached' : ''}${compartment.deliberate ? ' dc-deliberate' : ''}`} title={label} role="img" aria-label={label}>
      <span className="dc-water" style={{ height: `${Math.round(compartment.flood * 100)}%` }} />
      {compartment.fire > 0.05 && <span className="dc-flame" style={{ opacity: 0.35 + 0.65 * compartment.fire }} />}
    </span>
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

/** A ship's damage and the fight against it: compartments, stability, systems, parties, decisions and the log. */
export function DamageControl({ detail, time, conned, onDecide }: DamageControlProps) {
  const rows: { label: string; pick: (compartment: CompartmentView) => boolean }[] = [
    { label: 'Above the waterline', pick: compartment => compartment.level === 'deck' },
    ...(detail.wide
      ? [
          { label: 'Port', pick: (compartment: CompartmentView) => compartment.level === 'hold' && compartment.side === 'port' },
          { label: 'Centre', pick: (compartment: CompartmentView) => compartment.level === 'hold' && compartment.side === 'centre' },
          { label: 'Starboard', pick: (compartment: CompartmentView) => compartment.level === 'hold' && compartment.side === 'starboard' },
        ]
      : [{ label: 'Below the waterline', pick: (compartment: CompartmentView) => compartment.level === 'hold' }]),
  ]
  const sections = Array.from({ length: detail.sections }, (_, section) => section)
  const buoyancy = Math.max(0, Math.round((1 - detail.floodTons / detail.reserveTons) * 100))
  const lost = consequences(detail)
  return (
    <section className="damage-control" aria-label="Damage control">
      <h3>Damage control</h3>
      {detail.abandoned && <p className="warning">Abandoned: no one is fighting the damage.</p>}
      <div className="dc-ship" style={{ gridTemplateColumns: `auto repeat(${detail.sections}, minmax(0, 1fr))` }}>
        <span className="dc-end">Bow</span>
        {sections.map(section => <span key={section} className="dc-number">{section + 1}</span>)}
        {rows.map(row => (
          <div key={row.label} className="dc-row">
            <span className="dc-label">{row.label}</span>
            {sections.map(section => <Cell key={section} compartment={detail.compartments.find(compartment => compartment.section === section && row.pick(compartment))} />)}
          </div>
        ))}
      </div>
      <p className="hint">Blue is water, orange is fire, a red edge is a space open to the sea. Point at a space for what it is.</p>
      <dl>
        <dt>List</dt>
        <dd>{Math.abs(detail.list) < 0.5 ? 'None' : `${Math.abs(detail.list).toFixed(0)}° to ${detail.list > 0 ? 'starboard' : 'port'}`}</dd>
        <dt>Trim</dt>
        <dd>{Math.abs(detail.trimM) < 0.1 ? 'Level' : `${Math.abs(detail.trimM).toFixed(1)} m by the ${detail.trimM > 0 ? 'bow' : 'stern'}`}</dd>
        <dt>Water aboard</dt>
        <dd>{Math.round(detail.floodTons).toLocaleString('en-GB')} tons</dd>
        <dt>Reserve buoyancy</dt>
        <dd>{buoyancy}% left</dd>
        <dt>Hits</dt>
        <dd>{detail.shellHits} shell, {detail.torpedoHits} torpedo</dd>
        <dt>Casualties</dt>
        <dd>{detail.crewLost.toLocaleString('en-GB')} of {detail.crew.toLocaleString('en-GB')}</dd>
        <dt>Best speed</dt>
        <dd>{Math.round(detail.condition.maxSpeedKnots)} knots</dd>
      </dl>
      {detail.decisions.length > 0 && (
        <div className="dc-decisions">
          <h4>{conned ? "Captain's decisions" : "The damage control officer's recommendations"}</h4>
          {detail.decisions.map(decision => (
            <div key={decision.id} className="dc-decision">
              <p>{decision.reason}.</p>
              {conned ? (
                <div className="panel-buttons">
                  <button type="button" className="primary" onClick={() => onDecide(decision.id, true)}>{DECISION_BUTTONS[decision.kind]}</button>
                  <button type="button" onClick={() => onDecide(decision.id, false)}>Not now</button>
                  <span className="hint">The ship does it herself in {formatDuration(Math.max(0, decision.deadline - time))}.</span>
                </div>
              ) : (
                <p className="hint">Her captain is deciding.</p>
              )}
            </div>
          ))}
        </div>
      )}
      <h4>Steam, power and systems</h4>
      {lost.map(line => <p key={line} className="warning">{line}</p>)}
      <div className="dc-systems">
        {SYSTEM_GROUPS.map(group => {
          const systems = detail.systems.filter(system => group.kinds.includes(system.kind))
          if (systems.length === 0) return null
          return (
            <div key={group.label} className="dc-group">
              <span className="dc-group-label">{group.label}</span>
              <ul>
                {systems.map(system => <li key={system.name} className={`dc-system dc-${system.state}`} title={`${system.name}: ${STATE_LABELS[system.state]} (section ${system.section + 1})`}>{system.name}</li>)}
              </ul>
            </div>
          )
        })}
      </div>
      <h4>Repair parties</h4>
      {detail.parties.length === 0 ? <p className="hint">None left aboard.</p> : (
        <ul className="dc-parties">
          {detail.parties.map((party, index) => (
            <li key={index}>
              Party {index + 1}: {TASK_LABELS[party.task].toLowerCase()}{party.task !== 'idle' && party.section >= 0 ? ` in section ${party.section + 1}` : ''}{party.strength < 0.95 ? `, at ${Math.round(party.strength * 100)}% strength` : ''}
            </li>
          ))}
        </ul>
      )}
      {detail.log.length > 0 && (
        <>
          <h4>Log</h4>
          <ol className="dc-log">
            {detail.log.toReversed().map((entry, index) => <li key={index}><time>{formatTime(entry.time).split(', ')[1] ?? formatTime(entry.time)}</time> {entry.text}</li>)}
          </ol>
        </>
      )}
    </section>
  )
}
