import { shipRecord } from '../data/ships.ts'
import { applyBombHit, applyNearMiss, applyTorpedoHit, condition, modelOf } from '../combat/damage.ts'
import { reliability } from '../combat/torpedo.ts'
import { timeOfDate } from '../data/check.ts'
import type { Aircraft, ShipClass, ShipType, Torpedo } from '../data/schema.ts'
import { stations } from '../combat/formation.ts'
import { tell } from '../detect/messages.ts'
import { hitLocks } from '../logistics/canal.ts'
import { classOf, knotsMade } from '../logistics/fuel.ts'
import type { ShipState, SimState, World } from '../state.ts'
import { objectiveWeight, objectivesOfShip } from '../unit/admiral.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'
import type { Weather } from '../world/weather.ts'
import { EXPERIENCE_FACTOR, chance, flightCount, homeFields, homeKey, isAirborne, lose, partsOf, roll, sawAction, squadronOf } from './squadrons.ts'
import type { AttackKind, AttackSection, Flight, SectionRun, StrikeMeeting } from './types.ts'

/** A fighter patrol meets a raid on what it covers within this far of it. */
export const CAP_COVER_NMI = 25
/** The share of a patrol that reaches a raid found by radar or sighted in time, and one that arrives unseen. */
const WARNED_SHARE = 1
export const SURPRISED_SHARE = 0.4
/** Proximity fuzes reached the US fleet's heavy anti-aircraft guns from this day. */
const PROXIMITY_FUZE_FROM = timeOfDate('1943-01-05')
/** A base's own anti-aircraft fire, until bases have their guns in the data. */
export const BASE_FLAK = 12
/** A gate or a lock's wall is a small target: the share of the bombers bombing well that hit one. */
const LOCK_HITS_PER_BOMBER = 0.15

/** How easily a type is shot down: less with armour and self-sealing tanks. */
function fragility(aircraft: Aircraft): number {
  return (aircraft.armour ? 0.8 : 1.1) * (aircraft.selfSealingTanks ? 0.75 : 1.15)
}

interface Group {
  flight: Flight
  indices: number[]
  count: number
  rating: number
  fragility: number
  gunners: number
}

/** A flight's fighters, or its other aircraft, as one body. */
function group(state: SimState, world: World, flight: Flight, fighters: boolean): Group {
  const parts = partsOf(state, world, flight).filter(part => (part.aircraft.role === 'fighter') === fighters)
  let count = 0
  let rating = 0
  let fragile = 0
  let gunners = 0
  for (const part of parts) {
    count += part.count
    rating += part.count * part.aircraft.airCombat * EXPERIENCE_FACTOR[part.squadron.experience]
    fragile += part.count * fragility(part.aircraft)
    gunners += part.count * part.aircraft.flexibleGuns
  }
  return { flight, indices: parts.map(part => part.index), count, rating: count > 0 ? rating / count : 0, fragility: count > 0 ? fragile / count : 1, gunners: count > 0 ? gunners / count : 0 }
}

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))

export interface Interception {
  /** Fighters of the patrol that got into the raid. */
  engaged: number
  raidLost: number
  patrolLost: number
  /** Whether the bombers themselves were set upon, which spoils their aim. */
  harried: boolean
}

