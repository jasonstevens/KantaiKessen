import type { AircraftRole } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { classOf } from '../logistics/fuel.ts'
import { type FlightPlan, armSeconds, planFlight } from './flights.ts'
import { practiceFor } from './practice.ts'
import { type Held, LOOSE_SECONDS, loadFor, readyWith, takeHeld } from './readiness.ts'
import { type HomeInfo, flightCount, homeInfo, homeKey, squadronOf } from './squadrons.ts'
import { TORPEDO_SECONDS, type TorpedoesFor, armAshore, holdsTorpedoes } from './torpedoStock.ts'
import type { Flight, FlightPart, Load } from './types.ts'
import { deckload } from './wind.ts'

/**
 * How a strike is made up (`doc/simulation/air.md`, "Deckloads and waves"): a carrier sends it a deckload at a time,
 * and by her navy's practice its deckloads go off each alone, together, or with the other carriers' of her force.
 */

/** `torpedoes`: which of a field's aircraft that can carry them take what torpedoes it has (`armsFor`): none if left out. */
type StrikePlan = FlightPlan & { mission: 'baseAttack' | 'strike'; torpedoes?: TorpedoesFor }

/** Whether a part goes as escort: fighters, but those to be flown into ships. */
const escorts = (part: Kind): boolean => part.role === 'fighter' && !part.special

/** A squadron's aircraft and what they do. */
type Kind = FlightPart & { role: AircraftRole }

/**
 * A strike's aircraft cut into deckloads: its fighters shared evenly, the odd ones to the last, and each load filled
 * with bombers a squadron at a time, dive bombers first ("The order of launching was... dive bombers; torpedo
 * planes...", Midway) or, with `torpedoFirst`, torpedo planes.
 */
export function cutDeckloads(parts: readonly Kind[], most: number, torpedoFirst = false): FlightPart[][] {
  const total = (list: readonly Kind[]): number => list.reduce((sum, part) => sum + part.count, 0)
  const fighters = parts.filter(escorts).map(part => ({ ...part }))
  const first = (part: Kind): number => ((part.role === 'diveBomber') === torpedoFirst ? 1 : 0)
  const bombers = parts.filter(part => !escorts(part)).map(part => ({ ...part })).toSorted((a, b) => first(a) - first(b))
  const loads = Math.max(1, Math.ceil((total(fighters) + total(bombers)) / Math.max(1, most)))
  const escort = Math.floor(total(fighters) / loads)
  /** Takes so many off the front of a list, squadron by squadron. */
  const take = (list: Kind[], count: number, into: FlightPart[]): void => {
    for (let left = count; left > 0 && list.length > 0; ) {
      const next = list[0] as Kind
      const taken = Math.min(left, next.count)
      if (taken > 0) into.push({ squadronId: next.squadronId, count: taken, ...(next.special && { special: true as const }) })
      next.count -= taken
      left -= taken
      if (next.count <= 0) list.shift()
    }
  }
  const cut = Array.from({ length: loads }, (_, index) => {
    const load: FlightPart[] = []
    const share = index === loads - 1 ? total(fighters) : escort
    take(bombers, Math.max(0, most - share), load)
    take(fighters, share, load)
    return load
  }).filter(load => load.length > 0)
  // The odd fighters over a full deck stay behind: three sent off alone at a carrier force are no strike.
  const bombs = (load: readonly FlightPart[]): boolean => load.some(({ squadronId, special }) => parts.some(part => part.squadronId === squadronId && part.special === special && !escorts(part)))
  return cut.some(bombs) ? cut.filter(bombs) : cut
}

/** Whether a carrier is every second one of her force, by ship id: where carriers strike as one body she sends torpedo planes first, so a wave has both kinds. */
function sendsTorpedoesFirst(world: World, taskForce: TaskForce | undefined, shipId: string): boolean {
  const carriers = (taskForce?.shipIds ?? []).filter(id => classOf(world.data, id)?.aircraft.flightDeck).toSorted()
  return carriers.indexOf(shipId) % 2 === 1
}

/** Whether a flight has not yet set out from over its home. */
export function yetToGo(flight: Flight): boolean {
  return flight.phase === 'arming' || flight.phase === 'spotting' || flight.phase === 'ready' || flight.phase === 'launching' || flight.phase === 'formingUp'
}

