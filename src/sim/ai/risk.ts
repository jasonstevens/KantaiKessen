import { WARSHIP_VALUE } from '../combat/submarine.ts'
import type { ShipType } from '../data/schema.ts'
import type { SimTime } from '../core/clock.ts'
import { classOf } from '../logistics/fuel.ts'
import type { ShipState, SimState, World } from '../state.ts'
import type { Risk } from '../unit/admiral.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { type PlacedGroup, fieldsInUse, worthOf } from './estimate.ts'

/**
 * Weighing an operation (`doc/ai.md`, "Weighing"): what a force would meet where it is sent, by the staff's picture of
 * the enemy, against what it has, and how long it would spend by day under aircraft. The same rule for both sides.
 */
export interface Proposal {
  side: Side
  at: Position
  /** Where it sails from, for its track in and out. */
  from: Position
  /** When it gets there and when it leaves. */
  arrive: SimTime
  leave: SimTime
  /** The ships that go, by type, with any force already ordered to the same place for the same hours. */
  ships: Types
  speedKnots: number
  risk: Risk
  /** Aircraft aboard carriers that go with it or are ordered there. */
  carrierAircraft?: number
}

export type Types = Partial<Record<ShipType, number>>

/** What came of weighing it, kept with the plan. */
export interface Weighing {
  ours: number
  theirs: number
  /** Enemy aircraft believed within reach, and the daylight hours spent in their reach. */
  aircraft: number
  daylightHours: number
  /** Unset where nothing is believed within reach. */
  odds?: number
  go: boolean
  /** A sentence for the player: what it fears, what it has, what it needs. */
  why: string
  /** The worth, in `ours`, of its side's own strike aircraft ashore that reach the place. */
  ourAir?: number
  /** It is held for want of ships: what it may meet is worth more. */
  wantsShips?: true
  /** It is held for want of cover against aircraft, which carriers could give. */
  wantsAir?: true
}

/** An enemy force is reckoned to make this good on its way to meet one of ours, and one in port to need so long to sail. */
const MEET_KNOTS = 22
const ALARM_HOURS = 6
/** Aircraft search this far from their field, and ships within this of it are in danger by day. */
const SEARCH_NMI = 350
export const DAY_DANGER_NMI = 170
/** Carriers count in full against a force they have this many hours of daylight to find and strike. */
const CARRIER_DAY_HOURS = 6
/** The enemy can't tell where a force he has seen is bound sooner than this before it gets there. */
const BOUND_KNOWN_HOURS = 24
/**
 * What an aircraft ashore that can sink ships is worth against ships, in daylight: as one of a fleet carrier's, which
 * is worth 10 with about 45 that can. The 85 that sank the Prince of Wales and the Repulse (12) come to 19.
 */
const STRIKE_WORTH = 10 / 45
/** What a force is to be worth for each one it may meet, and the daylight hours warships will spend under a field. */
export const NEED: Record<Risk, number> = { high: 0.67, low: 1.5, medium: 1 }
export const HOURS_UNDER_AIR: Record<Risk, number> = { high: 8, low: 2, medium: 5 }
/** A field with this many fighters that reach a place holds the air there as far as the staff is concerned. */
export const OWN_COVER_FIGHTERS = 12
/** But not against many times their number: there must be this many for each aircraft he is believed to have in reach. */
const COVER_FOR_EACH = 0.25
/** And fields with fewer aircraft than this between them, by what he has been seen to have, don't hold the day over a place. */
export const HOLDS_THE_DAY = 12
const TRANSPORTS: ReadonlySet<ShipType> = new Set(['cargoShip', 'oiler', 'transport'])

/** The next step up: a staff with an army starving ashore takes chances it would not take otherwise. */
export const bolder = (risk: Risk): Risk => (risk === 'low' ? 'medium' : 'high')

/** The risk order of the fleet a force of a kind will sail in: that of the staff's fleet for the kind, `medium` where there is none. */
export function riskOrderFor(state: SimState, side: Side, kind: 'landing' | 'striking'): Risk {
  return state.fleets.find(fleet => fleet.side === side && fleet.staff === kind && fleet.commander)?.orders.risk ?? 'medium'
}

/** A count of ships by type. */
export function typesOfShips(world: World, ships: readonly Pick<ShipState, 'id'>[]): Types {
  const types: Types = {}
  for (const { id } of ships) {
    const type = classOf(world.data, id)?.type
    if (type) types[type] = (types[type] ?? 0) + 1
  }
  return types
}

export function addTypes(...all: Types[]): Types {
  const sum: Types = {}
  for (const types of all) for (const [type, count] of Object.entries(types) as [ShipType, number][]) sum[type] = (sum[type] ?? 0) + count
  return sum
}

