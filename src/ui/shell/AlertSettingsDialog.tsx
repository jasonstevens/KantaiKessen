import { useState } from 'react'
import { ALERT_KINDS, type AlertKind } from '../../sim/detect/messages.ts'
import { ALERT_ACTIONS, ALERT_FORCES, type AlertAction, type AlertForces, type AlertSettings, defaultAlertSettings } from '../../worker/alerts.ts'
import { GROUP_LABELS, KIND_LABELS, MESSAGE_GROUPS, alertGroupOf } from '../intel/describe.ts'
import { ACTION_LABELS, ACTION_ORDER } from './alertActions.ts'

interface AlertSettingsDialogProps {
  settings: AlertSettings
  onChange: (settings: AlertSettings) => void
  onClose: () => void
}

const FORCES_LABELS: Record<AlertForces, string> = {
  own: 'Your forces',
  staff: 'Staff forces',
}

const ACTIONS = ACTION_ORDER.filter(action => ALERT_ACTIONS.includes(action))

/** What each kind of event does when it happens. Kept in the browser, for every war. */
export function AlertSettingsDialog({ settings, onChange, onClose }: AlertSettingsDialogProps) {
  /** "Reset" has been pressed, and is asking whether it is meant. */
  const [asking, setAsking] = useState(false)

  function set(forces: AlertForces, kinds: readonly AlertKind[], action: AlertAction): void {
    onChange({ ...settings, [forces]: { ...settings[forces], ...Object.fromEntries(kinds.map(kind => [kind, action])) } })
  }

  return (
    <div className="dialog-backdrop">
      <div className="dialog alerts-dialog" role="dialog" aria-label="Alert settings">
        <h2>Alert settings</h2>
        <p className="hint">"Pause" stops the clock, "Slow to 1×" drops it to real time, "Show only" shows the alert for twenty seconds and lets the clock run, and "Log only" just adds a line to "Messages". Each kind is set once for the forces you command and once for those left to the staff.</p>
        <div className="alert-settings">
          {MESSAGE_GROUPS.map(group => {
            const kinds = ALERT_KINDS.filter(kind => alertGroupOf(kind) === group).toSorted((a, b) => KIND_LABELS[a].localeCompare(KIND_LABELS[b]))
            return (
              <fieldset key={group}>
                <legend>{GROUP_LABELS[group]}</legend>
                <div className="alert-setting alert-setting-heads" aria-hidden="true">
                  <span />
                  {ALERT_FORCES.map(forces => <span key={forces}>{FORCES_LABELS[forces]}</span>)}
                </div>
                <div className="alert-setting alert-setting-all">
                  <span>All of these</span>
                  {ALERT_FORCES.map(forces => {
                    const same = kinds.every(kind => settings[forces][kind] === settings[forces][kinds[0] as AlertKind])
                    return (
                      <select key={forces} aria-label={`All of ${GROUP_LABELS[group]}: ${FORCES_LABELS[forces].toLowerCase()}`} value={same ? settings[forces][kinds[0] as AlertKind] : ''} onChange={event => set(forces, kinds, event.target.value as AlertAction)}>
                        <option value="" disabled hidden>Mixed</option>
                        {ACTIONS.map(action => <option key={action} value={action}>{ACTION_LABELS[action]}</option>)}
                      </select>
                    )
                  })}
                </div>
                {kinds.map(kind => (
                  <div key={kind} className="alert-setting">
                    <span>{KIND_LABELS[kind]}</span>
                    {ALERT_FORCES.map(forces => (
                      <select key={forces} aria-label={`${KIND_LABELS[kind]}: ${FORCES_LABELS[forces].toLowerCase()}`} value={settings[forces][kind]} onChange={event => set(forces, [kind], event.target.value as AlertAction)}>
                        {ACTIONS.map(action => <option key={action} value={action}>{ACTION_LABELS[action]}</option>)}
                      </select>
                    ))}
                  </div>
                ))}
              </fieldset>
            )
          })}
        </div>
        {/* Its room is kept, so nothing moves when it asks. */}
        <div className="alert-reset-ask" role="group" aria-label="Reset" style={{ visibility: asking ? 'visible' : 'hidden' }}>
          <span>Put every kind back as it was installed?</span>
          <button type="button" onClick={() => {
            onChange(defaultAlertSettings())
            setAsking(false)
          }}>Put them back</button>
          <button type="button" onClick={() => setAsking(false)}>Keep mine</button>
        </div>
        <div className="dialog-buttons">
          <button type="button" aria-expanded={asking} onClick={() => setAsking(!asking)}>Reset</button>
          <button type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
