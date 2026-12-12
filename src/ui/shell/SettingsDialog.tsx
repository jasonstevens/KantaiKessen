import { setHints, useHints } from '../help/hints.ts'
import { Switch } from '../symbols/Switch.tsx'

interface SettingsDialogProps {
  onClose: () => void
}

/** The game's own settings, kept in the browser for every war. The alerts have a dialog of their own, from the bell. */
export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const hints = useHints()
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
        <div className="dialog-buttons">
          <button type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
