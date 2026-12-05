import { useEffect, useRef, useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { MessageView } from '../../sim/view.ts'
import { GROUP_LABELS, GROUP_OF, MESSAGE_GROUPS, type MessageGroup, WEIGHT_OF, describeMessage } from '../intel/describe.ts'

interface MessageLogProps {
  messages: readonly MessageView[]
  /** A message was chosen: the chart goes to its place, and to what it speaks of. */
  onMessage: (message: MessageView) => void
}

/** The groups the strip counts on their own; the rest are counted together. */
const STRIP_GROUPS: readonly MessageGroup[] = ['damage', 'air', 'contacts']

/** A message's day and its time of day, GMT. */
function dayAndTime(message: MessageView): [string, string] {
  const [day = '', time = ''] = formatTime(message.time).split(', ')
  return [day, time]
}

function Line({ message, withDay, onMessage }: { message: MessageView; withDay?: boolean; onMessage: (message: MessageView) => void }) {
  const [day, time] = dayAndTime(message)
  return (
    <button type="button" className={`log-line ${WEIGHT_OF[message.kind]}${message.staff ? ' staff' : ''}`} disabled={!message.position} onClick={() => onMessage(message)}>
      <i className="log-mark" />
      <time>{withDay ? `${day}, ${time}` : time}</time>
      <span>{describeMessage(message)}</span>
    </button>
  )
}

/**
 * What the side has been told. A strip under the chart has the latest message and how many are unread, by group;
 * "All messages" lifts the whole log over the chart, by day, the latest at the foot.
 */
export function MessageLog({ messages, onMessage }: MessageLogProps) {
  const [group, setGroup] = useState<MessageGroup | 'all'>('all')
  const [open, setOpen] = useState(false)
  const latest = messages.at(-1)
  // Messages up to this one have been seen: those there when the log was first shown, and all of them each time it is opened or shut.
  const [readTo, setReadTo] = useState(() => latest?.id ?? 0)
  const list = useRef<HTMLDivElement>(null)
  const shown = group === 'all' ? messages : messages.filter(message => GROUP_OF[message.kind] === group)
  const unread = open ? [] : messages.filter(message => message.id > readTo)
  const lastShown = shown.at(-1)?.id

  // A new message is scrolled into sight.
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [lastShown, open, group])

  function show(next: boolean, narrowed: MessageGroup | 'all'): void {
    setReadTo(latest?.id ?? 0)
    setGroup(narrowed)
    setOpen(next)
  }

  const counted = (groups: readonly MessageGroup[]): number => unread.filter(message => groups.includes(GROUP_OF[message.kind])).length
  const others = unread.length - counted(STRIP_GROUPS)

  return (
    <section className="log" aria-label="Messages">
      {open && (
        <div className="log-drawer" ref={list}>
          <div className="log-groups" role="group" aria-label="Show">
            <button type="button" aria-pressed={group === 'all'} onClick={() => setGroup('all')}>All <b>{messages.length}</b></button>
            {MESSAGE_GROUPS.map(value => (
              <button key={value} type="button" aria-pressed={group === value} onClick={() => setGroup(value)}>
                {GROUP_LABELS[value]} <b>{messages.filter(message => GROUP_OF[message.kind] === value).length}</b>
              </button>
            ))}
          </div>
          <ol className="log-list">
            {shown.length === 0 && <li className="hint">Nothing yet.</li>}
            {shown.map((message, index) => {
              const [its] = dayAndTime(message)
              const before = shown[index - 1]
              const heading = before && dayAndTime(before)[0] === its ? undefined : its
              return (
                <li key={message.id}>
                  {heading && <h3 className="log-day">{heading}</h3>}
                  <Line message={message} onMessage={onMessage} />
                </li>
              )
            })}
          </ol>
        </div>
      )}
      <div className="log-strip">
        {latest ? <Line message={latest} withDay onMessage={onMessage} /> : <span className="hint">Nothing yet.</span>}
        {STRIP_GROUPS.map(value => (
          <button key={value} type="button" className={value === 'damage' && counted([value]) > 0 ? 'log-count hot' : 'log-count'} title={`Unread: ${GROUP_LABELS[value]}`} onClick={() => show(true, value)}>
            {GROUP_LABELS[value]} <b>{counted([value])}</b>
          </button>
        ))}
        <button type="button" className="log-count" title="Unread: the rest" onClick={() => show(true, 'all')}>Other <b>{others}</b></button>
        <button type="button" aria-expanded={open} onClick={() => show(!open, 'all')}>All messages</button>
      </div>
    </section>
  )
}
