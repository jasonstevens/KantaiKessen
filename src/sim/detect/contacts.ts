import type { SimTime } from '../core/clock.ts'
import { speedMade } from '../air/advance.ts'
import { SHADOW_SECONDS, airSightNmi } from '../air/flights.ts'
import { passReport, plotTrack } from '../air/navigation.ts'
import { homeInfo, isAirborne } from '../air/squadrons.ts'
import { shadow } from '../air/staff.ts'
import type { Flight } from '../air/types.ts'
import { nextRandom } from '../core/random.ts'
import { timeOfDate } from '../data/check.ts'
import type { GameData, ShipType } from '../data/schema.ts'
import { GLOW_NMI, glowing } from '../combat/light.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import type { SimState, World } from '../state.ts'
import { SIDES, type Side, type TaskForce } from '../unit/taskForce.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'
import { nearbyOf } from '../world/nearby.ts'
import { lightAt } from '../world/sky.ts'
import { weatherAt } from '../world/weather.ts'
import { sightedAgain } from './claims.ts'
import { type Estimate, type Message, tell } from './messages.ts'
import { BASE_LOOKOUT_M, type ContactLevel, LEVEL_RANK, lookoutHeightM, radarRangeNmi, sightingRanges } from './sighting.ts'
import { isLargeForce } from './weight.ts'

/**
 * What one side knows of an enemy task force: where it was last reported, when, how well it was made out and by
 * what. The side's view is built from this, never from the task force itself.
 */
/** An aircraft's report puts a ship up a class about one time in four: a destroyer a cruiser, a cruiser a battleship. */
export const HEAVIER: Partial<Record<ShipType, ShipType>> = { destroyer: 'lightCruiser', heavyCruiser: 'battleship', lightCruiser: 'heavyCruiser' }

/** A count of ships by type as an aircraft reports it. Which types it gets wrong is fixed for a contact or a look, so the report doesn't flicker. */
export function garbled(types: Partial<Record<ShipType, number>>, reportId: number): Partial<Record<ShipType, number>> {
  const reported: Partial<Record<ShipType, number>> = {}
  Object.entries(types).forEach(([type, count], index) => {
    const as = (reportId * 7 + index * 3) % 4 === 0 ? HEAVIER[type as ShipType] ?? (type as ShipType) : (type as ShipType)
    reported[as] = (reported[as] ?? 0) + count
  })
  return reported
}

export interface Contact {
  id: number
  /** The side that holds it. */
  side: Side
  /** The task force it is, which the holder is never told. */
  taskForceId: number
  /** The best it has been made out. */
  level: ContactLevel
  by: 'aircraft' | 'radar' | 'sound' | 'visual'
  firstSeen: SimTime
  lastSeen: SimTime
  /** Whether it is in sight or on a screen now. */
  held: boolean
  /** Where it was last reported, which is a little off the truth. */
  position: Position
  /** Its course and speed when last made out well enough to tell them. */
  heading?: number
  speedKnots?: number
  /** The first fix of the present run of reports: where it was reported and when (`air/navigation.ts`). */
  fix?: { position: Position; time: SimTime }
  /** Its course and speed made good between that fix and the last report, once they are far enough apart. */
  madeGood?: { heading: number; speedKnots: number }
  estimate: Estimate
  /** Its side has been told of it as a large force. */
  toldLarge?: true
}

/** Sightings are worked out this often. */
export const DETECT_EVERY_SECONDS = 300
/** A contact not seen for this long is no longer held, and one not seen for this long is forgotten. */
export const LOST_AFTER_SECONDS = 900
export const FORGOTTEN_AFTER_SECONDS = 72 * 3600
/** One found again this long after it was last seen is news again. */
const NEWS_AGAIN_SECONDS = 24 * 3600
/** Nothing is sighted or found by radar further off than this, in degrees of latitude, so pairs further apart are skipped. */
export const FURTHEST_DEGREES = 0.6
/** The same in degrees of longitude for any place within that of a latitude, with a tenth over: a cheap test before the distance is worked out. */
const furthestDegreesEast = (lat: number): number => (FURTHEST_DEGREES * 1.1) / Math.max(0.01, Math.cos(((Math.min(89, Math.abs(lat)) + FURTHEST_DEGREES) * Math.PI) / 180))

