import { SavesList } from './SavesList.tsx'
import type { SaveSummary } from './saves.ts'

interface LoadDialogProps {
  onLoad: (save: SaveSummary) => Promise<void>
  onClose: () => void
}

export function LoadDialog({ onLoad, onClose }: LoadDialogProps) {
  return (
    <div className="dialog-backdrop">
      <div className="dialog wide" role="dialog" aria-label="Load game">
        <h2>Load game</h2>
        <SavesList onLoad={save => onLoad(save).then(onClose)} />
        <div className="dialog-buttons">
          <button type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
