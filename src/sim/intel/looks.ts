import type { SimTime } from '../core/clock.ts'
import { nextRandom } from '../core/random.ts'
import type { Base, ShipType } from '../data/schema.ts'
import { HEAVY_TYPES, fileLook } from '../ai/estimate.ts'
import { describeTypes } from '../ai/risk.ts'
import { garbled } from '../detect/contacts.ts'
import { tell } from '../detect/messages.ts'
import { deckOf, deckSeconds, planFlight } from '../air/flights.ts'
import { aloft, available, cannotOperate, homeInfo, squadronOf } from '../air/squadrons.ts'
import type { Flight, Home } from '../air/types.ts'
import { classOf } from '../logistics/fuel.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { weatherAt } from '../world/weather.ts'
import { thinkOfLeaving } from './staffLooks.ts'
import { LOOK_AIRCRAFT, flyingSeconds, lookLeaves } from './lookTimes.ts'

/**
 * Looks (`doc/simulation/detection.md`, "Looking into a harbour"): an aircraft sent to count what lies at an enemy
 * base. Its crew report what they made out as they pass over, and the film they bring home is read two hours later.
 */

/** What one inspection of an enemy base found, as the side that looked has it. */
export interface Look {
  id: number
  baseId: string
  /** When it was seen, not when the side learned of it. */
  time: SimTime
  by: 'aircraft'
  /** The ships lying there. */
  count: number
  /** By type: every one of them on a film, the heavy ones alone by eye. */
  types: Partial<Record<ShipType, number>>
  /** The aircraft on its fields, where a film gave them. */
  aircraft?: number
  /** Cloud hid part of it: the figures are the least there can be. */
  partial?: true
  /** The film has been read; until then this is the eye's count. */
  film?: true
}

/** A look ordered and not yet over with: the truth of its film is here until it is read, and no view carries it. */
export interface LookOut {
  flightId: number
  side: Side
  baseId: string
  staff?: true
  /** When it passed over the base, whatever it saw. */
  over?: SimTime
  /** What is on its film, where it saw anything. */
  film?: Look
  /** The other side has been told of an aircraft over its base. */
  told?: true
  landed?: SimTime
}

/** The crew count what is there from this near. */
export const LOOK_NMI = 10
/** Cloud from which part of a harbour is hidden, and all of it. */
const CLOUD_HIDES_PART = 0.4
const CLOUD_HIDES_ALL = 0.7
/** A film is developed and read this long after the aircraft is down. */
export const FILM_SECONDS = 2 * 3600
/** An aircraft found within this of a base is known to have come for it. */
const SEEN_NMI = 30
/** Aircraft on a field are counted to within this share. */
const AIRCRAFT_ERROR = 0.1

