import { formatTime, zoneOffsetHours } from '../../sim/core/clock.ts'
import type { ContactView } from '../../sim/view.ts'
import { formatBearing, formatDuration, formatPosition } from '../format.ts'
import { LEVEL_LABELS, describeEstimate } from '../intel/describe.ts'
import { classAndType } from '../labels.ts'
import { ShipTypeSymbol } from '../symbols/ShipTypeSymbol.tsx'
import { PanelFrame } from './PanelFrame.tsx'

interface ContactPanelProps {
  contact: ContactView
  time: number
  onClose: () => void
}

/** What found a contact. One per line, in name order. */
const FOUND_BY: Record<ContactView['by'], string> = {
  aircraft: 'Aircraft',
  radar: 'Radar',
  sound: 'Hydrophones',
  visual: 'Lookouts',
}

/** What is known of one enemy task force. */
export function ContactPanel({ contact, time, onClose }: ContactPanelProps) {
  const zone = zoneOffsetHours(contact.position.lon)
  return (
    <PanelFrame
      help="detection"
      label="Contact"
      title={`Contact ${contact.id}`}
      sub={`${LEVEL_LABELS[contact.level]} · ${contact.held ? 'in contact now' : `last seen ${formatDuration(time - contact.lastSeen)} ago`}`}
      tiles={[
        { label: 'Strength', value: contact.estimate.types ? contact.estimate.count : `About ${contact.estimate.count}`, note: contact.estimate.count === 1 ? 'ship' : 'ships' },
        { label: 'Course', value: contact.heading === undefined ? 'Not known' : (contact.speedKnots ?? 0) > 0 ? formatBearing(contact.heading) : 'Stopped' },
        { label: 'Speed', value: contact.speedKnots === undefined ? 'Not known' : `${Math.round(contact.speedKnots)} knots` },
      ]}
      onClose={onClose}
    >
      <dl>
        <dt>Strength</dt>
        <dd>{describeEstimate(contact.estimate)}</dd>
        <dt>Found by</dt>
        <dd>{FOUND_BY[contact.by]}</dd>
        <dt>Reported at</dt>
        <dd>{formatPosition(contact.position)}</dd>
        <dt>Local time</dt>
        <dd>{formatTime(contact.lastSeen, zone)}</dd>
        <dt>First seen</dt>
        <dd>{formatTime(contact.firstSeen)} GMT</dd>
      </dl>
      {contact.ships && <h3>Ships identified</h3>}
      {contact.ships && (
        <ul className="contact-ships">
          {contact.ships.map(ship => (
            <li key={ship.name} className="ship">
              <span className="ship-name"><ShipTypeSymbol type={ship.type} scale={0.55} /> {ship.name}</span>
              <span className="ship-class">{classAndType(ship.className, ship.type)}</span>
            </li>
          ))}
        </ul>
      )}
      {!contact.held && <p className="hint">The position is where it was last reported; it will have moved since.</p>}
    </PanelFrame>
  )
}
