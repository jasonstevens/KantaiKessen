import { useState } from 'react'
import { formatTime, formatZone, zoneOffsetHours } from '../../sim/core/clock.ts'
import { MAX_SPEED_KNOTS } from '../../sim/unit/taskForce.ts'
import type { TaskForceView } from '../../sim/view.ts'
import { routeLengthNmi } from '../../sim/world/pathfinding.ts'
import { formatBearing, formatDuration, formatNmi, formatPosition } from '../format.ts'
import { ShipList } from './ShipList.tsx'

interface TaskForcePanelProps {
  taskForce: TaskForceView
  time: number
  onSpeed: (knots: number) => void
  onClearRoute: () => void
}

export function TaskForcePanel({ taskForce, time, onSpeed, onClearRoute }: TaskForcePanelProps) {
  // The speed being typed, until it is entered; undefined shows the task force's own.
  const [typed, setTyped] = useState<string>()
  const zone = zoneOffsetHours(taskForce.position.lon)
  const remaining = routeLengthNmi(taskForce.position, taskForce.route)
  const under = taskForce.route.length > 0 && taskForce.speedKnots > 0

  function enter(): void {
    if (typed === undefined) return
    const knots = Number(typed)
    if (typed.trim() !== '' && knots >= 0 && knots <= MAX_SPEED_KNOTS) onSpeed(knots)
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
      </dl>
      <label className="field">
        <span>Speed (knots)</span>
        <input
          type="number"
          min={0}
          max={MAX_SPEED_KNOTS}
          value={typed ?? taskForce.speedKnots}
          onChange={event => setTyped(event.target.value)}
          onBlur={enter}
          onKeyDown={event => {
            if (event.key === 'Enter') enter()
          }}
        />
      </label>
      {taskForce.route.length > 0 ? (
        <>
          <dl>
            <dt>Destination</dt>
            <dd>{formatPosition(taskForce.route.at(-1)!)}</dd>
            <dt>Distance to run</dt>
            <dd>{formatNmi(remaining)}</dd>
            <dt>Arrives</dt>
            <dd>
              {taskForce.speedKnots > 0
                ? `${formatTime(time + (remaining / taskForce.speedKnots) * 3600)} GMT, in ${formatDuration((remaining / taskForce.speedKnots) * 3600)}`
                : 'Never, while stopped'}
            </dd>
          </dl>
          <button type="button" onClick={onClearRoute}>Clear route</button>
        </>
      ) : (
        <p className="hint">Right-click the chart to set a destination.</p>
      )}
      <ShipList ships={taskForce.ships} />
    </aside>
  )
}
