import { useEffect, useState } from 'react'
import { COMPRESSIONS } from '../worker/protocol.ts'
import { Chart } from './chart/Chart.tsx'
import { BasePanel } from './panels/BasePanel.tsx'
import { TaskForcePanel } from './panels/TaskForcePanel.tsx'
import { LoadDialog } from './save/LoadDialog.tsx'
import { SaveDialog } from './save/SaveDialog.tsx'
import { readSave, writeSave } from './save/saves.ts'
import { NewWarDialog } from './setup/NewWarDialog.tsx'
import { TopBar } from './shell/TopBar.tsx'
import { useSim } from './sim/useSim.ts'

export function App() {
  const sim = useSim()
  const { view, paused, compression, setPaused, setCompression } = sim
  const [selectedId, setSelectedId] = useState<number>()
  const [selectedBaseId, setSelectedBaseId] = useState<string>()
  const [placing, setPlacing] = useState(false)
  const [dialog, setDialog] = useState<'save' | 'load' | 'newWar'>()
  /** The task forces there were when one was placed, so the new one can be selected when it appears. */
  const [placedAmong, setPlacedAmong] = useState<number[]>()
  /** The refusal the player has dismissed, by its count. */
  const [dismissed, setDismissed] = useState(0)

  // Space pauses; plus and minus change compression. Not while typing in a field or a dialog.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || dialog) return
      const index = COMPRESSIONS.indexOf(compression)
      if (event.key === ' ') {
        event.preventDefault()
        setPaused(!paused)
      } else if ((event.key === '+' || event.key === '=') && index < COMPRESSIONS.length - 1) {
        setCompression(COMPRESSIONS[index + 1]!)
      } else if (event.key === '-' && index > 0) {
        setCompression(COMPRESSIONS[index - 1]!)
      } else if (event.key === 'Escape') {
        setPlacing(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [paused, compression, dialog, setPaused, setCompression])

  // A task force just placed is selected as soon as the simulation shows it.
  const placed = placedAmong && view?.taskForces.find(taskForce => !placedAmong.includes(taskForce.id))
  if (placed) {
    setPlacedAmong(undefined)
    setSelectedId(placed.id)
  }

  if (!view) return <p className="loading">Loading the chart…</p>

  const selected = view.taskForces.find(taskForce => taskForce.id === selectedId)
  const selectedBase = selected ? undefined : view.bases.find(base => base.id === selectedBaseId)
  const refusal = sim.refusal && sim.refusal.count > dismissed ? sim.refusal : undefined

  return (
    <div className="app">
      <TopBar
        time={view.time}
        paused={paused}
        compression={compression}
        placing={placing}
        onPaused={setPaused}
        onCompression={setCompression}
        onPlacing={setPlacing}
        onNewWar={() => setDialog('newWar')}
        onSave={() => setDialog('save')}
        onLoad={() => setDialog('load')}
      />
      <main className="main">
        <Chart
          taskForces={view.taskForces}
          bases={view.bases}
          side={view.side}
          selectedId={selectedId}
          selectedBaseId={selectedBase?.id}
          placing={placing}
          onSelect={(taskForceId, baseId) => {
            setSelectedId(taskForceId)
            setSelectedBaseId(baseId)
          }}
          onPlace={position => {
            sim.send({ type: 'AddTaskForce', side: view.side, name: `Task force ${view.taskForces.length + 1}`, position })
            setPlacedAmong(view.taskForces.map(taskForce => taskForce.id))
            setPlacing(false)
          }}
          onDestination={destination => {
            if (selected) sim.send({ type: 'SetRoute', taskForceId: selected.id, destination })
          }}
        />
        {selected && (
          <TaskForcePanel
            key={selected.id}
            taskForce={selected}
            time={view.time}
            onSpeed={knots => sim.send({ type: 'SetSpeed', taskForceId: selected.id, knots })}
            onClearRoute={() => sim.send({ type: 'ClearRoute', taskForceId: selected.id })}
          />
        )}
        {selectedBase && <BasePanel key={selectedBase.id} base={selectedBase} side={view.side} />}
        {placing && <p className="banner">Click the chart to place a task force. Escape cancels.</p>}
        {refusal && (
          <p className="banner refusal" role="alert">
            {refusal.reason}
            <button type="button" onClick={() => setDismissed(refusal.count)}>Dismiss</button>
          </p>
        )}
      </main>
      {dialog === 'save' && (
        <SaveDialog
          onClose={() => setDialog(undefined)}
          onSave={async name => {
            const saved = await sim.snapshot()
            await writeSave(name, saved.state, saved.side)
          }}
        />
      )}
      {dialog === 'newWar' && (
        <NewWarDialog
          scenarios={sim.scenarios}
          onClose={() => setDialog(undefined)}
          onStart={(scenario, side) => {
            setSelectedId(undefined)
            setSelectedBaseId(undefined)
            sim.newWar(scenario, side)
          }}
        />
      )}
      {dialog === 'load' && (
        <LoadDialog
          onClose={() => setDialog(undefined)}
          onLoad={async save => {
            const state = await readSave(save.name)
            if (!state) throw new Error('That saved game is no longer there.')
            setSelectedId(undefined)
            sim.load({ state, side: save.side })
          }}
        />
      )}
    </div>
  )
}
