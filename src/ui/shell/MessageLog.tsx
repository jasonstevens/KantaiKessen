import { useEffect, useRef, useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { MessageView } from '../../sim/view.ts'
import { GROUP_LABELS, GROUP_OF, MESSAGE_GROUPS, type MessageGroup, describeMessage } from '../intel/describe.ts'

interface MessageLogProps {
  messages: readonly MessageView[]
  /** A message was chosen: the chart goes to its place, and to what it speaks of. */
  onMessage: (message: MessageView) => void
}

/** What the side has been told, the latest at the foot. */
export function MessageLog({ messages, onMessage }: MessageLogProps) {
  const [group, setGroup] = useState<MessageGroup | 'all'>('all')
  const [open, setOpen] = useState(true)
  const list = useRef<HTMLOListElement>(null)
  const shown = group === 'all' ? messages : messages.filter(message => GROUP_OF[message.kind] === group)
  const latest = shown.at(-1)?.id

  // A new message is scrolled into sight.
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [latest, open])

  return (
    <section className="log" aria-label="Messages">
      <header className="log-head">
        <h2>Messages</h2>
        <label>
          <span>Show</span>
          <select value={group} onChange={event => setGroup(event.target.value as MessageGroup | 'all')}>
            <option value="all">All</option>
            {MESSAGE_GROUPS.map(value => <option key={value} value={value}>{GROUP_LABELS[value]}</option>)}
          </select>
        </label>
        <span className="spacer" />
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'}</button>
      </header>
      {open && (
        <ol className="log-list" ref={list}>
          {shown.length === 0 && <li className="hint">Nothing yet.</li>}
          {shown.map(message => (
            <li key={message.id}>
              <button type="button" className="log-line" disabled={!message.position} onClick={() => onMessage(message)}>
                <time>{formatTime(message.time)}</time>
                <span>{describeMessage(message)}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
