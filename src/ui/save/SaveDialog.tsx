import { useEffect, useState } from 'react'
import { type SaveSummary, listSaves } from '../../worker/saves.ts'
import { tip, whyTip } from '../help/tip.ts'
import { useCloseKey } from '../help/useCloseKey.ts'

interface SaveDialogProps {
  /** The name this war was last saved or loaded under, offered again. */
  offered: string | undefined
  onSave: (name: string) => Promise<void>
  /** Hands the player a file of the war as it is now, under a name. */
  onToFile: (name: string) => Promise<void>
  onClose: () => void
}

export function SaveDialog({ offered, onSave, onToFile, onClose }: SaveDialogProps) {
  const [name, setName] = useState(offered ?? '')
  const [saves, setSaves] = useState<SaveSummary[]>([])
  /** The name the player has been asked about replacing. */
  const [asked, setAsked] = useState<string>()
  const [error, setError] = useState<string>()

  useCloseKey(onClose)
  useEffect(() => {
    let cancelled = false
    listSaves().then(list => {
      if (!cancelled) setSaves(list)
    }, () => {
      // Saving says what is wrong, when it is tried.
    })
    return () => {
      cancelled = true
    }
  }, [])

  const trimmed = name.trim()
  const exists = saves.some(save => save.name === trimmed)

  function fail(reason: unknown): void {
    setError(reason instanceof Error ? reason.message : 'The game could not be saved.')
  }

  function submit(): void {
    if (trimmed === '') return
    if (exists && asked !== trimmed) {
      setAsked(trimmed)
      return
    }
    onSave(trimmed).then(onClose, fail)
  }

  return (
    <div className="dialog-backdrop">
      <form
        className="dialog"
        role="dialog"
        aria-label="Save game"
        onSubmit={event => {
          event.preventDefault()
          submit()
        }}
      >
        <h2>Save game</h2>
        <label className="field">
          <span>Name</span>
          <input
            autoFocus
            required
            value={name}
            // The name offered is replaced by the first letter typed.
            onFocus={event => event.target.select()}
            onChange={event => {
              setName(event.target.value)
              setAsked(undefined)
            }}
          />
        </label>
        {asked === trimmed && exists && <p className="warning">A save named “{trimmed}” exists. Replace it?</p>}
        {error && <p className="warning">{error}</p>}
        <div className="dialog-buttons">
          <button type="button" disabled={trimmed === ''} {...(trimmed === '' ? whyTip('Save to file', 'Give it a name first.') : tip('Save to file', { line: 'A copy to keep outside the browser, or to take to another machine. It is not added to the saved games.' }))} onClick={() => void onToFile(trimmed).then(onClose, fail)}>Save to file</button>
          <span className="dialog-buttons-gap" />
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary">{asked === trimmed && exists ? 'Replace' : 'Save'}</button>
        </div>
      </form>
    </div>
  )
}
