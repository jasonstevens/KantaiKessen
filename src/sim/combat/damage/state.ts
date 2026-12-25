import { nextRandom } from '../../core/random.ts'
import { carries, hasHold } from '../../data/lift.ts'
import type { GameData, ShipClass } from '../../data/schema.ts'
import { hitsOn } from '../../detect/afterAction.ts'
import { claim } from '../../detect/claims.ts'
import { tell } from '../../detect/messages.ts'
import { CAPITAL_TYPES, LARGE_TYPES } from '../../detect/weight.ts'
import { carryingTo, shipStopped } from '../../land/roads.ts'
import { classOf } from '../../logistics/fuel.ts'
import type { ShipDamage, ShipState, SimState, World } from '../../state.ts'
import { shipLost } from '../../unit/admiral.ts'
import type { Position } from '../../world/geometry.ts'
import { type Compartment, type ShipModel, type SystemKind, shipModel } from '../shipModel.ts'

/**
 * A ship's damage as the rest of the model reads and changes it: what she can still do, how she floats, and how she is
 * lost (`doc/simulation/damage.md`). How she comes by it is in `hits.ts`, how it grows in `../damage.ts` and `fire.ts`,
 * and what is done about it in `officer.ts`.
 */

export const TONS_PER_M3 = 1.025
export const GRAVITY = 9.81
/** A ship capsizes when nothing brings her up short of a list of 35 degrees; her list is looked for in steps this far, as tangents. */
const CAPSIZE_TANGENT = Math.tan((35 * Math.PI) / 180)
const LIST_STEP = 0.02
/** A hull's waterplane as a share of her length times her beam, and its moment of inertia as a share of a rectangle's (judgement: usual for fine hulls). */
export const WATERPLANE = 0.7
const WATERPLANE_INERTIA = 0.55
/**
 * The same waterplane's inertia along her, against beam times the cube of the length: what holds her against trimming (the usual line for a
 * waterplane this full, 0.1216 of its fullness less 0.041). Killen, flooded solid over a quarter of her length forward, some 700 tons, trimmed
 * about 9 ft: some 75 tonne-metres a centimetre, where this gives 68. A hundredth of her displacement, the rule here before, gave 29.
 */
const WATERPLANE_LENGTHWISE = 0.044
const LOG_LENGTH = 40
/** The share of a ship's company left in her as a salvage party. */
export const SALVAGE_SHARE = 0.2
/** The most a ship makes with her bow or stern gone (judgement). */
const END_LOST_KNOTS = 10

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
    riddled: zeros(model.compartments.length),
    riddledPort: zeros(model.compartments.length),
    torn: {},
    tunnel: [],
    boundary: zeros(model.compartments.length),
    girder: [],
    fire: zeros(model.compartments.length),
    burnt: zeros(model.compartments.length),
    heat: zeros(model.compartments.length),
    systems: model.systems.map(() => 1),
    deliberate: [],
    shut: [],
    parties: Array.from({ length: model.parties }, (_, index) => ({ compartment: (model.compartments.find(c => c.level === 'deck' && c.section === Math.round(((index + 0.5) / model.parties) * (model.sections - 1))) as Compartment).index, strength: 1, task: 'idle' as const })),
    smokedOut: [],
    risersCut: {},
    crewLost: 0,
    shellHits: 0,
    torpedoHits: 0,
    bombHits: 0,
    bombsInside: 0,
    opened: 0,
    drowned: [],
    list: 0,
    trimM: 0,
    floodTons: 0,
    readings: [],
    fireWaterTons: 0,
    decisions: [],
    declined: [],
    jettisoned: false,
    log: [],
  }
  return ship.damage
}

export function note(state: SimState, damage: ShipDamage, text: string): void {
  damage.log.push({ time: state.time, text })
  if (damage.log.length > LOG_LENGTH) damage.log.shift()
}

/** Tells her side of something that changes what she is: a lost end, an explosion, her men taken off. */
export function report(state: SimState, ship: ShipState, detail: string): void {
  const position = shipPosition(state, ship)
  tell(state, { side: ship.side, kind: 'damageReport', shipId: ship.id, detail, ...(position && { position: { ...position } }) })
}

/** How long after a capital ship's side was told she was hit another hit is news again. */
const STRUCK_AGAIN_SECONDS = 12 * 3600

