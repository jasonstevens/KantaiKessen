import type { Side } from '../../sim/unit/taskForce.ts'
import { tip } from '../help/tip.ts'
import { StaffToggle } from '../symbols/StaffToggle.tsx'

interface StaffSettingsProps {
  side: Side
  staff: { convoys: boolean; operations: boolean; submarines: boolean }
  onStaff: (what: 'convoys' | 'operations' | 'submarines', on: boolean) => void
  /** How many plans the staff has, and its panel of them. */
  plans: number
  plansOpen: boolean
  onPlans: () => void
}

/** What the player leaves to the staff: one switch a thing, in name order. */
export function StaffSettings({ side, staff, onStaff, plans, plansOpen, onPlans }: StaffSettingsProps) {
  return (
    <fieldset className="staff-settings">
      <legend>Left to the staff</legend>
      <StaffToggle side={side} label="Convoys" on={staff.convoys} onChange={on => onStaff('convoys', on)} />
      <StaffToggle side={side} label="Fleet operations" on={staff.operations} onChange={on => onStaff('operations', on)} />
      <StaffToggle side={side} label="Submarine patrols" on={staff.submarines} onChange={on => onStaff('submarines', on)} />
      <button type="button" className="staff-plans-button" aria-pressed={plansOpen} {...tip("The staff's plans", { line: 'What the staff intends, has ordered or holds back from, and why. You can hold any of it, or have it done.', page: 'staff' })} onClick={onPlans}>The staff's plans<span>{plans}</span></button>
    </fieldset>
  )
}
