import type { Side } from '../../sim/unit/taskForce.ts'
import { tipIf } from '../help/tip.ts'

interface StaffMarkProps {
  /** The side the player commands: the mark is that navy's own. */
  side: Side
  /** Its height and width in pixels. */
  size?: number
  /** Worn by a control that names itself: the mark says nothing of its own. */
  decorative?: boolean
}

/** What the mark says, on hover and to screen readers. */
export const STAFF_MARK_LABEL = 'Run by the staff'

const CLOTH = '#232a35'
const GOLD = '#d9a441'
const BRIGHT = '#f3d089'
const SILVER = '#e3e7ea'

/** A five-pointed star about (12, 6), as on a US Navy line officer's sleeve. */
const STAR = 'M12 0.8L13.3 4.2L17 4.3L14.1 6.6L15.1 10.2L12 8.1L8.9 10.2L9.9 6.6L7 4.3L10.7 4.2Z'

/** A cherry blossom: five round petals about a centre. */
function Blossom({ x, y }: { x: number; y: number }) {
  const petals = [0, 1, 2, 3, 4].map(index => {
    const angle = ((index * 72 - 90) * Math.PI) / 180
    return <circle key={index} cx={x + Math.cos(angle) * 2.4} cy={y + Math.sin(angle) * 2.4} r={2} />
  })
  return (
    <>
      <g fill={SILVER} stroke={CLOTH} strokeWidth={0.4}>{petals}</g>
      <circle cx={x} cy={y} r={0.9} fill={CLOTH} />
    </>
  )
}

/**
 * The mark of something the staff is running, worn in its top right corner: an officer's rank as the player's
 * own navy wore it, a commander's in both (`doc/interface.md`, "The staff mark"). The Allies' is the US Navy
 * line officer's cuff, three gold rings under a star; Japan's is the collar tab of the blue uniform, two gold
 * stripes with two silver cherry blossoms on them. Its name is the span's, not a title in the drawing, so a
 * heading's text stays its own.
 */
export function StaffMark({ side, size = 22, decorative }: StaffMarkProps) {
  return (
    <span className="staff-mark" {...tipIf(decorative ? undefined : STAFF_MARK_LABEL, { line: 'Your staff runs this. Give it an order and it is yours again.', page: 'staff' })}>
      <svg viewBox="0 0 24 24" width={size} height={size} {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': STAFF_MARK_LABEL })}>
      <rect x={0.5} y={0.5} width={23} height={23} rx={3} fill={CLOTH} stroke={GOLD} />
      {side === 'japan' ? (
        <>
          <path d="M1 6.5H23V11.3H1ZM1 12.7H23V17.5H1Z" fill={GOLD} />
          <Blossom x={7.5} y={12} />
          <Blossom x={16.5} y={12} />
        </>
      ) : (
        <>
          <path d={STAR} fill={BRIGHT} />
          <path d="M1 12.8H23V15.4H1ZM1 16.6H23V19.2H1ZM1 20.4H23V22.5H1Z" fill={GOLD} />
        </>
      )}
      </svg>
    </span>
  )
}
