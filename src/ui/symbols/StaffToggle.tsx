import type { Side } from '../../sim/unit/taskForce.ts'
import { StaffMark } from './StaffMark.tsx'
import { Switch } from './Switch.tsx'

interface StaffToggleProps {
  /** The side the player commands, whose staff mark the switch wears. */
  side: Side
  /** What the staff would run: the switch's name. */
  label: string
  /** Shorter words to show, where the name is long for its place. */
  text?: string
  /** Its name for the Field Manual's "Show me". */
  guide?: string
  on: boolean
  onChange: (on: boolean) => void
}

/**
 * The switch that hands something to the staff or takes it back: the staff mark and what it runs, lit while the
 * staff has it and dim while the player does. It is the same size either way, so nothing beside it moves.
 */
export function StaffToggle({ side, label, text, guide, on, onChange }: StaffToggleProps) {
  return (
    <Switch
      className="staff-toggle"
      label={label}
      {...(text !== undefined && { text })}
      title={on ? 'The staff runs this: click to take it back' : 'Click to leave this to the staff'}
      page="staff"
      {...(guide !== undefined && { guide })}
      mark={<StaffMark side={side} size={18} decorative />}
      on={on}
      onChange={onChange}
    />
  )
}
