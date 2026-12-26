import { fieldsInUse, portSeen } from '../ai/estimate.ts'
import { gunsKnown } from '../combat/shore.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { sideOf, timeOfDate } from '../data/check.ts'
import type { GameData, Navy, ShippingPractice } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST, chartLon, fromChartLon } from '../world/extent.ts'
import { type Position, bearingDegrees, destination, distanceNmi, interpolate } from '../world/geometry.ts'
import { BLOCKS_PER_DEGREE, BLOCK_COLS, BLOCK_ROWS, LAND_BLOCK, type LandMask, anySea } from '../world/landMask.ts'
import { findRoute } from '../world/pathfinding.ts'

/**
 * The way a side's staff sends its shipping (`doc/simulation/logistics.md`, "Routed by danger"): round what it has cause
 * to fear, by way of its own bases. Made only of what the side knows, gathered once in the staff's day.
 */

/** One cause a side has to fear a stretch of sea. */
export interface Danger {
  at: Position
  kind: 'field' | 'loss' | 'port' | 'submarine'
  size: number
  /** The distance at which it falls to nothing. */
  reachNmi: number
}

const FIELD_DANGER_NMI = 600
const PORT_DANGER_NMI = 300
const LOSS_DANGER_NMI = 150
const LOSS_MEMORY_SECONDS = 60 * SECONDS_PER_DAY
const LOSSES_MOST = 1.5
const SUBMARINE_DANGER_NMI = 100
const SUBMARINE_SECONDS = 14 * SECONDS_PER_DAY
const OWN_AIR_NMI = 300
const OWN_COVER_AIRCRAFT = 12
/** No leg between two turning places is longer than this in a straight line. */
const LEG_NMI = 2500
/** Nor shorter than this: bases in the same waters are the same way, and trying each would use up the rounds. */
const LEG_LEAST_NMI = 200
const DANGER_WEIGHT = 2
/** Danger is asked for this often along a way. */
const SAMPLE_NMI = 100
/** A base turned at is passed this far off. */
const PASS_NMI = 30
/** A chain of legs is looked for again so many times at the most, as more of them are found by sea. */
const ROUNDS = 4
/** A way more than this many times the shortest is not taken for its safety. */
const STRETCH = 1.6
/** Merchant ships are not sent where the enemy's fields alone make the danger so much, but for this near the end of it. */
export const NO_GO = 0.6
const OWN_END_NMI = 300

/** What a side has to fear at sea today, and where its own aircraft keep submarines down. */
export function dangersOf(state: SimState, world: World, side: Side): { covers: Position[]; dangers: Danger[] } {
  const dangers: Danger[] = []
  for (const { base } of fieldsInUse(state, side)) {
    const at = world.data.bases[base.id]?.position
    if (at) dangers.push({ at: { ...at }, kind: 'field', size: 1, reachNmi: FIELD_DANGER_NMI })
  }
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side !== side && record && portSeen(state, world, side, base) !== 'anchorage') dangers.push({ at: { ...record.position }, kind: 'port', size: 0.5, reachNmi: PORT_DANGER_NMI })
  }
  for (const ship of state.ships) {
    if (ship.side !== side || !ship.sunk || state.time - ship.sunk.time > LOSS_MEMORY_SECONDS || (ship.damage?.shellHits ?? 0) > (ship.damage?.ownHits?.shells ?? 0)) continue
    dangers.push({ at: { ...ship.sunk.position }, kind: 'loss', size: 0.3, reachNmi: LOSS_DANGER_NMI })
  }
  for (const contact of state.contacts) {
    if (contact.side !== side || state.time - contact.lastSeen > SUBMARINE_SECONDS || !((contact.estimate.types?.submarine ?? 0) > 0)) continue
    dangers.push({ at: { ...contact.position }, kind: 'submarine', size: 0.2, reachNmi: SUBMARINE_DANGER_NMI })
  }
  const aircraft = new Map<string, number>()
  for (const squadron of state.squadrons) if (squadron.side === side && 'baseId' in squadron.home) aircraft.set(squadron.home.baseId, (aircraft.get(squadron.home.baseId) ?? 0) + squadron.strength)
  const covers = [...aircraft].flatMap(([id, count]) => {
    const at = world.data.bases[id]?.position
    return at && count >= OWN_COVER_AIRCRAFT ? [{ ...at }] : []
  })
  return { covers, dangers }
}

