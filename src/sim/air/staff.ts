import { timeOfDate } from '../data/check.ts'
import type { Aircraft, ShipType } from '../data/schema.ts'
import type { Contact } from '../detect/contacts.ts'
import { tell } from '../detect/messages.ts'
import type { SimState, World } from '../state.ts'
import { objectivesOfShip, reportedObjectiveWeight } from '../unit/admiral.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, distanceNmi } from '../world/geometry.ts'
import { type Light, lightAt, sunAltitude } from '../world/sky.ts'
import { strikeAim } from './aim.ts'
import { deckOf, deckSeconds, hasCarriers, planFlight, rolesOf, strikePace } from './flights.ts'
import { type HomeInfo, airOrderOf, available, cannotOperate, chance, flightCount, homeFields, homeInfo, homeKey, isAirborne, lose, partsOf, roll, staffRuns } from './squadrons.ts'
import type { Flight, FlightPart, Home, Squadron } from './types.ts'

/** Lookouts make out aircraft this far off by day, and this far at night. */
const SIGHT_AIRCRAFT_NMI = 12
const SIGHT_AIRCRAFT_NIGHT_NMI = 3
/** Radar finds a formation further off than one aircraft. */
const FORMATION_RADAR = 1.4
/** The staff flies fighters over a home with the enemy's aircraft or ships this near. */
const CAP_THREAT_NMI = 300
/** A home searches each morning only with the enemy's bases or forces this near. */
const SEARCH_FRONT_NMI = 1200
/** The staff strikes on a report no older than this. */
const STRIKE_REPORT_SECONDS = 3 * 3600
/** The share of a base's ready aircraft that fly its daily raid on an airfield. */
const RAID_SHARE = 0.5
/** A base keeps fighters over a landing of its side's that lies within this share of their radius, a third of those ready at a time. */
const COVER_RADIUS_SHARE = 0.75
const COVER_SHARE = 1 / 3
/** A landing force is covered from when it is this near its beach. */
const COVER_BEACH_NMI = 100

const SHIP_WORTH: Record<ShipType, number> = {
  armedMerchantCruiser: 1,
  battlecruiser: 5,
  battleship: 5,
  cargoShip: 1,
  destroyer: 0.5,
  escort: 0.3,
  escortCarrier: 6,
  fleetCarrier: 12,
  heavyCruiser: 2,
  lightCarrier: 8,
  lightCruiser: 1.2,
  minelayer: 0.5,
  oiler: 2.5,
  repairShip: 1.5,
  seaplaneCarrier: 3,
  seaplaneTender: 2,
  submarine: 0,
  tender: 1.5,
  transport: 2,
}

const airRadar = new WeakMap<object, Map<string, { from: number; until: number; rangeNmi: number }[]>>()

/** How far a ship's radar finds a single aircraft on a day; 0 with none that can. */
function airRadarNmi(world: World, shipId: string, time: number): number {
  let byShip = airRadar.get(world.data)
  if (!byShip) {
    byShip = new Map()
    for (const [id, ship] of Object.entries(world.data.ships)) {
      const sets = (ship.sensors ?? []).flatMap(fit => {
        const range = world.data.sensors[fit.sensor]?.airRangeNmi
        return range ? [{ from: timeOfDate(fit.from), until: fit.until ? timeOfDate(fit.until) : Infinity, rangeNmi: range }] : []
      })
      if (sets.length > 0) byShip.set(id, sets)
    }
    airRadar.set(world.data, byShip)
  }
  let best = 0
  for (const set of byShip.get(shipId) ?? []) if (set.from <= time && time < set.until) best = Math.max(best, set.rangeNmi)
  return best
}

