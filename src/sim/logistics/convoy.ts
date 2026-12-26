import { patchedKnots, towsFromPort } from './passage.ts'
import { fitShips, sparing } from '../ai/theatre.ts'
import { AFRESH_HOURS, stormOnWay } from '../ai/weatherAvoid.ts'
import { strikeBelow } from '../air/flights.ts'
import { staffTakes } from '../air/squadrons.ts'
import { FAST_STORES_TONS, hasHold, liftOf } from '../data/lift.ts'
import { holderNavy, portNow, recordNow } from '../data/ports.ts'
import type { Base, ShipClass, ShipType, ShippingPractice } from '../data/schema.ts'
import { isUnnamed, unnamedClass, unnamedId } from '../data/ships.ts'
import { tell } from '../detect/messages.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import { fleetInPort, formedInFleet } from '../unit/fleet.ts'
import { type Side, type TaskForce, goingBack } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, distanceNmi, interpolate } from '../world/geometry.ts'
import { findRoute } from '../world/pathfinding.ts'
import { FUEL_AT_SEA_BELOW, FUELLING_KNOTS, OIL_ENOUGH_TONS, fuelsUnderWay } from './atSea.ts'
import { PORT_FUELLING_TONS_PER_HOUR, classOf, isDry, maxSpeedKnots, rangeNmi, shipsById, towingKnots } from './fuel.ts'
import { NO_GO, type Way, dangerAt, isShutOff, safestWay, sailSafely, sailShort, shippingPracticeFor, wayAbout } from './routing.ts'
import { endPatrol } from './patrols.ts'
import { type HourLeft, hasCargo, hourAt, hoursToUnload, takes, unloadHour } from './unloading.ts'
import { landingOver } from '../land/invasion.ts'
import { OFF_BASE_NMI, SHORT_DAYS, capacityOf, dailyUse, fleetOil, keptFor, dock, drawSupplies, joinCargo, menOf, settleCargo, unload } from './supply.ts'
import { type Kind, type Lift, comingTo, roomAhead, shipsFor } from './roomAhead.ts'
import { enterHarbour, hourInHarbour, hoursInHarbour, isDone, planHarbours, sailHomeward, shipsShort, shipsToSpare } from './harbours.ts'
import { lieInPort, loadOf } from './turning.ts'
import { shipRecord } from '../data/ships.ts'
import { heldByDisabled } from '../combat/disabled.ts'
import { markSubmarines } from '../combat/submarine.ts'
import { shipCalled, shipStopped } from '../land/roads.ts'
import { foughtFor, pressed } from '../land/targets.ts'

/**
 * Task forces as they leave and enter port with merchant ships and cargo, and the convoys each side's staff runs
 * to keep its bases in oil and supplies (`doc/simulation/logistics.md`).
 */

/** A task force enters a port, or joins another task force, from no further off than this. */
export const ALONGSIDE_NMI = 3
/** The speed a task force is given when it forms, unless its slowest ship can't make it. */
const FORMING_SPEED_KNOTS = 15

export interface Loading {
  /** Merchant ships to take from those lying at the base, by class. */
  merchants?: Record<string, number>
  /** Flotillas at the base to take in company. */
  flotillas?: number[]
  oilTons?: number
  suppliesTons?: number
  /** Formations of the garrison to embark, each whole. */
  units?: string[]
}

/** Makes a task force of ships already in the state, where it stands. */
export function newTaskForce(state: SimState, world: World, side: Side, name: string, position: Position, heading: number, ships: ShipState[]): TaskForce {
  const taskForce: TaskForce = {
    id: state.nextId++,
    side,
    name,
    position: { ...position },
    heading,
    speedKnots: FORMING_SPEED_KNOTS,
    shipIds: ships.map(ship => ship.id),
    outOfFuel: ships.some(ship => ship.fuelTons <= 0),
    route: [],
  }
  taskForce.speedKnots = Math.min(taskForce.speedKnots, maxSpeedKnots(world.data, taskForce) ?? taskForce.speedKnots)
  // Nothing but submarines is a submarine force from the moment it forms (`combat/submarine.ts`).
  if (ships.length > 0 && ships.every(ship => classOf(world.data, ship.id)?.type === 'submarine')) taskForce.submerged = false
  formedInFleet(state, taskForce, ships)
  for (const ship of ships) {
    // A refit put off is put off until she sails from port (`refit.ts`).
    if (ship.base !== undefined) delete ship.refitDeferred
    delete ship.staysInYard
    delete ship.base
    delete ship.berth
    delete ship.settled
    delete ship.battle
    delete ship.readyAt
    ship.taskForceId = taskForce.id
  }
  state.taskForces.push(taskForce)
  return taskForce
}

/**
 * What is under way in a force that has just been divided goes with the ships it is about: a tow with the two of them,
 * a disabled ship's question or order with her. A tow whose two ships are parted is cast off, and a question about a
 * ship running dry is dropped where a ship it names has gone, to be put afresh within the hour.
 */
export function divideWork(state: SimState, world: World, from: TaskForce, detached: TaskForce): void {
  const gone = (id: string | undefined): boolean => id !== undefined && !from.shipIds.includes(id)
  if (from.dryShip && (gone(from.dryShip.shipId) || gone(from.dryShip.towerId) || gone(from.dryShip.fuelFromId))) delete from.dryShip
  if (from.disabled && detached.shipIds.includes(from.disabled.shipId)) {
    detached.disabled = from.disabled
    delete from.disabled
  }
  const tows = from.tows ?? []
  const both = (taskForce: TaskForce) => tows.filter(tow => taskForce.shipIds.includes(tow.shipId) && taskForce.shipIds.includes(tow.byId))
  if (both(detached).length > 0) detached.tows = both(detached)
  if (from.tows && both(from).length > 0) from.tows = both(from)
  else if (from.tows) {
    delete from.tows
    const before = tows[0]?.speedKnots ?? from.speedKnots
    from.speedKnots = Math.min(before, maxSpeedKnots(world.data, from) ?? before)
  }
  from.outOfFuel = isDry(state, from)
  detached.outOfFuel = isDry(state, detached)
}

