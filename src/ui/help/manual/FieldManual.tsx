import { useEffect, useRef, useState } from 'react'
import { GLOSSARY, type GlossaryId } from '../glossary.ts'
import { showMe } from '../showMe.ts'
import { isKey } from '../keys.ts'
import { KeysTable } from '../KeysTable.tsx'
import { MANUAL_CONTENT, type ManualShowMe } from './content.tsx'
import { Credits } from './Credits.tsx'
import { GROUP_LABELS, MANUAL_GROUPS, MANUAL_PAGES, MANUAL_PAGE_IDS, type ManualPageEntry, type ManualPageId } from './pages.ts'

/** The manual's own pages of every game word, every key and the game's credits, after the others in its index. */
export type ManualPlace = ManualPageId | 'credits' | 'glossary' | 'keys'

const REFERENCE_TITLES = {
  credits: 'Credits',
  glossary: 'Glossary',
  keys: 'Keys',
} as const
const REFERENCE_PLACES = ['glossary', 'keys', 'credits'] as const

interface FieldManualProps {
  place: ManualPlace
  onPlace: (place: ManualPlace) => void
  /** Folded to a tab while a control it pointed to is shown. */
  folded: boolean
  onFold: (folded: boolean) => void
  onClose: () => void
}

const GLOSSARY_IDS = (Object.keys(GLOSSARY) as GlossaryId[]).toSorted((a, b) => GLOSSARY[a].term.localeCompare(GLOSSARY[b].term))

function matches(query: string, ...texts: readonly (string | undefined)[]): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const haystack = texts.join(' ').toLowerCase()
  return words.every(word => haystack.includes(word))
}

/**
 * The Field Manual: the game's reference, one short page a system, opened by "?" or F1, by the "?" on a panel, or
 * from the top bar. It stands over the chart without stopping the clock or blocking the game, and folds to a tab
 * when one of its pages shows a control on screen (`doc/help.md`).
 */
export function FieldManual({ place, onPlace, folded, onFold, onClose }: FieldManualProps) {
  const [query, setQuery] = useState('')
  /** The control last asked for that isn't on screen, on the page it was asked for from. */
  const [missing, setMissing] = useState<{ place: ManualPlace; item: ManualShowMe }>()
  const body = useRef<HTMLDivElement>(null)
  const window_ = useRef<HTMLElement>(null)

  useEffect(() => {
    body.current?.scrollTo({ top: 0 })
  }, [place])

  useEffect(() => {
    if (!folded) window_.current?.focus()
  }, [folded])

  if (folded) {
    const title = place === 'credits' || place === 'glossary' || place === 'keys' ? REFERENCE_TITLES[place] : MANUAL_PAGES[place].title
    return (
      <div className="manual-tab" role="region" aria-label="Field Manual, folded">
        <button type="button" className="link" onClick={() => onFold(false)}>Field Manual · {title}</button>
        <button type="button" className="panel-close" aria-label="Close the Field Manual" onClick={onClose}>
          <svg viewBox="0 0 24 24" width="10" height="10" aria-hidden>
            <path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    )
  }

  const pages = MANUAL_PAGE_IDS.filter(id => !query || matches(query, MANUAL_PAGES[id].title, MANUAL_PAGES[id].summary, ...((MANUAL_PAGES[id] as ManualPageEntry).keywords ?? [])))
  const terms = GLOSSARY_IDS.filter(id => query && matches(query, GLOSSARY[id].term, GLOSSARY[id].definition))

  function show(item: ManualShowMe): void {
    if (showMe(item.guide)) {
      setMissing(undefined)
      onFold(true)
    } else setMissing({ place, item })
  }

  return (
    <section
      ref={window_}
      className="manual"
      role="dialog"
      aria-modal="false"
      aria-label="Field Manual"
      tabIndex={-1}
      onKeyDown={event => {
        if (!isKey('close', event.nativeEvent)) return
        event.stopPropagation()
        if (query) setQuery('')
        else onClose()
      }}
    >
      <header className="manual-head">
        <h2>Field Manual</h2>
        <input type="search" className="manual-search" placeholder="Search" aria-label="Search the Field Manual" value={query} onChange={event => setQuery(event.target.value)} />
        <button type="button" className="panel-close" aria-label="Close the Field Manual" onClick={onClose}>
          <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden>
            <path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </button>
      </header>
      <div className="manual-columns">
        <nav className="manual-index" aria-label="Pages">
          {MANUAL_GROUPS.map(group => {
            const inGroup = pages.filter(id => MANUAL_PAGES[id].group === group)
            if (inGroup.length === 0) return null
            return (
              <div key={group}>
                <h3>{GROUP_LABELS[group]}</h3>
                {inGroup.map(id => (
                  <button key={id} type="button" className={MANUAL_CONTENT[id] ? 'manual-entry' : 'manual-entry to-come'} aria-current={place === id ? 'page' : undefined} onClick={() => onPlace(id)}>
                    {MANUAL_PAGES[id].title}
                  </button>
                ))}
              </div>
            )
          })}
          {terms.length > 0 && (
            <div>
              <h3>Words</h3>
              {terms.map(id => <button key={id} type="button" className="manual-entry" onClick={() => onPlace('glossary')}>{GLOSSARY[id].term}</button>)}
            </div>
          )}
          {!query && (
            <div>
              <h3>Reference</h3>
              {REFERENCE_PLACES.map(each => (
                <button key={each} type="button" className="manual-entry" aria-current={place === each ? 'page' : undefined} onClick={() => onPlace(each)}>{REFERENCE_TITLES[each]}</button>
              ))}
            </div>
          )}
          {query && pages.length === 0 && terms.length === 0 && <p className="hint">Nothing in the manual for “{query}”.</p>}
        </nav>
        <div ref={body} className="manual-page">
          {place === 'credits' ? <Credits /> : place === 'glossary' ? <Glossary /> : place === 'keys' ? <Keys /> : <Page id={place} missing={missing?.place === place ? missing.item : undefined} onShow={show} onPlace={onPlace} />}
        </div>
      </div>
    </section>
  )
}

