import type { Readiness } from '../air/readiness.ts'
import { timeFromGmt } from '../core/clock.ts'
import { nextRandom } from '../core/random.ts'
import type { GameData, ShipClass } from '../data/schema.ts'
import { claim } from '../detect/claims.ts'
import { tell } from '../detect/messages.ts'
import { classOf } from '../logistics/fuel.ts'
import type { Decision, DecisionKind, ShipDamage, ShipState, SimState, World } from '../state.ts'
import type { Position } from '../world/geometry.ts'
import { shipLost } from '../unit/admiral.ts'
import { type Compartment, type CompartmentKind, type ShipModel, type SystemKind, shipModel } from './shipModel.ts'

/**
 * Damage and damage control (`doc/simulation/damage.md`). A ship has no hit points: her state is the water and
 * fire in her compartments and which of her systems still work, and what she can do follows from those.
 */

const TONS_PER_M3 = 1.025
/** A ship capsizes when her list passes this. */
const CAPSIZE_LIST = 35
/** How readily each kind of space burns. One per line, in name order. */
const FLAMMABILITY: Record<CompartmentKind, number> = {
  boilerRoom: 0.5,
  engineRoom: 0.5,
  fuel: 0.6,
  hangar: 2,
  magazine: 0.3,
  quarters: 1,
  steering: 0.4,
  stores: 1,
  void: 0.1,
}
/** Each working, powered pump takes this much water out of the ship, in cubic metres a second. */
const PUMP_M3_PER_SECOND = 0.15
const LOG_LENGTH = 40
/**
 * What one repair party at full strength does in a second: how much it knocks a fire down with fire main pressure,
 * and the area of hole or sprung bulkhead it stops. A fire grows by 0.002 of itself a second in a space that burns
 * as quarters do, so two parties hold one that hasn't yet taken the whole space; a shell hole at the waterline
 * takes one party twenty minutes.
 */
const PARTY_FIRE = 0.0008
const PARTY_PATCH_M2 = 0.0002
/** The share of hits in a turret's part of the ship that strike the turret, its barbette or its guns. */
const TURRET_SHARE = 0.3
/** The share of hits on a ship's side that are at or below her waterline. */
const WATERLINE_SHARE = 0.12
/** A ship that has lost this share of her crew can no longer be fought or saved. */
const CREW_LOST_SHARE = 0.6
/**
 * A carrier whose hangar is alight from end to end is fought for this long before she is given up: with water on the
 * fire main, and with none. Akagi, hit at 10:26 with her main pump gone, was cleared of all but her captain and
 * fire-fighters at 13:50, and of them that night; Soryu was given up in twenty minutes.
 */
const HANGAR_FOUGHT_SECONDS = 4 * 3600
const HANGAR_LOST_SECONDS = 3600
/** What there is to burn in a space lasts this long at full blaze; in a hangar, with aircraft, bombs and petrol in it, longer. */
const BURNS_SECONDS = 2400
const HANGAR_BURNS_SECONDS = 7200
/**
 * Midway taught Japan's carriers to drain and purge their petrol lines before an attack, as Shokaku did at Santa Cruz,
 * where bombs through her flight deck started no great petrol fire: a hit feeds the hangar's fires this much less.
 */
const LINES_DRAINED_FROM = timeFromGmt(1942, 7, 1)
const LINES_DRAINED = 0.4
/** The chance a shell bursting in a magazine sets it off, before the size of its burst is added. */
const MAGAZINE_RISK = 0.03

export function modelOf(data: GameData, shipId: string): { shipClass: ShipClass; model: ShipModel } | undefined {
  const shipClass = classOf(data, shipId)
  return shipClass && { shipClass, model: shipModel(shipClass, gun => data.guns[gun]?.calibreMm ?? 127) }
}

function zeros(length: number): number[] {
  return Array.from({ length }, () => 0)
}

/** A ship's damage, created undamaged when she is first hit. */
export function ensureDamage(ship: ShipState, model: ShipModel): ShipDamage {
  ship.damage ??= {
    flood: zeros(model.compartments.length),
    breach: zeros(model.compartments.length),
    leak: zeros(model.compartments.length),
    fire: zeros(model.compartments.length),
    burnt: zeros(model.compartments.length),
    heat: zeros(model.compartments.length),
    systems: model.systems.map(() => 1),
    deliberate: [],
    parties: Array.from({ length: model.parties }, (_, index) => ({ compartment: (model.compartments.find(c => c.level === 'deck' && c.section === Math.round(((index + 0.5) / model.parties) * (model.sections - 1))) as Compartment).index, strength: 1, task: 'idle' as const })),
    crewLost: 0,
    shellHits: 0,
    torpedoHits: 0,
    bombHits: 0,
    list: 0,
    trimM: 0,
    floodTons: 0,
    decisions: [],
    declined: [],
    jettisoned: false,
    log: [],
  }
  return ship.damage
}

function note(state: SimState, damage: ShipDamage, text: string): void {
  damage.log.push({ time: state.time, text })
  if (damage.log.length > LOG_LENGTH) damage.log.shift()
}

const fraction = (model: ShipModel, damage: ShipDamage, index: number): number => Math.min(1, (damage.flood[index] as number) / (model.compartments[index] as Compartment).floodableM3)

/** List, trim and the weight of water aboard, worked out from which compartments hold water and how much. */
export function stability(model: ShipModel, damage: ShipDamage): { list: number; trimM: number; floodTons: number; gmM: number } {
  let tons = 0
  let heel = 0
  let pitch = 0
  let freeSurface = 0
  for (const compartment of model.compartments) {
    const water = damage.flood[compartment.index] as number
    if (water <= 0) continue
    const weight = water * TONS_PER_M3
    tons += weight
    heel += weight * compartment.yM
    pitch += weight * compartment.xM
    // Part-flooded spaces cost stability: the water runs to the low side.
    const full = water / compartment.floodableM3
    if (full > 0.05 && full < 0.95) freeSurface += (compartment.lengthM * compartment.widthM ** 3) / 12
  }
  const displacement = model.displacementTons + tons
  const gmM = model.gmM - freeSurface / (displacement / TONS_PER_M3)
  const lever = displacement * Math.max(gmM, 0.02)
  const list = Math.abs(heel) < 1 ? 0 : (Math.atan(heel / lever) * 180) / Math.PI
  // The moment to change trim a centimetre is about a hundredth of the displacement.
  const trimM = pitch / (displacement / 100) / 100
  return { list, trimM, floodTons: tons, gmM }
}

