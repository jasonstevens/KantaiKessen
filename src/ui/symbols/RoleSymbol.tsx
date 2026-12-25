import type { AircraftRole } from '../../sim/data/schema.ts'
import { ROLE_COLOURS, ROLE_LABELS } from '../panels/airLabels.ts'

/**
 * An aircraft of each role seen from above, nose to the right, within five units of its centre, so the roles can be
 * told apart by shape as well as colour: a fighter short and stubby, a dive bomber with tapered wings, a torpedo
 * bomber long with square wings, a bomber with two engines, a piloted bomb with the stubs of wings, a floatplane on her floats, a flying boat broad in the
 * hull. One per line, in name order.
 */
export const ROLE_SHAPES: Record<AircraftRole, string> = {
  diveBomber: 'M4.6 0 L3.8 -0.8 L2.2 -0.9 L1 -4.6 L-0.4 -4.6 L-1.4 -0.8 L-3.8 -0.6 L-4.2 -2.2 L-5 -2.2 L-4.8 0 L-5 2.2 L-4.2 2.2 L-3.8 0.6 L-1.4 0.8 L-0.4 4.6 L1 4.6 L2.2 0.9 L3.8 0.8 Z',
  fighter: 'M3.6 0 L3 -1 L1.6 -1 L1.4 -3.8 L-0.6 -3.8 L-0.6 -0.8 L-3.2 -0.5 L-3.4 -1.8 L-4.3 -1.8 L-4.1 0 L-4.3 1.8 L-3.4 1.8 L-3.2 0.5 L-0.6 0.8 L-0.6 3.8 L1.4 3.8 L1.6 1 L3 1 Z',
  floatplane: 'M3.8 0 L3.1 -0.8 L1.4 -0.8 L1.2 -4.4 L-0.3 -4.4 L-0.4 -0.7 L-3.6 -0.5 L-3.9 -1.9 L-4.7 -1.9 L-4.5 0 L-4.7 1.9 L-3.9 1.9 L-3.6 0.5 L-0.4 0.7 L-0.3 4.4 L1.2 4.4 L1.4 0.8 L3.1 0.8 Z M-2.4 -3.2 L-2.4 -2 L4.4 -2 L4.4 -3.2 Z M-2.4 2 L-2.4 3.2 L4.4 3.2 L4.4 2 Z',
  flyingBoat: 'M5 0 L4.4 -1.2 L3 -1.5 L1.4 -1.5 L1.4 -2.2 L2.6 -2.3 L2.6 -3.2 L1.4 -3.3 L1.2 -5 L-0.6 -5 L-0.8 -1.4 L-3.8 -0.8 L-4.2 -2.6 L-5 -2.6 L-4.8 0 L-5 2.6 L-4.2 2.6 L-3.8 0.8 L-0.8 1.4 L-0.6 5 L1.2 5 L1.4 3.3 L2.6 3.2 L2.6 2.3 L1.4 2.2 L1.4 1.5 L3 1.5 L4.4 1.2 Z',
  levelBomber: 'M5 0 L4.2 -0.7 L1.4 -0.8 L1.4 -1.7 L3.2 -1.8 L3.2 -2.9 L1.4 -3 L0.8 -5 L-0.4 -5 L-0.8 -0.7 L-4 -0.5 L-4.3 -2.4 L-5 -2.4 L-4.8 0 L-5 2.4 L-4.3 2.4 L-4 0.5 L-0.8 0.7 L-0.4 5 L0.8 5 L1.4 3 L3.2 2.9 L3.2 1.8 L1.4 1.7 L1.4 0.8 L4.2 0.7 Z',
  pilotedBomb: 'M4.6 0 L3.8 -0.8 L0.8 -0.8 L0.4 -2.6 L-0.8 -2.6 L-0.8 -0.7 L-3.4 -0.6 L-3.6 -1.6 L-4.4 -1.6 L-4.3 0 L-4.4 1.6 L-3.6 1.6 L-3.4 0.6 L-0.8 0.7 L-0.8 2.6 L0.4 2.6 L0.8 0.8 L3.8 0.8 Z',
  torpedoBomber: 'M5 0 L4.2 -0.9 L1.8 -0.9 L1.8 -5 L0.2 -5 L-0.2 -0.9 L-4 -0.6 L-4.2 -2.6 L-5 -2.6 L-4.8 0 L-5 2.6 L-4.2 2.6 L-4 0.6 L-0.2 0.9 L0.2 5 L1.8 5 L1.8 0.9 L4.2 0.9 Z',
}

interface RoleSymbolProps {
  role: AircraftRole
  /** Its height and width in pixels. */
  size?: number
}

/** A role's aircraft in its colour, for a list or a key. */
export function RoleSymbol({ role, size = 14 }: RoleSymbolProps) {
  return (
    <svg className="role-symbol" viewBox="-5.5 -5.5 11 11" width={size} height={size} role="img" aria-label={ROLE_LABELS[role]}>
      <path d={ROLE_SHAPES[role]} fill={ROLE_COLOURS[role]} />
    </svg>
  )
}
