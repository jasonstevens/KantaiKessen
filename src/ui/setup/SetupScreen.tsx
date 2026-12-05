import { useState } from 'react'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { ScenarioChoice } from '../../worker/protocol.ts'
import { SavesList } from '../save/SavesList.tsx'
import type { SaveSummary } from '../save/saves.ts'
import { Logo } from '../shell/Logo.tsx'
import { WarChoice, type WarChosen, orderedScenarios } from './WarChoice.tsx'

interface SetupScreenProps {
  scenarios: readonly ScenarioChoice[]
  onStart: (scenario: string, side: Side) => void
  onLoad: (save: SaveSummary) => Promise<void>
}

/** What the game opens on: start a war from a date and a side, or load a saved one. */
export function SetupScreen({ scenarios, onStart, onLoad }: SetupScreenProps) {
  const [chosen, setChosen] = useState<WarChosen>()
  const value = chosen ?? { scenario: orderedScenarios(scenarios)[0]?.id ?? '', side: 'allies' }
  return (
    <main className="setup">
      <Logo />
      <p className="setup-lead">The war in the Pacific, 1941 to 1945.</p>
      <form
        className="setup-card"
        aria-label="New war"
        onSubmit={event => {
          event.preventDefault()
          onStart(value.scenario, value.side)
        }}
      >
        <h2>New war</h2>
        <WarChoice scenarios={scenarios} value={value} onChange={setChosen} />
        <div className="dialog-buttons">
          <button type="submit" className="primary" disabled={!value.scenario}>Start</button>
        </div>
      </form>
      <section className="setup-card wide" aria-label="Saved games">
        <h2>Saved games</h2>
        <SavesList onLoad={onLoad} />
      </section>
    </main>
  )
}
