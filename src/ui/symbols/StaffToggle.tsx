import type { Side } from '../../sim/unit/taskForce.ts'
import { StaffMark } from './StaffMark.tsx'

interface StaffToggleProps {
  /** The side the player commands, whose staff mark the switch wears. */
  side: Side
  /** What the staff would run: the switch's name. */
  label: string
  /** Shorter words to show, where the name is long for its place. */
  text?: string
  on: boolean
  onChange: (on: boolean) => void
}

/**
 * The switch that hands something to the staff or takes it back: the staff mark and what it runs, lit while the
 * staff has it and dim while the player does. It is the same size either way, so nothing beside it moves.
 */
export function StaffToggle({ side, label, text, on, onChange }: StaffToggleProps) {
  return (
    <button type="button" role="switch" className="staff-toggle" aria-checked={on} aria-label={label} title={on ? 'The staff runs this: click to take it back' : 'Click to leave this to the staff'} onClick={() => onChange(!on)}>
      <StaffMark side={side} size={18} decorative />
      <span>{text ?? label}</span>
    </button>
  )
}