/** The fighters over a place meet a raid on it: escorts hold off what they can, and the rest get among the bombers. */
export function intercept(state: SimState, world: World, raid: Flight, patrols: Flight[]): Interception {
  const share = raid.detected !== undefined ? WARNED_SHARE : SURPRISED_SHARE
  const escorts = group(state, world, raid, true)
  const bombers = group(state, world, raid, false)
  const result: Interception = { engaged: 0, raidLost: 0, patrolLost: 0, harried: false }
  for (const patrol of patrols) {
    const fighters = group(state, world, patrol, true)
    const engaged = chance(state, fighters.count * share)
    if (engaged <= 0 || fighters.rating <= 0) continue
    result.engaged += engaged
    for (const flight of [raid, patrol]) for (const part of partsOf(state, world, flight)) sawAction(state, part.squadron)
    const escortsLeft = group(state, world, raid, true)
    const edge = escortsLeft.count > 0 ? clamp(fighters.rating / Math.max(0.5, escortsLeft.rating), 0.4, 2.5) : 2.5
    const pairs = Math.min(engaged, escortsLeft.count)
    const swing = (): number => 0.5 + roll(state)
    result.raidLost += lose(state, raid, escorts.indices, chance(state, pairs * 0.15 * edge * escortsLeft.fragility * swing()))
    result.patrolLost += lose(state, patrol, fighters.indices, chance(state, pairs * 0.15 * (1 / edge) * fighters.fragility * swing()))
    const free = Math.max(0, engaged - Math.round(escortsLeft.count * clamp(1 / edge, 0.5, 1.5)))
    const bombersLeft = group(state, world, raid, false)
    if (free <= 0 || bombersLeft.count <= 0) continue
    result.harried = true
    result.raidLost += lose(state, raid, bombers.indices, chance(state, free * 0.4 * (fighters.rating / 7) * bombersLeft.fragility * swing()))
    result.patrolLost += lose(state, patrol, fighters.indices, chance(state, free * 0.012 * bombersLeft.gunners * fighters.fragility * swing()))
  }
  return result
}

/** The fighter patrols of the other side over a place. */
function patrolsOver(state: SimState, side: Side, at: { lat: number; lon: number }): Flight[] {
  return state.flights.filter(flight => flight.side !== side && flight.mission === 'cap' && flight.phase === 'onStation' && distanceNmi(flight.position, at) <= CAP_COVER_NMI)
}

/** A ship's anti-aircraft fire: its heavy guns, which reach aircraft at a height and cover her neighbours, and its light ones. */
export function flakOf(world: World, shipClass: ShipClass, side: Side, time: number): { heavy: number; light: number } {
  let heavy = 0
  let light = 0
  for (const battery of shipClass.batteries) {
    const gun = world.data.guns[battery.gun]
    if (!gun || !battery.antiAircraft) continue
    const barrels = battery.mounts * battery.barrels
    if (gun.calibreMm >= 75) heavy += barrels * Math.min(1.5, gun.roundsPerMinute / 12)
    else light += barrels * (gun.calibreMm >= 27 ? 0.5 : gun.calibreMm >= 19 ? 0.25 : 0.1)
  }
  // A main battery that elevates high enough is a heavy anti-aircraft battery too.
  for (const turret of shipClass.main) {
    const gun = world.data.guns[turret.gun]
    if (gun && turret.maxElevationDegrees >= 70 && gun.calibreMm <= 135) heavy += turret.barrels * Math.min(1.5, gun.roundsPerMinute / 12)
  }
  // Japanese directors and fuze-setting served their guns worse; proximity fuzes later served the American ones far better.
  if (side === 'japan') return { heavy: heavy * 0.6, light: light * 0.8 }
  return { heavy: heavy * (shipClass.navy === 'unitedStates' && time >= PROXIMITY_FUZE_FROM ? 1.6 : 1), light }
}

/** How much a type of ship is worth a bomb, beside the others in sight. */
const TARGET_VALUE: Record<ShipType, number> = {
  armedMerchantCruiser: 1,
  battlecruiser: 5,
  battleship: 5,
  cargoShip: 1,
  destroyer: 0.4,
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
  submarine: 0.6,
  tender: 1.5,
  transport: 2,
}

export interface Target {
  ship: ShipState
  shipClass: ShipClass
  /** Where she is: on her station in her task force, or where she has steered to in action. */
  position: Position
  knots: number
  value: number
  flak: { heavy: number; light: number }
}

export interface AttackResult {
  bombHits: number
  torpedoHits: number
  flakLost: number
  attacked: number
  hit: Map<string, { bombs: number; torpedoes: number }>
}

/** Aircraft struck below in a Japanese hangar stood fuelled, and often armed, in a closed space; an American carrier drained her fuel lines under attack. */
const HANGAR_LOAD: Record<Side, number> = { allies: 0.1, japan: 0.3 }

