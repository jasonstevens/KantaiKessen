import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { DiaryView } from '../../sim/diaryView.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { MessageView } from '../../sim/view.ts'
import { ALERT_ACTIONS, type AlertAction, type AlertSettings, alertAction } from '../../worker/alerts.ts'
import { tip, whyTip } from '../help/tip.ts'
import { WEIGHT_OF, headingOf, linesOf } from '../intel/describe.ts'
import { repairsInWords } from '../panels/TaskForceMission.tsx'
import { StaffMark } from '../symbols/StaffMark.tsx'
import { ACTION_LABELS, ACTION_ORDER } from './alertActions.ts'
import { type Ages, type Alert, PROPOSAL, aged, latestOf, proposalLines, shownOf } from './alertStack.ts'
import { speedName } from './speeds.ts'

/** An answer an alert offers. One that only opens something to look at doesn't answer it, and leaves the clock as it is. */
export interface AlertChoice {
  label: string
  opens?: boolean
  onChoose: () => void
}

interface AlertsProps {
  alerts: readonly Alert[]
  /** The player's side, whose staff mark an alert about the staff's forces carries. */
  side: Side
  onGoTo: (message: MessageView) => void
  /** Dismisses cards, by what each is about. */
  onDismiss: (keys: string[]) => void
  /** The speed the clock goes on at, which "Resume at ..." names. */
  resumesAt: number
  /** Sets the clock going again at that speed. */
  onResume: () => void
  /** "N more": opens the whole message log. */
  onMore: () => void
  /** What each kind of event does now: an alert shows its kind's setting, lit among the four. */
  settings: AlertSettings
  /** "For these": what the message's kind does from now on, for forces run as its were. */
  onSet: (message: MessageView, action: AlertAction) => void
  /** An order the simulation refused, with the way to dismiss it. */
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
  choicesFor: (message: MessageView) => AlertChoice[]
  /** The port a task force that has arrived lies off, if it can go in: its alert offers to. */
  portFor: (message: MessageView) => { id: string; name: string; repairs?: number } | undefined
  /** What becomes of what an alert asks if it isn't answered. */
  unansweredFor: (message: MessageView) => string | undefined
  onEnterPort: (message: MessageView, baseId: string) => void
  /** The base a task force that has arrived can land its men at: its alert offers that. */
  landingFor: (message: MessageView) => { id: string; name: string } | undefined
  onLand: (message: MessageView, baseId: string) => void
  /** A raid's alert offers to watch it while it is on the plot (`doc/interface.md`, "Watching a strike"). */
  watchable?: ((message: MessageView) => boolean) | undefined
  /** The raid being watched, by its id. */
  watching?: number | undefined
  onWatch?: ((message: MessageView) => void) | undefined
  /** The report of the action, strike or raid a message tells of, where the diary has one. */
  reportFor: (message: MessageView) => DiaryView | undefined
  onReport: (entry: DiaryView) => void
}

/** A card says this many things one to a line; the rest are counted. */
const LINES = 3
/** How often the cards of news are looked at for whether their time is up, in milliseconds. */
const LOOK_MS = 250
/** The gap kept between the stack and whatever it stands on, in pixels. */
const GAP = 12
/** The chart's own buttons and the gap under them. */
const TOOLBAR = 56

