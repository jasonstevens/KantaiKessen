import { formatTime } from '../../sim/core/clock.ts'
import { COMPRESSIONS } from '../../worker/protocol.ts'

interface TopBarProps {
  time: number
  paused: boolean
  compression: number
  placing: boolean
  onPaused: (paused: boolean) => void
  onCompression: (compression: number) => void
  onPlacing: (placing: boolean) => void
  onNewWar: () => void
  onSave: () => void
  onLoad: () => void
}

export function TopBar(props: TopBarProps) {
  return (
    <header className="top-bar">
      <h1>Kantai Kessen</h1>
      <time className="clock">{formatTime(props.time)} GMT</time>
      <button type="button" className="pause" onClick={() => props.onPaused(!props.paused)}>
        {props.paused ? 'Resume' : 'Pause'}
      </button>
      <div className="compression" role="group" aria-label="Time compression">
        {COMPRESSIONS.map(value => (
          <button
            key={value}
            type="button"
            aria-pressed={value === props.compression}
            onClick={() => props.onCompression(value)}
          >
            {value.toLocaleString('en-GB')}×
          </button>
        ))}
      </div>
      <span className="spacer" />
      <button type="button" aria-pressed={props.placing} onClick={() => props.onPlacing(!props.placing)}>
        Add task force
      </button>
      <button type="button" onClick={props.onNewWar}>New war</button>
      <button type="button" onClick={props.onSave}>Save game</button>
      <button type="button" onClick={props.onLoad}>Load game</button>
    </header>
  )
}
