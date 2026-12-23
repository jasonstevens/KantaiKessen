import { SECONDS_PER_DAY } from '../core/clock.ts'
import { carries } from '../data/lift.ts'
import type { ShipClass } from '../data/schema.ts'
import type { BaseState, SimState, World } from '../state.ts'

/** Merchant ships in port between voyages of the home trade (`trade.ts`), which sends them out. */
type Kind = 'oil' | 'supplies'

/** How long a ship lies in port after each voyage there and back, for all her loading, discharging, coaling and mending. */
const PORT_SECONDS: Record<Kind, number> = { oil: 8 * SECONDS_PER_DAY, supplies: 18 * SECONDS_PER_DAY }

/** What a merchant ship of a class carries home: only those that are one of a count, cargo ships for ore and food and tankers for oil. */
export function loadOf(shipClass: ShipClass | undefined, kind: Kind): number {
  if (!shipClass) return 0
  if (kind === 'oil') return carries(shipClass).oilTons
  return shipClass.type === 'cargoShip' ? carries(shipClass).suppliesTons : 0
}

/** Ships home from a voyage lie alongside for their time in port, and are not among those that can sail. */
export function lieInPort(state: SimState, world: World, base: BaseState, classId: string): void {
  const kind = loadOf(world.data.classes[classId], 'oil') > 0 ? 'oil' : 'supplies'
  const until = state.time + PORT_SECONDS[kind]
  const turning = (base.turning ??= [])
  const same = turning.find(each => each.classId === classId && each.until === until)
  if (same) same.count++
  else turning.push({ classId, count: 1, until })
}

/** Ships whose time in port is over can sail again. */
export function readyAgain(state: SimState): void {
  for (const base of state.bases) {
    if (!base.turning) continue
    for (const each of base.turning) if (each.until <= state.time) base.shipping[each.classId] = (base.shipping[each.classId] ?? 0) + each.count
    base.turning = base.turning.filter(each => each.until > state.time)
    if (base.turning.length === 0) delete base.turning
  }
}
