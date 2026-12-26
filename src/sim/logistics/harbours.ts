import { SECONDS_PER_DAY } from '../core/clock.ts'
import { holderNavy, portNow, recordNow } from '../data/ports.ts'
import type { Base, UnloadingOver } from '../data/schema.ts'
import { isUnnamed, unnamedClass } from '../data/ships.ts'
import { tell } from '../detect/messages.ts'
import { foughtFor } from '../land/targets.ts'
import type { BaseState, SimState, World } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { CONVOY_KNOTS_MADE, berth, formTaskForce, sailHome, staffRunsConvoys } from './convoy.ts'
import { NO_GO, dangerAt, shippingPracticeFor } from './routing.ts'
import { fitShips } from '../ai/theatre.ts'
import { staffTakes } from '../air/squadrons.ts'
import { DAYS_KEPT, capacityOf, fleetOil, keptFor, roomOf } from './supply.ts'
import { PORT_SECONDS, loadOf } from './turning.ts'
import { type HourLeft, landedByShip, spaceIn } from './unloading.ts'

/**
 * Forward harbours (`doc/simulation/logistics.md`, "Forward harbours"): merchant ships lie inside a port to unload, some
 * are based there to carry on to the bases round it, and the staff calls them back from one that has become too dangerous.
 */

/** Merchant ships in a harbour with a convoy the staff sent: unloading, or empty and waiting to sail home in company. */
export type Visiting = NonNullable<BaseState['visiting']>[number]

/** An anchorage with as much oil in its recorded tanks as a harbour has is used as one: Palau, Saipan and Kwajalein were. */
const HARBOUR_TANKS = 20_000
/** What is worked out of one ship in a day, by what it goes in over: Cherbourg and Antwerp, 1944 and 1945 (`doc/simulation/logistics.md`, "Forward harbours"). */
const SHIP_TONS_A_DAY: Readonly<Record<UnloadingOver, number>> = { beach: 400, lighters: 400, wharves: 800 }
/** A harbour keeps for each base it serves the half of its stores that it asks for when it is down to the other half. */
const ASKED_SHARE = 0.5
/** What a freighter carries: a base that asks for more is sent more ships. */
const FREIGHTER_TONS = 7500
/** So many ships lost at a harbour in the time losses are remembered, and it is too dangerous: as many as `routing.ts` counts at the most. */
const LOST_THERE = 5
const THERE_NMI = 15
/** One given up is used again once nothing has made it too dangerous for this long. */
const SHUNNED_SECONDS = 30 * SECONDS_PER_DAY

/** Whether merchant ships lie inside a base to unload, not off its beach. */
export function isHarbour(world: World, base: BaseState, time: number): boolean {
  const written = world.data.bases[base.id]
  return written !== undefined && (portNow(world.data, base, time) !== 'anchorage' || (recordNow(written, base, time).oil?.depotTons ?? 0) >= HARBOUR_TANKS)
}

const cargoShipsIn = (world: World, shipping: Iterable<readonly [string, number]>): number => {
  let count = 0
  for (const [classId, each] of shipping) if (loadOf(world.data.classes[classId], 'supplies') > 0) count += each
  return count
}
const cargoShipsOf = (world: World, { shipIds }: TaskForce): number => shipIds.reduce((sum, id) => sum + (isUnnamed(id) && loadOf(world.data.classes[unnamedClass(id)], 'supplies') > 0 ? 1 : 0), 0)

/** Why a side's staff keeps merchant ships from waiting in a harbour, on what it knows, if it does. */
function tooDangerous(state: SimState, world: World, side: Side, base: BaseState): 'fields' | 'losses' | undefined {
  const at = world.data.bases[base.id]?.position
  if (!at) return undefined
  if (dangerAt(state, side, at, false).fields >= NO_GO) return 'fields'
  const lost = state.estimates[side].dangers.filter(danger => danger.kind === 'loss' && Math.abs(danger.at.lat - at.lat) * 60 < THERE_NMI && distanceNmi(danger.at, at) < THERE_NMI)
  return lost.length >= LOST_THERE ? 'losses' : undefined
}

/**
 * Once a day, before its convoys: which harbours a side's staff bases merchant ships at, how many, and the stores kept
 * there. Each base that is no harbour, or one its ships may not wait in, is served by the nearest that is. The ships are those its runs there want: a run
 * each time it is down to half its stores, and for each the time there and back, unloading, and in port between.
 */
