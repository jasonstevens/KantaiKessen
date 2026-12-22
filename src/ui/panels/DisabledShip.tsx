import type { Command } from '../../sim/command.ts'
import { formatTime } from '../../sim/core/clock.ts'
import type { DisabledChoice } from '../../sim/unit/taskForce.ts'
import type { TaskForceView } from '../../sim/view.ts'
import { whyTip } from '../help/tip.ts'
import { shipTitle } from './ShipList.tsx'

function named(taskForce: TaskForceView): string {
  const ship = taskForce.ships.find(each => each.id === taskForce.disabled?.shipId)
  return ship ? shipTitle(ship) : 'A ship'
}

/** What can be done with a disabled ship, each with its button's words, and why it can't be done now where it can't. */
export function disabledShipChoices(taskForce: TaskForceView): { choice: DisabledChoice; label: string; refused?: string }[] {
  if (!taskForce.disabled || taskForce.disabled.scuttleAt !== undefined) return []
  if (taskForce.disabled.choice === 'tow') return [{ choice: 'standBy', label: 'Cast off the tow and stand by her' }, { choice: 'scuttle', label: 'Take off her men and sink her' }]
  const tow = taskForce.towOffered
  return [
    tow && 'by' in tow ? { choice: 'tow', label: `Tow her with ${tow.by} at ${tow.knots} knots` } : { choice: 'tow', label: 'Tow her', refused: tow?.refused ?? 'No ship near enough can tow her.' },
    { choice: 'standBy', label: taskForce.shipIds.length > 1 ? 'Stand by her and help fight her damage' : 'Let her lie, and wait' },
    { choice: 'scuttle', label: 'Take off her men and sink her' },
  ]
}

interface DisabledShipProps {
  taskForce: TaskForceView
  onCommand: (command: Command) => void
}

/** On the card of a force lying by a disabled ship: how she is, and whether to tow her, stand by her or sink her (`combat/disabled.ts`). */
export function DisabledShip({ taskForce, onCommand }: DisabledShipProps) {
  const disabled = taskForce.disabled
  if (!disabled) return null
  const clock = (time: number): string => `${formatTime(time).split(', ')[1]} GMT`
  if (disabled.scuttleAt !== undefined) return <p className="warning">{named(taskForce)}: her men are being taken off. She will be sunk about {clock(disabled.scuttleAt)}.</p>
  const choices = disabledShipChoices(taskForce)
  const refused = choices.find(each => each.refused)?.refused
  return (
    <div className="fuel-decision" role="group" aria-label="Disabled ship">
      <p className="warning">
        {named(taskForce)} lies disabled. {disabled.choice === 'tow' ? 'She is in tow for port.' : disabled.choice === 'standBy' ? `Standing by her: the question comes again about ${clock(disabled.deadline)}.` : disabled.told ? `Unanswered by ${clock(disabled.deadline)}, the staff will decide.` : 'Her force has just been told.'}
      </p>
      <div className="panel-buttons">
        {choices.map(({ choice, label, refused: why }) => (
          <button key={choice} type="button" disabled={why !== undefined} {...whyTip(label, why)} onClick={() => onCommand({ type: 'DecideDisabledShip', taskForceId: taskForce.id, decisionId: disabled.id, choice })}>{label}</button>
        ))}
      </div>
      {refused && <p className="hint">{refused}</p>}
    </div>
  )
}
