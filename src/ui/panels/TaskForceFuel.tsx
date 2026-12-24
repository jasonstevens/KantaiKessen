import { useState } from 'react'
import type { Command } from '../../sim/command.ts'
import { formatTime } from '../../sim/core/clock.ts'
import type { DryShipChoice } from '../../sim/unit/taskForce.ts'
import type { TaskForceView } from '../../sim/view.ts'
import { distanceNmi } from '../../sim/world/geometry.ts'
import { formatNmi, formatPosition } from '../format.ts'
import { shipTitle } from './ShipList.tsx'

/** A ship of the force by her title, or the id where she has gone. */
function named(taskForce: TaskForceView, shipId: string | undefined): string {
  const ship = taskForce.ships.find(each => each.id === shipId)
  return ship ? shipTitle(ship) : 'a ship'
}

/** The answers open to a question about a ship running dry, each with its button's words. */
export function dryShipChoices(taskForce: TaskForceView): { choice: DryShipChoice; label: string }[] {
  const decision = taskForce.dryShip
  if (!decision) return []
  return [
    ...(decision.fuelFromId !== undefined ? [{ choice: 'fuel' as const, label: `Slow to ${decision.fuelKnots ?? 12} knots and fuel her from ${named(taskForce, decision.fuelFromId)}` }] : []),
    ...(decision.towerId !== undefined ? [{ choice: 'tow' as const, label: `Tow her with ${named(taskForce, decision.towerId)} at ${decision.towKnots ?? 8} knots` }] : []),
    { choice: 'leave', label: decision.escortId !== undefined ? `Leave her with ${named(taskForce, decision.escortId)} to wait for oil` : 'Leave her to wait for oil' },
  ]
}

interface TaskForceFuelProps {
  /** The card's notes and questions, or the orders sheet's warning and rendezvous. */
  part: 'card' | 'orders'
  taskForce: TaskForceView
  taskForces: readonly TaskForceView[]
  onCommand: (command: Command) => void
}

/**
 * A task force's fuel as it bears on its orders: a ship running dry and what to do with her, ships in tow, a
 * rendezvous for oil and how its fuelling goes; and, on the orders sheet, whether it has the fuel to get where it is
 * going, with the speed that would do it and where it could fuel.
 */
