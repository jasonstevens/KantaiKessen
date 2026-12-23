import { SECONDS_PER_DAY, formatTime } from '../../sim/core/clock.ts'
import { SHIP_TYPES, type ShipType } from '../../sim/data/schema.ts'
import type { Losses, Result, Standing } from '../../sim/war/score.ts'
import { SHIP_TYPE_LABELS } from '../labels.ts'
import { PanelFrame } from '../panels/PanelFrame.tsx'
import { Flag, SIDE_FLAGS } from '../symbols/Flag.tsx'
import type { Side } from '../../sim/unit/taskForce.ts'

/** One per line, in name order. */
export const RESULT_LABELS: Record<Result, string> = {
  decisiveDefeat: 'Decisive defeat',
  decisiveVictory: 'Decisive victory',
  defeat: 'Defeat',
  draw: 'Draw',
  victory: 'Victory',
}

/** A score with its sign: ahead of history is "+". */
export const signed = (points: number): string => `${points > 0 ? '+' : points < 0 ? '−' : ''}${Math.abs(points).toLocaleString('en-GB')}`

interface WarPanelProps {
  /** The side the player commands, whose flag the panel flies. */
  side: Side
  war: Standing
  startTime: number
  time: number
  /** Whether the war is over, so the enemy's losses are all known. */
  over: boolean
  onClose: () => void
}

/** The types either column has a loss of, in the order ships are listed everywhere. */
function typesLost(a: Losses, b: Losses): ShipType[] {
  return SHIP_TYPES.filter(type => (a.byType[type] ?? 0) > 0 || (b.byType[type] ?? 0) > 0)
}

function LossRows({ now, then }: { now: Losses; then: Losses }) {
  const types = typesLost(now, then)
  if (types.length === 0) return <tr><td>None</td><td>0</td><td>0</td></tr>
  return (
    <>
      {types.map(type => (
        <tr key={type}>
          <td>{SHIP_TYPE_LABELS[type].many}</td>
          <td>{now.byType[type] ?? 0}</td>
          <td>{then.byType[type] ?? 0}</td>
        </tr>
      ))}
    </>
  )
}

/** The war so far beside the war as it went: bases held, ships lost, and the score the two make. */
export function WarPanel({ side, war, startTime, time, over, onClose }: WarPanelProps) {
  const day = Math.floor((time - startTime) / SECONDS_PER_DAY) + 1
  return (
    <PanelFrame
      help="score"
      label="War"
      title="War"
      mark={<Flag name={SIDE_FLAGS[side]} height={18} />}
      sub={`${formatTime(time).split(',')[0]}, day ${day.toLocaleString('en-GB')} of the war`}
      onClose={onClose}
    >
      <h3>Against history</h3>
      <dl className="war-score">
        <dt>Bases</dt><dd>{signed(war.basesScore)}</dd>
        <dt>Ships</dt><dd>{signed(war.shipsScore)}</dd>
        <dt>Score</dt><dd>{signed(war.score)}</dd>
        <dt>{over ? 'Result' : 'As it stands'}</dt><dd>{RESULT_LABELS[war.result]}</dd>
      </dl>
      <p className="hint">Each figure below is beside what it was on this date in history.</p>
      <table className="war-table">
        <tbody>
          <tr><th scope="col">Bases</th><th scope="col">This war</th><th scope="col">In history</th></tr>
        </tbody>
        <tbody>
          <tr><td>You hold</td><td>{war.own.bases}</td><td>{war.ownInHistory.bases}</td></tr>
          <tr><td>The enemy holds</td><td>{war.enemy.bases}</td><td>{war.enemyInHistory.bases}</td></tr>
        </tbody>
        <tbody>
          <tr><th scope="col">Your ships lost</th><th scope="col">This war</th><th scope="col">In history</th></tr>
        </tbody>
        <tbody>
          <LossRows now={war.own.lost} then={war.ownInHistory.lost} />
          <tr><td>Merchant ships and transports</td><td>{war.merchantsLost}</td><td>Not on record</td></tr>
        </tbody>
        <tbody>
          <tr><th scope="col">Enemy ships sunk</th><th scope="col">This war</th><th scope="col">In history</th></tr>
        </tbody>
        <tbody>
          <LossRows now={war.enemy.lost} then={war.enemyInHistory.lost} />
          <tr><td>Merchant ships and transports</td><td>{war.enemyMerchantsLost}</td><td>Not on record</td></tr>
        </tbody>
        <tbody>
          <tr><th scope="col">Taken prisoner</th><th scope="col">This war</th><th scope="col">In history</th></tr>
        </tbody>
        <tbody>
          <tr><td>Your men</td><td>{war.prisonersLost.toLocaleString('en-GB')}</td><td>Not on record</td></tr>
          <tr><td>The enemy's men</td><td>{war.prisonersTaken.toLocaleString('en-GB')}</td><td>Not on record</td></tr>
        </tbody>
      </table>
      {!over && <p className="hint">Enemy ships count only where your forces saw them go down, until the war is over.</p>}
    </PanelFrame>
  )
}
