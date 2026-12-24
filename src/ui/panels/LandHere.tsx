import type { BaseView, TaskForceView } from '../../sim/view.ts'
import { formatNmi } from '../format.ts'
import { tip, whyTip } from '../help/tip.ts'
import { boundOf } from '../intel/bound.ts'
import { landFrom, landWith } from './landHere.ts'

interface LandHereProps {
  base: BaseView
  side: BaseView['side']
  bases: readonly BaseView[]
  taskForces: readonly TaskForceView[]
  /** Opens one of the side's own bases, on its ships and what they can load. The chart stays where it is. */
  onBase: (baseId: string) => void
  onTaskForce: (id: number) => void
  /** Sends a force to this base. */
  onSend: (id: number) => void
}

const number = (value: number): string => (value > 0 ? value.toLocaleString('en-GB') : '–')

/** What a landing here could be made with: the player's forces with men aboard, and the nearest bases with men and with transports. Closed until it is wanted. */
export function LandHere({ base, side, bases, taskForces, onBase, onTaskForce, onSend }: LandHereProps) {
  return (
    <details className="land-here">
      <summary>To land here</summary>
      <LandHereRows base={base} side={side} bases={bases} taskForces={taskForces} onBase={onBase} onTaskForce={onTaskForce} onSend={onSend} />
    </details>
  )
}

function LandHereRows({ base, side, bases, taskForces, onBase, onTaskForce, onSend }: LandHereProps) {
  const forces = landWith(base, taskForces)
  return (
    <>
      <table className="air-squadrons">
        <thead><tr><th scope="col">Nearest bases</th><th scope="col" className="number">Away</th><th scope="col" className="number">Men</th><th scope="col" className="number">Transports for</th></tr></thead>
        <tbody>
          {landFrom(base, bases, side).map(from => (
            <tr key={from.id}>
              <td><button type="button" className="link" {...tip(from.name, { line: 'Opens it, to load men and ships there.' })} onClick={() => onBase(from.id)}>{from.name}</button></td>
              <td className="number">{formatNmi(from.nmi)}</td>
              <td className="number">{number(from.men)}</td>
              <td className="number">{number(from.lift)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h4>Your forces with men aboard</h4>
      {forces.length === 0 && <p className="hint">None at sea.</p>}
      {forces.map(({ taskForce, nmi, men }) => {
        const coming = boundOf(taskForce, bases)?.base?.id === base.id || (taskForce.landingParty?.at?.off === true && taskForce.landingParty.at.base === base.id)
        return (
          <div key={taskForce.id} className="land-here-force">
            <button type="button" className="link" onClick={() => onTaskForce(taskForce.id)}>{taskForce.name}</button>
            <span>{men.toLocaleString('en-GB')} men, {formatNmi(nmi)} away</span>
            <button type="button" disabled={coming} {...(coming ? whyTip('Send here', 'It is on its way, or there already.') : tip('Send here', { line: 'Sets this as its destination. Its card then offers the landing.' }))} onClick={() => onSend(taskForce.id)}>Send here</button>
          </div>
        )
      })}
    </>
  )
}