/** Whether a place is nearer than so many miles, cheaply told where it plainly is not. */
const within = (a: Position, b: Position, nmi: number): number | undefined => {
  if (Math.abs(a.lat - b.lat) * 60 > nmi) return undefined
  const off = distanceNmi(a, b)
  return off < nmi ? off : undefined
}

/** How much a side has to fear at a place, and how much of it is the enemy's airfields. */
export function dangerAt(state: SimState, side: Side, at: Position, byLosses = true): { all: number; fields: number } {
  const { covers, dangers } = state.estimates[side]
  let fields = 0
  let ports = 0
  let losses = 0
  let submarines = 0
  for (const danger of dangers) {
    if (danger.kind === 'loss' && !byLosses) continue
    const off = within(danger.at, at, danger.reachNmi)
    if (off === undefined) continue
    const size = danger.size * (1 - off / danger.reachNmi)
    if (danger.kind === 'field') fields += size
    else if (danger.kind === 'port') ports += size
    else if (danger.kind === 'loss') losses += size
    else submarines += size
  }
  const below = Math.min(LOSSES_MOST, losses) + submarines
  const covered = below > 0 && covers.some(cover => within(cover, at, OWN_AIR_NMI) !== undefined)
  return { all: fields + ports + (covered ? below / 2 : below), fields }
}

/** A way by sea, how long it is, and the danger along it. `refused`: not for merchant ships. */
export interface Way {
  route: Position[]
  nmi: number
  mean: number
  peak: number
  refused: boolean
}

interface Leg {
  route: Position[]
  nmi: number
}

/** Ways by sea between two of the data's bases are the same all through a war: found once. */
const legs = new WeakMap<LandMask, Map<string, Leg | null>>()

const lengthOf = (from: Position, route: readonly Position[]): number => {
  let nmi = 0
  let last = from
  for (const point of route) {
    nmi += distanceNmi(last, point)
    last = point
  }
  return nmi
}

function seaLeg(world: World, from: Position, to: Position, key: string | undefined): Leg | null {
  let known = legs.get(world.mask)
  if (!known) legs.set(world.mask, (known = new Map()))
  const found = key !== undefined ? known.get(key) : undefined
  if (found !== undefined) return found
  const route = findRoute(world.mask, from, to)
  const leg = route ? { route, nmi: lengthOf(from, route) } : null
  if (key !== undefined) known.set(key, leg)
  return leg
}

/** The danger along a way: its mean and its peak, and whether the enemy's fields shut it to merchant ships. */
function along(state: SimState, side: Side, from: Position, route: readonly Position[], end: Position, byLosses: boolean, ownEnd: number): { mean: number; peak: number; refused: boolean } {
  let sum = 0
  let samples = 0
  let peak = 0
  let refused = false
  let last = from
  for (const point of route) {
    const nmi = distanceNmi(last, point)
    const steps = Math.max(1, Math.ceil(nmi / SAMPLE_NMI))
    for (let step = 1; step <= steps; step++) {
      const at = interpolate(last, point, step / steps)
      const { all, fields } = dangerAt(state, side, at, byLosses)
      const weight = nmi / steps
      sum += all * weight
      samples += weight
      peak = Math.max(peak, all)
      if (fields >= NO_GO && distanceNmi(at, end) > ownEnd) refused = true
    }
    last = point
  }
  return { mean: samples > 0 ? sum / samples : 0, peak, refused }
}

interface Node {
  id: string
  at: Position
}

interface Priced {
  nmi: number
  mean: number
}

/** What was worked out from one day's picture: the prices of legs, and the danger in each square of the chart. */
interface Day {
  prices: Map<string, Priced | null>
  guesses: Map<string, number>
  squares: Map<number, number>
  /** The waters merchant ships may come to each place through, by its position, and what they were worked out from. */
  approaches: Map<string, ReadonlySet<number> | null>
  waters: Map<number, 'land' | 'open' | 'shut'>
}

/** By the picture they were made from: a new picture each day, and so new prices. */
const days = new WeakMap<Danger[], Day>()

