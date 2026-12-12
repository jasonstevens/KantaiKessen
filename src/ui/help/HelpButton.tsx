import { useHelp } from './HelpContext.tsx'
import type { ManualPageId } from './manual/pages.ts'
import { MANUAL_PAGES } from './manual/pages.ts'
import { tip } from './tip.ts'

/** The "?" on a panel's head: opens the Field Manual at the page about what the panel shows. */
export function HelpButton({ page }: { page: ManualPageId }) {
  const { openManual } = useHelp()
  const title = MANUAL_PAGES[page].title
  return (
    <button type="button" className="panel-close panel-help" aria-label={`Field Manual: ${title}`} {...tip(`Field Manual: ${title}`)} onClick={() => openManual(page)}>
      <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden>
        <path d="M8.6 8.8a3.4 3.4 0 1 1 4.8 3.1c-.9.4-1.4 1.2-1.4 2.2v.9" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="12" cy="19.6" r="1.7" fill="currentColor" />
      </svg>
    </button>
  )
}