/** The wave that this deckload of a carrier's joins: that of the same deckload of another carrier of her force ordered at the same target and not yet gone, or its own. */
function waveOfForce(state: SimState, info: Extract<HomeInfo, { kind: 'carrier' | 'catapult' }>, plan: StrikePlan, nth: number): number {
  for (const flight of state.flights) {
    if (flight.side !== info.side || flight.mission !== plan.mission || flight.wave === undefined || flight.deckload !== nth || !yetToGo(flight)) continue
    if (!('shipId' in flight.home) || flight.home.shipId === info.ship.id || !info.taskForce?.shipIds.includes(flight.home.shipId)) continue
    if (flight.target?.taskForceId !== plan.target?.taskForceId || flight.target?.baseId !== plan.target?.baseId) continue
    // Not a wave her own aircraft are in already: that is an earlier strike of hers.
    const wave = flight.wave
    if (!state.flights.some(other => other.wave === wave && homeKey(other.home) === `ship:${info.ship.id}`)) return wave
  }
  return state.nextId++
}

/** Gives a flight just ordered the aircraft that were held: it is ready as soon as the last of its own is, and any with the wrong load have it changed. */
function armFromHeld(state: SimState, world: World, flight: Flight, held: Held[], load: Load | undefined): void {
  let ready = 0
  let changes: Load | undefined
  // Where most of a staff's strike stands armed it goes as it stands: a few more, armed from cold, would keep the rest waiting half an hour.
  const armed = (part: FlightPart): number => Math.min(part.count, held.reduce((sum, each) => sum + (each.squadronId === part.squadronId ? each.count : 0), 0))
  if (flight.staff && 2 * flight.parts.reduce((sum, part) => sum + armed(part), 0) > flightCount(flight)) flight.parts = flight.parts.map(part => ({ ...part, count: armed(part) })).filter(part => part.count > 0)
  for (const part of flight.parts) {
    const role = world.data.aircraft[squadronOf(state, part.squadronId)?.aircraft ?? '']?.role
    if (!role) continue
    const cold = armSeconds(role, flight.mission)
    let wanted = part.count
    for (const each of held) {
      if (each.squadronId !== part.squadronId || wanted <= 0 || each.count <= 0) continue
      const taken = Math.min(wanted, each.count)
      const { seconds, changes: rearms } = readyWith(state, each, role, load, cold)
      ready = Math.max(ready, seconds)
      if (rearms) changes = each.load
      if (each.loose !== undefined && each.loose > state.time) flight.loose = Math.max(flight.loose ?? -Infinity, each.loose)
      each.count -= taken
      wanted -= taken
    }
    if (wanted > 0) ready = Math.max(ready, cold)
  }
  flight.phaseEnds = state.time + ready
  if (changes) {
    flight.changing = { from: changes, since: state.time }
    flight.loose = flight.phaseEnds + LOOSE_SECONDS
  }
}

/** Orders a strike, or a raid on a base: a carrier's in deckloads, a base's or a catapult ship's as one flight, its held aircraft first. Returns its flights, or why it can't be flown. */
export function planStrike(state: SimState, world: World, side: Side, plan: StrikePlan): Flight[] | string {
  const first = squadronOf(state, plan.parts[0]?.squadronId ?? -1)
  const load = plan.target ? loadFor(plan.target) : 'ships'
  // Those to be flown into ships are armed for that alone: the strike held for ships stands as it was.
  const { held, flights: taken } = first && !plan.parts.some(part => part.special) ? takeHeld(state, first.home, plan.staff === true && plan.mission === 'strike') : { held: [], flights: [] }
  const flights = cutAndPlan(state, world, side, { ...plan, load: load ?? held[0]?.load ?? 'ships' })
  if (typeof flights === 'string') state.flights.push(...taken)
  else {
    const before = held.map(each => ({ ...each }))
    const info = first && homeInfo(state, world, first.home)
    for (const flight of [...flights]) {
      if (held.length > 0) armFromHeld(state, world, flight, held, load)
      if (!info || info.kind !== 'base' || plan.mission !== 'strike') continue
      const waiting = armAshore(state, world, info, flight, plan.torpedoes, before, armSeconds('torpedoBomber', 'strike'))
      const later = sendLater(state, world, side, plan, flight, waiting)
      if (later) flights.push(later)
    }
  }
  return flights
}

/**
 * A field's bombers don't wait for those that are having torpedoes put on: they go first, as the bombers of 10 December 1941
 * were over the Repulse before any torpedo plane. Returns the flight that follows, with its share of the fighters, or nothing where the strike goes as one.
 */
