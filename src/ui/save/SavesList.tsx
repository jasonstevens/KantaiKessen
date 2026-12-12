import { useCallback, useEffect, useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import { SIDE_LABELS } from '../labels.ts'
import { type SaveSummary, deleteSave, listSaves } from './saves.ts'

const savedAtFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

interface SavesListProps {
  onLoad: (save: SaveSummary) => Promise<void>
  /** Told the saves each time the list is read, as the front page's "Continue" needs the newest. */
  onList?: (saves: SaveSummary[]) => void
  /** The front page's narrower list: name, side and the war's date, without when it started or was saved. */
  compact?: boolean
}

/** The saved games, newest first, each with "Load" and "Delete". */
export function SavesList({ onLoad, onList, compact = false }: SavesListProps) {
  const [saves, setSaves] = useState<SaveSummary[]>()
  const [error, setError] = useState<string>()

  const refresh = useCallback(
    () =>
      listSaves().then(listed => {
        setSaves(listed)
        onList?.(listed)
      }),
    [onList],
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  function fail(reason: unknown): void {
    setError(reason instanceof Error ? reason.message : 'The saved game could not be read.')
  }

  return (
    <>
      {saves?.length === 0 && <p className="hint">No saved games yet.</p>}
      {saves && saves.length > 0 && (
        <table className="saves">
          <thead>
            <tr>
              <th>Name</th>
              <th>Side</th>
              {!compact && <th>Started</th>}
              <th>War date</th>
              {!compact && <th>Saved</th>}
              <th />
            </tr>
          </thead>
          <tbody>
            {saves.map(save => (
              <tr key={save.name}>
                <td>{save.name}</td>
                <td>{SIDE_LABELS[save.side]}</td>
                {!compact && <td>{formatTime(save.startTime).split(',')[0]}</td>}
                <td>{formatTime(save.warTime)}</td>
                {!compact && <td>{savedAtFormat.format(save.savedAt)}</td>}
                <td className="row-buttons">
                  <button type="button" className="primary" onClick={() => void onLoad(save).catch(fail)}>Load</button>
                  <button type="button" onClick={() => void deleteSave(save.name).then(refresh).catch(fail)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {error && <p className="warning">{error}</p>}
    </>
  )
}
