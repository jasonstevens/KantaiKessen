import { type ReactNode, useState } from 'react'
import { type EnemyMark, type ShipDetail, type ShipView, type TaskForceView } from '../../sim/view.ts'
import { formatBearing } from '../format.ts'
import { SHIP_TYPE_LABELS, classAndType } from '../labels.ts'
import { ShipPicture } from '../symbols/ShipPicture.tsx'
import { ShipTypeSymbol } from '../symbols/ShipTypeSymbol.tsx'
import { DamageControl, Decisions } from './DamageControl.tsx'
import { FlightDeck } from './FlightDeck.tsx'
import { PanelFrame, type PanelTab } from './PanelFrame.tsx'
import { RecallLine, RefitLine, rebuildNote } from './ShipList.tsx'
import { fuelPercent, shipTitle } from './ShipList.tsx'
import { whyTip } from '../help/tip.ts'

interface ShipPanelProps {
  ship: ShipView
  taskForce: TaskForceView
  /** Everything about her, once the simulation has sent it. */
  detail: ShipDetail | undefined
  /** Enemy ships in sight, which she can be given as a target. */
  marks: readonly EnemyMark[]
  time: number
  onBack: () => void
  onClose: () => void
  onTakeConn: () => void
  onReleaseConn: () => void
  onHelm: (heading: number, speedKnots: number) => void
  onTarget: (mark: number | null) => void
  onFireTorpedoes: () => void
  onDecide: (decisionId: number, accept: boolean) => void
  onDeferRefit: (defer: boolean) => void
  onKeepShip: (keep: boolean) => void
  /** She is a task force by herself: her panel is the force's too, with its orders as her first tab. */
  lone?: LoneParts | undefined
}

/** What a task force of one ship gives her panel. */
export interface LoneParts {
  /** Warnings, battle orders, and the port she can enter or the force she can join. */
  actions: ReactNode
  /** The force's functions that open as sheets. */
  functions: ReactNode
  /** Her orders: mission, speed and destination. */
  orders: ReactNode
  /** The staff mark, where the staff runs her. */
  mark?: ReactNode
}

/** The ship panel's tabs. One per line, in the order they are shown. */
type ShipTab =
  | 'orders'
  | 'conn'
  | 'armament'
  | 'damage'
  | 'flightDeck'

function markLabel(mark: EnemyMark): string {
  return `${mark.name ?? SHIP_TYPE_LABELS[mark.type].one}${mark.contactId === undefined ? '' : `, contact ${mark.contactId}`}${mark.burning ? ', on fire' : ''}`
}

/** What she makes with her force out of action: "Stopped" where it lies with nowhere to go, whatever speed is set for its next route. */
function knotsMade(taskForce: TaskForceView): string {
  const { intoWind, keepingClear, outOfFuel, route, speedKnots } = taskForce
  const knots = intoWind?.speedKnots ?? keepingClear?.speedKnots ?? (route.length > 0 && !outOfFuel ? speedKnots : 0)
  return knots > 0 ? `${knots} knots` : 'Stopped'
}

