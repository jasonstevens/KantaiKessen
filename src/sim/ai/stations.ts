import { WARSHIP_VALUE } from '../combat/submarine.ts'
import { PORTS_OF, holderNavy, portNow } from '../data/ports.ts'
import type { ShipType } from '../data/schema.ts'
import { foughtFor } from '../land/targets.ts'
import { formTaskForce } from '../logistics/convoy.ts'
import { classOf } from '../logistics/fuel.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { BOMBARD_FROM_NMI, NIGHT_WORK_KNOTS, fieldToShell } from './bombardment.ts'
import { heldFromTheAir } from './carriers.ts'
import { type Contest, STATION_FROM_NMI } from './contest.ts'
import { fieldsInUse, vacated } from './estimate.ts'
import { DAY_DANGER_NMI, riskOrderFor, typesOfShips } from './risk.ts'
import { RUN_SHIPS } from './runs.ts'
import { carrierPracticeFor, flyingFrom, screenFor } from './massing.ts'
import { COVER_FROM_NMI, SCREENED, SCREEN_MOST, SCREEN_WANTED, basesNear, fitShips, nameOf, order, outfit, sail, sparing, weighPassage } from './theatre.ts'

/**
 * Where the gunships lie (`doc/ai.md`, "A contested base"): each side's staff keeps cruisers and destroyers at the
 * harbour nearest each base it is fighting for, out of reach of the enemy's aircraft, so they can be there in a night.
 */
const FAR_STATION_NMI = 1300
export const STATION_OIL_TONS = 10_000
const RUN_REACH_NMI = 600
const RUN_OIL_TONS = 2000
const STATION_ODDS = 1
const HEAVY_OIL_TONS = 30_000
const HEAVIES_TOGETHER = 2
const GATHER_CRUISERS = 4
/** Escort carriers wanted near a landing that waits for cover (a division of them), how far off is near, and how close is too near to it. Judgement. */
const ESCORT_CARRIERS = 4
const ESCORTS_FROM_NMI = 1500
const CLEAR_OF_IT_NMI = 300
const ESCORT_CARRIER_KNOTS = 15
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

/** Whether heavy ships may lie at a port: out of his aircraft's reach, or where the side's own hold the air, as its carriers lie (`carriers.ts`). */
const mayLie = (state: SimState, world: World, side: Side, at: Position): boolean => !underAir(state, world, side, at) || heldFromTheAir(state, world, side, at)

/** The side's nearest port for a contested base's gunships: near it, with oil, no enemy ashore and out of his aircraft's reach. */
export function stationFor(state: SimState, world: World, side: Side, baseId: string): BaseState | undefined {
  const at = world.data.bases[baseId]?.position
  if (!at) return undefined
  let best: { base: BaseState; nmi: number } | undefined
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side !== side || !record || portNow(world.data, base, state.time) === 'anchorage' || foughtFor(base) || base.id === baseId || base.oilTons < STATION_OIL_TONS) continue
    const nmi = distanceNmi(record.position, at)
    if (nmi > FAR_STATION_NMI || (best && nmi >= best.nmi) || underAir(state, world, side, record.position)) continue
    best = { base, nmi }
  }
  return best?.base
}

/** Where a contested base's men and stores are gathered to go in by night: the side's nearest base with oil, no enemy ashore and out of his aircraft's reach; its station where there is none. */
export function stagingFor(state: SimState, world: World, side: Side, baseId: string): BaseState | undefined {
  const at = world.data.bases[baseId]?.position
  if (!at) return undefined
  let best: { base: BaseState; nmi: number } | undefined
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side !== side || !record || foughtFor(base) || base.id === baseId || base.oilTons < RUN_OIL_TONS) continue
    const nmi = distanceNmi(record.position, at)
    if (nmi > RUN_REACH_NMI || (best && nmi >= best.nmi) || underAir(state, world, side, record.position)) continue
    best = { base, nmi }
  }
  return best?.base ?? stationFor(state, world, side, baseId)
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
  let runners = 0
  // Where several are fought from one port its ships serve them all: none is kept from one for another.
  const shared = contests.some(contest => contest.side === side && contest.base === forBase && (contest.station === portId || (contest.runs === true && contest.staging === portId)))
  if (shared) return kept
  for (const contest of contests) {
    if (contest.side !== side || contest.base === forBase) continue
    if (contest.runs && contest.staging === portId) runners = RUN_SHIPS
    if (contest.station !== portId || !contest.wanted) continue
    cruisers = Math.max(cruisers, contest.wanted.cruisers)
    destroyers = Math.max(destroyers, contest.wanted.destroyers)
  }
  destroyers += runners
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

