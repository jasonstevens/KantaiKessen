import { type DragEvent, useCallback, useEffect, useRef, useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import { type SaveSummary, deleteSave, listSaves, saveTitle, warDay } from '../../worker/saves.ts'
import { tip } from '../help/tip.ts'
import { SIDE_LABELS } from '../labels.ts'

const savedAtFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

export interface SavesActions {
  onLoad: (save: SaveSummary) => Promise<void>
  /** "Save to file": hands the player a file of the save. */
  onToFile: (save: SaveSummary) => Promise<void>
  /** Adds the war in a file to the saves, and says what it was called there; refused with the reason. */
  onFromFile: (file: Blob) => Promise<string>
}

interface SavesListProps extends SavesActions {
  /** Told the saves each time the list is read, as the front page's "Continue" needs the newest. */
  onList?: (saves: SaveSummary[]) => void
  /** The front page's narrower list: each save's side and war date are under its name, and on an autosave when it was saved. */
  compact?: boolean
}

/** Whether what is being dragged is a file, not a piece of the page. */
function holdsFile(event: { dataTransfer: DataTransfer | null }): boolean {
  return event.dataTransfer?.types.includes('Files') ?? false
}

/**
 * The saved games, newest first, the player's own and the autosaves, each with "Load", "Save to file" and "Delete".
 * Under them "Load from a file", which a file can also be dropped on the list for.
 */
export function SavesList({ onLoad, onToFile, onFromFile, onList, compact = false }: SavesListProps) {
  const [saves, setSaves] = useState<SaveSummary[]>()
  /** What came of the last thing asked, said beside "Load from a file", where its room is kept. */
  const [said, setSaid] = useState<{ words: string; warning?: boolean }>()
  const [over, setOver] = useState(false)
  const chooser = useRef<HTMLInputElement>(null)

  const refresh = useCallback(
    () =>
      listSaves().then(listed => {
        setSaves(listed)
        onList?.(listed)
      }),
    [onList],
  )

  function fail(reason: unknown): void {
    setSaid({ words: reason instanceof Error ? reason.message : 'The saved game could not be read.', warning: true })
  }

  useEffect(() => {
    refresh().catch(() => setSaid({ words: 'The browser would not open the saved games. It may be set to keep nothing for this site.', warning: true }))
  }, [refresh])

  // A file let go beside the list must not have the browser leave the game to open it.
  useEffect(() => {
    const keep = (event: globalThis.DragEvent): void => {
      if (holdsFile(event)) event.preventDefault()
    }
    window.addEventListener('dragover', keep)
    window.addEventListener('drop', keep)
    return () => {
      window.removeEventListener('dragover', keep)
      window.removeEventListener('drop', keep)
    }
  }, [])

  /** Does what a button asks, then reads the list again whatever came of it: an autosave may have gone meanwhile. */
  function act(work: Promise<string | void>): void {
    setSaid(undefined)
    work.then(words => words !== undefined && setSaid({ words }), fail).then(refresh).catch(fail)
  }

  function open(files: FileList | null): void {
    const file = files?.[0]
    if (!file) return
    act(files.length > 1 ? Promise.reject(new Error('Load one file at a time.')) : onFromFile(file).then(name => `Added as “${name}”.`))
  }

  const drop = {
    onDragOver: (event: DragEvent) => {
      if (holdsFile(event)) setOver(true)
    },
    onDragLeave: (event: DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false)
    },
    onDrop: (event: DragEvent) => {
      if (!holdsFile(event)) return
      event.preventDefault()
      setOver(false)
      open(event.dataTransfer.files)
    },
  }

  return (
    <div className={over ? 'saves-box over' : 'saves-box'} {...drop}>
      <div className="saves-scroll">
        {saves?.length === 0 && <p className="hint">No saved games yet.</p>}
        {saves && saves.length > 0 && (
          <table className="saves">
            {!compact && (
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
            )}
            <tbody>
              {saves.map(save => (
                <tr key={save.name} className={save.autosave ? 'autosave' : undefined}>
                  <td className="save-name">{saveTitle(save)}</td>
                  {compact && (
                    <td className="save-dates">
                      <span>{SIDE_LABELS[save.side]}, {warDay(save.warTime)}</span>
                      {save.autosave && <span>Saved {savedAtFormat.format(save.savedAt)}</span>}
                    </td>
                  )}
                  {!compact && <td>{SIDE_LABELS[save.side]}</td>}
                  {!compact && <td>{warDay(save.startTime)}</td>}
                  {!compact && <td>{formatTime(save.warTime)}</td>}
                  {!compact && <td>{savedAtFormat.format(save.savedAt)}</td>}
                  <td className="save-buttons">
                    <div className="row-buttons">
                      <button type="button" className="primary" onClick={() => act(onLoad(save))}>Load</button>
                      <button type="button" {...tip('Save to file', { line: 'A copy to keep outside the browser, or to take to another machine.' })} onClick={() => act(onToFile(save))}>{compact ? 'To file' : 'Save to file'}</button>
                      <button type="button" onClick={() => act(deleteSave(save.name))}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="saves-foot">
        <button type="button" {...tip('Load from a file', { line: 'Adds a war saved to a file to the list. It replaces nothing.' })} onClick={() => chooser.current?.click()}>Load from a file</button>
        <input
          ref={chooser}
          type="file"
          hidden
          aria-label="Saved game file"
          onChange={event => {
            open(event.target.files)
            // So the same file can be chosen again.
            event.target.value = ''
          }}
        />
        <p className={said?.warning ? 'saves-said warning' : 'saves-said'} role="status">{said?.words ?? 'or drop it here'}</p>
      </div>
    </div>
  )
}