/** What a ship can still do. */
export interface Condition {
  /** The share of her boilers making steam, and of her engines turning. */
  steam: number
  engines: number
  maxSpeedKnots: number
  /** 1 on her turbo-generators, 0.3 on the emergency diesels alone, 0 with neither. */
  power: number
  steering: boolean
  fireMain: boolean
  pumps: number
  turrets: boolean[]
  torpedoMounts: boolean[]
  directors: number
  radar: boolean
  /** How well her guns are served with the men she has left, 1 with a whole crew. */
  crew: number
}

const INTACT = new WeakMap<ShipModel, Condition>()

/** A system works if it wasn't destroyed and its space is neither flooded nor burning fiercely. */
function working(model: ShipModel, damage: ShipDamage, index: number): boolean {
  const system = model.systems[index]
  if (!system || (damage.systems[index] as number) < 0.5) return false
  return fraction(model, damage, system.compartment) < 0.3 && (damage.fire[system.compartment] as number) < 0.5
}

export function condition(shipClass: ShipClass, model: ShipModel, damage: ShipDamage | undefined): Condition {
  if (!damage) {
    let intact = INTACT.get(model)
    if (!intact) {
      intact = { steam: 1, engines: 1, maxSpeedKnots: shipClass.machinery.maxSpeedKnots, power: 1, steering: true, fireMain: true, pumps: 3, turrets: shipClass.main.map(() => true), torpedoMounts: shipClass.torpedoes.map(() => true), directors: 2, radar: true, crew: 1 }
      INTACT.set(model, intact)
    }
    return intact
  }
  const share = (kind: SystemKind): number => {
    const all = model.systems.filter(system => system.kind === kind)
    return all.length === 0 ? 0 : all.filter(system => working(model, damage, system.index)).length / all.length
  }
  const steam = share('boiler')
  const engines = steam > 0 ? share('turbine') : 0
  const generators = steam > 0 ? share('generator') : 0
  const power = damage.abandoned !== undefined ? 0 : generators > 0 ? 1 : share('dieselGenerator') > 0 ? 0.3 : 0
  const drive = Math.min(steam, engines)
  // Speed goes with the cube root of power; water aboard and a heavy list slow her further.
  let maxSpeedKnots = drive <= 0 ? 0 : shipClass.machinery.maxSpeedKnots * (0.15 + 0.85 * Math.cbrt(drive))
  maxSpeedKnots *= Math.max(0.3, 1 - (0.6 * damage.floodTons) / model.reserveTons) * Math.max(0.5, 1 - Math.abs(damage.list) / 40)
  if (damage.abandoned !== undefined) maxSpeedKnots = 0
  const magazines = new Map(model.systems.filter(system => system.kind === 'magazine').map(system => [system.mount, system]))
  const turrets = shipClass.main.map((_, mount) => {
    const turret = model.systems.find(system => system.kind === 'turret' && system.mount === mount)
    const magazine = magazines.get(mount)
    return power > 0 && turret !== undefined && working(model, damage, turret.index) && magazine !== undefined && working(model, damage, magazine.index) && Math.abs(damage.list) < 15
  })
  const torpedoMounts = shipClass.torpedoes.map((tubes, mount) => {
    if (damage.jettisoned) return false
    const system = model.systems.find(candidate => candidate.kind === 'torpedoMount' && candidate.mount === mount)
    return tubes.placing === 'submerged' ? Math.abs(damage.list) < 10 : system !== undefined && working(model, damage, system.index)
  })
  return {
    steam,
    engines,
    maxSpeedKnots,
    power,
    steering: power > 0 && share('steering') > 0,
    fireMain: power > 0 && share('fireMain') > 0 && share('pump') > 0,
    pumps: power * model.systems.filter(system => system.kind === 'pump' && working(model, damage, system.index)).length,
    turrets,
    torpedoMounts,
    directors: model.systems.filter(system => system.kind === 'director' && working(model, damage, system.index)).length,
    radar: power > 0 && share('radar') > 0,
    // Men lost are first made good from the guns' own supply parties, then the guns go short.
    crew: Math.max(0.2, Math.min(1, 1.1 - (1.8 * damage.crewLost) / shipClass.crew)),
  }
}

interface Context {
  state: SimState
  world: World
}

const roll = ({ state }: Context): number => nextRandom(state.random, state.seed, 'damage')

/** Where a ship is: her own place in an engagement, else her task force's. */
export function shipPosition(state: SimState, ship: ShipState): Position | undefined {
  return ship.battle?.position ?? state.taskForces.find(taskForce => taskForce.id === ship.taskForceId)?.position
}

/** A ship goes down: she leaves her task force and both sides are told what they saw. */
export function sinkShip(context: Context, ship: ShipState, how: string): void {
  const { state, world } = context
  if (ship.sunk) return
  const position = { ...(shipPosition(state, ship) ?? (ship.base === undefined ? undefined : world.data.bases[ship.base]?.position) ?? { lat: 0, lon: 0 }) }
  ship.sunk = { time: state.time, position, how }
  const taskForce = state.taskForces.find(candidate => candidate.id === ship.taskForceId)
  tell(state, { side: ship.side, kind: 'shipSunk', shipId: ship.id, position, detail: how, ...(taskForce && { taskForceId: taskForce.id, taskForceName: taskForce.name }) })
  // The enemy is told if it has her task force in sight, and by name only if it had made her out.
  const contact = taskForce && state.contacts.find(candidate => candidate.taskForceId === taskForce.id && candidate.side !== ship.side && candidate.held)
  if (contact) ship.sunk.seen = true
  if (contact) claim(state, world, contact.side, ship, { by: state.airActions.some(action => action.taskForceId === taskForce.id) || (contact.by === 'aircraft' && !state.engagements.some(engagement => engagement.taskForceIds.includes(taskForce.id))) ? 'aircraft' : 'ships', grounds: 'seen', position }, contact)
  shipLost(state, world, ship, taskForce, contact?.level === 'identified')
  if (taskForce) {
    taskForce.shipIds = taskForce.shipIds.filter(id => id !== ship.id)
    if (taskForce.shipIds.length === 0) {
      state.taskForces = state.taskForces.filter(candidate => candidate !== taskForce)
      for (const engagement of state.engagements) engagement.taskForceIds = engagement.taskForceIds.filter(id => id !== taskForce.id)
    }
  }
  delete ship.taskForceId
  delete ship.base
  delete ship.berth
  delete ship.settled
  delete ship.battle
  delete ship.conned
}

