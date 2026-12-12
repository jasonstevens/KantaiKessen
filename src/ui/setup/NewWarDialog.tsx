import { useState } from 'react'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { ScenarioChoice } from '../../worker/protocol.ts'
import { WarChoice, type WarChosen, orderedScenarios } from './WarChoice.tsx'
import { whyTip } from '../help/tip.ts'

interface NewWarDialogProps {
  scenarios: readonly ScenarioChoice[]
  onClose: () => void
  onStart: (scenario: string, side: Side) => void
}

/** Chooses the start date and side of a new war, in place of the one in progress. */
export function NewWarDialog({ scenarios, onClose, onStart }: NewWarDialogProps) {
  const [chosen, setChosen] = useState<WarChosen>({ scenario: orderedScenarios(scenarios)[0]?.id ?? '', side: 'allies' })
  return (
    <div className="dialog-backdrop">
      <form
        className="dialog"
        role="dialog"
        aria-label="New war"
        onSubmit={event => {
          event.preventDefault()
          onStart(chosen.scenario, chosen.side)
          onClose()
        }}
      >
        <h2>New war</h2>
        <WarChoice scenarios={scenarios} value={chosen} onChange={setChosen} />
        <p className="hint">The war in progress is replaced. Save it first to keep it.</p>
        <div className="dialog-buttons">
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary" disabled={!chosen.scenario} {...whyTip('Start', !chosen.scenario && 'Choose where the war opens first.')}>Start</button>
        </div>
      </form>
    </div>
  )
}
