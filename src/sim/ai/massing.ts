import type { SimTime } from '../core/clock.ts'
import { nextRandom } from '../core/random.ts'
import { sideOf, timeOfDate } from '../data/check.ts'
import type { CarrierPractice, GameData, Navy, ShipType } from '../data/schema.ts'
import { classOf } from '../logistics/fuel.ts'
import type { Loading } from '../logistics/convoy.ts'
import { type Way, safestWay } from '../logistics/routing.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { bearingDegrees, destination, distanceNmi, interpolate, type Position } from '../world/geometry.ts'
import { isLand } from '../world/landMask.ts'
import type { Weighing } from './risk.ts'
import { fitShips, outfit, standOff } from './theatre.ts'

/**
 * How the staff masses its carriers (`doc/ai.md`, "Massing carriers"): so many to a group, each with its own screen,
 * and so many groups to an operation, by its navy's practice on the day (`src/data/carrierPractice/`), what lies fit
 * and what the enemy is believed to have.
 */

const CARRIERS: ReadonlySet<ShipType> = new Set(['escortCarrier', 'fleetCarrier', 'lightCarrier'])
/**
 * A carrier force is given no fewer destroyers than this however few its carriers, where they are to be had, and goes against the
 * enemy with no fewer: a force round one carrier had six or seven in the raids of February 1942 (and one had four, one ten), and
 * six or seven off Guadalcanal in August (`src/data/carrierPractice/unitedStates-1941.json`).
 */
const SCREEN_ONE = 6
/** And makes a passage with no fewer than this. */
const PASSAGE_ONE = 4
/** One group is enough where it is believed worth this many times what it may meet; against more, all that may go do. */
const ENOUGH_ODDS = 2
/** Groups on passage leave with at least this share of their screen; fewer carriers than a group, with all of it. */
const PASSAGE_SCREEN = 0.5
/** A passage longer than this goes by a point off the straight way, up to this share of its length to either side, if that is no more dangerous and not this much longer. */
const VARIED_ABOVE_NMI = 800
const VARIED_SHARE = 0.15
const VARIED_LONGER = 1.15

/** Fewer carriers than a group go no further than this from their port against the enemy (judgement). */
const ALONE_NMI = 1000
/** The water a submarine has torpedoed a heavy ship in reaches this far round, and carriers stand off by so many degrees to keep out of it (judgement). */
const BOAT_NMI = 100
const ASIDE = [45, -45, 90, -90]

const practices = new WeakMap<GameData, Map<Navy, { from: SimTime; practice: CarrierPractice }[]>>()

/** How a navy masses its carriers on a day: its latest entry on or before it. One with none does as the leading navy of its side. */
export function carrierPracticeFor(world: World, navy: Navy, time: SimTime): CarrierPractice {
  let byNavy = practices.get(world.data)
  if (!byNavy) {
    byNavy = new Map()
    for (const practice of Object.values(world.data.carrierPractice)) byNavy.set(practice.navy, [...(byNavy.get(practice.navy) ?? []), { from: timeOfDate(practice.from), practice }])
    for (const list of byNavy.values()) list.sort((a, b) => b.from - a.from)
    practices.set(world.data, byNavy)
  }
  const list = byNavy.get(navy) ?? byNavy.get(sideOf(navy) === 'japan' ? 'japan' : 'unitedStates')
  const found = list?.find(entry => entry.from <= time) ?? list?.at(-1)
  if (!found) throw new Error(`carrierPractice: nothing for ${navy}.`)
  return found.practice
}

/** One group of carriers that could sail from a base, with its screen and its oil. */
export interface CarrierGroup {
  base: BaseState
  nmi: number
  carriers: ShipState[]
  ships: ShipState[]
  loading: Loading
}

/** The destroyers so many carriers of a navy go with. */
export const screenFor = (practice: CarrierPractice, carriers: number, fewest = SCREEN_ONE): number => Math.max(Math.min(fewest, practice.destroyers), Math.ceil((practice.destroyers * Math.min(carriers, practice.group)) / practice.group))

