import { sideOf, timeOfDate } from '../data/check.ts'
import { tell } from '../detect/messages.ts'
import { hasStrip } from '../logistics/supply.ts'
import type { SimState, World } from '../state.ts'
import { fromWater } from './squadrons.ts'

/**
 * Air units that come into the theatre during the war (`doc/simulation/air.md`, "Air units that arrive"). Each
 * lands at its base on its day as a squadron there. Where its side does not hold the base that day, the enemy is
 * ashore there, or there is nowhere yet for its aircraft to work from, it waits and comes in the first day it can:
 * the bombers meant for an island come when the island is taken and its strip is built.
 */
export function dayOfAirArrivals(state: SimState, world: World): void {
  const { data } = world
  for (const [id, unit] of Object.entries(data.airUnits)) {
    const from = timeOfDate(unit.from)
    // One there when the war opened is among its opening groups.
    if (from <= state.startTime || from > state.time || state.airUnitsIn?.includes(id)) continue
    const aircraft = data.aircraft[unit.aircraft]
    const record = data.bases[unit.base]
    const base = state.bases.find(each => each.id === unit.base)
    if (!aircraft || !record || !base || base.side !== sideOf(unit.navy) || base.ashore) continue
    if (!(fromWater(aircraft) ? record.airfield?.seaplanes : hasStrip(state, record, base))) continue
    ;(state.airUnitsIn ??= []).push(id)
    state.squadrons.push({ id: state.nextId++, side: base.side, name: unit.name, aircraft: unit.aircraft, home: { baseId: base.id }, strength: unit.count, establishment: unit.count, experience: unit.experience, servicing: [] })
    tell(state, { side: base.side, kind: 'airUnitArrived', baseId: base.id, detail: `${unit.name} has arrived with ${unit.count} ${aircraft.name}.`, position: { ...record.position } })
  }
}
