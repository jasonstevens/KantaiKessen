import { fitShips } from '../ai/theatre.ts'
import { stormOnWay } from '../ai/weatherAvoid.ts'
import { staffTakes } from '../air/squadrons.ts'
import { holderNavy } from '../data/ports.ts'
import type { Base, ShipClass } from '../data/schema.ts'
import { isUnnamed } from '../data/ships.ts'
import { foughtFor } from '../land/targets.ts'
import type { BaseState, SimState, World } from '../state.ts'
import { SIDES, type Side, type TaskForce } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { carrierWith, formTaskForce, keptBack, stockOf } from './convoy.ts'
import { classOf, rangeNmi } from './fuel.ts'
import { type Kind, LOAD_LEAST, roomAhead } from './roomAhead.ts'
import { type Way, isShutOff, safestWay, shippingPracticeFor } from './routing.ts'
import { homeUse, outputOf, roomOf, suppliesRoom } from './supply.ts'
import { shipsToSpare } from './harbours.ts'
import { loadOf, readyAgain } from './turning.ts'

/**
 * The home islands' trade (`doc/simulation/logistics.md`, "The home islands' trade"): the ships the forces have left to
 * a country bring its ports the oil, ore, coal, rice and bauxite that come out of the ground elsewhere. A ship sails
 * light to where a cargo waits, and then goes to and fro between it and home, lying in port between voyages.
 */

/** On a voyage shorter than this the small ships go, and on a longer one the big ones. */
const NEAR_SEA_NMI = 1000
/** Fewer ships than its navy sails together wait for a cargo to fill more, but not once this many days of a port's output lie there. */
const WAITS_DAYS = 20
/** About what its ships make, for whether a storm is met: none sails into one. */
const TRADE_KNOTS = 10
/** No voyage is further than this. */
const REACH_NMI = 6500
/** An escort goes with each so many ships, if there is one, and only with a fifth more range than the way there and back wants. */
const SHIPS_AN_ESCORT = 3
const ESCORT_RANGE = 2.4
/** Of two ports as short as each other the nearer is served; this many miles are added to both ways, so that a little nearer counts for little. */
const NEARER_NMI = 300

const loadAfloat = (world: World, taskForce: TaskForce, kind: Kind): number => taskForce.shipIds.reduce((sum, id) => sum + (isUnnamed(id) ? loadOf(classOf(world.data, id), kind) : 0), 0)

interface Port {
  base: BaseState
  record: Base
}
interface Source extends Port {
  /** What lies there to be fetched, and what comes in there in a day. */
  load: number
  output: number
}
interface Home extends Port {
  /** What there is there and on its way, and what there is room for. */
  have: number
  room: number
}

/** Once a day the ships left to a side's country are sent for what its home ports want, whoever runs the forces' convoys: they are the country's, not the fleet's. */
export function dayOfTrade(state: SimState, world: World): void {
  readyAgain(state)
  for (const side of SIDES) {
    const ports = state.bases.flatMap((base): Port[] => {
      const record = world.data.bases[base.id]
      return record && base.side === side && !foughtFor(base) ? [{ base, record }] : []
    })
    if (ports.some(port => port.record.home)) for (const kind of ['oil', 'supplies'] as const) trade(state, world, side, kind, ports)
  }
}