/** One ship: her state, her conn while her task force is in action, her guns and torpedoes, and her damage. */
export function ShipPanel(props: ShipPanelProps) {
  const { ship, taskForce, detail, marks, time, lone } = props
  const battle = ship.battle
  const [course, setCourse] = useState<string>()
  const [speed, setSpeed] = useState<string>()
  // She opens on what there is to do: her conn in action; out of it her orders if she is a force by herself, a carrier's deck, or her damage.
  const [tab, setTab] = useState<ShipTab>(battle ? 'conn' : lone ? 'orders' : ship.deck ? 'flightDeck' : 'damage')
  const [large, setLarge] = useState(false)
  const named = taskForce.name !== ship.name && taskForce.name !== shipTitle(ship)
  const tabs: PanelTab<ShipTab>[] = [
    ...(lone ? [{ id: 'orders' as const, label: 'Orders' }] : []),
    { id: 'conn', label: 'Conn' },
    { id: 'armament', label: 'Armament' },
    { id: 'damage', label: 'Damage control' },
    ...(ship.deck ? [{ id: 'flightDeck' as const, label: 'Flight deck' }] : []),
  ]
  const target = battle?.targetMark === undefined ? undefined : marks.find(mark => mark.mark === battle.targetMark)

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
    <>
    <PanelFrame
      help="conn"
      {...(lone ? { mark: lone.mark } : { label: 'Ship', back: { label: taskForce.name, onBack: props.onBack } })}
      title={<><ShipTypeSymbol type={ship.type} /> {shipTitle(ship)}</>}
      sub={`${classAndType(ship.className, ship.type)}${lone && named ? ` · ${taskForce.name}` : ''}`}
      picture={<div className="panel-picture"><ShipPicture ship={ship} time={time} width={356} /></div>}
      tiles={[
        { label: 'Course', value: formatBearing(battle ? battle.heading : taskForce.heading) },
        { label: 'Speed', value: battle ? `${Math.round(battle.speedKnots)} knots` : knotsMade(taskForce), ...(!battle && !lone && { note: 'with her force' }) },
        { label: 'Fuel', value: `${fuelPercent(ship)}%` },
      ]}
      pinned={
        <>
          {/* First, so nothing said below moves them. */}
          {lone && <div className="panel-lone">{lone.functions}{lone.actions}</div>}
          {ship.refit && <div className="panel-pinned"><RefitLine refit={ship.refit} onDefer={props.onDeferRefit} /></div>}
          {ship.recall && <div className="panel-pinned"><RecallLine recall={ship.recall} onKeep={props.onKeepShip} /></div>}
          {ship.rebuilds && ship.rebuilds.length > 0 && <div className="panel-pinned">{ship.rebuilds.map(rebuild => <p key={rebuild.class} className="hint">{rebuildNote(rebuild)}</p>)}</div>}
          {detail && detail.decisions.length > 0 && !large && <div className="panel-pinned"><Decisions detail={detail} time={time} conned={ship.conned ?? false} onDecide={props.onDecide} /></div>}
        </>
      }
      tabs={tabs}
      tab={tab}
      onTab={setTab}
      onClose={props.onClose}
    >
      {tab === 'orders' && lone && <div className="panel-orders">{lone.orders}</div>}
      {tab === 'conn' && (
        <>
          {!battle && <p className="hint">Her captain's orders can be given once her task force is in action: within 50 nautical miles of an enemy it knows of, or under attack from the air.</p>}
          {battle && (
            <dl>
              <dt>Target</dt>
              <dd>{battle.targetMark === undefined ? 'None' : target ? markLabel(target) : 'Out of sight'}</dd>
              <dt>Fire control solution</dt>
              <dd>{battle.targetMark === undefined ? 'No target' : `${Math.round(battle.solution * 100)}%`}</dd>
            </dl>
          )}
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
                <button type="button" disabled={battle.targetMark === undefined || !detail?.torpedoes.some(group => group.loaded > 0)} {...whyTip('Fire torpedoes', battle.targetMark === undefined && 'Choose her target first, in "Target" or by clicking an enemy ship.', !detail?.torpedoes.some(group => group.loaded > 0) && 'No torpedoes loaded.')} onClick={props.onFireTorpedoes}>Fire torpedoes</button>
                <button type="button" onClick={props.onReleaseConn}>Release the conn</button>
              </div>
            </section>
          )}
        </>
      )}
      {tab === 'armament' && detail && (
        <>
          {detail.turrets.length === 0 && detail.torpedoes.length === 0 && <p className="hint">She carries no main battery and no torpedoes.</p>}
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
        </>
      )}
      {tab === 'damage' && detail && <DamageControl ship={ship} detail={detail} time={time} conned={ship.conned ?? false} onDecide={props.onDecide} onLarge={setLarge} />}
      {(tab === 'armament' || tab === 'damage') && !detail && <p className="hint">Her report is on its way.</p>}
      {tab === 'flightDeck' && ship.deck && <FlightDeck deck={ship.deck} ship={ship} time={time} />}
    </PanelFrame>
    {large && detail && <DamageControl large ship={ship} detail={detail} time={time} conned={ship.conned ?? false} onDecide={props.onDecide} onLarge={setLarge} />}
    </>
  )
}
