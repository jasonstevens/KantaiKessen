import { useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { ScenarioChoice } from '../../worker/protocol.ts'
import { SIDE_LABELS } from '../labels.ts'

interface NewWarDialogProps {
  scenarios: readonly ScenarioChoice[]
  onClose: () => void
  onStart: (scenario: string, side: Side) => void
}

/** Chooses the start date and side of a new war. */
export function NewWarDialog({ scenarios, onClose, onStart }: NewWarDialogProps) {
  const ordered = [...scenarios].sort((a, b) => a.startTime - b.startTime)
  const [scenario, setScenario] = useState(ordered[0]?.id ?? '')
  const [side, setSide] = useState<Side>('allies')
  return (
    <div className="dialog-backdrop">
      <form
        className="dialog"
        role="dialog"
        aria-label="New war"
        onSubmit={event => {
          event.preventDefault()
          onStart(scenario, side)
          onClose()
        }}
      >
        <h2>New war</h2>
        <label className="field">
          <span>Start date</span>
          <select value={scenario} onChange={event => setScenario(event.target.value)}>
            {ordered.map(choice => (
              <option key={choice.id} value={choice.id}>{choice.name}: {formatTime(choice.startTime)} GMT</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Side</span>
          <select value={side} onChange={event => setSide(event.target.value as Side)}>
            <option value="allies">{SIDE_LABELS.allies}</option>
            <option value="japan">{SIDE_LABELS.japan}</option>
          </select>
        </label>
        <p className="hint">The war in progress is replaced. Save it first to keep it.</p>
        <div className="dialog-buttons">
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary" disabled={!scenario}>Start</button>
        </div>
      </form>
    </div>
  )
}