/** The explosive in a shell, where the data has none: about a fortieth of an armour-piercing shell and a twelfth of a high-explosive one. */
function burstKg(shell: { kind: string; weightKg: number; burstingChargeKg?: number | undefined }): number {
  return shell.burstingChargeKg ?? shell.weightKg * (shell.kind === 'highExplosive' ? 0.08 : 0.025)
}

/** An explosion of a size inside a compartment: what it wrecks, kills and sets alight. */
function burst(context: Context, model: ShipModel, damage: ShipDamage, index: number, chargeKg: number): void {
  const compartment = model.compartments[index] as Compartment
  for (const system of model.systems) {
    if (system.compartment !== index || system.kind === 'magazine' || system.kind === 'turret') continue
    // One shell bursting in a boiler or engine room usually puts it out of action: steam lines, not the machines.
    if (roll(context) < Math.min(0.95, 0.5 + chargeKg / 10)) damage.systems[system.index] = 0
  }
  damage.fire[index] = Math.min(1, (damage.fire[index] as number) + (0.08 + chargeKg / 30) * Math.min(1.5, FLAMMABILITY[compartment.kind]) * (1 - (damage.burnt[index] as number)))
  if (roll(context) < chargeKg / 25) damage.leak[index] = (damage.leak[index] as number) + 0.05 + chargeKg / 200
  damage.crewLost += Math.round(chargeKg * (1 + 3 * roll(context)))
  for (const party of damage.parties) if (party.compartment === index && roll(context) < 0.5) party.strength = Math.max(0, party.strength - 0.5)
}

/** A magazine goes up, which destroys the ship. */
function magazineExplosion(context: Context, ship: ShipState): void {
  sinkShip(context, ship, 'Blown up by a magazine explosion')
}

/** The chance a shell or bomb bursting among loaded tubes sets off what is in them, and in the oxygen torpedoes' case. */
const TUBES_HIT = 0.06
const OXYGEN_TUBES_HIT = 0.12

function tubesLoaded(ship: ShipState, shipClass: ShipClass): boolean {
  return (ship.tubes ?? shipClass.torpedoes.map(group => group.mounts * group.tubes)).some(count => count > 0)
}

/** The torpedoes on deck go up: the deck and what is under it are wrecked and burning, and her side is opened. */
function tubesExplode(context: Context, ship: ShipState, model: ShipModel, damage: ShipDamage, index: number): void {
  note(context.state, damage, 'Torpedoes exploded in their tubes.')
  burst(context, model, damage, index, 120)
  const below = (model.compartments[index] as Compartment).neighbours.find(n => (model.compartments[n] as Compartment).level === 'hold')
  if (below !== undefined) {
    burst(context, model, damage, below, 60)
    damage.breach[below] = (damage.breach[below] as number) + 1
  }
  damage.jettisoned = true
  ship.tubes = ship.tubes?.map(() => 0)
}

/** Whether something bursting in a space on deck sets off loaded torpedo tubes there (Furutaka's, at Cape Esperance). */
function strikesTubes(context: Context, ship: ShipState, shipClass: ShipClass, model: ShipModel, damage: ShipDamage, index: number): void {
  if (damage.jettisoned || !tubesLoaded(ship, shipClass)) return
  const mount = model.systems.find(system => system.kind === 'torpedoMount' && system.compartment === index)
  if (!mount) return
  const oxygen = shipClass.torpedoes[mount.mount ?? 0]?.torpedo === 'ijn-61cm-type-93'
  if (roll(context) < (oxygen ? OXYGEN_TUBES_HIT : TUBES_HIT)) tubesExplode(context, ship, model, damage, index)
}

export interface ShellHit {
  gun: string
  /** Where along her length it struck, 0 at the bow and 1 at the stern. */
  along: number
  /** The side it came from. */
  from: 'port' | 'starboard'
  angleOfFallDegrees: number
  sidePenetrationMm: number
  deckPenetrationMm: number
  /** How far off the beam the line of fire is, in degrees: 0 square on, 90 end on. */
  obliquityDegrees: number
}

/** What a hit did, for the log and the tests. */
export type HitResult = 'belt' | 'bounced' | 'deck' | 'passedThrough' | 'turret' | 'underwater' | 'upperWorks'

