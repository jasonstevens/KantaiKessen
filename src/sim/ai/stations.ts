import { WARSHIP_VALUE } from '../combat/submarine.ts'
import { PORTS_OF, holderNavy } from '../data/ports.ts'
import type { ShipType } from '../data/schema.ts'
import { formTaskForce } from '../logistics/convoy.ts'
import { classOf } from '../logistics/fuel.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { type Contest, STATION_FROM_NMI } from './contest.ts'
import { fieldsInUse } from './estimate.ts'
import { DAY_DANGER_NMI } from './risk.ts'
import { fitShips, nameOf, order, outfit, sail, sparing } from './theatre.ts'

/**
 * Where the gunships lie (`doc/ai.md`, "A contested base"): each side's staff keeps cruisers and destroyers at the
 * harbour nearest each base it is fighting for, out of reach of the enemy's aircraft, so they can be there in a night.
 */
const FAR_STATION_NMI = 1300
export const STATION_OIL_TONS = 10_000
const STATION_ODDS = 1
const LEAST_CRUISERS = 2
const LEAST_DESTROYERS = 4
const MOST_CRUISERS = 8
const MOST_DESTROYERS = 12
const DESTROYERS_A_CRUISER = 2
const LEAST_TOGETHER = 3
/** No more of a navy's ships of a type than this share are away from its fleet bases on these moves. */
const STATION_SHARE = 0.6
/** A port gets no more ships than its oil would fill this many times over. */
const TANKS_TWICE = 2
const CRUISERS: ReadonlySet<ShipType> = new Set(['heavyCruiser', 'lightCruiser'])
const GUNS: readonly ShipType[] = ['battlecruiser', 'battleship', 'heavyCruiser', 'lightCruiser']

/** Whether a port is within reach of an enemy field believed in use. */
function underAir(state: SimState, world: World, side: Side, at: Position): boolean {
  return fieldsInUse(state, side).some(({ base }) => distanceNmi(world.data.bases[base.id]?.position ?? at, at) < DAY_DANGER_NMI)
}

/** The side's nearest port for a contested base's gunships: near it, with oil, no enemy ashore and out of his aircraft's reach. */
export function stationFor(state: SimState, world: World, side: Side, baseId: string): BaseState | undefined {
  const at = world.data.bases[baseId]?.position
  if (!at) return undefined
  let best: { base: BaseState; nmi: number } | undefined
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side !== side || !record || record.port === 'anchorage' || base.ashore || base.id === baseId || base.oilTons < STATION_OIL_TONS) continue
    const nmi = distanceNmi(record.position, at)
    if (nmi > FAR_STATION_NMI || (best && nmi >= best.nmi) || underAir(state, world, side, record.position)) continue
    best = { base, nmi }
  }
  return best?.base
}

/** What a station is to have: cruisers worth the heaviest force of gunships the enemy is placed with near the base, and destroyers with them. */
function wantedAt(state: SimState, world: World, side: Side, baseId: string): { cruisers: number; destroyers: number } {
  const at = world.data.bases[baseId]?.position as Position
  let worth = 0
  for (const group of state.estimates[side].groups) {
    if (distanceNmi(group.at, at) > STATION_FROM_NMI) continue
    worth = Math.max(worth, GUNS.reduce((sum, type) => sum + (group.types[type] ?? 0) * WARSHIP_VALUE[type], 0))
  }
  const cruisers = Math.min(MOST_CRUISERS, Math.max(LEAST_CRUISERS, Math.ceil((worth * STATION_ODDS) / WARSHIP_VALUE.heavyCruiser)))
  return { cruisers, destroyers: Math.min(MOST_DESTROYERS, Math.max(LEAST_DESTROYERS, cruisers * DESTROYERS_A_CRUISER)) }
}

/**
 * The ships at a port that are kept for a base being fought for: every other call on the port takes only what is over.
 * Work at the base itself (`forBase`) may take them.
 */
export function keptFor(contests: readonly Contest[], side: Side, portId: string, fit: readonly { ship: ShipState; type: ShipType }[], forBase?: string): Set<ShipState> {
  const kept = new Set<ShipState>()
  let cruisers = 0
  let destroyers = 0
  for (const contest of contests) {
    if (contest.side !== side || contest.station !== portId || !contest.wanted || contest.base === forBase) continue
    cruisers = Math.max(cruisers, contest.wanted.cruisers)
    destroyers = Math.max(destroyers, contest.wanted.destroyers)
  }
  for (const { ship, type } of fit) {
    if (CRUISERS.has(type) && cruisers > 0) {
      cruisers--
      kept.add(ship)
    } else if (type === 'destroyer' && destroyers > 0) {
      destroyers--
      kept.add(ship)
    }
  }
  return kept
}

const tanksOf = (world: World, ships: readonly ShipState[]): number => ships.reduce((sum, ship) => sum + (classOf(world.data, ship.id)?.fuel.tons ?? 0), 0)

