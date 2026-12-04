interface StaffSettingsProps {
  staff: { convoys: boolean; operations: boolean; submarines: boolean }
  onStaff: (what: 'convoys' | 'operations' | 'submarines', on: boolean) => void
}

/** What the player leaves to the staff: one line a thing, in name order. */
export function StaffSettings({ staff, onStaff }: StaffSettingsProps) {
  return (
    <fieldset className="staff-settings">
      <legend>Left to the staff</legend>
      <label className="check">
        <input type="checkbox" checked={staff.convoys} onChange={event => onStaff('convoys', event.target.checked)} />
        <span>Convoys</span>
      </label>
      <label className="check">
        <input type="checkbox" checked={staff.operations} onChange={event => onStaff('operations', event.target.checked)} />
        <span>Fleet operations</span>
      </label>
      <label className="check">
        <input type="checkbox" checked={staff.submarines} onChange={event => onStaff('submarines', event.target.checked)} />
        <span>Submarine patrols</span>
      </label>
    </fieldset>
  )
}
