import type { MessageView } from '../../sim/view.ts'
import { KIND_LABELS, describeMessage } from '../intel/describe.ts'
import type { Alert } from '../sim/useSim.ts'

interface AlertsProps {
  alerts: readonly Alert[]
  onGoTo: (message: MessageView) => void
  onDismiss: (messageIds: number[]) => void
  /** "Dismiss and resume": the alert goes and the clock it paused runs again. */
  onResume: (messageId: number) => void
  /** "Don't stop for these": the message's kind is only shown from now on, for forces run as its were. */
  onShowOnly: (message: MessageView) => void
}

/** The alerts on screen at once; the rest are counted. */
const SHOWN = 4

/** What the player is being told of, the latest first, until each is dismissed. */
export function Alerts({ alerts, onGoTo, onDismiss, onResume, onShowOnly }: AlertsProps) {
  if (alerts.length === 0) return null
  const latest = alerts.slice(-SHOWN).reverse()
  return (
    <section className="alerts" aria-label="Alerts">
      {latest.map(({ message, action }) => (
        <div key={message.id} className={action === 'show' ? 'alert' : 'alert stopping'} role="alert">
          <p>
            <strong>{KIND_LABELS[message.kind]}.</strong> {describeMessage(message)}
            {action === 'pause' && ' The clock has been paused.'}
            {action === 'slow' && ' The clock has been slowed to 1×.'}
          </p>
          <div className="alert-buttons">
            {message.position && <button type="button" onClick={() => onGoTo(message)}>Go to</button>}
            {action !== 'show' && <button type="button" onClick={() => onShowOnly(message)}>Don't stop for these</button>}
            <button type="button" onClick={() => onDismiss([message.id])}>Dismiss</button>
            {action === 'pause' && message.kind === 'contactSighted' && <button type="button" onClick={() => onResume(message.id)}>Dismiss and resume</button>}
          </div>
        </div>
      ))}
      {alerts.length > 1 && (
        <div className="alert-all">
          {alerts.length > SHOWN && <span>{alerts.length - SHOWN} more</span>}
          <button type="button" onClick={() => onDismiss(alerts.map(alert => alert.message.id))}>Dismiss all</button>
        </div>
      )}
    </section>
  )
}