/**
 * Forms a task force at a base from ships in port, merchant ships lying there and flotillas, and loads it. Returns
 * the task force, or why it can't be formed; nothing is changed if it can't.
 */
export function formTaskForce(state: SimState, world: World, side: Side, baseId: string, ships: ShipState[], name: string, loading: Loading = {}): TaskForce | string {
  const record = world.data.bases[baseId]
  const base = state.bases.find(held => held.id === baseId && held.side === side)
  if (!record || !base) return 'That is not one of your bases.'
  if (name.trim() === '') return 'A task force needs a name.'
  if (ships.some(ship => ship.base !== baseId || ship.side !== side)) return 'Those ships are not all at that base.'
  if (ships.some(ship => ship.laidUp)) return 'A ship that is laid up cannot sail.'
  if (ships.some(ship => !classOf(world.data, ship.id))) return 'Those ships are not all known.'
  const tows = towsFromPort(world, ships)
  if (typeof tows === 'string') return tows
  const merchants = Object.entries(loading.merchants ?? {}).filter(([, count]) => count > 0)
  for (const [classId, count] of merchants) {
    if (!Number.isInteger(count) || count > (base.shipping[classId] ?? 0)) return 'There are not that many merchant ships of that class there.'
  }
  if (ships.length === 0 && merchants.length === 0) return 'A task force needs a ship.'
  const flotillas = (loading.flotillas ?? []).map(id => state.flotillas.find(flotilla => flotilla.id === id && flotilla.side === side && flotilla.base === baseId))
  if (flotillas.some(flotilla => !flotilla)) return 'Those flotillas are not all at that base.'
  const units = (loading.units ?? []).map(unitId => base.garrison.find(each => each.unitId === unitId))
  if (units.some(unit => !unit)) return 'Those troops are not all at that base.'
  if (new Set(units).size !== units.length || new Set(flotillas).size !== flotillas.length) return 'The same troops or flotilla were named twice.'
  if (pressed(world.data, base) && units.length > 0) return 'Troops can\'t be taken off while the enemy is ashore.'

  const all = [...ships]
  for (const [classId, count] of merchants) {
    const shipClass = world.data.classes[classId]
    if (!shipClass) return 'Those ships are not all known.'
    for (let each = 0; each < count; each++) all.push({ id: unnamedId(classId, state.nextId++), side, fuelTons: shipClass.fuel.tons, base: baseId })
  }
  const classOfEach = (ship: ShipState): ShipClass => classOf(world.data, ship.id) ?? (world.data.classes[unnamedClass(ship.id)] as ShipClass)
  const capacity = liftOf(all.map(classOfEach))
  const men = menOf(units.map(unit => unit as NonNullable<typeof unit>))
  if (men > capacity.troops) return `There is room for ${capacity.troops.toLocaleString('en-GB')} men, and those troops are ${men.toLocaleString('en-GB')}.`
  const want = { oilTons: Math.max(0, loading.oilTons ?? 0), suppliesTons: Math.max(0, loading.suppliesTons ?? 0) }
  if (!Number.isFinite(want.oilTons) || !Number.isFinite(want.suppliesTons)) return 'A cargo is so many tons.'

  // From here on it sails.
  if (all.length > ships.length) state.ships = [...state.ships, ...all.slice(ships.length)]
  for (const [classId, count] of merchants) base.shipping[classId] = (base.shipping[classId] ?? 0) - count
  const taskForce = newTaskForce(state, world, side, name.trim(), record.position, 0, all)
  if (tows.length > 0) taskForce.tows = tows
  taskForce.speedKnots = Math.min(taskForce.speedKnots, patchedKnots(state, world, taskForce), ...tows.map(tow => tow.speedKnots))
  if (taskForce.submerged === undefined) shipCalled(state, base, side)
  const oilTons = Math.min(want.oilTons, capacity.oilTons, base.oilTons)
  const suppliesTons = Math.min(want.suppliesTons, capacity.suppliesTons, base.suppliesTons)
  if (oilTons > 0 || suppliesTons > 0 || men > 0) {
    base.oilTons -= oilTons
    drawSupplies(world.data, base, suppliesTons)
    // What an attack ashore began with is less those taken away from it: they are no loss.
    if (base.defence?.began !== undefined) base.defence.began *= 1 - men / Math.max(1, menOf(base.garrison))
    base.garrison = base.garrison.filter(each => !units.includes(each))
    taskForce.cargo = { oilTons, suppliesTons, troops: units.map(unit => ({ ...(unit as NonNullable<typeof unit>) })), capacity }
  }
  // Warships that carry stores land their torpedo reloads to make room; port gives them back (`fillMagazines`).
  let deck = all.some(ship => hasHold(classOfEach(ship))) ? 0 : suppliesTons
  for (const ship of all) {
    const shipClass = classOfEach(ship)
    const takes = (FAST_STORES_TONS as Partial<Record<ShipType, number>>)[shipClass.type] ?? 0
    if (deck <= 0 || takes === 0) continue
    deck -= takes
    ship.reloads = shipClass.torpedoes.map(() => 0)
  }
  for (const flotilla of flotillas) {
    if (!flotilla) continue
    delete flotilla.base
    flotilla.taskForceId = taskForce.id
  }
  return taskForce
}

