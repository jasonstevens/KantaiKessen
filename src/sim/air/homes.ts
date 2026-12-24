import type { SimState } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import type { Home } from './types.ts'

/** A home as a string, to tell two apart and to key what is kept by home. */
export function homeKey(home: Home): string {
  return 'shipId' in home ? `ship:${home.shipId}` : `base:${home.baseId}`
}

/** A home's standing orders, made with none where it has none yet. */
export function airOrderOf(state: SimState, home: Home): { cap: number; staff?: boolean } {
  const key = homeKey(home)
  return state.airOrders.find(order => homeKey(order.home) === key) ?? { cap: 0 }
}

/** Whether the staff runs a home's air operations: the other side's always, and a base's unless the player has taken them. */
export function staffRuns(state: SimState, home: Home, side: Side): boolean {
  if (state.human !== side) return true
  return airOrderOf(state, home).staff ?? 'baseId' in home
}
