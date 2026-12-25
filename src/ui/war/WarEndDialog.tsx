import { formatTime } from '../../sim/core/clock.ts'
import type { ShipType } from '../../sim/data/schema.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import { type Comparison, type Ledger, basesHeld } from '../../sim/war/comparison.ts'
import { WAR_ENDS } from '../../sim/war/ending.ts'
import { CompareHead, CompareRow, SpecialAttack } from './WarPanel.tsx'

interface WarEndDialogProps {
  war: Comparison
  ended: { time: number; beaten?: Side }
  onClose: () => void
  onNewWar: () => void
}

const dateOf = (time: number): string => formatTime(time).split(',')[0]!

/** How many of some types of ship a side has lost. */
const lostOf = ({ lost }: Ledger, ...types: ShipType[]): number => types.reduce((sum, type) => sum + (lost[type] ?? 0), 0)

/** A side's big ships lost, this war beside history. */
function BigShips({ of, now, then }: { of: string; now: Ledger; then: Ledger }) {
  return (
    <table className="war-table">
      <CompareHead of={of} />
      <tbody>
        <CompareRow of="Fleet and light carriers" now={lostOf(now, 'fleetCarrier', 'lightCarrier')} then={lostOf(then, 'fleetCarrier', 'lightCarrier')} />
        <CompareRow of="Battleships and battlecruisers" now={lostOf(now, 'battleship', 'battlecruiser')} then={lostOf(then, 'battleship', 'battlecruiser')} />
      </tbody>
    </table>
  )
}

/** The war's ending: how it ended, and the war in short beside history. */
export function WarEndDialog({ war, ended, onClose, onNewWar }: WarEndDialogProps) {
  const date = dateOf(ended.time)
  const early = ended.time < WAR_ENDS
  return (
    <div className="dialog-backdrop">
      <div className="dialog war-end" role="dialog" aria-label="The war is over">
        <h2>The war is over</h2>
        <p>
          {ended.beaten === undefined
            ? `${date}: the war ends, on the day it ended in history.`
            : `${date}: ${ended.beaten === 'allies' ? 'the Allies have no carrier or battleship left and have lost half their ports' : 'Japan has no carrier or battleship left and has lost half its ports'}.`}
        </p>
        <table className="war-table">
          <CompareHead of="The war's end" />
          <tbody>
            <tr><td>Date</td><td>{date}</td><td>{dateOf(WAR_ENDS)}</td></tr>
          </tbody>
        </table>
        <table className="war-table">
          <CompareHead of="Bases" />
          <tbody>
            <CompareRow of="You hold" now={basesHeld(war.own)} then={basesHeld(war.ownInHistory)} />
            <CompareRow of="The enemy holds" now={basesHeld(war.enemy)} then={basesHeld(war.enemyInHistory)} />
          </tbody>
        </table>
        <BigShips of="Your big ships lost" now={war.own} then={war.ownInHistory} />
        <BigShips of="Enemy big ships sunk" now={war.enemy} then={war.enemyInHistory} />
        <table className="war-table">
          <CompareHead of="Taken prisoner" />
          <tbody>
            <CompareRow of="Your men" now={war.own.prisoners} then={war.ownInHistory.prisoners} />
            <CompareRow of="The enemy's men" now={war.enemy.prisoners} then={war.enemyInHistory.prisoners} />
          </tbody>
        </table>
        {war.special && <SpecialAttack of={war.special} />}
        <p className="hint">{early ? `History's figures are for ${date} too. ` : ''}"War" has every type of ship, and what the figures leave out.</p>
        <div className="dialog-buttons">
          <button type="button" onClick={onNewWar}>New war</button>
          <button type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
