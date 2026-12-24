import type { Side } from '../../sim/unit/taskForce.ts'
import type { BaseView } from '../../sim/view.ts'
import type { PanelTile } from './PanelFrame.tsx'

/** Whether the enemy is ashore at one of the side's own bases and the fight for it is not over. */
export const underAttack = (base: BaseView, side: Side): boolean => base.ashore !== undefined && base.ashore.side !== side && !base.ashore.heldOut

/** The airfield as the panel's tile has it: the side's own by the fields in use, the enemy's by what is known of it. */
export function airfieldTile(base: BaseView, own: boolean): Pick<PanelTile, 'note' | 'value'> {
  const { airfield } = base
  if (!airfield) return { value: 'None' }
  const kind = airfield.land ? (airfield.seaplanes ? 'land and sea' : 'land aircraft') : 'seaplanes only'
  // Of the enemy's the record says only what the place has a field for, and the staff whether aircraft were seen to use it.
  if (!own) return base.believed.field ? { value: 'In use', note: kind } : { value: 'Not known' }
  const damage = airfield.damage ?? 0
  if (airfield.land && base.fields && !base.fields.each.some(field => field.open)) {
    const building = base.fields.each.some(field => field.work > 0)
    return { value: building ? 'Building' : 'None', ...(airfield.seaplanes && { note: 'seaplanes only' }) }
  }
  return { value: damage >= 0.5 ? 'Out of action' : damage > 0.05 ? 'Cratered' : 'Open', note: kind }
}