const plainName = (record: Base): string => record.name.replace(/ \(.*/, '')
const MERCHANTS: ReadonlySet<ShipType> = new Set(['cargoShip', 'oiler', 'transport'])

/** Sends aircraft to look into an enemy base. Returns the flight, or why it can't be flown. */
export function orderLook(state: SimState, world: World, side: Side, order: { squadronId: number; aircraft: number; baseId: string; staff?: true }): Flight | string {
  const base = state.bases.find(each => each.id === order.baseId)
  const record = world.data.bases[order.baseId]
  if (!base || !record) return 'No such base.'
  if (base.side === side) return 'That is not an enemy base.'
  if (!Number.isInteger(order.aircraft) || order.aircraft < LOOK_AIRCRAFT.least || order.aircraft > LOOK_AIRCRAFT.most) return `From ${LOOK_AIRCRAFT.least} to ${LOOK_AIRCRAFT.most} aircraft go on a look.`
  const flight = planFlight(state, world, side, { mission: 'look', parts: [{ squadronId: order.squadronId, count: order.aircraft }], target: { baseId: base.id, position: { ...record.position } }, ...(order.staff && { staff: true }) })
  if (typeof flight === 'string') return flight
  flight.phaseEnds = leaves(state, world, flight, flight.phaseEnds ?? state.time)
  state.estimates[side].looksSent[base.id] = state.time
  state.looks.push({ flightId: flight.id, side, baseId: base.id, ...(order.staff && { staff: true as const }) })
  return flight
}

/** When a look armed at a time is to take off, to be over its base by day. */
export function leaves(state: SimState, world: World, flight: Flight, from: SimTime): SimTime {
  const info = homeInfo(state, world, flight.home)
  const at = flight.target?.position
  const part = flight.parts[0]
  const role = world.data.aircraft[squadronOf(state, part?.squadronId ?? -1)?.aircraft ?? '']?.role
  if (!info || !at || !part || !role) return from
  return lookLeaves(from, at, deckSeconds(deckOf(info), [{ role, count: part.count }], 'look', true) + flyingSeconds(info.position, at, flight.knots))
}

/** The ships lying at a base, by type in name order, and the aircraft on its fields. */
function lying(state: SimState, world: World, baseId: string, side: Side): { types: Partial<Record<ShipType, number>>; aircraft: number } {
  const counts = new Map<ShipType, number>()
  const add = (type: ShipType | undefined, count: number): void => {
    if (type !== undefined && count > 0) counts.set(type, (counts.get(type) ?? 0) + count)
  }
  for (const ship of state.ships) if (ship.base === baseId && ship.side === side && !ship.sunk && !ship.elsewhere) add(classOf(world.data, ship.id)?.type, 1)
  for (const [classId, count] of Object.entries(state.bases.find(base => base.id === baseId)?.shipping ?? {})) add(world.data.classes[classId]?.type, count)
  const { turning = [], visiting = [] } = state.bases.find(base => base.id === baseId) ?? {}
  for (const { classId, count } of [...turning, ...visiting]) add(world.data.classes[classId]?.type, count)
  let aircraft = 0
  for (const squadron of state.squadrons) if (squadron.side === side && 'baseId' in squadron.home && squadron.home.baseId === baseId) aircraft += Math.max(0, squadron.strength - aloft(state, squadron))
  return { types: Object.fromEntries([...counts].sort(([a], [b]) => a.localeCompare(b))), aircraft }
}

const sum = (types: Partial<Record<ShipType, number>>): number => Object.values(types).reduce((all, count) => all + count, 0)

/** "five carriers, two battleships, 31 merchant ships and six others" */
export function describeLook(look: Pick<Look, 'count' | 'types'>): string {
  const fighting = describeTypes(look.types)
  let merchants = 0
  let named = 0
  for (const [type, count] of Object.entries(look.types) as [ShipType, number][]) {
    if (MERCHANTS.has(type)) merchants += count
    if (MERCHANTS.has(type) || describeTypes({ [type]: count }) !== '') named += count
  }
  const others = look.count - named
  const parts = [...(fighting ? [fighting] : []), ...(merchants > 0 ? [`${merchants} merchant ${merchants === 1 ? 'ship' : 'ships'}`] : []), ...(others > 0 ? [`${others} ${others === 1 ? 'other' : 'others'}`] : [])]
  return parts.join('; ')
}

/** A look has come over its base: the crew's report, and what is on the film. */
export function overBase(state: SimState, world: World, flight: Flight): void {
  const out = state.looks.find(each => each.flightId === flight.id)
  const base = state.bases.find(each => each.id === out?.baseId)
  const record = base && world.data.bases[base.id]
  if (!out || !base || !record || out.over !== undefined || base.side === flight.side) return
  out.over = state.time
  const name = plainName(record)
  const say = (detail: string, estimate?: { count: number; types: Look['types'] }): void => void tell(state, { side: flight.side, kind: 'look', baseId: base.id, position: { ...record.position }, detail, ...(estimate && { estimate }), ...(out.staff && { staff: true }) })
  if (lightAt(state.time, record.position).level === 'night') {
    say(`It was dark over ${name}: the aircraft sent to look saw nothing.`)
    return
  }
  const { cloud } = weatherAt(state.seed, state.time, record.position)
  if (cloud >= CLOUD_HIDES_ALL) {
    say(`${name} was under cloud: the aircraft sent to look saw nothing.`)
    return
  }
  const roll = (): number => nextRandom(state.random, state.seed, 'looks')
  const partial = cloud >= CLOUD_HIDES_PART
  const { types: there, aircraft } = lying(state, world, base.id, base.side)
  if (partial) {
    for (const type of Object.keys(there) as ShipType[]) {
      let seen = 0
      for (let ship = 0; ship < (there[type] as number); ship++) if (roll() >= cloud) seen++
      if (seen > 0) there[type] = seen
      else delete there[type]
    }
  }
  const id = state.nextId++
  // Which types are taken for the class above is fixed by the look, so the eye and the film are wrong alike.
  const types = garbled(there, id)
  out.film = {
    id, baseId: base.id, time: state.time, by: 'aircraft', count: sum(types), types, film: true,
    aircraft: Math.round(aircraft * (1 - AIRCRAFT_ERROR + 2 * AIRCRAFT_ERROR * roll())),
    ...(partial && { partial: true as const }),
  }
  // By eye the number is off by up to a third, as a contact's is that is barely made out.
  const off = 0.67 + 0.66 * roll()
  const about = (count: number): number => (count > 0 ? Math.max(1, Math.round(count * off)) : 0)
  const heavy: Look['types'] = {}
  for (const type of HEAVY_TYPES) if ((types[type] ?? 0) > 0) heavy[type] = about(types[type] as number)
  const eye: Look = { id, baseId: base.id, time: state.time, by: 'aircraft', count: Math.max(sum(heavy), about(out.film.count)), types: heavy, ...(partial && { partial: true as const }) }
  fileLook(state, world, flight.side, eye)
  const among = describeTypes(heavy)
  say(`Over ${name}: ${eye.count === 0 ? 'no ship to be seen' : `about ${eye.count} ${eye.count === 1 ? 'ship' : 'ships'}, ${among === '' ? 'no heavy ship among them' : `among them about ${among}`}`}${partial ? '. Cloud hid part of it' : ''}. The film will be read two hours after the aircraft is home.`, { count: eye.count, types: heavy })
}

/** A look's aircraft are down. */
export function lookHome(state: SimState, flight: Flight): void {
  const out = state.looks.find(each => each.flightId === flight.id)
  if (out) out.landed = state.time
}

/** A look is called off before it has left. */
export function lookCalledOff(state: SimState, flight: Flight): void {
  if (flight.mission === 'look') state.looks = state.looks.filter(each => each.flightId !== flight.id)
}

/** The films that are ready are read, and the looks that will not come home given up. */
export function stepLooks(state: SimState, world: World): void {
  if (state.looks.length === 0) return
  const flying = new Set(state.flights.map(flight => flight.id))
  for (const out of [...state.looks]) {
    if (flying.has(out.flightId) || (out.landed !== undefined && out.film && state.time < out.landed + FILM_SECONDS)) continue
    state.looks = state.looks.filter(each => each !== out)
    const record = world.data.bases[out.baseId]
    if (!record || (out.landed !== undefined && !out.film)) continue
    const name = plainName(record)
    const say = (detail: string, estimate?: { count: number; types: Look['types'] }): void => void tell(state, { side: out.side, kind: 'look', baseId: out.baseId, position: { ...record.position }, detail, ...(estimate && { estimate }), ...(out.staff && { staff: true }) })
    if (out.landed === undefined) {
      say(`The aircraft sent to look at ${name} did not come home. ${out.film ? 'What its crew reported is all there is.' : 'Nothing was heard of what it saw.'}`)
      continue
    }
    const film = out.film as Look
    // Taken since by the side that looked: there is nothing left to learn from it.
    if (state.bases.find(base => base.id === out.baseId)?.side !== out.side) fileLook(state, world, out.side, film)
    const least = film.partial ? 'at least ' : ''
    say(`The film of ${name} shows ${film.count === 0 ? 'no ships' : `${least}${film.count} ${film.count === 1 ? 'ship' : 'ships'}: ${describeLook(film)}`}. ${film.aircraft === 0 ? 'No aircraft are on its fields.' : `About ${film.aircraft} aircraft are on its fields.`}`, { count: film.count, types: { ...film.types } })
  }
}

/** The enemy's look has been found near a base: its side is told once it has passed over, and remembers it. */
export function lookFound(state: SimState, world: World, by: Side, flight: Flight): void {
  const out = state.looks.find(each => each.flightId === flight.id)
  const base = state.bases.find(each => each.id === out?.baseId)
  const record = base && world.data.bases[base.id]
  if (!out || out.told || out.over === undefined || !base || !record || base.side !== by || distanceNmi(flight.position, record.position) > SEEN_NMI) return
  out.told = true
  state.estimates[by].lookedAt[base.id] = out.over
  tell(state, { side: by, kind: 'lookedAt', baseId: base.id, position: { ...record.position }, detail: `An enemy aircraft was over ${plainName(record)} and dropped nothing.` })
  thinkOfLeaving(state, world, by, base.id)
}

/** The side's squadron that could best look into a base: the nearest that reaches it with aircraft free, those kept for searching and bombing before any fighters. */
export function lookerFor(state: SimState, world: World, side: Side, baseId: string): { squadronId: number; home: Home; nmi: number } | undefined {
  const at = world.data.bases[baseId]?.position
  if (!at) return undefined
  let best: { squadronId: number; home: Home; nmi: number; fighter: boolean } | undefined
  for (const squadron of state.squadrons) {
    const aircraft = squadron.side === side ? world.data.aircraft[squadron.aircraft] : undefined
    if (!aircraft || squadron.strength <= 0) continue
    // A ship's aircraft belong to what she is about.
    const info = 'baseId' in squadron.home ? homeInfo(state, world, squadron.home) : undefined
    if (!info) continue
    const nmi = distanceNmi(info.position, at)
    const fighter = aircraft.role === 'fighter'
    if (nmi > aircraft.radiusNmi || (best && (best.fighter === fighter ? nmi >= best.nmi : fighter)) || available(state, squadron) <= 0 || cannotOperate(state, world, info, aircraft) !== undefined) continue
    best = { squadronId: squadron.id, home: squadron.home, nmi, fighter }
  }
  return best && { squadronId: best.squadronId, home: { ...best.home }, nmi: best.nmi }
}
