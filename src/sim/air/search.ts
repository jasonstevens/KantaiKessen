import type { AirPractice } from '../data/schema.ts'
import type { Contact } from '../detect/contacts.ts'
import type { SimState, World } from '../state.ts'
import { type Position, bearingDegrees, distanceNmi } from '../world/geometry.ts'
import { chartLon } from '../world/extent.ts'
import { lightAt, sunAltitude } from '../world/sky.ts'
import { hasCarriers, planFlight } from './flights.ts'
import { practiceFor } from './practice.ts'
import { type HomeInfo, type Ready, homeKey, readyAt } from './squadrons.ts'
import type { Home, Squadron } from './types.ts'

/**
 * The staff's searches (`doc/simulation/air.md`, "Searches"): when a force or a base looks, where, and who flies it. A
 * carrier force searches as its navy did on the day; a base, and a force without a carrier, all round.
 */

/** A home searches each morning only with the enemy's bases or forces this near. */
const SEARCH_FRONT_NMI = 1200
/** Carrier forces of a side this near one another plan one search between them (judgement). */
export const SEARCH_GROUP_NMI = 100
/** A search is laid toward a report of enemy ships no older and no further off than this (judgement). */
const SEARCH_REPORT_SECONDS = 24 * 3600
const SEARCH_REPORT_NMI = 800
/** The most floatplanes one ship gives to a search: Tone and Chikuma gave two each at Midway. */
const FLOATPLANES_A_SHIP = 2
/** A floatplane flies one of a carrier force's full lines if its radius is at least this share of the search's range. */
const FULL_LINE_SHARE = 0.9
/** A search has at least this many lines. */
const FEWEST_LINES = 3
/** The most aircraft a base sends, and a force without a carrier: enough that the legs' far ends lie about a hundred miles apart. */
const BASE_SEARCH = 22
const FORCE_SEARCH = 12
/** The most of its bombers a base gives to a search: Rabaul's three and four at Coral Sea; judgement for other bases. */
const BASE_BOMBERS_ON_SEARCH = 4
/**
 * One that no flying boats search for gives its long-ranged bombers to the work: Espiritu Santo's B-17s flew eight searches a day in October 1942,
 * of eleven hours each, nine at the most, until a quarter of the effort was asked for as the limit (Craven and Cate, vol. IV, ch. 3).
 */
const BOMBERS_FOR_BOATS = 8
const BOMBERS_FOR_BOATS_SHARE = 0.25
/**
 * How far flying boats search, where their radius lets them: Midway's went to 700 miles. So do long-ranged bombers in their place: the B-17s 800 miles from
 * Espiritu Santo, and the Navy's Liberators 700 from Wakde (Smith, "The Approach to the Philippines", ch. 15). Others go no further than 300.
 */
const FLYING_BOAT_SEARCH_NMI = 700
const OTHER_SEARCH_NMI = 300
/** A bomber of this radius or more is long-ranged: Japan's land attack planes, and the heavy bombers (judgement). */
const LONG_RADIUS_NMI = 500
/** An aircraft of less radius than this is no use on a search all round. */
const LEAST_RADIUS_NMI = 150

export interface SearchHome {
  home: Home
  info: HomeInfo
  squadrons: Squadron[]
}

/** The homes that search together: a base, a force, or carrier forces near one another. */
export interface SearchGroup {
  /** What each force or base in it is remembered by as having searched (`SimState.airDays`). */
  keys: string[]
  at: Position
  carriers: boolean
  homes: SearchHome[]
}

/** The local time at a longitude in days from the epoch, by the chart's longitude so that the day doesn't turn over at the date line. */
export function localDays(time: number, lon: number): number {
  return (time + (chartLon(lon) / 15) * 3600) / 86400
}