/** A reported position is off by up to this share of the range it was reported from. */
const POSITION_ERROR: Record<ContactLevel, number> = { detected: 0.08, classified: 0.03, identified: 0.01 }

/** The radar a ship carries on a day: the range of her best set against a large ship, 0 with none. */
const fits = new WeakMap<GameData, Map<string, { from: SimTime; until: SimTime; rangeNmi: number; gunnery: boolean; laying: boolean }[]>>()

/**
 * The radar a ship carries on a day: how far her best set finds a large ship, whether any set can give her guns a
 * range, and whether one made to lay guns can.
 */
export function radarFit(data: GameData, shipId: string, time: SimTime): { rangeNmi: number; gunnery: boolean; laying: boolean } {
  const rangeNmi = radarOf(data, shipId, time)
  let gunnery = false
  let laying = false
  for (const set of fits.get(data)?.get(shipId) ?? []) if (set.from <= time && time < set.until && set.gunnery) {
    gunnery = true
    laying ||= set.laying
  }
  return { rangeNmi, gunnery, laying }
}

function radarOf(data: GameData, shipId: string, time: SimTime): number {
  let byShip = fits.get(data)
  if (!byShip) {
    byShip = new Map()
    for (const [id, ship] of Object.entries(data.ships)) {
      const sets = (ship.sensors ?? []).flatMap(fit => {
        const sensor = data.sensors[fit.sensor]
        // A fire-control set lays the guns and searches for nothing.
        return sensor ? [{ from: timeOfDate(fit.from), until: fit.until ? timeOfDate(fit.until) : Infinity, rangeNmi: sensor.role === 'fireControl' ? 0 : sensor.surfaceRangeNmi, gunnery: sensor.role !== 'airSearch', laying: sensor.role === 'fireControl' }] : []
      })
      if (sets.length > 0) byShip.set(id, sets)
    }
    fits.set(data, byShip)
  }
  let best = 0
  for (const set of byShip.get(shipId) ?? []) if (set.from <= time && time < set.until) best = Math.max(best, set.rangeNmi)
  return best
}

/**
 * What a submarine sees and hears. Her lookouts found ships at 6 to 9 miles before she had radar, whatever the geometry
 * allows, and her periscope swept a lane under ten miles wide (`doc/data/sources.md`, "Submarine practice").
 */
const BOAT_SEES_NMI = 9
const PERISCOPE_SEES_NMI = 6
const PERISCOPE_M = 1.5
/** How far off she hears a force's screws under water: one ship or a few, and four or more. Judgement: I-11 and I-19 (twice) heard the carriers they went for before they saw them. */
const HEARS_NMI = { few: 3, many: 6 }
const MANY_SHIPS = 4
/** Ships' lookouts sight a submarine on the surface by day no further off than this. Judgement. */
const BOAT_SEEN_NMI = 8

interface Observer {
  position: Position
  lookoutM: number
  radarNmi: number
  /** A submarine's lookouts see no further than this, and under water she hears this far; down deep she sees nothing. */
  seesNmi?: number
  hears?: true
  /** An aircraft, which sees by its own rule. */
  flight?: Flight
}

