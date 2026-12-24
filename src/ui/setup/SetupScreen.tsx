import { type CSSProperties, useState } from 'react'
import type { ScenarioChoice, WhatIfChoice } from '../../worker/protocol.ts'
import { type SaveSummary, nameAndDay, saveTitle } from '../../worker/saves.ts'
import { type SavesActions, SavesList } from '../save/SavesList.tsx'
import { Logo } from '../shell/Logo.tsx'
import { WarChoice, type WarChosen, WhatIfToggle, orderedScenarios } from './WarChoice.tsx'
import { FrontPhotos } from './FrontPhotos.tsx'
import { SILHOUETTES } from '../symbols/shipSilhouettes.ts'
import { whyTip } from '../help/tip.ts'

/** The ships on the gallery's button: a carrier, a battleship, a cruiser, a destroyer and a submarine in line ahead, to one scale, their keels level. */
const LINE_GAP = 12
const LINE_TYPES = ['fleetCarrier', 'battleship', 'heavyCruiser', 'lightCruiser', 'destroyer'] as const
const LINE_HEIGHT = Math.max(...LINE_TYPES.map(type => SILHOUETTES[type].height))
const LINE = LINE_TYPES.map((type, index) => ({ type, ...SILHOUETTES[type], x: LINE_TYPES.slice(0, index).reduce((sum, before) => sum + SILHOUETTES[before].width + LINE_GAP, 0) }))
const LINE_WIDTH = LINE.reduce((most, each) => Math.max(most, each.x + each.width), 0)

/** What the menu can show in its one slot, in the menu's order. */
const CHOICES = [
  { id: 'new', name: 'New war' },
  { id: 'saves', name: 'Saved games' },
  { id: 'gallery', name: 'Ship gallery' },
] as const
type Choice = (typeof CHOICES)[number]['id']

interface SetupScreenProps extends SavesActions {
  scenarios: readonly ScenarioChoice[]
  whatIfs: readonly WhatIfChoice[]
  onStart: (chosen: WarChosen) => void
  onGallery: () => void
}

/**
 * What the game opens on, the front page: period photographs behind the whole screen, the logo in their sky, and a
 * menu at the lower left. "Continue" loads the newest save; the rest each show what they hold in one slot below the
 * menu, the same size whichever is chosen.
 */
export function SetupScreen({ scenarios, whatIfs, onStart, onLoad, onToFile, onFromFile, onGallery }: SetupScreenProps) {
  const [chosen, setChosen] = useState<WarChosen>()
  const [choice, setChoice] = useState<Choice>('new')
  const [saves, setSaves] = useState<SaveSummary[]>()
  const [held, setHeld] = useState(false)
  const [continueError, setContinueError] = useState<string>()
  const value = chosen ?? { scenario: orderedScenarios(scenarios)[0]?.id ?? '', side: 'allies', fleet: 'player', whatIfs: [] }
  const latest = saves?.[0]

  return (
    <main className="front" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}>
      <div className="front-stage">
        <FrontPhotos held={held} />
        <header className="front-head">
          <Logo />
          <p className="front-lead">The war in the Pacific, 1941 to 1945</p>
        </header>
        <nav className="front-menu" aria-label="Front page">
          <button
            type="button"
            className="front-item"
            disabled={!latest} {...whyTip('Continue', !latest && 'There is no saved game yet.')}
            onClick={() => {
              if (!latest) return
              setContinueError(undefined)
              onLoad(latest).catch((reason: unknown) => setContinueError(reason instanceof Error ? reason.message : 'The saved game could not be read.'))
            }}
          >
            Continue
            <small>{continueError ?? (latest ? nameAndDay(saveTitle(latest), latest.warTime) : 'No saved game yet')}</small>
          </button>
          <div role="tablist" aria-label="Front page" aria-orientation="vertical">
            {CHOICES.map(each => (
              <button
                key={each.id}
                id={`front-tab-${each.id}`}
                type="button"
                role="tab"
                className="front-item"
                aria-selected={choice === each.id}
                aria-controls={`front-panel-${each.id}`}
                onClick={() => setChoice(each.id)}
              >
                {each.name}
              </button>
            ))}
          </div>
          <div className="front-slot">
            {/* The plate's four screws, each turned its own way. */}
            {[30, -60, 80, 10].map((turn, index) => <i key={turn} className={`front-screw at-${index}`} style={{ '--turn': `${turn}deg` } as CSSProperties} aria-hidden />)}
            <div id="front-panel-new" role="tabpanel" aria-labelledby="front-tab-new" hidden={choice !== 'new'}>
              <form
                className="front-new"
                aria-label="New war"
                onSubmit={event => {
                  event.preventDefault()
                  onStart(value)
                }}
              >
                <div className="front-new-choice">
                  <WarChoice scenarios={scenarios} value={value} onChange={setChosen} />
                </div>
                <div className="front-new-buttons">
                  <WhatIfToggle whatIfs={whatIfs} value={value} onChange={setChosen} />
                  <button type="submit" className="front-go" disabled={!value.scenario} {...whyTip('Start', !value.scenario && 'Choose where the war opens first.')}>Start</button>
                </div>
              </form>
            </div>
            <div id="front-panel-saves" role="tabpanel" aria-labelledby="front-tab-saves" className="front-saves" hidden={choice !== 'saves'}>
              <SavesList onLoad={onLoad} onToFile={onToFile} onFromFile={onFromFile} onList={setSaves} compact />
            </div>
            <div id="front-panel-gallery" role="tabpanel" aria-labelledby="front-tab-gallery" hidden={choice !== 'gallery'}>
              <button type="button" className="setup-gallery" onClick={onGallery}>
                <svg className="setup-gallery-line" viewBox={`0 0 ${LINE_WIDTH} ${LINE_HEIGHT + 3}`} aria-hidden>
                  {LINE.map(each => <path key={each.type} d={each.path} transform={`translate(${each.x} ${LINE_HEIGHT - each.height})`} fill="currentColor" />)}
                  <path d={`M0 ${LINE_HEIGHT + 1.2}H${LINE_WIDTH}`} stroke="currentColor" strokeWidth="0.5" opacity="0.5" />
                </svg>
                <span className="setup-gallery-words">
                  <strong>Open the ship gallery</strong>
                </span>
                <svg className="setup-gallery-go" viewBox="0 0 12 20" aria-hidden><path d="M2 2l8 8-8 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </div>
          </div>
        </nav>
      </div>
    </main>
  )
}
