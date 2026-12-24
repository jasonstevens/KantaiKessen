import { useState } from 'react'
import type { BattleOrdersChange } from '../../sim/command.ts'
import { FORMATIONS, type Formation } from '../../sim/unit/taskForce.ts'
import type { ContactView, TaskForceView } from '../../sim/view.ts'
import { formatBearing } from '../format.ts'
import { describeEstimate } from '../intel/describe.ts'
import { tip } from '../help/tip.ts'

interface BattleOrdersProps {
  taskForce: TaskForceView
  /** The contacts the side holds, which the task force can be told to fire on. */
  contacts: readonly ContactView[]
  time: number
  onOrders: (orders: BattleOrdersChange) => void
  onLaunchTorpedoes: () => void
  onBattleView: () => void
  /** Whether the chart is following the force in its battle. */
  battleView?: boolean | undefined
}

/** One per line, in name order. */
/** What a force fighting on its own is doing, one per line, in name order. */
const MODE_WORDS: Record<NonNullable<TaskForceView['battle']>['mode'], string> = {
  close: 'closing',
  engage: 'engaging',
  openOut: 'opening the range',
  orders: 'as ordered',
  retire: 'retiring',
}

const FORMATION_LABELS: Record<Formation, string> = {
  abreast: 'Line abreast',
  column: 'Column',
  screen: 'Column with destroyer screen',
}

/** How long action stations takes to read as a duration. */
function seconds(until: number, time: number): string {
  const left = Math.max(0, Math.round(until - time))
  return left >= 60 ? `${Math.ceil(left / 60)} min` : `${left} s`
}

/** A task force's orders in action: its course and speed, formation, target, and whether it fires. */
export function BattleOrders({ taskForce, contacts, time, onOrders, onLaunchTorpedoes, onBattleView, battleView = false }: BattleOrdersProps) {
  const [course, setCourse] = useState<string>()
  const [speed, setSpeed] = useState<string>()
  const orders = taskForce.orders
  const auto = orders?.auto ?? false
  const held = contacts.filter(contact => contact.held)

  function enterCourse(): void {
    if (course === undefined) return
    if (course.trim() === '') onOrders({ heading: null })
    else if (Number(course) >= 0 && Number(course) < 360) onOrders({ heading: Number(course) })
    setCourse(undefined)
  }

  function enterSpeed(): void {
    if (speed === undefined) return
    if (speed.trim() === '') onOrders({ speedKnots: null })
    else if (Number(speed) >= 0) onOrders({ speedKnots: Number(speed) })
    setSpeed(undefined)
  }

  return (
    <section className="battle-orders" aria-label="Battle orders">
      <h3>In action</h3>
      {taskForce.readyAt !== undefined && taskForce.readyAt > time && <p className="warning">Closing up at action stations: guns ready in {seconds(taskForce.readyAt, time)}.</p>}
      <div className="panel-buttons">
        <button type="button" aria-pressed={battleView} {...tip('Battle view', { line: 'Close in on the force, and stay with it until the chart is dragged or this is pressed again.' })} onClick={onBattleView}>Battle view</button>
      </div>
      <label className="check">
        <input type="checkbox" checked={auto} onChange={event => onOrders({ auto: event.target.checked })} />
        Fight on its own
      </label>
      {auto ? (
        <p className="hint">Its admiral closes, engages, opens the range or retires on their own judgement: {MODE_WORDS[taskForce.battle?.mode ?? 'close']}, steering {formatBearing(taskForce.battle?.heading ?? taskForce.heading)}.</p>
      ) : (
        <>
          <div className="conn-fields">
            <label className="field">
              <span>Course (degrees)</span>
              <input type="number" min={0} max={359} step={1} placeholder="Its route" value={course ?? (orders?.heading === undefined ? '' : Math.round(orders.heading))} onChange={event => setCourse(event.target.value)} onBlur={enterCourse} onKeyDown={event => { if (event.key === 'Enter') enterCourse() }} />
            </label>
            <label className="field">
              <span>Battle speed (knots)</span>
              <input type="number" min={0} max={taskForce.maxSpeedKnots} step={1} placeholder={String(taskForce.speedKnots)} value={speed ?? (orders?.speedKnots === undefined ? '' : orders.speedKnots)} onChange={event => setSpeed(event.target.value)} onBlur={enterSpeed} onKeyDown={event => { if (event.key === 'Enter') enterSpeed() }} />
            </label>
          </div>
          <p className="hint">With no course it follows its route. Its ships keep station and choose their own targets.</p>
        </>
      )}
      <label className="field">
        <span>Formation</span>
        <select value={taskForce.formation ?? ''} onChange={event => onOrders({ formation: event.target.value === '' ? null : (event.target.value as Formation) })}>
          <option value="">As suits its ships</option>
          {FORMATIONS.map(formation => <option key={formation} value={formation}>{FORMATION_LABELS[formation]}</option>)}
        </select>
      </label>
      <label className="field">
        <span>Target</span>
        <select value={orders?.targetContactId ?? ''} onChange={event => onOrders({ targetContactId: event.target.value === '' ? null : Number(event.target.value) })}>
          <option value="">Each ship's own choice</option>
          {held.map(contact => <option key={contact.id} value={contact.id}>Contact {contact.id}: {describeEstimate(contact.estimate)}</option>)}
        </select>
      </label>
      <label className="field">
        <span>Lights at night</span>
        <select {...tip('Lights at night', { line: 'A target lit by searchlight or star shell is ranged on far better than one in the dark, and a ship showing a searchlight is seen from far off.' })} value={orders?.lights ?? ''} onChange={event => onOrders({ lights: event.target.value === '' ? null : (event.target.value as 'dark' | 'illuminate') })}>
          <option value="">As its navy's doctrine</option>
          <option value="illuminate">Illuminate: searchlights and star shell</option>
          <option value="dark">Darken ship: show no light</option>
        </select>
      </label>
      <label className="check">
        <input type="checkbox" checked={orders?.holdFire ?? false} onChange={event => onOrders({ holdFire: event.target.checked })} />
        Hold fire
      </label>
      <label className="check">
        <input type="checkbox" {...tip('Make smoke', { line: 'Its destroyers and escorts lay smoke, which hides from the eye, not from radar, what is behind it. A force fighting on its own makes smoke when it draws off.' })} checked={orders?.smoke ?? false} onChange={event => onOrders({ smoke: event.target.checked })} />
        Make smoke
      </label>
      <div className="panel-buttons">
        <button type="button" onClick={onLaunchTorpedoes}>Launch torpedoes</button>
        <span className="hint">Each ship fires hers when they bear, for the next ten minutes.</span>
      </div>
    </section>
  )
}