/** A shell strikes a ship: where, whether it gets through her armour there, and what it does inside. */
export function applyShellHit(context: Context, ship: ShipState, hit: ShellHit): HitResult | undefined {
  const { state, world } = context
  const found = modelOf(world.data, ship.id)
  const gun = world.data.guns[hit.gun]
  const shell = gun?.shells[0]
  if (!found || !gun || !shell || ship.sunk) return undefined
  const { shipClass, model } = found
  const damage = ensureDamage(ship, model)
  damage.shellHits++
  const section = Math.min(model.sections - 1, Math.floor(hit.along * model.sections))
  const inCitadel = section >= model.citadel[0] && section <= model.citadel[1]
  const charge = burstKg(shell)
  const deckIndex = (model.compartments.find(c => c.section === section && c.level === 'deck') as Compartment).index
  const centreIndex = (model.compartments.find(c => c.section === section && c.level === 'hold' && c.side === 'centre') as Compartment).index
  const wingIndex = model.wide ? (model.compartments.find(c => c.section === section && c.level === 'hold' && c.side === hit.from) as Compartment).index : centreIndex

  // The deck shows more of itself to a plunging shell, the side to a flat one.
  const fall = (hit.angleOfFallDegrees * Math.PI) / 180
  const deckShown = shipClass.dimensions.beamM * Math.sin(fall)
  const sideShown = (model.freeboardM + 2) * Math.cos(fall)
  const where = roll(context) * (deckShown + sideShown)
  const turret = model.systems.find(system => system.kind === 'turret' && (model.compartments[system.compartment] as Compartment).section === section && (damage.systems[system.index] as number) > 0)
  let result: HitResult
  if (turret && roll(context) < TURRET_SHARE) {
    result = 'turret'
    if (hit.sidePenetrationMm >= shipClass.armour.turretFace) {
      damage.systems[turret.index] = 0
      damage.crewLost += Math.round(4 + 10 * roll(context))
      const magazine = model.systems.find(system => system.kind === 'magazine' && system.mount === turret.mount)
      // Flash down the hoists reaches the magazine now and then, unless it has been flooded.
      if (magazine && !damage.deliberate.includes(magazine.compartment) && roll(context) < 0.04) {
        magazineExplosion(context, ship)
        return result
      }
      note(state, damage, `${turret.name} knocked out.`)
    } else if (roll(context) < 0.35) {
      damage.systems[turret.index] = 0.4
      note(state, damage, `${turret.name} jammed by a hit.`)
    }
  } else if (where < deckShown) {
    if (!inCitadel || hit.deckPenetrationMm >= shipClass.armour.deck) {
      result = 'deck'
      const index = inCitadel || roll(context) < 0.4 ? centreIndex : deckIndex
      burst(context, model, damage, index, charge)
      if (index === centreIndex && (model.compartments[index] as Compartment).kind === 'magazine' && !damage.deliberate.includes(index) && roll(context) < MAGAZINE_RISK + charge / 400) {
        magazineExplosion(context, ship)
        return result
      }
    } else {
      result = 'upperWorks'
      burst(context, model, damage, deckIndex, charge)
    }
  } else if (roll(context) < WATERLINE_SHARE) {
    // A shell at the waterline or falling just short opens her plating to the sea.
    result = 'underwater'
    damage.breach[wingIndex] = (damage.breach[wingIndex] as number) + (gun.calibreMm / 1000) ** 2 * 6
  } else if (roll(context) < 0.4) {
    const belt = inCitadel ? shipClass.armour.belt : 0
    const effective = hit.sidePenetrationMm * Math.cos((Math.min(80, hit.obliquityDegrees) * Math.PI) / 180)
    if (effective >= belt) {
      result = 'belt'
      // Through the belt and whatever lies outboard of the machinery and magazines.
      const index = !model.wide || effective >= belt * 1.25 + 25 ? centreIndex : wingIndex
      burst(context, model, damage, index, charge)
      damage.breach[wingIndex] = (damage.breach[wingIndex] as number) + (gun.calibreMm / 1000) ** 2
      if (index === centreIndex && (model.compartments[index] as Compartment).kind === 'magazine' && !damage.deliberate.includes(index) && roll(context) < MAGAZINE_RISK + charge / 400) {
        magazineExplosion(context, ship)
        return result
      }
    } else {
      result = 'bounced'
    }
  } else if (shell.kind === 'armourPiercing' && gun.calibreMm >= 200 && shipClass.armour.belt === 0 && roll(context) < 0.6) {
    // Heavy armour-piercing shell goes through an unarmoured ship without meeting anything to burst on.
    result = 'passedThrough'
    damage.crewLost += Math.round(3 * roll(context))
  } else {
    result = 'upperWorks'
    burst(context, model, damage, deckIndex, charge)
    strikesTubes(context, ship, shipClass, model, damage, deckIndex)
  }
  refresh(context, ship, model, damage)
  return result
}

export interface BombHit {
  bombKg: number
  /** Where along her length it struck, 0 at the bow and 1 at the stern. */
  along: number
  /** Dropped from a height in level flight, which strikes harder than one from a dive. */
  level: boolean
  /** What was burning to be had where it struck: armed and fuelled aircraft, 0 for none and 1 for a deck or hangar full. */
  aircraft: number
  /** What a carrier had aboard, and whether the raid was seen coming: not used here yet. */
  readiness?: Readiness
  warned?: boolean
}

/** How much deck armour a bomb goes through, in millimetres: by its weight, and more from a height. */
export function bombPenetrationMm(bombKg: number, level: boolean): number {
  return 4.5 * Math.sqrt(bombKg) * (level ? 1.25 : 1)
}

/** A bomb strikes a ship's deck: whether it gets through, and what it does where it bursts. */
export function applyBombHit(context: Context, ship: ShipState, hit: BombHit): 'deck' | 'hold' | undefined {
  const { state, world } = context
  const found = modelOf(world.data, ship.id)
  if (!found || ship.sunk) return undefined
  const { shipClass, model } = found
  const damage = ensureDamage(ship, model)
  damage.bombHits++
  const section = Math.min(model.sections - 1, Math.floor(hit.along * model.sections))
  const inCitadel = section >= model.citadel[0] && section <= model.citadel[1]
  const deckIndex = (model.compartments.find(c => c.section === section && c.level === 'deck') as Compartment).index
  const centreIndex = (model.compartments.find(c => c.section === section && c.level === 'hold' && c.side === 'centre') as Compartment).index
  // About a third of a bomb's weight is its filling, which bursts in the open or in large spaces: it does there what
  // a shell's much smaller burster does shut inside a compartment, so it is counted at a seventh.
  const charge = Math.min(25, hit.bombKg * 0.3 * 0.15)
  const penetration = bombPenetrationMm(hit.bombKg, hit.level)
  let result: 'deck' | 'hold' = 'deck'
  if (shipClass.aircraft.flightDeck) {
    if (penetration >= (shipClass.armour.flightDeck ?? 0)) {
      // Each hole takes hours to plate over; aircraft can't be worked across it.
      damage.deckOutUntil = Math.max(damage.deckOutUntil ?? state.time, state.time) + (ship.side === 'allies' ? 1.5 : 4) * 3600
      note(state, damage, 'Bomb through the flight deck.')
    } else {
      note(state, damage, 'Bomb burst on the armoured flight deck.')
      damage.fire[deckIndex] = Math.min(1, (damage.fire[deckIndex] as number) + 0.05)
      refresh(context, ship, model, damage)
      return result
    }
  }
  if (inCitadel && penetration >= shipClass.armour.deck + (shipClass.aircraft.flightDeck ? 25 : 0) && roll(context) < 0.6) {
    result = 'hold'
    // What gets through an armoured deck is the bomb's case more than its filling: less than half the burst of one on deck.
    burst(context, model, damage, centreIndex, charge * 0.4)
    if ((model.compartments[centreIndex] as Compartment).kind === 'magazine' && !damage.deliberate.includes(centreIndex) && roll(context) < MAGAZINE_RISK + charge / 400) {
      magazineExplosion(context, ship)
      return result
    }
  } else {
    burst(context, model, damage, deckIndex, charge)
  }
  // Armed and fuelled aircraft where it burst feed the fire, and the hangar's length with it.
  if (hit.aircraft > 0) {
    for (const compartment of model.compartments) {
      if (compartment.kind !== 'hangar') continue
      const near = Math.abs(compartment.section - section) <= 1 ? 1 : 0.5
      damage.fire[compartment.index] = Math.min(1, (damage.fire[compartment.index] as number) + 0.6 * hit.aircraft * near * (ship.side === 'japan' && state.time >= LINES_DRAINED_FROM ? LINES_DRAINED : 1))
    }
    note(state, damage, 'Aircraft on fire; bombs and fuel going up among them.')
  }
  refresh(context, ship, model, damage)
  return result
}

