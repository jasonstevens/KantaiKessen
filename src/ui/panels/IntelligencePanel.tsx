import { formatTime } from '../../sim/core/clock.ts'
import type { ContactView, LostShip } from '../../sim/view.ts'
import { SHIP_PREFIXES, SHIP_TYPE_LABELS } from '../labels.ts'
import { contactAge } from '../chart/draw.ts'
import { LEVEL_LABELS, describeContact } from '../intel/describe.ts'
import type { EnemyFleetView } from '../../sim/staffView.ts'
import { EnemyFleet } from './EnemyFleet.tsx'
import { PanelFrame } from './PanelFrame.tsx'
import { Flag, SIDE_FLAGS } from '../symbols/Flag.tsx'
import type { Side } from '../../sim/unit/taskForce.ts'

interface IntelligencePanelProps {
  /** The enemy's side, whose flag the panel flies. */
  enemy: Side
  contacts: readonly ContactView[]
  /** The enemy's fleet as the staff believes it. */
  fleet: EnemyFleetView
  /** The side's own ships lost. */
  lost: readonly LostShip[]
  time: number
  onContact: (id: number) => void
  onJudge: (claimId: number, believed: boolean) => void
  /** Why no aircraft can be sent to look into a base, if none can. */
  whyNoLook: (baseId: string) => string | undefined
  onLook: (baseId: string) => void
  onClose: () => void
}

/** Every contact the side holds, the latest seen first. */
export function IntelligencePanel({ enemy, contacts, fleet, lost, time, onContact, onJudge, whyNoLook, onLook, onClose }: IntelligencePanelProps) {
  return (
    <PanelFrame
      help="intelligence"
      label="Intelligence"
      title="Intelligence"
      mark={<Flag name={SIDE_FLAGS[enemy]} height={18} />}
      tiles={[
        { label: 'Contacts', value: contacts.length },
        { label: 'In contact', value: contacts.filter(contact => contact.held).length },
        { label: 'Ships lost', value: lost.length },
      ]}
      onClose={onClose}
    >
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
      <EnemyFleet fleet={fleet} time={time} onJudge={onJudge} whyNoLook={whyNoLook} onLook={onLook} />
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
    </PanelFrame>
  )
}
