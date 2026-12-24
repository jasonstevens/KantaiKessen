import type { ReactNode } from 'react'
import { HelpButton } from '../help/HelpButton.tsx'
import type { ManualPageId } from '../help/manual/pages.ts'
import { tip } from '../help/tip.ts'

/** One of a panel's readouts: a figure under its name, with a few words below it where they help. */
export interface PanelTile {
  label: string
  value: ReactNode
  note?: ReactNode
}

export interface PanelTab<Id extends string> {
  id: Id
  label: string
}

interface PanelFrameProps<Id extends string> {
  /** What a screen reader calls the panel. Without one it is a plain box, for a panel inside a named region. */
  label?: string
  title: ReactNode
  /** A line under the title: what she is, where it is. */
  sub?: ReactNode
  /** A class of its own for that line, where it keeps room for more than it says. */
  subClass?: string
  /** The way back to what the panel was opened from, above the title. */
  back?: { label: string; onBack: () => void }
  /** The staff mark, where the staff runs what the panel shows. */
  mark?: ReactNode
  /** A picture across the panel under its header. */
  picture?: ReactNode
  tiles?: readonly PanelTile[]
  /** What must not be missed whichever tab is open, between the readouts and the tabs. */
  pinned?: ReactNode
  tabs?: readonly PanelTab<Id>[]
  tab?: Id
  onTab?: (tab: Id) => void
  /** The panel's own action, held at its foot while the body scrolls. */
  footer?: ReactNode
  /** The Field Manual page about what the panel shows, opened by its "?". */
  help?: ManualPageId
  onClose: () => void
  children?: ReactNode
}

/**
 * The frame every panel over the chart shares: a header with its title and "Close", its readouts as tiles, its
 * sections as tabs, a body that scrolls, and a foot for its action. A heading in the body is a band across it.
 */
export function PanelFrame<Id extends string>(props: PanelFrameProps<Id>) {
  const { tabs, tab } = props
  const inner = (
    <>
      <header className="panel-head">
        <div className="panel-title">
          {props.back && <button type="button" className="link" onClick={props.back.onBack}>← {props.back.label}</button>}
          <h2>{props.title}</h2>
          {props.sub !== undefined && <p className={props.subClass === undefined ? 'panel-sub' : `panel-sub ${props.subClass}`}>{props.sub}</p>}
        </div>
        {props.mark}
        {props.help && <HelpButton page={props.help} />}
        <button type="button" className="panel-close" aria-label="Close" {...tip('Close')} onClick={props.onClose}>
          <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden>
            <path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </button>
      </header>
      {props.picture}
      {props.tiles && props.tiles.length > 0 && (
        <dl className="panel-tiles" style={{ gridTemplateColumns: `repeat(${props.tiles.length}, minmax(0, 1fr))` }}>
          {props.tiles.map(tile => (
            <div key={tile.label} className="panel-tile">
              <dt>{tile.label}</dt>
              <dd>{tile.value}</dd>
              {tile.note !== undefined && <dd className="panel-tile-note">{tile.note}</dd>}
            </div>
          ))}
        </dl>
      )}
      {props.pinned}
      {tabs && tabs.length > 1 && (
        <div className="panel-tabs" role="tablist">
          {tabs.map(each => (
            <button key={each.id} type="button" role="tab" aria-selected={each.id === tab} onClick={() => props.onTab?.(each.id)}>{each.label}</button>
          ))}
        </div>
      )}
      <div className="panel-body">{props.children}</div>
      {props.footer !== undefined && props.footer !== false && props.footer !== null && <footer className="panel-foot">{props.footer}</footer>}
    </>
  )
  return props.label === undefined ? <div className="panel framed">{inner}</div> : <aside className="panel framed" aria-label={props.label}>{inner}</aside>
}