/** Whether ships may go from one port of the side's to another: weighed as any sortie is, for the way there. */
function mayMove(state: SimState, world: World, side: Side, from: BaseState, to: Position, ships: readonly ShipState[], knots: number): boolean {
  const at = world.data.bases[from.id]?.position
  return at !== undefined && weighPassage(state, world, side, at, to, typesOfShips(world, ships), knots, riskOrderFor(state, side, 'striking')).go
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
    const fought = (base !== undefined && foughtFor(base)) || contest.role === 'defend' || contest.repulsed !== undefined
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
  // Destroyers for the runs, over what a station there wants, however many contests they serve.
  const staging = new Set(state.contests.flatMap(contest => (contest.side === side && contest.runs && contest.staging !== undefined ? [contest.staging] : [])))
  for (const id of staging) wanted.set(id, { cruisers: wanted.get(id)?.cruisers ?? 0, destroyers: (wanted.get(id)?.destroyers ?? 0) + RUN_SHIPS })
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
    // A small base the runs sail from is let hold what its oil fills once: they burn little of it.
    let room = port.oilTons / (staging.has(portId) ? 1 : TANKS_TWICE) - tanksOf(world, there)
    const navy = holderNavy(record, state.time)
    const sources = state.bases.flatMap(base => {
      const from = data.bases[base.id]
      return from && base.side === side && base.id !== portId && !foughtFor(base) && !wanted.has(base.id) ? [{ base, nmi: distanceNmi(from.position, record.position) }] : []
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
      if (ships.length === 0 || !mayMove(state, world, side, base, record.position, ships, 20)) {
        cruisers = short.cruisers
        destroyers = short.destroyers
        room = roomBefore
        continue
      }
      const force = formTaskForce(state, world, side, base.id, ships, `${nameOf(world, portId)} striking force`, loading)
      if (typeof force === 'string') continue
      order(state, world, force, { kind: 'retire', base: portId }, `The staff has sent cruisers and destroyers from ${nameOf(world, base.id)} to ${nameOf(world, portId)}, to be near the fighting.`)
      sail(state, world, force, record.position, base.id, 20)
      break
    }
  }
}

/**
 * Fast battleships for a contest: up to two, from the nearest port that has them, to the nearest harbour with oil enough
 * for them that is near enough to shell the enemy's field from in a night.
 */
export function dayOfHeavies(state: SimState, world: World, side: Side): void {
  const data = world.data
  const isFast = ({ ship, type }: { ship: ShipState; type: ShipType }): boolean => (type === 'battlecruiser' || type === 'battleship') && (classOf(data, ship.id)?.machinery.maxSpeedKnots ?? 0) >= NIGHT_WORK_KNOTS
  for (const contest of state.contests) {
    if (contest.side !== side) continue
    delete contest.heavies
    const field = contest.runs ? fieldToShell(state, world, contest) : undefined
    const at = field && data.bases[field.id]?.position
    if (!at) continue
    const near = basesNear(state, world, side, at)
    const port = near.find(({ base, nmi }) => {
      const record = data.bases[base.id]
      return nmi <= BOMBARD_FROM_NMI && record !== undefined && portNow(data, base, state.time) !== 'anchorage' && !foughtFor(base) && base.oilTons >= HEAVY_OIL_TONS && !vacated(state, side, base.id) && !underAir(state, world, side, record.position)
    })
    const record = port && data.bases[port.base.id]
    if (!port || !record) continue
    contest.heavies = port.base.id
    const bound = state.taskForces.some(each => each.side === side && each.mission !== undefined && (each.mission.kind === 'bombard' || (each.mission.kind === 'retire' && each.mission.base === port.base.id)) && each.shipIds.some(id => isFast({ ship: { id } as ShipState, type: classOf(data, id)?.type as ShipType })))
    if (bound || near.some(({ base, nmi }) => nmi <= BOMBARD_FROM_NMI && fitShips(state, data, base.id, side, contest.base).some(isFast))) continue
    const navy = holderNavy(record, state.time)
    for (const { base: from, nmi } of basesNear(state, world, side, record.position)) {
      const fit = sparing(fitShips(state, data, from.id, side))
      const chosen = fit.filter(each => {
        const own = data.ships[each.ship.id]?.navy
        return isFast(each) && own !== undefined && (navy === undefined || PORTS_OF[own].includes(navy))
      }).slice(0, HEAVIES_TOGETHER).map(each => each.ship)
      if (chosen.length === 0) continue
      const { ships, loading } = outfit(world, from, fit, chosen, nmi)
      if (!ships.some(ship => chosen.includes(ship)) || !mayMove(state, world, side, from, record.position, ships, 18)) continue
      const force = formTaskForce(state, world, side, from.id, ships, `${nameOf(world, port.base.id)} battleship force`, loading)
      if (typeof force === 'string') continue
      order(state, world, force, { kind: 'retire', base: port.base.id }, `The staff has sent fast battleships from ${nameOf(world, from.id)} to ${nameOf(world, port.base.id)}, to be near the fighting.`)
      sail(state, world, force, record.position, from.id, 18)
      return
    }
  }
}