/** A bomb bursts in the water close alongside, which opens her plating a little. */
export function applyNearMiss(context: Context, ship: ShipState, bombKg: number, along: number, from: 'port' | 'starboard'): void {
  const found = modelOf(context.world.data, ship.id)
  if (!found || ship.sunk) return
  const { model } = found
  const damage = ensureDamage(ship, model)
  const section = Math.min(model.sections - 1, Math.floor(along * model.sections))
  const wing = model.compartments.find(c => c.section === section && c.level === 'hold' && c.side === (model.wide ? from : 'centre')) as Compartment
  damage.breach[wing.index] = (damage.breach[wing.index] as number) + 0.02 + bombKg / 5000
  refresh(context, ship, model, damage)
}

/**
 * What heavy weather does to a ship over a spell of it (`doc/simulation/weather.md`, "Typhoons"): the sea stoves in
 * her forward plating and floods the bow, carries away what stands on deck (radar, directors, torpedo mounts),
 * strains her hull (days of yard work on her repair bill) and on a carrier can fold the forward flight deck; and a
 * small ship light for want of fuel can roll over. `severity` is 0 in a whole gale and grows with the wind: 1 at 100
 * knots, 2.8 at 140. Returns what happened worth telling, if anything.
 */
export function applyStormDamage(context: Context, ship: ShipState, severity: number, seconds: number, typhoon: boolean): string | undefined {
  const { state, world } = context
  const found = modelOf(world.data, ship.id)
  if (!found || ship.sunk || severity <= 0) return undefined
  const { shipClass, model } = found
  // A submarine dives and rides it out below.
  if (shipClass.type === 'submarine') return undefined
  const spell = seconds / 600
  // Small ships take it worst; a destroyer of 1,600 tons about one and a half times a 3,000-ton ship, a battleship a fifth.
  const small = Math.min(3, Math.max(0.15, (3000 / shipClass.displacement.standardTons) ** 0.7))
  // A ship low on fuel rides high and rolls: her tanks are her ballast below a third full unless she floods them.
  const fuelShare = shipClass.fuel.tons > 0 ? ship.fuelTons / shipClass.fuel.tons : 1
  const light = 1 + (3 * Math.max(0, 0.3 - fuelShare)) / 0.3
  // Rolling over takes a typhoon's worst at sea, steep in the wind; a winter gale's long seas only strain her (war
  // runs with gales able to roll ships over lost the Allies over a hundred escorts and submarines to them).
  const capsize = typhoon ? 0.0002 * severity ** 2.5 * small ** 3 * light * light * spell : 0
  if (roll(context) < capsize) {
    sinkShip(context, ship, 'Capsized in a typhoon')
    return 'capsized'
  }
  const damage = ensureDamage(ship, model)
  let told: string | undefined
  // A typhoon's seas breaking over the bow open her forward plating. Not a gale's: nothing at sea mends it, so a
  // gale's share would build up voyage after voyage.
  const bow = model.compartments.find(c => c.section === 0 && c.level === 'hold' && c.side === 'centre') ?? model.compartments.find(c => c.section === 0 && c.level === 'hold')
  if (bow && typhoon) damage.breach[bow.index] = (damage.breach[bow.index] as number) + 0.0015 * severity * small * spell
  // What stands on deck is carried away.
  for (const system of model.systems) {
    if (system.kind !== 'radar' && system.kind !== 'director' && system.kind !== 'torpedoMount') continue
    if ((damage.systems[system.index] as number) > 0 && roll(context) < 0.012 * severity * small * spell) {
      damage.systems[system.index] = 0
      note(state, damage, `${system.name} carried away by the sea.`)
      told ??= `${system.name} carried away`
    }
  }
  // The hull strained: plates sprung, frames buckled. A long ship can lose her bow.
  damage.stormDays = (damage.stormDays ?? 0) + 0.12 * severity * small * spell
  if (roll(context) < 0.003 * severity * spell) {
    damage.stormDays += 20
    note(state, damage, 'Her bow has buckled under the seas.')
    told = 'her bow buckled'
  }
  if (shipClass.aircraft.flightDeck && roll(context) < 0.015 * severity * spell) {
    damage.deckOutUntil = Math.max(damage.deckOutUntil ?? state.time, state.time) + 2 * 86400
    damage.stormDays += 10
    note(state, damage, 'The forward flight deck has folded under the seas.')
    told = 'the forward flight deck folded'
  }
  refresh(context, ship, model, damage)
  return ship.sunk ? 'capsized' : told
}

export interface TorpedoHit {
  along: number
  from: 'port' | 'starboard'
  warheadKg: number
}

/** A warhead of this size, the Type 93's, does the whole of what follows; a smaller one in proportion. */
const FULL_WARHEAD_KG = 490
/** The chance it sets off a magazine it opens. */
const TORPEDO_MAGAZINE_RISK = 0.25
/** The chance its shock puts a system out of action, in the section it struck and those next to it. */
const SHOCK = [0.5, 0.3, 0.12] as const
/** The chance a bulkhead near the hole is sprung, and how far it leaks. */
const BULKHEAD_SPRUNG = 0.6
const SPRUNG_LEAK = 0.25
/** The chance oil from her opened bunkers takes fire. */
const OIL_FIRE = 0.6

