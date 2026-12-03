import { useCallback, useEffect, useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import { type SaveSummary, deleteSave, listSaves } from './saves.ts'

interface LoadDialogProps {
  onLoad: (save: SaveSummary) => Promise<void>
  onClose: () => void
}

const SIDE_NAMES = { allies: 'Allies', japan: 'Japan' }

const savedAtFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

export function LoadDialog({ onLoad, onClose }: LoadDialogProps) {
  const [saves, setSaves] = useState<SaveSummary[]>()
  const [error, setError] = useState<string>()

  const refresh = useCallback(() => listSaves().then(setSaves), [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  function fail(reason: unknown): void {
    setError(reason instanceof Error ? reason.message : 'The saved game could not be read.')
  }

  return (
    <div className="dialog-backdrop">
      <div className="dialog wide" role="dialog" aria-label="Load game">
        <h2>Load game</h2>
        {saves?.length === 0 && <p className="hint">No saved games yet.</p>}
        {saves && saves.length > 0 && (
          <table className="saves">
            <thead>
              <tr>
                <th>Name</th>
                <th>Side</th>
                <th>Started</th>
                <th>War date</th>
                <th>Saved</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {saves.map(save => (
                <tr key={save.name}>
                  <td>{save.name}</td>
                  <td>{SIDE_NAMES[save.side]}</td>
                  <td>{formatTime(save.startTime).split(',')[0]}</td>
                  <td>{formatTime(save.warTime)}</td>
                  <td>{savedAtFormat.format(save.savedAt)}</td>
                  <td className="row-buttons">
                    <button type="button" className="primary" onClick={() => onLoad(save).then(onClose, fail)}>Load</button>
                    <button type="button" onClick={() => deleteSave(save.name).then(refresh).catch(fail)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {error && <p className="warning">{error}</p>}
        <div className="dialog-buttons">
          <button type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