/** How much of what would burn a carrier has aboard, 0 to 1: aircraft fuelled and armed and not yet off, those just down, and those below. */
export function aircraftAboard(state: SimState, shipId: string, side: Side): number {
  const key = homeKey({ shipId })
  let armed = 0
  for (const squadron of state.squadrons) {
    if (!('shipId' in squadron.home) || squadron.home.shipId !== shipId) continue
    let out = 0
    for (const flight of state.flights) for (const part of flight.parts) if (part.squadronId === squadron.id) out += part.count
    armed += Math.max(0, squadron.strength - out) * HANGAR_LOAD[side]
  }
  for (const flight of state.flights) {
    if (homeKey(flight.home) !== key || isAirborne(flight) || flight.phase === 'landing') continue
    const left = flight.phase === 'launching' ? Math.max(0, flightCount(flight) - flight.moved) : flightCount(flight)
    armed += left * (flight.armed ? 1 : 0.5)
  }
  for (const squadron of state.squadrons) if ('shipId' in squadron.home && squadron.home.shipId === shipId) for (const batch of squadron.servicing) armed += batch.count * 0.3
  return Math.min(1, armed / 30)
}

/** A hit on a carrier wrecks aircraft aboard her: those waiting to go, and those below. */
function wreckAboard(state: SimState, shipId: string, share: number): void {
  const key = homeKey({ shipId })
  for (const flight of [...state.flights]) {
    if (homeKey(flight.home) !== key || isAirborne(flight) || flight.phase === 'landing' || flight.phase === 'launching') continue
    lose(state, flight, flight.parts.map((_, index) => index), chance(state, flightCount(flight) * share))
  }
  for (const squadron of state.squadrons) {
    if (!('shipId' in squadron.home) || squadron.home.shipId !== shipId) continue
    let out = 0
    for (const flight of state.flights) for (const part of flight.parts) if (part.squadronId === squadron.id) out += part.count
    squadron.strength -= Math.min(squadron.strength - out, chance(state, (squadron.strength - out) * share))
  }
}

/** The bomb or torpedo a section carries, and how it attacks with it. */
function weaponOf(world: World, aircraft: Aircraft, stationary: boolean): { kind: AttackKind; torpedo: Torpedo | undefined } {
  const torpedo = !stationary && aircraft.torpedo !== undefined && aircraft.role !== 'flyingBoat' ? world.data.torpedoes[aircraft.torpedo] : undefined
  return { kind: torpedo ? 'torpedo' : aircraft.role === 'diveBomber' ? 'dive' : 'level', torpedo }
}

/**
 * A raid's attack broken into its sections of three, squadron by squadron, each with the moment it releases
 * (`releaseAt`, by its kind and its place among its squadron's sections) and the bearing it comes in on.
 * Fighters, and aircraft with nothing to drop, make no runs.
 */
export function planSections(state: SimState, world: World, raid: Flight, stationary: boolean, releaseAt: (kind: AttackKind, nth: number) => { at: number; from: number }): AttackSection[] {
  const sections: AttackSection[] = []
  for (const part of partsOf(state, world, raid)) {
    // Each squadron goes in on its own, alongside the others: its sections follow one another.
    let nth = 0
    const { aircraft, squadron } = part
    if (aircraft.role === 'fighter' || (!aircraft.bombs && !aircraft.torpedo)) continue
    sawAction(state, squadron)
    const { kind } = weaponOf(world, aircraft, stationary)
    let left = part.count
    while (left > 0) {
      const count = Math.min(3, left)
      left -= count
      sections.push({ part: part.index, count, kind, ...releaseAt(kind, nth++) })
    }
  }
  return sections
}

/** A squadron's ship is one worth at least this share of the most any there is worth (judgement: with carriers there, the carriers). */
const COUNTS_SHARE = 0.6
/**
 * The chance a section goes for its squadron's ship; else it takes what it finds. That some went at escorts is
 * recorded (one bomb each on South Dakota and San Juan at Santa Cruz, ten dive bombers on North Carolina at Eastern
 * Solomons); the figure is judgement.
 */
const FOLLOW_SHARE = 0.85

/**
 * What a raid's crews think a ship worth: one of the objectives of the admiral whose carrier flew it counts the more,
 * as she counts the nearer to his guns (`doc/admirals.md`).
 */
function worthTo(state: SimState, world: World, raid: Flight): (target: Target) => number {
  const objectives = 'shipId' in raid.home ? objectivesOfShip(state, world, raid.home.shipId) : []
  return target => (objectives.length === 0 ? target.value : target.value / objectiveWeight(objectives, target.shipClass.type))
}

