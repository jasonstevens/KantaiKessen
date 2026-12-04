import { type ReactNode, useState } from 'react'
import { formatTime, formatZone, zoneOffsetHours } from '../../sim/core/clock.ts'
import type { BattleOrdersChange } from '../../sim/command.ts'
import type { BaseView, ContactView, TaskForceView } from '../../sim/view.ts'
import { routeLengthNmi } from '../../sim/world/pathfinding.ts'
import { formatBearing, formatDuration, formatNmi, formatPosition } from '../format.ts'
import { describeLight, describeWeather } from '../intel/conditions.ts'
import { BattleOrders } from './BattleOrders.tsx'
import { ShipList, fuelPercent } from './ShipList.tsx'

interface TaskForcePanelProps {
  taskForce: TaskForceView
  /** The side's other task forces and its bases, to name the ones this force can join or enter. */
  taskForces: readonly TaskForceView[]
  bases: readonly BaseView[]
  contacts: readonly ContactView[]
  time: number
  /** The name offered for a task force detached from this one. */
  suggestedName: string
  onSpeed: (knots: number) => void
  onClearRoute: () => void
  onDetach: (shipIds: string[], name: string) => void
  onEnterPort: (baseId: string) => void
  onJoin: (intoId: number) => void
  onShip: (shipId: string) => void
  onOrders: (orders: BattleOrdersChange) => void
  onLaunchTorpedoes: () => void
  onBattleView: () => void
  /** Its air operations, where it has aircraft. */
  air?: ReactNode
  /** Its cargo, convoy run, landing or patrol, where it has one. */
  logistics?: ReactNode
  mission?: ReactNode
}

export function TaskForcePanel(props: TaskForcePanelProps) {
  const { taskForce, time } = props
  // The speed being typed, until it is entered; undefined shows the task force's own.
  const [typed, setTyped] = useState<string>()
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set())
  const [typedName, setTypedName] = useState<string>()
  const zone = zoneOffsetHours(taskForce.position.lon)
  const remaining = routeLengthNmi(taskForce.position, taskForce.route)
  const under = taskForce.route.length > 0 && taskForce.speedKnots > 0 && !taskForce.outOfFuel
  const picked = taskForce.ships.filter(ship => chosen.has(ship.id)).map(ship => ship.id)
  const name = typedName ?? props.suggestedName
  const lowest = taskForce.ships.reduce<number | undefined>((least, ship) => Math.min(least ?? 100, fuelPercent(ship)), undefined)
  const base = props.bases.find(candidate => candidate.id === taskForce.atBase)
  const alongside = props.taskForces.filter(other => taskForce.alongside.includes(other.id))

  function enter(): void {
    if (typed === undefined) return
    const knots = Number(typed)
    if (typed.trim() !== '' && knots >= 0) props.onSpeed(knots)
    setTyped(undefined)
  }

  return (
    <aside className="panel" aria-label="Task force">
      <h2>{taskForce.name}</h2>
      <dl>
        <dt>Position</dt>
        <dd>{formatPosition(taskForce.position)}</dd>
        <dt>Local time</dt>
        <dd>{formatTime(time, zone)} ({formatZone(zone)})</dd>
        <dt>Course</dt>
        <dd>{under ? formatBearing(taskForce.heading) : 'Stopped'}</dd>
        <dt>Light</dt>
        <dd>{describeLight(taskForce.conditions)}</dd>
        <dt>Weather</dt>
        <dd>{describeWeather(taskForce.conditions.weather)}</dd>
        <dt>Visibility</dt>
        <dd>{taskForce.conditions.weather.visibilityNmi.toLocaleString('en-GB')} nmi</dd>
        <dt>Wind</dt>
        <dd>{taskForce.conditions.weather.windKnots} knots from {formatBearing(taskForce.conditions.weather.windFrom)}, sea state {taskForce.conditions.weather.seaState}</dd>
      </dl>
      {taskForce.engaged && <BattleOrders taskForce={taskForce} contacts={props.contacts} time={time} onOrders={props.onOrders} onLaunchTorpedoes={props.onLaunchTorpedoes} onBattleView={props.onBattleView} />}
      {props.logistics}
      {props.mission}
      {props.air}
      <label className="field">
        <span>Speed (knots)</span>
        <input
          type="number"
          min={0}
          max={taskForce.maxSpeedKnots}
          step="any"
          value={typed ?? taskForce.speedKnots}
          onChange={event => setTyped(event.target.value)}
          onBlur={enter}
          onKeyDown={event => {
            if (event.key === 'Enter') enter()
          }}
        />
      </label>
      <dl>
        <dt>Top speed</dt>
        <dd>{taskForce.maxSpeedKnots} knots</dd>
        {lowest !== undefined && (
          <>
            <dt>Fuel</dt>
            <dd>{lowest}% in the lowest ship</dd>
          </>
        )}
        {taskForce.rangeNmi !== undefined && (
          <>
            <dt>Range</dt>
            <dd>{formatNmi(taskForce.rangeNmi)} at {taskForce.speedKnots} knots</dd>
          </>
        )}
      </dl>
      {taskForce.outOfFuel && <p className="warning">Out of fuel: a ship's tanks are dry, and the task force can't make way.</p>}
      {taskForce.route.length > 0 ? (
        <>
          <dl>
            <dt>Destination</dt>
            <dd>{formatPosition(taskForce.route.at(-1)!)}</dd>
            <dt>Distance to run</dt>
            <dd>{formatNmi(remaining)}</dd>
            <dt>Arrives</dt>
            <dd>
              {under
                ? `${formatTime(time + (remaining / taskForce.speedKnots) * 3600)} GMT, in ${formatDuration((remaining / taskForce.speedKnots) * 3600)}`
                : 'Never, while stopped'}
            </dd>
          </dl>
          {taskForce.rangeNmi !== undefined && taskForce.rangeNmi < remaining && !taskForce.outOfFuel && (
            <p className="warning">Not enough fuel to get there at this speed.</p>
          )}
          <button type="button" onClick={props.onClearRoute}>Clear route</button>
        </>
      ) : (
        <p className="hint">Right-click the chart, or a base on it, to set a destination.</p>
      )}
      {(base || alongside.length > 0) && (
        <div className="panel-buttons">
          {base && <button type="button" className="primary" onClick={() => props.onEnterPort(base.id)}>Enter port at {base.name}</button>}
          {alongside.map(other => (
            <button key={other.id} type="button" onClick={() => props.onJoin(other.id)}>Join {other.name}</button>
          ))}
        </div>
      )}
      {taskForce.ships.length > 1 ? (
        <>
          <ShipList
            ships={taskForce.ships}
            onShip={props.onShip}
            chosen={chosen}
            onChoose={(shipId, on) => {
              const next = new Set(chosen)
              if (on) next.add(shipId)
              else next.delete(shipId)
              setChosen(next)
            }}
          />
          <form
            className="panel-form"
            onSubmit={event => {
              event.preventDefault()
              props.onDetach(picked, name.trim())
              setChosen(new Set())
              setTypedName(undefined)
            }}
          >
            <label className="field">
              <span>Name</span>
              <input type="text" required value={name} onChange={event => setTypedName(event.target.value)} />
            </label>
            <button type="submit" disabled={picked.length === 0 || picked.length === taskForce.ships.length || name.trim() === ''}>
              Detach{picked.length > 0 ? ` (${picked.length})` : ''}
            </button>
            <p className="hint">Tick ships to detach them as a task force of their own.</p>
          </form>
        </>
      ) : (
        <ShipList ships={taskForce.ships} onShip={props.onShip} />
      )}
    </aside>
  )
}
