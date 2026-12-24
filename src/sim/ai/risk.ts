import { CAP_COVER_NMI } from '../air/attack.ts'
import { COVER_BEACH_NMI } from '../air/staff.ts'
import { WARSHIP_VALUE } from '../combat/submarine.ts'
import type { ShipType } from '../data/schema.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { classOf } from '../logistics/fuel.ts'
import type { ShipState, SimState, World } from '../state.ts'
import type { Risk } from '../unit/admiral.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { type PlacedGroup, believedShare, fieldsInUse, worthOf } from './estimate.ts'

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
  /** Fighters aboard carriers that go with it or are ordered there. */
  carrierFighters?: number
  /** The way it goes by sea, from where it sails to the place. Without one it is taken to go straight. */
  way?: Position[]
  /** With a way, that it stays where it is going, and has no way back to weigh. */
  stays?: true
}

export type Types = Partial<Record<ShipType, number>>

/** What came of weighing it, kept with the plan. */
export interface Weighing {
  ours: number
  theirs: number
  /** Enemy aircraft believed within reach, and the daylight hours spent in their reach, each by how much of a day's strikes comes so far. */
  aircraft: number
  daylightHours: number
  /** Unset where nothing is believed within reach. */
  odds?: number
  go: boolean
  /** A sentence for the player: what it fears, what it has, what it needs. */
  why: string
  /** The worth, in `ours`, of its side's own strike aircraft ashore that reach the place. */
  ourAir?: number
  /** For a force with carriers, the worth of the ship-killers ashore in its reach that its fighters are too few to stop: part of `theirs`. */
  ashore?: number
  /** It is held for want of ships: what it may meet is worth more. */
  wantsShips?: true
  /** It is held for want of cover against aircraft, which carriers could give. */
  wantsAir?: true
  /** For one held: the placed ships that counted against it, the heaviest first. */
  rests?: { baseId?: string; at: Position; from: PlacedGroup['from']; asOf?: SimTime; worth: number }[]
  /** For one held: it would go if the ships placed by the list alone, and those not seen for some days, were not there. */
  goIfAbsent?: true
}

/** A placement older than this may no longer hold (judgement). */
export const STALE_SECONDS = 3 * SECONDS_PER_DAY
/** Whether a look could tell the staff that a group is not where it has it: one placed by the list alone, or seen some days ago. */
export const doubted = (time: SimTime, group: Pick<PlacedGroup, 'asOf' | 'from'>): boolean => group.from === 'list' || (group.from !== 'signals' && time - (group.asOf ?? -Infinity) > STALE_SECONDS)

/** An enemy force is reckoned to make this good on its way to meet one of ours, and one in port to need so long to sail. */
const MEET_KNOTS = 22
const ALARM_HOURS = 6
/** Aircraft search this far from their field, and ships within this of it are in danger by day from whatever flies there. */
const SEARCH_NMI = 350
export const DAY_DANGER_NMI = 170
/** The time a strike spends on its field between two, and forming up, as so many miles of flying: 80 minutes at 150 knots. */
const TURN_ROUND_NMI = 100
/** Carriers count in full against a force they have this many hours of daylight to find and strike. */
const CARRIER_DAY_HOURS = 6
/** The enemy can't tell where a force he has seen is bound sooner than this before it gets there. */
const BOUND_KNOWN_HOURS = 24
/**
 * What an aircraft ashore that can sink ships is worth against ships, in daylight: as one of a fleet carrier's, which
 * is worth 10 with about 45 that can. The 85 that sank the Prince of Wales and the Repulse (12) come to 19.
 */