/**
 * A landing held for want of ships to cover it: battleships and heavy cruisers are brought up to the port nearest its
 * target that covering forces for it would come from, out of the enemy's aircraft's reach or held from the air, one force
 * at a time to each port. Where no such port has oil for many, one with less gets those its oil would fill twice. No more go
 * than leaves each navy its share at its fleet bases.
 */
export function gatherHeavies(state: SimState, world: World, side: Side, target: BaseState, staging: BaseState): void {
  const data = world.data
  const at = data.bases[target.id]?.position
  const stagingAt = data.bases[staging.id]?.position
  if (!at || !stagingAt) return
  const inReach = (base: BaseState): boolean => distanceNmi(data.bases[base.id]?.position ?? at, stagingAt) <= COVER_FROM_NMI
  const ports = basesNear(state, world, side, at).flatMap(({ base }) => {
    const record = data.bases[base.id]
    return base !== target && inReach(base) && record !== undefined && portNow(data, base, state.time) !== 'anchorage' && !foughtFor(base) && base.oilTons >= STATION_OIL_TONS && !vacated(state, side, base.id) && mayLie(state, world, side, record.position) ? [base] : []
  })
  const port = ports.find(base => base.oilTons >= HEAVY_OIL_TONS) ?? ports[0]
  const record = port && data.bases[port.id]
  if (!port || !record) return
  const isHeavy = (type: ShipType | undefined): boolean => type === 'battlecruiser' || type === 'battleship' || type === 'heavyCruiser'
  if (state.taskForces.some(each => each.side === side && each.mission?.kind === 'retire' && each.mission.base === port.id && each.shipIds.some(id => isHeavy(classOf(data, id)?.type)))) return
  const navy = holderNavy(record, state.time)
  const room = port.oilTons >= HEAVY_OIL_TONS ? Infinity : port.oilTons / TANKS_TWICE - tanksOf(world, state.ships.filter(ship => ship.side === side && !ship.sunk && ship.base === port.id))
  for (const { base: from, nmi } of basesNear(state, world, side, record.position)) {
    if (from === port || inReach(from)) continue
    const fit = sparing(fitShips(state, data, from.id, side))
    const chosen: ShipState[] = []
    for (const { ship, type } of [...fit].sort((a, b) => WARSHIP_VALUE[b.type] - WARSHIP_VALUE[a.type])) {
      const own = data.ships[ship.id]?.navy
      const most = type === 'heavyCruiser' ? GATHER_CRUISERS : HEAVIES_TOGETHER
      if (!isHeavy(type) || own === undefined || (navy !== undefined && !PORTS_OF[own].includes(navy))) continue
      if (chosen.filter(each => (classOf(data, each.id)?.type === 'heavyCruiser') === (type === 'heavyCruiser')).length >= most || tanksOf(world, [...chosen, ship]) > room || !maySpare(state, world, side, ship, type, chosen)) continue
      chosen.push(ship)
    }
    if (chosen.length === 0) continue
    // One way: `outfit` reckons on a passage out and back.
    const { ships, loading } = outfit(world, from, fit, chosen, nmi / 2)
    if (!ships.some(ship => chosen.includes(ship)) || !mayMove(state, world, side, from, record.position, ships, 18)) continue
    const force = formTaskForce(state, world, side, from.id, ships, `${nameOf(world, port.id)} heavy force`, loading)
    if (typeof force === 'string') continue
    order(state, world, force, { kind: 'retire', base: port.id }, `The staff has sent heavy ships from ${nameOf(world, from.id)} to ${nameOf(world, port.id)}, to cover a landing on ${nameOf(world, target.id)}.`)
    sail(state, world, force, record.position, from.id, 18)
    return
  }
}

