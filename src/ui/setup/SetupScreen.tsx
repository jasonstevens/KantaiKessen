import { useState } from 'react'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { ScenarioChoice } from '../../worker/protocol.ts'
import { SavesList } from '../save/SavesList.tsx'
import type { SaveSummary } from '../save/saves.ts'
import { Logo } from '../shell/Logo.tsx'
import { WarChoice, type WarChosen, orderedScenarios } from './WarChoice.tsx'
import { SILHOUETTES } from '../symbols/shipSilhouettes.ts'

/** The ships on the gallery's button: a carrier, a battleship, a cruiser, a destroyer and a submarine in line ahead, to one scale, their keels level. */
const LINE_GAP = 12
const LINE_TYPES = ['fleetCarrier', 'battleship', 'heavyCruiser', 'lightCruiser', 'destroyer'] as const
const LINE_HEIGHT = Math.max(...LINE_TYPES.map(type => SILHOUETTES[type].height))
const LINE = LINE_TYPES.map((type, index) => ({ type, ...SILHOUETTES[type], x: LINE_TYPES.slice(0, index).reduce((sum, before) => sum + SILHOUETTES[before].width + LINE_GAP, 0) }))
const LINE_WIDTH = LINE.reduce((most, each) => Math.max(most, each.x + each.width), 0)

interface SetupScreenProps {
  scenarios: readonly ScenarioChoice[]
  onStart: (scenario: string, side: Side) => void
  onLoad: (save: SaveSummary) => Promise<void>
  onGallery: () => void
}

/** What the game opens on: start a war from a date and a side, or load a saved one. */
export function SetupScreen({ scenarios, onStart, onLoad, onGallery }: SetupScreenProps) {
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
      <button type="button" className="setup-gallery" aria-label="Ship gallery" onClick={onGallery}>
        <svg className="setup-gallery-line" viewBox={`0 0 ${LINE_WIDTH} ${LINE_HEIGHT + 3}`} aria-hidden>
          {LINE.map(each => <path key={each.type} d={each.path} transform={`translate(${each.x} ${LINE_HEIGHT - each.height})`} fill="currentColor" />)}
          <path d={`M0 ${LINE_HEIGHT + 1.2}H${LINE_WIDTH}`} stroke="currentColor" strokeWidth="0.5" opacity="0.5" />
        </svg>
        <span className="setup-gallery-words">
          <strong>Ship gallery</strong>
          <span>Every class in the war: her figures, her ships and what became of them, and the plan she was drawn from.</span>
        </span>
        <svg className="setup-gallery-go" viewBox="0 0 12 20" aria-hidden><path d="M2 2l8 8-8 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    </main>
  )
}