/**
 * Whether a side's own fighters cover a place against so many aircraft: enough of them at fields near it, or whose aircraft have the radius to
 * reach it, as those of Formosa had over Luzon.
 */
export function coveredByFighters(state: SimState, world: World, side: Side, at: Position, within = Infinity, against = 0): boolean {
  let fighters = 0
  for (const squadron of state.squadrons) {
    if (squadron.side !== side || !('baseId' in squadron.home) || squadron.strength <= 0) continue
    const aircraft = world.data.aircraft[squadron.aircraft]
    const field = world.data.bases[squadron.home.baseId]?.position
    if (aircraft?.role === 'fighter' && field && distanceNmi(field, at) <= Math.min(within, Math.max(DAY_DANGER_NMI, aircraft.radiusNmi))) fighters += squadron.strength
  }
  return fighters >= Math.max(OWN_COVER_FIGHTERS, against * COVER_FOR_EACH)
}

/** Whether an aircraft can sink ships under way: a dive bomber, or one that drops torpedoes. */
const strikesShips = (aircraft: { role: string; torpedo?: string | undefined }): boolean => aircraft.role === 'diveBomber' || aircraft.role === 'torpedoBomber' || (aircraft.role === 'levelBomber' && aircraft.torpedo !== undefined)

/** How many of a side's own aircraft ashore that can sink ships reach a place. */
export function strikeAircraftNear(state: SimState, world: World, side: Side, at: Position): number {
  let count = 0
  for (const squadron of state.squadrons) {
    if (squadron.side !== side || !('baseId' in squadron.home) || squadron.strength <= 0) continue
    const aircraft = world.data.aircraft[squadron.aircraft]
    const field = world.data.bases[squadron.home.baseId]?.position
    if (aircraft && field && strikesShips(aircraft) && distanceNmi(field, at) <= aircraft.radiusNmi) count += squadron.strength
  }
  return count
}

const between = (a: Position, b: Position, share: number): Position => {
  const lon = ((b.lon - a.lon + 540) % 360) - 180
  return { lat: a.lat + (b.lat - a.lat) * share, lon: ((a.lon + lon * share + 540) % 360) - 180 }
}