/** What a leg may cost before its way by sea is known: the straight line, with the danger in the squares it crosses. */
function guess(state: SimState, side: Side, day: Day, a: Position, b: Position, nmi: number, byLosses: boolean, weight: number, key: string | undefined): number {
  let mean = key === undefined ? undefined : day.guesses.get(key)
  if (mean === undefined) {
    const steps = Math.max(1, Math.ceil(nmi / SAMPLE_NMI))
    let sum = 0
    for (let step = 1; step <= steps; step++) {
      const at = interpolate(a, b, step / steps)
      const [lat, lon] = [Math.round(at.lat), Math.round(at.lon)]
      const square = ((lat + 90) * 361 + lon + 180) * 2 + (byLosses ? 1 : 0)
      let danger = day.squares.get(square)
      if (danger === undefined) day.squares.set(square, (danger = dangerAt(state, side, { lat, lon }, byLosses).all))
      sum += danger
    }
    mean = sum / steps
    if (key !== undefined) day.guesses.set(key, mean)
  }
  return nmi * (1 + weight * mean)
}

/** The two ends of a voyage and the side's bases a way between them may turn at, with the straight lines between. */
interface Net {
  nodes: Node[]
  straight: number[][]
  day: Day
  byLosses: boolean
}

function netOf(state: SimState, world: World, side: Side, from: Position, to: Position, byLosses: boolean): Net {
  const baseAt = (at: Position): string | undefined => state.bases.find(base => {
    const position = world.data.bases[base.id]?.position
    return position !== undefined && position.lat === at.lat && position.lon === at.lon
  })?.id
  const [fromId, toId] = [baseAt(from), baseAt(to)]
  const nodes: Node[] = [{ id: fromId ?? '<', at: from }, { id: toId ?? '>', at: to }]
  const most = distanceNmi(from, to) * STRETCH
  for (const base of state.bases) {
    const at = world.data.bases[base.id]?.position
    if (at && base.side === side && !base.ashore && base.id !== fromId && base.id !== toId && distanceNmi(from, at) + distanceNmi(at, to) <= most) nodes.push({ id: base.id, at })
  }
  return { nodes, straight: nodes.map(a => nodes.map(b => (a === b ? Infinity : distanceNmi(a.at, b.at)))), day: dayOf(state, side), byLosses }
}

function dayOf(state: SimState, side: Side): Day {
  const { dangers } = state.estimates[side]
  const day: Day = days.get(dangers) ?? { prices: new Map(), guesses: new Map(), squares: new Map(), approaches: new Map(), waters: new Map() }
  days.set(dangers, day)
  return day
}

const isPassing = (a: Node, b: Node): boolean => a.id === '<' || b.id === '>'
const priceKey = (net: Net, a: Node, b: Node): string => `${a.id}>${b.id}${net.byLosses ? '' : '-'}`

/** The cheapest chain of legs through a net, each leg at its price where one is known and at its guess where not. */
function cheapest(state: SimState, side: Side, net: Net, weight: number, known: ReadonlyMap<string, Priced | null>): { chain: number[]; cost: number } | undefined {
  const { nodes, straight } = net
  const best = nodes.map((_, index) => (index === 0 ? 0 : Infinity))
  const before = nodes.map(() => -1)
  const done = nodes.map(() => false)
  for (;;) {
    let here = -1
    for (let index = 0; index < nodes.length; index++) if (!done[index] && (here < 0 || (best[index] as number) < (best[here] as number))) here = index
    if (here < 0 || best[here] === Infinity) return undefined
    if (here === 1) break
    done[here] = true
    for (let next = 1; next < nodes.length; next++) {
      const off = straight[here]?.[next] as number
      if (done[next] || ((off > LEG_NMI || off < LEG_LEAST_NMI) && !(here === 0 && next === 1)) || (best[here] as number) + off >= (best[next] as number)) continue
      const [a, b] = [nodes[here] as Node, nodes[next] as Node]
      const price = known.get(priceKey(net, a, b))
      if (price === null) continue
      const cost = (best[here] as number) + (price ? price.nmi * (1 + weight * price.mean) : guess(state, side, net.day, a.at, b.at, off, net.byLosses, weight, isPassing(a, b) ? undefined : priceKey(net, a, b)))
      if (cost < (best[next] as number)) {
        best[next] = cost
        before[next] = here
      }
    }
  }
  const chain = [1]
  while (chain[0] !== 0) chain.unshift(before[chain[0] as number] as number)
  return { chain, cost: best[1] as number }
}