/**
 * A landing held for want of cover from the air: escort carriers are brought up from the rear to the port nearest its target that carriers
 * would go to it from, out of his aircraft's reach or held from the air, until so many lie by it. They have no other place at the front: `carriers.ts` moves the
 * fleet's.
 */
export function gatherEscortCarriers(state: SimState, world: World, side: Side, target: BaseState): void {
  const { data } = world
  const at = data.bases[target.id]?.position
  if (!at) return
  const flies = flyingFrom(state, side)
  const near = basesNear(state, world, side, at)
  const lying = (base: BaseState): { ship: ShipState; type: ShipType }[] => fitShips(state, data, base.id, side).filter(each => each.type === 'escortCarrier' && flies.has(each.ship.id))
  if (near.reduce((sum, { base, nmi }) => sum + (nmi <= ESCORTS_FROM_NMI ? lying(base).length : 0), 0) >= ESCORT_CARRIERS) return
  const port = near.find(({ base, nmi }) => {
    const record = data.bases[base.id]
    return nmi <= ESCORTS_FROM_NMI && nmi >= CLEAR_OF_IT_NMI && record !== undefined && portNow(data, base, state.time) !== 'anchorage' && !foughtFor(base) && base.oilTons >= STATION_OIL_TONS && !vacated(state, side, base.id) && mayLie(state, world, side, record.position)
  })?.base
  const record = port && data.bases[port.id]
  if (!port || !record) return
  const bound = (ids: readonly string[]): boolean => ids.some(id => classOf(data, id)?.type === 'escortCarrier')
  if (state.taskForces.some(each => each.side === side && each.mission?.kind === 'retire' && each.mission.base === port.id && bound(each.shipIds))) return
  const navy = holderNavy(record, state.time)
  for (const { base: from, nmi } of basesNear(state, world, side, record.position)) {
    // Those already near enough stay where they are.
    if (from === port || near.some(each => each.base === from && each.nmi <= ESCORTS_FROM_NMI)) continue
    const chosen = lying(from).filter(({ ship }) => {
      const own = data.ships[ship.id]?.navy
      return own !== undefined && (navy === undefined || PORTS_OF[own].includes(navy))
    }).slice(0, ESCORT_CARRIERS).map(each => each.ship)
    if (chosen.length === 0) continue
    const { ships, loading } = outfit(world, from, fitShips(state, data, from.id, side), chosen, nmi / 2)
    if (!ships.some(ship => chosen.includes(ship)) || !mayMove(state, world, side, from, record.position, ships, ESCORT_CARRIER_KNOTS)) continue
    const force = formTaskForce(state, world, side, from.id, ships, `${nameOf(world, port.id)} escort carrier force`, loading)
    if (typeof force === 'string') continue
    order(state, world, force, { kind: 'retire', base: port.id }, `The staff has sent escort carriers from ${nameOf(world, from.id)} to ${nameOf(world, port.id)}, to cover a landing on ${nameOf(world, target.id)}.`)
    sail(state, world, force, record.position, from.id, ESCORT_CARRIER_KNOTS)
    return
  }
}

/** Destroyers are sent to heavy ships that have less than this share of the screen they want, no more to a port in one force than this, by no more forces of a side's in a day. */
const SCREEN_SHORT = 0.5
const SCREEN_SENT = 8
const SCREENS_A_DAY = 2
/** A port keeps these besides what its own heavy ships want, and no more than this share of what is over leaves it at once: there are convoys to guard and runs to make. */
const SCREEN_KEEPS = 2
const SCREEN_SPARED = 0.5
const CARRIERS: ReadonlySet<ShipType> = new Set(['escortCarrier', 'fleetCarrier', 'lightCarrier'])

