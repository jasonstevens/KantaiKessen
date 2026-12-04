import type { ContactView } from '../../sim/view.ts'
import { contactAge } from '../chart/draw.ts'
import { LEVEL_LABELS, describeContact } from '../intel/describe.ts'

interface IntelligencePanelProps {
  contacts: readonly ContactView[]
  time: number
  onContact: (id: number) => void
  onClose: () => void
}

/** Every contact the side holds, the latest seen first. */
export function IntelligencePanel({ contacts, time, onContact, onClose }: IntelligencePanelProps) {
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
      <button type="button" onClick={onClose}>Close</button>
    </aside>
  )
}