/**
 * A task force makes for the inside of a port of its side's. With men or cargo aboard it first lies off while they go
 * ashore (`unloading.ts`), and goes in when it is empty; with none it goes in at once.
 */
export function enterPort(state: SimState, world: World, taskForce: TaskForce, base: BaseState): void {
  settleCargo(state, world.data, taskForce)
  if (!hasCargo(taskForce)) berth(state, world, taskForce, base)
  else if (taskForce.unloading?.base !== base.id || !taskForce.unloading.enters) {
    taskForce.unloading = { base: base.id, enters: true }
    taskForce.route = []
  }
}

/** Why what is left of a force's cargo stays in its ships. */
function leftAboard({ cargo }: TaskForce): string {
  const tons = (count: number): string => Math.round(count).toLocaleString('en-GB')
  const oil = cargo && cargo.oilTons >= 1 ? `the tanks are full, and ${tons(cargo.oilTons)} tons of oil stay aboard` : ''
  const stores = cargo && cargo.suppliesTons >= 1 ? `there is no room ashore for more stores, and ${tons(cargo.suppliesTons)} tons stay aboard` : ''
  return `${[oil, stores].filter(part => part !== '').join('; ')}.`
}

/** Once an hour: the forces lying off each port share what it can put ashore in the hour, in the order they were formed; one that is empty goes in, if it was to. */
export function hourOfUnloading(state: SimState, world: World): void {
  const left = new Map<string, HourLeft>()
  for (const taskForce of [...state.taskForces].sort((a, b) => a.id - b.id)) {
    const unloading = taskForce.unloading
    if (!unloading) continue
    const base = state.bases.find(each => each.id === unloading.base)
    const record = world.data.bases[unloading.base]
    // Put off by a raid, it is on its way back.
    if (base?.side === taskForce.side && (goingBack(taskForce) || (taskForce.battle && taskForce.layAt))) continue
    // The port has fallen, or the force has gone or been sent from it.
    if (!base || !record || base.side !== taskForce.side || taskForce.route.length > 0 || distanceNmi(taskForce.position, record.position) > OFF_BASE_NMI) {
      delete taskForce.unloading
      continue
    }
    if (inBattle(state, taskForce.id)) continue
    const hour = left.get(base.id) ?? hourAt(recordNow(record, base, state.time))
    left.set(base.id, hour)
    shipCalled(state, base, taskForce.side)
    if (!unloadHour(state, world, taskForce, base, hour)) continue
    delete taskForce.unloading
    if (unloading.enters) berth(state, world, taskForce, base)
    else if (hasCargo(taskForce)) landingOver(state, world, taskForce, base.id, leftAboard(taskForce))
  }
  // Then the ships inside.
  for (const base of state.bases) {
    const written = base.visiting?.some(lot => !isDone(lot)) ? world.data.bases[base.id] : undefined
    if (!written) continue
    const record = recordNow(written, base, state.time)
    hourInHarbour(state, world, base, record, left.get(base.id) ?? hourAt(record))
    shipCalled(state, base, base.side)
  }
}

/** A task force ties up in a port of its side's: anything still aboard is ashore, its merchant ships join those lying there, and its damaged ships are taken in hand. */
export function berth(state: SimState, world: World, taskForce: TaskForce, base: BaseState): void {
  if (taskForce.submerged === undefined) shipCalled(state, base, taskForce.side)
  unload(state, world, taskForce, base)
  const index = shipsById(state)
  const gone = new Set<string>()
  for (const id of taskForce.shipIds) {
    const ship = index.get(id)
    if (!ship || ship.sunk) continue
    delete ship.taskForceId
    delete ship.battle
    delete ship.readyAt
    delete ship.conned
    delete ship.helm
    strikeBelow(state, world, id)
    if (isUnnamed(id)) {
      const classId = unnamedClass(id)
      if (taskForce.convoy?.trade === 'cargo') lieInPort(state, world, base, classId)
      // Back from a run for the forces, a cargo ship is as long in port as one back from a voyage of the trade.
      else if (taskForce.convoy && !taskForce.convoy.trade && taskForce.convoy.back && taskForce.convoy.from === base.id && loadOf(world.data.classes[classId], 'supplies') > 0) lieInPort(state, world, base, classId, true)
      else base.shipping[classId] = (base.shipping[classId] ?? 0) + 1
      gone.add(id)
      continue
    }
    ship.base = base.id
    dock(state, world, ship, base.id)
    if (taskForce.submerged !== undefined) endPatrol(state, world, ship, base)
  }
  if (gone.size > 0) {
    state.ships = state.ships.filter(ship => !gone.has(ship.id))
    state.squadrons = state.squadrons.filter(squadron => !('shipId' in squadron.home && gone.has(squadron.home.shipId)))
  }
  for (const flotilla of state.flotillas) {
    if (flotilla.taskForceId !== taskForce.id) continue
    delete flotilla.taskForceId
    flotilla.base = base.id
  }
  fleetInPort(state, taskForce, taskForce.shipIds.filter(id => index.get(id) !== undefined && !index.get(id)?.sunk && !gone.has(id)))
  state.taskForces = state.taskForces.filter(other => other !== taskForce)
  for (const engagement of state.engagements) engagement.taskForceIds = engagement.taskForceIds.filter(id => id !== taskForce.id)
}

/** Gives a task force a route to a place by sea. Returns whether there is one. */
export function sailTo(world: World, taskForce: TaskForce, destination: Position): boolean {
  const route = findRoute(world.mask, taskForce.position, destination)
  if (!route) return false
  taskForce.route = route
  if (route[0]) taskForce.heading = bearingDegrees(taskForce.position, route[0])
  return true
}