/** Carrier forces of a side near one another are one group for a search; the rest search on their own. */
export function gatherSearches(groups: readonly SearchGroup[]): SearchGroup[] {
  const gathered: SearchGroup[] = []
  for (const group of groups) {
    const near = group.carriers ? gathered.find(other => other.carriers && other.homes[0]?.info.side === group.homes[0]?.info.side && distanceNmi(other.at, group.at) <= SEARCH_GROUP_NMI) : undefined
    if (near) {
      near.keys.push(...group.keys)
      near.homes.push(...group.homes)
    } else gathered.push({ ...group, keys: [...group.keys], homes: [...group.homes] })
  }
  return gathered
}

/** The day a group's next search would be for, counted from the epoch, a half more for the second after noon. */
function searchDay(state: SimState, group: SearchGroup): number {
  const local = localDays(state.time, group.at.lon)
  // A force at sea searches again after noon, as carriers did: one that came up during the forenoon has not yet looked round it.
  const afternoon = local - Math.floor(local) >= 0.5 && !group.homes.some(each => each.info.kind === 'base')
  return Math.floor(local) + (afternoon ? 0.5 : 0)
}

/** Notes that a force has flown its search for now, so that its staff doesn't fly another. */
export function markSearched(state: SimState, key: string, at: Position): void {
  const local = localDays(state.time, at.lon)
  state.airDays[key] = Math.floor(local) + (local - Math.floor(local) >= 0.5 ? 0.5 : 0)
}

/** Whether a group's search, at first light or a force at sea's second after noon, is still to fly with light for it and an enemy to look for. */
export function searchDue(state: SimState, group: SearchGroup, enemy: readonly Position[]): boolean {
  const { at } = group
  const day = searchDay(state, group)
  const afternoon = day % 1 !== 0
  const { level } = lightAt(state.time, at)
  // One force's search does for those near it.
  if (group.keys.some(key => state.airDays[key] === day) || (afternoon ? level !== 'day' : level === 'night') || sunAltitude(state.time + (afternoon ? 4 : 6) * 3600, at) <= 0) return false
  return enemyNear(at, enemy)
}

const enemyNear = (at: Position, enemy: readonly Position[]): boolean => enemy.some(position => Math.abs(position.lat - at.lat) < 25 && distanceNmi(position, at) < SEARCH_FRONT_NMI)

/** Flies a group's search. */
export function planSearch(state: SimState, world: World, group: SearchGroup, contacts: readonly Contact[]): void {
  const day = searchDay(state, group)
  const flown = group.carriers ? carrierSearch(state, world, group, contacts) : allRound(state, world, group.homes)
  if (flown) for (const key of group.keys) state.airDays[key] = day
}

/** Whether a side has flying boats at a base, or at another as near to it as they search. */
function boatsNear(state: SimState, world: World, { position, side }: HomeInfo): boolean {
  return state.squadrons.some(({ aircraft, home, side: whose, strength }) => {
    const at = whose === side && strength > 0 && 'baseId' in home && world.data.aircraft[aircraft]?.role === 'flyingBoat' ? world.data.bases[home.baseId]?.position : undefined
    return at !== undefined && distanceNmi(at, position) <= FLYING_BOAT_SEARCH_NMI
  })
}