/** About what the safest way would cost in miles, each dearer for its danger: by straight lines from base to base. For ranking places to sail from. */
export function wayAbout(state: SimState, world: World, side: Side, from: Position, to: Position, byLosses: boolean): number {
  return cheapest(state, side, netOf(state, world, side, from, to, byLosses), DANGER_WEIGHT, new Map())?.cost ?? Infinity
}

/**
 * The safest way from one place to another by way of the side's bases: the chain of legs with the least miles, each mile
 * dearer for its danger. A leg is priced by the straight line until a chain wants it, and then as it is by sea; a
 * chain found dearer by sea than another looks gives way to that, `ROUNDS` times at the most, and the cheapest of
 * those found by sea is taken. Undefined where there is no way, or none of `most` miles.
 */
export function safestWay(state: SimState, world: World, side: Side, from: Position, to: Position, byLosses = true, ownEnd = OWN_END_NMI, most = Infinity): Way | undefined {
  const net = netOf(state, world, side, from, to, byLosses)
  const { nodes, day } = net
  const [first, last] = [nodes[0] as Node, nodes[1] as Node]
  const passing = first.id === '<' || last.id === '>'
  const direct = seaLeg(world, from, to, passing ? undefined : `${first.id}>${last.id}`)
  if (!direct || direct.nmi > most) return undefined
  const straightOn: Way = { ...direct, ...along(state, side, from, direct.route, to, byLosses, ownEnd) }
  const offGuns = (way: Way): Way => {
    const route = clearOfGuns(state, world, side, from, way.route)
    return route === way.route ? way : { ...way, route, nmi: lengthOf(from, route) }
  }
  // With nothing to fear on it no way is better.
  if (straightOn.mean === 0) return offGuns(straightOn)
  // Only what this search has asked for is known to it, so that a war saved and loaded finds the same ways.
  const known = new Map<string, Priced | null>([[priceKey(net, first, last), { nmi: direct.nmi, mean: straightOn.mean }]])
  const passed = new Map<string, Leg | null>()
  const legBetween = (a: Node, b: Node): Leg | null => {
    if (!isPassing(a, b)) return seaLeg(world, a.at, b.at, `${a.id}>${b.id}`)
    const key = `${a.id}>${b.id}`
    let leg = passed.get(key)
    if (leg === undefined) passed.set(key, (leg = seaLeg(world, a.at, b.at, undefined)))
    return leg
  }
  const price = (a: Node, b: Node): void => {
    const key = priceKey(net, a, b)
    let cost = isPassing(a, b) ? undefined : day.prices.get(key)
    if (cost === undefined) {
      const leg = legBetween(a, b)
      cost = leg && { nmi: leg.nmi, mean: along(state, side, a.at, leg.route, to, byLosses, ownEnd).mean }
      if (!isPassing(a, b)) day.prices.set(key, cost)
    }
    known.set(key, cost)
  }
  let best: Leg[] | undefined
  let bestCost = direct.nmi * (1 + DANGER_WEIGHT * straightOn.mean)
  for (let round = 0; round < ROUNDS; round++) {
    const found = cheapest(state, side, net, DANGER_WEIGHT, known)
    if (!found || found.cost >= bestCost) break
    const { chain } = found
    let nmi = 0
    // Its cost, corrected as each leg is found by sea: once it is dearer than the best the rest needn't be.
    let { cost } = found
    for (let index = 1; index < chain.length && cost < bestCost; index++) {
      const [start, next] = [chain[index - 1] as number, chain[index] as number]
      const [a, b] = [nodes[start] as Node, nodes[next] as Node]
      const key = priceKey(net, a, b)
      if (!known.has(key)) {
        cost -= guess(state, side, day, a.at, b.at, net.straight[start]?.[next] as number, byLosses, DANGER_WEIGHT, isPassing(a, b) ? undefined : key)
        price(a, b)
        const leg = known.get(key)
        cost += leg ? leg.nmi * (1 + DANGER_WEIGHT * leg.mean) : Infinity
      }
      nmi += known.get(key)?.nmi ?? Infinity
    }
    if (cost >= bestCost || nmi > direct.nmi * STRETCH) continue
    best = chain.slice(1).map((next, index) => legBetween(nodes[chain[index] as number] as Node, nodes[next] as Node) as Leg)
    bestCost = cost
  }
  const route = best && passingOff(world, from, best)
  return offGuns(route ? { route, nmi: lengthOf(from, route), ...along(state, side, from, route, to, byLosses, ownEnd) } : straightOn)
}