function sendLater(state: SimState, world: World, side: Side, plan: StrikePlan, flight: Flight, waiting: readonly FlightPart[]): Flight | undefined {
  if (waiting.length === 0) return undefined
  const kinds = kindsOf(state, world, flight.parts)
  const bombers = kinds.filter(part => !escorts(part)).reduce((sum, part) => sum + part.count, 0)
  const share = waiting.reduce((sum, part) => sum + part.count, 0) / Math.max(1, bombers)
  const ready = state.time + TORPEDO_SECONDS
  if (share >= 1) {
    flight.phaseEnds = Math.max(flight.phaseEnds ?? ready, ready)
    return undefined
  }
  const escort = kinds.filter(escorts).map(({ squadronId, count }) => ({ squadronId, count: Math.floor(count * share) })).filter(part => part.count > 0)
  const whole = flight.parts
  flight.parts = whole.filter(part => !waiting.includes(part)).map(part => ({ ...part, count: part.count - (escort.find(each => each.squadronId === part.squadronId)?.count ?? 0) })).filter(part => part.count > 0)
  const later = planFlight(state, world, side, { ...plan, parts: [...waiting, ...escort] })
  if (typeof later === 'string') {
    flight.parts = whole
    flight.phaseEnds = Math.max(flight.phaseEnds ?? ready, ready)
    return undefined
  }
  later.parts = later.parts.map(part => (waiting.some(each => each.squadronId === part.squadronId) ? { ...part, arms: 'torpedoes' as const } : part))
  later.phaseEnds = Math.max(later.phaseEnds ?? ready, ready)
  return later
}

/** A strike's flights as they are cut, each armed from cold. */
function cutAndPlan(state: SimState, world: World, side: Side, plan: StrikePlan): Flight[] | string {
  // As one flight first, which finds anything wrong with it.
  const whole = planFlight(state, world, side, plan)
  if (typeof whole === 'string') return whole
  const info = homeInfo(state, world, whole.home)
  if (!info || info.kind !== 'carrier') return [whole]
  state.flights = state.flights.filter(flight => flight !== whole)
  const { together } = practiceFor(state, world, whole.home).strike
  const loads = cutDeckloads(kindsOf(state, world, whole.parts), deckload(info.shipClass), together === 'force' && sendsTorpedoesFirst(world, info.taskForce, info.ship.id))
  const own = together === 'carrier' && loads.length > 1 ? state.nextId++ : undefined
  const flights: Flight[] = []
  for (const [nth, parts] of loads.entries()) {
    const wave = together === 'force' ? waveOfForce(state, info, plan, nth) : own
    const flight = planFlight(state, world, side, { ...plan, parts })
    // What the whole could do its parts can.
    if (typeof flight === 'string') return flight
    flight.deckload = nth
    if (wave !== undefined) flight.wave = wave
    flights.push(flight)
  }
  return flights
}

function kindsOf(state: SimState, world: World, parts: readonly FlightPart[]): Kind[] {
  return parts.flatMap((part): Kind[] => {
    const role = world.data.aircraft[squadronOf(state, part.squadronId)?.aircraft ?? '']?.role
    return role ? [{ ...part, role }] : []
  })
}

/**
 * Arms the first deckload of these aircraft and holds it for an order: a base's, all of them. A home holds one strike:
 * what it held already counts, and so does `before`, what was taken from it to be offered elsewhere first. Returns it,
 * or why it can't be held.
 */
export function holdStrike(state: SimState, world: World, side: Side, parts: FlightPart[], load: Load, staff = false, before: readonly Held[] = []): Flight | string {
  const first = squadronOf(state, parts[0]?.squadronId ?? -1)
  const info = first && homeInfo(state, world, first.home)
  if (!first || !info) return 'There is no such squadron.'
  const { held, flights: taken } = takeHeld(state, first.home)
  const torpedoFirst = info.kind === 'carrier' && practiceFor(state, world, first.home).strike.together === 'force' && sendsTorpedoesFirst(world, info.taskForce, info.ship.id)
  const deck = info.kind === 'carrier' ? cutDeckloads(kindsOf(state, world, parts), deckload(info.shipClass), torpedoFirst)[0] ?? [] : parts
  const flight = planFlight(state, world, side, { mission: 'strike', parts: deck, hold: true, load, ...(staff && { staff }) })
  if (typeof flight === 'string') {
    state.flights.push(...taken)
    return flight
  }
  const credit = [...held, ...before.map(each => ({ ...each }))]
  const were = credit.map(each => ({ ...each }))
  if (credit.length > 0) armFromHeld(state, world, flight, credit, load)
  if (load === 'ships' && armAshore(state, world, info, flight, holdsTorpedoes(state, world, info, flight.parts) ? 'all' : undefined, were, armSeconds('torpedoBomber', 'strike')).length > 0) flight.phaseEnds = Math.max(flight.phaseEnds ?? 0, state.time + TORPEDO_SECONDS)
  return flight
}