/**
 * Tells each squadron of a strike off for a ship: the largest first, each to the ship with the fewest aircraft already
 * told off for her for her worth, those of other strikes on the same force counted, and the nearest where two are alike.
 */
export function tellOff(state: SimState, world: World, raid: Flight, sections: AttackSection[], targets: readonly Target[], taskForceId: number): void {
  const worth = worthTo(state, world, raid)
  const live = targets.filter(target => !target.ship.sunk).map(target => ({ target, worth: worth(target), nmi: distanceNmi(raid.position, target.position), aircraft: 0 }))
  const most = Math.max(0, ...live.map(each => each.worth))
  const count = live.filter(each => each.worth >= most * COUNTS_SHARE)
  if (count.length === 0) return
  for (const flight of state.flights) {
    if (flight === raid || flight.phase !== 'attacking' || flight.attack?.taskForceId !== taskForceId) continue
    for (const section of flight.attack.sections) for (const each of count) if (each.target.ship.id === section.aim) each.aircraft += section.count
  }
  const squadrons = new Map<number, AttackSection[]>()
  for (const section of sections) squadrons.set(section.part, [...(squadrons.get(section.part) ?? []), section])
  const sizeOf = (list: AttackSection[]): number => list.reduce((sum, section) => sum + section.count, 0)
  for (const list of [...squadrons.values()].toSorted((a, b) => sizeOf(b) - sizeOf(a))) {
    const ship = count.reduce((best, each) => {
      const less = each.aircraft / each.worth - best.aircraft / best.worth
      return less < 0 || (less === 0 && each.nmi < best.nmi) ? each : best
    })
    ship.aircraft += sizeOf(list)
    for (const section of list) section.aim = ship.target.ship.id
  }
}

/** The ship a section goes for: its squadron's, most of the time, while she is afloat and manned; else one by lot, by worth. */
function chooseShip(state: SimState, world: World, raid: Flight, section: AttackSection, live: readonly Target[]): Target {
  const told = section.aim === undefined ? undefined : live.find(target => target.ship.id === section.aim && target.ship.damage?.abandoned === undefined)
  if (told && roll(state) < FOLLOW_SHARE) return told
  const worth = worthTo(state, world, raid)
  let total = 0
  for (const target of live) total += worth(target)
  let pick = roll(state) * total
  return live.find(candidate => (pick -= worth(candidate)) < 0) ?? (live[0] as Target)
}

/**
 * One section goes in: it goes for its squadron's ship or picks one among those afloat by her worth, flies through her fire and her
 * neighbours', and each aircraft left drops by its chance. Undefined when there is nothing left afloat to attack.
 */
