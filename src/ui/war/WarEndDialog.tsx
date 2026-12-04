import { formatTime } from '../../sim/core/clock.ts'
import type { Standing } from '../../sim/war/score.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import { SIDE_LABELS } from '../labels.ts'
import { RESULT_LABELS, signed } from './WarPanel.tsx'

interface WarEndDialogProps {
  war: Standing
  ended: { time: number; beaten?: Side }
  onClose: () => void
  onNewWar: () => void
}

/** The war's ending: how it ended, the result and the score. */
export function WarEndDialog({ war, ended, onClose, onNewWar }: WarEndDialogProps) {
  const date = formatTime(ended.time).split(',')[0]
  return (
    <div className="dialog-backdrop">
      <div className="dialog" role="dialog" aria-label="The war is over">
        <h2>The war is over</h2>
        <p>
          {ended.beaten === undefined
            ? `${date}: the war ends.`
            : `${date}: ${SIDE_LABELS[ended.beaten]} ${ended.beaten === 'allies' ? 'have' : 'has'} no carrier or battleship left and ${ended.beaten === 'allies' ? 'have' : 'has'} lost half ${ended.beaten === 'allies' ? 'their' : 'its'} ports.`}
        </p>
        <p className="war-result">{RESULT_LABELS[war.result]}</p>
        <p className="hint">Against history: {signed(war.score)} (bases {signed(war.basesScore)}, ships {signed(war.shipsScore)}). "War" has the figures.</p>
        <div className="dialog-buttons">
          <button type="button" onClick={onNewWar}>New war</button>
          <button type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
