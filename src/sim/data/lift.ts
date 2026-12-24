import type { ShipClass, ShipType } from './schema.ts'

/** Troops a warship takes as a fast transport, where her class's data gives no figure. */
export const FAST_TROOPS = {
  destroyer: 150,
  lightCruiser: 300,
}

/** Tons of stores a warship takes on her deck and mess decks as a fast transport, her torpedo reloads landed to make room. */
export const FAST_STORES_TONS = {
  destroyer: 30,
  lightCruiser: 60,
}

/** What a ship of a class carries for others: oil in an oiler's cargo tanks, supplies in a hold, troops. */
export function carries(shipClass: ShipClass): { oilTons: number; suppliesTons: number; troops: number } {
  return {
    oilTons: shipClass.type === 'oiler' ? (shipClass.carries?.oilTons ?? 0) : 0,
    suppliesTons: shipClass.carries?.cargoTons ?? 0,
    troops: shipClass.carries?.troops ?? (FAST_TROOPS as Partial<Record<ShipType, number>>)[shipClass.type] ?? 0,
  }
}

/** Whether a ship is one that is built to carry stores or men, not a warship lent to it. */
export const hasHold = (shipClass: ShipClass): boolean => (shipClass.carries?.cargoTons ?? 0) > 0 || ((shipClass.carries?.troops ?? 0) > 0 && !(shipClass.type in FAST_STORES_TONS))

/** What a force's ships carry between them. Warships take stores only where none of the force is a ship with a hold. */
export function liftOf(classes: readonly ShipClass[]): { oilTons: number; suppliesTons: number; troops: number; warshipTroops: number } {
  const total = { oilTons: 0, suppliesTons: 0, troops: 0, warshipTroops: 0 }
  let fast = 0
  let holds = false
  for (const shipClass of classes) {
    const each = carries(shipClass)
    total.oilTons += each.oilTons
    total.suppliesTons += each.suppliesTons
    total.troops += each.troops
    fast += (FAST_STORES_TONS as Partial<Record<ShipType, number>>)[shipClass.type] ?? 0
    if (hasHold(shipClass)) holds = true
    else total.warshipTroops += each.troops
  }
  if (!holds) total.suppliesTons = fast
  return total
}