/** A base's search or a surface force's: its scouts fan out all round, each squadron's over its own part of the circle. True if any went. */
function allRound(state: SimState, world: World, homes: readonly SearchHome[]): boolean {
  const base = homes.some(each => each.info.kind === 'base')
  const scouts: { ready: Ready; count: number }[] = []
  let total = 0
  let bombers = 0
  const alone = base && homes[0] !== undefined && !boatsNear(state, world, homes[0].info)
  const long = (ready: Ready): boolean => alone && ready.aircraft.role === 'levelBomber' && ready.aircraft.radiusNmi >= LONG_RADIUS_NMI
  const longs = alone ? homes.reduce((sum, { info, squadrons }) => sum + readyAt(state, world, info, squadrons).reduce((all, ready) => all + (long(ready) ? ready.count : 0), 0), 0) : 0
  const most = Math.max(BASE_BOMBERS_ON_SEARCH, Math.min(BOMBERS_FOR_BOATS, Math.floor(longs * BOMBERS_FOR_BOATS_SHARE)))
  for (const role of ['seaplane', 'bomber'] as const) {
    if (role === 'bomber' && !base) break
    for (const { info, squadrons } of homes) {
      for (const ready of readyAt(state, world, info, squadrons)) {
        const kind = ready.aircraft.role
        const fits = role === 'seaplane' ? kind === 'flyingBoat' || kind === 'floatplane' : kind === 'levelBomber' || kind === 'diveBomber' || kind === 'torpedoBomber'
        if (!fits || ready.aircraft.radiusNmi < LEAST_RADIUS_NMI) continue
        const count = Math.min((base ? BASE_SEARCH : FORCE_SEARCH) - total, ready.count, role === 'bomber' ? (long(ready) ? most : BASE_BOMBERS_ON_SEARCH) - bombers : Infinity, base ? Infinity : 4)
        if (count <= 0) continue
        scouts.push({ ready, count })
        total += count
        if (role === 'bomber') bombers += count
      }
    }
  }
  if (total === 0) return false
  let from = 0
  for (const { ready, count } of scouts) {
    const width = (360 * count) / total
    planFlight(state, world, ready.squadron.side, { mission: 'search', parts: [{ squadronId: ready.squadron.id, count }], search: { fromBearing: from, toBearing: (from + width) % 360, rangeNmi: Math.min(ready.aircraft.radiusNmi, ready.aircraft.role === 'flyingBoat' || long(ready) ? FLYING_BOAT_SEARCH_NMI : OTHER_SEARCH_NMI) }, staff: true })
    from += width
  }
  return true
}

/** Which way a group's search is laid: toward the latest report of enemy ships, carriers before others, or along its own course. */
export function searchAxis(state: SimState, group: SearchGroup, contacts: readonly Contact[]): { bearing: number; report: boolean } {
  let best: Contact | undefined
  for (const contact of contacts) {
    if (state.time - contact.lastSeen > SEARCH_REPORT_SECONDS || distanceNmi(group.at, contact.position) > SEARCH_REPORT_NMI) continue
    // Submarines are no carrier force's search.
    const types = Object.entries(contact.estimate.types ?? {})
    if (types.length > 0 && types.every(([type, count]) => type === 'submarine' || count === 0)) continue
    const carriers = hasCarriers(contact.estimate)
    const before = best !== undefined && hasCarriers(best.estimate)
    if (!best || (carriers && !before) || (carriers === before && contact.lastSeen > best.lastSeen)) best = contact
  }
  if (best) return { bearing: bearingDegrees(group.at, best.position), report: true }
  const info = group.homes[0]?.info
  const taskForce = info && info.kind !== 'base' ? info.taskForce : undefined
  const next = taskForce?.route[0]
  return { bearing: next && distanceNmi(group.at, next) > 1e-6 ? bearingDegrees(group.at, next) : (taskForce?.heading ?? 0), report: false }
}

/** A line of a carrier force's search and the aircraft told off for it. */
interface Line {
  bearing: number
  ready: Ready
  count: number
  rangeNmi: number
}

