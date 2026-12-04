import { MESSAGE_KINDS } from '../../sim/detect/messages.ts'
import { ALERT_ACTIONS, ALERT_FORCES, type AlertAction, type AlertForces, type AlertSettings, defaultAlertSettings } from '../../worker/alerts.ts'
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

const FORCES_LABELS: Record<AlertForces, string> = {
  own: 'Your forces',
  staff: 'Staff forces',
}

/** The order the choices are offered in: the most interrupting first. */
const ACTION_ORDER: readonly AlertAction[] = ['pause', 'slow', 'show', 'log']

/** What each kind of event does when it happens. Kept in the browser, for every war. */
export function AlertSettingsDialog({ settings, onChange, onClose }: AlertSettingsDialogProps) {
  return (
    <div className="dialog-backdrop">
      <div className="dialog alerts-dialog" role="dialog" aria-label="Alert settings">
        <h2>Alert settings</h2>
        <p className="hint">"Pause" stops the clock, "Slow to 1×" drops it to real time, "Show only" shows the alert and lets the clock run, and "Log only" just adds a line to "Messages". Each kind is set once for the forces you command and once for those left to the staff.</p>
        <div className="alert-settings">
          {MESSAGE_GROUPS.map(group => (
            <fieldset key={group}>
              <legend>{GROUP_LABELS[group]}</legend>
              <div className="alert-setting alert-setting-heads" aria-hidden="true">
                <span />
                {ALERT_FORCES.map(forces => <span key={forces}>{FORCES_LABELS[forces]}</span>)}
              </div>
              {MESSAGE_KINDS.filter(kind => GROUP_OF[kind] === group).toSorted((a, b) => KIND_LABELS[a].localeCompare(KIND_LABELS[b])).map(kind => (
                <div key={kind} className="alert-setting">
                  <span>{KIND_LABELS[kind]}</span>
                  {ALERT_FORCES.map(forces => (
                    <select key={forces} aria-label={`${KIND_LABELS[kind]}: ${FORCES_LABELS[forces].toLowerCase()}`} value={settings[forces][kind]} onChange={event => onChange({ ...settings, [forces]: { ...settings[forces], [kind]: event.target.value as AlertAction } })}>
                      {ACTION_ORDER.filter(action => ALERT_ACTIONS.includes(action)).map(action => <option key={action} value={action}>{ACTION_LABELS[action]}</option>)}
                    </select>
                  ))}
                </div>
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