function trade(state: SimState, world: World, side: Side, kind: Kind, ports: readonly Port[]): void {
  const { data } = world
  const landed = ports.filter(({ record }) => homeUse(record, kind) > 0)
  const navy = landed[0] && holderNavy(landed[0].record, state.time)
  const practice = navy && shippingPracticeFor(world, navy, state.time)
  if (!practice?.tradeShare) return
  const loadIn = (shipping: Iterable<readonly [string, number]>): number => {
    let sum = 0
    for (const [classId, count] of shipping) sum += loadOf(data.classes[classId], kind) * count
    return sum
  }
  const turningIn = (base: BaseState): number => loadIn((base.turning ?? []).filter(each => !each.forces).map(each => [each.classId, each.count] as const))

  // The trade's share of the side's shipping, less what is on a voyage or in port after one.
  let all = 0
  let busy = 0
  for (const { base } of ports) {
    all += loadIn(Object.entries(base.shipping)) + loadIn([...(base.turning ?? []), ...(base.visiting ?? [])].map(each => [each.classId, each.count] as const))
    busy += turningIn(base)
  }
  const forces = state.taskForces.filter(taskForce => taskForce.side === side && taskForce.submerged === undefined)
  /** What the ships on their way light to each port can load, and what is coming to each home port. */
  const light = new Map<string, number>()
  const coming = new Map<string, number>()
  for (const taskForce of forces) {
    const load = loadAfloat(world, taskForce, kind)
    if (load === 0) continue
    all += load
    const { convoy } = taskForce
    if (convoy && !convoy.back) coming.set(convoy.to, (coming.get(convoy.to) ?? 0) + ((kind === 'oil' ? taskForce.cargo?.oilTons : taskForce.cargo?.suppliesTons) ?? 0))
    if (!convoy?.trade) continue
    busy += load
    if (convoy.back) light.set(convoy.from, (light.get(convoy.from) ?? 0) + load)
  }
  let free = all * practice.tradeShare[kind] - busy

  const homes = landed.map(({ base, record }): Home => ({ base, record, have: stockOf(base, kind) + (coming.get(base.id) ?? 0), room: kind === 'oil' ? roomOf(record).oilTons : suppliesRoom(state, record, base) }))
  const sources = ports
    .flatMap(({ base, record }): Source[] => {
      const output = homeUse(record, kind) > 0 ? 0 : outputOf(record, kind)
      return output > 0 ? [{ base, record, output, load: stockOf(base, kind) - keptBack(state, world, base, kind) }] : []
    })
    .sort((a, b) => b.load / b.output - a.load / a.output || a.base.id.localeCompare(b.base.id))

  const ways = new Map<string, Way | undefined>()
  const wayTo = (from: Port, to: Port): Way | undefined => {
    const key = `${from.base.id}>${to.base.id}`
    if (!ways.has(key)) {
      const way = isShutOff(state, world, side, from.record.position, to.record.position) ? undefined : safestWay(state, world, side, from.record.position, to.record.position, practice.routesByLosses, undefined, REACH_NMI)
      ways.set(key, !way || way.refused || stormOnWay(state, from.record.position, way.route, TRADE_KNOTS) ? undefined : way)
    }
    return ways.get(key)
  }
  const { least, most } = practice.shipsPerSailing
  const sail = (from: Port, way: Way, classId: string, ships: number, name: string, tons: number): TaskForce | undefined => {
    const shipClass = data.classes[classId] as ShipClass
    const wanted = Math.min(practice.escortsMost, Math.ceil(ships / SHIPS_AN_ESCORT))
    // Only ships built for it: the fleet's destroyers are the fleet's.
    const fit = fitShips(state, data, from.base.id, side)
    const escorts = fit.filter(({ ship, type }) => {
      const escort = classOf(data, ship.id)
      return type === 'escort' && escort !== undefined && rangeNmi(escort, ship.fuelTons, Math.min(shipClass.machinery.maxSpeedKnots, escort.machinery.maxSpeedKnots)) >= way.nmi * ESCORT_RANGE
    }).slice(0, wanted).map(each => each.ship)
    escorts.push(...carrierWith(practice, ships, fit))
    const { stores } = from.base
    const taskForce = formTaskForce(state, world, side, from.base.id, escorts, name, { merchants: { [classId]: ships }, ...(kind === 'oil' ? { oilTons: tons } : { suppliesTons: tons }) })
    if (typeof taskForce === 'string') return undefined
    // It takes the ore, not the stores the forces had brought there.
    if (stores !== undefined) from.base.stores = Math.min(stores, from.base.suppliesTons)
    staffTakes(state, taskForce)
    taskForce.route = way.route.map(point => ({ ...point }))
    free -= ships * loadOf(shipClass, kind)
    return taskForce
  }

  for (const source of sources) {
    // Each sailing is one fewer ship lying there, one load less waiting or one port less to go to, so this ends.
    for (;;) {
      const to = homes
        .filter(home => home.have < home.room)
        .map(home => ({ home, off: distanceNmi(source.record.position, home.record.position) }))
        .sort((a, b) => (a.off + NEARER_NMI) * (0.25 + a.home.have / a.home.room) - (b.off + NEARER_NMI) * (0.25 + b.home.have / b.home.room) || a.home.base.id.localeCompare(b.home.base.id))[0]
      if (!to || free <= 0) break
      const near = to.off < NEAR_SEA_NMI
      const lying = pick(world, source.base, kind, near)
      // No more than there will be room for as they come in.
      const load = Math.min(source.load, roomAhead(state, world, to.home.base, kind, to.home.have - stockOf(to.home.base, kind), to.off / TRADE_KNOTS / 24))
      const loads = lying ? Math.floor(load / lying.load + 1 - LOAD_LEAST) : 0
      const ships = lying ? Math.min(lying.count, most, loads, Math.max(1, Math.floor(free / lying.load))) : 0
      if (lying && ships > 0 && (ships >= least || source.load >= source.output * WAITS_DAYS)) {
        const way = wayTo(source, to.home)
        if (!way) break
        const tons = Math.min(load, ships * lying.load)
        const taskForce = sail(source, way, lying.classId, ships, `${short(source.record)} to ${short(to.home.record)}`, tons)
        if (!taskForce) break
        taskForce.convoy = { from: source.base.id, to: to.home.base.id, trade: 'cargo' }
        source.load -= tons
        to.home.have += tons
        continue
      }
      // What waits is more than the ships lying there, in port and coming can take: others come out for it, light.
      const spare = source.load - loadIn(Object.entries(source.base.shipping)) - turningIn(source.base) - (light.get(source.base.id) ?? 0)
      const from = ports
        .filter(port => port !== source && (port.record.home || outputOf(port.record, kind) === 0))
        .flatMap(port => {
          const idle = pick(world, port.base, kind, near)
          return idle ? [{ port, idle, off: distanceNmi(port.record.position, source.record.position) }] : []
        })
        .sort((a, b) => a.off - b.off || a.port.base.id.localeCompare(b.port.base.id))[0]
      if (!from || spare < from.idle.load * LOAD_LEAST) break
      const way = wayTo(from.port, source)
      if (!way) break
      const going = Math.min(from.idle.count, most, Math.floor(spare / from.idle.load + 1 - LOAD_LEAST), Math.max(1, Math.floor(free / from.idle.load)))
      const taskForce = sail(from.port, way, from.idle.classId, going, `Ships for ${short(source.record)}`, 0)
      if (!taskForce) break
      // On its way back, as one that has unloaded is: it goes into the port it loads at.
      taskForce.convoy = { from: source.base.id, to: from.port.base.id, back: true, trade: 'light' }
      light.set(source.base.id, (light.get(source.base.id) ?? 0) + going * from.idle.load)
    }
  }
}

const short = (record: Base): string => record.name.replace(/ \(.*/, '')

/** The merchant ships of one class to take from a port: the smallest for the near seas, the biggest otherwise. */
function pick(world: World, base: BaseState, kind: Kind, near: boolean): { classId: string; count: number; load: number } | undefined {
  let best: { classId: string; count: number; load: number } | undefined
  // Ships based at a forward harbour are the forces'.
  const spare = kind === 'supplies' ? shipsToSpare(world, base) : Infinity
  if (spare <= 0) return undefined
  for (const [classId, count] of Object.entries(base.shipping)) {
    const load = loadOf(world.data.classes[classId], kind)
    if (load > 0 && count > 0 && (!best || (near ? load < best.load : load > best.load))) best = { classId, count: Math.min(count, spare), load }
  }
  return best
}
