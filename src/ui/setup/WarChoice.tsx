import { useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { ScenarioChoice, WhatIfChoice } from '../../worker/protocol.ts'
import { SIDE_LABELS } from '../labels.ts'
import { Flag, NAVY_FLAGS, SIDE_FLAGS } from '../symbols/Flag.tsx'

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

/** When a what-if's ship arrives, in words. */
function arrivesNote(time: number): string {
  return `arrives ${formatTime(time).split(',')[0]}`
}

/** The two choices a war opens from: its start date and the player's side. */
export function WarChoice({ scenarios, whatIfs, value, onChange }: WarChoiceProps) {
  // The what-ifs whose words are shown; each folds to one line.
  const [opened, setOpened] = useState<string[]>([])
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
        <fieldset className="what-ifs">
          <legend>What if</legend>
          {whatIfs.map(whatIf => {
            const open = opened.includes(whatIf.id)
            const first = whatIf.ships[0]
            return (
              <div key={whatIf.id} className="what-if">
                <label className="what-if-line">
                  <input
                    type="checkbox"
                    checked={value.whatIfs.includes(whatIf.id)}
                    onChange={event => onChange({ ...value, whatIfs: event.target.checked ? [...value.whatIfs, whatIf.id] : value.whatIfs.filter(id => id !== whatIf.id) })}
                  />
                  <Flag name={NAVY_FLAGS[whatIf.navy]} height={12} decorative />
                  <strong>{whatIf.name}</strong>
                  {first && <span className="hint">{formatTime(first.arrives).split(',')[0]}</span>}
                </label>
                <button
                  type="button"
                  className="what-if-more"
                  aria-expanded={open}
                  aria-label={`About ${whatIf.name}`}
                  title={open ? 'Hide what went otherwise' : 'What went otherwise'}
                  onClick={() => setOpened(open ? opened.filter(id => id !== whatIf.id) : [...opened, whatIf.id])}
                >
                  <svg viewBox="0 0 10 10" aria-hidden><path d={open ? 'M1 3l4 4 4-4' : 'M3 1l4 4-4 4'} fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
                </button>
                {open && (
                  <p className="what-if-about">
                    {whatIf.summary}
                    {whatIf.ships.length > 1 && <span className="hint">{whatIf.ships.map(ship => `${ship.name}, ${arrivesNote(ship.arrives)}`).join('; ')}.</span>}
                  </p>
                )}
              </div>
            )
          })}
        </fieldset>
      )}
    </>
  )
}
