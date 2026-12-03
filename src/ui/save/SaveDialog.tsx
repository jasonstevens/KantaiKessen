import { useEffect, useState } from 'react'
import { type SaveSummary, listSaves } from './saves.ts'

interface SaveDialogProps {
  onSave: (name: string) => Promise<void>
  onClose: () => void
}

export function SaveDialog({ onSave, onClose }: SaveDialogProps) {
  const [name, setName] = useState('')
  const [saves, setSaves] = useState<SaveSummary[]>([])
  /** The name the player has been asked about replacing. */
  const [asked, setAsked] = useState<string>()
  const [error, setError] = useState<string>()

  useEffect(() => {
    let cancelled = false
    void listSaves().then(list => {
      if (!cancelled) setSaves(list)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const trimmed = name.trim()
  const exists = saves.some(save => save.name === trimmed)

  function submit(): void {
    if (trimmed === '') return
    if (exists && asked !== trimmed) {
      setAsked(trimmed)
      return
    }
    onSave(trimmed).then(onClose, (reason: unknown) => setError(reason instanceof Error ? reason.message : 'The game could not be saved.'))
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
            onChange={event => {
              setName(event.target.value)
              setAsked(undefined)
            }}
          />
        </label>
        {asked === trimmed && exists && <p className="warning">A save named “{trimmed}” exists. Replace it?</p>}
        {error && <p className="warning">{error}</p>}
        <div className="dialog-buttons">
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary">{asked === trimmed && exists ? 'Replace' : 'Save'}</button>
        </div>
      </form>
    </div>
  )
}