/** Each side finds the other's aircraft: by radar where it has it, else when lookouts see them. */
export function detectFlights(state: SimState, world: World): void {
  const watchers: { side: Side; position: Position; radarNmi: number; taskForceId?: number; taskForceName?: string; baseId?: string }[] = []
  for (const taskForce of state.taskForces) {
    let radarNmi = 0
    for (const id of taskForce.shipIds) radarNmi = Math.max(radarNmi, airRadarNmi(world, id, state.time))
    watchers.push({ side: taskForce.side, position: taskForce.position, radarNmi, taskForceId: taskForce.id, taskForceName: taskForce.name })
  }
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (!record) continue
    const warning = record.airWarning && timeOfDate(record.airWarning.from) <= state.time ? record.airWarning.rangeNmi : 0
    watchers.push({ side: base.side, position: record.position, radarNmi: warning, baseId: base.id })
  }
  for (const flight of [...state.flights]) {
    if (!isAirborne(flight) || flight.phase === 'formingUp' || flight.mission === 'cap') continue
    const count = flightCount(flight)
    const night = lightAt(state.time, flight.position).level === 'night'
    for (const watcher of watchers) {
      if (watcher.side === flight.side || Math.abs(watcher.position.lat - flight.position.lat) > 2.5) continue
      const east = Math.abs(watcher.position.lon - flight.position.lon)
      if (Math.min(east, 360 - east) > 5) continue
      const nmi = distanceNmi(watcher.position, flight.position)
      const radar = watcher.radarNmi * (count >= 6 ? FORMATION_RADAR : 1)
      if (nmi > Math.max(radar, night ? SIGHT_AIRCRAFT_NIGHT_NMI : SIGHT_AIRCRAFT_NMI)) continue
      const first = flight.detected === undefined
      flight.detected = state.time
      if (first) {
        const about = Math.max(1, Math.round(count * (0.7 + 0.6 * roll(state))))
        const where = { position: { ...flight.position }, aircraft: about, by: nmi <= radar && nmi > SIGHT_AIRCRAFT_NMI ? 'radar' as const : 'visual' as const, detail: `${Math.round(nmi)} miles off, bearing ${String(Math.round(bearingDegrees(watcher.position, flight.position))).padStart(3, '0')}°`, ...(watcher.taskForceId !== undefined && { taskForceId: watcher.taskForceId, taskForceName: watcher.taskForceName as string }), ...(watcher.baseId !== undefined && { baseId: watcher.baseId }) }
        tell(state, { side: watcher.side, kind: flight.armed && flight.phase !== 'returning' ? 'airRaidDetected' : 'aircraftSighted', flightId: flight.id, ...where })
      }
      // A fighter patrol overhead goes after a snooper it can reach.
      if (flight.mission === 'search' && nmi < 30) {
        const patrol = state.flights.find(other => other.side === watcher.side && other.mission === 'cap' && other.phase === 'onStation' && distanceNmi(other.position, watcher.position) < 5)
        if (patrol && roll(state) < Math.min(0.5, 0.04 * flightCount(patrol))) lose(state, flight, flight.parts.map((_, index) => index), 1)
      }
      break
    }
  }
  state.flights = state.flights.filter(flight => flightCount(flight) > 0)
}

interface Ready {
  squadron: Squadron
  aircraft: Aircraft
  count: number
}

/** Every squadron by its home, for one pass of the staff. */
function squadronsByHome(state: SimState): Map<string, Squadron[]> {
  const byHome = new Map<string, Squadron[]>()
  for (const squadron of state.squadrons) {
    const key = homeKey(squadron.home)
    const list = byHome.get(key)
    if (list) list.push(squadron)
    else byHome.set(key, [squadron])
  }
  return byHome
}

/** A home's squadrons with aircraft free now that it can fly. */
function readyAt(state: SimState, world: World, info: HomeInfo, squadrons: Squadron[]): Ready[] {
  return squadrons.flatMap(squadron => {
    if (squadron.strength <= 0) return []
    const aircraft = world.data.aircraft[squadron.aircraft]
    const count = available(state, squadron)
    return aircraft && count > 0 && !cannotOperate(state, world, info, aircraft) ? [{ squadron, aircraft, count }] : []
  })
}

