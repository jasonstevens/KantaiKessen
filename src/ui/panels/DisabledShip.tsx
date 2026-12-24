import type { Command } from '../../sim/command.ts'
import { formatTime } from '../../sim/core/clock.ts'
import type { DisabledChoice, ScuttleMeans } from '../../sim/unit/taskForce.ts'
import type { TaskForceView } from '../../sim/view.ts'
import { whyTip } from '../help/tip.ts'
import { shipTitle } from './ShipList.tsx'

function named(taskForce: TaskForceView): string {
  const ship = taskForce.ships.find(each => each.id === taskForce.disabled?.shipId)
  return ship ? shipTitle(ship) : 'A ship'
}

const clock = (time: number): string => `${formatTime(time).split(', ')[1]} GMT`
const nmi = (miles: number): string => `${Math.round(miles)} nmi`
/** A length of time to the five minutes, to the hour where it is many, or in days. */
function about(seconds: number): string {
  const minutes = Math.round(seconds / 300) * 5
  if (minutes < 60) return `${minutes} min`
  if (minutes >= 2880) return `${Math.round(minutes / 1440)} days`
  if (minutes >= 600) return `${Math.round(minutes / 60)} h`
  return `${Math.floor(minutes / 60)} h${minutes % 60 === 0 ? '' : ` ${minutes % 60} min`}`
}

const LABELS: Record<DisabledChoice, string> = {
  leave: 'Leave her',
  scuttle: 'Sink her',
  standBy: 'Stand by her',
  tow: 'Tow her',
}

const AMMUNITION: Record<ScuttleMeans, (count: number) => string> = {
  guns: count => `${count} rounds`,
  seaValves: () => 'her sea valves',
  torpedoes: count => (count === 1 ? '1 torpedo' : `${count} torpedoes`),
}

export interface DisabledShipChoice {
  choice: DisabledChoice
  label: string
  /** What it costs in a word or two, for the alert's button. */
  cost: string
  /** What it costs and risks, for the card. */
  note: string
  /** Why it can't be done now. */
  refused?: string
}

/** What can be done with a disabled ship, always the same four in the same order: what each takes and risks, and why it can't be done now where it can't. */
export function disabledShipChoices(taskForce: TaskForceView): DisabledShipChoice[] {
  const { disabled, disabledOutlook: outlook, towOffered: tow } = taskForce
  if (!disabled || !outlook) return []
  const inTow = disabled.choice === 'tow'
  const comes = outlook.enemy?.arrivesSeconds
  /** What the enemy might do to a choice that takes so long. */
  const risk = (seconds: number): string => (comes !== undefined && comes < seconds ? ' The enemy could be here first.' : '')
  const { sink } = outlook
  const choice = (which: DisabledChoice, cost: string, note: string, refused: string | undefined): DisabledShipChoice => ({ choice: which, label: LABELS[which], cost, note: refused ?? note, ...(refused !== undefined && { refused }) })
  const towable = tow && 'by' in tow ? tow : undefined
  const noTow = inTow ? 'She is in tow for port.' : disabled.scuttleAt !== undefined ? outlook.refused.standBy : towable ? undefined : tow && 'refused' in tow ? tow.refused : 'No ship near enough can tow her.'
  return [
    choice('tow', outlook.tow ? `${about(outlook.tow.seconds)} to ${outlook.tow.port}` : `${towable?.knots ?? 0} knots`, `${towable?.by ?? 'A ship'} at ${towable?.knots ?? 0} knots${outlook.tow ? `: ${nmi(outlook.tow.nmi)} to ${outlook.tow.port}, about ${about(outlook.tow.seconds)}` : ', with no port known to make for'}.${risk(outlook.tow?.seconds ?? Infinity)}`, noTow),
    choice('standBy', '', `${inTow ? 'The tow is cast off. ' : ''}${taskForce.shipIds.length > 1 ? 'Hoses and pumps are passed to her.' : 'Her own people fight her damage.'} You are asked again only if something changes: a tow can be had, the enemy is nearer, or she is hit.${risk(6 * 3600)}`, outlook.refused.standBy),
    choice('scuttle', sink ? `${AMMUNITION[sink.means](sink.count)}, ${about(sink.seconds)}` : '', sink ? `${sink.means === 'torpedoes' ? `Up to ${AMMUNITION.torpedoes(sink.count)} of ${sink.ready}` : sink.means === 'guns' ? `Up to ${AMMUNITION.guns(sink.count)}` : 'Her sea valves are opened'}, about ${about(sink.seconds)}. She may not sink: that is known an hour after.${risk(sink.seconds)}` : '', outlook.refused.scuttle),
    choice('leave', outlook.leaveSeconds > 0 ? about(outlook.leaveSeconds) : 'at once', `${outlook.leaveSeconds > 0 ? `${about(outlook.leaveSeconds)} to take off her men, then she drifts` : 'At once: she drifts'}. The enemy may find her, or we may go back.${outlook.leaveSeconds > 0 ? risk(outlook.leaveSeconds) : ''}`, outlook.refused.leave),
  ]
}

