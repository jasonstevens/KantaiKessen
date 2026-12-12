import { useState } from 'react'
import type { ScenarioChoice, WhatIfChoice } from '../../worker/protocol.ts'
import { WarChoice, type WarChosen, WhatIfToggle, orderedScenarios } from './WarChoice.tsx'
import { whyTip } from '../help/tip.ts'

interface NewWarDialogProps {
  scenarios: readonly ScenarioChoice[]
  whatIfs: readonly WhatIfChoice[]
  onClose: () => void
  onStart: (chosen: WarChosen) => void
}

/** Chooses the start date and side of a new war, in place of the one in progress. */
export function NewWarDialog({ scenarios, whatIfs, onClose, onStart }: NewWarDialogProps) {
  const [chosen, setChosen] = useState<WarChosen>({ scenario: orderedScenarios(scenarios)[0]?.id ?? '', side: 'allies', whatIfs: [] })
  return (
    <div className="dialog-backdrop">
      <form
        className="dialog new-war-dialog"
        role="dialog"
        aria-label="New war"
        onSubmit={event => {
          event.preventDefault()
          onStart(chosen)
          onClose()
        }}
      >
        <h2>New war</h2>
        <WarChoice scenarios={scenarios} value={chosen} onChange={setChosen} />
        <p className="hint">The war in progress is replaced. Save it first to keep it.</p>
        <div className="dialog-buttons">
          <WhatIfToggle whatIfs={whatIfs} value={chosen} onChange={setChosen} />
          <span className="dialog-buttons-gap" />
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary" disabled={!chosen.scenario} {...whyTip('Start', !chosen.scenario && 'Choose where the war opens first.')}>Start</button>
        </div>
      </form>
    </div>
  )
}
