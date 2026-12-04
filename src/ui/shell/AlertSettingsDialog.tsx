import { MESSAGE_KINDS } from '../../sim/detect/messages.ts'
import { ALERT_ACTIONS, type AlertAction, type AlertSettings, defaultAlertSettings } from '../../worker/alerts.ts'
import { GROUP_LABELS, GROUP_OF, KIND_LABELS, MESSAGE_GROUPS } from '../intel/describe.ts'

interface AlertSettingsDialogProps {
  settings: AlertSettings
  onChange: (settings: AlertSettings) => void
  onClose: () => void
}

/** One per line, in name order. */
const ACTION_LABELS: Record<AlertAction, string> = {
  log: 'Log only',
  pause: 'Pause',
  show: 'Show only',
  slow: 'Slow to 1×',
}

/** The order the choices are offered in: the most interrupting first. */
const ACTION_ORDER: readonly AlertAction[] = ['pause', 'slow', 'show', 'log']

/** What each kind of event does when it happens. Kept in the browser, for every war. */
export function AlertSettingsDialog({ settings, onChange, onClose }: AlertSettingsDialogProps) {
  return (
    <div className="dialog-backdrop">
      <div className="dialog" role="dialog" aria-label="Alert settings">
        <h2>Alert settings</h2>
        <p className="hint">"Pause" stops the clock, "Slow to 1×" drops it to real time, "Show only" shows the alert and lets the clock run, and "Log only" just adds a line to "Messages".</p>
        <div className="alert-settings">
          {MESSAGE_GROUPS.map(group => (
            <fieldset key={group}>
              <legend>{GROUP_LABELS[group]}</legend>
              {MESSAGE_KINDS.filter(kind => GROUP_OF[kind] === group).toSorted((a, b) => KIND_LABELS[a].localeCompare(KIND_LABELS[b])).map(kind => (
                <label key={kind} className="alert-setting">
                  <span>{KIND_LABELS[kind]}</span>
                  <select value={settings[kind]} onChange={event => onChange({ ...settings, [kind]: event.target.value as AlertAction })}>
                    {ACTION_ORDER.filter(action => ALERT_ACTIONS.includes(action)).map(action => <option key={action} value={action}>{ACTION_LABELS[action]}</option>)}
                  </select>
                </label>
              ))}
            </fieldset>
          ))}
        </div>
        <div className="dialog-buttons">
          <button type="button" onClick={() => onChange(defaultAlertSettings())}>Reset</button>
          <button type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
