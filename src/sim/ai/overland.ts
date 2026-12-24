import { beingTakenOff } from '../land/takeOff.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import { type Road, isOpen, roadBetween, roadsFrom, seesMarch } from '../land/roads.ts'
import { hasWorks } from '../land/ground.ts'
import { daysOnRoad, startMarch } from '../land/march.ts'
import { foughtFor } from '../land/targets.ts'
import { menOf, strengthOf } from '../logistics/supply.ts'
import type { BaseState, March, SimState, Troops, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { PORT_WORTH } from '../war/ending.ts'
import { MEN_FOR_EACH_OVERDUE, believedStrength } from './estimate.ts'
import { type PlanKind, allowed, notePlan } from './plans.ts'
import { DETACH_ABOVE, FEWEST_MEN, LEAD_SECONDS, aims, couldBringBack, keptAt, nameOf } from './theatre.ts'

/**
 * What the staff does by road (`doc/ai.md`, "Overland"): falls back on prepared works, sends men to a fight, follows an
 * enemy it has beaten, marches on the next of its aims, and brings men up behind an army. The same for both sides.
 */

/** Men sent after an army ahead of them, or to a place a beaten enemy has gone to, are to make it up to this share of what holds it: under it they would be beaten as they came. */
const INVEST_ODDS = 0.5
/** A beaten enemy is followed for so long. */
const FOLLOWED_SECONDS = 30 * SECONDS_PER_DAY
/** Formations the plan has for a place an army is marching towards come up behind it from this long before their day. */
const FOLLOW_UP_SECONDS = 45 * SECONDS_PER_DAY
/** One the plan has for somewhere else within this is not marched off the other way. */
const PLANNED_SECONDS = 120 * SECONDS_PER_DAY
/** A garrison marched out is found to have gone after so long, by patrols and from the air: Bataan's withdrawal, ordered on 24 December 1941, was plain on the 30th. */
const FOUND_GONE_SECONDS = 6 * SECONDS_PER_DAY
/** The men who stay at the base behind a march: it feeds those on the road. */
const GUARD_MEN = 500
/** A move by road that would take longer than this goes by sea. */
const ROAD_MOVE_DAYS = 20

const baseOf = (state: SimState, id: string): BaseState | undefined => state.bases.find(each => each.id === id)
const figure = (men: number): string => Math.round(men).toLocaleString('en-GB')
const worth = (world: World, troops: readonly Troops[]): number => strengthOf(world.data, troops)

/** What a side's staff believes holds an enemy base it has a road to: no one, once it has found that they have gone. */
function believedAt(state: SimState, world: World, side: Side, base: BaseState): number {
  if (base.leftEmpty !== undefined && state.time - base.leftEmpty >= FOUND_GONE_SECONDS && menOf(base.garrison) === 0) return 0
  return believedStrength(state, world, side, base.id)
}

/** A side's armies on the way to a base. */
export const boundByRoad = (state: SimState, side: Side, baseId: string): March[] => state.marches.filter(march => march.side === side && march.to === baseId)

/** Whether a side's army is on its way to an enemy's base by road, or came to it so: no landing is made there. */
export function marchingOn(state: SimState, side: Side, base: BaseState): boolean {
  return boundByRoad(state, side, base.id).some(march => !march.beaten) || (base.ashore?.side === side && base.ashore.byRoad !== undefined)
}

/** What a side's staff believes could come at a base of its own by road: the enemy at the bases next to it and on the roads to it, and those ashore there. Those ashore at a base men are being sent to are not counted: they are who the men go to meet. */
export function threatByRoad(state: SimState, world: World, side: Side, base: BaseState, but?: string): number {
  let threat = 0
  for (const road of roadsFrom(world.data, base.id)) {
    const next = road.to === but ? undefined : baseOf(state, road.to)
    if (next && next.side !== side) threat += believedAt(state, world, side, next)
    else if (next?.ashore && next.ashore.side !== side && foughtFor(next)) threat += ashoreAt(state, side, next)
  }
  for (const march of state.marches) if (march.to === base.id && march.side !== side && seesMarch(state, world, side, march)) threat += menOf(march.troops)
  return threat
}

/** What a side's staff believes the enemy ashore at a base of its own is worth. */
function ashoreAt(state: SimState, side: Side, base: BaseState): number {
  const believed = base.ashore && base.ashore.side !== side && foughtFor(base) ? state.estimates[side].ashore[base.id] : undefined
  return believed ? believed.men * believed.quality : 0
}

/**
 * Whether a formation can go from a base for the plan's sake. None does while the enemy is marching on it, or holds a base
 * he has taken that a road leads from (a foot track is no road for an army): it goes when it is beaten, or falls back by
 * the staff's own rule, never on history's day. Against any other enemy next door, what is left must still hold the place.
 */
export function canLeave(state: SimState, world: World, base: BaseState, troops: Troops): boolean {
  const { side } = base
  if (boundByRoad(state, side === 'allies' ? 'japan' : 'allies', base.id).some(march => seesMarch(state, world, side, march))) return false
  for (const road of roadsFrom(world.data, base.id)) {
    const next = baseOf(state, road.to)
    const footTrack = (road.route.track?.nmi ?? 0) >= road.route.nmi
    if (next && !footTrack && ((next.side !== side && next.taken !== undefined) || (next.side === side && ashoreAt(state, side, next) > 0))) return false
  }
  const threat = threatByRoad(state, world, base.side, base)
  return threat <= 0 || worth(world, base.garrison) - worth(world, [troops]) >= threat
}

/** The first road of the shortest way in days by a side's own open roads from one base to another, and the days of all of it. */
export function wayByRoad(state: SimState, world: World, side: Side, from: string, to: string): { road: Road; days: number } | undefined {
  const reached = new Map<string, { road?: Road; days: number }>([[from, { days: 0 }]])
  const done = new Set<string>()
  for (;;) {
    const next = [...reached].filter(([id]) => !done.has(id)).sort((a, b) => a[1].days - b[1].days || a[0].localeCompare(b[0]))[0]
    if (!next) return undefined
    const [at, { road: first, days }] = next
    if (at === to) return first ? { road: first, days } : undefined
    done.add(at)
    for (const road of roadsFrom(world.data, at)) {
      if (!isOpen(state, side, road)) continue
      const all = days + daysOnRoad(state, world, side, at, road)
      if (all < (reached.get(road.to)?.days ?? Infinity)) reached.set(road.to, { road: first ?? road, days: all })
    }
  }
}

/** Sends a formation from one base of the side's to another by road, if the way is short enough, all but a guard where nobody else would be left: whether it went. */
export function moveByRoad(state: SimState, world: World, side: Side, from: BaseState, to: BaseState, unitId: string): boolean {
  const way = wayByRoad(state, world, side, from.id, to.id)
  if (!way || way.days > ROAD_MOVE_DAYS || !allowed(state, side, 'march', to.id, true)) return false
  const name = world.data.groundUnits[unitId]?.name ?? unitId
  return orderMarch(state, world, side, from, way.road, [unitId], 'march', to, `Marching the ${name} from ${nameOf(world, from.id)} to ${nameOf(world, to.id)}, where it is next wanted.`, menOf(from.garrison) > (from.garrison.find(each => each.unitId === unitId)?.men ?? 0) ? 0 : GUARD_MEN)
}

/** Puts formations on a road and the plan on the list. A rear party of the largest stays where so many men are to be left. */
function orderMarch(state: SimState, world: World, side: Side, from: BaseState, road: Road, unitIds: string[] | undefined, kind: PlanKind, base: BaseState, why: string, rear = 0): boolean {
  const march = startMarch(state, world, side, from.id, road.to, unitIds, rear)
  if (typeof march === 'string') return false
  notePlan(state, world, { side, kind, base: base.id, standing: 'ordered', why, marchIds: [march.id] })
  return true
}

/**
 * Where a formation's next move by its side's plan takes it from the base it is at, if that is due within a time from now. Where it was
 * to be before now is behind it, and so is the base it is at, where it came there before its day.
 */
function nextStation(state: SimState, world: World, unitId: string, within: number, from?: string): string | undefined {
  return world.data.groundUnits[unitId]?.stations.find(station => station.base !== from && timeOfDate(station.from) > state.time && timeOfDate(station.from) <= state.time + within)?.base
}

/**
 * Whether the plan has a formation somewhere else soon than at the base it is at, or where it would be sent from there: at
 * the place itself or one a road leads on to from it. On a landing it was never meant for it is weeks away, and has then to
 * hold what it took.
 */
export function wantedElsewhere(state: SimState, world: World, from: BaseState, unitId: string, target: string): boolean {
  const next = nextStation(state, world, unitId, PLANNED_SECONDS, from.id)
  return next !== undefined && !beyond(state, world, from.side, target).has(next)
}

/** The enemy's bases that roads lead on to from an aim, that one among them. */
function beyond(state: SimState, world: World, side: Side, aim: string): Set<string> {
  const chain = new Set([aim])
  for (const at of chain) for (const road of roadsFrom(world.data, at)) if (baseOf(state, road.to)?.side !== side) chain.add(road.to)
  return chain
}

/** What a base counts for, by its port. */
const worthOf = (world: World, base: BaseState): number => PORT_WORTH[world.data.bases[base.id]?.port ?? 'anchorage']

/**
 * What a base is to keep, in men of the first quality, when men are asked of it for another. For one that counts for less
 * it keeps what its own defence wants: enough against all with a road to it, those at the other place among them, who come
 * on if the fight there is lost, and against what he could land on it by sea. It isn't stripped to hold a lesser place.
 */
function guardFor(state: SimState, world: World, side: Side, from: BaseState, other: BaseState): number {
  if (worthOf(world, from) <= worthOf(world, other)) return 0
  return Math.max(threatByRoad(state, world, side, from), couldBringBack(state, world, side, from) / MEN_FOR_EACH_OVERDUE)
}

/** What can march from a base: whole formations but for a rear party, those the plan has for the place or beyond it first, none it has for somewhere else soon, and no more than are wanted. `guard`: what those who stay are to be worth. `due`: those who go whether or not so many are wanted. */
function pick(state: SimState, world: World, base: BaseState, chain: ReadonlySet<string>, wanted: number, guard = 0, due: (each: Troops) => boolean = () => false): { unitIds: string[]; strength: number; rear: number } | undefined {
  const keep = Math.max(Math.ceil(keptAt(state, world, base)), GUARD_MEN)
  const planned = (each: Troops): boolean | undefined => {
    const next = nextStation(state, world, each.unitId, PLANNED_SECONDS, base.id)
    return next === undefined ? undefined : chain.has(next)
  }
  const able = base.garrison.filter(each => planned(each) !== false).sort((a, b) => Number(planned(b) === true) - Number(planned(a) === true) || b.men - a.men || a.unitId.localeCompare(b.unitId))
  const going: Troops[] = []
  for (const each of able) if ((worth(world, going) < wanted || due(each)) && (guard === 0 || worth(world, base.garrison) - worth(world, [...going, each]) >= guard)) going.push(each)
  let left = menOf(base.garrison) - menOf(going)
  // Too few would be left to hold it: the smallest formation stays, or a rear party of the only one.
  let rear = Math.max(0, keep - left)
  // Nor does a whole formation march on a place a party would take, unless the plan has it there or beyond: the rest stay with the army.
  const [only] = going
  if (only && going.length === 1 && planned(only) !== true) {
    const party = (Math.max(wanted, FEWEST_MEN) * only.men) / Math.max(1, worth(world, going))
    if (only.men > party * DETACH_ABOVE) rear = Math.max(rear, Math.floor(only.men - Math.max(FEWEST_MEN, party)))
  }
  left += rear
  const largest = Math.max(0, ...going.map(each => each.men))
  if (going.length === 0 || rear >= largest || menOf(going) - rear < FEWEST_MEN) return undefined
  return { unitIds: going.map(each => each.unitId), strength: (worth(world, going) * (menOf(going) - rear)) / menOf(going), rear }
}

/** The whole garrison of a base with a road to prepared works marches there, when it is not confident against what it believes is at hand. */
function fallBackOnWorks(state: SimState, world: World, side: Side): void {
  for (const base of state.bases) {
    if (base.side !== side || menOf(base.garrison) === 0 || hasWorks(world.data.bases[base.id], side, state.time)) continue
    const road = roadsFrom(world.data, base.id).find(each => hasWorks(world.data.bases[each.to], side, state.time) && isOpen(state, side, each) && !(each.route.crossing && !each.route.crossing.causeway))
    if (!road) continue
    // He is here, or ashore next door, or has taken the place next door.
    const near = [base, ...roadsFrom(world.data, base.id).flatMap(each => baseOf(state, each.to) ?? [])]
    // The strongest of what is there, not the sum: a guess at each of three landings is not an army.
    const faced = Math.max(...near.map(each => (each.side === side ? ashoreAt(state, side, each) : each.taken === undefined ? 0 : believedAt(state, world, side, each))))
    if (faced <= 0) continue
    // It is confident, and stays, at the odds an attack wants turned round (`CONFIDENT` in the design).
    const own = worth(world, base.garrison)
    const to = baseOf(state, road.to) as BaseState
    if (!allowed(state, side, 'fallBack', to.id, own < faced * MEN_FOR_EACH_OVERDUE)) continue
    orderMarch(state, world, side, base, road, undefined, 'fallBack', to, `Falling back from ${nameOf(world, base.id)} on the works at ${nameOf(world, to.id)}. The garrison is worth ${figure(own)} men, against ${figure(faced)} believed at hand.`)
  }
}

/** Men ashore who came by road and are given up go back by it. */
function bringBack(state: SimState, world: World, side: Side): void {
  for (const base of state.bases) {
    const { ashore } = base
    if (ashore?.side !== side || !ashore.takeOff || ashore.byRoad === undefined) continue
    const to = baseOf(state, ashore.byRoad)
    const road = roadBetween(world.data, base.id, ashore.byRoad)
    if (to?.side === side && road) orderMarch(state, world, side, base, road, undefined, 'march', to, `Marching back from ${nameOf(world, base.id)}: the men there are too few and have no supplies.`)
  }
}

/** Men for a base of the side's with the enemy ashore, from those next to it that can spare them. */
function relieve(state: SimState, world: World, side: Side): void {
  for (const base of state.bases) {
    const faced = base.side === side ? ashoreAt(state, side, base) : 0
    if (faced <= 0) continue
    let short = faced * MEN_FOR_EACH_OVERDUE - worth(world, base.garrison) - boundByRoad(state, side, base.id).reduce((sum, march) => sum + worth(world, march.troops), 0)
    for (const road of roadsFrom(world.data, base.id)) {
      const from = baseOf(state, road.to)
      if (short < FEWEST_MEN || !from || from.side !== side || foughtFor(from) || !isOpen(state, side, road)) continue
      const back = roadBetween(world.data, from.id, base.id)
      const going = back && pick(state, world, from, new Set([base.id]), short, guardFor(state, world, side, from, base))
      // What stays has still to hold its own place against whoever has a road to it.
      if (!going || worth(world, from.garrison) - going.strength < threatByRoad(state, world, side, from, base.id) || !allowed(state, side, 'march', base.id, true)) continue
      if (orderMarch(state, world, side, from, back, going.unitIds, 'march', base, `Marching ${figure(going.strength)} men from ${nameOf(world, from.id)} to the fight at ${nameOf(world, base.id)}.`, going.rear)) short -= going.strength
    }
  }
}

/** What the men on their way to a base by sea are worth. */
const bySea = (state: SimState, world: World, side: Side, baseId: string): number =>
  state.taskForces.reduce((sum, each) => sum + (each.side === side && (each.mission?.kind === 'invade' || each.mission?.kind === 'reinforce') && each.mission.base === baseId ? worth(world, each.cargo?.troops ?? []) : 0), 0)

/** The day an army marches from a base on an aim, by the plan: the staff's lead before its day, and the days of the march. */
const leaves = (state: SimState, world: World, side: Side, from: BaseState, road: Road, due: SimTime): SimTime => due - LEAD_SECONDS - daysOnRoad(state, world, side, from.id, road) * SECONDS_PER_DAY

/** Marches on the aims a road leads to from a base the side holds, the soonest due first, and the men brought up behind for them. */
function advance(state: SimState, world: World, side: Side): void {
  const wanted = aims(state, world, side, Infinity)
  // The base each has just been won from a beaten enemy: from there the army goes on at once to the soonest due.
  const goneOnFrom = new Set<string>()
  for (const { base: aim, due } of wanted) {
    const roads = roadsFrom(world.data, aim.id).filter(road => baseOf(state, road.to)?.side === side)
    if (roads.length === 0 || (aim.ashore?.side === side && aim.ashore.takeOff) || beingTakenOff(state, side, aim.id)) continue
    const believed = believedAt(state, world, side, aim)
    const ahead = bySea(state, world, side, aim.id) + (aim.ashore?.side === side ? worth(world, aim.ashore.troops) : 0) + boundByRoad(state, side, aim.id).reduce((sum, march) => sum + worth(world, march.troops), 0)
    const chased = aim.refuge !== undefined && state.time - aim.refuge < FOLLOWED_SECONDS
    let short = Math.max(FEWEST_MEN, believed * MEN_FOR_EACH_OVERDUE) - ahead
    const chain = beyond(state, world, side, aim.id)
    // A formation the plan has for the place or beyond it soon goes with the army on its way there, and doesn't wait behind until it is short.
    const goesWith = (each: Troops): boolean => ahead > 0 && chain.has(nextStation(state, world, each.unitId, FOLLOW_UP_SECONDS) ?? '')
    if (ahead > 0 && short < FEWEST_MEN && !roads.some(road => baseOf(state, road.to)?.garrison.some(goesWith))) continue
    let marching = ahead > 0
    let first: SimTime = Infinity
    const from = roads.flatMap(road => {
      const base = baseOf(state, road.to) as BaseState
      const back = roadBetween(world.data, base.id, aim.id)
      return back ? [{ base, road: back }] : []
    }).sort((a, b) => menOf(b.base.garrison) - menOf(a.base.garrison) || a.base.id.localeCompare(b.base.id))
    // Each does its part towards the odds: what all of them could send together, with those there.
    const could = from.reduce((sum, { base }) => sum + (foughtFor(base) ? 0 : (pick(state, world, base, chain, Infinity, guardFor(state, world, side, base, aim))?.strength ?? 0)), ahead)
    for (const { base, road } of from) {
      if (foughtFor(base) || (short <= 0 && !base.garrison.some(goesWith))) continue
      const beaten = state.marches.some(march => march.beaten && march.side !== side && march.from === base.id)
      const goesOn = beaten && !goneOnFrom.has(base.id)
      const going = pick(state, world, base, chain, goesOn ? Infinity : short, guardFor(state, world, side, base, aim), goesWith)
      if (!going) continue
      const day = leaves(state, world, side, base, road, due)
      first = Math.min(first, day)
      const odds = goesOn ? 0 : marching || chased ? INVEST_ODDS : MEN_FOR_EACH_OVERDUE
      const ready = (goesOn || marching || chased || day <= state.time) && could >= believed * odds
      if (goesOn) goneOnFrom.add(base.id)
      const why = goesOn ? `The enemy has been beaten at ${nameOf(world, base.id)} and is falling back.` : `The enemy there is believed worth ${figure(believed)} men; ${figure(ahead + going.strength)} would be against him.`
      if (!allowed(state, side, 'march', aim.id, ready)) {
        if (ready || day <= state.time) notePlan(state, world, { side, kind: 'march', base: aim.id, standing: ready ? 'held' : 'intended', why: `${ready ? 'Held on your order: the' : 'Waiting for men for the'} march on ${nameOf(world, aim.id)}. ${why}` })
        continue
      }
      if (!orderMarch(state, world, side, base, road, going.unitIds, 'march', aim, `Marching on ${nameOf(world, aim.id)} from ${nameOf(world, base.id)}. ${why}`, going.rear)) continue
      marching = true
      short -= going.strength
    }
    if (short > 0 && (marching || chased || first <= state.time)) bringUp(state, world, side, aim, from.map(each => each.base), chain, short)
  }
}

/** Men from further back, by the side's own roads, to the bases an army marches from, a road at a time. */
function bringUp(state: SimState, world: World, side: Side, aim: BaseState, heads: BaseState[], chain: ReadonlySet<string>, wanted: number): void {
  let short = wanted
  const pocket = new Set<string>(heads.map(each => each.id))
  // Those already coming up count.
  for (const at of pocket) for (const road of roadsFrom(world.data, at)) if (isOpen(state, side, road)) pocket.add(road.to)
  for (const march of state.marches) if (march.side === side && !march.beaten && pocket.has(march.to)) short -= worth(world, march.troops)
  const back = [...pocket].flatMap(id => {
    const base = baseOf(state, id)
    const ways = base && !heads.includes(base) && !foughtFor(base) ? heads.flatMap(head => wayByRoad(state, world, side, id, head.id) ?? []).sort((a, b) => a.days - b.days) : []
    return base && ways[0] ? [{ base, way: ways[0] }] : []
  }).sort((a, b) => a.way.days - b.way.days || a.base.id.localeCompare(b.base.id))
  for (const { base, way } of back) {
    if (short < FEWEST_MEN) return
    const going = pick(state, world, base, chain, short, guardFor(state, world, side, base, aim))
    if (!going || worth(world, base.garrison) - going.strength < threatByRoad(state, world, side, base) || !allowed(state, side, 'march', aim.id, true)) continue
    if (orderMarch(state, world, side, base, way.road, going.unitIds, 'march', aim, `Bringing ${figure(going.strength)} men up from ${nameOf(world, base.id)} for the march on ${nameOf(world, aim.id)}.`, going.rear)) short -= going.strength
  }
}

/**
 * Where a formation overseas is to be shipped to follow an army by road: the nearest port of its side's from which its
 * own roads lead to a base next to the place the plan has it for, or next to those on the way there, with an army marching
 * on one of them. None where the plan has it nowhere of the kind soon.
 */
export function behindTheArmy(state: SimState, world: World, side: Side, unitId: string): BaseState[] {
  const goal = baseOf(state, nextStation(state, world, unitId, FOLLOW_UP_SECONDS) ?? '')
  if (!goal || goal.side === side) return []
  const chain = beyond(state, world, side, goal.id)
  if (![...chain].some(id => { const base = baseOf(state, id); return base !== undefined && marchingOn(state, side, base) })) return []
  const pocket = new Set([...chain].flatMap(id => roadsFrom(world.data, id).map(road => road.to)).filter(id => baseOf(state, id)?.side === side))
  for (const at of pocket) for (const road of roadsFrom(world.data, at)) if (isOpen(state, side, road)) pocket.add(road.to)
  return [...pocket].flatMap(id => baseOf(state, id) ?? []).filter(base => !foughtFor(base))
}

/** Of the bases behind an army that is on its way to where a formation is wanted (`behindTheArmy`), the nearest by road that the army is marching from: where a formation at one further back is to march up to. None if it is at such a base already. */
export function upToTheArmy(state: SimState, world: World, side: Side, from: BaseState, behind: readonly BaseState[], unitId: string): BaseState | undefined {
  const chain = beyond(state, world, side, nextStation(state, world, unitId, FOLLOW_UP_SECONDS) ?? '')
  const faces = (base: BaseState): boolean => roadsFrom(world.data, base.id).some(road => { const next = baseOf(state, road.to); return next !== undefined && chain.has(next.id) && marchingOn(state, side, next) })
  if (faces(from)) return undefined
  return behind.filter(faces).flatMap(base => { const way = wayByRoad(state, world, side, from.id, base.id); return way ? [{ base, days: way.days }] : [] }).sort((a, b) => a.days - b.days || a.base.id.localeCompare(b.base.id))[0]?.base
}

/** Once a day, where the staff moves a side's troops, before its ships are given anything to do. */
export function dayOfOverland(state: SimState, world: World, side: Side): void {
  fallBackOnWorks(state, world, side)
  bringBack(state, world, side)
  relieve(state, world, side)
  advance(state, world, side)
}