/** Counts the enemy's hits on a ship since her side was last told she was struck, and marks the news of them where it is of its own weight. */
export function struck({ state, world }: Context, ship: ShipState): { detail: string } | undefined {
  const damage = ship.damage
  if (!damage) return undefined
  const { toldStruck } = damage
  const now = hitsOn(damage)
  const since = { bombs: now.bombs - (toldStruck?.bombs ?? 0), crashes: now.crashes - (toldStruck?.crashes ?? 0), shells: now.shells - (toldStruck?.shells ?? 0), torpedoes: now.torpedoes - (toldStruck?.torpedoes ?? 0) }
  if (since.bombs + since.crashes + since.shells + since.torpedoes <= 0 || !CAPITAL_TYPES.has(classOf(world.data, ship.id)?.type ?? 'cargoShip')) return undefined
  if (toldStruck && state.time - toldStruck.time < STRUCK_AGAIN_SECONDS) return undefined
  damage.toldStruck = { time: state.time, ...now }
  const parts = ([['torpedoes', 'torpedo'], ['bombs', 'bomb'], ['shells', 'shell']] as const).flatMap(([what, one]) => (since[what] <= 0 ? [] : [since[what] === 1 ? `a ${one}` : `${since[what]} ${what}`]))
  if (since.crashes > 0) parts.push(`${since.crashes === 1 ? 'an' : since.crashes} aircraft flown into her`)
  return { detail: `by ${parts.join(' and ')}` }
}

/** Tells a side that a carrier, battleship or battlecruiser of its own has been hit, whatever by, once in twelve hours. */
export function tellStruck(context: Context, ship: ShipState): void {
  if (ship.sunk) return
  const news = struck(context, ship)
  if (!news) return
  const { state, world } = context
  const position = shipPosition(state, ship) ?? (ship.base === undefined ? undefined : world.data.bases[ship.base]?.position)
  ;(ship.damage as ShipDamage).toldHit = state.time
  tell(state, { side: ship.side, kind: 'shipHit', alertKind: 'capitalShipHit', shipId: ship.id, detail: news.detail, ...(position && { position: { ...position } }) })
}

/** Tells a ship's side, once, that she is crippled: at under half her speed, or with no main battery. */
export function tellCrippled(context: Context, ship: ShipState, shipClass: ShipClass, now: Condition): void {
  const { state, world } = context
  const damage = ship.damage
  if (!damage || damage.toldCrippled || !(now.maxSpeedKnots < shipClass.machinery.maxSpeedKnots * 0.5 || (now.turrets.length > 0 && !now.turrets.some(Boolean)))) return
  damage.toldCrippled = true
  const position = shipPosition(state, ship) ?? (ship.base === undefined ? undefined : world.data.bases[ship.base]?.position)
  tell(state, { side: ship.side, kind: 'shipCrippled', ...(LARGE_TYPES.has(shipClass.type) && { alertKind: 'largeShipCrippled' }), shipId: ship.id, detail: now.maxSpeedKnots < 1 ? 'Dead in the water' : now.turrets.some(Boolean) ? `Best speed ${Math.round(now.maxSpeedKnots)} knots` : 'Main battery out of action', ...(position && { position: { ...position } }) })
}

/** A hold laid open to the sea by this much is a job for a dock. */
const OPENED_M2 = 1

/** Opens a space to the sea by so much more. */
export function openToSea(damage: ShipDamage, index: number, m2: number): void {
  const had = damage.breach[index] as number
  damage.breach[index] = had + m2
  if (had < OPENED_M2 && had + m2 >= OPENED_M2) damage.opened++
}

/** Water used on a fire, or let go by a cut main, stays in the space it is put into. */
export function pourInto(model: ShipModel, damage: ShipDamage, index: number, m3: number): void {
  const taken = Math.min(m3, (model.compartments[index] as Compartment).floodableM3 - (damage.flood[index] as number))
  if (taken <= 0) return
  damage.flood[index] = (damage.flood[index] as number) + taken
  damage.fireWaterTons += taken * TONS_PER_M3
}

/** How full of water a space is, 0 to 1. */
export const fraction = (model: ShipModel, damage: ShipDamage, index: number): number => Math.min(1, (damage.flood[index] as number) / (model.compartments[index] as Compartment).floodableM3)

/**
 * How far the water in a part-flooded space runs to the low side at a heel, times the water there is, in cubic metres to each metre of its length. A deep
 * space's surface keeps its whole width; a shallow one's soon bares the floor, or a nearly full one's its ceiling, and
 * then there is little more to run.
 */
