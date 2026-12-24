import { sideOf } from '../data/check.ts'
import { fieldsInUse } from '../ai/estimate.ts'
import { hasStrip } from '../land/fields.ts'
import { pressed } from '../land/targets.ts'
import { dangerAt, isShutOff } from '../logistics/routing.ts'
import type { BaseState, SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'

/**
 * Which bases new aircraft and crews can still get to (`doc/simulation/air.md`, "Fields cut off"): flown from field to
 * field, or shipped. A field passed by gets none, though it has the stores to fly those it has left.
 */

/** As far as aircraft are ferried from one field to the next. Truk to Rabaul, which Japan's were, is 700 miles. */
const HOP_NMI = 800
/** The enemy's fighters are over a field from fields this near. Rabaul's were met from Torokina, 210 miles off. */
const OVER_NMI = 300
/** None is flown into a field where the enemy's aircraft within that are so many times what its own squadrons have at full strength (judgement). */
const OUTNUMBERED = 3

/** No ship with aircraft aboard is sent where the danger from the enemy's fields is this much, some 420 miles from one (judgement): convoys go nearer. */
const SHIPPED_DANGER = 0.3

/** The bases of a side that replacements reach today. */
export function reinforced(state: SimState, world: World, side: Side): Set<string> {
  const own = state.bases.filter(base => base.side === side && world.data.bases[base.id])
  const at = (base: BaseState) => world.data.bases[base.id]!.position
  const enemy = fieldsInUse(state, side).map(field => ({ position: at(field.base), aircraft: field.aircraft }))
  const full = new Map<string, number>()
  for (const squadron of state.squadrons) if (squadron.side === side && 'baseId' in squadron.home) full.set(squadron.home.baseId, (full.get(squadron.home.baseId) ?? 0) + Math.max(squadron.strength, squadron.establishment ?? 0))
  const held = (base: BaseState): boolean => {
    let over = 0
    for (const field of enemy) if (Math.abs(field.position.lat - at(base).lat) * 60 <= OVER_NMI && distanceNmi(field.position, at(base)) <= OVER_NMI) over += field.aircraft
    return over <= OUTNUMBERED * (full.get(base.id) ?? 0)
  }
  // The country's own ports, that its aircraft come from.
  const from = own.filter(base => {
    const record = world.data.bases[base.id]!
    return (record.home !== undefined || (record.suppliesPerDay ?? 0) > 0) && record.owners.every(owner => sideOf(owner.navy) === side)
  })
  const open = own.filter(base => base.suppliesTons > 0 && !pressed(world.data, base) && !from.includes(base) && held(base))
  const reached = new Set(from.map(base => base.id))
  const steps = [...from]
  const byAir = new Set(open.filter(base => world.data.bases[base.id]!.airfield && hasStrip(base)))
  for (let step = steps.shift(); step; step = steps.shift()) {
    for (const base of byAir) {
      if (distanceNmi(at(step), at(base)) > HOP_NMI) continue
      byAir.delete(base)
      reached.add(base.id)
      steps.push(base)
    }
  }
  // Those out of a flight's reach get theirs by sea, if a way there is open and the enemy's aircraft are far off.
  for (const base of open) {
    if (reached.has(base.id) || dangerAt(state, side, at(base)).fields >= SHIPPED_DANGER) continue
    const nearest = from.toSorted((a, b) => distanceNmi(at(a), at(base)) - distanceNmi(at(b), at(base)) || a.id.localeCompare(b.id))[0]
    if (nearest && !isShutOff(state, world, side, at(nearest), at(base))) reached.add(base.id)
  }
  return reached
}