/** How it stands with her, in a line. */
function standing(taskForce: TaskForceView): string {
  const { disabled } = taskForce
  if (!disabled) return ''
  const now = disabled.tries?.at(-1)
  if (disabled.left !== undefined) return `Adrift since ${clock(disabled.left)}, with nobody aboard. To tow or sink her, send ships to join her.`
  if (disabled.scuttleAt !== undefined) {
    if (!now || now.failed) return `Her men are being taken off. She will be fired on from about ${clock(disabled.scuttleAt)}.`
    if (now.means === 'seaValves') return 'Her sea valves are open and she is filling.'
    return now.means === 'torpedoes' ? `Being sunk: ${now.fired === 1 ? '1 torpedo' : `${now.fired} torpedoes`} fired, ${now.worked} went off.` : `Being sunk: ${now.fired} rounds fired into her.`
  }
  if (disabled.leaveAt !== undefined) return `Her men are being taken off. She will be left about ${clock(disabled.leaveAt)}.`
  const still = now?.failed ? 'She will not sink. ' : ''
  if (disabled.choice === 'tow') return 'She is in tow for port.'
  if (disabled.choice === 'standBy') return `${still}Standing by her. You will be asked again if a tow can be had, the enemy is nearer or she is hit.`
  return `${still}${disabled.told ? `Unanswered by ${clock(disabled.deadline)}, the staff will decide.` : 'Her force has just been told.'}`
}

interface DisabledShipProps {
  taskForce: TaskForceView
  onCommand: (command: Command) => void
}

/** On the card of a force lying by a disabled ship: how she is, what is known of the enemy, and whether to tow her, stand by her, sink her or leave her (`combat/disabled.ts`). */
export function DisabledShip({ taskForce, onCommand }: DisabledShipProps) {
  const { disabled, disabledOutlook: outlook } = taskForce
  if (!disabled || !outlook) return null
  const { enemy } = outlook
  return (
    <div className="fuel-decision disabled-ship" role="group" aria-label="Disabled ship">
      <p className="warning">{named(taskForce)} lies disabled. {standing(taskForce)}</p>
      <p className="hint disabled-enemy">
        {enemy ? `Enemy warships ${nmi(enemy.nmi)} off, seen ${enemy.seen < 300 ? 'now' : `${about(enemy.seen)} ago`}: they could be here ${enemy.arrivesSeconds < 300 ? 'now' : `in ${about(enemy.arrivesSeconds)}`}.` : 'No enemy warships reported in the last 3 h.'}
      </p>
      <ul className="disabled-choices">
        {disabledShipChoices(taskForce).map(({ choice, label, note, refused }) => (
          <li key={choice}>
            <button type="button" disabled={refused !== undefined} aria-describedby={`disabled-${taskForce.id}-${choice}`} {...whyTip(label, refused)} onClick={() => onCommand({ type: 'DecideDisabledShip', taskForceId: taskForce.id, decisionId: disabled.id, choice })}>{label}</button>
            <span className="hint" id={`disabled-${taskForce.id}-${choice}`}>{note}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