const CARRIER_AIRCRAFT = 45
const STRIKE_WORTH = 10 / CARRIER_AIRCRAFT
/** What a force is to be worth for each one it may meet, and the daylight hours warships will spend under a field. */
export const NEED: Record<Risk, number> = { high: 0.67, low: 1.5, medium: 1 }
export const HOURS_UNDER_AIR: Record<Risk, number> = { high: 8, low: 2, medium: 5 }
/** A field with this many fighters that reach a place holds the air there as far as the staff is concerned. */
export const OWN_COVER_FIGHTERS = 12
/**
 * But not against many times their number: there must be this many for each aircraft he is believed to have in reach, those far off
 * counting for as much as they can send so far (`strikesAt`). Judgement; until 24 December 2026 it was a quarter of them, however far.
 * For the convoy to Lae of March 1943 Japan had "almost two hundred planes", perhaps half of them fighters, against 336 in Papua, and all
 * eight troopships were sunk (Miller, "Cartwheel", ch. 4).
 */
const COVER_FOR_EACH = 0.5
/** And fields with fewer aircraft than this between them, by what he has been seen to have, don't hold the day over a place. */
export const HOLDS_THE_DAY = 12
/**
 * Of a carrier's fighters, as many go with her strikes as stay to defend her (`theatre.ts`, `strike`), and each that stays is
 * reckoned to stop one of what comes (judgement: off Bougainville on 20 February 1942 the Lexington's fewer than twenty stopped
 * seventeen, and with 78 left of 99 Fletcher took his three carriers from Guadalcanal for fear of what Rabaul could still send).
 */
const FIGHTERS_STAY = 0.5
const CARRIERS: ReadonlySet<ShipType> = new Set(['escortCarrier', 'fleetCarrier', 'lightCarrier'])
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
export const strikesShips = (aircraft: { role: string; torpedo?: string | undefined }): boolean => aircraft.role === 'diveBomber' || aircraft.role === 'torpedoBomber' || (aircraft.role === 'levelBomber' && aircraft.torpedo !== undefined)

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

/**
 * How much of what a field can send in a day comes at ships so far off, against ships close by: aircraft that can sink
 * ships go out to their radius, but fewer times in the day for each mile they have to fly. Nothing beyond it.
 */
export function strikesAt(nmi: number, reachNmi: number): number {
  if (nmi < DAY_DANGER_NMI) return 1
  return nmi > reachNmi ? 0 : (DAY_DANGER_NMI + TURN_ROUND_NMI) / (nmi + TURN_ROUND_NMI)
}

/** Somewhere so far along a way, or at its end. */
function along(way: readonly Position[], nmi: number): Position {
  let left = nmi
  for (let index = 1; index < way.length; index++) {
    const [a, b] = [way[index - 1] as Position, way[index] as Position]
    const leg = distanceNmi(a, b)
    if (left <= leg && leg > 0) return between(a, b, Math.max(0, left) / leg)
    left -= leg
  }
  return way.at(-1) as Position
}

export const lengthOf = (way: readonly Position[]): number => way.reduce((sum, point, index) => (index === 0 ? 0 : sum + distanceNmi(way[index - 1] as Position, point)), 0)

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

/** What aircraft ashore are worth against ships, or as something to be destroyed. */
export const worthAshore = (aircraft: number): number => aircraft * STRIKE_WORTH

/** What of the enemy's could come upon a force at a place, what that is worth, and the side's own aircraft that would be over it. */
interface Meeting {
  meeting: { group: PlacedGroup; worth: number; hours: number }[]
  worth: number
  strikers: number
  ourAir: number
}

/** What each weighing was of, while the staff has it in hand: for `restsOn`. Never saved, and nothing in the war turns on whether it is still here. */
const weighed = new WeakMap<Weighing, { proposal: Proposal; meeting: Meeting['meeting'] }>()

