import type { Side } from '../../sim/unit/taskForce.ts'
import { StaffMark } from '../symbols/StaffMark.tsx'
import type { ForceAir } from './forceAir.ts'

const FLOWN: Record<ForceAir['flownBy'], string> = {
  nobody: 'Nobody is flying its aircraft.',
  player: 'You fly its aircraft.',
  staff: 'The staff flies its aircraft.',
}

/** Who is flying a force's aircraft, and the way to change it, on its card. It keeps two lines' room, so what is under it stays put. */
export function AirLine({ air, side, lone, onStaff }: { air: ForceAir; side: Side; lone: boolean; onStaff: (on: boolean) => void }) {
  const staff = air.flownBy === 'staff'
  return (
    <p className="air-line" aria-label="Aircraft">
      <span className={air.bare ? 'air-line-aloft bare' : 'air-line-aloft'}>{air.aloft}</span>{' '}
      {staff && <><StaffMark side={side} size={13} />{' '}</>}{lone ? FLOWN[air.flownBy].replace('its', 'her') : FLOWN[air.flownBy]}{' '}
      <button type="button" className="link" onClick={() => onStaff(!staff)}>{staff ? 'Fly them yourself' : 'Leave them to the staff'}</button>
    </p>
  )
}
