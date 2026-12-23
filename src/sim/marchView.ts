import { SECONDS_PER_DAY, type SimTime } from './core/clock.ts'
import type { LandRoute } from './data/schema.ts'
import { TONS_PER_MAN, daysLeft, daysOnRoad } from './land/march.ts'
import { isCutOff, isOpen, lastShipAt, placeOf, pocketOf, roadsFrom, seesMarch } from './land/roads.ts'
import { menOf } from './logistics/supply.ts'
import type { BaseState, SimState, World } from './state.ts'
import type { Side } from './unit/taskForce.ts'
import { type Position, distanceNmi } from './world/geometry.ts'

/** What a side may see of the roads, the armies on them and how its garrisons stand (`doc/interface.md`, "By land"). */

/** An army on the road: the side's own in full, or an enemy's it has in sight. */
export interface MarchView {
  id: number
  side: Side
  own: boolean
  position: Position
  /** The bases it left and is going to. An enemy's is seen on its road, so the way it is going is plain. */
  from: string
  to: string
  fromName: string
  toName: string
  /** The rest only of the side's own. */
  men?: number
  troops?: { unitId: string; name: string; men: number }[]
  /** Days it can eat with what it carries. */
  suppliesDays?: number
  nmi?: number
  doneNmi?: number
  /** When it will be there, as things are: not while it is halted. */
  arrives?: SimTime
  /** Until when it is stopped by rivers to bridge, or by boats to gather once it is at the water. */
  heldUntil?: SimTime
  atWater?: boolean
  /** Whether the base over the water is the enemy's, so that crossing is an attack. */
  attacks?: boolean
  /** The staff would have it wait at the water for the men coming up behind it. */
  waits?: boolean
  halted?: boolean
  beaten?: boolean
  /** The player's order at a crossing: to go over, to hold, or as the staff thinks best. */
  ordered?: boolean | null
}

/** A road, as the chart draws it. */
export interface RoadView {
  id: string
  /** Its stretches of road and of foot track, short of the water where it ends at a crossing. */
  pieces: { track: boolean; path: Position[] }[]
  /** Where its bridges are blown: at the base they were blown from. */
  blownAt?: Position
}

/** A road out of a base, as its panel lists it. */
export interface BaseRoadView {
  to: string
  name: string
  side: Side
  nmi: number
  /** The days to march it as it is now, rivers to bridge among them, and those to get boats after. */
  days: number
  blown: boolean
  crossing?: 'boats' | 'causeway'
  /** Why no one can march it, if they can't. */
  cannot?: string
}

/** How a garrison stands: each only when there is something to say. */
export interface SiegeView {
  /** Days since a ship of the side's called at any base its roads lead to; `since`: unset where none has since the war opened. */
  cutOff?: { days: number; since?: SimTime }
  waterCut?: SimTime
  noSupplies?: SimTime
}

/** The mark of blown bridges stands this far along the road, clear of the base's own symbol. */
const BLOWN_MARK_NMI = 35
/** A road's line stops this far short of the water it ends at. */
const CROSSING_GAP_NMI = 4

/** The part of a line between two distances along it. */
function between(path: readonly Position[], from: number, to: number): Position[] {
  const part: Position[] = []
  const at = (a: Position, b: Position, share: number): Position => ({ lat: a.lat + (b.lat - a.lat) * share, lon: a.lon + (b.lon - a.lon) * share })
  let done = 0
  for (const [index, b] of path.entries()) {
    const a = path[index - 1]
    if (!a) continue
    const leg = distanceNmi(a, b)
    const [start, end] = [Math.max(from, done), Math.min(to, done + leg)]
    if (end > start) {
      if (part.length === 0) part.push(at(a, b, (start - done) / leg))
      part.push(at(a, b, (end - done) / leg))
    }
    done += leg
  }
  return part
}

const drawn = new WeakMap<LandRoute, RoadView['pieces']>()

/** A road's stretches of road and track, from its data: the same all war. */
function piecesOf(route: LandRoute): RoadView['pieces'] {
  let pieces = drawn.get(route)
  if (!pieces) {
    const long = route.path.reduce((sum, point, index) => sum + (index > 0 ? distanceNmi(route.path[index - 1] as Position, point) : 0), 0)
    const [first] = route.between
    const gap = Math.min(CROSSING_GAP_NMI, long / 3)
    const [start, end] = [route.crossing?.to === first ? gap : 0, route.crossing && route.crossing.to !== first ? long - gap : long]
    const track = route.track ? Math.min(long, (route.track.nmi / route.nmi) * long) : 0
    const [trackFrom, trackTo] = !route.track ? [0, 0] : route.track.at === undefined ? [0, long] : route.track.at === first ? [0, track] : [long - track, long]
    const cuts = [[start, trackFrom, false], [Math.max(start, trackFrom), Math.min(end, trackTo), true], [Math.max(start, trackTo), end, false]] as const
    pieces = cuts.flatMap(([from, to, isTrack]) => (to > from ? [{ track: isTrack, path: between(route.path, from, to) }] : []))
    drawn.set(route, pieces)
  }
  return pieces
}