/** Keeps each home's standing fighter patrol up by day: as one flight comes down, the next goes up. */
export function keepPatrols(state: SimState, world: World): void {
  let byHome: Map<string, Squadron[]> | undefined
  for (const order of state.airOrders) {
    if (order.cap <= 0) continue
    const info = homeInfo(state, world, order.home)
    if (!info || lightAt(state.time, info.position).level !== 'day') continue
    const key = homeKey(order.home)
    let up = 0
    for (const flight of state.flights) if (flight.mission === 'cap' && !flight.target && homeKey(flight.home) === key && flight.phase !== 'circling' && flight.phase !== 'landing') up += flightCount(flight)
    let short = order.cap - up
    if (short <= 0) continue
    const parts: FlightPart[] = []
    byHome ??= squadronsByHome(state)
    for (const ready of readyAt(state, world, info, byHome.get(key) ?? [])) {
      if (ready.aircraft.role !== 'fighter' || short <= 0) continue
      const count = Math.min(short, ready.count)
      parts.push({ squadronId: ready.squadron.id, count })
      short -= count
    }
    if (parts.length > 0) planFlight(state, world, info.side, { mission: 'cap', parts, staff: true })
  }
}

function setCap(state: SimState, home: Home, cap: number): void {
  const key = homeKey(home)
  const order = state.airOrders.find(candidate => homeKey(candidate.home) === key)
  if (order) order.cap = cap
  else if (cap > 0) state.airOrders.push({ home: { ...home }, cap })
}

/** The local day at a longitude, counted from the epoch. */
function localDay(time: number, lon: number): number {
  return Math.floor((time + (lon / 15) * 3600) / 86400)
}

/** What a contact is worth striking: its ships by type where they are known, by count where they aren't. */
function worth(contact: Contact): number {
  if (!contact.estimate.types) return contact.estimate.count
  let value = 0
  for (const [type, count] of Object.entries(contact.estimate.types)) value += SHIP_WORTH[type as ShipType] * count
  return value
}


/** The strike a home can send at a place: everything that carries a weapon and reaches it, and fighters to go with it. */
function strikeParts(ready: Ready[], nmi: number, escortShare: number): FlightPart[] {
  const parts: FlightPart[] = []
  let strikers = 0
  for (const each of ready) {
    if (each.aircraft.role === 'fighter' || each.aircraft.role === 'floatplane' || each.aircraft.role === 'flyingBoat' || (!each.aircraft.bombs && !each.aircraft.torpedo) || each.aircraft.radiusNmi < nmi) continue
    parts.push({ squadronId: each.squadron.id, count: each.count })
    strikers += each.count
  }
  if (strikers < 6) return []
  for (const each of ready) {
    if (each.aircraft.role !== 'fighter' || each.aircraft.radiusNmi < nmi) continue
    const count = Math.floor(each.count * escortShare)
    if (count > 0) parts.push({ squadronId: each.squadron.id, count })
  }
  return parts
}

/** The speed a flight of these parts goes at: its slowest aircraft's cruise. */
function slowest(state: SimState, world: World, parts: readonly FlightPart[]): number {
  return Math.min(...rolesOf(state, world, parts).map(part => part.cruiseKnots))
}

/**
 * The strike a home would send at a contact and where: who goes settles how fast it flies and how long the deck takes,
 * which move the aim, which settles who reaches it. Nothing if none can, or it would get there after sunset.
 */
function aimedStrike(state: SimState, world: World, info: HomeInfo, ready: Ready[], contact: Contact): { parts: FlightPart[]; at: Position } | undefined {
  const share = info.kind === 'carrier' ? 0.4 : 0.6
  let at = contact.position
  let parts: FlightPart[] = []
  let arrives = 0
  for (let pass = 0; pass < 3; pass++) {
    parts = strikeParts(ready, distanceNmi(info.position, at), share)
    if (parts.length === 0) return undefined
    const pace = strikePace(deckOf(info), rolesOf(state, world, parts))
    at = strikeAim(contact, state.time, info.position, pace.knots, pace.deckSeconds)
    arrives = state.time + pace.deckSeconds + (distanceNmi(info.position, at) / pace.knots) * 3600
  }
  // Those who fall short of the aim as it was last settled stay behind.
  parts = strikeParts(ready, distanceNmi(info.position, at), share)
  return parts.length === 0 || sunAltitude(arrives, at) <= 0 ? undefined : { parts, at }
}