export interface Choice {
  types?: ReadonlySet<ShipType>
  /** No more carriers than this, however many the navy would send. */
  most?: number
  /** Without a screen if there is none: they are to get away. */
  alone?: boolean
  /** Of one navy only. */
  oneNavy?: boolean
  /** To go against the enemy: with too few destroyers for all, the first groups have whole screens and not each its share. */
  whole?: boolean
  /** Ships already spoken for. */
  taken?: ReadonlySet<ShipState>
}

/** The groups the carriers lying fit at a base with aircraft to fly could sail in, to go so far and back: the largest carriers dealt between them, and the port's cruisers and destroyers. */
export function carrierGroups(state: SimState, world: World, side: Side, base: BaseState, flies: ReadonlySet<string>, nmi: number, { types = CARRIERS, most = Infinity, alone = false, oneNavy = false, whole = false, taken }: Choice = {}): CarrierGroup[] {
  const { data } = world
  let fit = fitShips(state, data, base.id, side).filter(each => !taken?.has(each.ship))
  const all = fit.filter(each => types.has(each.type) && flies.has(each.ship.id))
  const navy = all[0] && data.ships[all[0].ship.id]?.navy
  if (navy === undefined) return []
  const practice = carrierPracticeFor(world, navy, state.time)
  const order: readonly ShipType[] = ['fleetCarrier', 'lightCarrier', 'escortCarrier']
  const chosen = all.filter(each => !oneNavy || data.ships[each.ship.id]?.navy === navy)
    .sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type))
    .slice(0, Math.min(most, practice.together))
  const count = Math.ceil(chosen.length / practice.group)
  const parts: ShipState[][] = Array.from({ length: count }, () => [])
  for (const [index, { ship }] of chosen.entries()) parts[index % count]?.push(ship)
  const groups: CarrierGroup[] = []
  // What each takes is gone for the next.
  const left: BaseState = { ...base, shipping: { ...base.shipping } }
  fit = fit.filter(each => !chosen.includes(each))
  for (const [index, carriers] of parts.entries()) {
    const some = (type: ShipType, number: number): ShipState[] => fit.filter(each => each.type === type).slice(0, number).map(each => each.ship)
    // With too few destroyers for all, each has its share of them.
    const wanted = screenFor(practice, carriers.length)
    const destroyers = whole ? wanted : Math.min(wanted, Math.ceil(fit.filter(each => each.type === 'destroyer').length / (count - index)))
    const screen = some('destroyer', destroyers)
    const able = fit.filter(each => each.type !== 'destroyer' || screen.includes(each.ship))
    const { ships, loading } = outfit(world, left, able, [...carriers, ...some('heavyCruiser', 2), ...some('lightCruiser', 1), ...screen], nmi, alone)
    const going = carriers.filter(ship => ships.includes(ship))
    if (going.length === 0) continue
    groups.push({ base, nmi, carriers: going, ships, loading })
    fit = fit.filter(each => !ships.includes(each.ship))
    for (const [classId, used] of Object.entries(loading.merchants ?? {})) left.shipping[classId] = (left.shipping[classId] ?? 0) - used
  }
  return groups
}

/** The carriers of a side with aircraft to fly. */
export function flyingFrom(state: SimState, side: Side): Set<string> {
  return new Set(state.squadrons.flatMap(squadron => (squadron.side === side && 'shipId' in squadron.home && squadron.strength > 0 ? [squadron.home.shipId] : [])))
}

/** How many of an operation's groups go, weighed with the first of them: that one alone where the enemy is believed to have little to meet it, or all where he has more. */
export const groupsWanted = (weighing: Weighing, groups: readonly unknown[], least = 1): number => (weighing.go && (weighing.odds ?? Infinity) >= ENOUGH_ODDS ? Math.min(least, groups.length) : groups.length)

/** Whether groups are fit to make a passage: together and with half a screen or more, or fewer than a group with the whole of theirs. */
export function fitForPassage(state: SimState, world: World, groups: readonly CarrierGroup[]): boolean {
  const first = groups[0]?.carriers[0]
  const navy = first && world.data.ships[first.id]?.navy
  if (navy === undefined) return false
  const practice = carrierPracticeFor(world, navy, state.time)
  const whole = groups.reduce((sum, group) => sum + group.carriers.length, 0) >= practice.group
  return groups.every(group => destroyersIn(world, group) >= (whole ? screenFor(practice, group.carriers.length) * PASSAGE_SCREEN : screenFor(practice, group.carriers.length, PASSAGE_ONE)))
}