const NAMES: Partial<Record<ShipType, readonly [string, string]>> = {
  battlecruiser: ['a battlecruiser', 'battlecruisers'],
  battleship: ['a battleship', 'battleships'],
  destroyer: ['a destroyer', 'destroyers'],
  escortCarrier: ['an escort carrier', 'escort carriers'],
  fleetCarrier: ['a carrier', 'carriers'],
  heavyCruiser: ['a heavy cruiser', 'heavy cruisers'],
  lightCarrier: ['a light carrier', 'light carriers'],
  lightCruiser: ['a light cruiser', 'light cruisers'],
}
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const join = (parts: readonly string[]): string => (parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`)

/** "two carriers and a heavy cruiser", the heaviest first; none of the types that don't fight. */
export function describeTypes(types: Types): string {
  const parts = (Object.entries(types) as [ShipType, number][])
    .filter(([type, count]) => NAMES[type] !== undefined && Math.round(count) > 0)
    .sort(([a], [b]) => WARSHIP_VALUE[b] - WARSHIP_VALUE[a])
    .map(([type, count]) => {
      const [one, many] = NAMES[type] as readonly [string, string]
      return Math.round(count) === 1 ? one : `${NUMBERS[Math.round(count)] ?? Math.round(count)} ${many}`
    })
  return join(parts)
}

const round = (value: number): number => Math.round(value * 10) / 10
const plainName = (world: World, baseId: string): string => (world.data.bases[baseId]?.name ?? baseId).replace(/ \(.*/, '')

/** Weighs an operation by the staff's picture alone: no enemy ship or aircraft is looked at. */
export function weigh(state: SimState, world: World, proposal: Proposal): Weighing {
  const { at, arrive, from, side, leave, risk } = proposal
  const estimate = state.estimates[side]
  const legHours = distanceNmi(from, at) / Math.max(1, proposal.speedKnots)
  // Hour by hour from sailing to getting back, as it lies along its way.
  const positionAt = (time: SimTime): Position => {
    const out = time < arrive ? (arrive - time) / 3600 : time > leave ? (time - leave) / 3600 : 0
    return between(at, from, legHours > 0 ? Math.min(1, out / legHours) : 0)
  }
  const fields = fieldsInUse(state, side).flatMap(field => {
    const position = world.data.bases[field.base.id]?.position
    return position ? [{ ...field, position }] : []
  })
  const near = new Set<string>()
  let firstSeen = arrive
  let daylightHours = 0
  for (let time = Math.max(state.time, arrive - legHours * 3600); time <= leave + legHours * 3600; time += 3600) {
    const position = positionAt(time)
    const reach = fields.filter(field => distanceNmi(field.position, position) <= SEARCH_NMI)
    if (reach.length === 0) continue
    const close = reach.filter(field => distanceNmi(field.position, position) < DAY_DANGER_NMI)
    for (const field of close) near.add(field.base.id)
    if (lightAt(time, position).daylight < 0.5) continue
    firstSeen = Math.min(firstSeen, time)
    if (close.length > 0) daylightHours++
  }
  firstSeen = Math.max(firstSeen, arrive - BOUND_KNOWN_HOURS * 3600)
  const hours = (leave - firstSeen) / 3600
  let daylight = 0
  for (let time = firstSeen; time < leave && daylight < CARRIER_DAY_HOURS; time += 3600) if (lightAt(time, at).daylight >= 0.5) daylight++
  const meeting: { group: PlacedGroup; worth: number; hours: number }[] = []
  for (const group of estimate.groups) {
    const away = distanceNmi(group.at, at) / MEET_KNOTS + (group.baseId === undefined ? 0 : ALARM_HOURS)
    if (away > hours) continue
    const types = { ...group.types }
    for (const type of ['escortCarrier', 'fleetCarrier', 'lightCarrier'] as const) if (types[type]) types[type] = (types[type] * daylight) / CARRIER_DAY_HOURS
    const worth = worthOf(types)
    if (worth > 0) meeting.push({ group, worth, hours: distanceNmi(group.at, at) / MEET_KNOTS })
  }
  // His ships would be under the side's own aircraft too, by the same measure as his carriers' are counted.
  const strikers = meeting.length > 0 && daylight > 0 ? strikeAircraftNear(state, world, side, at) : 0
  const ourAir = (strikers * STRIKE_WORTH * daylight) / CARRIER_DAY_HOURS
  // Merchantmen don't fight, however many go: they count as one.
  const ships = worthOf(Object.fromEntries(Object.entries(proposal.ships).map(([type, count]) => [type, TRANSPORTS.has(type as ShipType) ? Math.min(1, count) : count])))
  const ours = ships + ourAir
  const theirs = meeting.reduce((sum, each) => sum + each.worth, 0)
  const aircraft = fields.reduce((sum, field) => sum + (near.has(field.base.id) ? field.aircraft : 0), 0)
  const enough = ours >= theirs * NEED[risk]
  const covered = aircraft < HOLDS_THE_DAY || (proposal.carrierAircraft ?? 0) >= aircraft || coveredByFighters(state, world, side, at, Infinity, aircraft)
  const lift = (Object.keys(proposal.ships) as ShipType[]).some(type => TRANSPORTS.has(type) && (proposal.ships[type] as number) > 0)
  const underAir = covered || daylightHours <= (lift ? 0 : HOURS_UNDER_AIR[risk])
  const go = enough && underAir
  const parts: string[] = []
  meeting.sort((a, b) => b.worth - a.worth)
  if (meeting.length === 0) parts.push('no heavy enemy ship is believed near enough to meet it')
  else {
    const places = meeting.slice(0, 2).map(({ group, hours: off }) => {
      const what = describeTypes(group.types) || 'a share of his heavy ships'
      return `${what} ${group.baseId === undefined ? 'at sea' : `at ${plainName(world, group.baseId)}`}, ${Math.round(off)} hours away`
    })
    parts.push(`the enemy is believed to have ${join(places)}${meeting.length > 2 ? ', and more beyond' : ''} (worth ${round(theirs)} in all)`)
  }
  const force = describeTypes(proposal.ships)
  parts.push(`the force has ${force || 'no fighting ship'} (worth ${round(ships)})${strikers > 0 ? `, and ${strikers} of its side's aircraft ashore can strike ships there (worth ${round(ourAir)})` : ''}${enough ? '' : `${strikers > 0 ? '; it' : ', and'} needs to be worth ${round(theirs * NEED[risk])}`}`)
  if (aircraft > 0) parts.push(`it would spend ${daylightHours} ${daylightHours === 1 ? 'hour' : 'hours'} of daylight in reach of ${aircraft} aircraft or more${aircraft < HOLDS_THE_DAY ? ', too few to stop it' : covered ? ', with cover of its own' : underAir ? '' : lift ? ', and transports go nowhere without cover by day' : `, and ${HOURS_UNDER_AIR[risk]} is the most it should`}`)
  const all = parts.join('; ')
  const why = `${all.charAt(0).toUpperCase()}${all.slice(1)}.`
  return { ours: round(ours), theirs: round(theirs), aircraft, daylightHours, ...(ourAir > 0 && { ourAir: round(ourAir) }), ...(theirs > 0 && { odds: round(ours / theirs) }), go, why, ...(!enough && { wantsShips: true as const }), ...(!underAir && { wantsAir: true as const }) }
}