function Page({ id, missing, onShow, onPlace }: { id: ManualPageId; missing: ManualShowMe | undefined; onShow: (item: ManualShowMe) => void; onPlace: (place: ManualPlace) => void }) {
  const entry = MANUAL_PAGES[id]
  const content = MANUAL_CONTENT[id]
  return (
    <article>
      <p className="manual-group">{GROUP_LABELS[entry.group]}</p>
      <h2>{entry.title}</h2>
      <p className="manual-summary">{entry.summary}</p>
      {!content && <p className="hint">This page is still to be written.</p>}
      {content && (
        <>
          <div className="manual-points">{content.points()}</div>
          {content.diagrams && <div className="manual-diagrams">{content.diagrams()}</div>}
          {content.numbers && (
            <section>
              <h3>Figures</h3>
              <dl className="manual-numbers">
                {content.numbers().map(number => (
                  <div key={number.label}>
                    <dt>{number.label}</dt>
                    <dd>{number.value}{number.note && <span className="hint"> {number.note}</span>}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {content.showMe && (
            <section>
              <h3>On screen</h3>
              <div className="manual-show">
                {content.showMe.map(item => (
                  <button key={item.guide} type="button" onClick={() => onShow(item)}>Show me: {item.label}</button>
                ))}
              </div>
              {/* Room is kept for the note, so the buttons above don't move when it comes and goes. */}
              <p className="hint manual-missing" aria-live="polite">{missing ? `${missing.label} isn't on screen now. ${missing.where}` : ' '}</p>
            </section>
          )}
          {content.related && (
            <p className="manual-related">
              See also:{' '}
              {content.related.map((other, index) => (
                <span key={other}>
                  {index > 0 && ', '}
                  <button type="button" className="link" onClick={() => onPlace(other)}>{MANUAL_PAGES[other].title}</button>
                </span>
              ))}
            </p>
          )}
        </>
      )}
    </article>
  )
}

function Keys() {
  return (
    <article>
      <p className="manual-group">Reference</p>
      <h2>Keys</h2>
      <KeysTable />
    </article>
  )
}

function Glossary() {
  return (
    <article>
      <p className="manual-group">Reference</p>
      <h2>Glossary</h2>
      <dl className="manual-glossary">
        {GLOSSARY_IDS.map(id => (
          <div key={id}>
            <dt>{GLOSSARY[id].term}</dt>
            <dd>{GLOSSARY[id].definition}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}
