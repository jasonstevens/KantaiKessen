import { formatTime } from '../../sim/core/clock.ts'
import { FunctionIcon, type FunctionIconName } from '../symbols/FunctionIcon.tsx'
import { COMPRESSIONS } from '../../worker/protocol.ts'
import { Logo } from './Logo.tsx'
import { Flag, SIDE_FLAGS } from '../symbols/Flag.tsx'
import type { ManualPageId } from '../help/manual/pages.ts'
import { GAME_KEYS } from '../help/keys.ts'
import { tip, whyTip } from '../help/tip.ts'
import type { Side } from '../../sim/unit/taskForce.ts'

interface TopBarProps {
  /** The side the player commands, whose flag flies by the clock. */
  side: Side
  time: number
  paused: boolean
  /** The war stopped on an error: its clock can't run and it can't be saved. */
  stopped: boolean
  compression: number
  onPaused: (paused: boolean) => void
  onCompression: (compression: number) => void
  /** How many contacts the side holds in sight now. */
  contactsHeld: number
  onAdmirals: () => void
  onIntelligence: () => void
  onWar: () => void
  onAlertSettings: () => void
  onGallery: () => void
  onNewWar: () => void
  onSave: () => void
  onLoad: () => void
  onManual: () => void
  onSettings: () => void
}

interface BarButtonProps {
  icon: FunctionIconName
  /** Its name, shown on hover and read to a screen reader. */
  name: string
  /** A count shown on its corner, where there is one. */
  badge?: number
  /** What it does, for its tooltip while hints are on. */
  line?: string
  page?: ManualPageId
  keys?: string
  /** Why it can't be used now, where it can't. */
  why?: string | undefined
  /** Its name for the Field Manual's "Show me". */
  guide?: string
  onClick: () => void
}

/** Why the clock and "Save game" are dimmed once the war has stopped on an error. */
const STOPPED = 'The war has stopped on an error. Load a save from before it to go on.'

/** One of the bar's icon buttons. */
function BarButton({ icon, name, badge, line, page, keys, why, guide, onClick }: BarButtonProps) {
  return (
    <button type="button" className="bar-button" aria-label={name} disabled={why !== undefined} {...(why === undefined ? tip(name, { line, page, keys }) : whyTip(name, why))} data-guide={guide} onClick={onClick}>
      <FunctionIcon name={icon} height={22} />
      {badge !== undefined && badge > 0 && <span className="bar-badge" aria-hidden>{badge}</span>}
    </button>
  )
}

/** Each speed by what a second of the player's time covers. One per line, slowest first. */
const SPEED_LABELS: Record<number, { short: string; long: string }> = {
  1: { short: '1 s', long: 'Real time: 1 second' },
  10: { short: '10 s', long: '10 seconds' },
  60: { short: '1 min', long: '1 minute' },
  600: { short: '10 min', long: '10 minutes' },
  3600: { short: '1 hr', long: '1 hour' },
  14400: { short: '4 hr', long: '4 hours' },
  28800: { short: '8 hr', long: '8 hours' },
}

/**
 * The top bar. The clock is run from a strip like an engine-order telegraph: "Stop" and the speeds, the one in force
 * lit. Choosing a speed sets the clock going at it; the speed last in force stays marked while the clock is stopped.
 */
export function TopBar(props: TopBarProps) {
  return (
    <header className="top-bar">
      <Logo />
      <Flag name={SIDE_FLAGS[props.side]} height={18} />
      <time className="clock">{formatTime(props.time)} GMT</time>
      <div className="telegraph" role="group" aria-label="Time compression">
        <button type="button" className="telegraph-stop" aria-label="Stop" disabled={props.stopped} {...(props.stopped ? whyTip('Stop the clock', STOPPED) : tip('Stop the clock', { line: 'The war waits while you think. Choose a speed to start it again.', page: 'clock', keys: GAME_KEYS.pause.shown }))} aria-pressed={props.paused} onClick={() => props.onPaused(true)}>
          Stop<small>paused</small>
        </button>
        {COMPRESSIONS.map(value => (
          <button
            key={value}
            type="button"
            disabled={props.stopped} {...tip(`${SPEED_LABELS[value]?.long ?? value} a second (${value.toLocaleString('en-GB')}×)`, props.stopped ? { why: STOPPED } : { line: 'Alerts can stop or slow the clock when something happens: set which with the bell.', page: 'clock', keys: `${GAME_KEYS.faster.shown} ${GAME_KEYS.slower.shown}` })}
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
      <div className="bar-buttons" role="group" aria-label="This war">
        <BarButton icon="admirals" name="Admirals" line="Your flag officers: who commands what, and each one's directive, record and character." page="admirals" guide="admirals" onClick={props.onAdmirals} />
        <BarButton icon="binoculars" name={`Intelligence${props.contactsHeld > 0 ? ` (${props.contactsHeld})` : ''}`} line="Every enemy contact you hold, and those you have lost." page="intelligence" guide="intelligence" badge={props.contactsHeld} onClick={props.onIntelligence} />
        <BarButton icon="scales" name="War" line="Your war beside the real one on the same date: bases, ships lost and prisoners." page="score" onClick={props.onWar} />
        <BarButton icon="bell" name="Alert settings" line="What each kind of event does to the clock: pause it, slow it, or just tell you." page="clock" onClick={props.onAlertSettings} />
      </div>
      <div className="bar-buttons" role="group" aria-label="Wars">
        <BarButton icon="pennant" name="New war" onClick={props.onNewWar} />
        <BarButton icon="logSave" name="Save game" why={props.stopped ? STOPPED : undefined} onClick={props.onSave} />
        <BarButton icon="logLoad" name="Load game" onClick={props.onLoad} />
      </div>
      <div className="bar-buttons" role="group" aria-label="Reference">
        <BarButton icon="gallery" name="Ship gallery" line="Every class in the war, drawn and described." onClick={props.onGallery} />
        <BarButton icon="help" name="Field Manual" line="How each part of the war works. Press ? over any control for its page." keys={GAME_KEYS.manual.shown} guide="manual" onClick={props.onManual} />
        <BarButton icon="settings" name="Settings" line="Hints and the game's other settings." onClick={props.onSettings} />
      </div>
    </header>
  )
}
