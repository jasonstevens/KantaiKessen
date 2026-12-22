import { fieldsInUse } from '../ai/estimate.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { sideOf, timeOfDate } from '../data/check.ts'
import type { GameData, Navy, ShippingPractice } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, distanceNmi, interpolate } from '../world/geometry.ts'
import type { LandMask } from '../world/landMask.ts'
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
const NO_GO = 0.6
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
    if (base.side !== side && record && record.port !== 'anchorage') dangers.push({ at: { ...record.position }, kind: 'port', size: 0.5, reachNmi: PORT_DANGER_NMI })
  }
  for (const ship of state.ships) {
    if (ship.side !== side || !ship.sunk || state.time - ship.sunk.time > LOSS_MEMORY_SECONDS || (ship.damage?.shellHits ?? 0) > 0) continue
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
  const { dangers } = state.estimates[side]
  const day: Day = days.get(dangers) ?? { prices: new Map(), guesses: new Map(), squares: new Map() }
  days.set(dangers, day)
  return { nodes, straight: nodes.map(a => nodes.map(b => (a === b ? Infinity : distanceNmi(a.at, b.at)))), day, byLosses }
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
  // With nothing to fear on it no way is better.
  if (straightOn.mean === 0) return straightOn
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
  return route ? { route, nmi: lengthOf(from, route), ...along(state, side, from, route, to, byLosses, ownEnd) } : straightOn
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
