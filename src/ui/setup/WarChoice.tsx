import { formatTime } from '../../sim/core/clock.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { ScenarioChoice } from '../../worker/protocol.ts'
import { SIDE_LABELS } from '../labels.ts'
import { Flag, SIDE_FLAGS } from '../symbols/Flag.tsx'

export interface WarChosen {
  scenario: string
  side: Side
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

/** The two choices a war opens from: its start date and the player's side. */
export function WarChoice({ scenarios, value, onChange }: WarChoiceProps) {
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
    </>
  )
}