function observersOf(state: SimState, world: World, side: Side): Observer[] {
  const observers: Observer[] = []
  for (const taskForce of state.taskForces) {
    if (taskForce.side !== side) continue
    // A boat has only her periscope and what she hears once she is down, and only that when she is deep.
    if (taskForce.submerged === true) {
      if (taskForce.shipIds.length > 0) observers.push({ position: taskForce.position, lookoutM: taskForce.deep ? 0 : PERISCOPE_M, radarNmi: 0, seesNmi: taskForce.deep ? 0 : PERISCOPE_SEES_NMI, hears: true })
      continue
    }
    let lookoutM = 0
    let radarNmi = 0
    for (const id of taskForce.shipIds) {
      const shipClass = classOf(world.data, id)
      if (shipClass) lookoutM = Math.max(lookoutM, lookoutHeightM(shipClass.type))
      radarNmi = Math.max(radarNmi, radarOf(world.data, id, state.time))
    }
    if (lookoutM > 0) observers.push({ position: taskForce.position, lookoutM, radarNmi, ...(taskForce.submerged === false && { seesNmi: BOAT_SEES_NMI }) })
  }
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side === side && record) observers.push({ position: record.position, lookoutM: BASE_LOOKOUT_M, radarNmi: 0 })
  }
  for (const flight of state.flights) if (flight.side === side && isAirborne(flight) && flight.phase !== 'formingUp') observers.push({ position: flight.position, lookoutM: 0, radarNmi: 0, flight })
  return observers
}

/** The types of a task force's ships, each with how many. */
function typesOf(data: GameData, taskForce: TaskForce): Partial<Record<ShipType, number>> {
  const types: Partial<Record<ShipType, number>> = {}
  for (const id of taskForce.shipIds) {
    const shipClass = classOf(data, id)
    if (shipClass) types[shipClass.type] = (types[shipClass.type] ?? 0) + 1
  }
  return types
}

interface Sighting {
  level: ContactLevel
  by: 'aircraft' | 'radar' | 'sound' | 'visual'
  rangeNmi: number
  flight?: Flight
}

/**
 * The best any of a side's observers makes of an enemy task force just now, if any makes it out at all. `glow`: it is
 * fighting by night, so its gunfire, searchlights, fires or star shell show from further than its ships would.
 */
const UNSEEN = { detected: -1, classified: -1, identified: -1 }
/** A force no faster than this makes too little noise to be heard. */
const QUIET_KNOTS = 3
function sight(state: SimState, data: GameData, side: Side, observers: readonly Observer[], target: TaskForce, types: ShipType[], glow: () => boolean): Sighting | undefined {
  let best: Sighting | undefined
  let conditions: { light: ReturnType<typeof lightAt>; weather: ReturnType<typeof weatherAt> } | undefined
  const { lat, lon } = target.position
  const furthestEast = furthestDegreesEast(lat)
  for (const observer of observers) {
    if (Math.abs(observer.position.lat - lat) > FURTHEST_DEGREES) continue
    const east = Math.abs(observer.position.lon - lon)
    if (east > furthestEast && 360 - east > furthestEast) continue
    const rangeNmi = distanceNmi(observer.position, target.position)
    if (rangeNmi > FURTHEST_DEGREES * 60) continue
    conditions ??= { light: lightAt(state.time, target.position), weather: weatherAt(state.seed, state.time, target.position) }
    let level: ContactLevel | undefined
    let by: Contact['by'] = 'visual'
    if (observer.flight) {
      // From the air a force is seen as far as the air is clear, and its ships told apart from nearer in; never by name.
      const reach = airSightNmi(state, observer.position, observer.flight.mission === 'search' || observer.flight.mission === 'look')
      if (rangeNmi <= reach) {
        level = rangeNmi <= reach * 0.4 ? 'classified' : 'detected'
        if (!best || LEVEL_RANK[level] > LEVEL_RANK[best.level]) best = { level, by: 'aircraft', rangeNmi, flight: observer.flight }
      }
      continue
    }
    // The largest ship is seen first; every type present can be told once any is.
    const looks = rangeNmi <= (observer.seesNmi ?? Infinity) && (target.submerged === undefined || rangeNmi <= BOAT_SEEN_NMI)
    for (const type of types) {
      const ranges = !looks ? UNSEEN : sightingRanges(observer.lookoutM, side, type, conditions.light, conditions.weather)
      const seen: ContactLevel | undefined = rangeNmi <= ranges.identified ? 'identified' : rangeNmi <= ranges.classified ? 'classified' : rangeNmi <= ranges.detected ? 'detected' : undefined
      if (seen && (!level || LEVEL_RANK[seen] > LEVEL_RANK[level])) level = seen
      if (!level && observer.radarNmi > 0 && rangeNmi <= radarRangeNmi(observer.radarNmi, type)) {
        level = 'detected'
        by = 'radar'
      }
    }
    if (!level && observer.hears && target.submerged !== true && rangeNmi <= (target.shipIds.length >= MANY_SHIPS ? HEARS_NMI.many : HEARS_NMI.few) && speedMade(state, data, target) > QUIET_KNOTS) {
      level = 'detected'
      by = 'sound'
    }
    if (!level && observer.lookoutM > 0 && looks && conditions.light.daylight < 0.5 && rangeNmi <= Math.min(GLOW_NMI, conditions.weather.visibilityNmi) && glow()) level = 'detected'
    if (level && (!best || LEVEL_RANK[level] > LEVEL_RANK[best.level] || (level === best.level && rangeNmi < best.rangeNmi))) best = { level, by, rangeNmi }
  }
  return best
}