/** The staff's air operations for one home: a morning search, fighters overhead when the enemy is near, and strikes. */
function runHome(state: SimState, world: World, home: Home, info: HomeInfo, squadrons: Squadron[], light: Light, contacts: Contact[], enemyFields: Position[]): void {
  const key = homeKey(home)
  const day = localDay(state.time, info.position.lon)
  const ready = readyAt(state, world, info, squadrons)
  const ours = state.flights.filter(flight => homeKey(flight.home) === key)

  // Fighters overhead while the enemy's aircraft, carriers or airfields are near.
  const fighters = ready.filter(each => each.aircraft.role === 'fighter').reduce((sum, each) => sum + each.count, 0) + ours.filter(flight => flight.mission === 'cap').reduce((sum, flight) => sum + flightCount(flight), 0)
  if (fighters > 0) {
    const threatened = light.level === 'day' && (
      state.flights.some(flight => flight.side !== info.side && flight.detected !== undefined && isAirborne(flight) && distanceNmi(flight.position, info.position) < CAP_THREAT_NMI)
      || contacts.some(contact => contact.held && distanceNmi(contact.position, info.position) < CAP_THREAT_NMI)
      || (info.kind === 'carrier' && enemyFields.some(field => distanceNmi(field, info.position) < CAP_THREAT_NMI))
    )
    setCap(state, home, threatened ? Math.max(2, Math.ceil(fighters * (info.kind === 'carrier' ? 0.4 : 0.5))) : 0)
  }
  if (light.level !== 'day') return

  // Fighters over a landing in their reach, relieved as each patrol turns for home.
  if (info.kind === 'base' && !ours.some(flight => flight.mission === 'cap' && flight.target && flight.phase !== 'returning' && flight.phase !== 'circling' && flight.phase !== 'landing')) {
    let landing: { taskForce: TaskForce; nmi: number } | undefined
    for (const taskForce of state.taskForces) {
      if (taskForce.side !== info.side) continue
      const beach = taskForce.landing?.base ?? (taskForce.mission?.kind === 'invade' || taskForce.mission?.kind === 'reinforce' ? taskForce.mission.base : undefined)
      const at = beach === undefined ? undefined : world.data.bases[beach]?.position
      if (!at || (!taskForce.landing && distanceNmi(taskForce.position, at) > COVER_BEACH_NMI)) continue
      const nmi = distanceNmi(info.position, taskForce.position)
      if (!landing || nmi < landing.nmi) landing = { taskForce, nmi }
    }
    if (landing) {
      const parts: FlightPart[] = []
      for (const each of ready) {
        if (each.aircraft.role !== 'fighter' || each.aircraft.radiusNmi * COVER_RADIUS_SHARE < landing.nmi) continue
        const count = Math.ceil(each.count * COVER_SHARE)
        if (count > 0) parts.push({ squadronId: each.squadron.id, count })
      }
      const flight = parts.length > 0 ? planFlight(state, world, info.side, { mission: 'cap', parts, target: { taskForceId: landing.taskForce.id, position: { ...landing.taskForce.position } }, staff: true }) : undefined
      // Those sent are not there for a strike's escort.
      if (flight !== undefined && typeof flight !== 'string') for (const part of parts) for (const each of ready) if (each.squadron.id === part.squadronId) each.count -= part.count
    }
  }

  // A strike on the best report in reach, if it gets there before the sun sets: it may come home in the dark.
  // A strike on ships goes whether or not the day's raid on an airfield is out; a second raid waits for the first.
  const striking = ours.some(flight => flight.mission === 'strike' && flight.armed)
  const raiding = ours.some(flight => flight.mission === 'baseAttack' && flight.armed)
  if (!striking) {
    let best: { contact: Contact; score: number } | undefined
    // A carrier's strikes go for her admiral's objectives first, weighed as his gunfire is (`doc/admirals.md`).
    const objectives = 'shipId' in home ? objectivesOfShip(state, world, home.shipId) : []
    for (const contact of contacts) {
      // Nothing goes on a report without the enemy's course and speed: the scout that made it is closing to tell them.
      if (contact.heading === undefined || state.time - contact.lastSeen > STRIKE_REPORT_SECONDS || (contact.level === 'detected' && contact.estimate.count < 2)) continue
      const nmi = distanceNmi(info.position, contact.position)
      if (nmi > 900) continue
      // Nothing is flown at a force worth nothing to a strike: submarines, which dive before it arrives.
      if (worth(contact) <= 0) continue
      const nearer = objectives.length === 0 ? 1 : reportedObjectiveWeight(objectives, Object.entries(contact.estimate.types ?? {}).flatMap(([type, count]) => (count > 0 ? [type as ShipType] : [])))
      const score = worth(contact) / ((100 + nmi) * nearer)
      if (!best || score > best.score) best = { contact, score }
    }
    if (best) {
      const strike = aimedStrike(state, world, info, ready, best.contact)
      if (strike) {
        planFlight(state, world, info.side, { mission: 'strike', parts: strike.parts, target: { taskForceId: best.contact.taskForceId, position: strike.at, ...(hasCarriers(best.contact.estimate) && { carriers: true }) }, staff: true })
        return
      }
    }
    // With no ships to strike, a base's bombers go for the nearest enemy airfield once a day.
    if (info.kind === 'base' && !raiding && state.airDays[`raid:${key}`] !== day) {
      let nearest: { id: string; position: Position; nmi: number; land: boolean } | undefined
      for (const base of state.bases) {
        const record = world.data.bases[base.id]
        if (base.side === info.side || !record?.airfield) continue
        const nmi = distanceNmi(info.position, record.position)
        if (!nearest || nmi < nearest.nmi) nearest = { id: base.id, position: record.position, nmi, land: record.airfield.land }
      }
      if (nearest) {
        // Half of each squadron goes: the rest are kept armed for ships that are reported.
        const parts = strikeParts(ready.map(each => ({ ...each, count: Math.ceil(each.count * RAID_SHARE) })), nearest.nmi, 0.6)
        const arrives = parts.length === 0 ? 0 : state.time + deckSeconds(deckOf(info), rolesOf(state, world, parts), 'baseAttack') + (nearest.nmi / slowest(state, world, parts)) * 3600
        if (parts.length > 0 && sunAltitude(arrives, nearest.position) > 0) {
          const flight = planFlight(state, world, info.side, { mission: 'baseAttack', parts, target: { baseId: nearest.id, what: nearest.land ? 'airfield' : 'ships', position: { ...nearest.position } }, staff: true })
          if (typeof flight !== 'string') state.airDays[`raid:${key}`] = day
          return
        }
      }
    }
  }
}