export function planHarbours(state: SimState, world: World, side: Side): void {
  const mine = state.bases.filter(base => base.side === side)
  if (!staffRunsConvoys(state, side)) {
    // The player's convoys are the player's, and so are the ships.
    for (const base of mine) {
      delete base.based
      delete base.shunned
      for (const lot of [...(base.visiting ?? [])]) if (isDone(lot)) intoPort(base, lot, lot.count)
    }
    return
  }
  const harbours: BaseState[] = []
  for (const base of mine) {
    if (!isHarbour(world, base, state.time)) {
      delete base.based
      continue
    }
    const why = tooDangerous(state, world, side, base)
    if (why) {
      if (base.shunned === undefined) callBack(state, world, base, why)
      base.shunned = state.time
    } else if (base.shunned !== undefined && state.time - base.shunned > SHUNNED_SECONDS) delete base.shunned
    if (base.shunned === undefined && !foughtFor(base)) harbours.push(base)
    else delete base.based
  }
  const serves = new Map<BaseState, { ships: number; tons: number }>()
  for (const base of mine) {
    const record = world.data.bases[base.id]
    if (!record || record.home || harbours.includes(base)) continue
    const kept = keptFor(state, world.data, base)
    if (kept <= 0) continue
    let near: { base: BaseState; record: Base; nmi: number } | undefined
    for (const harbour of harbours) {
      const there = world.data.bases[harbour.id] as Base
      const nmi = distanceNmi(there.position, record.position)
      if (!near || nmi < near.nmi) near = { base: harbour, record: there, nmi }
    }
    // Next to its country, its ships are the country's.
    if (!near || near.record.home) continue
    const asked = kept * ASKED_SHARE
    const load = Math.min(asked, FREIGHTER_TONS)
    const days = (2 * near.nmi) / CONVOY_KNOTS_MADE / 24 + load / record.unloading.tonsPerDay + PORT_SECONDS.supplies / SECONDS_PER_DAY
    const sum = serves.get(near.base) ?? { ships: 0, tons: 0 }
    sum.ships += (kept / DAYS_KEPT / load) * days
    sum.tons += asked
    serves.set(near.base, sum)
  }
  const out = new Map<string, number>()
  const add = (id: string, ships: number): void => {
    if (ships > 0) out.set(id, (out.get(id) ?? 0) + ships)
  }
  for (const taskForce of state.taskForces) if (taskForce.side === side && taskForce.convoy && !taskForce.convoy.trade) add(taskForce.convoy.from, cargoShipsOf(world, taskForce))
  for (const base of mine) for (const lot of base.visiting ?? []) if (lot.home !== base.id) add(lot.home, cargoShipsIn(world, [[lot.classId, lot.count]]))
  for (const base of harbours) {
    const sum = serves.get(base)
    if (!sum) {
      delete base.based
      continue
    }
    const ships = Math.round(sum.ships)
    const turning = cargoShipsIn(world, (base.turning ?? []).filter(each => each.forces).map(each => [each.classId, each.count] as const))
    base.based = { ships, tons: sum.tons, keep: Math.max(0, ships - turning - (out.get(base.id) ?? 0)) }
  }
}

/** How many more ships a harbour is to have based there than lie there, are out from it or are in port after a run. */
export const shipsShort = (world: World, base: BaseState): number => (base.based ? Math.max(0, base.based.keep - cargoShipsIn(world, Object.entries(base.shipping))) : 0)

/** The cargo ships lying at a port that are not kept there for the bases it serves. */
export const shipsToSpare = (world: World, base: BaseState): number => Math.max(0, cargoShipsIn(world, Object.entries(base.shipping)) - (base.based?.keep ?? 0))

/** So many ships of a lot are among those lying at the port. */
function intoPort(base: BaseState, lot: Visiting, count: number): void {
  lot.count -= count
  base.shipping[lot.classId] = (base.shipping[lot.classId] ?? 0) + count
  if (lot.count > 0) return
  base.visiting = base.visiting?.filter(each => each !== lot)
  if (base.visiting?.length === 0) delete base.visiting
}