/** A torpedo explodes against a ship's side. */
export function applyTorpedoHit(context: Context, ship: ShipState, hit: TorpedoHit): void {
  const { state, world } = context
  const found = modelOf(world.data, ship.id)
  if (!found || ship.sunk) return
  const { shipClass, model } = found
  const damage = ensureDamage(ship, model)
  damage.torpedoHits++
  const section = Math.min(model.sections - 1, Math.floor(hit.along * model.sections))
  const holdOf = (at: number, side: Compartment['side']): Compartment | undefined => model.compartments.find(c => c.section === at && c.level === 'hold' && c.side === side)
  // A small ship can be broken in two by one large warhead.
  if (model.displacementTons < 3200 && hit.warheadKg >= 300 && roll(context) < 0.35) {
    sinkShip(context, ship, 'Broken in two by a torpedo')
    return
  }
  const centre = holdOf(section, 'centre') as Compartment
  const before = damage.breach[centre.index] as number
  if (model.wide) {
    const wing = holdOf(section, hit.from) as Compartment
    damage.breach[wing.index] = (damage.breach[wing.index] as number) + 6
    for (const beside of [section - 1, section + 1]) {
      const next = holdOf(beside, hit.from)
      if (next) damage.breach[next.index] = (damage.breach[next.index] as number) + 1.5
    }
    // A side protection system holds a warhead it was deep enough for; a larger one, or a ship with none, is opened to her vitals.
    const depth = wing.kind === 'void' ? shipClass.layout.torpedoDefenceDepthM : 0
    if (hit.warheadKg > 70 * depth) damage.breach[centre.index] = (damage.breach[centre.index] as number) + (depth > 0 ? 1.5 : 4)
    else damage.leak[wing.index] = (damage.leak[wing.index] as number) + 0.03
  } else {
    damage.breach[centre.index] = (damage.breach[centre.index] as number) + 8
    for (const beside of [section - 1, section + 1]) {
      const next = holdOf(beside, 'centre')
      if (next) damage.breach[next.index] = (damage.breach[next.index] as number) + 2
    }
  }
  // Whether her vitals are open to it: a protection system deep enough for the warhead keeps the blast out of them.
  const opened = (damage.breach[centre.index] as number) > before
  const size = Math.min(1, hit.warheadKg / FULL_WARHEAD_KG)
  if (opened && centre.kind === 'magazine' && !damage.deliberate.includes(centre.index) && roll(context) < TORPEDO_MAGAZINE_RISK * size) {
    magazineExplosion(context, ship)
    return
  }
  // The shock breaks machinery loose and cuts power well beyond the hole, less where the blast was kept out.
  for (const system of model.systems) {
    const away = Math.abs((model.compartments[system.compartment] as Compartment).section - section)
    if (away < SHOCK.length && roll(context) < (SHOCK[away] as number) * (opened ? 0.5 + size : 0.5)) damage.systems[system.index] = 0
  }
  if (opened) {
    // Bulkheads to either side are sprung, and the water works through them until they are shored.
    for (const beside of [section - 2, section - 1, section, section + 1, section + 2]) {
      const next = holdOf(beside, 'centre')
      if (next && roll(context) < BULKHEAD_SPRUNG) damage.leak[next.index] = (damage.leak[next.index] as number) + SPRUNG_LEAK * size * (0.5 + roll(context))
    }
    // Oil from her opened bunkers burns, and the fire goes up through the hole with it.
    if (roll(context) < OIL_FIRE) {
      const deck = model.compartments.find(c => c.section === section && c.level === 'deck') as Compartment
      for (const index of [centre.index, deck.index]) damage.fire[index] = Math.min(1, (damage.fire[index] as number) + 0.3 + 0.4 * size)
    }
  } else if (roll(context) < 0.3) damage.fire[centre.index] = Math.min(1, (damage.fire[centre.index] as number) + 0.3)
  damage.crewLost += Math.round(10 + 30 * roll(context))
  note(state, damage, `Torpedo hit to ${hit.from}, frame ${Math.round(hit.along * 100)}.`)
  refresh(context, ship, model, damage)
}

/** Brings list, trim and water aboard up to date, and sinks her if she can no longer float. */
function refresh(context: Context, ship: ShipState, model: ShipModel, damage: ShipDamage): void {
  const now = stability(model, damage)
  damage.list = now.list
  damage.trimM = now.trimM
  damage.floodTons = now.floodTons
  if (Math.abs(now.list) >= CAPSIZE_LIST || (now.gmM <= 0 && Math.abs(now.list) > 5)) sinkShip(context, ship, 'Capsized')
  else if (now.floodTons >= model.reserveTons) sinkShip(context, ship, 'Foundered')
  else if (Math.abs(now.trimM) / 2 > model.freeboardM + 1) sinkShip(context, ship, now.trimM > 0 ? 'Sank by the bow' : 'Sank by the stern')
}

function raise(context: Context, ship: ShipState, damage: ShipDamage, kind: DecisionKind, compartments: number[], reason: string, seconds: number): void {
  const { state } = context
  if (damage.decisions.some(decision => decision.kind === kind) || damage.declined.some(declined => declined.kind === kind && declined.until > state.time)) return
  const decision: Decision = { id: state.nextId++, kind, compartments, reason, raised: state.time, deadline: state.time + seconds }
  damage.decisions.push(decision)
  // Only the ship the player is conning asks; every other ship's captain decides for himself.
  if (ship.conned) tell(state, { side: ship.side, kind: 'decisionNeeded', shipId: ship.id, detail: reason, ...(shipPosition(state, ship) && { position: { ...(shipPosition(state, ship) as Position) } }) })
}

/** One per line, in name order. */
export const DECISION_LABELS: Record<DecisionKind, string> = {
  abandonShip: 'Abandon ship',
  counterFlood: 'Counter-flood',
  floodMagazine: 'Flood the magazine',
  jettisonTorpedoes: 'Jettison torpedoes',
}

/** Carries out a decision, or records that the captain turned it down. */
export function decide(context: Context, ship: ShipState, decisionId: number, accept: boolean): boolean {
  const { state, world } = context
  const found = modelOf(world.data, ship.id)
  const damage = ship.damage
  const decision = damage?.decisions.find(candidate => candidate.id === decisionId)
  if (!found || !damage || !decision) return false
  damage.decisions = damage.decisions.filter(candidate => candidate !== decision)
  if (!accept) {
    damage.declined.push({ kind: decision.kind, until: state.time + 600 })
    note(state, damage, `${DECISION_LABELS[decision.kind]}: not done.`)
    return true
  }
  switch (decision.kind) {
    case 'abandonShip':
      damage.abandoned = state.time
      damage.parties = []
      break
    case 'counterFlood':
    case 'floodMagazine':
      for (const index of decision.compartments) if (!damage.deliberate.includes(index)) damage.deliberate.push(index)
      break
    case 'jettisonTorpedoes':
      damage.jettisoned = true
      ship.tubes = ship.tubes?.map(() => 0)
      ship.reloads = ship.reloads?.map(() => 0)
      break
  }
  note(state, damage, `${DECISION_LABELS[decision.kind]}: ordered.`)
  return true
}