const short = (world: World, id: string): string => (world.data.bases[id]?.name ?? id).replace(/ \(.*/, '')

export function marchViews(state: SimState, world: World, side: Side): MarchView[] {
  return state.marches.filter(march => seesMarch(state, world, side, march)).map(march => {
    const own = march.side === side
    const men = menOf(march.troops)
    const to = state.bases.find(base => base.id === march.to)
    const needsBoats = march.atWater !== undefined
    return {
      id: march.id, side: march.side, own, position: placeOf(world.data, march), from: march.from, to: march.to, fromName: short(world, march.from), toName: short(world, march.to),
      ...(own && {
        men,
        troops: march.troops.map(each => ({ unitId: each.unitId, name: world.data.groundUnits[each.unitId]?.name ?? each.unitId, men: each.men })),
        suppliesDays: men > 0 ? march.suppliesTons / (men * TONS_PER_MAN) : 0,
        nmi: (world.data.landRoutes[march.road] as LandRoute).nmi,
        doneNmi: march.doneNmi,
        ...(!march.halted && !needsBoats && { arrives: state.time + daysLeft(state, world, march) * SECONDS_PER_DAY }),
        ...(march.heldUntil !== undefined && march.heldUntil > state.time && { heldUntil: march.heldUntil }),
        atWater: needsBoats,
        attacks: to?.side !== side,
        waits: march.waits === true,
        halted: march.halted === true,
        beaten: march.beaten === true,
        ordered: march.ordered ?? null,
      }),
    }
  })
}

export function roadViews(state: SimState, world: World): RoadView[] {
  return Object.keys(world.data.landRoutes).sort().map(id => {
    const route = world.data.landRoutes[id] as LandRoute
    const from = state.roads[id]?.blown.from
    const long = from === undefined ? [] : from === route.between[0] ? route.path : route.path.toReversed()
    const at = between(long, 0, Math.min(BLOWN_MARK_NMI, route.nmi / 3)).at(-1)
    return { id, pieces: piecesOf(route), ...(at && { blownAt: at }) }
  })
}

/** The roads out of a base the side has men at. */
export function baseRoadsView(state: SimState, world: World, side: Side, base: BaseState): BaseRoadView[] {
  const own = base.side === side
  if (!own && base.ashore?.side !== side) return []
  return roadsFrom(world.data, base.id).flatMap(road => {
    const to = state.bases.find(each => each.id === road.to)
    if (!to) return []
    const { crossing } = road.route
    return [{
      to: to.id, name: short(world, to.id), side: to.side, nmi: road.route.nmi,
      days: daysOnRoad(state, world, side, base.id, road),
      blown: state.roads[road.id] !== undefined,
      ...(crossing && { crossing: crossing.causeway && (to.side === side || crossing.to !== to.id) ? 'causeway' as const : 'boats' as const }),
      ...(!own && base.ashore?.byRoad !== to.id && { cannot: 'Men ashore on the enemy\'s base can only go back by the road they came by.' }),
    }]
  })
}

/** How a side's men at a base stand: its garrison, or men of its own holding out inland at one it has lost. */
export function siegeView(state: SimState, world: World, side: Side, base: BaseState): SiegeView | undefined {
  const inland = base.side !== side && base.ashore?.side === side && base.ashore.fellBack === true
  if (!inland && (base.side !== side || menOf(base.garrison) === 0)) return undefined
  // Only where the enemy is at hand is having had no ship a siege: a quiet rear base waits longer than a week for one.
  const near = inland || base.ashore !== undefined || roadsFrom(world.data, base.id).some(road => !isOpen(state, side, road))
  const last = lastShipAt(state, side, inland ? [base.id] : pocketOf(state, world, side, base.id))
  return {
    ...(near && isCutOff(state, world, side, base) && { cutOff: { days: Math.floor((state.time - last) / SECONDS_PER_DAY), ...(last > state.startTime && { since: last }) } }),
    ...(!inland && base.waterCut !== undefined && { waterCut: base.waterCut }),
    ...(!inland && base.noSupplies !== undefined && { noSupplies: base.noSupplies }),
  }
}