/** Weighs an operation by the staff's picture alone: no enemy ship or aircraft is looked at. `groups`: where the enemy's heavy ships are taken to be, where that is not as the picture has them. */
export function weigh(state: SimState, world: World, proposal: Proposal, groups?: readonly PlacedGroup[]): Weighing {
  const { at, arrive, from, side, leave, risk } = proposal
  const estimate = state.estimates[side]
  const { way } = proposal
  const legHours = (way ? lengthOf(way) : distanceNmi(from, at)) / Math.max(1, proposal.speedKnots)
  const backHours = proposal.stays ? 0 : legHours
  // Hour by hour from sailing to getting back, as it lies along its way.
  const positionAt = (time: SimTime): Position => {
    const out = time < arrive ? (arrive - time) / 3600 : time > leave ? (time - leave) / 3600 : 0
    if (way) return along(way, (legHours - out) * proposal.speedKnots)
    return between(at, from, legHours > 0 ? Math.min(1, out / legHours) : 0)
  }
  const fields = fieldsInUse(state, side).flatMap(field => {
    const position = world.data.bases[field.base.id]?.position
    return position ? [{ ...field, position }] : []
  })
  let firstSeen = arrive
  let daylightHours = 0
  // Those of them with no cover from the air: close by a field, and further off within reach of its ship-killers.
  const bare = { close: 0, far: 0 }
  // Those on the way close by a field where the side's fighters have the radius and none would be: they are sent over a
  // landing from when it is near its beach, and over nothing on its way there. Each counts by the aircraft
  // he is believed to have there, in full where they are as many as a carrier's; those seen to sink ships are only some of them. Its ships go home empty, and are not counted.
  let onWay = 0
  const lift = (Object.keys(proposal.ships) as ShipType[]).some(type => TRANSPORTS.has(type) && (proposal.ships[type] as number) > 0)
  // Fighters ashore are sent over a landing or a relief at its beach (`air/staff.ts`), and over no warships by themselves: those
  // have cover only where they lie under a field's own patrol.
  const coverFrom = lift ? Infinity : CAP_COVER_NMI
  const most = new Map<string, number>()
  /** The same, each by how much of a day's strikes comes so far: what the cover is measured against. */
  const comes = new Map<string, number>()
  const stay = (proposal.carrierFighters ?? 0) * FIGHTERS_STAY
  const withCarriers = (Object.keys(proposal.ships) as ShipType[]).some(type => CARRIERS.has(type) && (proposal.ships[type] as number) > 0)
  // For a force with carriers: the most that its fighters would not stop in a day, and the hours it would be open to them.
  let past = 0
  let open = 0
  for (let time = Math.max(state.time, arrive - legHours * 3600); time <= leave + backHours * 3600; time += 3600) {
    const position = positionAt(time)
    const off = fields.map(field => ({ field, nmi: distanceNmi(field.position, position) }))
    const searched = off.some(({ nmi }) => nmi <= SEARCH_NMI)
    let share = 0
    let there = 0
    let coming = 0
    let killers = 0
    for (const { field, nmi } of off) {
      const sends = strikesAt(nmi, field.strikers?.reachNmi ?? 0)
      if (sends <= 0) continue
      const count = sends >= 1 ? field.aircraft : (field.strikers?.aircraft ?? 0)
      share = Math.max(share, sends)
      there += count
      coming += count * sends
      // Of a field none of whose kinds has been seen, any may be one that sinks ships.
      killers += (field.strikers?.aircraft ?? field.aircraft) * sends
      most.set(field.base.id, Math.max(most.get(field.base.id) ?? 0, count))
      comes.set(field.base.id, Math.max(comes.get(field.base.id) ?? 0, count * sends))
    }
    if ((!searched && share === 0) || lightAt(time, position).daylight < 0.5) continue
    if (searched) firstSeen = Math.min(firstSeen, time)
    daylightHours += share
    if (share === 0 || there < HOLDS_THE_DAY) continue
    // Its own fighters are cover where they leave too few to hold the day, on the way there as much as at the place.
    const itsOwn = stay > 0 && killers - stay < HOLDS_THE_DAY
    if (coveredByFighters(state, world, side, position, coverFrom, coming)) {
      if (lift && !itsOwn && time < arrive && distanceNmi(position, at) > COVER_BEACH_NMI) onWay += share * Math.min(1, there / CARRIER_AIRCRAFT)
      continue
    }
    if (withCarriers && killers > stay) {
      past = Math.max(past, killers - stay)
      open++
    }
    if (itsOwn) continue
    if (share >= 1) bare.close++
    else bare.far += share
  }
  daylightHours = round(daylightHours)
  // What could come upon it at a place it is at from one hour to another, having seen it no sooner than he can tell where it is bound.
  const meets = (place: Position, there: SimTime, until: SimTime): Meeting => {
    const since = Math.max(firstSeen, there - BOUND_KNOWN_HOURS * 3600)
    const hours = (until - since) / 3600
    const near = (groups ?? estimate.groups).flatMap(group => {
      const off = distanceNmi(group.at, place) / MEET_KNOTS
      return off + (group.baseId === undefined ? 0 : ALARM_HOURS) <= hours ? [{ group, hours: off }] : []
    })
    let daylight = 0
    for (let time = since; near.length > 0 && time < until && daylight < CARRIER_DAY_HOURS; time += 3600) if (lightAt(time, place).daylight >= 0.5) daylight++
    const meeting = near.flatMap(({ group, hours: off }) => {
      const types = { ...group.types }
      for (const type of ['escortCarrier', 'fleetCarrier', 'lightCarrier'] as const) if (types[type]) types[type] = (types[type] * daylight) / CARRIER_DAY_HOURS
      const worth = worthOf(types) * believedShare(state, group)
      return worth > 0 ? [{ group, worth, hours: off }] : []
    })
    // His ships would be under the side's own aircraft too, by the same measure as his carriers' are counted.
    const strikers = meeting.length > 0 && daylight > 0 ? strikeAircraftNear(state, world, side, place) : 0
    return { meeting, worth: meeting.reduce((sum, each) => sum + each.worth, 0), strikers, ourAir: (strikers * STRIKE_WORTH * daylight) / CARRIER_DAY_HOURS }
  }
  let worst = meets(at, arrive, leave)
  // And anywhere on its way there: a convoy for Penang goes by the harbour mouth at Singapore, whatever lies at Penang.
  let passing = false
  if (way) {
    for (let time = Math.max(state.time, arrive - legHours * 3600); time < arrive; time += 3600) {
      if (time <= firstSeen) continue
      const here = meets(positionAt(time), time, time)
      if (here.worth === 0 || (worst.worth > 0 && here.worth * NEED[risk] - here.ourAir <= worst.worth * NEED[risk] - worst.ourAir)) continue
      worst = here
      passing = true
    }
  }
  const { meeting, strikers, ourAir } = worst
  // Merchantmen don't fight, however many go: they count as one.
  const ships = worthOf(Object.fromEntries(Object.entries(proposal.ships).map(([type, count]) => [type, TRANSPORTS.has(type as ShipType) ? Math.min(1, count) : count])))
  const ours = ships + ourAir
  // Carriers are a prize for what flies ashore as for his own carriers, and it is measured as theirs is.
  const ashore = (past * STRIKE_WORTH * Math.min(open, CARRIER_DAY_HOURS)) / CARRIER_DAY_HOURS
  const theirs = worst.worth + ashore
  const aircraft = [...most.values()].reduce((sum, count) => sum + count, 0)
  const enough = ours >= theirs * NEED[risk]
  const covered = aircraft < HOLDS_THE_DAY || coveredByFighters(state, world, side, at, coverFrom, [...comes.values()].reduce((sum, count) => sum + count, 0))
  // Cover over the place is cover close by; what lies further off along the way must have its own.
  if (covered) bare.close = 0
  const bareHours = bare.close + bare.far + onWay
  const underAir = aircraft < HOLDS_THE_DAY || (bareHours <= HOURS_UNDER_AIR[risk] && !(lift && bare.close > 0))
  const go = enough && underAir
  const parts: string[] = []
  meeting.sort((a, b) => b.worth - a.worth)
  if (meeting.length === 0) parts.push('no heavy enemy ship is believed near enough to meet it')
  else {
    const places = meeting.slice(0, 2).map(({ group, hours: off }) => {
      const what = describeTypes(group.types) || 'a share of his heavy ships'
      return `${what} ${group.baseId === undefined ? 'at sea' : `at ${plainName(world, group.baseId)}`}, ${Math.round(off)} hours away`
    })
    parts.push(`${passing ? 'on its way ' : ''}the enemy is believed to have ${join(places)}${meeting.length > 2 ? ', and more beyond' : ''} (worth ${round(theirs)} in all)`)
  }
  if (ashore > 0) parts.push(`${Math.round(past)} of his aircraft ashore that may sink ships are more than its carriers' fighters would stop (worth ${round(ashore)})`)
  const force = describeTypes(proposal.ships)
  parts.push(`the force has ${force || 'no fighting ship'} (worth ${round(ships)})${strikers > 0 ? `, and ${strikers} of its side's aircraft ashore can strike ships there (worth ${round(ourAir)})` : ''}${enough ? '' : `${strikers > 0 ? '; it' : ', and'} needs to be worth ${round(theirs * NEED[risk])}`}`)
  if (aircraft > 0) parts.push(`it would spend ${daylightHours} ${daylightHours === 1 ? 'hour' : 'hours'} of daylight in reach of ${aircraft} aircraft or more${aircraft < HOLDS_THE_DAY ? ', too few to stop it' : bareHours === 0 ? ', with cover of its own' : underAir ? '' : lift && bare.close > 0 ? ', and transports go nowhere near a field without cover by day' : `, ${round(bareHours)} of them without cover, and ${HOURS_UNDER_AIR[risk]} is the most it should`}`)
  const all = parts.join('; ')
  const why = `${all.charAt(0).toUpperCase()}${all.slice(1)}.`
  const weighing: Weighing = { ours: round(ours), theirs: round(theirs), aircraft, daylightHours, ...(ourAir > 0 && { ourAir: round(ourAir) }), ...(ashore > 0 && { ashore: round(ashore) }), ...(theirs > 0 && { odds: round(ours / theirs) }), go, why, ...(!enough && { wantsShips: true as const }), ...(!underAir && { wantsAir: true as const }) }
  weighed.set(weighing, { proposal, meeting })
  return weighing
}

/** So many days, in words. */
const daysOld = (seconds: number): string => {
  const days = Math.round(seconds / SECONDS_PER_DAY)
  return days <= 1 ? 'a day' : `${NUMBERS[days] ?? days} days`
}

/**
 * Notes on the weighing of an operation held back what of the enemy's it rests on, and whether it would go if what the
 * staff only supposes were not so. Returns that in words, to follow its reason, or nothing.
 */
export function restsOn(state: SimState, world: World, weighing: Weighing): string {
  const kept = weighed.get(weighing)
  if (!kept || kept.meeting.length === 0) return ''
  weighing.rests = kept.meeting.map(({ group, worth }) => ({ ...(group.baseId !== undefined && { baseId: group.baseId }), at: { ...group.at }, from: group.from, ...(group.asOf !== undefined && { asOf: group.asOf }), worth: round(worth) }))
  const doubtful = kept.meeting.map(each => each.group).find(group => doubted(state.time, group))
  if (!doubtful || !weighing.wantsShips) return ''
  const { side } = kept.proposal
  if (weigh(state, world, kept.proposal, state.estimates[side].groups.filter(group => !doubted(state.time, group))).go) weighing.goIfAbsent = true
  const at = doubtful.baseId === undefined ? undefined : plainName(world, doubtful.baseId)
  const age = doubtful.asOf === undefined ? undefined : daysOld(state.time - doubtful.asOf)
  const share = believedShare(state, doubtful)
  const parts: string[] = []
  if (doubtful.from === 'look') parts.push(`That is from a look at ${at} ${age} old.`)
  else if (doubtful.notFound) parts.push('His harbours have been looked into and they were not found: they are placed there for want of anywhere better.')
  else parts.push(age === undefined ? `They are placed at ${at} by the list: nobody has seen a heavy ship there.` : `They are only thought to be at ${at}: heavy ships were last seen there, or making for it, ${age} ago.`)
  if (share < 0.95) parts.push(`A guess so old counts for ${share > 0.6 ? 'less' : share > 0.4 ? 'about half' : 'a third'}.`)
  if (weighing.goIfAbsent) parts.push('If they are not there the staff would go.')
  return parts.join(' ')
}