/** The damage control officer: where the parties go, and what he puts to the captain. */
function officer(context: Context, ship: ShipState, shipClass: ShipClass, model: ShipModel, damage: ShipDamage, state_: Condition): void {
  const { state } = context
  if (damage.abandoned !== undefined) return
  // Fires first, the fiercest and those by a magazine before the rest; then the boundaries of the flooding.
  const magazines = new Set(model.compartments.filter(c => c.kind === 'magazine').map(c => c.index))
  const nearMagazine = (c: Compartment): boolean => magazines.has(c.index) || c.neighbours.some(n => magazines.has(n))
  const fires = model.compartments.filter(c => (damage.fire[c.index] as number) > 0.02).sort((a, b) => Number(nearMagazine(b)) - Number(nearMagazine(a)) || (damage.fire[b.index] as number) - (damage.fire[a.index] as number))
  const floods = model.compartments.filter(c => ((damage.breach[c.index] as number) > 0 && (damage.breach[c.index] as number) < 1.5) || (damage.leak[c.index] as number) > 0).sort((a, b) => (damage.flood[b.index] as number) - (damage.flood[a.index] as number))
  const work: { compartment: number; task: 'fire' | 'flood' }[] = [...fires.map(c => ({ compartment: c.index, task: 'fire' as const })), ...floods.map(c => ({ compartment: c.index, task: 'flood' as const }))]
  damage.parties.forEach((party, index) => {
    // Two parties to the worst job before any go to the next.
    const job = work[Math.floor(index / 2)] ?? work[index % Math.max(1, work.length)]
    if (job) Object.assign(party, job)
    else party.task = 'idle'
  })

  // Judged by the list she will have once the spaces already ordered flooded are full, so she isn't flooded twice for one list.
  const filled = (extra: readonly Compartment[]): ShipDamage => ({ ...damage, flood: damage.flood.map((water, index) => (damage.deliberate.includes(index) || extra.some(c => c.index === index) ? (model.compartments[index] as Compartment).floodableM3 : water)) })
  const settled = stability(model, filled([])).list
  if (Math.abs(damage.list) >= 8 && Math.abs(settled) >= 8) {
    const low = settled > 0 ? 'starboard' : 'port'
    const high = low === 'starboard' ? 'port' : 'starboard'
    const open = model.compartments.filter(c => c.level === 'hold' && c.side === high && !damage.deliberate.includes(c.index) && fraction(model, damage, c.index) < 0.5).sort((a, b) => b.floodableM3 - a.floodableM3)
    // The largest spaces that bring her back without rolling her the other way.
    const spaces: Compartment[] = []
    for (const c of open) {
      if (spaces.length === 2) break
      if (Math.sign(stability(model, filled([...spaces, c])).list) !== -Math.sign(settled)) spaces.push(c)
    }
    const room = model.reserveTons - damage.floodTons
    const cost = spaces.reduce((sum, c) => sum + c.floodableM3 * TONS_PER_M3, 0)
    if (spaces.length > 0 && cost < room * 0.6) raise(context, ship, damage, 'counterFlood', spaces.map(c => c.index), `List ${Math.abs(damage.list).toFixed(0)}° to ${low}; flooding ${spaces.length} ${high} ${spaces.length === 1 ? 'space' : 'spaces'} takes on about ${Math.round(cost)} tons and brings her back`, 180)
  }
  for (const c of model.compartments) {
    if (c.kind !== 'magazine' || damage.deliberate.includes(c.index)) continue
    const fire = Math.max(damage.fire[c.index] as number, ...c.neighbours.map(n => damage.fire[n] as number))
    if (fire > 0.3 || (damage.heat[c.index] as number) > 0.3) raise(context, ship, damage, 'floodMagazine', [c.index], `Fire at the magazine in section ${c.section + 1}; flooding it silences its guns and saves the ship`, 90)
  }
  const tubes = (ship.tubes ?? shipClass.torpedoes.map(group => (group.placing === 'submerged' ? 0 : group.mounts * group.tubes))).reduce((sum, count) => sum + count, 0)
  if (!damage.jettisoned && tubes > 0) {
    const mounts = model.systems.filter(system => system.kind === 'torpedoMount')
    if (mounts.some(mount => (damage.fire[mount.compartment] as number) > 0.3)) raise(context, ship, damage, 'jettisonTorpedoes', [], 'Fire at the torpedo tubes; over the side with them before they cook off', 120)
  }
  const burning = damage.fire.filter(fire => fire > 0.6).length / damage.fire.length
  const sinking = damage.floodTons > model.reserveTons * 0.85 || Math.abs(damage.list) > 25
  const crewGone = !damage.salvage && damage.crewLost > shipClass.crew * CREW_LOST_SHARE
  // A carrier's hangar alight from end to end is fought for as long as there is hope of it, and then she is given up.
  const hangars = model.compartments.filter(c => c.kind === 'hangar')
  if (hangars.length > 0 && hangars.every(c => (damage.fire[c.index] as number) > 0.6)) damage.ablazeSince ??= state.time
  else delete damage.ablazeSince
  const hangarAblaze = damage.ablazeSince !== undefined && state.time - damage.ablazeSince >= (state_.fireMain || damage.alongside ? HANGAR_FOUGHT_SECONDS : HANGAR_LOST_SECONDS)
  if (sinking || crewGone || hangarAblaze || (burning > 0.5 && state_.power === 0)) raise(context, ship, damage, 'abandonShip', [], sinking ? 'She is going; nothing more can be done' : crewGone ? 'Too few men are left to fight her or save her' : hangarAblaze ? 'The hangar is ablaze from end to end and can\'t be fought' : 'Fires are out of control and there is no power to fight them', 300)

  // A ship no one is conning decides as her officer recommends; a conned one's decision waits for its deadline.
  for (const decision of [...damage.decisions]) {
    // Getting torpedoes over the side takes the time it takes.
    if ((!ship.conned && decision.kind !== 'jettisonTorpedoes') || decision.deadline <= state.time) decide(context, ship, decision.id, true)
  }
}

