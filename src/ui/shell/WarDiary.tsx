import { memo } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { DiaryView } from '../../sim/diaryView.ts'
import { whyTip } from '../help/tip.ts'
import { describeEntry, entryWeight } from '../intel/report.ts'

/** So many lines are drawn as one: a long war's diary runs to thousands, and all but the last piece of it stays as it is. */
const PIECE = 200

interface PieceProps {
  entries: readonly DiaryView[]
  /** The day of the entry before the first, whose heading is not said again. */
  dayBefore: string | undefined
  /** Laid out only as it comes into sight: never the latest, or the foot of the list would move as it is reached. */
  older: boolean
  onEntry: (entry: DiaryView) => void
}

const dayOf = (entry: DiaryView): string => formatTime(entry.time).split(', ')[0] ?? ''
/** What a line opens, if anything: a report, a ship, or a place. */
const opens = (entry: DiaryView): boolean => entry.report !== undefined || entry.position !== undefined || entry.baseId !== undefined

const Piece = memo(function Piece({ entries, dayBefore, older, onEntry }: PieceProps) {
  return entries.map((entry, index) => {
    const day = dayOf(entry)
    const before = entries[index - 1]
    return (
      <li key={entry.id} className={older ? 'log-older' : undefined}>
        {(before ? dayOf(before) : dayBefore) !== day && <h3 className="log-day">{day}</h3>}
        <button type="button" className={`log-line ${entryWeight(entry)}`} disabled={!opens(entry)} {...whyTip('Nothing to open', !opens(entry) && 'These ships were lost in more places than one.')} onClick={() => onEntry(entry)}>
          <i className="log-mark" />
          <time>{formatTime(entry.time).split(', ')[1]}</time>
          <span>{describeEntry(entry)}</span>
        </button>
      </li>
    )
  })
}, (a, b) => a.onEntry === b.onEntry && a.dayBefore === b.dayBefore && a.older === b.older && a.entries.length === b.entries.length && a.entries[0] === b.entries[0] && a.entries.at(-1) === b.entries.at(-1))

/** The war diary, the oldest first: what is worth having a year after. `settled` of the entries are as they were fetched, and the rest come afresh with each view. */
export function WarDiary({ entries, settled, onEntry }: { entries: readonly DiaryView[]; settled: number; onEntry: (entry: DiaryView) => void }) {
  if (entries.length === 0) return <li className="hint">Nothing yet. Ships lost and crippled, bases taken and lost, landings and the report of each action are kept here for the whole war.</li>
  const starts: number[] = []
  for (let at = 0; at < settled; at += PIECE) starts.push(at)
  if (settled < entries.length) starts.push(settled)
  return starts.map((start, index) => {
    const before = entries[start - 1]
    return <Piece key={start} entries={entries.slice(start, starts[index + 1] ?? entries.length)} dayBefore={before && dayOf(before)} older={start < settled} onEntry={onEntry} />
  })
}