/** Ends a force's route where it first comes within so far of a place, rather than at the place itself. */
export function stopShort(taskForce: Pick<TaskForce, 'position' | 'route'>, of: Position, nmi: number): void {
  let from = taskForce.position
  for (const [index, to] of taskForce.route.entries()) {
    if (distanceNmi(from, of) > nmi) {
      const leg = distanceNmi(from, to)
      const steps = Math.ceil(leg / STOP_SHORT_STEP_NMI)
      for (let step = 1; step <= steps; step++) {
        const at = interpolate(from, to, step / steps)
        if (distanceNmi(at, of) > nmi) continue
        taskForce.route = [...taskForce.route.slice(0, index), at]
        return
      }
    }
    from = to
  }
}
const STOP_SHORT_STEP_NMI = 0.5

/** What a base should hold for its fleet, by the size of its port, in tons of oil and of supplies. One per line, in name order. */
const OIL_WANTED: Record<Base['port'], number> = {
  anchorage: 4000,
  fleetBase: 150_000,
  harbour: 30_000,
}
const SUPPLIES_WANTED: Record<Base['port'], number> = {
  anchorage: 2000,
  fleetBase: 60_000,
  harbour: 15_000,
}
/** A base asks for a convoy when it is below this share of what it should hold, and a base spares what it has above this share. */
const ASK_BELOW = 0.5
const SPARE_ABOVE = 0.8
/** The staff sends no more ships than this for a side in a day, of each kind, in as many convoys as its navy makes of them (`shippingPractice/`). */
const SHIPS_A_DAY = 12
/** No convoy is sent further than this. */
const CONVOY_REACH_NMI = 6500
/** A convoy sails at this speed, unless its slowest ship can't make it (`FORMING_SPEED_KNOTS`). */
const CONVOY_KNOTS = FORMING_SPEED_KNOTS
/** And makes about this, for how long it will be on the way: merchant ships were slower. */
export const CONVOY_KNOTS_MADE = 11
/** An escort goes only with a fifth more range than the way wants. */
const ESCORT_MARGIN = 1.2
/** An escort for each so many merchant ships, and more where the way's danger is this at its worst. */
const SHIPS_AN_ESCORT = 3
const ESCORT_MORE_AT = 0.3
const ESCORTS_MORE = 2
/** With no escort to be had it waits as long as its navy had it do, where the danger is this much all along, unless its port has less than this share of what it wants. */
const WAIT_AT = 0.2
const URGENT_SHARE = 0.2

function wanted(state: SimState, world: World, base: BaseState, kind: Kind): number {
  const written = world.data.bases[base.id]
  const record = written && recordNow(written, base, state.time)
  const port = record?.port ?? 'anchorage'
  if (kind === 'oil') return record?.oil?.perDay !== undefined && record.oil.depotTons === undefined ? OIL_WANTED.anchorage : Math.max(OIL_WANTED[port], (record?.oil?.depotTons ?? 0) * 0.6, fleetOil(base))
  return SUPPLIES_WANTED[port] + keptFor(state, world.data, base) + (base.based?.tons ?? 0)
}

export const stockOf = (base: BaseState, kind: Kind): number => (kind === 'oil' ? base.oilTons : base.suppliesTons)

/** What a base keeps for itself: it spares what it has over this. */
export const keptBack = (state: SimState, world: World, base: BaseState, kind: Kind): number => wanted(state, world, base, kind) * SPARE_ABOVE

/** What a base's stock must fall to before it asks for a convoy: half of what it wants itself, and all of what a forward harbour keeps for others. */
const asksAt = (base: BaseState, kind: Kind, want: number): number => {
  const forOthers = kind === 'supplies' ? (base.based?.tons ?? 0) : 0
  return want > forOthers ? (want - forOthers) * ASK_BELOW + forOthers : want * ASK_BELOW
}

/** Whether a base's supplies are ore and coal, and what it has for the forces only what was brought there (`BaseState.stores`). */
const heldApart = (world: World, base: BaseState, kind: Kind): boolean => kind === 'supplies' && world.data.bases[base.id]?.suppliesFromTheGround === true

/** Stores brought to a port of ore and coal have gone on from it. */
function sentOn(from: BaseState, { cargo }: TaskForce): void {
  if (from.stores !== undefined) from.stores = Math.max(0, from.stores - (cargo?.suppliesTons ?? 0))
}

/** What a base can send another: what it has over what it keeps, or, to a base on short stores or from a forward harbour to a base that is none, all it has over the half at which it asks for more itself. */
function spareFor(state: SimState, world: World, from: BaseState, to: BaseState, kind: Kind, hungry = false): number {
  if (heldApart(world, from, kind)) return Math.min(from.stores ?? 0, from.suppliesTons)
  if (kind === 'supplies' && ((from.based && !to.based) || hungry)) return from.suppliesTons - (wanted(state, world, from, kind) - (from.based?.tons ?? 0)) * ASK_BELOW
  return stockOf(from, kind) - keptBack(state, world, from, kind)
}

/** Whether the staff runs a side's convoys: the other side's always, the player's unless they have taken them. */
export function staffRunsConvoys(state: SimState, side: Side): boolean {
  return state.human !== side || state.staff.convoys
}

/** The escort carrier that goes with a large convoy, where its navy sent hers with them and one is there. */
export function carrierWith(practice: ShippingPractice, ships: number, fit: ReturnType<typeof fitShips>): ShipState[] {
  return practice.escortCarriers && ships >= practice.shipsPerSailing.least ? fit.filter(each => each.type === 'escortCarrier').slice(0, 1).map(each => each.ship) : []
}