/** Ships pass the enemy's coast guns this far outside their reach, turning no more than so many degrees at a time round them. */
const GUNS_CLEAR_NMI = 3
const TURN_DEGREES = 45

interface Guns {
  at: Position
  nmi: number
}

/** Each side's list of the enemy's coast guns, while it has the second in hand: asked for with every way it looks for. Never saved. */
const batteries = new WeakMap<SimState, { time: SimTime; bySide: Map<Side, Guns[]> }>()

function gunsAgainst(state: SimState, world: World, side: Side): Guns[] {
  let known = batteries.get(state)
  if (known?.time !== state.time) batteries.set(state, (known = { time: state.time, bySide: new Map() }))
  let guns = known.bySide.get(side)
  if (!guns) {
    guns = state.bases.flatMap(base => {
      const record = base.side === side ? undefined : world.data.bases[base.id]
      const nmi = record ? gunsKnown(state, world, base).nmi : 0
      return record && nmi > 0 ? [{ at: record.marker ?? record.position, nmi: nmi + GUNS_CLEAR_NMI }] : []
    })
    known.bySide.set(side, guns)
  }
  return guns
}

/** Where a way first comes within so far of a place and where it is last so near, each with the turning place it is before. Undefined if it never is. */
function crosses(from: Position, route: readonly Position[], { at, nmi }: Guns): { enters: Position; leaves: Position; before: number; after: number } | undefined {
  let found: { enters: Position; leaves: Position; before: number; after: number } | undefined
  let last = from
  for (const [index, point] of route.entries()) {
    const leg = distanceNmi(last, point)
    let off = distanceNmi(last, at)
    // No place on the leg is nearer than its start less its length, so it is looked along in steps of what is sure to be clear.
    for (let gone = 0; gone < leg && off - (leg - gone) < nmi;) {
      gone = Math.min(leg, gone + Math.max(1, Math.abs(off - nmi)))
      const here = interpolate(last, point, gone / leg)
      const now = distanceNmi(here, at)
      if (now < nmi || off < nmi) found = found ? { ...found, leaves: here, after: index } : { enters: interpolate(last, point, Math.max(0, gone - 1) / leg), leaves: here, before: index, after: index }
      off = now
    }
    last = point
  }
  return found
}

/**
 * A way by sea taken round the enemy's coast guns, as far as they are known, but for those that reach either end of it: the shorter way about
 * each that is by sea and clear of them. One with no such way round, as in a strait they cover, is left as it is.
 */
export function clearOfGuns(state: SimState, world: World, side: Side, from: Position, way: Position[]): Position[] {
  const end = way.at(-1)
  if (!end) return way
  let route = way
  for (const guns of gunsAgainst(state, world, side)) {
    if (distanceNmi(from, guns.at) < guns.nmi || distanceNmi(end, guns.at) < guns.nmi) continue
    const crossed = crosses(from, route, guns)
    if (!crossed) continue
    const [first, final] = [bearingDegrees(guns.at, crossed.enters), bearingDegrees(guns.at, crossed.leaves)]
    const right = (final - first + 360) % 360
    let best: Position[] | undefined
    for (const turn of [right, right - 360]) {
      const steps = Math.max(2, Math.ceil(Math.abs(turn) / TURN_DEGREES))
      // The chords between the turning places are nearer than the places.
      const out = guns.nmi / Math.cos((Math.abs(turn) / steps / 2) * (Math.PI / 180))
      const round: Position[] = []
      let last = crossed.enters
      for (let step = 1; step <= steps && last; step++) {
        const next = step === steps ? crossed.leaves : destination(guns.at, first + (turn * step) / steps, out)
        const leg = findRoute(world.mask, last, next)
        if (!leg || lengthOf(last, leg) > guns.nmi * 3) {
          round.length = 0
          break
        }
        round.push(...leg)
        last = next
      }
      if (round.length === 0 || (best && lengthOf(crossed.enters, round) >= lengthOf(crossed.enters, best))) continue
      best = round
    }
    if (best) route = [...route.slice(0, crossed.before), crossed.enters, ...best, ...route.slice(crossed.after)]
  }
  return route
}

