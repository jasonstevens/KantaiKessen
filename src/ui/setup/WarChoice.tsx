import { useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { ScenarioChoice, WhatIfChoice } from '../../worker/protocol.ts'
import { SIDE_LABELS } from '../labels.ts'
import { Flag, SIDE_FLAGS } from '../symbols/Flag.tsx'
import { WhatIfDialog } from './WhatIfDialog.tsx'

export interface WarChosen {
  scenario: string
  side: Side
  /** The what-ifs whose ships come into the war, by id. */
  whatIfs: string[]
}

interface WarChoiceProps {
  scenarios: readonly ScenarioChoice[]
  whatIfs: readonly WhatIfChoice[]
  value: WarChosen
  onChange: (value: WarChosen) => void
}

/** The scenarios in date order, as the choice lists them. */
export function orderedScenarios(scenarios: readonly ScenarioChoice[]): ScenarioChoice[] {
  return [...scenarios].sort((a, b) => a.startTime - b.startTime)
}

/** The what-ifs chosen, in words: "None", the one's name, or how many. */
function chosenNote(whatIfs: readonly WhatIfChoice[], chosen: readonly string[]): string {
  const named = whatIfs.filter(whatIf => chosen.includes(whatIf.id))
  if (named.length === 0) return 'None'
  return named.length === 1 ? (named[0] as WhatIfChoice).name : `${named.length} chosen`
}

/** The two choices a war opens from: its start date and the player's side. */
export function WarChoice({ scenarios, whatIfs, value, onChange }: WarChoiceProps) {
  const [choosing, setChoosing] = useState(false)
  return (
    <>
      <label className="field">
        <span>Start date</span>
        <select value={value.scenario} onChange={event => onChange({ ...value, scenario: event.target.value })}>
          {orderedScenarios(scenarios).map(choice => (
            <option key={choice.id} value={choice.id}>{choice.name}: {formatTime(choice.startTime)} GMT</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Side</span>
        <Flag name={SIDE_FLAGS[value.side]} height={20} decorative />
        <select value={value.side} onChange={event => onChange({ ...value, side: event.target.value as Side })}>
          <option value="allies">{SIDE_LABELS.allies}</option>
          <option value="japan">{SIDE_LABELS.japan}</option>
        </select>
      </label>
      {whatIfs.length > 0 && (
        <div className="field">
          <span>What if</span>
          <button type="button" className="what-if-open" aria-haspopup="dialog" onClick={() => setChoosing(true)}>
            {chosenNote(whatIfs, value.whatIfs)}
          </button>
        </div>
      )}
      {choosing && <WhatIfDialog whatIfs={whatIfs} chosen={value.whatIfs} onChange={ids => onChange({ ...value, whatIfs: ids })} onClose={() => setChoosing(false)} />}
    </>
  )
}
