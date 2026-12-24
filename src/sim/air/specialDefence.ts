import { sideOf } from '../data/check.ts'
import type { GameData, SpecialDefence } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { sunAltitude } from '../world/sky.ts'
import { FORM_UP_SECONDS, RESERVE_SECONDS, deckOf, deckSeconds, planFlight } from './flights.ts'
import { type HomeInfo, type Ready, flightCount } from './squadrons.ts'
import type { Flight, FlightPart } from './types.ts'

/**
 * What a side's staff does about special attack once its ships have met it (`doc/ai.md`, "Kamikaze attacks"): larger patrols,
 * fighters kept over the enemy's fields, and pickets (`ai/pickets.ts`). It comes by days since the first, not by the calendar.
 */

/** A field that ships of the side's lie within this of is one to keep fighters over (judgement: Kyushu's are 357 miles from Okinawa). */
const BLANKET_NMI = 350
const DAY = 86400

const entries = new WeakMap<GameData, SpecialDefence[]>()

/** What a side's staff goes by now, if it has met special attack: the entry with the most days that have gone since. */
export function defenceFor(state: SimState, world: World, side: Side): SpecialDefence | undefined {
  const met = state.special?.met
  if (met === undefined) return undefined
  let list = entries.get(world.data)
  if (!list) {
    list = Object.values(world.data.specialDefence).sort((a, b) => b.afterDays - a.afterDays)
    entries.set(world.data, list)
  }
  return list.find(entry => sideOf(entry.navy) === side && met + entry.afterDays * DAY <= state.time)
}

/** Whether a flight is a patrol over one of the enemy's fields. */
const overField = (flight: Flight): boolean => flight.mission === 'cap' && flight.target?.baseId !== undefined

/** Sends a carrier's next relief to stand over the nearest of the enemy's fields that threatens ships of her side. Takes its fighters off the ready ones. */
export function blanket(state: SimState, world: World, info: HomeInfo, ready: Ready[], ours: readonly Flight[]): void {
  const share = info.kind === 'carrier' ? defenceFor(state, world, info.side)?.blanket?.share : undefined
  if (share === undefined) return
  const fighters = ready.filter(each => each.aircraft.role === 'fighter' && each.count > 0)
  const radius = Math.max(0, ...fighters.map(each => each.aircraft.radiusNmi))
  let nearest: { id: string; nmi: number } | undefined
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    // One its own men are ashore at is fought for, and no aircraft come from it.
    if (base.side === info.side || !record?.airfield || base.ashore?.side === info.side) continue
    const nmi = distanceNmi(info.position, record.position)
    if (nmi > radius || (nearest && nmi >= nearest.nmi)) continue
    if (state.taskForces.some(each => each.side === info.side && each.submerged === undefined && distanceNmi(each.position, record.position) <= BLANKET_NMI)) nearest = { id: base.id, nmi }
  }
  if (!nearest) return
  const field = nearest
  const able = fighters.filter(each => each.aircraft.radiusNmi >= field.nmi)
  const out = ours.filter(overField)
  const all = able.reduce((sum, each) => sum + each.count, 0) + out.reduce((sum, flight) => sum + flightCount(flight), 0)
  // Two reliefs: one over the field, and one coming or going.
  const wanted = Math.min(able.reduce((sum, each) => sum + each.count, 0), Math.ceil((all * share) / 2))
  if (wanted <= 0) return
  const knots = Math.min(...able.map(each => each.aircraft.cruiseKnots))
  const there = deckSeconds(deckOf(info), [{ role: 'fighter', count: wanted }], 'cap') + FORM_UP_SECONDS + (field.nmi / knots) * 3600
  // The next goes in time to be there as the last must leave.
  const kept = out.some(flight => flight.phase !== 'returning' && flight.phase !== 'circling' && flight.phase !== 'landing' && (flight.phase !== 'onStation' || (flight.enduranceEnds ?? 0) - state.time - RESERVE_SECONDS - (field.nmi / knots) * 3600 > there))
  const position = world.data.bases[field.id]?.position
  if (kept || !position || sunAltitude(state.time + there, position) <= 0) return
  const parts: FlightPart[] = []
  let left = wanted
  for (const each of able) {
    const count = Math.min(left, each.count)
    if (count > 0) parts.push({ squadronId: each.squadron.id, count })
    left -= count
  }
  const flight = planFlight(state, world, info.side, { mission: 'cap', parts, target: { baseId: field.id, what: 'patrol', position: { ...position } }, staff: true })
  if (typeof flight === 'string') return
  for (const part of parts) for (const each of able) if (each.squadron.id === part.squadronId) each.count -= part.count
}