/** The destroyers the heavy ships of a navy lying fit at a port want to go to sea with: as its carriers' groups have them, and so many for each of the others. */
function screenWanted(state: SimState, world: World, fit: readonly { ship: ShipState; type: ShipType }[]): number {
  const carriers = fit.filter(each => CARRIERS.has(each.type))
  const others = Math.min(SCREEN_MOST, (fit.filter(each => SCREENED.has(each.type)).length - carriers.length) * SCREEN_WANTED)
  const navy = carriers[0] && world.data.ships[carriers[0].ship.id]?.navy
  if (navy === undefined) return others
  const practice = carrierPracticeFor(world, navy, state.time)
  const together = Math.min(carriers.length, practice.together)
  const over = together % practice.group
  return others + Math.floor(together / practice.group) * practice.destroyers + (over > 0 ? screenFor(practice, over) : 0)
}

/**
 * Destroyers for heavy ships that lie in port for want of a screen (`doc/ai.md`, "A screen for every heavy ship"): sent to
 * them, those with none first, from the nearest ports with some to spare. None sail without (`outfit`), so a battleship
 * or a carrier alone in a port would lie there for the rest of the war.
 */
export function dayOfScreens(state: SimState, world: World, side: Side): void {
  const { data } = world
  const ports = state.bases.flatMap(base => {
    const record = data.bases[base.id]
    if (base.side !== side || !record || foughtFor(base)) return []
    const all = fitShips(state, data, base.id, side)
    const destroyers = all.filter(each => each.type === 'destroyer')
    const wants = screenWanted(state, world, all)
    return wants > 0 || destroyers.length > 0 ? [{ base, record, all, destroyers, wants }] : []
  })
  const short = ports.filter(port => port.wants > 0 && port.destroyers.length < port.wants * SCREEN_SHORT)
    .sort((a, b) => a.destroyers.length / a.wants - b.destroyers.length / b.wants || b.wants - a.wants || a.base.id.localeCompare(b.base.id))
  const taken = new Set<string>()
  let sent = 0
  for (const port of short) {
    if (sent >= SCREENS_A_DAY) return
    // Those on their way there are waited for.
    if (state.taskForces.some(each => each.side === side && each.mission?.kind === 'retire' && each.mission.base === port.base.id && each.shipIds.some(id => classOf(data, id)?.type === 'destroyer'))) continue
    const navy = holderNavy(port.record, state.time)
    const sources = ports.filter(each => each !== port && !taken.has(each.base.id)).map(each => ({ ...each, nmi: distanceNmi(each.record.position, port.record.position) })).sort((a, b) => a.nmi - b.nmi || a.base.id.localeCompare(b.base.id))
    for (const from of sources) {
      const over = from.destroyers.length - from.wants - SCREEN_KEEPS
      const most = Math.min(SCREEN_SENT, port.wants - port.destroyers.length, Math.ceil(over * SCREEN_SPARED))
      if (most <= 0) continue
      const chosen: ShipState[] = []
      for (const { ship, type } of from.destroyers) {
        const own = data.ships[ship.id]?.navy
        if (chosen.length >= most || own === undefined || (navy !== undefined && !PORTS_OF[own].includes(navy)) || !maySpare(state, world, side, ship, type, chosen)) continue
        chosen.push(ship)
      }
      if (chosen.length === 0) continue
      const { ships, loading } = outfit(world, from.base, from.all.filter(each => each.type === 'oiler' || chosen.includes(each.ship)), chosen, from.nmi / 2)
      if (!ships.some(ship => chosen.includes(ship)) || !mayMove(state, world, side, from.base, port.record.position, ships, 18)) continue
      const force = formTaskForce(state, world, side, from.base.id, ships, `${nameOf(world, port.base.id)} screen`, loading)
      if (typeof force === 'string') continue
      order(state, world, force, { kind: 'retire', base: port.base.id }, `The staff has sent destroyers from ${nameOf(world, from.base.id)} to ${nameOf(world, port.base.id)}, to screen the heavy ships there.`)
      sail(state, world, force, port.record.position, from.base.id, 18)
      taken.add(from.base.id)
      sent++
      break
    }
  }
}

/** An oiler goes with so many escorts, where there are any, at this speed. */
const OILER_ESCORTS = 2
const OILER_KNOTS = 14
const FAST_CARRIERS: ReadonlySet<ShipType> = new Set(['fleetCarrier', 'lightCarrier'])