function runsTo(depthM: number, widthM: number, tangent: number): number {
  if (tangent * widthM <= 2 * depthM) return (widthM ** 3 * tangent) / 12
  return widthM * depthM * (widthM / 2 - Math.sqrt((2 * widthM * depthM) / tangent) / 3)
}

/** List, trim and the weight of water aboard, worked out from which compartments hold water and how much. */
export function stability(model: ShipModel, damage: ShipDamage): { list: number; trimM: number; floodTons: number; gmM: number; capsizes: boolean } {
  let tons = 0
  let heel = 0
  let pitch = 0
  // The weight of the water below the waterline it stands in for steadies her; above, it makes her top-heavy.
  let steadying = 0
  const loose: { tonsPerM2: number; depthM: number; widthM: number }[] = []
  for (const compartment of model.compartments) {
    const water = damage.flood[compartment.index] as number
    if (water <= 0) continue
    // A wrecked end's own weight has gone with it, which makes up for half the water there (judgement).
    const gone = compartment.section <= (damage.ends?.bow ?? -1) || compartment.section >= (damage.ends?.stern ?? Infinity)
    const weight = water * TONS_PER_M3 * (gone ? 0.5 : 1)
    tons += weight
    heel += weight * compartment.yM
    pitch += weight * compartment.xM
    const full = water / compartment.floodableM3
    const { heightM } = compartment
    steadying += compartment.level === 'hold' ? weight * (model.draughtM - (full * heightM) / 2) : (-weight * full * heightM) / 2
    if (full >= 0.99) continue
    // Water under a full space's worth runs as a pool on the floor; over half full, it is the air that runs the other way.
    const depthM = Math.min(full, 1 - full) * heightM
    // What stands in the space, engines or stores, breaks the surface up.
    const clear = compartment.floodableM3 / (compartment.lengthM * compartment.widthM * heightM)
    // The decks over the waterline are divided along her length by their passages (a carrier's hangar lies above them), so a pool there is half the beam at most.
    const pools = compartment.level === 'deck' ? 2 : 1
    loose.push({ tonsPerM2: pools * compartment.lengthM * clear * TONS_PER_M3, depthM, widthM: compartment.widthM / pools })
  }
  // What rights her is the wedge of hull her heel puts under, less her weight standing over her buoyancy. The wedge stops
  // growing once her deck edge is under, the sooner the more water has taken of her freeboard: then she goes over. Houston had three feet of it left at 6,400 tons,
  // which is what this gives her.
  const displacement = model.displacementTons + tons
  const waterplane = TONS_PER_M3 * model.lengthM * model.beamM
  const freeboardM = Math.max(0.05, model.freeboardM * (1 - tons / model.reserveTons))
  const wedge = WATERPLANE_INERTIA * TONS_PER_M3 * model.lengthM
  steadying += tons ** 2 / (2 * WATERPLANE * waterplane)
  const topWeight = (wedge * model.beamM ** 3) / 12 - model.displacementTons * model.gmM - steadying
  const moment = (tangent: number): number => wedge * runsTo(freeboardM, model.beamM, tangent) - topWeight * tangent - loose.reduce((sum, { tonsPerM2, depthM, widthM }) => sum + tonsPerM2 * runsTo(depthM, widthM, tangent), 0)
  // Upright and evenly flooded she stays so, unless the loose water has taken all her stability and she lolls over.
  const side = heel < 0 ? -1 : 1
  let list = 0
  let capsizes = false
  if (Math.abs(heel) >= 1 || moment(LIST_STEP) < 0) {
    let low = 0
    let high = LIST_STEP
    while (high <= CAPSIZE_TANGENT && moment(high) < Math.abs(heel)) {
      low = high
      high += LIST_STEP
    }
    capsizes = high > CAPSIZE_TANGENT
    for (let halving = 0; halving < 12 && !capsizes; halving++) {
      const middle = (low + high) / 2
      if (moment(middle) < Math.abs(heel)) low = middle
      else high = middle
    }
    list = (side * Math.atan(capsizes ? CAPSIZE_TANGENT : high) * 180) / Math.PI
  }
  const trimM = pitch / (WATERPLANE_LENGTHWISE * TONS_PER_M3 * model.beamM * model.lengthM ** 2)
  // What is left of her stability for the first degree or two.
  const gmM = (model.displacementTons * model.gmM + steadying) / displacement - loose.reduce((sum, { tonsPerM2, widthM }) => sum + (tonsPerM2 * widthM ** 3) / 12, 0) / displacement
  return { list, trimM, floodTons: tons, gmM, capsizes }
}

