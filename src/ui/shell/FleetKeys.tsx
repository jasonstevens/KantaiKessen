import { useId } from 'react'
import type { Side } from '../../sim/unit/taskForce.ts'
import { tip } from '../help/tip.ts'
import { StaffMark } from '../symbols/StaffMark.tsx'

interface FleetKeysProps {
  side: Side
  /** Whether the staff has "Fleet operations". */
  staffHas: boolean
  onStaff: (on: boolean) => void
  /** How many of the six kinds of work the staff has, and the way to their switches. */
  left: number
  onMore: () => void
}

const ASKED = 'Who runs the fleet'
const MEANS = {
  player: 'Warships wait in port for your orders, and carriers fly nothing until you say.',
  staff: 'The staff sails the fleet and flies its aircraft. Any force is yours when you order it.',
}

/**
 * Who runs the fleet, in sight at the foot of the forces list whatever it is scrolled to (`doc/interface.md`, "Who runs
 * the fleet"). It is the same setting as "Fleet operations" among the staff's switches. Its line keeps the room of the
 * longer of its two sentences, so the keys never move.
 */
export function FleetKeys({ side, staffHas, onStaff, left, onMore }: FleetKeysProps) {
  const name = useId()
  return (
    <div className="fleet-keys" role="radiogroup" aria-label={ASKED}>
      <span className="fleet-keys-legend">{ASKED}</span>
      <div className="war-keys-row">
        <label className="war-key"><input type="radio" className="war-key-input" name={name} value="player" checked={!staffHas} onChange={() => onStaff(false)} /><b>You</b></label>
        <label className="war-key"><input type="radio" className="war-key-input" name={name} value="staff" checked={staffHas} onChange={() => onStaff(true)} /><StaffMark side={side} size={16} decorative /><b>The staff</b></label>
      </div>
      <p className="fleet-keys-line">{staffHas ? MEANS.staff : MEANS.player}</p>
      <button type="button" className="link fleet-keys-more" {...tip('Left to the staff', { line: 'The six kinds of work the staff can do for you, at the foot of this list. Press to go to them.', page: 'staff' })} onClick={onMore}>Left to the staff: <b>{left}</b> of 6</button>
    </div>
  )
}

/** The same two keys, small, at the foot of the rail the list folds to. */
export function FleetKeysRail({ staffHas, onStaff }: Pick<FleetKeysProps, 'staffHas' | 'onStaff'>) {
  const name = useId()
  return (
    <div className="fleet-keys-rail" role="radiogroup" aria-label={ASKED}>
      <span>Fleet</span>
      <label className="war-key" {...tip(`${ASKED}: you`, { line: MEANS.player, page: 'staff' })}><input type="radio" className="war-key-input" name={name} value="player" checked={!staffHas} onChange={() => onStaff(false)} /><b>You</b></label>
      <label className="war-key" {...tip(`${ASKED}: the staff`, { line: MEANS.staff, page: 'staff' })}><input type="radio" className="war-key-input" name={name} value="staff" checked={staffHas} onChange={() => onStaff(true)} /><b>Staff</b></label>
    </div>
  )
}