export function runSection(state: SimState, world: World, raid: Flight, section: AttackSection, targets: Target[], harried: boolean, stationary: boolean, weather: Weather): SectionRun | undefined {
  const context = { state, world }
  const squadron = squadronOf(state, raid.parts[section.part]?.squadronId ?? -1)
  const aircraft = squadron && world.data.aircraft[squadron.aircraft]
  if (!squadron || !aircraft) return undefined
  const live = targets.filter(target => !target.ship.sunk)
  if (live.length === 0) return undefined
  let heavyAll = 0
  for (const target of targets) heavyAll += target.flak.heavy
  const { torpedo } = weaponOf(world, aircraft, stationary)
  const dive = aircraft.role === 'diveBomber'
  const level = !torpedo && !dive
  const target = chooseShip(state, world, raid, section, live)
  // Her own guns, and a share of her neighbours' heavy ones; level bombers fly above the light guns.
  const fire = (level ? 0.5 * target.flak.heavy : target.flak.heavy + target.flak.light) + 0.3 * (heavyAll - target.flak.heavy) * (level ? 0.5 : 1)
  const exposure = torpedo ? 1.5 : 1
  const downed = lose(state, raid, [section.part], chance(state, section.count * Math.min(0.5, 1 - Math.exp((-fire * exposure) / 400)) * fragility(aircraft) * (0.5 + roll(state))))
  const dropping = section.count - downed
  const run: SectionRun = { shipId: target.ship.id, position: { ...target.position }, fire, downed, dropped: dropping, bombHits: 0, torpedoHits: 0, nearMisses: 0, claimed: 0 }
  // By its kind of attack, its crew, her size and how she can turn away, the fire it flew through and the cloud.
  // A bomb dropped from height on a ship lying still hits about one time in fifty; on one under way, far fewer.
  const base = torpedo ? 0.11 : dive ? 0.25 : target.knots < 1 ? 0.02 : 0.008
  const size = clamp(target.shipClass.dimensions.lengthM / 240, 0.35, 1.2) * (target.shipClass.type === 'destroyer' ? 0.6 : 1)
  const evading = level && target.knots < 1 ? 1 : target.knots >= 20 ? 1 : target.knots >= 8 ? 1.4 : 2
  // A dive bomber is committed once it tips over, and comes down through a gap in the cloud; fire and cloud spoil it least.
  const spoiled = (1 - Math.min(dive ? 0.25 : 0.4, fire / 150)) * (harried ? 0.85 : 1) * (1 - 0.4 * weather.cloud * (torpedo ? 0.3 : dive ? 0.6 : 1))
  const each = Math.min(0.9, base * EXPERIENCE_FACTOR[squadron.experience] * size * evading * spoiled)
  const drops = torpedo ? 1 : (aircraft.bombs?.count ?? 1)
  for (let plane = 0; plane < dropping; plane++) {
    if (target.ship.sunk) break
    if (torpedo) {
      if (roll(state) < each && roll(state) < reliability(torpedo, state.time)) {
        applyTorpedoHit(context, target.ship, { along: 0.1 + 0.8 * roll(state), from: roll(state) < 0.5 ? 'port' : 'starboard', warheadKg: torpedo.warheadKg })
        run.torpedoHits++
      }
      continue
    }
    // A dive bomber or a pattern lands one of its bombs, or none; the rest fall wide, and one now and then close alongside.
    const bombKg = raid.bombKg ?? aircraft.bombs?.kg ?? 100
    if (roll(state) < Math.min(0.9, each * (level ? drops : 1))) {
      const carrier = target.shipClass.aircraft.flightDeck !== undefined
      const aboard = carrier ? aircraftAboard(state, target.ship.id, target.ship.side) : 0
      applyBombHit(context, target.ship, { bombKg, along: 0.05 + 0.9 * roll(state), level, aircraft: aboard })
      if (carrier) wreckAboard(state, target.ship.id, 0.25)
      run.bombHits++
    } else if (roll(state) < 0.12) {
      applyNearMiss(context, target.ship, bombKg, 0.05 + 0.9 * roll(state), roll(state) < 0.5 ? 'port' : 'starboard')
      run.nearMisses++
    }
  }
  return run
}

/** A section's run counted into a raid's totals. */
export function addRun(result: AttackResult, run: SectionRun): void {
  result.flakLost += run.downed
  result.attacked += run.dropped
  result.bombHits += run.bombHits
  result.torpedoHits += run.torpedoHits
  // A section that went in counts against its ship, hit or not, as the loop over each aircraft did.
  if (run.dropped > 0 && run.shipId !== undefined) {
    const entry = result.hit.get(run.shipId) ?? { bombs: 0, torpedoes: 0 }
    entry.bombs += run.bombHits
    entry.torpedoes += run.torpedoHits
    result.hit.set(run.shipId, entry)
  }
}

function targetsOf(state: SimState, world: World, ships: ShipState[], knotsOf: (ship: ShipState) => number, positionOf: (ship: ShipState) => Position): Target[] {
  return ships.flatMap(ship => {
    const shipClass = classOf(world.data, ship.id)
    if (!shipClass || ship.sunk) return []
    const found = modelOf(world.data, ship.id)
    const limit = found && ship.damage ? condition(shipClass, found.model, ship.damage).maxSpeedKnots : Infinity
    const finished = ship.damage?.abandoned !== undefined
    return [{ ship, shipClass, position: positionOf(ship), knots: Math.min(knotsOf(ship), limit), value: TARGET_VALUE[shipClass.type] * (finished ? 0.1 : 1), flak: finished ? { heavy: 0, light: 0 } : flakOf(world, shipClass, ship.side, state.time) }]
  })
}

