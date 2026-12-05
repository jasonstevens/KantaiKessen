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

/** Each speed by what a second of the player's time covers. One per line, slowest first. */
const SPEED_LABELS: Record<number, { short: string; long: string }> = {
  1: { short: '1 s', long: 'Real time: 1 second' },
  10: { short: '10 s', long: '10 seconds' },
  60: { short: '1 min', long: '1 minute' },
  600: { short: '10 min', long: '10 minutes' },
  3600: { short: '1 hr', long: '1 hour' },
  14400: { short: '4 hr', long: '4 hours' },
}

/**
 * The top bar. The clock is run from a strip like an engine-order telegraph: "Stop" and the speeds, the one in force
 * lit. Choosing a speed sets the clock going at it; the speed last in force stays marked while the clock is stopped.
 */
export function TopBar(props: TopBarProps) {
  return (
    <header className="top-bar">
      <Logo />
      <time className="clock">{formatTime(props.time)} GMT</time>
      <div className="telegraph" role="group" aria-label="Time compression">
        <button type="button" className="telegraph-stop" aria-label="Stop" aria-pressed={props.paused} onClick={() => props.onPaused(true)}>
          Stop<small>{props.paused ? 'paused' : 'the clock'}</small>
        </button>
        {COMPRESSIONS.map(value => (
          <button
            key={value}
            type="button"
            title={`${SPEED_LABELS[value]?.long ?? value} a second (${value.toLocaleString('en-GB')}×)`}
            aria-pressed={!props.paused && value === props.compression}
            aria-current={value === props.compression ? 'true' : undefined}
            onClick={() => {
              props.onCompression(value)
              if (props.paused) props.onPaused(false)
            }}
          >
            {SPEED_LABELS[value]?.short ?? `${value.toLocaleString('en-GB')}×`}<small>a second</small>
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
