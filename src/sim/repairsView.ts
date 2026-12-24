import { type Threat, portsFor, threatTo } from './ai/sendOn.ts'
import { nameOf, staffRunsOperations } from './ai/theatre.ts'
import { type PassageOffer, mendsIn } from './logistics/passage.ts'
import { repairDays } from './logistics/supply.ts'
import type { ShipState, SimState, World } from './state.ts'
import type { TaskForce } from './unit/taskForce.ts'

/** How long repairs would take, by port, as the staff reckons it: shown before a ship is sent in or sent on (`doc/ai.md`, "Damaged ships sent on"). */

/** The two ways for a damaged ship in port, in whole days from now. */
export interface MendingWays {
  /** Mended where she lies. */
  here: number
  /** Patched, sent on and mended at the port that would have her fit soonest, where there is one she could get to. */
  onward?: { base: string; name: string; days: number }
  /** What the staff does of itself, where it runs the side's operations: `keeps` her in the yard as she was put there by order, but from a threatened port. */
  staff?: 'keeps' | 'sends'
}

/** Reckoned again this often: a view is made several times a second, and these are days. */
const RECKONED_SECONDS = 600

interface Reckoned {
  at: number
  threats: Map<string, Threat>
  ways: Map<string, MendingWays>
  repairs: Map<string, Record<string, number>>
}

const reckonedOf = new WeakMap<SimState, Reckoned>()

function reckoned(state: SimState): Reckoned {
  const at = Math.floor(state.time / RECKONED_SECONDS)
  const known = reckonedOf.get(state)
  if (known?.at === at) return known
  const fresh: Reckoned = { at, threats: new Map(), ways: new Map(), repairs: new Map() }
  reckonedOf.set(state, fresh)
  return fresh
}

/** The ways to mend a ship lying in port, given when she could sail and how fast. */
export function mendingWays(state: SimState, world: World, ship: ShipState, offer: PassageOffer): MendingWays {
  const { threats, ways } = reckoned(state)
  const from = state.bases.find(base => base.id === ship.base)
  if (!from) return { here: 0 }
  const key = [ship.id, from.id, ship.laidUp?.until, ship.passage?.since, ship.staysInYard, state.staff.operations].join()
  const before = ways.get(key)
  if (before) return before
  const threatOf = (base: SimState['bases'][number]): Threat => {
    const known = threats.get(base.id) ?? threatTo(state, world, ship.side, base)
    threats.set(base.id, known)
    return known
  }
  const best = portsFor(state, world, ship.side, ship, from, offer, threatOf)[0]
  const found: MendingWays = {
    here: mendsIn(state, world, ship, from.id),
    ...(best && { onward: { base: best.base.id, name: nameOf(world, best.base.id), days: Math.ceil(best.days) } }),
    ...(staffRunsOperations(state, ship.side) && { staff: ship.staysInYard ? 'keeps' as const : 'sends' as const }),
  }
  ways.set(key, found)
  return found
}

/** How many days the longest of a force's repairs would take at each of its side's bases, where a ship of it wants a yard. */
export function repairsByPort(state: SimState, world: World, taskForce: TaskForce): Record<string, number> | undefined {
  const hurt = taskForce.shipIds.flatMap(id => state.ships.find(ship => ship.id === id && ship.damage && !ship.sunk) ?? [])
  if (hurt.length === 0) return undefined
  const { repairs } = reckoned(state)
  const key = `${taskForce.id} ${hurt.map(ship => ship.id).join()}`
  let days = repairs.get(key)
  if (!days) {
    days = {}
    for (const base of state.bases) {
      if (base.side !== taskForce.side) continue
      const longest = Math.max(...hurt.map(ship => repairDays(state, world, ship, base.id)))
      if (longest > 0) days[base.id] = longest
    }
    repairs.set(key, days)
  }
  return Object.keys(days).length > 0 ? { ...days } : undefined
}