/** Where a ship of a task force is: where she has steered to in action, else on her station on its guide. */
export function shipPosition(world: World, taskForce: TaskForce, ship: ShipState): Position {
  if (ship.battle) return { ...ship.battle.position }
  const station = stations(world.data, taskForce).find(each => each.shipId === ship.id)
  if (!station) return { ...taskForce.position }
  const along = station.ahead === 0 ? taskForce.position : destination(taskForce.position, station.ahead < 0 ? taskForce.heading + 180 : taskForce.heading, Math.abs(station.ahead))
  return station.right === 0 ? { ...along } : destination(along, station.right < 0 ? taskForce.heading - 90 : taskForce.heading + 90, Math.abs(station.right))
}

/** The ships of a task force a strike can go for, as they are now: ships at sea work up to speed as a raid comes in, as far as their engines let them. */
export function shipTargets(state: SimState, world: World, taskForce: TaskForce): Target[] {
  const ships = taskForce.shipIds.flatMap(id => state.ships.find(ship => ship.id === id) ?? [])
  const knots = knotsMade(taskForce)
  return targetsOf(state, world, ships, ship => Math.max(ship.battle?.speedKnots ?? knots, 0.75 * (classOf(world.data, ship.id)?.machinery.maxSpeedKnots ?? 20)), ship => shipPosition(world, taskForce, ship))
}

