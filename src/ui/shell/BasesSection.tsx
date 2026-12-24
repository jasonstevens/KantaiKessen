import { useState } from 'react'
import type { BaseView, SquadronView } from '../../sim/view.ts'
import { BASE_KEYS, type BaseKey, baseRow, baseWords, rowsFor } from './ownBases.ts'

interface BasesSectionProps {
  /** The side's bases: all of them, or those a search finds. */
  bases: readonly BaseView[]
  squadrons: readonly SquadronView[]
  /** The list is being searched: the section opens on what is found, whatever key is pressed. */
  searching: boolean
  selectedBaseId: string | undefined
  onBase: (id: string) => void
}

/** Every base of the side's in one list, to compare: what each holds, and keys for those running short, with troops or with transports. */
export function BasesSection({ bases, squadrons, searching, selectedBaseId, onBase }: BasesSectionProps) {
  const [opened, setOpened] = useState(false)
  const [key, setKey] = useState<BaseKey>('all')
  const open = opened || searching
  const rows = open ? bases.map(base => baseRow(base, squadrons)) : []
  return (
    <details open={open} aria-label="Bases" className={searching ? 'forces-bases' : 'forces-bases held'}>
      <summary onClick={event => {
        event.preventDefault()
        if (!searching) setOpened(!opened)
      }}>Bases <span className="count">{bases.length}</span></summary>
      {open && (
        <>
          {!searching && (
            <div className="bases-keys" role="group" aria-label="Show">
              {BASE_KEYS.map(each => <button key={each.id} type="button" aria-pressed={each.id === key} onClick={() => setKey(each.id)}>{each.label} <b>{rows.filter(each.shows).length}</b></button>)}
            </div>
          )}
          <ul>
            {rowsFor(searching ? 'all' : key, rows).map(row => {
              const words = baseWords(row)
              return (
                <li key={row.id}>
                  <button type="button" aria-pressed={row.id === selectedBaseId} onClick={() => onBase(row.id)}>
                    <span className="forces-name">{row.name}</span>
                    <span className="forces-note forces-air">
                      {words.length === 0 && 'Nothing there'}
                      {words.map(({ text, low }, index) => <span key={text}>{index > 0 && ' · '}<span className={low ? 'forces-air-role low' : 'forces-air-role'}>{text}</span></span>)}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </details>
  )
}
