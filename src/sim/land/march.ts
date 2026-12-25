import { menTons } from '../logistics/needs.ts'
import { landingSeen } from '../ai/estimate.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import type { LandRoute } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import { STARVING, addTroops, menOf, strengthOf } from '../logistics/supply.ts'
import type { BaseState, March, SimState, Troops, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { hasWorks } from './ground.ts'
import { capture, putAshore } from './invasion.ts'
import { type Road, crossesTo, isOpen, roadBetween, roadsFrom } from './roads.ts'
import { giveUpMarch, leaveBehind } from './surrender.ts'
import { lose } from './targets.ts'

/**
 * Armies on the road (`doc/simulation/land.md`, "Marching overland"): they set out from a base, march so many miles a
 * day, are fed from the base behind them, and join the garrison they come to or are the enemy ashore there. A garrison
 * that is beaten, or is told to leave, goes the same way and breaks the bridges behind it.
 */

/** Miles a day: on a road, after an enemy who blew it as he went, on a foot track, and by a railway of one's own. */
export const ROAD_NMI_A_DAY = 15
const PURSUIT_NMI_A_DAY = 12
const TRACK_NMI_A_DAY = 7
const RAIL_NMI_A_DAY = 120
/** Each river whose bridges are blown holds the first to follow for so long. */
const RIVER_DAYS = 0.75
/** What an army with nothing to eat makes of its pace. */
const HUNGRY = 0.5
/** The days of supplies an army sets out with, and those it keeps up to from the base behind it. */
const CARRIED_DAYS = 10
const KEEP_DAYS = 3
/** A man eats and shoots this much a day, in tons, as in the fight ashore. */
export const TONS_PER_MAN = 0.004
/** The share of a beaten garrison that does not get away: its wounded and stragglers. */
const LEFT_BEHIND = 0.15
/** The days to gather boats for a crossing against the enemy, and with one's own men already over. */
const CROSSING_DAYS = 5
const FOLLOWING_DAYS = 1
/** Men who can be brought over the water to their own side in a day, with no causeway. */
const BOATS_MEN = 2000

const nameOf = (world: World, id: string): string => (world.data.bases[id]?.name ?? id).replace(/ \(.*/, '')
const figure = (men: number): string => Math.round(men).toLocaleString('en-GB')
const baseOf = (state: SimState, id: string): BaseState | undefined => state.bases.find(each => each.id === id)
export const routeOf = (world: World, march: Pick<March, 'road'>): LandRoute => world.data.landRoutes[march.road] as LandRoute

/** Whether an army comes to water before the base it is going to, or has it to cross to leave the base it was in. */
function waterFor(route: LandRoute, march: Pick<March, 'from' | 'to'>): boolean {
  return route.crossing !== undefined && !route.crossing.causeway && (route.crossing.to === march.to || route.crossing.to === march.from)
}

/** Whether an army pays for a road's blown bridges: every one but the last of those who blew them. */
function blownFor(state: SimState, march: March): boolean {
  const blown = state.roads[march.road]?.blown
  return blown !== undefined && !(march.side === blown.by && march.began <= blown.at)
}

/** Whether a side can use a road's railway: both its ends its own, and the bridges whole. */
const byRail = (state: SimState, route: LandRoute, march: March): boolean => route.rail === true && state.roads[march.road] === undefined && route.between.every(id => baseOf(state, id)?.side === march.side)

/** The miles an army makes in so many days from where it is, the foot track at its own pace. */
export function milesIn(state: SimState, world: World, march: March, days: number): number {
  const route = routeOf(world, march)
  const { track, nmi } = route
  // Where along its way the track lies.
  const [from, to] = !track ? [nmi, nmi] : track.at === undefined ? [0, nmi] : track.at === march.from ? [0, track.nmi] : [nmi - track.nmi, nmi]
  const road = byRail(state, route, march) ? RAIL_NMI_A_DAY : blownFor(state, march) ? PURSUIT_NMI_A_DAY : ROAD_NMI_A_DAY
  const fed = march.suppliesTons > 0 ? 1 : HUNGRY
  let at = march.doneNmi
  let left = days
  while (left > 0 && at < nmi) {
    const onTrack = at >= from && at < to
    const pace = (onTrack ? Math.min(road, TRACK_NMI_A_DAY) : road) * fed
    const end = onTrack ? to : at < from ? from : nmi
    const step = Math.min(left, (end - at) / pace)
    at += step * pace
    left -= step
    if (step <= 0) break
  }
  return at - march.doneNmi
}

/** The days an army has still to go before it is at the end of its road, as things are; and those it is stopped first. */
export function daysLeft(state: SimState, world: World, march: March): number {
  const { nmi } = routeOf(world, march)
  const held = march.atWater === undefined && march.heldUntil !== undefined ? Math.max(0, (march.heldUntil - state.time) / SECONDS_PER_DAY) : 0
  let days = 0
  const on = { ...march }
  while (on.doneNmi < nmi - 1e-6 && days < 400) {
    const day = milesIn(state, world, on, 1)
    if (on.doneNmi + day >= nmi - 1e-6) {
      let [low, high] = [0, 1]
      for (let count = 0; count < 12; count++) {
        const middle = (low + high) / 2
        if (milesIn(state, world, on, middle) >= nmi - on.doneNmi - 1e-6) high = middle
        else low = middle
      }
      return held + days + high
    }
    on.doneNmi += day
    days++
  }
  return held + days
}

/** How long a road would take an army of a side's to march from one end, in days, as it is now; the wait for boats at its end not counted. */
export function daysOnRoad(state: SimState, world: World, side: Side, from: string, road: Road): number {
  const rivers = state.roads[road.id] ? (road.route.rivers ?? 0) * RIVER_DAYS : 0
  return rivers + daysLeft(state, world, { id: 0, side, road: road.id, from, to: road.to, troops: [], suppliesTons: 1, doneNmi: 0, began: state.time })
}

/** Whether a garrison that leaves a base has the enemy to fear on the roads out of it. */
const threatened = (state: SimState, world: World, base: BaseState): boolean => base.ashore !== undefined || roadsFrom(world.data, base.id).some(road => { const end = baseOf(state, road.to); return end !== undefined && (end.side !== base.side || end.ashore !== undefined) })

/** Breaks the bridges of every road out of a base behind the men of a side who leave it, but the one the enemy came by and holds. */
function blow(state: SimState, world: World, base: BaseState, side: Side): void {
  const broken: string[] = []
  for (const road of roadsFrom(world.data, base.id)) {
    if (state.roads[road.id] || base.ashore?.byRoad === road.to) continue
    state.roads[road.id] = { blown: { by: side, at: state.time, from: base.id } }
    if (road.route.rivers) broken.push(nameOf(world, road.to))
  }
  const at = world.data.bases[base.id]?.position
  if (broken.length > 0) tell(state, { side, kind: 'bridgesBlown', baseId: base.id, ...(at && { position: { ...at } }), detail: `on the way to ${broken.join(', ')}` })
}

/** Puts an army on a road, with what supplies it can carry. */
function setOut(state: SimState, side: Side, from: string, road: Road, troops: Troops[], suppliesTons: number): March {
  const march: March = { id: state.nextId++, side, road: road.id, from, to: road.to, troops, suppliesTons, doneNmi: 0, began: state.time }
  // The first to follow men who broke the bridges has them to make good before he is on his way.
  const first = !state.marches.some(each => each.road === road.id && each.side === side && each.to === road.to && blownFor(state, each))
  if (first && blownFor(state, march) && road.route.rivers) march.heldUntil = state.time + road.route.rivers * RIVER_DAYS * SECONDS_PER_DAY
  state.marches.push(march)
  return march
}

/** An army already on the road as the war opens, so many miles from the base it left. */
export function openMarch(state: SimState, world: World, roadId: string, from: string, doneNmi: number, troops: Troops[]): void {
  const base = baseOf(state, from)
  const road = roadsFrom(world.data, from).find(each => each.id === roadId)
  if (base && road) setOut(state, base.side, from, road, troops, menOf(troops) * TONS_PER_MAN * CARRIED_DAYS).doneNmi = doneNmi
}

/**
 * Sends formations of a base's garrison along a road to another, all of them where none is named; or men ashore on an
 * enemy's base back along the road they came by. `rear`: so many of the largest formation stay behind. Returns the army on the road, or why it can't go.
 */
export function startMarch(state: SimState, world: World, side: Side, baseId: string, to: string, unitIds?: readonly string[], rear = 0): March | string {
  const base = baseOf(state, baseId)
  const road = roadBetween(world.data, baseId, to)
  if (!base || !baseOf(state, to)) return 'No such base.'
  if (!road) return 'No road joins those bases.'
  const own = base.side === side
  if (!own && base.ashore?.side !== side) return 'You have no men there.'
  if (!own && base.ashore?.byRoad !== to) return 'Men ashore on the enemy\'s base can only go back by the road they came by.'
  const there = own ? base.garrison : (base.ashore as NonNullable<BaseState['ashore']>).troops
  const units = unitIds === undefined ? [...there] : unitIds.map(id => there.find(each => each.unitId === id))
  if (units.length === 0 || menOf(units.filter(each => each !== undefined)) === 0) return 'There is no one there to march.'
  if (units.some(each => !each)) return 'Those troops are not all at that base.'
  if (new Set(units).size !== units.length) return 'The same troops were named twice.'
  const going = (units as Troops[]).map(each => ({ ...each }))
  const largest = going.toSorted((a, b) => b.men - a.men)[0]
  const behind: Troops[] = largest && rear > 0 && rear < largest.men ? [{ unitId: largest.unitId, men: rear }] : []
  if (largest && behind.length > 0) largest.men -= rear
  const men = menOf(going)
  const share = men / Math.max(1, menOf(there))
  const left = [...there.filter(each => !going.some(gone => gone.unitId === each.unitId)), ...behind]
  if (own) {
    const tons = Math.min(base.suppliesTons, men * TONS_PER_MAN * CARRIED_DAYS)
    base.suppliesTons -= tons
    // What an attack ashore began with is less those taken away from it: they are no loss.
    if (base.defence?.began !== undefined) base.defence.began *= 1 - share
    base.garrison = left
    const march = setOut(state, side, baseId, road, going, tons)
    if (left.length === 0) {
      if (threatened(state, world, base) && baseOf(state, to)?.side === side) blow(state, world, base, side)
      // An enemy already ashore has the place at once.
      if (base.ashore) capture(state, world, base, base.ashore.side, base.ashore.troops)
      else base.leftEmpty = state.time
    }
    return march
  }
  const ashore = base.ashore as NonNullable<BaseState['ashore']>
  const tons = Math.min(ashore.suppliesTons * share, men * TONS_PER_MAN * CARRIED_DAYS)
  ashore.suppliesTons -= tons
  if (ashore.began !== undefined) ashore.began *= 1 - share
  ashore.troops = left
  if (left.length === 0) {
    delete base.ashore
    delete base.defence
  }
  return setOut(state, side, baseId, road, going, tons)
}

/** An order to an army on the road: turn back, halt where it is, or go on. */
export function turnMarch(state: SimState, world: World, side: Side, marchId: number, order: 'back' | 'halt' | 'on'): string | undefined {
  const march = state.marches.find(each => each.id === marchId && each.side === side)
  if (!march) return 'No such army on the road.'
  if (order === 'halt') {
    if (march.halted) return 'It is halted already.'
    march.halted = true
  } else if (order === 'on') {
    if (!march.halted) return 'It is on its way.'
    delete march.halted
  } else turnBack(world, march)
  return undefined
}

function turnBack(world: World, march: March): void {
  const { nmi } = routeOf(world, march)
  Object.assign(march, { from: march.to, to: march.from, doneNmi: Math.max(0, nmi - march.doneNmi) })
  delete march.atWater
  delete march.heldUntil
  delete march.halted
  delete march.ordered
}

/**
 * The road a beaten garrison falls back by, if one is open: to a base with works prepared for its side; or to where the
 * larger part of it is next to be stationed; or to the strongest garrison of its side, and of two alike the nearer.
 * It has no boats to go over water where there is no causeway.
 */
export function wayBack(state: SimState, world: World, base: BaseState): Road | undefined {
  const { data } = world
  const side = base.side
  const open = roadsFrom(data, base.id).filter(road => isOpen(state, side, road) && !(road.route.crossing && !road.route.crossing.causeway))
  const works = open.find(road => hasWorks(data.bases[road.to], side, state.time))
  if (works) return works
  const largest = [...base.garrison].sort((a, b) => b.men - a.men)[0]
  const stations = data.groundUnits[largest?.unitId ?? '']?.stations ?? []
  const here = stations.findLastIndex(each => each.base === base.id)
  const next = open.find(road => road.to === stations[here + 1]?.base)
  if (next) return next
  const worth = (road: Road): number => strengthOf(data, baseOf(state, road.to)?.garrison ?? [])
  return open.sort((a, b) => worth(b) - worth(a) || a.route.nmi - b.route.nmi || a.id.localeCompare(b.id))[0]
}

/** A beaten garrison falls back along an open road and the enemy has its base at once. Returns whether there was a road. */
export function fallBack(state: SimState, world: World, base: BaseState): boolean {
  const road = wayBack(state, world, base)
  const ashore = base.ashore
  if (!road || !ashore) return false
  const side = base.side
  const before = menOf(base.garrison)
  const troops = lose(base.garrison.map(each => ({ ...each })), before * LEFT_BEHIND)
  const lost = leaveBehind(state, world, base.garrison, side, before - menOf(troops))
  const tons = Math.min(base.suppliesTons, menOf(troops) * TONS_PER_MAN * CARRIED_DAYS)
  base.suppliesTons -= tons
  base.garrison = []
  const march = setOut(state, side, base.id, road, troops, tons)
  march.beaten = true
  const refuge = baseOf(state, road.to)
  if (refuge) refuge.refuge = state.time
  blow(state, world, base, side)
  const at = world.data.bases[base.id]?.position
  const told = { kind: 'garrisonFellBack', baseId: base.id, ...(at && { position: { ...at } }) } as const
  capture(state, world, base, ashore.side, ashore.troops)
  tell(state, { side, ...told, detail: `${figure(menOf(troops))} men are falling back on ${nameOf(world, road.to)}; ${figure(before - menOf(troops))} were left behind${lost > 0 ? `, ${figure(lost)} of them taken prisoner` : ''}.` })
  tell(state, { side: ashore.side, ...told, detail: `the garrison is falling back on ${nameOf(world, road.to)}${lost > 0 ? `; ${figure(lost)} prisoners were taken` : ''}.` })
  return true
}

/** Brings an army up to a few days' supplies from the base behind it, if that is still its side's and no enemy is between. */
function draw(state: SimState, side: Side, behind: string, road: string, upTo: number, needTons: number, haveTons: number): number {
  const base = baseOf(state, behind)
  if (base?.side !== side) return 0
  const route = state.marches.some(march => march.road === road && march.side !== side && (march.from === behind ? march.doneNmi < upTo : true))
  if (route) return 0
  const tons = Math.min(base.suppliesTons, Math.max(0, needTons * KEEP_DAYS - haveTons))
  base.suppliesTons -= tons
  return tons
}

/** An army comes to the end of its road. Returns whether it is off it. */
function arrive(state: SimState, world: World, march: March): boolean {
  const base = baseOf(state, march.to)
  const route = routeOf(world, march)
  if (!base) return false
  const at = world.data.bases[base.id]?.position
  const position = at && { position: { ...at } }
  const enemys = base.side !== march.side
  const wet = enemys ? crossesTo(route, base.id) : waterFor(route, march)
  if (wet) {
    const men = menOf(march.troops)
    if (march.atWater === undefined) {
      march.atWater = state.time
      // Boats gathered for one army at the water do for the next.
      const before = state.marches.find(each => each !== march && each.road === march.road && each.to === march.to && each.side === march.side && each.atWater !== undefined)
      const days = before?.heldUntil !== undefined && enemys ? Math.max(0, Math.ceil((before.heldUntil - state.time) / SECONDS_PER_DAY)) : !enemys ? Math.ceil(men / BOATS_MEN) : base.ashore?.side === march.side ? FOLLOWING_DAYS : CROSSING_DAYS
      march.heldUntil = state.time + days * SECONDS_PER_DAY
      if (enemys) {
        tell(state, { side: march.side, kind: 'columnArrived', baseId: base.id, ...position, detail: `${figure(men)} men are at the water, and ${days > 0 ? `will have the boats to cross in ${days} ${days === 1 ? 'day' : 'days'}` : 'have the boats to cross'}.` })
        tell(state, { side: base.side, kind: 'columnArrived', baseId: base.id, ...position, detail: 'the enemy\'s army is at the water.' })
      }
      return false
    }
    // Its side has men over there already: there are boats going across.
    if (enemys && base.ashore?.side === march.side) march.heldUntil = Math.min(march.heldUntil ?? Infinity, march.atWater + FOLLOWING_DAYS * SECONDS_PER_DAY)
    if ((march.heldUntil ?? -Infinity) > state.time || (enemys && !(march.ordered ?? march.waits !== true))) return false
  }
  if (!enemys) {
    addTroops(base.garrison, march.troops)
    base.suppliesTons += march.suppliesTons
    delete base.leftEmpty
    if (march.side === state.human) tell(state, { side: march.side, kind: 'columnArrived', baseId: base.id, ...position, detail: `${figure(menOf(march.troops))} men have marched in from ${nameOf(world, march.from)}.` })
    return true
  }
  if (wet) {
    putAshore(state, world, base, march.side, march.troops, march.suppliesTons)
    if (base.ashore?.side === march.side) base.ashore.byRoad ??= march.from
    tell(state, { side: march.side, kind: 'landingBegun', baseId: base.id, ...position, detail: `${figure(menOf(march.troops))} men have gone over the water from ${nameOf(world, march.from)}.` })
    if (base.side !== march.side) tell(state, { side: base.side, kind: 'landingBegun', alertKind: 'enemyLanding', baseId: base.id, ...position, detail: 'the enemy has crossed the water.' })
    return true
  }
  if (menOf(base.garrison) <= 0) {
    const { suppliesTons } = march
    const troops = base.ashore?.side === march.side ? base.ashore.troops : []
    addTroops(troops, march.troops)
    capture(state, world, base, march.side, troops)
    base.suppliesTons += suppliesTons
    return true
  }
  if (!base.ashore) {
    base.ashore = { side: march.side, troops: [], since: state.time, suppliesTons: 0 }
    landingSeen(state, base, 'ashore')
  }
  // Men who held out in the hills there have an army with them again.
  delete base.ashore.fellBack
  addTroops(base.ashore.troops, march.troops)
  base.ashore.suppliesTons += march.suppliesTons
  base.ashore.byRoad ??= march.from
  base.landedOn = state.time
  tell(state, { side: march.side, kind: 'columnArrived', baseId: base.id, ...position, detail: `${figure(menOf(march.troops))} men have come up by road from ${nameOf(world, march.from)}.` })
  tell(state, { side: base.side, kind: 'columnArrived', baseId: base.id, ...position, detail: `the enemy has come up by road from ${nameOf(world, march.from)}.` })
  return true
}

/** Two armies meet head on: the one worth less turns back, or, falling back already with nowhere to go back to, is done for. */
function meet(state: SimState, world: World, one: March, two: March): void {
  const worth = (march: March): number => strengthOf(world.data, march.troops)
  const weaker = worth(one) < worth(two) || (worth(one) === worth(two) && one.began > two.began) ? one : two
  if (weaker.beaten && baseOf(state, weaker.from)?.side !== weaker.side) giveUpMarch(state, world, weaker, 'It met the enemy on the road with no way back')
  else {
    turnBack(world, weaker)
    const stronger = weaker === one ? two : one
    // It is ahead of the army it met, on the same way.
    weaker.doneNmi = Math.max(weaker.doneNmi, stronger.doneNmi)
  }
}

/** Once a day: every army on the road eats, marches, and comes to where it is going; and men ashore who came by road are fed along it. */
export function dayOfMarches(state: SimState, world: World): void {
  for (const base of state.bases) {
    const { ashore } = base
    const road = ashore?.byRoad === undefined ? undefined : roadBetween(world.data, base.id, ashore.byRoad)
    // Its day's eating comes after, in the fight (`dayOfLand`).
    if (ashore?.byRoad !== undefined && road) ashore.suppliesTons += draw(state, ashore.side, ashore.byRoad, road.id, road.route.nmi, menTons(world.data, ashore.troops, 'battle'), ashore.suppliesTons - menTons(world.data, ashore.troops, 'battle'))
  }
  if (state.marches.length === 0) return
  for (const march of state.marches) {
    const need = menOf(march.troops) * TONS_PER_MAN
    march.suppliesTons += draw(state, march.side, march.from, march.road, march.doneNmi, need, march.suppliesTons - need)
    const short = need > 0 ? 1 - Math.min(1, march.suppliesTons / need) : 0
    march.suppliesTons = Math.max(0, march.suppliesTons - need)
    if (short > 0) march.troops = lose(march.troops, menOf(march.troops) * STARVING * short)
  }
  state.marches = state.marches.filter(march => march.troops.length > 0)
  // Each as far as its pace takes it, but never past an enemy falling back ahead of it, or one of its own that has halted.
  const went = new Map<March, number>()
  for (const march of state.marches) {
    // The war's days are before 1970 and their times below nothing: no wait is its own start, never nought.
    const held: SimTime = march.atWater === undefined ? (march.heldUntil ?? march.began) : march.began
    const days = march.halted ? 0 : Math.max(0, Math.min(1, (state.time - Math.max(held, march.began)) / SECONDS_PER_DAY))
    let to = march.doneNmi + (days > 0 ? milesIn(state, world, march, days) : 0)
    for (const ahead of state.marches) {
      if (ahead.road !== march.road || ahead.to !== march.to || ahead.doneNmi < march.doneNmi || (ahead.doneNmi === march.doneNmi && ahead.id >= march.id) || (ahead.side === march.side && !ahead.halted)) continue
      const there = went.get(ahead) ?? ahead.doneNmi
      if (to < there) continue
      to = there
      // An army that has halted in front of a stronger one is moved on by it.
      if (ahead.side !== march.side && strengthOf(world.data, march.troops) > strengthOf(world.data, ahead.troops)) delete ahead.halted
    }
    went.set(march, Math.max(march.doneNmi, to))
    if (march.atWater === undefined && march.heldUntil !== undefined && march.heldUntil <= state.time) delete march.heldUntil
  }
  const { data } = world
  for (const one of [...state.marches]) {
    for (const two of [...state.marches]) {
      if (one.id >= two.id || one.side === two.side || one.road !== two.road || one.to === two.to) continue
      if (!state.marches.includes(one) || !state.marches.includes(two)) continue
      if ((went.get(one) ?? 0) + (went.get(two) ?? 0) < (data.landRoutes[one.road] as LandRoute).nmi) continue
      // They meet between where each was: the one that goes on is held up a day by it.
      went.set(one, one.doneNmi)
      went.set(two, two.doneNmi)
      meet(state, world, one, two)
      went.set(one, one.doneNmi)
      went.set(two, two.doneNmi)
    }
  }
  for (const march of [...state.marches]) {
    if (!state.marches.includes(march)) continue
    march.doneNmi = went.get(march) ?? march.doneNmi
    const { nmi } = routeOf(world, march)
    if (march.doneNmi < nmi - 1e-6) continue
    march.doneNmi = nmi
    // The road is mended behind an army that has passed the whole of it.
    if (blownFor(state, march)) delete state.roads[march.road]
    if (arrive(state, world, march)) state.marches = state.marches.filter(each => each !== march)
  }
}

/** The armies of a side that stand at a base's water, waiting to cross to it. */
export const atCrossing = (state: SimState, baseId: string, side: Side): March[] => state.marches.filter(march => march.to === baseId && march.side === side && march.atWater !== undefined)
