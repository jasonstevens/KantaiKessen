import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { MessageView } from '../../sim/view.ts'
import { ALERT_ACTIONS, type AlertAction, type AlertSettings, alertAction } from '../../worker/alerts.ts'
import { KIND_LABELS, WEIGHT_OF, describeMessage } from '../intel/describe.ts'
import type { Alert } from '../sim/useSim.ts'
import { StaffMark } from '../symbols/StaffMark.tsx'
import { ACTION_LABELS, ACTION_ORDER } from './alertActions.ts'
import { tip } from '../help/tip.ts'

interface AlertsProps {
  alerts: readonly Alert[]
  /** The player's side, whose staff mark an alert about the staff's forces carries. */
  side: Side
  onGoTo: (message: MessageView) => void
  onDismiss: (messageIds: number[]) => void
  /** "Dismiss and resume": the alert goes and the clock it paused runs again. */
  onResume: (messageId: number) => void
  /** What each kind of event does now: an alert shows its kind's setting, lit among the four. */
  settings: AlertSettings
  /** "For these": what the message's kind does from now on, for forces run as its were. */
  onSet: (message: MessageView, action: AlertAction) => void
  /** An order the simulation refused, with the way to dismiss it: the last card of the stack. */
  refusal?: { reason: string; onDismiss: () => void } | undefined
  /** An order taken with a warning (a force without the fuel to get there), with the way to dismiss it. */
  warning?: { reason: string; about?: 'unloading' | undefined; onDismiss: () => void } | undefined
  /** Why the war could not be saved on its own account, with the way to dismiss it. */
  autosaveFailure?: { reason: string; onDismiss: () => void } | undefined
  /** The war has stopped on an error, with the way to load another: the card stays until one is. */
  stopped?: { onLoad: () => void } | undefined
  /** The new war asked for could not be opened, with the way to dismiss it. */
  newWarFailed?: { onDismiss: () => void } | undefined
  /** The answers an alert offers, where its kind has any: what to do with a ship running dry, meeting an oiler. */
  choicesFor: (message: MessageView) => { label: string; onChoose: () => void }[]
  /** The port a task force that has arrived lies off, if it can go in: its alert offers to. */
  portFor: (message: MessageView) => { id: string; name: string } | undefined
  onEnterPort: (message: MessageView, baseId: string) => void
  /** A raid's alert offers to watch it while it is on the plot (`doc/interface.md`, "Watching a strike"). */
  watchable?: ((message: MessageView) => boolean) | undefined
  /** The raid being watched, by its id. */
  watching?: number | undefined
  onWatch?: ((message: MessageView) => void) | undefined
}

/** The alerts on screen at once; the rest are counted. */
const SHOWN = 4
/** The gap kept between the stack and whatever it stands on, in pixels. */
const GAP = 12
/** The chart's own buttons and the gap under them. */
const TOOLBAR = 56

