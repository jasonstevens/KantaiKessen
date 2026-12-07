import { Fragment, useState } from 'react'
import { type EnemyMark, NO_OUTLINE, type ShipDetail, type ShipView, type TaskForceView } from '../../sim/view.ts'
import { formatBearing } from '../format.ts'
import { SHIP_TYPE_LABELS } from '../labels.ts'
import { ShipTypeSymbol } from '../symbols/ShipTypeSymbol.tsx'
import { DamageControl } from './DamageControl.tsx'
import { FlightDeck } from './FlightDeck.tsx'
import { rebuildNote } from './ShipList.tsx'
import { fuelPercent, shipTitle } from './ShipList.tsx'

interface ShipPanelProps {
  ship: ShipView
  taskForce: TaskForceView
  /** Everything about her, once the simulation has sent it. */
  detail: ShipDetail | undefined
  /** Enemy ships in sight, which she can be given as a target. */
  marks: readonly EnemyMark[]
  time: number
  onBack: () => void
  onTakeConn: () => void
  onReleaseConn: () => void
  onHelm: (heading: number, speedKnots: number) => void
  onTarget: (mark: number | null) => void
  onFireTorpedoes: () => void
  onDecide: (decisionId: number, accept: boolean) => void
}

function markLabel(mark: EnemyMark): string {
  return `${mark.name ?? SHIP_TYPE_LABELS[mark.type].one}${mark.contactId === undefined ? '' : `, contact ${mark.contactId}`}${mark.burning ? ', on fire' : ''}`
}

/** One ship: her state, her conn while her task force is in action, her guns and torpedoes, and her damage. */
export function ShipPanel(props: ShipPanelProps) {
  const { ship, taskForce, detail, marks, time } = props
  const battle = ship.battle
  const [course, setCourse] = useState<string>()
  const [speed, setSpeed] = useState<string>()

  function enterHelm(): void {
    // Leaving a field untouched orders nothing.
    if (!battle || (course === undefined && speed === undefined)) return
    const heading = course === undefined ? battle.orderedHeading : Number(course)
    const knots = speed === undefined ? battle.orderedSpeed : Number(speed)
    if (heading >= 0 && heading < 360 && knots >= 0) props.onHelm(heading, knots)
    setCourse(undefined)
    setSpeed(undefined)
  }

  return (
    <aside className="panel" aria-label="Ship">
      <button type="button" className="link" onClick={props.onBack}>← {taskForce.name}</button>
      <h2><ShipTypeSymbol type={ship.type} /> {shipTitle(ship)}</h2>
      <dl>
        <dt>Class</dt>
        <dd>{ship.className} class</dd>
        {ship.rebuilds?.map(rebuild => (
          <Fragment key={rebuild.class}>
            <dt>Rebuild</dt>
            <dd>{rebuildNote(rebuild)}</dd>
          </Fragment>
        ))}
        <dt>Type</dt>
        <dd>{SHIP_TYPE_LABELS[ship.type].one}</dd>
        <dt>Course</dt>
        <dd>{battle ? formatBearing(battle.heading) : formatBearing(taskForce.heading)}</dd>
        <dt>Speed</dt>
        <dd>{battle ? `${Math.round(battle.speedKnots)} knots` : `${taskForce.speedKnots} knots, with her task force`}</dd>
        <dt>Fuel</dt>
        <dd>{fuelPercent(ship)}%</dd>
        {battle && (
          <>
            <dt>Target</dt>
            <dd>{battle.targetMark === undefined ? 'None' : markLabel(marks.find(mark => mark.mark === battle.targetMark) ?? { mark: -1, position: battle.position, heading: 0, speedKnots: 0, type: 'destroyer', navy: 'japan', lengthM: 0, beamM: 0, outline: NO_OUTLINE, burning: false, name: 'A ship out of sight' })}</dd>
            <dt>Fire control solution</dt>
            <dd>{battle.targetMark === undefined ? 'No target' : `${Math.round(battle.solution * 100)}%`}</dd>
          </>
        )}
      </dl>
      {ship.deck && <FlightDeck deck={ship.deck} />}
      {!battle && <p className="hint">Her captain's orders can be given once her task force is in action: within 50 nautical miles of an enemy it knows of.</p>}
      {battle && !ship.conned && (
        <div className="panel-buttons">
          <button type="button" className="primary" onClick={props.onTakeConn}>Take the conn</button>
          <span className="hint">She keeps station and picks her own targets until you do.</span>
        </div>
      )}
      {battle && ship.conned && (
        <section className="conn" aria-label="Conn">
          <h3>You have the conn</h3>
          <div className="conn-fields">
            <label className="field">
              <span>Course (degrees)</span>
              <input type="number" min={0} max={359} step={1} value={course ?? Math.round(battle.orderedHeading)} onChange={event => setCourse(event.target.value)} onBlur={enterHelm} onKeyDown={event => { if (event.key === 'Enter') enterHelm() }} />
            </label>
            <label className="field">
              <span>Speed (knots)</span>
              <input type="number" min={0} max={ship.maxSpeedKnots} step={1} value={speed ?? Math.round(battle.orderedSpeed)} onChange={event => setSpeed(event.target.value)} onBlur={enterHelm} onKeyDown={event => { if (event.key === 'Enter') enterHelm() }} />
            </label>
          </div>
          <label className="field">
            <span>Target</span>
            <select value={battle.targetMark ?? ''} onChange={event => props.onTarget(event.target.value === '' ? null : Number(event.target.value))}>
              <option value="">Her own choice</option>
              {marks.map(mark => <option key={mark.mark} value={mark.mark}>{markLabel(mark)}</option>)}
            </select>
          </label>
          <p className="hint">Or click an enemy ship on the chart. Her guns fire on the target themselves.</p>
          <div className="panel-buttons">
            <button type="button" disabled={battle.targetMark === undefined || !detail?.torpedoes.some(group => group.loaded > 0)} onClick={props.onFireTorpedoes}>Fire torpedoes</button>
            <button type="button" onClick={props.onReleaseConn}>Release the conn</button>
          </div>
        </section>
      )}
      {detail && (
        <>
          {detail.turrets.length > 0 && (
            <>
              <h3>Main battery</h3>
              <ul className="armament">
                {detail.turrets.map(turret => (
                  <li key={turret.name} className={turret.working ? undefined : 'out'}>
                    <span>Turret {turret.name}: {turret.barrels} × {turret.gun}</span>
                    <span>{turret.working ? `${Math.round(turret.rounds)} of ${turret.roundsFull} rounds a gun` : 'Out of action'}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {detail.torpedoes.length > 0 && (
            <>
              <h3>Torpedoes</h3>
              <ul className="armament">
                {detail.torpedoes.map((group, index) => (
                  <li key={index} className={group.working ? undefined : 'out'}>
                    <span>{group.name}</span>
                    <span>{group.working ? `${group.loaded} of ${group.tubes} tubes loaded${group.reloads > 0 ? `, ${group.reloads} reloads` : ''}` : 'Out of action'}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <DamageControl detail={detail} time={time} conned={ship.conned ?? false} onDecide={props.onDecide} />
        </>
      )}
    </aside>
  )
}
