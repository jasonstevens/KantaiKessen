import { timeOfDate } from '../data/check.ts'
import type { GameData, Navy, ShipClass, ShipType } from '../data/schema.ts'
import { shipRecord } from '../data/ships.ts'
import type { ShipState, SimState, World } from '../state.ts'
import type { FuellingNote, TaskForce } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { weatherAt } from '../world/weather.ts'
import { burnTonsPerHour, classOf, inTow, knotsMade, maxSpeedKnots, shipsById } from './fuel.ts'
import { pressed } from '../land/targets.ts'

/**
 * Fuelling at sea (`doc/simulation/logistics.md`, "Fuel at sea"): from an oiler in company, from a larger ship of the
 * force to its small ships, and between two forces met at a rendezvous (`rendezvous.ts`). None of it in heavy weather.
 */

/** The navies that could fuel ships under way from the war's first day; the others learned to by a date. One per line, in name order. */
export const FUELS_AT_SEA_FROM: Record<Navy, string> = {
  australia: '1945-01-01',
  britain: '1945-01-01',
  germany: '1941-01-01',
  japan: '1941-01-01',
  netherlands: '1945-01-01',
  newZealand: '1945-01-01',
  unitedStates: '1941-01-01',
}
/** An oiler passes this much to each ship alongside in an hour, to ships below this share of their tanks. */
export const AT_SEA_TONS_PER_HOUR = 150
export const FUEL_AT_SEA_BELOW = 0.7
/** An oiler in company fuels ships no faster than the force steams above this. */
export const FUELLING_KNOTS = 14
/**
 * A battleship, carrier or cruiser passes this much an hour to a destroyer or other small ship of her force, steaming
 * no faster than this, and keeps enough for her own way to the nearest oil with a quarter to spare
 * (`BIG_SHIP_RESERVE`), and never less than this share of her tanks.
 */
export const BIG_SHIP_TONS_PER_HOUR = 60
export const BIG_SHIP_FUELLING_KNOTS = 12
const BIG_SHIP_RESERVE = 1.25
const BIG_SHIP_KEEPS = 0.3
/** No fuelling at sea in a wind this strong or more: a near gale, Beaufort 7. */
export const FUELLING_WIND_KNOTS = 28
/** Oil in drums or spare spaces goes into a ship's own tanks as they empty, this much an hour. */
const DRUMS_TONS_PER_HOUR = 100
/** A force's own oil counts as near enough to fuel from within this of where it lies. */
const SEA_ALLOWANCE = 1.1
/** A base holds enough oil to be worth making for with this much in its tanks. */
export const OIL_ENOUGH_TONS = 2000

/** The ships that take oil from a larger ship of their force, and those that give it. */
export const SMALL_SHIPS: ReadonlySet<ShipType> = new Set(['destroyer', 'escort', 'minelayer'])
export const BIG_SHIPS: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship', 'escortCarrier', 'fleetCarrier', 'heavyCruiser', 'lightCarrier', 'lightCruiser'])

/** Whether ships of a navy could fuel under way on a day. */
export function fuelsUnderWay(navy: Navy, time: number): boolean {
  return timeOfDate(FUELS_AT_SEA_FROM[navy]) <= time
}

/** Whether the weather at a place lets ships fuel at sea, and the wind and sea there. */
export function seaLetsFuel(state: SimState, at: Position): { ok: boolean; windKnots: number; seaState: number } {
  const weather = weatherAt(state.seed, state.time, at)
  return { ok: weather.windKnots < FUELLING_WIND_KNOTS && weather.typhoon === undefined, windKnots: weather.windKnots, seaState: weather.seaState }
}

/** The speed a force makes this hour: none while it lies stopped. */
export function speedNow(taskForce: TaskForce): number {
  return knotsMade(taskForce)
}

/**
 * An hour's oil from a cargo to each of some ships that is below a share of her tanks, filling her, at a rate. Oilers
 * and tankers take their own share too. Returns the tons given.
 */
export function fuelShips(state: SimState, world: World, cargo: { oilTons: number }, shipIds: readonly string[], below: number, rate = AT_SEA_TONS_PER_HOUR): number {
  const index = shipsById(state)
  let given = 0
  for (const id of shipIds) {
    const ship = index.get(id)
    const shipClass = classOf(world.data, id)
    if (!ship || ship.sunk || !shipClass || ship.fuelTons >= shipClass.fuel.tons * below) continue
    const tons = Math.max(0, Math.min(rate, shipClass.fuel.tons - ship.fuelTons, cargo.oilTons))
    ship.fuelTons += tons
    cargo.oilTons -= tons
    given += tons
  }
  return given
}