/** The merchant ships lying at a harbour are to go: all that carry cargo or oil, those in port after a run among them. */
function callBack(state: SimState, world: World, base: BaseState, why: 'fields' | 'losses'): void {
  const at = world.data.bases[base.id]?.position
  const country = state.bases.filter(each => each.side === base.side && at && world.data.bases[each.id]?.home).map(each => ({ id: each.id, off: distanceNmi(at as Position, (world.data.bases[each.id] as Base).position) })).sort((a, b) => a.off - b.off || a.id.localeCompare(b.id))
  // Where no convoy has come from yet, the nearest port of its country, for a side with one on the chart.
  const home = base.rear ?? country[0]?.id
  if (home === undefined || home === base.id) return
  let count = 0
  const go = (classId: string, ships: number): void => {
    if (ships <= 0) return
    count += ships
    ;(base.visiting ??= []).push({ classId, count: ships, oilTons: 0, suppliesTons: 0, home, since: state.time })
  }
  for (const [classId, ships] of Object.entries(base.shipping)) {
    if (loadOf(world.data.classes[classId], 'supplies') + loadOf(world.data.classes[classId], 'oil') <= 0) continue
    go(classId, ships)
    base.shipping[classId] = 0
  }
  for (const lot of base.turning ?? []) if (lot.forces) go(lot.classId, lot.count)
  if (base.turning) base.turning = base.turning.filter(each => !each.forces)
  if (base.turning?.length === 0) delete base.turning
  const position = world.data.bases[base.id]?.position
  if (count > 0 && position && base.side === state.human) tell(state, { side: base.side, kind: 'staffOrder', baseId: base.id, position: { ...position }, detail: `Merchant ships are called back from ${world.data.bases[base.id]?.name ?? base.id}: ${why === 'fields' ? 'it is within reach of too many of the enemy\'s airfields' : 'too many ships have been lost there'}.`, staff: true })
}

/** A convoy the staff sent has come to a harbour: its ships go in with their cargo aboard and its escorts tie up. Returns whether it did. */
export function enterHarbour(state: SimState, world: World, taskForce: TaskForce, base: BaseState): boolean {
  const { cargo, convoy } = taskForce
  if (!convoy || convoy.trade || (cargo && cargo.troops.length > 0) || base.shunned !== undefined || foughtFor(base) || !isHarbour(world, base, state.time) || !staffRunsConvoys(state, base.side)) return false
  const counts = new Map<string, number>()
  for (const id of taskForce.shipIds) if (isUnnamed(id)) counts.set(unnamedClass(id), (counts.get(unnamedClass(id)) ?? 0) + 1)
  // A convoy has one kind of cargo, in ships of one class.
  const [lot, ...others] = [...counts]
  if (!lot || others.length > 0) return false
  const [classId, count] = lot
  ;(base.visiting ??= []).push({ classId, count, oilTons: cargo?.oilTons ?? 0, suppliesTons: cargo?.suppliesTons ?? 0, home: convoy.from, since: state.time })
  const entered = base.visiting.at(-1)
  base.rear = convoy.from
  delete taskForce.cargo
  berth(state, world, taskForce, base)
  base.shipping[classId] = (base.shipping[classId] ?? 0) - count
  // Sent light, they are there to stay.
  if (entered && entered.oilTons + entered.suppliesTons <= 0) stays(world, base, entered)
  return true
}

/** Empty ships a harbour is short of are based there from now on. */
function stays(world: World, base: BaseState, lot: Visiting): void {
  const count = !lot.over && loadOf(world.data.classes[lot.classId], 'supplies') > 0 ? Math.min(lot.count, shipsShort(world, base)) : 0
  if (count > 0) intoPort(base, lot, count)
}

/** The hours a cargo in so many ships takes to come ashore with the port to itself. */
export function hoursInHarbour(record: Base, ships: number, cargo: { oilTons: number; suppliesTons: number }, hour: HourLeft): number {
  return Math.ceil(Math.max(cargo.oilTons / hour.oilTons, cargo.suppliesTons / Math.min(hour.suppliesTons, (ships * SHIP_TONS_A_DAY[record.unloading.over]) / 24)))
}

/** Whether a ship has put ashore all she is going to. */
export const isDone = (lot: Visiting): boolean => lot.over === true || lot.oilTons + lot.suppliesTons <= 0

