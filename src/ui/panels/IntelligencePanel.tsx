import { formatTime } from '../../sim/core/clock.ts'
import type { ContactView, LostShip } from '../../sim/view.ts'
import { SHIP_PREFIXES, SHIP_TYPE_LABELS } from '../labels.ts'
import { contactAge } from '../chart/draw.ts'
import { LEVEL_LABELS, describeContact } from '../intel/describe.ts'

interface IntelligencePanelProps {
  contacts: readonly ContactView[]
  /** The side's own ships lost. */
  lost: readonly LostShip[]
  time: number
  onContact: (id: number) => void
  onClose: () => void
}

/** Every contact the side holds, the latest seen first. */
export function IntelligencePanel({ contacts, lost, time, onContact, onClose }: IntelligencePanelProps) {
  return (
    <aside className="panel" aria-label="Intelligence">
      <h2>Intelligence</h2>
      {contacts.length === 0 && <p className="hint">No contacts. The enemy is shown only where your ships and bases have seen it.</p>}
      <ul className="contact-list">
        {contacts.map(contact => (
          <li key={contact.id}>
            <button type="button" className="contact-line" onClick={() => onContact(contact.id)}>
              <span className="contact-name">Contact {contact.id}</span>
              <span className="contact-age">{contact.held ? 'In contact' : `${contactAge(time - contact.lastSeen)} ago`}</span>
              <span className="contact-what">{describeContact(contact)}</span>
              <span className="contact-level">{LEVEL_LABELS[contact.level]}</span>
            </button>
          </li>
        ))}
      </ul>
      {lost.length > 0 && (
        <>
          <h3>Ships lost</h3>
          <ul className="lost-list">
            {lost.map(ship => (
              <li key={ship.id}>
                <span className="ship-name">{`${SHIP_PREFIXES[ship.navy]} ${ship.name}`.trim()}</span>
                <span className="ship-class">{SHIP_TYPE_LABELS[ship.type].one}. {ship.how}, {formatTime(ship.time).split(',')[0]}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <button type="button" onClick={onClose}>Close</button>
    </aside>
  )
}
