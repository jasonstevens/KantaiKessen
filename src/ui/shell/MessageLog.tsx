import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { DiaryView } from '../../sim/diaryView.ts'
import type { MessageView, SideView } from '../../sim/view.ts'
import { StaffMark } from '../symbols/StaffMark.tsx'
import { GROUP_LABELS, GROUP_OF, MESSAGE_GROUPS, type MessageGroup, WEIGHT_OF, describeMessage } from '../intel/describe.ts'
import { wholeDiary } from '../intel/report.ts'
import { WarDiary } from './WarDiary.tsx'
import { tip, whyTip } from '../help/tip.ts'
import { useHelp } from '../help/HelpContext.tsx'
import { STAFF_NOTES, type ShownNote, type StaffNoteId } from '../help/staffNotes.ts'

interface MessageLogProps {
  messages: readonly MessageView[]
  /** The player's side, whose staff mark a message of the staff's forces carries. */
  side: Side
  /** A message was chosen: the chart goes to its place, and to what it speaks of. */
  onMessage: (message: MessageView) => void
  /** Staff officer's notes brought by messages, until dismissed. */
  notes?: readonly ShownNote[]
  onDismissNote?: (id: StaffNoteId) => void
  /** The clock has not run since this war was begun or loaded: the strip says so, and how to start it. */
  notStarted?: boolean
  /** What else has asked for the log, and which part of it: each time the count goes up, the log is opened. */
  asked?: { times: number; for: 'all' | 'diary' }
  /** The war diary: how many entries it has and the latest, which come with the view, and all of it as last fetched. */
  diary: SideView['diary']
  fetched: readonly DiaryView[]
  onAskDiary: () => void
  /** An entry of the diary was chosen: its report, its ship or its place is opened. */
  onEntry: (entry: DiaryView) => void
}

const NOT_ASKED = { times: 0, for: 'all' } as const

/** A staff officer's note: its line, "Read more" for its page, and a way to put it away. */
function NoteLine({ note, side, onDismiss }: { note: ShownNote; side: Side; onDismiss: ((id: StaffNoteId) => void) | undefined }) {
  const { openManual } = useHelp()
  const entry = STAFF_NOTES[note.id]
  return (
    <div className="log-note" role="note" aria-label="Staff note">
      <StaffMark side={side} size={16} decorative />
      <span {...tip('Staff note', { line: entry.text, page: entry.page })}>{entry.text}</span>
      <button type="button" className="link" onClick={() => openManual(entry.page)}>Read more</button>
      <button type="button" className="alert-icon" aria-label="Dismiss note" {...tip('Dismiss')} onClick={() => onDismiss?.(note.id)}>
        <svg viewBox="0 0 24 24" width="10" height="10" aria-hidden>
          <path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  )
}

/** The groups the strip counts on their own; the rest are counted together. */
const STRIP_GROUPS: readonly MessageGroup[] = ['damage', 'air', 'contacts']

/** A message's day and its time of day, GMT. */
function dayAndTime(message: MessageView): [string, string] {
  const [day = '', time = ''] = formatTime(message.time).split(', ')
  return [day, time]
}

function Line({ message, side, withDay, onMessage }: { message: MessageView; side: Side; withDay?: boolean; onMessage: (message: MessageView) => void }) {
  const [day, time] = dayAndTime(message)
  return (
    <button type="button" className={`log-line ${WEIGHT_OF[message.kind]}${message.staff ? ' staff' : ''}`} disabled={!message.position} {...whyTip('No place on the chart', !message.position && 'This message has no place to go to.')} onClick={() => onMessage(message)}>
      <i className="log-mark" />
      <time>{withDay ? `${day}, ${time}` : time}</time>
      <span>{describeMessage(message)}</span>
      {message.staff && <StaffMark side={side} size={16} />}
    </button>
  )
}

/**
 * What the side has been told. A strip under the chart has the latest message and how many are unread, by group;
 * "All messages" lifts the whole log over the chart, by day, the latest at the foot.
 */