/** An hour's work on the ships in a harbour, the first come first, out of what the port has left of the hour. One that is empty stays if the harbour is short of ships, or waits to sail home. */
export function hourInHarbour(state: SimState, world: World, base: BaseState, record: Base, left: HourLeft): void {
  for (const lot of [...(base.visiting ?? [])]) {
    if (isDone(lot)) continue
    const space = spaceIn(state, world.data, record, base)
    const oil = Math.min(lot.oilTons, left.oilTons, space.oilTons)
    const supplies = Math.min(lot.suppliesTons, left.suppliesTons, space.suppliesTons, (lot.count * SHIP_TONS_A_DAY[record.unloading.over]) / 24)
    left.oilTons -= oil
    left.suppliesTons -= supplies
    lot.oilTons = lot.oilTons - oil < 0.01 ? 0 : lot.oilTons - oil
    lot.suppliesTons = lot.suppliesTons - supplies < 0.01 ? 0 : lot.suppliesTons - supplies
    base.oilTons += oil
    landedByShip(record, base, supplies)
    // A tanker lies as a tank where those ashore hold less than the ships that use the port want.
    if (lot.oilTons > 0 && fleetOil(base) > roomOf(record).oilTons) continue
    // Oil and stores there is no room for go back with them.
    if ((lot.oilTons > 0 && space.oilTons - oil > 0.01) || (lot.suppliesTons > 0 && space.suppliesTons - supplies > 0.01)) continue
    if (lot.oilTons + lot.suppliesTons > 0) lot.over = true
    lot.since = state.time
    stays(world, base, lot)
  }
}

/**
 * Once a day: ships that have unloaded sail home, when there are as many as their navy sails together, or once they have
 * waited as long as it had ships wait; at once from a harbour they are called back from.
 */
export function sailHomeward(state: SimState, world: World, side: Side): void {
  for (const base of state.bases) {
    if (base.side !== side || !base.visiting) continue
    const record = world.data.bases[base.id]
    if (!record) continue
    const empty = base.visiting.filter(isDone)
    for (const home of new Set(empty.map(lot => lot.home))) {
      const lots = empty.filter(lot => lot.home === home)
      const to = world.data.bases[home]
      if (!to || state.bases.find(each => each.id === home)?.side !== side) {
        for (const lot of lots) intoPort(base, lot, lot.count)
        continue
      }
      const practice = shippingPracticeFor(world, holderNavy(to, state.time) ?? (side === 'japan' ? 'japan' : 'unitedStates'), state.time)
      const waiting = lots.reduce((sum, lot) => sum + lot.count, 0)
      if (base.shunned === undefined && waiting < practice.shipsPerSailing.least && state.time - Math.min(...lots.map(lot => lot.since)) < practice.waitsForEscortDays * SECONDS_PER_DAY) continue
      const merchants: Record<string, number> = {}
      const cargo = { oilTons: 0, suppliesTons: 0 }
      let room = practice.shipsPerSailing.most
      for (const lot of lots) {
        const count = Math.min(lot.count, room)
        if (count <= 0) break
        merchants[lot.classId] = (merchants[lot.classId] ?? 0) + count
        room -= count
        const share = count / lot.count
        cargo.oilTons += lot.oilTons * share
        cargo.suppliesTons += lot.suppliesTons * share
        lot.oilTons *= 1 - share
        lot.suppliesTons *= 1 - share
        intoPort(base, lot, count)
      }
      const ships = practice.shipsPerSailing.most - room
      const escorts = fitShips(state, world.data, base.id, side).filter(each => each.type === 'escort').slice(0, Math.min(practice.escortsMost, Math.ceil(ships / 3))).map(each => each.ship)
      const taskForce = formTaskForce(state, world, side, base.id, escorts, `Ships from ${record.name.replace(/ \(.*/, '')}`, { merchants })
      if (typeof taskForce === 'string') continue
      if (cargo.oilTons + cargo.suppliesTons > 0) taskForce.cargo = { ...cargo, troops: [], capacity: capacityOf(state, world.data, taskForce) }
      taskForce.convoy = { from: home, to: base.id, back: true }
      staffTakes(state, taskForce)
      if (!sailHome(state, world, taskForce, to.position)) berth(state, world, taskForce, base)
    }
  }
}