function Icon({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden>{children}</svg>
}

/**
 * What the player is being told of, at the chart's bottom left, the latest lowest, until each is dismissed. The
 * stack stands on whatever is open across the foot of the chart: a task force's sheet, or the message log.
 */
export function Alerts({ alerts, side, onGoTo, onDismiss, onResume, settings, onSet, refusal, warning, autosaveFailure, stopped, newWarFailed, choicesFor, portFor, onEnterPort, watchable, watching, onWatch }: AlertsProps) {
  const stack = useRef<HTMLElement>(null)
  /** The alert whose "For these" is open, by its message. */
  const [picking, setPicking] = useState<number>()

  // The sheet and the log open and shut without telling the alerts, so the foot of the chart is watched for them.
  const shown = alerts.length > 0 || [refusal, warning, autosaveFailure, stopped, newWarFailed].some(card => card !== undefined)
  useLayoutEffect(() => {
    const element = stack.current
    const main = element?.parentElement
    const centre = main?.parentElement
    if (!element || !main || !centre) return
    const stand = (): void => {
      const sheet = main.querySelector<HTMLElement>('.sheet')
      const drawer = centre.querySelector<HTMLElement>('.log-drawer')
      const under = Math.max(sheet ? sheet.offsetHeight + GAP : 0, drawer ? drawer.offsetHeight : 0)
      element.style.bottom = `${under + GAP}px`
      // Never over the chart's own buttons, across its top: a stack too tall for what is left scrolls, its latest in view.
      element.style.maxHeight = `calc(100% - ${under + GAP + TOOLBAR}px)`
    }
    stand()
    const watcher = new MutationObserver(stand)
    watcher.observe(centre, { childList: true, subtree: true })
    return () => watcher.disconnect()
  }, [shown])
  const newest = alerts.at(-1)?.message.id
  useLayoutEffect(() => {
    if (stack.current) stack.current.scrollTop = stack.current.scrollHeight
  }, [newest])

  if (!shown) return null
  const latest = alerts.slice(-SHOWN)
  return (
    <section className="alerts" aria-label="Alerts" ref={stack}>
      {alerts.length > 1 && (
        <div className="alert-all">
          {alerts.length > SHOWN && <span>{alerts.length - SHOWN} more</span>}
          <button type="button" onClick={() => onDismiss(alerts.map(alert => alert.message.id))}>Dismiss all</button>
        </div>
      )}
      {latest.map(({ message, action }) => {
        const set = alertAction(settings, message)
        const clockSet = action === 'pause' || action === 'slow'
        const port = message.kind === 'taskForceArrived' ? portFor(message) : undefined
        const choices = choicesFor(message)
        const watch = onWatch && watchable?.(message) === true
        return (
          <div key={message.id} className={set === 'pause' || set === 'slow' ? 'alert stopping' : 'alert'} role="alert">
            <div className="alert-head">
              <i className={`log-mark ${WEIGHT_OF[message.kind]}`} />
              <strong>{KIND_LABELS[message.kind]}</strong>
              <time>{formatTime(message.time).split(', ')[1]}</time>
              {message.staff && <StaffMark side={side} size={18} />}
              <button type="button" className="alert-icon" aria-label="What these do" {...tip("What these do")} aria-expanded={picking === message.id} onClick={() => setPicking(picking === message.id ? undefined : message.id)}>
                <Icon><path d="M12 2.3a1.6 1.6 0 0 1 1.6 1.8A6.2 6.2 0 0 1 18.2 10v5.2l2.3 3.3H3.5l2.3-3.3V10A6.2 6.2 0 0 1 10.4 4.1 1.6 1.6 0 0 1 12 2.3ZM9.7 19.7h4.6a2.3 2.3 0 0 1-4.6 0Z" /></Icon>
              </button>
              <button type="button" className="alert-icon" aria-label="Dismiss" {...tip("Dismiss")} onClick={() => onDismiss([message.id])}>
                <Icon><path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></Icon>
              </button>
            </div>
            <p>{describeMessage(message)}</p>
            {picking === message.id && (
              <div className="alert-buttons">
                <span className="alert-for" id={`alert-for-${message.id}`}>For these:</span>
                <span className="alert-pick" role="group" aria-labelledby={`alert-for-${message.id}`}>
                  {ACTION_ORDER.filter(choice => ALERT_ACTIONS.includes(choice)).map(choice => (
                    <button key={choice} type="button" aria-pressed={set === choice} onClick={() => onSet(message, choice)}>{ACTION_LABELS[choice]}</button>
                  ))}
                </span>
              </div>
            )}
            {choices.length > 0 && (
              <div className="alert-buttons alert-choices">
                {choices.map(({ label, onChoose }) => (
                  <button key={label} type="button" onClick={() => {
                    onChoose()
                    onDismiss([message.id])
                  }}>{label}</button>
                ))}
              </div>
            )}
            {(clockSet || message.position || port || watch) && (
              <div className="alert-buttons">
                {clockSet && <span className="alert-clock">{action === 'pause' ? 'Clock paused' : 'Clock slowed to 1×'}</span>}
                {message.position && <button type="button" onClick={() => onGoTo(message)}>Go to</button>}
                {watch && <button type="button" aria-pressed={message.flightId !== undefined && message.flightId === watching} onClick={() => onWatch(message)}>Watch</button>}
                {port && <button type="button" className="primary" onClick={() => onEnterPort(message, port.id)}>Enter port at {port.name}</button>}
                {action === 'pause' && message.kind === 'contactSighted' && <button type="button" className="primary" aria-label="Dismiss and resume" onClick={() => onResume(message.id)}>Resume</button>}
              </div>
            )}
          </div>
        )
      })}
      {autosaveFailure && (
        <div className="alert warned" role="alert">
          <div className="alert-head">
            <i className="log-mark notable" />
            <strong>Autosave failed</strong>
            <button type="button" className="alert-icon" aria-label="Dismiss" {...tip("Dismiss")} onClick={autosaveFailure.onDismiss}>
              <Icon><path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></Icon>
            </button>
          </div>
          <p>{autosaveFailure.reason} The war goes on, and your earlier saves are untouched.</p>
        </div>
      )}
      {warning && (
        <div className="alert warned" role="alert">
          <div className="alert-head">
            <i className="log-mark notable" />
            <strong>Order given: {warning.about === 'unloading' ? 'unloading first' : 'short of fuel'}</strong>
            <button type="button" className="alert-icon" aria-label="Dismiss" {...tip("Dismiss")} onClick={warning.onDismiss}>
              <Icon><path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></Icon>
            </button>
          </div>
          <p>{warning.reason}</p>
        </div>
      )}
      {refusal && (
        <div className="alert refusal" role="alert">
          <div className="alert-head">
            <i className="log-mark urgent" />
            <strong>Order refused</strong>
            <button type="button" className="alert-icon" aria-label="Dismiss" {...tip("Dismiss")} onClick={refusal.onDismiss}>
              <Icon><path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></Icon>
            </button>
          </div>
          <p>{refusal.reason}</p>
        </div>
      )}
      {newWarFailed && (
        <div className="alert warned" role="alert">
          <div className="alert-head">
            <i className="log-mark urgent" />
            <strong>The new war could not be opened</strong>
            <button type="button" className="alert-icon" aria-label="Dismiss" {...tip("Dismiss")} onClick={newWarFailed.onDismiss}>
              <Icon><path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></Icon>
            </button>
          </div>
          <p>Something went wrong in the game as it was set up. The war in progress is as it was.</p>
        </div>
      )}
      {stopped && (
        <div className="alert stopping" role="alert">
          <div className="alert-head">
            <i className="log-mark urgent" />
            <strong>The war has stopped</strong>
          </div>
          <p>Something went wrong in the game, and this war can’t go on from here or be saved as it is. Your earlier saves are untouched: load the last autosave, or a save of your own, to go on from there.</p>
          <div className="alert-buttons">
            <button type="button" className="primary" onClick={stopped.onLoad}>Load game</button>
          </div>
        </div>
      )}
    </section>
  )
}