/** The oiler of a force that carries oil, where it has one: the ship the oil comes from. */
export function oilerOf(state: SimState, data: GameData, taskForce: TaskForce): { id: string; shipClass: ShipClass } | undefined {
  if (!taskForce.cargo || taskForce.cargo.oilTons <= 0) return undefined
  const ships = shipsById(state)
  for (const id of taskForce.shipIds) {
    const shipClass = classOf(data, id)
    if (shipClass?.type === 'oiler' && !ships.get(id)?.sunk) return { id, shipClass }
  }
  return undefined
}

/** The nearest of a side's bases holding oil to a place, by sea allowing a tenth more than the straight line. */
export function nearestOilBase(state: SimState, world: World, side: TaskForce['side'], at: Position): { baseId: string; nmi: number } | undefined {
  let best: { baseId: string; nmi: number } | undefined
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side !== side || pressed(world.data, base) || !record || base.oilTons < OIL_ENOUGH_TONS) continue
    const nmi = distanceNmi(at, record.position) * SEA_ALLOWANCE
    if (!best || nmi < best.nmi) best = { baseId: base.id, nmi }
  }
  return best
}

/** The oil a big ship can spare her small ships: what she has above her own way to the nearest oil with a quarter more, and above a floor. */
export function spareOil(ship: ShipState, shipClass: ShipClass, knots: number, homeNmi: number): number {
  const at = Math.max(knots, BIG_SHIP_FUELLING_KNOTS)
  const own = (burnTonsPerHour(shipClass, at) * homeNmi * BIG_SHIP_RESERVE) / at
  return Math.max(0, ship.fuelTons + (ship.extraOilTons ?? 0) - Math.max(own, shipClass.fuel.tons * BIG_SHIP_KEEPS))
}

/** Gives a ship oil from a big ship: from her drums first, then her tanks. */
function draw(giver: ShipState, tons: number): void {
  const drums = Math.min(giver.extraOilTons ?? 0, tons)
  if (drums > 0) giver.extraOilTons = (giver.extraOilTons ?? 0) - drums
  if (giver.extraOilTons !== undefined && giver.extraOilTons <= 0) delete giver.extraOilTons
  giver.fuelTons -= tons - drums
}

const nameOf = (data: GameData, id: string): string => shipRecord(data, id)?.name ?? 'an oiler'

/**
 * An hour of fuelling at sea for every task force: drums into a ship's own tanks; ships below seven tenths from an
 * oiler in company; failing one, small ships from the force's big ships; and a force met at a rendezvous from its
 * oiler force. Each force notes what it took or gave, or why it could take none.
 */
