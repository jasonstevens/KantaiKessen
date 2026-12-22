import type { ShipState } from '../state.ts'

/** A ship plainly finished: abandoned, or stopped and burning. Ships and forces leave her for those still fighting. */
export function finished(ship: ShipState): boolean {
  return ship.damage?.abandoned !== undefined || ((ship.battle?.speedKnots ?? 0) < 2 && (ship.damage?.fire.some(fire => fire > 0.5) ?? false))
}
