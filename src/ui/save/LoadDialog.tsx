import { useCloseKey } from '../help/useCloseKey.ts'
import { useAutosave } from './autosaveSetting.ts'
import { replacedNote } from './replacedNote.ts'
import { type SavesActions, SavesList } from './SavesList.tsx'

interface LoadDialogProps extends SavesActions {
  /** The war in progress has stopped on an error, so it isn't saved as it is replaced. */
  stopped: boolean
  onClose: () => void
}

export function LoadDialog({ onLoad, onToFile, onFromFile, stopped, onClose }: LoadDialogProps) {
  const autosave = useAutosave()
  useCloseKey(onClose)
  return (
    <div className="dialog-backdrop">
      <div className="dialog saves-dialog" role="dialog" aria-label="Load game">
        <h2>Load game</h2>
        <SavesList onLoad={save => onLoad(save).then(onClose)} onToFile={onToFile} onFromFile={onFromFile} />
        <p className="hint">{replacedNote(autosave, stopped)}</p>
        <div className="dialog-buttons">
          <button type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