export function hourOfAtSea(state: SimState, world: World): void {
  const data = world.data
  const ships = shipsById(state)
  const engaged = new Set(state.engagements.flatMap(engagement => engagement.taskForceIds))
  const forces = new Map(state.taskForces.map(taskForce => [taskForce.id, taskForce]))
  for (const taskForce of state.taskForces) {
    delete taskForce.fuelling
    // Drums and spare spaces, into her own tanks as they empty: pumped across inside the ship, whatever the sea.
    for (const id of taskForce.shipIds) {
      const ship = ships.get(id)
      const shipClass = classOf(data, id)
      if (!ship?.extraOilTons || !shipClass || ship.fuelTons >= shipClass.fuel.tons) continue
      const tons = Math.min(DRUMS_TONS_PER_HOUR, ship.extraOilTons, shipClass.fuel.tons - ship.fuelTons)
      ship.fuelTons += tons
      ship.extraOilTons -= tons
      if (ship.extraOilTons <= 0) delete ship.extraOilTons
    }
  }
  for (const taskForce of state.taskForces) {
    const wanting = taskForce.shipIds.filter(id => {
      const ship = ships.get(id)
      const shipClass = classOf(data, id)
      return ship !== undefined && !ship.sunk && shipClass !== undefined && ship.fuelTons < shipClass.fuel.tons * FUEL_AT_SEA_BELOW
    })
    // Slowed for its small ships to fuel: back to its speed once none is low.
    if (taskForce.slowedToFuel && wanting.every(id => classOf(data, id)?.type === 'oiler')) {
      taskForce.speedKnots = Math.min(taskForce.slowedToFuel.speedKnots, maxSpeedKnots(data, taskForce) ?? taskForce.slowedToFuel.speedKnots)
      delete taskForce.slowedToFuel
    }
    const note: FuellingNote = { time: state.time, tookTons: 0, gaveTons: 0 }
    const partner = taskForce.rendezvous?.role === 'take' && taskForce.rendezvous.phase === 'together' && taskForce.rendezvous.withId !== undefined ? forces.get(taskForce.rendezvous.withId) : undefined
    // A force met for oil takes it until full, not only once below seven tenths.
    const wants = partner ? taskForce.shipIds.length > 0 : wanting.length > 0
    if (!wants) continue
    if (engaged.has(taskForce.id)) {
      taskForce.fuelling = { ...note, held: 'action' }
      continue
    }
    const sea = seaLetsFuel(state, taskForce.position)
    if (!sea.ok) {
      taskForce.fuelling = { ...note, held: 'sea', windKnots: sea.windKnots, seaState: sea.seaState }
      continue
    }
    const knots = speedNow(taskForce)
    // From the oiler force it has met.
    if (partner && partner.cargo && distanceNmi(partner.position, taskForce.position) <= 10) {
      const oiler = oilerOf(state, data, partner)
      if (oiler && (knots === 0 || (fuelsUnderWay(oiler.shipClass.navy, state.time) && knots <= FUELLING_KNOTS))) {
        const tons = fuelShips(state, world, partner.cargo, taskForce.shipIds, 0.97)
        note.tookTons += tons
        note.from = partner.name
        partner.fuelling = { time: state.time, tookTons: 0, gaveTons: (partner.fuelling?.time === state.time ? partner.fuelling.gaveTons : 0) + tons, from: taskForce.name }
        taskForce.fuelling = note
        continue
      }
    }
    // From an oiler in company.
    const oiler = oilerOf(state, data, taskForce)
    if (oiler && taskForce.cargo) {
      if (knots === 0 || (fuelsUnderWay(oiler.shipClass.navy, state.time) && knots <= FUELLING_KNOTS)) {
        note.tookTons += fuelShips(state, world, taskForce.cargo, taskForce.shipIds, FUEL_AT_SEA_BELOW)
        note.from = nameOf(data, oiler.id)
        taskForce.fuelling = note
      } else taskForce.fuelling = { ...note, held: 'speed' }
      continue
    }
    // From its battleships, carriers and cruisers, to its destroyers.
    const small = wanting.filter(id => SMALL_SHIPS.has(classOf(data, id)?.type as ShipType) && !inTow(taskForce, id))
    const givers = taskForce.shipIds.flatMap(id => {
      const ship = ships.get(id)
      const shipClass = classOf(data, id)
      return ship && !ship.sunk && shipClass && BIG_SHIPS.has(shipClass.type) && !inTow(taskForce, id) ? [{ id, ship, shipClass }] : []
    })
    if (small.length === 0 || givers.length === 0) continue
    const navy = shipRecord(data, givers[0]?.id ?? '')?.navy
    if (knots > BIG_SHIP_FUELLING_KNOTS || (knots > 0 && navy && !fuelsUnderWay(navy, state.time))) {
      taskForce.fuelling = { ...note, held: 'speed' }
      continue
    }
    const home = nearestOilBase(state, world, taskForce.side, taskForce.position)?.nmi ?? Infinity
    const spare = new Map(givers.map(giver => [giver.id, spareOil(giver.ship, giver.shipClass, knots, home)]))
    // The lowest first, each from the giver with the most to spare.
    const order = small.map(id => ships.get(id) as ShipState).sort((a, b) => a.fuelTons / (classOf(data, a.id)?.fuel.tons ?? 1) - b.fuelTons / (classOf(data, b.id)?.fuel.tons ?? 1))
    const busy = new Set<string>()
    for (const ship of order) {
      const shipClass = classOf(data, ship.id) as ShipClass
      const giver = givers.filter(each => !busy.has(each.id)).sort((a, b) => (spare.get(b.id) ?? 0) - (spare.get(a.id) ?? 0))[0]
      const can = giver ? spare.get(giver.id) ?? 0 : 0
      if (!giver || can <= 0) break
      // One ship alongside each big ship at a time.
      busy.add(giver.id)
      const tons = Math.min(BIG_SHIP_TONS_PER_HOUR, shipClass.fuel.tons - ship.fuelTons, can)
      draw(giver.ship, tons)
      ship.fuelTons += tons
      spare.set(giver.id, can - tons)
      note.tookTons += tons
      note.from = nameOf(data, giver.id)
    }
    if (note.tookTons > 0) taskForce.fuelling = note
  }
}