/** The approaches to a place are followed over squares of the chart this many a degree across, which is so many blocks. */
const WATERS_PER_DEGREE = 4
const WATER_BLOCKS = 3
const WATER_COLS = (CHART_EAST - CHART_WEST) * WATERS_PER_DEGREE
const WATER_ROWS = (CHART_NORTH - CHART_SOUTH) * WATERS_PER_DEGREE
const WATER_NMI = 15
/** From the middle of such a square no place in it is further off than this. */
const WATER_HALF_NMI = 11
/** Past so many squares the approaches are taken to be open: the ways are looked for one by one. */
const APPROACHES_MOST = 6000

/**
 * Whether every way by sea from one place to another is sure to be `refused`: the enemy's fields shut its approaches off
 * all round. It costs next to nothing beside finding the ways to tell so. It errs only one way: false says nothing.
 */
export function isShutOff(state: SimState, world: World, side: Side, from: Position, to: Position): boolean {
  const day = dayOf(state, side)
  const key = `${to.lat},${to.lon}`
  let near = day.approaches.get(key)
  if (near === undefined) day.approaches.set(key, (near = approachesTo(state, world, side, day, to)))
  if (near === null) return false
  const start = waterAt(from)
  if (near.has(start)) return false
  for (const water of near) if (inOneStride(world, water, start)) return false
  return true
}

const waterAt = (at: Position): number => {
  const col = Math.floor((chartLon(at.lon) - CHART_WEST) * WATERS_PER_DEGREE)
  return Math.floor((CHART_NORTH - at.lat) * WATERS_PER_DEGREE) * WATER_COLS + col
}

const middleOf = (water: number): Position => ({
  lat: CHART_NORTH - (Math.floor(water / WATER_COLS) + 0.5) / WATERS_PER_DEGREE,
  lon: fromChartLon(CHART_WEST + ((water % WATER_COLS) + 0.5) / WATERS_PER_DEGREE),
})

/**
 * Whether a ship might go straight by sea from somewhere in one square to somewhere in another with the danger not asked
 * for between: near enough, and with sea in or beside each square the line between their middles crosses.
 */
function inOneStride(world: World, a: number, b: number): boolean {
  const [ax, ay] = [a % WATER_COLS, Math.floor(a / WATER_COLS)]
  const [bx, by] = [b % WATER_COLS, Math.floor(b / WATER_COLS)]
  if (Math.abs(ay - by) * WATER_NMI > SAMPLE_NMI + 2 * WATER_HALF_NMI || distanceNmi(middleOf(a), middleOf(b)) > SAMPLE_NMI + 2 * WATER_HALF_NMI) return false
  const steps = Math.max(Math.abs(ax - bx), Math.abs(ay - by))
  for (let step = 1; step < steps; step++) {
    const x = Math.round(ax + ((bx - ax) * step) / steps)
    const y = Math.round(ay + ((by - ay) * step) / steps)
    // The line itself lies within a square of the one between the middles.
    if (!anySea(world.mask, (x - 1) * WATER_BLOCKS, (y - 1) * WATER_BLOCKS, (x + 2) * WATER_BLOCKS - 1, (y + 2) * WATER_BLOCKS - 1)) return false
  }
  return joinedNear(world, a).has(b)
}

/** For each mask, the squares joined by sea to each square asked about within one stride of it. */
const joinedWaters = new WeakMap<LandMask, Map<number, ReadonlySet<number>>>()