/**
 * An oiler for each group of fast carriers a port can send, up to what its navy sends together (`doc/ai.md`, "The fleet's
 * oilers"): one a day, from the nearest port with some it has no carriers for. Without one their destroyers can't go far out
 * and back, so the carriers don't either (`outfit`).
 */
export function dayOfOilers(state: SimState, world: World, side: Side): void {
  const { data } = world
  const ports = state.bases.flatMap(base => {
    const record = data.bases[base.id]
    if (base.side !== side || !record || foughtFor(base)) return []
    const all = fitShips(state, data, base.id, side)
    const carriers = all.filter(each => FAST_CARRIERS.has(each.type))
    const navy = carriers[0] && data.ships[carriers[0].ship.id]?.navy
    const practice = navy && carrierPracticeFor(world, navy, state.time)
    const wants = practice ? Math.ceil(Math.min(carriers.length, practice.together) / practice.group) : 0
    const oilers = all.filter(each => each.type === 'oiler')
    return wants > 0 || oilers.length > 0 ? [{ base, record, all, oilers, wants }] : []
  })
  const typeOf = new Map(state.ships.map(ship => [ship.id, classOf(data, ship.id)?.type]))
  /** Those that lie there fit for sea, belong there and are out, or are on their way, and the tankers in port. */
  const has = (id: string): number => state.ships.filter(ship => ship.side === side && !ship.sunk && !ship.laidUp && ship.base === id && typeOf.get(ship.id) === 'oiler').length
    + state.taskForces.filter(each => each.side === side && each.mission && (each.mission.kind === 'retire' ? each.mission.base : 'home' in each.mission ? each.mission.home : undefined) === id).reduce((sum, each) => sum + each.shipIds.filter(ship => typeOf.get(ship) === 'oiler').length, 0)
    + Object.entries(state.bases.find(each => each.id === id)?.shipping ?? {}).reduce((sum, [classId, count]) => sum + (data.classes[classId]?.type === 'oiler' ? count : 0), 0)
  const short = ports.filter(port => port.wants > 0).map(port => ({ ...port, lacks: port.wants - has(port.base.id) })).filter(port => port.lacks > 0)
    .sort((a, b) => b.lacks - a.lacks || a.base.id.localeCompare(b.base.id))
  for (const port of short) {
    const navy = holderNavy(port.record, state.time)
    const sources = ports.filter(each => each !== port && each.oilers.length > each.wants).map(each => ({ ...each, nmi: distanceNmi(each.record.position, port.record.position) })).sort((a, b) => a.nmi - b.nmi || a.base.id.localeCompare(b.base.id))
    for (const from of sources) {
      const oiler = from.oilers.find(({ ship }) => {
        const own = data.ships[ship.id]?.navy
        return own !== undefined && (navy === undefined || PORTS_OF[own].includes(navy))
      })
      if (!oiler) continue
      const ships = [oiler.ship, ...from.all.filter(each => each.type === 'escort').slice(0, OILER_ESCORTS).map(each => each.ship)]
      if (!mayMove(state, world, side, from.base, port.record.position, ships, OILER_KNOTS)) continue
      const force = formTaskForce(state, world, side, from.base.id, ships, `${nameOf(world, port.base.id)} oiler`)
      if (typeof force === 'string') continue
      order(state, world, force, { kind: 'retire', base: port.base.id }, `The staff has sent an oiler from ${nameOf(world, from.base.id)} to ${nameOf(world, port.base.id)}, for the carriers there.`)
      sail(state, world, force, port.record.position, from.base.id, OILER_KNOTS)
      return
    }
  }
}

/** Whether one more of a navy's ships of a type may leave its fleet bases. */
function maySpare(state: SimState, world: World, side: Side, ship: ShipState, type: ShipType, going: readonly ShipState[]): boolean {
  const navy = world.data.ships[ship.id]?.navy
  const fleetBases = new Set(state.bases.flatMap(base => (portNow(world.data, base, state.time) === 'fleetBase' ? [base.id] : [])))
  let all = 0
  let away = 0
  for (const each of state.ships) {
    if (each.side !== side || each.sunk || each.laidUp || each.elsewhere || world.data.ships[each.id]?.navy !== navy || classOf(world.data, each.id)?.type !== type) continue
    all++
    if (going.includes(each) || each.base === undefined || !fleetBases.has(each.base)) away++
  }
  return ship.base === undefined || !fleetBases.has(ship.base) || away + 1 <= all * STATION_SHARE
}