/** Carries a ship's flooding, fires and damage control forward by a number of seconds. */
export function damageStep(context: Context, ship: ShipState, seconds: number): void {
  const { world } = context
  const found = modelOf(world.data, ship.id)
  const damage = ship.damage
  if (!found || !damage || ship.sunk) return
  const { shipClass, model } = found
  // Ships alongside pass over hoses, pumps and power (`disabled.ts`).
  const own = condition(shipClass, model, damage)
  const now = damage.alongside ? { ...own, fireMain: true, pumps: own.pumps + 1 } : own

  // Water comes in through holes, spreads through damaged bulkheads, and goes out by the pumps.
  for (const c of model.compartments) {
    const index = c.index
    const hole = damage.breach[index] as number
    if (hole > 0 && c.level === 'hold') damage.flood[index] = Math.min(c.floodableM3, (damage.flood[index] as number) + 4.6 * hole * seconds)
    if (damage.deliberate.includes(index)) damage.flood[index] = Math.min(c.floodableM3, (damage.flood[index] as number) + (c.floodableM3 / 300) * seconds)
    const leak = damage.leak[index] as number
    if (leak > 0) {
      for (const n of c.neighbours) {
        const other = model.compartments[n] as Compartment
        // Water finds its level; it doesn't climb to the deck above until the hold is nearly full.
        const from = fraction(model, damage, index) > fraction(model, damage, n) ? index : n
        const to = from === index ? n : index
        const head = fraction(model, damage, from) - fraction(model, damage, to)
        if (head <= 0 || ((model.compartments[to] as Compartment).level === 'deck' && fraction(model, damage, from) < 0.95)) continue
        const moved = Math.min(damage.flood[from] as number, 3 * leak * head * seconds, other.floodableM3)
        damage.flood[from] = (damage.flood[from] as number) - moved
        damage.flood[to] = Math.min((model.compartments[to] as Compartment).floodableM3, (damage.flood[to] as number) + moved)
      }
    }
    // A bulkhead beside a flooded space gives way now and then unless it is shored.
    if (fraction(model, damage, index) > 0.9 && leak === 0 && !damage.deliberate.includes(index)) {
      const shored = damage.parties.some(party => party.task === 'flood' && c.neighbours.includes(party.compartment))
      if (roll(context) < (shored ? 0.003 : 0.01) * (seconds / 60)) damage.leak[index] = 0.05
    }
  }
  let capacity = now.pumps * PUMP_M3_PER_SECOND * seconds
  for (const c of model.compartments) {
    if (capacity <= 0) break
    const index = c.index
    // Pumps gain only on spaces whose holes are small or stopped.
    if ((damage.flood[index] as number) <= 0 || (damage.breach[index] as number) > 0.05 || damage.deliberate.includes(index)) continue
    const out = Math.min(damage.flood[index] as number, capacity)
    damage.flood[index] = (damage.flood[index] as number) - out
    capacity -= out
  }

  // Fire grows on what there is to burn, spreads with the heat, and dies when it has burnt it.
  for (const c of model.compartments) {
    const index = c.index
    let fire = damage.fire[index] as number
    if (fire <= 0) continue
    if (fraction(model, damage, index) > 0.6) fire = 0
    const burnt = damage.burnt[index] as number
    fire = Math.min(1, fire + fire * 0.002 * FLAMMABILITY[c.kind] * (1 - burnt) * seconds)
    damage.burnt[index] = Math.min(1, burnt + (fire * seconds) / (c.kind === 'hangar' ? HANGAR_BURNS_SECONDS : BURNS_SECONDS))
    if (burnt >= 1) fire = Math.max(0, fire - 0.002 * seconds)
    if (fire > 0.6) {
      for (const n of c.neighbours) {
        const other = model.compartments[n] as Compartment
        if ((damage.fire[n] as number) === 0 && (damage.burnt[n] as number) < 1 && roll(context) < 0.04 * FLAMMABILITY[other.kind] * (seconds / 60)) damage.fire[n] = 0.1
      }
      for (const system of model.systems) if (system.compartment === index && system.kind !== 'magazine' && (damage.systems[system.index] as number) > 0 && roll(context) < 0.1 * (seconds / 60)) damage.systems[system.index] = 0
    }
    damage.fire[index] = fire
  }
  for (const party of damage.parties) {
    if (party.strength <= 0) continue
    const index = party.compartment
    if (party.task === 'fire') damage.fire[index] = Math.max(0, (damage.fire[index] as number) - PARTY_FIRE * party.strength * (now.fireMain ? 1 : 0.3) * seconds)
    if (party.task === 'flood') {
      if ((damage.breach[index] as number) < 1.5) damage.breach[index] = Math.max(0, (damage.breach[index] as number) - PARTY_PATCH_M2 * party.strength * seconds)
      damage.leak[index] = Math.max(0, (damage.leak[index] as number) - PARTY_PATCH_M2 * party.strength * seconds)
    }
    // Men are found from the rest of the crew to bring a party back to strength.
    if (party.strength < 1) party.strength = Math.min(1, party.strength + seconds / 6000)
  }

  // Heat reaches magazines and the torpedoes on deck.
  for (const c of model.compartments) {
    if (c.kind !== 'magazine' || damage.deliberate.includes(c.index)) continue
    const fire = Math.max(damage.fire[c.index] as number, 0.6 * Math.max(0, ...c.neighbours.map(n => damage.fire[n] as number)))
    damage.heat[c.index] = fire > 0.4 ? (damage.heat[c.index] as number) + (fire * seconds) / 480 : Math.max(0, (damage.heat[c.index] as number) - seconds / 1200)
    if ((damage.heat[c.index] as number) >= 1) {
      magazineExplosion(context, ship)
      return
    }
  }
  if (!damage.jettisoned) {
    const aboard = tubesLoaded(ship, shipClass)
    for (const mount of model.systems) {
      if (mount.kind !== 'torpedoMount' || !aboard || (damage.fire[mount.compartment] as number) < 0.5) continue
      const oxygen = shipClass.torpedoes[mount.mount ?? 0]?.torpedo === 'ijn-61cm-type-93'
      if (roll(context) < (oxygen ? 0.1 : 0.05) * (seconds / 60)) {
        tubesExplode(context, ship, model, damage, mount.compartment)
        break
      }
    }
  }

  refresh(context, ship, model, damage)
  if (ship.sunk) return
  officer(context, ship, shipClass, model, damage, now)
  refresh(context, ship, model, damage)
}

/** Whether a ship's damage still needs carrying forward: something burning, flooding or waiting on the captain. */
export function damageActive(ship: ShipState): boolean {
  const damage = ship.damage
  if (!damage || ship.sunk) return false
  return damage.decisions.length > 0 || damage.fire.some(fire => fire > 0) || damage.breach.some(hole => hole > 0) || damage.leak.some(leak => leak > 0) || damage.flood.some(water => water > 0) || damage.deliberate.length > 0
}