/** Whether half of what stands above her waterline has burnt out. */
export function gutted(model: ShipModel, damage: ShipDamage): boolean {
  const decks = model.compartments.filter(c => c.level === 'deck')
  return decks.filter(c => (damage.burnt[c.index] as number) > 0.5).length >= decks.length / 2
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
export function working(model: ShipModel, damage: ShipDamage, index: number): boolean {
  const system = model.systems[index]
  if (!system || (damage.systems[index] as number) < 0.5) return false
  if ((system.kind === 'boiler' || system.kind === 'generator' || system.kind === 'turbine') && damage.smokedOut.includes(system.compartment)) return false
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
  if (damage.ends) maxSpeedKnots = Math.min(maxSpeedKnots, END_LOST_KNOTS)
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

export interface Context {
  state: SimState
  world: World
}

/** A number from 0 to 1 off the damage model's own stream. */
export const roll = ({ state }: Context): number => nextRandom(state.random, state.seed, 'damage')

/** Where a ship is: her own place in an engagement, else her task force's. */
export function shipPosition(state: SimState, ship: ShipState): Position | undefined {
  return ship.battle?.position ?? state.taskForces.find(taskForce => taskForce.id === ship.taskForceId)?.position
}

/** A ship goes down: she leaves her task force and both sides are told what they saw. */
export function sinkShip(context: Context, ship: ShipState, cause: string): void {
  const { state, world } = context
  if (ship.sunk) return
  const how = ship.damage?.finishing ?? cause
  const position = { ...(shipPosition(state, ship) ?? (ship.base === undefined ? undefined : world.data.bases[ship.base]?.position) ?? { lat: 0, lon: 0 }) }
  ship.sunk = { time: state.time, position, how }
  // The men aboard go with her: all who are left, or the fifth of them who were her salvage party.
  const crew = classOf(world.data, ship.id)?.crew ?? 0
  if (ship.damage && ship.damage.abandoned === undefined) ship.damage.crewLost += Math.round(Math.max(0, crew - ship.damage.crewLost) * (ship.damage.salvageParty === undefined ? 1 : SALVAGE_SHARE))
  const taskForce = state.taskForces.find(candidate => candidate.id === ship.taskForceId)
  tell(state, { side: ship.side, kind: 'shipSunk', ...(LARGE_TYPES.has(classOf(world.data, ship.id)?.type ?? 'cargoShip') && { alertKind: 'largeShipSunk' }), shipId: ship.id, position, detail: how, ...(taskForce && { taskForceId: taskForce.id, taskForceName: taskForce.name }) })
  // The enemy is told if it has her task force in sight, and by name only if it had made her out.
  const contact = taskForce && state.contacts.find(candidate => candidate.taskForceId === taskForce.id && candidate.side !== ship.side && candidate.held)
  if (contact) ship.sunk.seen = true
  if (contact) claim(state, world, contact.side, ship, { by: state.airActions.some(action => action.taskForceId === taskForce.id) || (contact.by === 'aircraft' && !state.engagements.some(engagement => engagement.taskForceIds.includes(taskForce.id))) ? 'aircraft' : 'ships', grounds: 'seen', position }, contact)
  shipLost(state, world, ship, taskForce, contact?.level === 'identified')
  if (taskForce) {
    taskForce.shipIds = taskForce.shipIds.filter(id => id !== ship.id)
    // The last of those that carried what it was taking to a base.
    const to = carryingTo(taskForce)
    const loads = (id: string): boolean => {
      const shipClass = classOf(world.data, id)
      return shipClass !== undefined && (hasHold(shipClass) || carries(shipClass).oilTons > 0)
    }
    if (to !== undefined && (taskForce.shipIds.length === 0 || (loads(ship.id) && !taskForce.shipIds.some(loads)))) shipStopped(state, to, taskForce.side, 'sunk')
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

/** Brings list, trim and water aboard up to date, and sinks her if she can no longer float. */
export function refresh(context: Context, ship: ShipState, model: ShipModel, damage: ShipDamage): void {
  const now = stability(model, damage)
  damage.list = now.list
  damage.trimM = now.trimM
  damage.floodTons = now.floodTons
  if (now.capsizes) sinkShip(context, ship, 'Capsized')
  else if (now.floodTons >= model.reserveTons) sinkShip(context, ship, 'Foundered')
  else if (Math.abs(now.trimM) / 2 > model.freeboardM + 1) sinkShip(context, ship, now.trimM > 0 ? 'Sank by the bow' : 'Sank by the stern')
}