/** The aircraft a group's practice puts on its search, a line's worth at a time, the first called on first. */
function scoutsOf(state: SimState, world: World, group: SearchGroup, practice: AirPractice, wanted: number): { full: { ready: Ready; count: number }[]; short: { ready: Ready; count: number }[] } {
  const { search } = practice
  const full: { ready: Ready; count: number }[] = []
  const short: { ready: Ready; count: number }[] = []
  const at = group.homes.map(each => ({ ...each, ready: readyAt(state, world, each.info, each.squadrons) }))
  const deck = at.filter(each => each.info.kind === 'carrier')
  /** Takes a line's aircraft from each home by turns until enough lines are found or there is no more to take. */
  const byTurns = (homes: { ready: Ready[]; most: number }[], take: (ready: Ready, count: number) => void, lines: () => boolean): void => {
    const left = homes.map(({ ready, most }) => ({ ready: ready.map(each => ({ ...each })), most }))
    for (let went = true; went && lines(); ) {
      went = false
      for (const each of left) {
        const squadron = each.ready.toSorted((a, b) => b.count - a.count)[0]
        const count = Math.min(search.perLine, squadron?.count ?? 0, each.most)
        if (!squadron || count <= 0 || !lines()) continue
        take(squadron, count)
        squadron.count -= count
        each.most -= count
        went = true
      }
    }
  }
  const more = (): boolean => full.length < wanted
  for (const who of search.flownBy) {
    if (who === 'floatplane') {
      const seaplanes = at.map(each => each.ready.filter(ready => ready.aircraft.role === 'floatplane'))
      const long = (ready: Ready): boolean => ready.aircraft.radiusNmi >= search.rangeNmi * FULL_LINE_SHARE
      byTurns(seaplanes.map(ready => ({ ready: ready.filter(long), most: FLOATPLANES_A_SHIP })), (ready, count) => full.push({ ready, count }), more)
      byTurns(seaplanes.map(ready => ({ ready: ready.filter(each => !long(each)), most: FLOATPLANES_A_SHIP })), (ready, count) => short.push({ ready, count }), () => short.length < wanted)
      continue
    }
    const role = who === 'carrierAttack' ? 'torpedoBomber' : 'diveBomber'
    let homes = deck.map(each => ({ ready: each.ready.filter(ready => ready.aircraft.role === role), most: search.carrierAircraft }))
    const readyIn = (each: { ready: Ready[] }): number => each.ready.reduce((sum, ready) => sum + ready.count, 0)
    if (search.dutyCarrier) {
      // The first by id with enough for it, or failing that the one with most.
      const enough = Math.min(search.carrierAircraft, (wanted - full.length) * search.perLine)
      const duty = homes.find(each => readyIn(each) >= enough) ?? homes.toSorted((a, b) => readyIn(b) - readyIn(a))[0]
      homes = duty ? [duty] : []
    }
    let given = 0
    byTurns(homes, (ready, count) => {
      given += count
      full.push({ ready, count })
    }, () => more() && given < search.carrierAircraft)
  }
  return { full, short }
}

interface Plan {
  search: AirPractice['search']
  from: number
  to: number
  apart: number
  lines: Line[]
}

/**
 * A carrier force's search by its navy's practice on the day: so many lines over a sector laid about its axis, the
 * longest-legged aircraft on the lines nearest the axis.
 */
function linesOf(state: SimState, world: World, group: SearchGroup, contacts: readonly Contact[]): Plan | undefined {
  const practice = carrierPractice(state, world, group)
  if (!practice) return undefined
  const { search } = practice
  const local = localDays(state.time, group.at.lon)
  const axis = searchAxis(state, group, contacts)
  const farthest = Math.max(search.rangeNmi, (local - Math.floor(local) >= 0.5 && search.afternoonRangeNmi) || 0, (axis.report && search.reportRangeNmi) || 0)
  const sector = axis.report ? search.sectorWithReport : search.sectorWithout
  const wanted = Math.max(FEWEST_LINES, Math.round(sector / search.lineDegrees))
  const homes = group.homes.toSorted((a, b) => homeKey(a.home).localeCompare(homeKey(b.home)))
  const { full, short } = scoutsOf(state, world, { ...group, homes }, practice, wanted)
  const scouts = [...full.toSorted((a, b) => b.ready.aircraft.radiusNmi - a.ready.aircraft.radiusNmi), ...short].slice(0, wanted)
  if (scouts.length === 0) return undefined
  // With too few aircraft for its lines, the same sector is searched on fewer, further apart.
  const apart = sector / scouts.length
  const from = (axis.bearing - sector / 2 + 720) % 360
  const to = sector >= 360 ? from : (from + sector) % 360
  const bearings = scouts.map((_, index) => (from + apart * (index + 0.5)) % 360)
  const off = (bearing: number): number => Math.abs(((bearing - axis.bearing + 540) % 360) - 180)
  const lines = bearings.toSorted((a, b) => off(a) - off(b)).map((bearing, index): Line => {
    const scout = scouts[index] as (typeof scouts)[number]
    return { bearing, ...scout, rangeNmi: Math.min(farthest, scout.ready.aircraft.radiusNmi) }
  })
  return { search, from, to, apart, lines }
}