/** Told by the mask's blocks, so that the two coasts of an isthmus aren't taken for one water. Always the same for a mask, so kept. */
function joinedNear(world: World, water: number): ReadonlySet<number> {
  let all = joinedWaters.get(world.mask)
  if (!all) joinedWaters.set(world.mask, (all = new Map()))
  let joined = all.get(water)
  if (joined) return joined
  const { blocks } = world.mask
  const [left, top] = [(water % WATER_COLS) * WATER_BLOCKS, Math.floor(water / WATER_COLS) * WATER_BLOCKS]
  const down = Math.ceil((SAMPLE_NMI * BLOCKS_PER_DEGREE) / 60) + 1
  const across = Math.ceil(down / Math.max(0.2, Math.cos(((Math.abs(middleOf(water).lat) + 2) * Math.PI) / 180)))
  const [west, east] = [Math.max(0, left - across), Math.min(BLOCK_COLS - 1, left + WATER_BLOCKS - 1 + across)]
  const [north, south] = [Math.max(0, top - down), Math.min(BLOCK_ROWS - 1, top + WATER_BLOCKS - 1 + down)]
  const width = east - west + 1
  const seen = new Uint8Array(width * (south - north + 1))
  const found = new Set<number>()
  const queue: number[] = []
  const visit = (col: number, row: number): void => {
    const place = (row - north) * width + col - west
    if (seen[place] === 1 || blocks[row * BLOCK_COLS + col] === LAND_BLOCK) return
    seen[place] = 1
    queue.push(place)
    found.add(Math.floor(row / WATER_BLOCKS) * WATER_COLS + Math.floor(col / WATER_BLOCKS))
  }
  for (let row = top; row < top + WATER_BLOCKS; row++) for (let col = left; col < left + WATER_BLOCKS; col++) visit(col, row)
  while (queue.length > 0) {
    const place = queue.pop() as number
    const col = (place % width) + west
    const row = Math.floor(place / width) + north
    for (let y = Math.max(north, row - 1); y <= Math.min(south, row + 1); y++) for (let x = Math.max(west, col - 1); x <= Math.min(east, col + 1); x++) visit(x, y)
  }
  joined = found
  all.set(water, joined)
  return joined
}

/**
 * The squares a way to a place that isn't refused may be in when the danger along it is asked for, or null where they
 * are too many to follow. It is asked for every `SAMPLE_NMI` at the most, and wherever the way turns (`along`), so
 * between one asking and the next a way may go straight across water that is shut.
 */
function approachesTo(state: SimState, world: World, side: Side, day: Day, to: Position): ReadonlySet<number> | null {
  const fields = state.estimates[side].dangers.filter(danger => danger.kind === 'field')
  // Without the end's own leave, whether any place in a square may be passed.
  const kindOf = (water: number): 'land' | 'open' | 'shut' => {
    let kind = day.waters.get(water)
    if (kind) return kind
    const col = (water % WATER_COLS) * WATER_BLOCKS
    const row = Math.floor(water / WATER_COLS) * WATER_BLOCKS
    if (!anySea(world.mask, col, row, col + WATER_BLOCKS - 1, row + WATER_BLOCKS - 1)) kind = 'land'
    else {
      const middle = middleOf(water)
      let least = 0
      for (const { at, reachNmi, size } of fields) least += size * Math.max(0, 1 - (distanceNmi(at, middle) + WATER_HALF_NMI) / reachNmi)
      kind = least < NO_GO + 1e-6 ? 'open' : 'shut'
    }
    day.waters.set(water, kind)
    return kind
  }
  const isOpen = (water: number): boolean => kindOf(water) === 'open' || distanceNmi(middleOf(water), to) <= OWN_END_NMI + WATER_HALF_NMI
  const open = new Set([waterAt(to)])
  const down = Math.floor((SAMPLE_NMI + 2 * WATER_HALF_NMI) / WATER_NMI)
  // A set gives back what is added to it as it is gone through.
  for (const water of open) {
    if (open.size > APPROACHES_MOST) return null
    const beside = besideWater(water).filter(next => kindOf(next) !== 'land')
    for (const next of beside) if (isOpen(next)) open.add(next)
    // With open water all round it, whatever is further off is reached from there.
    if (beside.every(isOpen)) continue
    const [col, row] = [water % WATER_COLS, Math.floor(water / WATER_COLS)]
    const across = Math.ceil(down / Math.max(0.2, Math.cos(((Math.abs(middleOf(water).lat) + 2) * Math.PI) / 180)))
    for (let y = Math.max(0, row - down); y <= Math.min(WATER_ROWS - 1, row + down); y++) {
      for (let x = Math.max(0, col - across); x <= Math.min(WATER_COLS - 1, col + across); x++) {
        const next = y * WATER_COLS + x
        if (!open.has(next) && kindOf(next) !== 'land' && isOpen(next) && inOneStride(world, water, next)) open.add(next)
      }
    }
  }
  return open
}

