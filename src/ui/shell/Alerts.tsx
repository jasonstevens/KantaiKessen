import type { MessageView } from '../../sim/view.ts'
import { ALERT_ACTIONS, type AlertAction, type AlertSettings, alertAction } from '../../worker/alerts.ts'
import { KIND_LABELS, describeMessage } from '../intel/describe.ts'
import type { Alert } from '../sim/useSim.ts'
import { ACTION_LABELS, ACTION_ORDER } from './alertActions.ts'

interface AlertsProps {
  alerts: readonly Alert[]
  onGoTo: (message: MessageView) => void
  onDismiss: (messageIds: number[]) => void
  /** "Dismiss and resume": the alert goes and the clock it paused runs again. */
  onResume: (messageId: number) => void
  /** What each kind of event does now: an alert shows its kind's setting, lit among the four. */
  settings: AlertSettings
  /** "For these": what the message's kind does from now on, for forces run as its were. */
  onSet: (message: MessageView, action: AlertAction) => void
}

/** The alerts on screen at once; the rest are counted. */
const SHOWN = 4

/** What the player is being told of, the latest first, until each is dismissed. */
export function Alerts({ alerts, onGoTo, onDismiss, onResume, settings, onSet }: AlertsProps) {
  if (alerts.length === 0) return null
  const latest = alerts.slice(-SHOWN).reverse()
  return (
    <section className="alerts" aria-label="Alerts">
      {latest.map(({ message, action }) => {
        const set = alertAction(settings, message)
        return (
          <div key={message.id} className={set === 'pause' || set === 'slow' ? 'alert stopping' : 'alert'} role="alert">
            <p>
              <strong>{KIND_LABELS[message.kind]}.</strong> {describeMessage(message)}
              {action === 'pause' && ' The clock has been paused.'}
              {action === 'slow' && ' The clock has been slowed to 1×.'}
            </p>
            <div className="alert-buttons">
              <span className="alert-for" id={`alert-for-${message.id}`}>For these:</span>
              <span className="alert-pick" role="group" aria-labelledby={`alert-for-${message.id}`}>
                {ACTION_ORDER.filter(choice => ALERT_ACTIONS.includes(choice)).map(choice => (
                  <button key={choice} type="button" aria-pressed={set === choice} onClick={() => onSet(message, choice)}>{ACTION_LABELS[choice]}</button>
                ))}
              </span>
              {message.position && <button type="button" onClick={() => onGoTo(message)}>Go to</button>}
              <button type="button" onClick={() => onDismiss([message.id])}>Dismiss</button>
              {action === 'pause' && message.kind === 'contactSighted' && <button type="button" onClick={() => onResume(message.id)}>Dismiss and resume</button>}
            </div>
          </div>
        )
      })}
      {alerts.length > 1 && (
        <div className="alert-all">
          {alerts.length > SHOWN && <span>{alerts.length - SHOWN} more</span>}
          <button type="button" onClick={() => onDismiss(alerts.map(alert => alert.message.id))}>Dismiss all</button>
        </div>
      )}
    </section>
  )
}