/** Once a day, after the contests are renewed: each one's station is chosen and ships are sent to it, one group a day to a port. */
export function dayOfStations(state: SimState, world: World, side: Side): void {
  const data = world.data
  const wanted = new Map<string, { cruisers: number; destroyers: number }>()
  for (const contest of state.contests) {
    if (contest.side !== side) continue
    // Only one that is fought ashore, or that the enemy is seen coming to: a landing yet to be made has its own cover.
    const base = state.bases.find(each => each.id === contest.base)
    const fought = base?.ashore !== undefined || contest.role === 'defend' || contest.repulsed !== undefined
    const station = fought ? stationFor(state, world, side, contest.base) : undefined
    if (!station) {
      delete contest.station
      delete contest.wanted
      continue
    }
    contest.station = station.id
    contest.wanted = wantedAt(state, world, side, contest.base)
    const all = wanted.get(station.id) ?? { cruisers: 0, destroyers: 0 }
    wanted.set(station.id, { cruisers: Math.max(all.cruisers, contest.wanted.cruisers), destroyers: Math.max(all.destroyers, contest.wanted.destroyers) })
  }
  const typeOf = (ship: ShipState): ShipType | undefined => classOf(data, ship.id)?.type
  const index = new Map(state.ships.map(ship => [ship.id, ship]))
  for (const [portId, want] of wanted) {
    const port = state.bases.find(base => base.id === portId)
    const record = data.bases[portId]
    if (!port || !record) continue
    // What lies there or is out from there or bound there.
    const there = state.ships.filter(ship => ship.side === side && !ship.sunk && ship.base === portId)
    for (const taskForce of state.taskForces) {
      const { mission } = taskForce
      if (taskForce.side !== side || !mission || (mission.kind === 'retire' ? mission.base : 'home' in mission ? mission.home : undefined) !== portId) continue
      for (const id of taskForce.shipIds) {
        const ship = index.get(id)
        if (ship && !ship.sunk) there.push(ship)
      }
    }
    let cruisers = want.cruisers - there.filter(ship => CRUISERS.has(typeOf(ship) as ShipType)).length
    let destroyers = want.destroyers - there.filter(ship => typeOf(ship) === 'destroyer').length
    if (cruisers <= 0 && destroyers <= 0) continue
    cruisers = Math.max(0, cruisers)
    // Cruisers sent want a screen for the way, however many lie there.
    destroyers = Math.max(cruisers > 0 ? DESTROYERS_A_CRUISER : 0, destroyers)
    let room = port.oilTons / TANKS_TWICE - tanksOf(world, there)
    const navy = holderNavy(record, state.time)
    const sources = state.bases.flatMap(base => {
      const from = data.bases[base.id]
      return from && base.side === side && base.id !== portId && !base.ashore && !wanted.has(base.id) ? [{ base, nmi: distanceNmi(from.position, record.position) }] : []
    }).sort((a, b) => a.nmi - b.nmi || a.base.id.localeCompare(b.base.id))
    for (const { base, nmi } of sources) {
      const fit = sparing(fitShips(state, data, base.id, side)).filter(({ ship }) => {
        const own = data.ships[ship.id]?.navy
        return own !== undefined && (navy === undefined || PORTS_OF[own].includes(navy))
      })
      const chosen: ShipState[] = []
      const short = { cruisers, destroyers }
      const roomBefore = room
      for (const { ship, type } of [...fit].sort((a, b) => WARSHIP_VALUE[b.type] - WARSHIP_VALUE[a.type])) {
        const tons = classOf(data, ship.id)?.fuel.tons ?? 0
        const wants = CRUISERS.has(type) ? cruisers > 0 : type === 'destroyer' && destroyers > 0
        if (!wants || tons > room || !maySpare(state, world, side, ship, type, chosen)) continue
        chosen.push(ship)
        room -= tons
        if (type === 'destroyer') destroyers--
        else cruisers--
      }
      // Not in ones and twos, but to make up the last of what is wanted.
      if (chosen.length === 0 || (chosen.length < LEAST_TOGETHER && cruisers + destroyers > 0)) {
        cruisers = short.cruisers
        destroyers = short.destroyers
        room = roomBefore
        continue
      }
      const { ships, loading } = outfit(world, base, fit.filter(each => chosen.includes(each.ship) || each.type === 'oiler'), chosen, nmi)
      if (ships.length === 0) continue
      const force = formTaskForce(state, world, side, base.id, ships, `${nameOf(world, portId)} striking force`, loading)
      if (typeof force === 'string') continue
      order(state, world, force, { kind: 'retire', base: portId }, `The staff has sent cruisers and destroyers from ${nameOf(world, base.id)} to ${nameOf(world, portId)}, to be near the fighting.`)
      sail(state, world, force, record.position, base.id, 20)
      break
    }
  }
}

/** Whether one more of a navy's ships of a type may leave its fleet bases. */
function maySpare(state: SimState, world: World, side: Side, ship: ShipState, type: ShipType, going: readonly ShipState[]): boolean {
  const navy = world.data.ships[ship.id]?.navy
  let all = 0
  let away = 0
  for (const each of state.ships) {
    if (each.side !== side || each.sunk || each.laidUp || each.elsewhere || world.data.ships[each.id]?.navy !== navy || classOf(world.data, each.id)?.type !== type) continue
    all++
    if (going.includes(each) || each.base === undefined || world.data.bases[each.base]?.port !== 'fleetBase') away++
  }
  return ship.base === undefined || world.data.bases[ship.base]?.port !== 'fleetBase' || away + 1 <= all * STATION_SHARE
}
