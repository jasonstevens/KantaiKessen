import { SECONDS_PER_DAY } from '../core/clock.ts'
import { nextRandom } from '../core/random.ts'
import { carries } from '../data/lift.ts'
import { isUnnamed, unnamedClass, unnamedId } from '../data/ships.ts'
import type { ShipClass, ShipType } from '../data/schema.ts'
import type { BaseState, SimState, World } from '../state.ts'

/** Merchant ships in port between voyages of the home trade (`trade.ts`), which sends them out. */
type Kind = 'oil' | 'supplies'

/** How long a ship lies in port after each voyage there and back, for all her loading, discharging, coaling and mending. */
export const PORT_SECONDS: Record<Kind, number> = { oil: 8 * SECONDS_PER_DAY, supplies: 18 * SECONDS_PER_DAY }

/** What a merchant ship of a class carries home: only those that are one of a count, cargo ships for ore and food and tankers for oil. */
export function loadOf(shipClass: ShipClass | undefined, kind: Kind): number {
  if (!shipClass) return 0
  if (kind === 'oil') return carries(shipClass).oilTons
  return shipClass.type === 'cargoShip' ? carries(shipClass).suppliesTons : 0
}

/** Ships home from a voyage lie alongside for their time in port, and are not among those that can sail. */
export function lieInPort(state: SimState, world: World, base: BaseState, classId: string, forces = false): void {
  const kind = loadOf(world.data.classes[classId], 'oil') > 0 ? 'oil' : 'supplies'
  const until = state.time + PORT_SECONDS[kind]
  const turning = (base.turning ??= [])
  const same = turning.find(each => each.classId === classId && each.until === until && (each.forces ?? false) === forces)
  if (same) same.count++
  else turning.push({ classId, count: 1, until, ...(forces && { forces }) })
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

/** Why a merchant ship made out of a count is laid up: she is still in port between voyages. */
const BETWEEN_VOYAGES = 'In port between voyages'

/**
 * Makes ships of so many of the merchantmen lying in a port, which are otherwise only counts, for a raid to go for: by
 * lot from all there, those between voyages among them. Those not hurt are counts again once it is over (`countInPort`).
 */
export function nameInPort(state: SimState, world: World, base: BaseState, most: number): void {
  const lots = ([
    ...Object.entries(base.shipping).map(([classId, count]) => ({ classId, count, until: state.time })),
    ...(base.turning ?? []).map(({ classId, count, until }) => ({ classId, count, until })),
    ...(base.visiting ?? []).map(visiting => ({ classId: visiting.classId, count: visiting.count, until: state.time, visiting })),
  ] as { classId: string; count: number; until: number; visiting?: NonNullable<BaseState['visiting']>[number] }[]).filter(lot => lot.count > 0 && world.data.classes[lot.classId])
  let left = lots.reduce((sum, lot) => sum + lot.count, 0)
  for (let named = 0; named < most && left > 0; named++, left--) {
    let pick = nextRandom(state.random, state.seed, 'air') * left
    const lot = lots.find(each => (pick -= each.count) < 0) ?? lots.find(each => each.count > 0)
    if (!lot) return
    lot.count--
    const { visiting } = lot
    const turning = visiting ? undefined : base.turning?.find(each => each.classId === lot.classId && each.until === lot.until && each.count > 0)
    const hold = visiting && { oilTons: visiting.oilTons / visiting.count, suppliesTons: visiting.suppliesTons / visiting.count, home: visiting.home, since: visiting.since }
    if (visiting && hold) {
      visiting.count--
      visiting.oilTons -= hold.oilTons
      visiting.suppliesTons -= hold.suppliesTons
    } else if (turning) turning.count--
    else base.shipping[lot.classId] = (base.shipping[lot.classId] ?? 0) - 1
    state.ships.push({ id: unnamedId(lot.classId, state.nextId++), side: base.side, fuelTons: world.data.classes[lot.classId]?.fuel.tons ?? 0, base: base.id, laidUp: { until: lot.until, why: BETWEEN_VOYAGES }, ...(hold && { hold }) })
  }
  if (base.visiting) {
    base.visiting = base.visiting.filter(each => each.count > 0)
    if (base.visiting.length === 0) delete base.visiting
  }
  if (base.turning) {
    base.turning = base.turning.filter(each => each.count > 0)
    if (base.turning.length === 0) delete base.turning
  }
}

/** The merchant ships lying in a port that are counts, or were for a raid, by type. */
export function merchantsLying(state: SimState, world: World, base: BaseState): Partial<Record<ShipType, number>> {
  const types: Partial<Record<ShipType, number>> = {}
  const add = (classId: string, count: number): void => {
    const type = world.data.classes[classId]?.type
    if (type && count > 0) types[type] = (types[type] ?? 0) + count
  }
  for (const [classId, count] of Object.entries(base.shipping)) add(classId, count)
  for (const { classId, count } of [...(base.turning ?? []), ...(base.visiting ?? [])]) add(classId, count)
  for (const ship of state.ships) if (ship.base === base.id && !ship.sunk && isUnnamed(ship.id)) add(unnamedClass(ship.id), 1)
  return types
}

/** Merchant ships made out of a port's counts for a raid are counts again: those not hurt when no raid is over them, those mended when the yard has done with them. */
export function countInPort(state: SimState): void {
  const under = new Set(state.flights.flatMap(flight => (flight.phase === 'attacking' && flight.attack?.what === 'ships' ? (flight.attack.baseId ?? []) : [])))
  const back = new Set<string>()
  for (const ship of state.ships) {
    if (ship.base === undefined || ship.sunk || ship.damage || ship.taskForceId !== undefined || !isUnnamed(ship.id) || under.has(ship.base)) continue
    const waits = (ship.laidUp?.until ?? -Infinity) > state.time
    if (waits && ship.laidUp?.why !== BETWEEN_VOYAGES) continue
    const base = state.bases.find(each => each.id === ship.base)
    if (!base || base.side !== ship.side) continue
    const classId = unnamedClass(ship.id)
    if (ship.hold) {
      const { home, oilTons, since, suppliesTons } = ship.hold
      const same = base.visiting?.find(each => each.classId === classId && each.home === home && each.since === since)
      if (same) {
        same.count++
        same.oilTons += oilTons
        same.suppliesTons += suppliesTons
      } else (base.visiting ??= []).push({ classId, count: 1, oilTons, suppliesTons, home, since })
    } else if (waits) {
      const until = ship.laidUp?.until ?? state.time
      const same = base.turning?.find(each => each.classId === classId && each.until === until)
      if (same) same.count++
      else (base.turning ??= []).push({ classId, count: 1, until })
    } else base.shipping[classId] = (base.shipping[classId] ?? 0) + 1
    back.add(ship.id)
  }
  if (back.size > 0) state.ships = state.ships.filter(ship => !back.has(ship.id))
}
