import { useState } from 'react'
import { setHints, useHints } from '../help/hints.ts'
import { resetStaffNotes } from '../help/staffNotes.ts'
import { Switch } from '../symbols/Switch.tsx'
import { whyTip } from '../help/tip.ts'

interface SettingsDialogProps {
  onClose: () => void
}

/** The game's own settings, kept in the browser for every war. The alerts have a dialog of their own, from the bell. */
export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const hints = useHints()
  const [reset, setReset] = useState(false)
  return (
    <div className="dialog-backdrop" onClick={event => event.target === event.currentTarget && onClose()}>
      <div className="dialog settings-dialog" role="dialog" aria-label="Settings">
        <h2>Settings</h2>
        <div className="settings-row">
          <Switch
            label="Hints"
            className="layer-switch"
            mark={<span className="switch-track" aria-hidden><span className="switch-knob" /></span>}
            on={hints}
            onChange={setHints}
          />
          <p className="hint">Tooltips say what a control does, and game words are underlined to explain themselves. Off, tooltips give only names and keys. The Field Manual is there either way: press <kbd>?</kbd> or <kbd>F1</kbd>.</p>
        </div>
        <div className="settings-row">
          <p className="hint">With hints on, a staff officer's note comes into the message log the first time each kind of thing happens: a contact lost, a battle begun, a decision for damage control. Each comes once, in any war.</p>
          <button type="button" className="settings-action" disabled={reset} {...whyTip('Show staff notes again', reset && 'Done: each will come again the next time its kind of thing happens.')} onClick={() => {
            resetStaffNotes()
            setReset(true)
          }}>Show staff notes again</button>
        </div>
        <div className="dialog-buttons">
          <button type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
