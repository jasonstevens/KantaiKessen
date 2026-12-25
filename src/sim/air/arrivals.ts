import { sideOf, timeOfDate } from '../data/check.ts'
import { tell } from '../detect/messages.ts'
import { hasStrip } from '../land/fields.ts'
import type { AirUnit } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import { committed, fromWater } from './squadrons.ts'
import { foughtFor, pressed } from '../land/targets.ts'

/**
 * Air units that come into the theatre during the war (`doc/simulation/air.md`, "Air units that arrive"). Each
 * lands at its base on its day as a squadron there. Where its side does not hold the base that day, the enemy is
 * ashore there, or there is nowhere yet for its aircraft to work from, it waits and comes in the first day it can:
 * the bombers meant for an island come when the island is taken and its strip is built. A full field doesn't keep it
 * out, since the record had it there; the crowding is paid for when the field is raided. One made from units already
 * in the war takes their aircraft into it (`gather`).
 */
export function dayOfAirArrivals(state: SimState, world: World): void {
  const { data } = world
  for (const [id, unit] of Object.entries(data.airUnits)) {
    const from = timeOfDate(unit.from)
    // One there when the war opened is among its opening groups.
    if (from <= state.startTime || from > state.time || state.airUnitsIn?.includes(id)) continue
    // One formed for special attack comes once its side has authorised that.
    if (unit.special && state.special?.authorised === undefined) continue
    const aircraft = data.aircraft[unit.aircraft]
    const record = data.bases[unit.base]
    const base = state.bases.find(each => each.id === unit.base)
    if (!aircraft || !record || !base || base.side !== sideOf(unit.navy) || pressed(world.data, base)) continue
    if (!(fromWater(aircraft) ? record.airfield?.seaplanes : hasStrip(base))) continue
    ;(state.airUnitsIn ??= []).push(id)
    const { count, taken, kept } = gather(state, world, unit)
    if (count > 0) state.squadrons.push({ id: state.nextId++, side: base.side, name: unit.name, aircraft: unit.aircraft, home: { baseId: base.id }, strength: count, establishment: count, experience: unit.experience, servicing: [] })
    const detail = count > 0
      ? `${unit.name} has arrived with ${count} ${aircraft.name}${taken.length > 0 ? `, taking in aircraft of ${taken.join(' and ')}` : ''}.`
      : `${unit.name} does not come: it is already in the war as ${kept.join(' and ')}.`
    tell(state, { side: base.side, kind: 'airUnitArrived', baseId: base.id, detail, position: { ...record.position } })
  }
}

/**
 * The aircraft a unit comes with, once those of the units it was made from are counted. An earlier unit still at the
 * base it opened or arrived at gives its aircraft up to the new one, but for any out on a flight, and is gone when
 * none are left. One moved since, aboard ship or with the enemy ashore stays as it is, and the new unit is that
 * much smaller. Aircraft are counted by establishment, since replacements bring losses back.
 */
function gather(state: SimState, world: World, unit: AirUnit): { count: number; taken: string[]; kept: string[] } {
  const { data } = world
  const side = sideOf(unit.navy)
  const taken: string[] = []
  const kept: string[] = []
  let count = unit.count
  let need = unit.count
  for (const earlier of state.squadrons) {
    if (need === 0) break
    if (earlier.side !== side || !unit.formedFrom?.includes(earlier.name)) continue
    const full = earlier.establishment ?? earlier.strength
    const share = Math.min(full, need)
    const home = earlier.home
    const base = 'baseId' in home ? state.bases.find(each => each.id === home.baseId) : undefined
    const first = data.scenarios[state.scenario ?? '']?.airGroups.find(group => group.squadrons.some(each => each.name === earlier.name))?.base
      ?? Object.values(data.airUnits).find(each => each.name === earlier.name)?.base
    const given = base && base.id === first && base.side === side && !foughtFor(base) ? Math.min(share, Math.max(0, full - committed(state, earlier))) : 0
    need -= share
    count -= share - given
    if (given < share) kept.push(earlier.name)
    if (given === 0) continue
    taken.push(earlier.name)
    earlier.establishment = full - given
    earlier.strength = Math.min(earlier.strength, full - given)
  }
  if (taken.length > 0) state.squadrons = state.squadrons.filter(each => !(taken.includes(each.name) && each.establishment === 0))
  return { count, taken, kept }
}
