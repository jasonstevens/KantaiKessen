import type { ShipClass, ShipType } from './schema.ts'

/** Troops a warship takes as a fast transport, where her class's data gives no figure. */
const FAST_TROOPS: Partial<Record<ShipType, number>> = {
  destroyer: 150,
  lightCruiser: 300,
}

/** What a ship of a class carries for others: oil in an oiler's cargo tanks, supplies in a hold, troops. */
export function carries(shipClass: ShipClass): { oilTons: number; suppliesTons: number; troops: number } {
  return {
    oilTons: shipClass.type === 'oiler' ? (shipClass.carries?.oilTons ?? 0) : 0,
    suppliesTons: shipClass.carries?.cargoTons ?? 0,
    troops: shipClass.carries?.troops ?? FAST_TROOPS[shipClass.type] ?? 0,
  }
}
