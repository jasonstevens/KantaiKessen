import { nextRandom } from '../../core/random.ts'
import type { GameData, ShipClass } from '../../data/schema.ts'
import { shipRecord } from '../../data/ships.ts'
import { tell } from '../../detect/messages.ts'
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
/** A ship capsizes when her list passes this. */
const CAPSIZE_LIST = 35
const LOG_LENGTH = 40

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
    torn: {},
    boundary: zeros(model.compartments.length),
    fire: zeros(model.compartments.length),
    burnt: zeros(model.compartments.length),
    heat: zeros(model.compartments.length),
    systems: model.systems.map(() => 1),
    deliberate: [],
    parties: Array.from({ length: model.parties }, (_, index) => ({ compartment: (model.compartments.find(c => c.level === 'deck' && c.section === Math.round(((index + 0.5) / model.parties) * (model.sections - 1))) as Compartment).index, strength: 1, task: 'idle' as const })),
    risersCut: {},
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

export function note(state: SimState, damage: ShipDamage, text: string): void {
  damage.log.push({ time: state.time, text })
  if (damage.log.length > LOG_LENGTH) damage.log.shift()
}

/** How full of water a space is, 0 to 1. */
export const fraction = (model: ShipModel, damage: ShipDamage, index: number): number => Math.min(1, (damage.flood[index] as number) / (model.compartments[index] as Compartment).floodableM3)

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
export function working(model: ShipModel, damage: ShipDamage, index: number): boolean {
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
export function sinkShip(context: Context, ship: ShipState, how: string): void {
  const { state, world } = context
  if (ship.sunk) return
  const position = { ...(shipPosition(state, ship) ?? (ship.base === undefined ? undefined : world.data.bases[ship.base]?.position) ?? { lat: 0, lon: 0 }) }
  ship.sunk = { time: state.time, position, how }
  const taskForce = state.taskForces.find(candidate => candidate.id === ship.taskForceId)
  const record = shipRecord(world.data, ship.id)
  tell(state, { side: ship.side, kind: 'shipSunk', shipId: ship.id, position, detail: how, ...(taskForce && { taskForceId: taskForce.id, taskForceName: taskForce.name }) })
  // The enemy is told if it has her task force in sight, and by name only if it had made her out.
  const contact = taskForce && state.contacts.find(candidate => candidate.taskForceId === taskForce.id && candidate.side !== ship.side && candidate.held)
  if (contact) ship.sunk.seen = true
  if (contact) tell(state, { side: contact.side, kind: 'enemyShipSunk', contactId: contact.id, position, detail: contact.level === 'identified' && record ? record.name : `A ship of contact ${contact.id}` })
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

/** Brings list, trim and water aboard up to date, and sinks her if she can no longer float. */
export function refresh(context: Context, ship: ShipState, model: ShipModel, damage: ShipDamage): void {
  const now = stability(model, damage)
  damage.list = now.list
  damage.trimM = now.trimM
  damage.floodTons = now.floodTons
  if (Math.abs(now.list) >= CAPSIZE_LIST || (now.gmM <= 0 && Math.abs(now.list) > 5)) sinkShip(context, ship, 'Capsized')
  else if (now.floodTons >= model.reserveTons) sinkShip(context, ship, 'Foundered')
  else if (Math.abs(now.trimM) / 2 > model.freeboardM + 1) sinkShip(context, ship, now.trimM > 0 ? 'Sank by the bow' : 'Sank by the stern')
}

