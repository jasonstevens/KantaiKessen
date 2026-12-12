import type { ReactNode } from 'react'
import { GLOSSARY, type GlossaryId } from './glossary.ts'
import { useHints } from './hints.ts'
import { tip } from './tip.ts'

/**
 * A game word in running text that defines itself on hover: underlined with dots while hints are on, plain text
 * while they are off. The words shown are its own unless given.
 */
export function Term({ id, children }: { id: GlossaryId; children?: ReactNode }) {
  const hints = useHints()
  const entry = GLOSSARY[id]
  if (!hints) return <>{children ?? entry.term.toLowerCase()}</>
  return (
    <span className="term" tabIndex={0} {...tip(entry.term, { line: entry.definition, page: entry.page })}>
      {children ?? entry.term.toLowerCase()}
    </span>
  )
}