export function TaskForceFuel({ part, taskForce, taskForces, onCommand }: TaskForceFuelProps) {
  const [meetId, setMeetId] = useState<number>()
  const nameOf = (id: number | undefined): string => taskForces.find(each => each.id === id)?.name ?? 'the other force'
  const meeting = taskForce.rendezvous
  const id = taskForce.id

  if (part === 'card') {
    const decision = taskForce.dryShip
    const note = taskForce.fuelling
    // The note is an hour's: one that has stopped since is not told to slow.
    const stopped = taskForce.route.length === 0 && !taskForce.intoWind && !taskForce.keepingClear
    return (
      <>
        {decision && (
          <div className="fuel-decision" role="group" aria-label="Ship running dry">
            <p className="warning">
              {named(taskForce, decision.shipId)} will run dry in about {Math.max(1, Math.round(decision.hoursLeft))} hours. Unanswered by {formatTime(decision.deadline).split(', ')[1]} GMT, the staff will leave her with an escort to wait for oil.
            </p>
            <div className="panel-buttons">
              {dryShipChoices(taskForce).map(({ choice, label }) => (
                <button key={choice} type="button" onClick={() => onCommand({ type: 'DecideDryShip', taskForceId: id, decisionId: decision.id, choice })}>{label}</button>
              ))}
            </div>
          </div>
        )}
        {(taskForce.tows ?? []).map(tow => (
          <p key={tow.shipId} className="hint">{named(taskForce, tow.shipId)} in tow by {named(taskForce, tow.byId)}, at {taskForce.speedKnots} knots at most.</p>
        ))}
        {taskForce.awaitingOil && <p className="hint">Waiting for oil: the staff will send an oiler where one can be spared.</p>}
        {meeting && (
          <div className="panel-buttons fuel-rendezvous">
            <p className="hint">
              {meeting.phase === 'together'
                ? meeting.role === 'take' ? `Fuelling from ${nameOf(meeting.withId)} under way.` : `Fuelling ${nameOf(meeting.withId)} under way.`
                : meeting.withId !== undefined ? `To meet ${nameOf(meeting.withId)} for oil at ${formatPosition(meeting.at)}.` : `To wait at ${formatPosition(meeting.at)} for a force to fuel.`}
            </p>
            <button type="button" onClick={() => onCommand({ type: 'Rendezvous', taskForceId: id, cancel: true })}>Cancel rendezvous</button>
          </div>
        )}
        {note && (note.tookTons > 0 || note.gaveTons > 0 || note.held) && (
          <p className={note.held && !(note.held === 'speed' && stopped) ? 'warning' : 'hint'}>
            {note.tookTons > 0 && `Fuelling at sea: ${Math.round(note.tookTons)} tons this hour${note.from ? ` from ${note.from}` : ''}. `}
            {note.gaveTons > 0 && note.tookTons === 0 && `Giving oil at sea: ${Math.round(note.gaveTons)} tons this hour. `}
            {note.held === 'sea' && `No fuelling at sea in this weather: wind ${note.windKnots ?? '?'} knots, sea state ${note.seaState ?? '?'}.`}
            {note.held === 'speed' && (stopped ? 'Stopped: fuelling at sea can begin within the hour.' : 'No fuelling at sea at this speed: slow to 12 knots or less for a big ship to fuel a small one, 14 knots from an oiler.')}
            {note.held === 'action' && 'No fuelling at sea while in action.'}
          </p>
        )}
      </>
    )
  }

  const fuel = taskForce.fuel
  const oilers = taskForces.filter(each => each.id !== id && each.oilerForce && each.atBase === undefined)
    .map(each => ({ ...each, nmi: distanceNmi(taskForce.position, each.position) }))
    .sort((a, b) => a.nmi - b.nmi || a.id - b.id)
  const chosen = oilers.find(each => each.id === meetId) ?? oilers[0]
  const destination = taskForce.route.at(-1)
  return (
    <section className="fuel-orders" aria-label="Fuel">
      {fuel.warning && !taskForce.outOfFuel && (
        <>
          <p className="warning" role="status">{fuel.warning}</p>
          <div className="panel-buttons">
            {fuel.fastestKnots !== undefined && fuel.fastestKnots !== taskForce.speedKnots && (
              <button type="button" onClick={() => onCommand({ type: 'SetSpeed', taskForceId: id, knots: fuel.fastestKnots! })}>Slow to {fuel.fastestKnots} knots</button>
            )}
            {fuel.proposal && !meeting && (
              <button type="button" className="primary" onClick={() => onCommand({ type: 'Rendezvous', taskForceId: id, ...(fuel.proposal!.withId !== undefined && { withId: fuel.proposal!.withId }), ...(fuel.proposal!.fromBase !== undefined && { fromBase: fuel.proposal!.fromBase }) })}>
                {fuel.proposal.withId !== undefined ? `Meet ${fuel.proposal.name} for oil` : `Send an oiler from ${fuel.proposal.name}`}
              </button>
            )}
          </div>
        </>
      )}
      {!meeting && !taskForce.oilerForce && oilers.length > 0 && chosen && (
        <div className="panel-form fuel-meet">
          <label className="field">
            <span>Meet for oil</span>
            <select value={chosen.id} onChange={event => setMeetId(Number(event.target.value))}>
              {oilers.map(each => <option key={each.id} value={each.id}>{each.name} ({formatNmi(each.nmi)})</option>)}
            </select>
          </label>
          <button type="button" onClick={() => onCommand({ type: 'Rendezvous', taskForceId: id, withId: chosen.id })}>Meet</button>
        </div>
      )}
      {!meeting && taskForce.oilerForce && destination && (
        <div className="panel-buttons">
          <button type="button" onClick={() => onCommand({ type: 'Rendezvous', taskForceId: id, at: destination })}>Wait at the destination to fuel a force</button>
        </div>
      )}
      {fuel.nearestOil && !fuel.warning && taskForce.atBase === undefined && (
        <p className="hint">Nearest place to fuel: {fuel.nearestOil.name}, {formatNmi(fuel.nearestOil.nmi)}.</p>
      )}
    </section>
  )
}