/** The morning search of a task force or a base: its scouts fan out all round, each ship's over its own part of the circle. */
function morningSearch(state: SimState, world: World, key: string, homes: { home: Home; info: HomeInfo; squadrons: Squadron[] }[], at: Position, enemy: Position[]): void {
  // A force at sea searches again after noon, as carriers did: one that came up during the forenoon has not yet looked round it.
  const local = (state.time + (at.lon / 15) * 3600) / 86400
  const afternoon = local - Math.floor(local) >= 0.5 && !homes.some(each => each.info.kind === 'base')
  const day = localDay(state.time, at.lon) + (afternoon ? 0.5 : 0)
  if (state.airDays[key] === day || lightAt(state.time, at).level !== 'day' || sunAltitude(state.time + (afternoon ? 4 : 6) * 3600, at) <= 0) return
  if (!enemy.some(position => Math.abs(position.lat - at.lat) < 25 && distanceNmi(position, at) < SEARCH_FRONT_NMI)) return
  // Flying boats and floatplanes first; a carrier's own scouts only where there are too few of those.
  const scouts: { home: Home; ready: Ready; count: number }[] = []
  let total = 0
  // Enough that the legs at the far end lie about a hundred miles apart: fewer leave gaps a fleet can pass through.
  const want = homes.some(each => each.info.kind === 'base') ? 22 : 12
  for (const roles of [['flyingBoat', 'floatplane'], ['levelBomber', 'diveBomber', 'torpedoBomber']]) {
    for (const { home, info, squadrons } of homes) {
      for (const ready of readyAt(state, world, info, squadrons)) {
        if (!roles.includes(ready.aircraft.role) || total >= want || ready.aircraft.radiusNmi < 150) continue
        const count = Math.min(want - total, ready.count, info.kind === 'base' ? 22 : 4)
        scouts.push({ home, ready, count })
        total += count
      }
    }
    if (total >= 4) break
  }
  if (total === 0) return
  state.airDays[key] = day
  let from = 0
  for (const scout of scouts) {
    const width = (360 * scout.count) / total
    planFlight(state, world, scout.ready.squadron.side, { mission: 'search', parts: [{ squadronId: scout.ready.squadron.id, count: scout.count }], search: { fromBearing: from, toBearing: (from + width) % 360, rangeNmi: Math.min(scout.ready.aircraft.radiusNmi, scout.ready.aircraft.role === 'flyingBoat' ? 600 : 300) }, staff: true })
    from += width
  }
}