const destroyersIn = (world: World, group: CarrierGroup): number => group.ships.filter(ship => classOf(world.data, ship.id)?.type === 'destroyer').length

/**
 * Whether groups are fit to go so far from their port against the enemy: with the screen a passage wants and no fewer than a carrier
 * by herself has, and, further than she is sent, a whole group between them.
 */
export function fitForward(state: SimState, world: World, groups: readonly CarrierGroup[]): boolean {
  const navy = world.data.ships[groups[0]?.carriers[0]?.id ?? '']?.navy
  const fewest = navy ? Math.min(SCREEN_ONE, carrierPracticeFor(world, navy, state.time).destroyers) : 0
  return fitForPassage(state, world, groups) && groups.every(group => destroyersIn(world, group) >= fewest) && (groups.every(group => group.nmi <= ALONE_NMI) || leastOf(state, world, groups) !== undefined)
}

/** How many of some groups, the first first, are a whole group by their navy's practice; undefined where all of them are fewer. */
export function leastOf(state: SimState, world: World, groups: readonly CarrierGroup[]): number | undefined {
  const navy = world.data.ships[groups[0]?.carriers[0]?.id ?? '']?.navy
  if (navy === undefined) return undefined
  const { group: whole } = carrierPracticeFor(world, navy, state.time)
  let carriers = 0
  for (const [index, group] of groups.entries()) {
    carriers += group.carriers.length
    if (carriers >= whole) return index + 1
  }
  return undefined
}

/**
 * Where carriers stand off a base: towards their home, or by so much to either side of that where a submarine has lately torpedoed
 * one of the side's heavy ships there. Undefined where it has everywhere they might stand.
 */
export function standClear(state: SimState, world: World, side: Side, baseId: string, homeId: string, nmi: number): Position | undefined {
  const usual = standOff(world, baseId, homeId, nmi)
  const { torpedoed } = state.estimates[side]
  const clear = (at: Position): boolean => torpedoed.every(each => distanceNmi(each.at, at) > BOAT_NMI)
  if (clear(usual)) return usual
  const at = world.data.bases[baseId]?.position ?? usual
  const bearing = bearingDegrees(at, usual)
  return ASIDE.map(turn => destination(at, (bearing + turn + 360) % 360, nmi)).find(each => clear(each) && !isLand(world.mask, each.lat, each.lon))
}

/** Another way than the usual one to a port, so that no boat can lie in wait on the line between the two: by a point off it, chosen by lot. Undefined where the usual one is to be kept. */
export function anotherWay(state: SimState, world: World, side: Side, from: Position, to: Position): Position[] | undefined {
  const usual = safestWay(state, world, side, from, to)
  if (!usual || usual.nmi < VARIED_ABOVE_NMI) return undefined
  const off = (nextRandom(state.random, state.seed, 'passage') * 2 - 1) * VARIED_SHARE * usual.nmi
  const middle = interpolate(from, to, 0.5)
  const by = destination(middle, (bearingDegrees(middle, to) + (off < 0 ? 270 : 90)) % 360, Math.abs(off))
  if (isLand(world.mask, by.lat, by.lon) || distanceNmi(from, by) < 1) return undefined
  const legs: (Way | undefined)[] = [safestWay(state, world, side, from, by), safestWay(state, world, side, by, to)]
  const [out, on] = legs
  if (!out || !on) return undefined
  const nmi = out.nmi + on.nmi
  const mean = (out.mean * out.nmi + on.mean * on.nmi) / nmi
  return nmi <= usual.nmi * VARIED_LONGER && mean <= usual.mean + 0.01 ? [...out.route, ...on.route] : undefined
}

/** Puts a force on a way. */
export function goBy(taskForce: TaskForce, way: readonly Position[] | undefined): void {
  if (way) taskForce.route = way.map(point => ({ ...point }))
}