/** Once a day each side's staff sends convoys from bases with oil or supplies to spare to those running short. */
export function dayOfConvoys(state: SimState, world: World): void {
  for (const side of ['allies', 'japan'] as const) {
    planHarbours(state, world, side)
    if (!staffRunsConvoys(state, side)) continue
    const bases = state.bases.filter(base => base.side === side && !foughtFor(base))
    /** The safest way between two bases today: what a side fears is gathered once a day, so it is looked for once. */
    const ways = new Map<string, Way | undefined>()
    const wayFrom = (from: BaseState, to: BaseState, byLosses: boolean): Way | undefined => {
      const key = `${from.id}>${to.id}>${byLosses}`
      const [a, b] = [world.data.bases[from.id], world.data.bases[to.id]]
      if (!ways.has(key)) ways.set(key, a && b && safestWay(state, world, side, a.position, b.position, byLosses, undefined, CONVOY_REACH_NMI))
      return ways.get(key)
    }
    // One being fought for has nothing to spare and is still supplied, unless its beaches are under fire or the enemy's aircraft hold the day there and its stores go in by night.
    const supplied = state.bases.filter(base => base.side === side && !pressed(world.data, base) && !(foughtFor(base) && state.contests.some(contest => contest.side === side && contest.base === base.id && contest.runs)))
    for (const kind of ['oil', 'supplies'] as const) {
      const coming = comingTo(state, side, kind)
      const short = supplied
        .map(base => {
          // Ore and coal are no stores: a harbour with those is sent what it keeps for others.
          const apart = base.based !== undefined && heldApart(world, base, kind)
          return { base, want: apart ? (base.based?.tons ?? 0) : wanted(state, world, base, kind), have: (apart ? (base.stores ?? 0) : stockOf(base, kind)) + (coming.get(base.id) ?? 0) }
        })
        // What a country wants of its own is the trade's to bring (`trade.ts`).
        .filter(each => each.have < asksAt(each.base, kind, each.want) && !(kind === 'supplies' && world.data.bases[each.base.id]?.home) && (portNow(world.data, each.base, state.time) !== 'anchorage' || keptFor(state, world.data, each.base) > 0))
        // Food and ammunition first: the places that would be on short stores, those being fought for before the rest; then the emptiest.
        .map(each => ({ ...each, first: kind === 'supplies' && !world.data.bases[each.base.id]?.suppliesFromTheGround && each.have < SHORT_DAYS * dailyUse(state, world.data, each.base) ? (foughtFor(each.base) ? 0 : 1) : 2 }))
        .sort((a, b) => a.first - b.first || a.have / a.want - b.have / b.want)
      let sent = 0
      for (const { base: to, want, have, first } of short) {
        if (sent >= SHIPS_A_DAY) break
        const toRecord = world.data.bases[to.id]
        if (!toRecord) continue
        /** What a port would load for it, by a way of so many miles: no more than there will be room for as it gets there. */
        const liftFrom = (from: BaseState, spare: number, nmi: number, most: number): Lift | undefined => shipsFor(world.data, from.shipping, kind, {
          need: want - have,
          room: roomAhead(state, world, to, kind, coming.get(to.id) ?? 0, nmi / CONVOY_KNOTS_MADE / 24),
          spare,
          most,
          needsNmi: nmi * (to.oilTons >= OIL_ENOUGH_TONS ? ESCORT_MARGIN : 2 * ESCORT_MARGIN),
        })
        const sources: { from: BaseState; off: number; spare: number }[] = []
        for (const from of bases) {
          const fromRecord = world.data.bases[from.id]
          // Ore and coal are no stores for a garrison: they go home, and its stores come from there.
          if (from === to || !fromRecord) continue
          const spare = spareFor(state, world, from, to, kind, first < 2)
          const off = distanceNmi(fromRecord.position, toRecord.position)
          if (spare <= 0 || off > CONVOY_REACH_NMI) continue
          const { most } = shippingPracticeFor(world, holderNavy(fromRecord, state.time) ?? (side === 'japan' ? 'japan' : 'unitedStates'), state.time).shipsPerSailing
          if (liftFrom(from, spare, off, most)) sources.push({ from, off, spare })
        }
        // The source whose way is cheapest, its danger counted; none by a way under the enemy's airfields.
        let best: ((typeof sources)[number] & { way: Way; cost: number; practice: ShippingPractice }) | undefined
        const ranked = sources.map(source => {
          const at = world.data.bases[source.from.id] as Base
          const practice = shippingPracticeFor(world, holderNavy(at, state.time) ?? (side === 'japan' ? 'japan' : 'unitedStates'), state.time)
          return { ...source, at: at.position, practice, about: wayAbout(state, world, side, at.position, toRecord.position, practice.routesByLosses) }
        }).sort((a, b) => a.about - b.about || a.from.id.localeCompare(b.from.id))
        let shut = 0
        let found = 0
        for (const source of ranked) {
          if (best && (source.about >= best.cost || found >= WAYS_WEIGHED)) break
          if (isShutOff(state, world, side, source.at, toRecord.position)) {
            shut++
            continue
          }
          const way = wayFrom(source.from, to, source.practice.routesByLosses)
          if (way?.refused) shut++
          if (!way || way.refused || way.nmi > CONVOY_REACH_NMI) continue
          found++
          const cost = way.nmi * (1 + 2 * way.mean)
          if (!best || cost < best.cost) best = { ...source, way, cost }
        }
        if (!best) {
          // It would go, but every way is under the enemy's airfields.
          if (shut > 0) shipStopped(state, to.id, side, 'held')
          continue
        }
        const lift = liftFrom(best.from, best.spare, best.way.nmi, best.practice.shipsPerSailing.most)
        if (!lift) continue
        const { escorts, fit, most } = escortsFor(state, world, best.from, to, lift, best.way, best.practice)
        // With none to be had and danger on the way it waits, but not for long, nor where the want is great.
        if (escorts.length === 0 && most > 0 && best.way.mean >= WAIT_AT && have >= want * URGENT_SHARE && state.time - (to.convoyWaits ??= state.time) < best.practice.waitsForEscortDays * 86_400) {
          best.from.wantsEscorts = state.time
          continue
        }
        escorts.push(...carrierWith(best.practice, lift.ships, fit))
        const taskForce = formTaskForce(state, world, side, best.from.id, escorts, `Convoy for ${toRecord.name.replace(/ \(.*/, '')}`, {
          merchants: { [lift.classId]: lift.ships },
          ...(kind === 'oil' ? { oilTons: lift.tons } : { suppliesTons: lift.tons }),
        })
        if (typeof taskForce === 'string') continue
        if (kind === 'supplies') sentOn(best.from, taskForce)
        taskForce.convoy = { from: best.from.id, to: to.id }
        staffTakes(state, taskForce)
        taskForce.route = best.way.route.map(point => ({ ...point }))
        delete to.convoyWaits
        sent += Math.max(lift.ships, best.practice.shipsPerSailing.most)
      }
    }
    basedShips(state, world, side, bases, wayFrom)
    sailHomeward(state, world, side)
  }
}