/** A strike's claims as its report gives them. */
export function claimText(bombs: number, torpedoes: number, lost: number): string {
  const claims = [bombs > 0 ? `${bombs} bomb hit${bombs === 1 ? '' : 's'}` : '', torpedoes > 0 ? `${torpedoes} torpedo hit${torpedoes === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and ')
  return `Claims ${claims || 'no hits'}; ${lost} aircraft lost over the target.`
}

/** What the ships under a raid saw of it. */
export function suffered(world: World, result: AttackResult): string {
  const parts: string[] = []
  for (const [id, hits] of result.hit) {
    if (hits.bombs + hits.torpedoes === 0) continue
    const what = [hits.bombs > 0 ? `${hits.bombs} bomb${hits.bombs === 1 ? '' : 's'}` : '', hits.torpedoes > 0 ? `${hits.torpedoes} torpedo${hits.torpedoes === 1 ? '' : 'es'}` : ''].filter(Boolean).join(' and ')
    parts.push(`${shipRecord(world.data, id)?.name ?? 'a ship'} hit by ${what}`)
  }
  return parts.length > 0 ? parts.join('; ') : 'no hits'
}

/** What the defending fighters did, for their side's report. */
export function fought(met: { engaged: number; patrolLost: number }): string {
  return met.engaged > 0 ? `; ${met.engaged} of our fighters met them and ${met.patrolLost === 0 ? 'none were' : met.patrolLost === 1 ? '1 was' : `${met.patrolLost} were`} lost` : ''
}

/** The chance aircraft catch a submarine still on the surface: she dives as soon as she sees them. */
const CAUGHT_SURFACED = 0.1

/**
 * Submarines dive as a raid comes in, and it has nothing to attack unless it catches one on the surface. True when
 * the boats went down and the strike's attack is over before it began.
 */
export function divedAway(state: SimState, world: World, raid: Flight, taskForce: TaskForce): boolean {
  if (taskForce.shipIds.length === 0 || !taskForce.shipIds.every(id => classOf(world.data, id)?.type === 'submarine') || roll(state) <= CAUGHT_SURFACED) return false
  taskForce.submerged = true
  raid.report = 'The submarine dived before the attack.'
  tell(state, { side: raid.side, kind: 'strikeAttacked', position: { ...taskForce.position }, detail: raid.report, ...homeFields(raid.home) })
  return true
}

/**
 * A task force's or a base's fighter patrol meets a strike coming in on it: all of the patrol if the raid was seen in
 * time, a share of it if not. Escorts hold off what they can, and the rest get among the bombers.
 */
export function meetRaid(state: SimState, world: World, raid: Flight, over: Position): StrikeMeeting {
  const warned = raid.detected !== undefined
  const met = intercept(state, world, raid, patrolsOver(state, raid.side, over))
  return { time: state.time, position: { ...raid.position }, from: { ...over }, warned, ...met }
}

/** Both sides' reports of a strike on a task force, once its last section has gone in. */
export function reportAttack(state: SimState, world: World, raid: Flight, taskForce: TaskForce, result: AttackResult, claimed: { bombs: number; torpedoes: number }, before: number, met: StrikeMeeting | undefined): void {
  const lost = before - flightCount(raid)
  raid.report = claimText(claimed.bombs, claimed.torpedoes, lost)
  const contact = state.contacts.find(candidate => candidate.side === raid.side && candidate.taskForceId === taskForce.id)
  tell(state, { side: raid.side, kind: 'strikeAttacked', position: { ...taskForce.position }, detail: raid.report, ...(contact && { contactId: contact.id }), ...homeFields(raid.home) })
  tell(state, { side: taskForce.side, kind: 'airAttack', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position }, detail: `${before} aircraft: ${suffered(world, result)}; ${lost} shot down${met ? fought(met) : ''}.` })
}

/** The ships of the other side lying at a base, as a raid on its harbour finds them now: still, under the base's guns as well as their own. */
export function harbourTargets(state: SimState, world: World, raid: Flight, baseId: string): Target[] {
  const record = world.data.bases[baseId]
  if (!record) return []
  const ships = state.ships.filter(ship => ship.base === baseId && !ship.sunk && ship.side !== raid.side)
  const targets = targetsOf(state, world, ships, () => 0, () => ({ ...record.position }))
  for (const target of targets) target.flak.heavy += BASE_FLAK / Math.max(1, targets.length)
  return targets
}

/** The false hits a section on ships in harbour claims for each aircraft that went in, whatever it carried: bombs, and torpedoes. */
const HARBOUR_FALSE_BOMBS = 0.06
const HARBOUR_FALSE_TORPEDOES = 0.03

/** A section's run on ships in harbour, with what its crews claim: its hits, and false ones of both kinds. */
export function runOnHarbour(state: SimState, world: World, raid: Flight, section: AttackSection, targets: Target[], harried: boolean, weather: Weather): SectionRun | undefined {
  const run = runSection(state, world, raid, section, targets, harried, true, weather)
  if (!run) return undefined
  const torpedoes = run.torpedoHits + chance(state, run.dropped * HARBOUR_FALSE_TORPEDOES)
  run.claimed = run.bombHits + chance(state, run.dropped * HARBOUR_FALSE_BOMBS) + torpedoes
  run.claimedTorpedoes = torpedoes
  return run
}

/** Of a raid's parts, those that drop bombs on a field or a canal's locks: torpedo bombers carry bombs for it, fighters nothing. */
export function bombsOnField(state: SimState, world: World, raid: Flight, part: number): boolean {
  const squadron = squadronOf(state, raid.parts[part]?.squadronId ?? -1)
  const aircraft = squadron && world.data.aircraft[squadron.aircraft]
  return aircraft !== undefined && aircraft.role !== 'fighter' && aircraft.bombs !== undefined
}

/**
 * A section's run on a base's airfield or its canal's locks: the base's fire, then each bomber that bombs well wrecks
 * aircraft on the ground and craters the field, or has its chance of a hit on a gate or a lock wall; or fighters
 * strafing the field. `dispersed`: the field was bombed before this raid, and its aircraft are dispersed and in pens.
 * The locks' hits are counted in the run, and shut the canal as the raid leaves (`hitLocks`).
 */
export function runOnField(state: SimState, world: World, raid: Flight, section: AttackSection, baseId: string, what: 'airfield' | 'locks', harried: boolean, dispersed: boolean): SectionRun | undefined {
  const base = state.bases.find(candidate => candidate.id === baseId)
  const record = world.data.bases[baseId]
  const squadron = squadronOf(state, raid.parts[section.part]?.squadronId ?? -1)
  const aircraft = squadron && world.data.aircraft[squadron.aircraft]
  if (!base || !record || !squadron || !aircraft) return undefined
  const strafing = section.kind === 'strafe'
  // Fighters strafing fly through the fire unharmed, as they did when a raid was one step.
  const downed = strafing ? 0 : lose(state, raid, [section.part], chance(state, section.count * (1 - Math.exp(-BASE_FLAK / 400)) * fragility(aircraft)))
  const dropping = section.count - downed
  const run: SectionRun = { position: { ...record.position }, fire: BASE_FLAK, downed, dropped: dropping, bombHits: 0, torpedoHits: 0, nearMisses: 0, claimed: 0 }
  const effective = strafing ? 0 : dropping * 0.5 * EXPERIENCE_FACTOR[squadron.experience] * (harried ? 0.8 : 1) * Math.min(1.5, ((aircraft.bombs?.kg ?? 0) * (aircraft.bombs?.count ?? 0)) / 500)
  if (what === 'locks') {
    run.bombHits = chance(state, effective * LOCK_HITS_PER_BOMBER)
    run.claimed = run.bombHits
    return run
  }
  let wrecked = 0
  const key = homeKey({ baseId })
  for (const own of state.squadrons) {
    if (homeKey(own.home) !== key) continue
    let up = 0
    for (const flight of state.flights) if (isAirborne(flight)) for (const part of flight.parts) if (part.squadronId === own.id) up += part.count
    const grounded = own.strength - up
    const gone = Math.min(grounded, chance(state, grounded * Math.min(0.6, (effective * 0.008 + (strafing ? dropping : 0) * 0.004) * (dispersed ? 0.4 : 1) * (0.5 + roll(state)))))
    own.strength -= gone
    wrecked += gone
    // Those wrecked come first from flights not yet off.
    for (const flight of state.flights) {
      if (isAirborne(flight) || flight.phase === 'landing') continue
      for (const part of flight.parts) if (part.squadronId === own.id) part.count = Math.min(part.count, Math.max(0, own.strength - up))
    }
  }
  base.airfieldDamage = Math.min(1, (base.airfieldDamage ?? 0) + effective * 0.008)
  base.bombed = state.time
  run.wrecked = wrecked
  run.claimed = wrecked + chance(state, wrecked * 0.4)
  return run
}

/** Both sides' reports of a raid on a base, once its last section has gone in; and a canal's locks hit, shut. */
export function reportBaseAttack(state: SimState, world: World, raid: Flight, baseId: string, what: 'airfield' | 'locks' | 'ships', sections: AttackSection[], before: number, met: StrikeMeeting | undefined): void {
  const base = state.bases.find(candidate => candidate.id === baseId)
  const record = world.data.bases[baseId]
  if (!base || !record) return
  const lost = before - flightCount(raid)
  const runs = sections.flatMap(section => section.run ?? [])
  const sum = (of: (run: SectionRun) => number): number => runs.reduce((total, run) => total + of(run), 0)
  let detail: string
  if (what === 'ships') {
    const result: AttackResult = { bombHits: 0, torpedoHits: 0, flakLost: 0, attacked: 0, hit: new Map() }
    for (const run of runs) addRun(result, run)
    const torpedoes = sum(run => run.claimedTorpedoes ?? 0)
    raid.report = claimText(sum(run => run.claimed) - torpedoes, torpedoes, lost)
    detail = `ships in harbour attacked by ${before} aircraft: ${suffered(world, result)}`
  } else if (what === 'locks') {
    const hits = sum(run => run.bombHits)
    hitLocks(state, world, base, hits)
    raid.report = `Claims ${hits === 0 ? 'no hits' : `${hits} ${hits === 1 ? 'hit' : 'hits'}`} on the Panama Canal's locks; ${lost} aircraft lost over the target.`
    detail = `locks bombed by ${before} aircraft: ${hits === 0 ? 'no hits' : `${hits} ${hits === 1 ? 'hit' : 'hits'}, and the canal is shut`}`
  } else {
    raid.report = `Claims ${sum(run => run.claimed)} aircraft destroyed on the ground; ${lost} aircraft lost over the target.`
    detail = `airfield bombed by ${before} aircraft: ${sum(run => run.wrecked ?? 0)} aircraft wrecked on the ground${(base.airfieldDamage ?? 0) >= 0.5 ? ', and the field is out of action' : ''}`
  }
  tell(state, { side: raid.side, kind: 'strikeAttacked', position: { ...record.position }, baseId, detail: raid.report })
  tell(state, { side: base.side, kind: 'baseBombed', baseId, position: { ...record.position }, detail: `${detail}; ${lost} shot down${met ? fought(met) : ''}.` })
}

/** A base's ground crews fill craters: half a field a day. */
export function repairAirfields(state: SimState, hours: number): void {
  for (const base of state.bases) if (base.airfieldDamage) base.airfieldDamage = Math.max(0, base.airfieldDamage - (hours * 0.5) / 24)
}
