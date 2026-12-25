import { SECONDS_PER_DAY, formatTime } from '../../sim/core/clock.ts'
import { SHIP_TYPES } from '../../sim/data/schema.ts'
import { type Comparison, type Losses, type SpecialFigures, basesHeld } from '../../sim/war/comparison.ts'
import { SHIP_TYPE_LABELS } from '../labels.ts'
import { PanelFrame } from '../panels/PanelFrame.tsx'
import { Flag, SIDE_FLAGS } from '../symbols/Flag.tsx'
import type { Side } from '../../sim/unit/taskForce.ts'

interface WarPanelProps {
  /** The side the player commands, whose flag the panel flies. */
  side: Side
  war: Comparison
  startTime: number
  time: number
  /** Whether the war is over, so the enemy's losses are all known. */
  over: boolean
  onClose: () => void
}

/** A count, or that history's is not on record. */
export const counted = (men: number | undefined): string => men?.toLocaleString('en-GB') ?? 'Not on record'

/** One part of the table: what it counts, then this war and history side by side. */
export function CompareHead({ of }: { of: string }) {
  return (
    <thead>
      <tr><th scope="col">{of}</th><th scope="col">This war</th><th scope="col">In history</th></tr>
    </thead>
  )
}

export function CompareRow({ of, now, then }: { of: string; now: number | undefined; then: number | undefined }) {
  return <tr><td>{of}</td><td>{counted(now)}</td><td>{counted(then)}</td></tr>
}

/** The types either column has a loss of, in the order ships are listed everywhere. */
function LossRows({ now, then }: { now: Losses; then: Losses }) {
  const types = SHIP_TYPES.filter(type => (now[type] ?? 0) > 0 || (then[type] ?? 0) > 0)
  if (types.length === 0) return <CompareRow of="None" now={0} then={0} />
  return types.map(type => <CompareRow key={type} of={SHIP_TYPE_LABELS[type].many} now={now[type] ?? 0} then={then[type] ?? 0} />)
}

/** What special attack has cost and done, beside the whole of it in history: of each count, what the side knows. */
export function SpecialAttack({ of: { flown, met, inHistory } }: { of: SpecialFigures }) {
  return (
    <>
      <table className="war-table">
        <CompareHead of="Kamikaze attacks" />
        <tbody>
          {flown && <CompareRow of="Aircraft sent" now={flown.sorties} then={inHistory.sorties} />}
          {met ? (
            <>
              <CompareRow of="Struck a ship" now={met.crashed} then={inHistory.crashed} />
              <CompareRow of="Fell close aboard" now={met.nearMisses} then={inHistory.nearMisses} />
              <CompareRow of="Ships sunk by them" now={met.sunk} then={inHistory.sunk} />
            </>
          ) : flown && <CompareRow of="Claimed to have struck" now={flown.claimed} then={inHistory.crashed} />}
        </tbody>
      </table>
      <p className="hint">History's are for the whole of it, October 1944 to August 1945, in which {inHistory.airmen.toLocaleString('en-GB')} Japanese airmen died.</p>
      <p className="hint">Kamikaze (<span lang="ja">神風</span>) means "divine wind". The navy's first units were the <span lang="ja-Latn">Shinpū Tokubetsu Kōgekitai</span> (<span lang="ja">神風特別攻撃隊</span>). Japan's official term was <span lang="ja-Latn">tokubetsu kōgeki</span> (<span lang="ja">特別攻撃</span>), "special attack", shortened to <span lang="ja-Latn">tokkō</span> (<span lang="ja">特攻</span>).</p>
    </>
  )
}

/** The war so far beside the war as it went on the same date: bases held, ships lost and men taken prisoner. */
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
      <p className="hint">Your war beside the real one on the same date, to show where yours has gone differently.</p>
      <table className="war-table">
        <CompareHead of="Bases" />
        <tbody>
          <CompareRow of="You hold" now={basesHeld(war.own)} then={basesHeld(war.ownInHistory)} />
          <CompareRow of="The enemy holds" now={basesHeld(war.enemy)} then={basesHeld(war.enemyInHistory)} />
        </tbody>
      </table>
      <p className="hint">Losses and prisoners, yours and history's, are counted since this war began, on {formatTime(startTime).split(',')[0]}.</p>
      <table className="war-table">
        <CompareHead of="Your ships lost" />
        <tbody>
          <LossRows now={war.own.lost} then={war.ownInHistory.lost} />
          <CompareRow of="Merchant ships and transports" now={war.own.merchants} then={war.ownInHistory.merchants} />
        </tbody>
      </table>
      <table className="war-table">
        <CompareHead of={over ? 'Enemy ships sunk' : 'Enemy ships seen to sink'} />
        <tbody>
          <LossRows now={war.enemy.lost} then={war.enemyInHistory.lost} />
          <CompareRow of="Merchant ships and transports" now={war.enemy.merchants} then={war.enemyInHistory.merchants} />
        </tbody>
      </table>
      {!over && <p className="hint">"This war" has only the ships your forces saw sink. "In history" has every ship the enemy lost, so your count can look low until the war is over.</p>}
      <table className="war-table">
        <CompareHead of="Taken prisoner" />
        <tbody>
          <CompareRow of="Your men" now={war.own.prisoners} then={war.ownInHistory.prisoners} />
          <CompareRow of="The enemy's men" now={war.enemy.prisoners} then={war.enemyInHistory.prisoners} />
        </tbody>
      </table>
      <p className="hint">History's prisoners are those of the main surrenders and battles, many in round figures. Smaller ones are not on record here.</p>
      {war.special && <SpecialAttack of={war.special} />}
    </PanelFrame>
  )
}