/** The escorts to go with a convoy, and how many it is to have at the most. */
function escortsFor(state: SimState, world: World, from: BaseState, to: BaseState, lift: Lift, way: Way, practice: ShippingPractice): { escorts: ShipState[]; fit: ReturnType<typeof fitShips>; most: number } {
  // Those that can make the leg at the convoy's speed, and the way back too where its port has no oil to give them.
  const knots = Math.min(CONVOY_KNOTS, world.data.classes[lift.classId]?.machinery.maxSpeedKnots ?? CONVOY_KNOTS)
  const leg = way.nmi * (to.oilTons >= OIL_ENOUGH_TONS ? ESCORT_MARGIN : 2 * ESCORT_MARGIN)
  const most = Math.min(practice.escortsMost, Math.ceil(lift.ships / SHIPS_AN_ESCORT) + (way.peak >= ESCORT_MORE_AT ? ESCORTS_MORE : 0))
  // Ships built for it first, then destroyers over what is kept there for a base being fought for or for carriers.
  const fit = sparing(fitShips(state, world.data, from.id, from.side))
  const escorts = (['escort', 'destroyer'] as const).flatMap(type => fit.filter(each => {
    const shipClass = classOf(world.data, each.ship.id)
    return each.type === type && shipClass !== undefined && rangeNmi(shipClass, each.ship.fuelTons, Math.min(knots, shipClass.machinery.maxSpeedKnots)) >= leg
  })).slice(0, most).map(each => each.ship)
  return { escorts, fit, most }
}

const PORTS_TRIED = 2
/** A convoy's port is the cheapest way of the nearest so many that have one: those further off are seldom better, and a way is long to look for. */
const WAYS_WEIGHED = 2

/** Forward harbours short of the ships to be based there (`harbours.ts`) are sent them from the nearest port with some to spare, with what stores that port has for them and they have room for. */
function basedShips(state: SimState, world: World, side: Side, bases: readonly BaseState[], wayFrom: (from: BaseState, to: BaseState, byLosses: boolean) => Way | undefined): void {
  const coming = comingTo(state, side, 'supplies')
  for (const to of bases) {
    const toRecord = world.data.bases[to.id]
    if (!to.based || !toRecord) continue
    const due = state.taskForces.reduce((sum, { convoy, shipIds, side: whose }) => sum + (whose === side && convoy && !convoy.trade && !convoy.back && convoy.to === to.id ? shipIds.filter(id => loadOf(classOf(world.data, id), 'supplies') > 0).length : 0), 0)
      + (to.visiting ?? []).reduce((sum, lot) => sum + (lot.suppliesTons > 0 ? lot.count : 0), 0)
    const short = shipsShort(world, to) - due
    if (short <= 0) continue
    const near = bases
      .flatMap(from => {
        const at = world.data.bases[from.id]?.position
        return at && from !== to && shipsToSpare(world, from) > 0 && dangerAt(state, side, at, false).fields < NO_GO ? [{ from, at, off: distanceNmi(at, toRecord.position) }] : []
      })
      .sort((a, b) => a.off - b.off || a.from.id.localeCompare(b.from.id))
    let tried = 0
    for (const { from, at, off } of near) {
      if (off > CONVOY_REACH_NMI) break
      if (isShutOff(state, world, side, at, toRecord.position)) continue
      const navy = holderNavy(world.data.bases[from.id] as Base, state.time) ?? (side === 'japan' ? 'japan' : 'unitedStates')
      const practice = shippingPracticeFor(world, navy, state.time)
      // The smallest that can steam the way: the bases they are for are small ones.
      const pick = Object.entries(from.shipping).flatMap(([classId, count]) => {
        const shipClass = world.data.classes[classId]
        const load = loadOf(shipClass, 'supplies')
        return shipClass && load > 0 && count > 0 && rangeNmi(shipClass, shipClass.fuel.tons, shipClass.machinery.maxSpeedKnots) >= off * ESCORT_MARGIN ? [{ classId, count, load }] : []
      }).sort((a, b) => a.load - b.load || a.classId.localeCompare(b.classId))[0]
      if (!pick) continue
      // Where the ways from the nearest are refused those from further off are too.
      if (++tried > PORTS_TRIED) break
      const way = wayFrom(from, to, practice.routesByLosses)
      if (!way || way.refused || way.nmi > CONVOY_REACH_NMI) continue
      const ships = Math.min(short, pick.count, shipsToSpare(world, from), practice.shipsPerSailing.most)
      const tons = Math.max(0, Math.min(ships * pick.load, spareFor(state, world, from, to, 'supplies'), roomAhead(state, world, to, 'supplies', coming.get(to.id) ?? 0, way.nmi / CONVOY_KNOTS_MADE / 24)))
      const { escorts } = escortsFor(state, world, from, to, { classId: pick.classId, ships, tons }, way, practice)
      const taskForce = formTaskForce(state, world, side, from.id, escorts, `Ships for ${toRecord.name.replace(/ \(.*/, '')}`, { merchants: { [pick.classId]: ships }, suppliesTons: tons })
      if (typeof taskForce === 'string') continue
      sentOn(from, taskForce)
      taskForce.convoy = { from: from.id, to: to.id }
      staffTakes(state, taskForce)
      taskForce.route = way.route.map(point => ({ ...point }))
      break
    }
  }
}

