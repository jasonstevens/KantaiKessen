import { useState } from 'react'
import type { MessageKind } from '../../sim/detect/messages.ts'
import type { MessageView } from '../../sim/view.ts'
import { formatDuration } from '../format.ts'
import { LOST_AFTER_SECONDS } from '../../sim/detect/contacts.ts'
import { useHints } from './hints.ts'
import type { ManualPageId } from './manual/pages.ts'

/**
 * A staff officer's note: a line in the game's own voice the first time a kind of thing happens, in any war, with
 * the Field Manual page that says more (`doc/help.md`). Once ever per note, kept in the browser; none while hints
 * are off. One per line, in name order.
 */
export interface StaffNote {
  /** The kinds of message that bring it. */
  kinds: readonly MessageKind[]
  text: string
  page: ManualPageId
}

export const STAFF_NOTES = {
  battle: { kinds: ['battleBegins'], text: 'Our ships are fighting on their own now. Battle orders are on the task force\'s card; take a ship\'s conn to fight her yourself.', page: 'battle' },
  contactLost: { kinds: ['contactLost'], text: `We've lost sight of them. The contact stays where it was last seen, ${formatDuration(LOST_AFTER_SECONDS)} ago, but the enemy hasn't stopped.`, page: 'detection' },
  contactSighted: { kinds: ['contactSighted'], text: 'First reports are rough, sir. Types and numbers firm up as we close.', page: 'detection' },
  decision: { kinds: ['decisionNeeded'], text: "Damage control waits for your word until time runs out, then follows the officer's advice.", page: 'damage' },
  outOfFuel: { kinds: ['outOfFuel'], text: "A force has the fuel of its thirstiest ship, and can't make way while a dry ship is with it and not in tow. Leave her with an escort to wait for oil, or tow her, and the rest sail on.", page: 'fuel' },
  rendezvous: { kinds: ['rendezvous'], text: 'Forces that meet an oiler sail on together at fuelling speed until they are fuelled, then take up their orders again. No ship fuels at sea in a gale.', page: 'fuel' },
  shipDisabled: { kinds: ['shipDisabled'], text: "A ship lies disabled. Take her in tow if the enemy will let us, stand by her while her people fight for her, sink her before he finds her, or leave her. Sinking her takes time and torpedoes, and she may not sink. Leave it to us, and we'll judge it.", page: 'damage' },
  shipRunningDry: { kinds: ['shipRunningDry'], text: "A ship about to run dry needn't stop the force: slow down so a big ship can fuel her, tow her, or leave her with an escort to wait for oil. Leave it to us, and we'll leave her.", page: 'fuel' },
  shortOfFuel: { kinds: ['shortOfFuel'], text: "This force hasn't the fuel to get there at its speed. Slow it, or meet an oiler: Meet for oil is on its Orders, with the speed that would do it.", page: 'fuel' },
  raid: { kinds: ['airRaidDetected'], text: 'A raid seen in time meets our whole fighter patrol; one that arrives unseen meets only part of it.', page: 'air' },
  staffOrder: { kinds: ['staffOrder'], text: 'The staff acts on what you have left to it. Give one of its forces a route and that force is yours again.', page: 'staff' },
  storesLow: { kinds: ['storesLow'], text: 'Bases run on oil and supplies brought in by convoy, and every ship that fuels there draws the oil down.', page: 'supply' },
  strikeMissed: { kinds: ['strikeMissed'], text: 'Strikes fly to where the enemy should be by the time they arrive. Fresher reports make for better strikes.', page: 'air' },
} as const satisfies Record<string, StaffNote>

export type StaffNoteId = keyof typeof STAFF_NOTES

/** A note brought by a message, until dismissed. */
export interface ShownNote {
  id: StaffNoteId
  /** The message that brought it, which it follows in the log. */
  messageId: number
}

const NOTES_KEY = 'kantai-kessen.notes'
const NOTE_IDS = Object.keys(STAFF_NOTES) as StaffNoteId[]

function readSeen(): Set<string> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(NOTES_KEY) ?? '[]')
    return new Set(Array.isArray(stored) ? stored.filter(id => typeof id === 'string') : [])
  } catch {
    return new Set()
  }
}

function writeSeen(seen: ReadonlySet<string>): void {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify([...seen]))
  } catch {
    // A browser that keeps nothing shows each note once a visit.
  }
}

/** Has every note show again the next time its kind of thing happens. */
export function resetStaffNotes(): void {
  try {
    localStorage.removeItem(NOTES_KEY)
  } catch {
    // Nothing kept, nothing to clear.
  }
}

/**
 * The notes brought by the messages that have come in since the log was first shown: a note not seen before, for a
 * kind of message that has just arrived, while hints are on. Messages already there when a war is loaded bring none.
 */
export function useStaffNotes(messages: readonly MessageView[], war: number): { notes: readonly ShownNote[]; dismiss: (id: StaffNoteId) => void } {
  const hints = useHints()
  const latest = messages.at(-1)?.id ?? 0
  const [readTo, setReadTo] = useState(latest)
  const [notes, setNotes] = useState<readonly ShownNote[]>([])
  // Another war has its own messages: the last one's notes go, and what this one has been told already is not news.
  const [known, setKnown] = useState(war)
  if (war !== known) {
    setKnown(war)
    setReadTo(latest)
    setNotes([])
    return { notes: [], dismiss: () => undefined }
  }

  // Worked out as the messages change, during render: a war loaded or begun again starts the count afresh.
  if (latest !== readTo) {
    setReadTo(latest)
    if (latest > readTo && hints) {
      const seen = readSeen()
      const added: ShownNote[] = []
      for (const message of messages) {
        if (message.id <= readTo) continue
        const id = NOTE_IDS.find(each => !seen.has(each) && (STAFF_NOTES[each].kinds as readonly MessageKind[]).includes(message.kind))
        if (!id) continue
        seen.add(id)
        added.push({ id, messageId: message.id })
      }
      if (added.length > 0) {
        writeSeen(seen)
        setNotes([...notes, ...added])
      }
    }
  }

  return { notes: hints ? notes : [], dismiss: id => setNotes(notes.filter(note => note.id !== id)) }
}
