import type { Side, TaskForce } from '../unit/taskForce.ts'
import { tell } from '../detect/messages.ts'
import { nextRandom } from '../core/random.ts'
import { shipRecord } from '../data/ships.ts'
import type { FlotillaState, ShipState, SimState, World } from '../state.ts'
import { type Position, bearingDegrees, distanceNmi } from '../world/geometry.ts'
import { fromChartLon } from '../world/extent.ts'
import { TROPICAL_STORM_KNOTS, type Typhoon, typhoonsAt, vortexWind } from '../world/typhoons.ts'
import { STORM_KNOTS, weatherAt } from '../world/weather.ts'
import { applyStormDamage } from './damage.ts'
import { comeBack } from '../air/squadrons.ts'

/**
 * Heavy weather at sea (`doc/simulation/weather.md`, "Typhoons"): every ten minutes of the war each ship at sea in
 * storm-force wind takes what the damage model makes of it (`applyStormDamage`), carriers lose aircraft off their
 * decks and small craft are swamped. Ships, craft and aircraft in port are sheltered unless a typhoon's eye passes
 * close. Each side is told of a tropical storm when it comes near its forces or bases, and when a force sails into
 * its gales.
 */

export const HEAVY_WEATHER_SECONDS = 600
/** A port shelters what lies in it unless an eye comes within its strongest winds' radius twice over, or this many miles. */
const SHELTER_NMI = 40
/** What a port's shelter lets through of the storm. */
const SHELTERED = 0.35
/** A side is told of a tropical storm that comes this near one of its forces or bases. */
const WARNING_NMI = 600
/** Aircraft lost off a carrier's deck in each ten minutes at severity 1: the Americans parked theirs on deck; the Japanese struck theirs below. */
const DECK_LOSS: Record<Side, number> = { allies: 0.006, japan: 0.002 }
/** Small craft swamped in each ten minutes at severity 1. */
const CRAFT_LOSS = 0.012

/** How hard the weather is on a ship: 0 below storm force, 0.16 at 64 knots, 1 at 100, 2.8 at 140. */
export function stormSeverity(windKnots: number): number {
  if (windKnots < STORM_KNOTS) return 0
  return Math.min(3, ((windKnots - 40) / 60) ** 2)
}

const roll = (state: SimState): number => nextRandom(state.random, state.seed, 'weather')

function placeOf(typhoon: Typhoon): Position {
  return { lat: typhoon.lat, lon: fromChartLon(typhoon.lon) }
}

/** Whether a force lies in a port it put into for a storm (`ai/weatherAvoid.ts`). */
const inShelter = (taskForce: TaskForce): boolean => taskForce.sheltering !== undefined && taskForce.route.length === 0

/** How hard a typhoon is on a port it passes: only where its eye comes close. */
function portSeverity(typhoons: readonly Typhoon[], at: Position): number {
  let severity = 0
  for (const typhoon of typhoons) {
    const nmi = distanceNmi(placeOf(typhoon), at)
    if (nmi > Math.max(SHELTER_NMI, 2 * typhoon.maxWindNmi)) continue
    severity = Math.max(severity, stormSeverity(vortexWind(typhoon, nmi)) * SHELTERED)
  }
  return severity
}

function lossesOf(state: SimState, count: number, share: number): number {
  let lost = 0
  for (let each = 0; each < count; each++) if (roll(state) < share) lost++
  return lost
}

/** Aircraft lost off a ship's deck or a base's field, from those not in the air. */
function loseAircraft(state: SimState, home: { shipId: string } | { baseId: string }, share: number): number {
  let lost = 0
  for (const squadron of state.squadrons) {
    const here = 'shipId' in home ? 'shipId' in squadron.home && squadron.home.shipId === home.shipId : 'baseId' in squadron.home && squadron.home.baseId === home.baseId
    if (!here) continue
    const out = state.flights.reduce((sum, flight) => sum + flight.parts.filter(part => part.squadronId === squadron.id).reduce((total, part) => total + part.count, 0), 0)
    const gone = lossesOf(state, Math.max(0, squadron.strength - out), share)
    squadron.strength -= gone
    comeBack(squadron, gone)
    lost += gone
  }
  return lost
}

function damageShip(state: SimState, world: World, ship: ShipState, severity: number, typhoon: boolean, taskForce: TaskForce | undefined): void {
  const what = applyStormDamage({ state, world }, ship, severity, HEAVY_WEATHER_SECONDS, typhoon)
  const name = shipRecord(world.data, ship.id)?.name ?? ship.id
  let aircraft = 0
  if (!ship.sunk && severity > 0) aircraft = loseAircraft(state, { shipId: ship.id }, DECK_LOSS[ship.side] * severity)
  if (ship.sunk || (!what && aircraft === 0)) return
  const damage = ship.damage
  if (damage && damage.toldStorm !== undefined && state.time - damage.toldStorm < 6 * 3600) return
  if (damage) damage.toldStorm = state.time
  const parts = [what, aircraft > 0 ? `${aircraft} aircraft lost over the side` : undefined].filter(Boolean)
  tell(state, { side: ship.side, kind: 'stormDamage', shipId: ship.id, detail: `${name}: ${parts.join('; ')}.`, ...(taskForce && { taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position } }) })
}

function swampCraft(state: SimState, flotilla: FlotillaState, severity: number, at: Position): void {
  const lost = lossesOf(state, flotilla.count, CRAFT_LOSS * severity)
  if (lost === 0) return
  flotilla.count -= lost
  tell(state, { side: flotilla.side, kind: 'stormDamage', position: { ...at }, detail: `${flotilla.name}: ${lost === 1 ? 'a craft' : `${lost} craft`} swamped in the storm.` })
}