function estimateOf(state: SimState, world: World, target: TaskForce, level: ContactLevel, fromAir?: number): Estimate {
  if (level === 'identified') return { count: target.shipIds.length, types: typesOf(world.data, target), shipIds: [...target.shipIds] }
  if (level === 'classified') return { count: target.shipIds.length, types: fromAir === undefined ? typesOf(world.data, target) : garbled(typesOf(world.data, target), fromAir) }
  // Hull down or a blur on a screen: the count is a guess, off by up to a third.
  const guess = Math.round(target.shipIds.length * (0.67 + 0.66 * nextRandom(state.random, state.seed, 'detect')))
  return { count: Math.max(1, guess) }
}

/** An aircraft of a side's on patrol against submarines has come on boats of the enemy's: reported where they were (`air/antiSubmarine.ts`). */
export function reportBoats(state: SimState, side: Side, boats: TaskForce): void {
  const known = state.contacts.find(contact => contact.side === side && contact.taskForceId === boats.id)
  const estimate: Estimate = { count: boats.shipIds.length, types: { submarine: boats.shipIds.length } }
  if (known) {
    Object.assign(known, { lastSeen: state.time, position: { ...boats.position }, estimate, ...(known.level === 'detected' && { level: 'classified', by: 'aircraft' }) })
    return
  }
  const contact: Contact = { id: state.nextId++, side, taskForceId: boats.id, level: 'classified', by: 'aircraft', firstSeen: state.time, lastSeen: state.time, held: false, position: { ...boats.position }, estimate }
  state.contacts.push(contact)
  tell(state, { side, kind: 'contactSighted', contactId: contact.id, position: { ...contact.position }, estimate, by: 'aircraft' })
}

/**
 * What a side is told of a contact by: large, where it is new as such or found again after a day; or found again within
 * the day, which the chart shows and is no news. `goneSeconds` is how long it had been out of sight.
 */
function sightingNews(contact: Contact, found: Message['found'], goneSeconds: number): Pick<Message, 'alertKind' | 'found'> {
  const longGone = found === 'again' && goneSeconds >= NEWS_AGAIN_SECONDS
  const large = isLargeForce(contact.estimate) && (!contact.toldLarge || longGone)
  if (large) contact.toldLarge = true
  return { ...(found && { found }), ...(large ? { alertKind: 'largeForceSighted' } : found === 'again' && !longGone && { alertKind: 'contactRegained' }) }
}

