import type { ShipClass, ShipType } from './schema.ts'

/** Troops a warship takes as a fast transport, where her class's data gives no figure. */
export const FAST_TROOPS = {
  destroyer: 150,
  lightCruiser: 300,
}

/** What a ship of a class carries for others: oil in an oiler's cargo tanks, supplies in a hold, troops. */
export function carries(shipClass: ShipClass): { oilTons: number; suppliesTons: number; troops: number } {
  return {
    oilTons: shipClass.type === 'oiler' ? (shipClass.carries?.oilTons ?? 0) : 0,
    suppliesTons: shipClass.carries?.cargoTons ?? 0,
    troops: shipClass.carries?.troops ?? (FAST_TROOPS as Partial<Record<ShipType, number>>)[shipClass.type] ?? 0,
  }
}
