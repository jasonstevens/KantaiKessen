import { useId, useState } from 'react'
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
  /** Who runs the fleet as the war opens; it can be changed at any time in the war. */
  fleet: 'player' | 'staff'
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

const FLEET_CHOICES = [
  { id: 'player', name: 'You run it', line: 'Ships wait in port' },
  { id: 'staff', name: 'The staff runs it', line: 'Sails the fleet, flies its aircraft' },
] as const

/**
 * The choices a war opens from: its start date, the player's side and who runs the fleet, each a row of keys, one to a choice, the
 * chosen one pressed in (the user's call, 12 December 2026: "instead of the start date being a dropdown, what if it
 * was a selection box ... after Pearl Harbor, after Midway, and likewise for side"). They are radio buttons, so the
 * arrow keys move along a row as they do in any.
 */
export function WarChoice({ scenarios, value, onChange }: WarChoiceProps) {
  const id = useId()
  return (
    <>
      <fieldset className="war-keys">
        <legend>Start date</legend>
        <div className="war-keys-row">
          {orderedScenarios(scenarios).map(choice => (
            <label key={choice.id} className="war-key">
              <input type="radio" className="war-key-input" name={`${id}-scenario`} value={choice.id} checked={value.scenario === choice.id} onChange={() => onChange({ ...value, scenario: choice.id })} />
              <span>
                <b>{choice.name}</b>
                <small>{startWords(choice.startTime)}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="war-keys">
        <legend>Side</legend>
        <div className="war-keys-row">
          {(['allies', 'japan'] as const).map(side => (
            <label key={side} className="war-key">
              <input type="radio" className="war-key-input" name={`${id}-side`} value={side} checked={value.side === side} onChange={() => onChange({ ...value, side })} />
              <Flag name={SIDE_FLAGS[side]} height={14} decorative />
              <b>{SIDE_LABELS[side]}</b>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="war-keys">
        <legend>Fleet</legend>
        <div className="war-keys-row">
          {FLEET_CHOICES.map(choice => (
            <label key={choice.id} className="war-key">
              <input type="radio" className="war-key-input" name={`${id}-fleet`} value={choice.id} checked={value.fleet === choice.id} onChange={() => onChange({ ...value, fleet: choice.id })} />
              <span>
                <b>{choice.name}</b>
                <small>{choice.line}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </>
  )
}

interface WhatIfToggleProps {
  whatIfs: readonly WhatIfChoice[]
  value: WarChosen
  onChange: (value: WarChosen) => void
}

/**
 * "What if …" beside "Start": a key with a box in it, that opens the what-ifs in a dialog, and is ticked, in brass,
 * when any is chosen (the user, of the plate's first look: "It's maybe not super clear that it's a button"). It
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
          {chosen && <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" />}
        </svg>
        <span>
          What if
          <span className="what-if-dots" aria-hidden>…</span>
        </span>
        {chosen && <span className="visually-hidden"> (some chosen)</span>}
      </button>
      {choosing && <WhatIfDialog whatIfs={whatIfs} chosen={value.whatIfs} onChange={ids => onChange({ ...value, whatIfs: ids })} onClose={() => setChoosing(false)} />}
    </>
  )
}