/**
 * A convoy carrying oil whose escorts are running low slows to fuelling speed, so its tankers can top them up on
 * passage (`atSea.ts`), and makes its speed again once they have.
 */
function fuelEscorts(state: SimState, world: World, taskForce: TaskForce): void {
  const cargo = taskForce.cargo
  if (!cargo || cargo.oilTons <= 0 || taskForce.slowedToFuel || taskForce.speedKnots <= FUELLING_KNOTS) return
  const ships = shipsById(state)
  const low = taskForce.shipIds.some(id => {
    const ship = ships.get(id)
    const shipClass = classOf(world.data, id)
    return ship !== undefined && shipClass !== undefined && shipClass.type !== 'oiler' && ship.fuelTons < shipClass.fuel.tons * FUEL_AT_SEA_BELOW
  })
  const navy = taskForce.shipIds.map(id => shipRecord(world.data, id)?.navy).find(each => each !== undefined)
  if (!low || !navy || !fuelsUnderWay(navy, state.time)) return
  taskForce.slowedToFuel = { speedKnots: taskForce.speedKnots }
  taskForce.speedKnots = FUELLING_KNOTS
}

/** Ships in the home trade take oil at the end of a voyage only up to this share of their tanks: they filled them where they loaded, and most burned coal. */
const TRADE_FUEL = 0.5

/**
 * A convoy that has unloaded at a base with oil lies there and fuels from it before it turns back, each ship taking
 * on what a ship in port does in an hour. Returns whether it is still fuelling.
 */
function topUp(state: SimState, world: World, taskForce: TaskForce, base: BaseState): boolean {
  const ships = shipsById(state)
  const full = taskForce.convoy?.trade ? TRADE_FUEL : 1
  let more = false
  for (const id of taskForce.shipIds) {
    const ship = ships.get(id)
    const shipClass = classOf(world.data, id)
    if (!ship || ship.sunk || !shipClass || ship.fuelTons >= shipClass.fuel.tons * full) continue
    const tons = Math.min(PORT_FUELLING_TONS_PER_HOUR, shipClass.fuel.tons * full - ship.fuelTons, base.oilTons)
    ship.fuelTons += tons
    base.oilTons -= tons
    if (ship.fuelTons < shipClass.fuel.tons * full && base.oilTons > 0) more = true
  }
  return more
}

/** Sends a convoy home by the safest way, whatever its danger. */
export function sailHome(state: SimState, world: World, taskForce: TaskForce, to: Position): boolean {
  const navy = taskForce.shipIds.map(id => shipRecord(world.data, id)?.navy).find(each => each !== undefined) ?? (taskForce.side === 'japan' ? 'japan' : 'unitedStates')
  const way = sailSafely(state, world, taskForce, to, shippingPracticeFor(world, navy, state.time).routesByLosses)
  return way !== undefined
}

/** Whether a convoy that has put into a port for a storm sails on, and with that its way: once it would meet none in the first two days of it. */
function leavesShelter(state: SimState, world: World, taskForce: TaskForce): boolean {
  if (state.time % (AFRESH_HOURS * 3600) !== 0) return false
  const { convoy } = taskForce
  const bound = convoy && world.data.bases[convoy.back ? convoy.from : convoy.to]
  if (bound && distanceNmi(taskForce.position, bound.position) > ALONGSIDE_NMI && sailHome(state, world, taskForce, bound.position) && stormOnWay(state, taskForce.position, taskForce.route, taskForce.speedKnots)) {
    taskForce.route = []
    return false
  }
  delete taskForce.sheltering
  return true
}

