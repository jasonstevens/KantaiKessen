import { useState } from 'react'
import { PATROL_RADIUS_NMI } from '../../sim/combat/submarine.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { TaskForceView } from '../../sim/view.ts'
import type { Position } from '../../sim/world/geometry.ts'
import { formatNmi, formatPosition } from '../format.ts'
import { whyTip } from '../help/tip.ts'

export interface PatrolOrder {
  centre: Position
  radiusNmi: number
  targets: 'merchants' | 'warships'
}

interface SubmarinePatrolProps {
  taskForce: TaskForceView
  side: Side
  onPatrol: (patrol: PatrolOrder | null) => void
}

const HERE = 'here'

/** A submarine force's patrol: where it is, and the order for a new one or to end it. */
export function SubmarinePatrol({ taskForce, side, onPatrol }: SubmarinePatrolProps) {
  const [station, setStation] = useState(HERE)
  const [radius, setRadius] = useState(String(PATROL_RADIUS_NMI))
  const [targets, setTargets] = useState<PatrolOrder['targets']>(side === 'japan' ? 'warships' : 'merchants')
  const patrol = taskForce.patrol
  const areas = taskForce.patrolAreas ?? []
  const area = areas.find(each => each.name === station)
  const radiusNmi = Number(radius)
  return (
    <section aria-label="Submarine patrol">
      <h3>Patrol</h3>
      <dl>
        <dt>Boats</dt>
        <dd>{taskForce.submerged ? 'Submerged' : 'On the surface'}</dd>
        {patrol && (
          <>
            <dt>Station</dt>
            <dd>{formatPosition(patrol.centre)}, {formatNmi(patrol.radiusNmi)} round it</dd>
            <dt>State</dt>
            <dd>{patrol.back ? 'Coming home' : patrol.onStation ? 'On station' : 'On passage to her station'}</dd>
            <dt>Hunting</dt>
            <dd>{patrol.targets === 'merchants' ? 'Merchant ships first' : 'Warships first'}</dd>
          </>
        )}
      </dl>
      <form
        className="panel-form"
        onSubmit={event => {
          event.preventDefault()
          onPatrol({ centre: area ? area.centre : taskForce.position, radiusNmi, targets })
        }}
      >
        <label className="field">
          <span>Station</span>
          <select value={station} onChange={event => setStation(event.target.value)}>
            <option value={HERE}>Where she is now</option>
            {areas.map(each => <option key={each.name} value={each.name}>{each.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Radius (nautical miles)</span>
          <input type="number" min={10} max={300} step={5} required value={radius} onChange={event => setRadius(event.target.value)} />
        </label>
        <label className="field">
          <span>Hunt</span>
          <select value={targets} onChange={event => setTargets(event.target.value as PatrolOrder['targets'])}>
            <option value="merchants">Merchant ships first</option>
            <option value="warships">Warships first</option>
          </select>
        </label>
        <div className="panel-buttons">
          <button type="submit" disabled={!(radiusNmi >= 10 && radiusNmi <= 300)} {...whyTip('Order patrol', !(radiusNmi >= 10 && radiusNmi <= 300) && 'The radius must be 10 to 300 nautical miles.')}>Order patrol</button>
          {patrol && <button type="button" onClick={() => onPatrol(null)}>End patrol</button>}
        </div>
        <p className="hint">Submarines dive by day near the enemy and attack on their own what comes within reach of their station.</p>
      </form>
    </section>
  )
}