function Icon({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden>{children}</svg>
}

/** What happened: a line, or where several came at once a line each, which goes to its own place. */
function Lines({ lines, onGoTo }: { lines: ReturnType<typeof linesOf>; onGoTo: (message: MessageView) => void }) {
  if (lines.length === 1) return <p>{lines[0]?.text}</p>
  const more = lines.length - LINES
  // The last told of are the ones to have.
  return (
    <>
      {lines.slice(-LINES).map(({ message, text }) => (
        <button key={message.id} type="button" className="link alert-line" {...tip('Go to')} onClick={() => onGoTo(message)}>{text}</button>
      ))}
      {more > 0 && <p>And {more} more.</p>}
    </>
  )
}

/** The staff's proposal of kamikaze attacks: what it proposes, what Japan called it, each of its reasons, and that the answer is the player's. */
function Proposal({ text }: { text: string }) {
  const { proposed, reasons } = proposalLines(text)
  return (
    <>
      <p>{proposed}</p>
      <p className="hint">Kamikaze (<span lang="ja">神風</span>): "divine wind". Japan's official term: <span lang="ja-Latn">tokubetsu kōgeki</span> (<span lang="ja">特別攻撃</span>).</p>
      <p>{reasons.map(reason => <span key={reason} className="alert-reason">{reason}</span>)}</p>
    </>
  )
}

/**
 * What the player is being told of, at the chart's bottom left, the latest lowest, one event to a card. News leaves by
 * itself after twenty seconds, but not under the pointer or the keyboard; a card that stopped the clock stays until it is
 * dismissed, and while it is holding the clock it is the lowest and always in view. The stack stands on whatever is open
 * across the foot of the chart: a task force's sheet, or the message log.
 */
export function Alerts({ alerts, side, onGoTo, onDismiss, resumesAt, onResume, onMore, settings, onSet, refusal, warning, autosaveFailure, stopped, newWarFailed, choicesFor, portFor, unansweredFor, onEnterPort, landingFor, onLand, watchable, watching, onWatch, reportFor, onReport }: AlertsProps) {
  const stack = useRef<HTMLElement>(null)
  /** The alert whose "For these" is open. */
  const [picking, setPicking] = useState<string>()

  const portOf = (message: MessageView): ReturnType<AlertsProps['portFor']> => (message.kind === 'taskForceArrived' ? portFor(message) : undefined)
  const beachOf = (message: MessageView): { id: string; name: string } | undefined => (message.kind === 'taskForceArrived' && !portOf(message) ? landingFor(message) : undefined)
  const asks = (alert: Alert): boolean => {
    const message = latestOf(alert)
    return choicesFor(message).length > 0 || portOf(message) !== undefined || beachOf(message) !== undefined
  }

  // The cards of news are timed here, as only the stack knows what the pointer and the keyboard are on.
  const timed = useRef({ alerts, asks, onDismiss, picking })
  useLayoutEffect(() => {
    timed.current = { alerts, asks, onDismiss, picking }
  })
  const some = alerts.length > 0
  useEffect(() => {
    if (!some) return
    let ages: Ages = new Map()
    let last = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now()
      const seconds = (now - last) / 1000
      last = now
      const element = stack.current
      const { alerts: cards, asks: asking, onDismiss: dismiss, picking: open } = timed.current
      if (!element || document.hidden || element.matches(':hover') || element.querySelector(':focus-visible') || cards.some(alert => alert.key === open)) return
      const next = aged(ages, cards, asking, seconds)
      ages = next.ages
      if (next.gone.length > 0) dismiss(next.gone)
    }, LOOK_MS)
    return () => window.clearInterval(timer)
  }, [some])

  // The sheet and the log open and shut without telling the alerts, so the foot of the chart is watched for them.
  const notices = [refusal, warning, autosaveFailure, newWarFailed].filter(notice => notice !== undefined)
  const shown = some || notices.length > 0 || stopped !== undefined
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
  const cards = shownOf(alerts, asks)
  const lowest = cards.at(-1)
  const newest = lowest && latestOf(lowest).id
  useLayoutEffect(() => {
    if (stack.current) stack.current.scrollTop = stack.current.scrollHeight
  }, [newest, alerts.length, notices.length])

  if (!shown) return null
  const more = alerts.length - cards.length
  const onlyAsked = notices.length === 0 && alerts.every(alert => alert.key === PROPOSAL)

  /** An alert has been answered on its card. If it was holding the clock, and nothing else is, the clock goes on. */
  const answered = (alert: Alert): void => {
    onDismiss([alert.key])
    if (alert.holding && !alerts.some(other => other.holding && other !== alert)) onResume()
  }

  const card = (alert: Alert): ReactNode => {
    const message = latestOf(alert)
    const set = alertAction(settings, message)
    const port = portOf(message)
    const beach = beachOf(message)
    const choices = choicesFor(message)
    const unanswered = unansweredFor(message)
    // Of a raid in groups, the one being watched, or the last told of that still can be.
    const watched = alert.messages.find(each => each.flightId !== undefined && each.flightId === watching) ?? alert.messages.findLast(each => watchable?.(each))
    const report = reportFor(message)
    const lines = linesOf(alert.messages, report)
    // Several things on one card each go to their own place from their own line.
    const place = message.position && lines.length === 1
    const proposal = alert.key === PROPOSAL
    return (
      <div key={alert.key} className={alert.stopped ? 'alert stopping' : 'alert'} role="alert">
        <div className="alert-head">
          <i className={`log-mark ${WEIGHT_OF[message.kind]}`} />
          <strong>{headingOf(message)}</strong>
          <time>{formatTime(message.time).split(', ')[1]}</time>
          {message.staff && <StaffMark side={side} size={18} />}
          <button type="button" className="alert-icon" aria-label="What these do" {...tip("What these do")} aria-expanded={picking === alert.key} onClick={() => setPicking(picking === alert.key ? undefined : alert.key)}>
            <Icon><path d="M12 2.3a1.6 1.6 0 0 1 1.6 1.8A6.2 6.2 0 0 1 18.2 10v5.2l2.3 3.3H3.5l2.3-3.3V10A6.2 6.2 0 0 1 10.4 4.1 1.6 1.6 0 0 1 12 2.3ZM9.7 19.7h4.6a2.3 2.3 0 0 1-4.6 0Z" /></Icon>
          </button>
          <button type="button" className="alert-icon" aria-label="Dismiss" disabled={proposal} {...(proposal ? whyTip('Dismiss', 'It waits for your answer.') : tip('Dismiss'))} onClick={() => onDismiss([alert.key])}>
            <Icon><path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></Icon>
          </button>
        </div>
        {proposal ? <Proposal text={lines[0]?.text ?? ''} /> : <Lines lines={lines} onGoTo={onGoTo} />}
        {unanswered && <p className="hint">{unanswered}</p>}
        {picking === alert.key && (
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
          <div className={proposal ? 'alert-buttons alert-choices two' : 'alert-buttons alert-choices'}>
            {choices.map(({ label, opens, onChoose }) => (
              <button key={label} type="button" onClick={() => {
                onChoose()
                if (opens) onDismiss([alert.key])
                else answered(alert)
              }}>{label}</button>
            ))}
          </div>
        )}
        {(alert.holding || place || port || beach || report || (watched && onWatch)) && (
          <div className="alert-buttons">
            {place && <button type="button" onClick={() => onGoTo(message)}>Go to</button>}
            {watched && onWatch && <button type="button" aria-pressed={watched.flightId === watching} onClick={() => onWatch(watched)}>Watch</button>}
            {report && (
              <button type="button" className={alert.holding ? undefined : 'primary'} onClick={() => {
                onReport(report)
                if (!alert.holding) onDismiss([alert.key])
              }}>Report</button>
            )}
            {port && (
              <button type="button" className="primary" onClick={() => {
                // The clock stays as it is: her port is where the next orders are given.
                onEnterPort(message, port.id)
                onDismiss([alert.key])
              }}>Enter port at {port.name}{port.repairs === undefined ? '' : `: ${repairsInWords(port.repairs)}`}</button>
            )}
            {beach && (
              <button type="button" className="primary" onClick={() => {
                onLand(message, beach.id)
                answered(alert)
              }}>Land troops at {beach.name}</button>
            )}
            {alert.holding && !proposal && (
              <button type="button" className={port || beach ? undefined : 'primary'} aria-label="Dismiss and resume" onClick={() => {
                onDismiss([alert.key])
                onResume()
              }}>Resume at {speedName(resumesAt)} a second</button>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <section className="alerts" aria-label="Alerts" ref={stack}>
      {alerts.length + notices.length > 1 && (
        <div className="alert-all">
          {more > 0 && <button type="button" className="link alert-more" {...tip('Open Messages')} onClick={onMore}>{more} more</button>}
          <button type="button" disabled={onlyAsked} {...whyTip('Dismiss all', onlyAsked && 'What is left waits for your answer.')} onClick={() => {
            onDismiss(alerts.flatMap(alert => (alert.key === PROPOSAL ? [] : [alert.key])))
            for (const notice of notices) notice.onDismiss()
          }}>Dismiss all</button>
        </div>
      )}
      {cards.filter(alert => !alert.holding).map(card)}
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
      {cards.filter(alert => alert.holding).map(card)}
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
