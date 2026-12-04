import { formatTime, zoneOffsetHours } from '../../sim/core/clock.ts'
import type { ContactView } from '../../sim/view.ts'
import { formatBearing, formatDuration, formatPosition } from '../format.ts'
import { LEVEL_LABELS, describeEstimate } from '../intel/describe.ts'
import { SHIP_TYPE_LABELS } from '../labels.ts'
import { ShipTypeSymbol } from '../symbols/ShipTypeSymbol.tsx'

interface ContactPanelProps {
  contact: ContactView
  time: number
}

/** What is known of one enemy task force. */
export function ContactPanel({ contact, time }: ContactPanelProps) {
  const zone = zoneOffsetHours(contact.position.lon)
  return (
    <aside className="panel" aria-label="Contact">
      <h2>Contact {contact.id}</h2>
      <dl>
        <dt>Strength</dt>
        <dd>{describeEstimate(contact.estimate)}</dd>
        <dt>Known</dt>
        <dd>{LEVEL_LABELS[contact.level]}</dd>
        <dt>Found by</dt>
        <dd>{contact.by === 'radar' ? 'Radar' : 'Lookouts'}</dd>
        <dt>Last seen</dt>
        <dd>{contact.held ? 'In contact now' : `${formatDuration(time - contact.lastSeen)} ago`}</dd>
        <dt>Reported at</dt>
        <dd>{formatPosition(contact.position)}</dd>
        <dt>Local time</dt>
        <dd>{formatTime(contact.lastSeen, zone)}</dd>
        <dt>Course</dt>
        <dd>{contact.heading === undefined ? 'Not known' : (contact.speedKnots ?? 0) > 0 ? formatBearing(contact.heading) : 'Stopped'}</dd>
        <dt>Speed</dt>
        <dd>{contact.speedKnots === undefined ? 'Not known' : `${Math.round(contact.speedKnots)} knots`}</dd>
        <dt>First seen</dt>
        <dd>{formatTime(contact.firstSeen)} GMT</dd>
      </dl>
      {contact.ships && (
        <ul className="contact-ships">
          {contact.ships.map(ship => (
            <li key={ship.name} className="ship">
              <span className="ship-name"><ShipTypeSymbol type={ship.type} scale={0.55} /> {ship.name}</span>
              <span className="ship-class">{ship.className} class {SHIP_TYPE_LABELS[ship.type].one.toLowerCase()}</span>
            </li>
          ))}
        </ul>
      )}
      {!contact.held && <p className="hint">The position is where it was last reported; it will have moved since.</p>}
    </aside>
  )
}