/** The practice a carrier force searches by: its first carrier's navy's. */
function carrierPractice(state: SimState, world: World, group: SearchGroup): AirPractice | undefined {
  const first = group.homes.filter(each => each.info.kind === 'carrier').toSorted((a, b) => homeKey(a.home).localeCompare(homeKey(b.home)))[0]
  return first && practiceFor(state, world, first.home)
}

/** Flies a carrier force's search at first light. True if any went. */
function carrierSearch(state: SimState, world: World, group: SearchGroup, contacts: readonly Contact[]): boolean {
  const plan = linesOf(state, world, group, contacts)
  if (plan) flyLines(state, world, plan)
  return plan !== undefined
}

/** A catapult takes this long to arm and get its aircraft away, allowed for in the dark (judgement). */
const DARK_START_SECONDS = 900

/**
 * The first of a search in two phases, where the navy flies one (Japan from May 1943): down each line whose aircraft
 * can leave in the dark, off a catapult, one goes early enough to be at its end as the light comes. It sees its way
 * home by day; what it passed in the dark the second, at first light, looks over (`planSearch`). A line only a deck's
 * aircraft can fly is flown once. No more than half of a ship's floatplanes go, so that there is a second for each.
 */
export function planDarkPhase(state: SimState, world: World, group: SearchGroup, contacts: readonly Contact[], enemy: readonly Position[]): void {
  if (carrierPractice(state, world, group)?.search.phases !== 2 || !enemyNear(group.at, enemy)) return
  const plan = linesOf(state, world, group, contacts)
  if (!plan) return
  // What each squadron had ready: what its lines took, and what they left of it.
  const had = new Map<number, number>()
  for (const { ready, count } of plan.lines) had.set(ready.squadron.id, (had.get(ready.squadron.id) ?? ready.count) + count)
  const taken = new Map<number, number>()
  const early = plan.lines.filter(line => {
    if (line.ready.aircraft.role !== 'floatplane') return false
    const gone = (taken.get(line.ready.squadron.id) ?? 0) + line.count
    if (gone > (had.get(line.ready.squadron.id) as number) / 2) return false
    taken.set(line.ready.squadron.id, gone)
    return true
  })
  if (early.length === 0) return
  const out = Math.max(...early.map(line => line.rangeNmi / line.ready.aircraft.cruiseKnots)) * 3600
  const there = state.time + DARK_START_SECONDS + out
  // Dawn is the light it is to meet, not the evening's.
  if (lightAt(there, group.at).level === 'night' || sunAltitude(there + 600, group.at) <= sunAltitude(there, group.at)) return
  const day = Math.floor(localDays(there, group.at.lon))
  if (group.keys.some(key => state.airDays[`dark:${key}`] === day)) return
  flyLines(state, world, { ...plan, lines: early })
  for (const key of group.keys) state.airDays[`dark:${key}`] = day
}

/** Sends the lines of a search off, one flight for each squadron: its lines leave the deck together. */
function flyLines(state: SimState, world: World, { search, from, to, apart, lines }: Plan): void {
  const bySquadron = new Map<number, Line[]>()
  for (const line of lines) bySquadron.set(line.ready.squadron.id, [...(bySquadron.get(line.ready.squadron.id) ?? []), line])
  for (const flown of bySquadron.values()) {
    const { ready, rangeNmi } = flown[0] as Line
    // A carrier's own dive bombers go armed where their navy's scouts attacked what they found.
    const armed = search.onContact === 'attack' && ready.aircraft.role === 'diveBomber' && search.scoutBombKg !== undefined
    planFlight(state, world, ready.squadron.side, {
      mission: 'search',
      parts: [{ squadronId: ready.squadron.id, count: flown.reduce((sum, line) => sum + line.count, 0) }],
      search: { fromBearing: from, toBearing: to, rangeNmi, bearings: flown.map(line => line.bearing), apart, perLine: search.perLine },
      ...(armed && { bombKg: search.scoutBombKg as number }),
      staff: true,
    })
  }
}