/** Works out what each side sights of the other, and keeps its contacts. */
export function detect(state: SimState, world: World): void {
  const ships = shipsById(state)
  for (const side of SIDES) {
    const observing = nearbyOf(observersOf(state, world, side), FURTHEST_DEGREES, furthestDegreesEast)
    for (const target of state.taskForces) {
      // A boat that is down is not seen.
      if (target.side === side || target.submerged) continue
      const observers = observing(target.position)
      if (observers.length === 0) continue
      const types = Object.keys(typesOf(world.data, target)) as ShipType[]
      if (types.length === 0) continue
      let glows: boolean | undefined
      const glow = (): boolean => (glows ??= glowing(state, target.shipIds.flatMap(id => ships.get(id) ?? []), target.position))
      const sighting = sight(state, world.data, side, observers, target, types, glow)
      if (!sighting) continue
      let contact = state.contacts.find(candidate => candidate.side === side && candidate.taskForceId === target.id)
      // An aircraft's report is out by its own navigation as well: more the further it has flown.
      const flown = sighting.flight ? distanceNmi(homeInfo(state, world, sighting.flight.home)?.position ?? sighting.flight.position, sighting.flight.position) : 0
      const error = sighting.rangeNmi * POSITION_ERROR[sighting.level] + (sighting.flight ? 5 + 0.04 * flown : 0)
      if (sighting.flight) shadow(state, sighting.flight, target.id, SHADOW_SECONDS)
      const reported = destination(
        target.position,
        nextRandom(state.random, state.seed, 'detect') * 360,
        error * nextRandom(state.random, state.seed, 'detect'),
      )
      if (!contact) {
        contact = {
          id: state.nextId++,
          side,
          taskForceId: target.id,
          level: sighting.level,
          by: sighting.by,
          firstSeen: state.time,
          lastSeen: state.time,
          held: true,
          position: reported,
          estimate: { count: 0 },
        }
        contact.estimate = estimateOf(state, world, target, sighting.level, sighting.by === 'aircraft' ? contact.id : undefined)
        state.contacts.push(contact)
        if (contact.level === 'identified') sightedAgain(state, world, contact)
        tell(state, { side, kind: 'contactSighted', contactId: contact.id, position: reported, estimate: contact.estimate, by: sighting.by, ...sightingNews(contact, undefined, 0) })
      } else {
        const better = LEVEL_RANK[sighting.level] > LEVEL_RANK[contact.level]
        const regained = !contact.held
        const goneSeconds = state.time - contact.lastSeen
        if (better) {
          contact.level = sighting.level
          contact.by = sighting.by
        }
        // What is seen now replaces what was known, where it is seen at least as well: ships may have joined or left.
        if (better || LEVEL_RANK[sighting.level] === LEVEL_RANK[contact.level]) {
          if (sighting.level !== 'detected' || better) contact.estimate = estimateOf(state, world, target, contact.level, contact.by === 'aircraft' ? contact.id : undefined)
          if (contact.level === 'identified') sightedAgain(state, world, contact)
        }
        plotTrack(contact, reported, state.time)
        contact.held = true
        contact.lastSeen = state.time
        contact.position = reported
        const sighted = { side, contactId: contact.id, position: reported, estimate: contact.estimate, by: sighting.by }
        if (better && contact.level === 'identified') {
          const { alertKind } = sightingNews(contact, regained ? 'again' : 'madeOut', goneSeconds)
          tell(state, { ...sighted, kind: 'contactIdentified', ...(alertKind === 'largeForceSighted' && { alertKind }) })
        } else if (regained) tell(state, { ...sighted, kind: 'contactSighted', ...sightingNews(contact, 'again', goneSeconds) })
        else if (!contact.toldLarge && isLargeForce(contact.estimate)) tell(state, { ...sighted, kind: 'contactSighted', ...sightingNews(contact, 'madeOut', goneSeconds) })
      }
      if (sighting.level !== 'detected') {
        // Her ships made out, her course and speed told: the scouts that hold her stand off again (`air/flights.ts`).
        for (const flight of state.flights) if (flight.side === side && flight.shadowing?.taskForceId === target.id) flight.shadowing.closed = true
        contact.heading = target.heading
        contact.speedKnots = speedMade(state, world.data, target)
      }
      passReport(state, contact)
    }
  }
  for (const contact of state.contacts) {
    if (contact.held && state.time - contact.lastSeen >= LOST_AFTER_SECONDS) {
      contact.held = false
      tell(state, { side: contact.side, kind: 'contactLost', contactId: contact.id, position: contact.position, estimate: contact.estimate })
    }
  }
  state.contacts = state.contacts.filter(contact => state.time - contact.lastSeen < FORGOTTEN_AFTER_SECONDS)
}
