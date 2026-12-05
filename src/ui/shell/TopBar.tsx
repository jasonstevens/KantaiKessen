import { formatTime } from '../../sim/core/clock.ts'
import { COMPRESSIONS } from '../../worker/protocol.ts'
import { Logo } from './Logo.tsx'

interface TopBarProps {
  time: number
  paused: boolean
  compression: number
  onPaused: (paused: boolean) => void
  onCompression: (compression: number) => void
  /** How many contacts the side holds in sight now. */
  contactsHeld: number
  onIntelligence: () => void
  onWar: () => void
  onAlertSettings: () => void
  onNewWar: () => void
  onSave: () => void
  onLoad: () => void
}

export function TopBar(props: TopBarProps) {
  return (
    <header className="top-bar">
      <Logo />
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
      <button type="button" onClick={props.onIntelligence}>Intelligence{props.contactsHeld > 0 ? ` (${props.contactsHeld})` : ''}</button>
      <button type="button" onClick={props.onWar}>War</button>
      <button type="button" onClick={props.onAlertSettings}>Alert settings</button>
      <button type="button" onClick={props.onNewWar}>New war</button>
      <button type="button" onClick={props.onSave}>Save game</button>
      <button type="button" onClick={props.onLoad}>Load game</button>
    </header>
  )
}