/** Every ten minutes: what the weather does to what is out in it. */
export function heavyWeatherStep(state: SimState, world: World): void {
  const typhoons = typhoonsAt(state.seed, state.time)
  const ships = new Map(state.ships.map(ship => [ship.id, ship]))
  for (const taskForce of [...state.taskForces]) {
    // One that has put into a port for it lies as ships there do.
    const moored = inShelter(taskForce)
    const weather = weatherAt(state.seed, state.time, taskForce.position)
    const severity = moored ? portSeverity(typhoons, taskForce.position) : stormSeverity(weather.windKnots)
    if (severity <= 0) continue
    // A submarine running deep rides it out below.
    if (taskForce.submerged) continue
    for (const id of [...taskForce.shipIds]) {
      const ship = ships.get(id)
      if (ship && !ship.sunk) damageShip(state, world, ship, severity, weather.typhoon !== undefined && !moored, taskForce)
    }
    for (const flotilla of state.flotillas) if (flotilla.taskForceId === taskForce.id && flotilla.count > 0) swampCraft(state, flotilla, severity, taskForce.position)
  }
  for (const flotilla of state.flotillas) {
    if (!flotilla.sea || flotilla.count <= 0) continue
    const severity = stormSeverity(weatherAt(state.seed, state.time, flotilla.sea.position).windKnots)
    if (severity > 0) swampCraft(state, flotilla, severity, flotilla.sea.position)
  }
  // Ports, where the eye passes close: moored, a ship is strained and loses what stands on deck, but neither rolls
  // over nor has her plating opened.
  if (!typhoons.some(typhoon => typhoon.windKnots >= STORM_KNOTS)) return
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (!record) continue
    const severity = portSeverity(typhoons, record.position)
    if (severity <= 0) continue
    for (const ship of state.ships) if (ship.base === base.id && ship.taskForceId === undefined && !ship.sunk && !ship.elsewhere) damageShip(state, world, ship, severity, false, undefined)
    for (const flotilla of state.flotillas) if (flotilla.base === base.id && !flotilla.sea && flotilla.taskForceId === undefined && flotilla.count > 0) swampCraft(state, flotilla, severity, record.position)
    const aircraft = loseAircraft(state, { baseId: base.id }, 0.01 * severity)
    if (aircraft > 0) tell(state, { side: base.side, kind: 'stormDamage', baseId: base.id, position: { ...record.position }, detail: `${record.name}: ${aircraft} aircraft wrecked on the field by the typhoon.` })
  }
}

function describeStorm(typhoon: Typhoon): string {
  const kind = typhoon.windKnots >= 64 ? 'A typhoon' : 'A tropical storm'
  return `${kind}, winds of ${Math.round(typhoon.windKnots / 5) * 5} knots, moving ${compass(typhoon.heading)} at ${Math.round(typhoon.speedKnots)} knots`
}

function compass(degrees: number): string {
  const points = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
  return points[Math.round(degrees / 45) % 8] as string
}

/** Each hour: each side is told of a tropical storm near its forces or bases, and of each force that sails into one's gales. */
export function hourOfTyphoons(state: SimState, world: World): void {
  const typhoons = typhoonsAt(state.seed, state.time).filter(typhoon => typhoon.windKnots >= TROPICAL_STORM_KNOTS)
  const told = (state.typhoonsTold ??= { allies: [], japan: [] })
  for (const side of ['allies', 'japan'] as const) {
    told[side] = told[side].filter(id => typhoons.some(typhoon => typhoon.id === id) || typhoonsAt(state.seed, state.time).some(typhoon => typhoon.id === id))
    for (const typhoon of typhoons) {
      if (told[side].includes(typhoon.id)) continue
      const at = placeOf(typhoon)
      const forces = state.taskForces.filter(taskForce => taskForce.side === side && distanceNmi(taskForce.position, at) <= WARNING_NMI)
      const bases = state.bases.filter(base => base.side === side && world.data.bases[base.id] && distanceNmi(world.data.bases[base.id]?.position as Position, at) <= WARNING_NMI)
      if (forces.length === 0 && bases.length === 0) continue
      told[side].push(typhoon.id)
      const near = bases[0] ? world.data.bases[bases[0].id] : undefined
      const nearPlace = near ? ` ${Math.round(distanceNmi(near.position, at) / 10) * 10} nmi ${compass(bearingDegrees(near.position, at))} of ${near.name}` : ''
      tell(state, { side, kind: 'typhoon', position: at, detail: `${describeStorm(typhoon)}${nearPlace}.`, ...(forces.length > 0 && forces.every(force => force.staff) && { staff: true }) })
    }
  }
  for (const taskForce of state.taskForces) {
    const weather = weatherAt(state.seed, state.time, taskForce.position)
    if (weather.typhoon === undefined || inShelter(taskForce)) {
      delete taskForce.inTyphoon
      continue
    }
    if (taskForce.inTyphoon === weather.typhoon) continue
    taskForce.inTyphoon = weather.typhoon
    tell(state, { side: taskForce.side, kind: 'typhoon', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position }, detail: `${taskForce.name} is in a typhoon's gales: wind ${weather.windKnots} knots, sea state ${weather.seaState}, visibility ${weather.visibilityNmi} nmi. Nothing can fly.` })
  }
}