/** The staff of each side runs the air operations left to it. */
export function airStaff(state: SimState, world: World): void {
  const byHome = squadronsByHome(state)
  const byForce = new Map<string, { at: Position; homes: { home: Home; info: HomeInfo; squadrons: Squadron[] }[] }>()
  const contacts: Record<Side, Contact[]> = { allies: [], japan: [] }
  for (const contact of state.contacts) contacts[contact.side].push(contact)
  const fields: Record<Side, Position[]> = { allies: [], japan: [] }
  const presence: Record<Side, Position[]> = { allies: [], japan: [] }
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (!record) continue
    presence[base.side].push(record.position)
    if (record.airfield) fields[base.side].push(record.position)
  }
  for (const taskForce of state.taskForces) presence[taskForce.side].push(taskForce.position)
  for (const squadrons of byHome.values()) {
    const home = (squadrons[0] as Squadron).home
    const info = homeInfo(state, world, home)
    if (!info || (info.kind !== 'base' && !info.taskForce) || !staffRuns(state, home, info.side)) continue
    const other: Side = info.side === 'allies' ? 'japan' : 'allies'
    // By night the staff only brings its fighters down.
    const light = lightAt(state.time, info.position)
    if (light.level !== 'day') {
      setCap(state, home, 0)
      continue
    }
    runHome(state, world, home, info, squadrons, light, contacts[info.side], fields[other])
    const key = info.kind === 'base' ? `search:base:${info.base.id}` : `search:tf:${info.taskForce?.id}`
    const group = byForce.get(key) ?? { at: info.position, homes: [] }
    group.homes.push({ home, info, squadrons })
    byForce.set(key, group)
  }
  for (const [key, group] of byForce) {
    const side = (group.homes[0] as { info: HomeInfo }).info.side
    morningSearch(state, world, key, group.homes, group.at, presence[side === 'allies' ? 'japan' : 'allies'])
  }
}

/** A search aircraft that has found a force holds it in sight. */
export function shadow(state: SimState, flight: Flight, taskForceId: number, seconds: number): void {
  // On her way out or her way home: a scout that comes on a force on the homeward leg stays with it while her fuel lasts.
  if (flight.mission !== 'search' || flight.shadowing || flight.shadowDone || (flight.phase !== 'outbound' && flight.phase !== 'returning')) return
  flight.shadowing = { taskForceId, until: state.time + seconds }
  flight.phase = 'outbound'
  flight.waypoints = []
}

export { airOrderOf, partsOf, homeFields, chance }