/** The squares touching one, side or corner, on the chart. */
function besideWater(water: number): number[] {
  const col = water % WATER_COLS
  const row = (water - col) / WATER_COLS
  const beside: number[] = []
  for (let y = Math.max(0, row - 1); y <= Math.min(WATER_ROWS - 1, row + 1); y++) {
    for (let x = Math.max(0, col - 1); x <= Math.min(WATER_COLS - 1, col + 1); x++) if (x !== col || y !== row) beside.push(y * WATER_COLS + x)
  }
  return beside
}

/** The way along a chain of legs, each base turned at passed off: from a point on the way to it to a point on the way from it. */
function passingOff(world: World, from: Position, chain: readonly Leg[]): Position[] | undefined {
  const route: Position[] = []
  let last = from
  for (const [index, leg] of chain.entries()) {
    const end = leg.route.at(-1) as Position
    let points: Position[] = leg.route
    // Out from the base before: the way back to it, cut short, turned about.
    if (index > 0) {
      const back = cutShort(end, [...leg.route.slice(0, -1).reverse(), chain[index - 1]?.route.at(-1) as Position], chain[index - 1]?.route.at(-1) as Position)
      const across = findRoute(world.mask, last, back.off)
      if (!across) return undefined
      route.push(...across)
      points = [...back.points.reverse().filter(point => point !== back.off), end]
    }
    if (index === chain.length - 1) {
      route.push(...points)
      break
    }
    const short = cutShort(route.at(-1) ?? from, points, end)
    route.push(...short.points)
    last = short.off
  }
  return route
}

/** A way to a base, stopped the first time it is `PASS_NMI` from it. */
function cutShort(from: Position, route: readonly Position[], base: Position): { points: Position[]; off: Position } {
  const points: Position[] = []
  let last = from
  for (const point of route) {
    if (distanceNmi(point, base) < PASS_NMI) {
      const nmi = distanceNmi(last, point)
      const steps = Math.max(1, Math.ceil(nmi / 5))
      for (let step = 1; step <= steps; step++) {
        const at = interpolate(last, point, step / steps)
        if (distanceNmi(at, base) >= PASS_NMI) continue
        const off = step === 1 ? last : interpolate(last, point, (step - 1) / steps)
        if (off !== last) points.push(off)
        return { points, off }
      }
    }
    points.push(point)
    last = point
  }
  return { points, off: last }
}

/** Sets a force on the shortest way to a place, round the enemy's coast guns. Returns whether there is one. */
export function sailShort(state: SimState, world: World, taskForce: TaskForce, to: Position): boolean {
  const route = findRoute(world.mask, taskForce.position, to)
  if (!route) return false
  taskForce.route = clearOfGuns(state, world, taskForce.side, taskForce.position, route)
  if (taskForce.route[0]) taskForce.heading = bearingDegrees(taskForce.position, taskForce.route[0])
  return true
}

/** Sets a force on the safest way to a place, whatever the danger of it. Returns it, or undefined where there is none. */
export function sailSafely(state: SimState, world: World, taskForce: TaskForce, to: Position, byLosses = true): Way | undefined {
  const way = safestWay(state, world, taskForce.side, taskForce.position, to, byLosses)
  if (way) taskForce.route = way.route.map(point => ({ ...point }))
  return way
}

const practices = new WeakMap<GameData, Map<Navy, { from: SimTime; practice: ShippingPractice }[]>>()

/** How a navy guards its merchant shipping on a day: its latest entry on or before it. */
export function shippingPracticeFor(world: World, navy: Navy, time: SimTime): ShippingPractice {
  let byNavy = practices.get(world.data)
  if (!byNavy) {
    byNavy = new Map()
    for (const practice of Object.values(world.data.shippingPractice)) byNavy.set(practice.navy, [...(byNavy.get(practice.navy) ?? []), { from: timeOfDate(practice.from), practice }])
    for (const list of byNavy.values()) list.sort((a, b) => b.from - a.from)
    practices.set(world.data, byNavy)
  }
  const list = byNavy.get(navy) ?? byNavy.get(sideOf(navy) === 'japan' ? 'japan' : 'unitedStates')
  const found = list?.find(entry => entry.from <= time) ?? list?.at(-1)
  if (!found) throw new Error(`shippingPractice: nothing for ${navy}.`)
  return found.practice
}
