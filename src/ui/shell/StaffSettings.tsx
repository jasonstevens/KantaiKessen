import type { Side } from '../../sim/unit/taskForce.ts'
import { StaffToggle } from '../symbols/StaffToggle.tsx'

interface StaffSettingsProps {
  side: Side
  staff: { convoys: boolean; operations: boolean; submarines: boolean }
  onStaff: (what: 'convoys' | 'operations' | 'submarines', on: boolean) => void
}

/** What the player leaves to the staff: one switch a thing, in name order. */
export function StaffSettings({ side, staff, onStaff }: StaffSettingsProps) {
  return (
    <fieldset className="staff-settings">
      <legend>Left to the staff</legend>
      <StaffToggle side={side} label="Convoys" on={staff.convoys} onChange={on => onStaff('convoys', on)} />
      <StaffToggle side={side} label="Fleet operations" on={staff.operations} onChange={on => onStaff('operations', on)} />
      <StaffToggle side={side} label="Submarine patrols" on={staff.submarines} onChange={on => onStaff('submarines', on)} />
    </fieldset>
  )
}