export function MessageLog({ messages, side, onMessage, notes = [], onDismissNote, notStarted = false, asked = NOT_ASKED, diary, fetched, onAskDiary, onEntry }: MessageLogProps) {
  const [group, setGroup] = useState<MessageGroup | 'all' | 'diary'>('all')
  const [open, setOpen] = useState(false)
  const latest = messages.at(-1)
  // Messages up to this one have been seen: those there when the log was first shown, and all of them each time it is opened or shut.
  const [readTo, setReadTo] = useState(() => latest?.id ?? 0)
  const list = useRef<HTMLDivElement>(null)
  const shown = group === 'all' || group === 'diary' ? messages : messages.filter(message => GROUP_OF[message.kind] === group)
  const unread = open ? [] : messages.filter(message => message.id > readTo)
  const inDiary = open && group === 'diary'
  const lastShown = inDiary ? diary.latest.at(-1)?.id : shown.at(-1)?.id
  const whole = useMemo(() => (inDiary ? wholeDiary(fetched, diary.latest, diary.total) : undefined), [inDiary, fetched, diary])
  // Asked for as it is opened, and again if more has been written since than the view carries.
  const missing = inDiary && whole === undefined
  useEffect(() => {
    if (missing) onAskDiary()
  }, [missing, onAskDiary])

  // A new message is scrolled into sight.
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [lastShown, open, group, missing])

  const [answered, setAnswered] = useState(asked.times)
  if (asked.times !== answered) {
    setAnswered(asked.times)
    show(true, asked.for)
  }

  // An entry that opens a report gives the sheet the log's room.
  const latestEntry = useRef(onEntry)
  useEffect(() => {
    latestEntry.current = onEntry
  })
  const choose = useCallback((entry: DiaryView) => {
    if (entry.report) setOpen(false)
    latestEntry.current(entry)
  }, [])

  function show(next: boolean, narrowed: MessageGroup | 'all' | 'diary'): void {
    setReadTo(latest?.id ?? 0)
    setGroup(narrowed)
    setOpen(next)
  }

  const counted = (groups: readonly MessageGroup[]): number => unread.filter(message => groups.includes(GROUP_OF[message.kind])).length
  const others = unread.length - counted(STRIP_GROUPS)

  return (
    <section className="log" aria-label="Messages">
      {open && (
        <div className="log-drawer">
          <header className="log-head">
            <h2>Messages</h2>
          <div className="log-groups" role="group" aria-label="Show">
            <button type="button" className="log-diary-key" aria-pressed={group === 'diary'} {...tip('War diary', { line: 'Kept for the whole war: ships lost and crippled, bases taken and lost, landings, and the report of each action. The other lists hold the latest 200 messages.' })} onClick={() => setGroup('diary')}>War diary <b>{diary.total.toLocaleString('en-GB')}</b></button>
            <button type="button" aria-pressed={group === 'all'} onClick={() => setGroup('all')}>All <b>{messages.length}</b></button>
            {MESSAGE_GROUPS.map(value => (
              <button key={value} type="button" aria-pressed={group === value} onClick={() => setGroup(value)}>
                {GROUP_LABELS[value]} <b>{messages.filter(message => GROUP_OF[message.kind] === value).length}</b>
              </button>
            ))}
          </div>
            <button type="button" className="panel-close" aria-label="Close messages" {...tip("Close")} onClick={() => show(false, 'all')}>
              <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden>
                <path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </button>
          </header>
          <div className="log-scroll" ref={list}>
          <ol className="log-list">
            {inDiary && <WarDiary entries={whole ?? diary.latest} settled={whole ? whole.length - diary.latest.length : 0} onEntry={choose} />}
            {!inDiary && shown.length === 0 && <li className="hint">Nothing yet.</li>}
            {!inDiary && shown.map((message, index) => {
              const [its] = dayAndTime(message)
              const before = shown[index - 1]
              const heading = before && dayAndTime(before)[0] === its ? undefined : its
              return (
                <li key={message.id}>
                  {heading && <h3 className="log-day">{heading}</h3>}
                  <Line message={message} side={side} onMessage={onMessage} />
                  {notes.filter(note => note.messageId === message.id).map(note => <NoteLine key={note.id} note={note} side={side} onDismiss={onDismissNote} />)}
                </li>
              )
            })}
          </ol>
          </div>
        </div>
      )}
      <div className="log-strip">
        {notStarted ? (
          <div className="log-note" role="note" aria-label="The clock is stopped">
            <span>The clock is stopped. Choose a speed in the top bar, or press Space, to start it.</span>
          </div>
        ) : notes.length > 0 ? (
          <NoteLine note={notes.at(-1)!} side={side} onDismiss={onDismissNote} />
        ) : latest ? (
          <Line message={latest} side={side} withDay onMessage={onMessage} />
        ) : (
          <span className="hint">Nothing yet.</span>
        )}
        {STRIP_GROUPS.filter(value => counted([value]) > 0).map(value => (
          <button key={value} type="button" className={value === 'damage' ? 'log-count hot' : 'log-count'} onClick={() => show(true, value)}>
            {GROUP_LABELS[value]} <b>{counted([value])}</b> unread
          </button>
        ))}
        {others > 0 && <button type="button" className="log-count" onClick={() => show(true, 'all')}>Other <b>{others}</b> unread</button>}
        <button type="button" aria-expanded={open} onClick={() => show(!open, 'all')}>All messages</button>
      </div>
    </section>
  )
}
