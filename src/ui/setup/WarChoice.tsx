import { useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { ScenarioChoice, WhatIfChoice } from '../../worker/protocol.ts'
import { whyTip } from '../help/tip.ts'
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
  value: WarChosen
  onChange: (value: WarChosen) => void
}

/** The scenarios in date order, as the choice lists them. */
export function orderedScenarios(scenarios: readonly ScenarioChoice[]): ScenarioChoice[] {
  return [...scenarios].sort((a, b) => a.startTime - b.startTime)
}

/** When a war opens, as its choice gives it: the day alone when it opens at midnight GMT, as all of them do now. */
function startWords(time: number): string {
  const words = formatTime(time)
  return words.endsWith(', 00:00') ? words.slice(0, -', 00:00'.length) : `${words} GMT`
}

/** The two choices a war opens from: its start date and the player's side. */
export function WarChoice({ scenarios, value, onChange }: WarChoiceProps) {
  return (
    <>
      <label className="field">
        <span>Start date</span>
        <select value={value.scenario} onChange={event => onChange({ ...value, scenario: event.target.value })}>
          {orderedScenarios(scenarios).map(choice => (
            <option key={choice.id} value={choice.id}>{choice.name}: {startWords(choice.startTime)}</option>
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
    </>
  )
}

interface WhatIfToggleProps {
  whatIfs: readonly WhatIfChoice[]
  value: WarChosen
  onChange: (value: WarChosen) => void
}

/**
 * "What if" beside "Start": a box that opens the what-ifs in a dialog, and is ticked, in brass, when any is chosen. It
 * doesn't say which (the user's call, 12 December 2026: "it doesn't need to show what's being selected, just that
 * something has been selected").
 */
export function WhatIfToggle({ whatIfs, value, onChange }: WhatIfToggleProps) {
  const [choosing, setChoosing] = useState(false)
  const chosen = value.whatIfs.length > 0
  return (
    <>
      <button type="button" className={chosen ? 'what-if-toggle chosen' : 'what-if-toggle'} aria-haspopup="dialog" disabled={whatIfs.length === 0} {...whyTip('What if', whatIfs.length === 0 && 'No what-ifs are written yet.')} onClick={() => setChoosing(true)}>
        <svg className="what-if-box" viewBox="0 0 16 16" aria-hidden>
          <rect x="1" y="1" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" />
          {chosen && <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />}
        </svg>
        What if
        {chosen && <span className="visually-hidden"> (some chosen)</span>}
      </button>
      {choosing && <WhatIfDialog whatIfs={whatIfs} chosen={value.whatIfs} onChange={ids => onChange({ ...value, whatIfs: ids })} onClose={() => setChoosing(false)} />}
    </>
  )
}