/** Convoys that have come to the end of a leg: unload, fuel where the port has oil, and turn back; or enter port at home. */
export function hourOfConvoys(state: SimState, world: World): void {
  for (const taskForce of [...state.taskForces]) {
    const convoy = taskForce.convoy
    if (convoy && !convoy.back && taskForce.route.length > 0) fuelEscorts(state, world, taskForce)
    if (!convoy || taskForce.unloading || taskForce.route.length > 0 || taskForce.outOfFuel || heldByDisabled(taskForce)) continue
    if (taskForce.sheltering && (!leavesShelter(state, world, taskForce) || taskForce.route.length > 0)) continue
    if (state.engagements.some(engagement => engagement.taskForceIds.includes(taskForce.id))) continue
    if (convoy.topUp) {
      const there = state.bases.find(candidate => candidate.id === convoy.to && candidate.side === taskForce.side)
      if (there && topUp(state, world, taskForce, there)) continue
      delete convoy.topUp
      convoy.back = true
      const home = world.data.bases[convoy.from]
      if (!home || !sailHome(state, world, taskForce, home.position)) delete taskForce.convoy
      continue
    }
    const boundFor = convoy.back ? convoy.from : convoy.to
    const record = world.data.bases[boundFor]
    const base = state.bases.find(candidate => candidate.id === boundFor)
    if (!record || !base) {
      delete taskForce.convoy
      continue
    }
    if (base.side !== taskForce.side) {
      // Its port has fallen: back where it came from, or, with that gone too, it is the admiral's to dispose of.
      if (convoy.back) delete taskForce.convoy
      else {
        convoy.back = true
        const home = world.data.bases[convoy.from]
        if (!home || !sailHome(state, world, taskForce, home.position)) delete taskForce.convoy
      }
      continue
    }
    if (distanceNmi(taskForce.position, record.position) > ALONGSIDE_NMI) {
      if (!sailShort(state, world, taskForce, record.position)) delete taskForce.convoy
      continue
    }
    if (convoy.back) {
      enterPort(state, world, taskForce, base)
      continue
    }
    settleCargo(state, world.data, taskForce)
    // Inside a harbour its ships lie till they are empty, and the escorts are free.
    const inside = taskForce.cargo && { oilTons: taskForce.cargo.oilTons, suppliesTons: taskForce.cargo.suppliesTons }
    if (enterHarbour(state, world, taskForce, base)) {
      const now = recordNow(record, base, state.time)
      const lot = base.visiting?.at(-1)
      if (inside && lot && inside.oilTons + inside.suppliesTons > 0) tell(state, { side: base.side, kind: 'convoyArrived', taskForceId: taskForce.id, taskForceName: taskForce.name, baseId: base.id, position: { ...record.position }, detail: `${cargoText(inside)}, about ${spell(hoursInHarbour(now, lot.count, inside, hourAt(now)))} to unload` })
      continue
    }
    // Oil and stores there is no room for go back with it.
    if (takes(state, world, taskForce, base)) {
      const landed = taskForce.cargo ? cargoText(taskForce.cargo) : ''
      taskForce.unloading = { base: base.id }
      // A dozen a day of the home trade's come in, and are no news.
      if (!convoy.trade) tell(state, { side: taskForce.side, kind: 'convoyArrived', taskForceId: taskForce.id, taskForceName: taskForce.name, baseId: base.id, position: { ...record.position }, ...(landed !== '' && { detail: `${landed}, about ${spell(hoursToUnload(state, world, taskForce, record))} to unload` }) })
      continue
    }
    // It fuels there before turning back, where the port has oil to give.
    if (base.oilTons > 0 && topUp(state, world, taskForce, base)) {
      convoy.topUp = true
      continue
    }
    convoy.back = true
    const home = world.data.bases[convoy.from]
    if (!home || !sailHome(state, world, taskForce, home.position)) delete taskForce.convoy
  }
}

const cargoText = (cargo: { oilTons: number; suppliesTons: number }): string => [cargo.oilTons > 0 ? `${Math.round(cargo.oilTons).toLocaleString('en-GB')} tons of oil` : '', cargo.suppliesTons > 0 ? `${Math.round(cargo.suppliesTons).toLocaleString('en-GB')} tons of supplies` : ''].filter(part => part !== '').join(' and ')

/** "30 hours", "4 days". */
export function spell(hours: number): string {
  if (hours >= 48) return `${Math.round(hours / 24)} days`
  return hours === 1 ? 'an hour' : `${hours} hours`
}

/** Whether a force is in a battle: from the first shot until half an hour after the last. */
export function inBattle(state: SimState, taskForceId: number): boolean {
  return state.engagements.some(engagement => engagement.lastFire !== undefined && engagement.taskForceIds.includes(taskForceId))
}

/** Why one task force can't join another now, if it can't: not in battle, nor while either lies by a disabled ship. */
export function cannotJoin(state: SimState, taskForce: TaskForce, into: TaskForce): string | undefined {
  for (const each of [taskForce, into]) {
    if (inBattle(state, each.id)) return `${each.name} is in battle: they can join once the firing has died away.`
    // Ships that go to a hulk left adrift lie by her again.
    if (each === into && each.disabled?.left !== undefined) continue
    if (heldByDisabled(each)) return `${each.name} is lying by a disabled ship: tow her or sink her first.`
  }
  if (taskForce.disabled && into.disabled) return 'Each has a disabled ship in tow, and one force can see to only one.'
  return undefined
}

/** One task force joins another alongside it: its ships, cargo, craft and tows go over, and it is no more. */
export function joinTaskForces(state: SimState, world: World, taskForce: TaskForce, into: TaskForce): void {
  const index = shipsById(state)
  settleCargo(state, world.data, taskForce)
  settleCargo(state, world.data, into)
  for (const id of taskForce.shipIds) {
    const ship = index.get(id)
    if (ship) {
      ship.taskForceId = into.id
      delete ship.battle
      delete ship.readyAt
    }
  }
  into.shipIds.push(...taskForce.shipIds)
  joinCargo(taskForce, into)
  if (into.cargo) into.cargo.capacity = capacityOf(state, world.data, into)
  if (taskForce.tows) into.tows = [...(into.tows ?? []), ...taskForce.tows]
  if (taskForce.disabled) into.disabled ??= taskForce.disabled
  for (const flotilla of state.flotillas) if (flotilla.taskForceId === taskForce.id) flotilla.taskForceId = into.id
  markSubmarines(state, world.data)
  into.outOfFuel = isDry(state, into)
  into.speedKnots = Math.min(into.speedKnots, maxSpeedKnots(world.data, into) ?? into.speedKnots, into.tows ? towingKnots(into) : Infinity)
  state.taskForces = state.taskForces.filter(other => other !== taskForce)
}
