import { type SavesActions, SavesList } from './SavesList.tsx'

interface LoadDialogProps extends SavesActions {
  onClose: () => void
}

export function LoadDialog({ onLoad, onToFile, onFromFile, onClose }: LoadDialogProps) {
  return (
    <div className="dialog-backdrop">
      <div className="dialog saves-dialog" role="dialog" aria-label="Load game">
        <h2>Load game</h2>
        <SavesList onLoad={save => onLoad(save).then(onClose)} onToFile={onToFile} onFromFile={onFromFile} />
        <div className="dialog-buttons">
          <button type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
