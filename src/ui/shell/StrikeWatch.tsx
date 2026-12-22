import { tipIf } from '../help/tip.ts'
import type { WatchedStrike } from './strikeWatch.ts'

interface StrikeWatchProps {
  strike: WatchedStrike
  /** "Stop watching": the chart stays where it is and the clock goes back to what it was. */
  onStop: () => void
}

/** The strike being watched, across the top of the chart: what it is, where it has got to, and the way to stop watching. */
export function StrikeWatch({ strike, onStop }: StrikeWatchProps) {
  return (
    <div className="strike-watch" role="status">
      <div className="strike-watch-text">
        <strong>{strike.title}</strong>
        <span>{strike.status}</span>
        <span {...tipIf(strike.heights || undefined)}>{strike.heights || '\u00a0'}</span>
      </div>
      <button type="button" onClick={onStop}>Stop watching</button>
    </div>
  )
}
