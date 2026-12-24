import { REFIT } from '../combat/submarine.ts'
import { damageActive } from '../combat/damage.ts'
import { GIRDER_CUT, girderGone } from '../combat/damage/girder.ts'
import { repairBill } from '../combat/damage/repair.ts'
import { condition, ensureDamage, modelOf, sinkShip } from '../combat/damage/state.ts'
import type { ShipModel, SystemKind } from '../combat/shipModel.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { recordNow, repairsAs } from '../data/ports.ts'
import type { Base } from '../data/schema.ts'
import { isUnnamed } from '../data/ships.ts'
import { tell } from '../detect/messages.ts'
import type { ShipDamage, ShipState, SimState, World } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { TOW_KNOTS, classOf, shipsById } from './fuel.ts'
import { deferRefit } from './refit.ts'
import { dock, repairDays } from './supply.ts'

/**
 * Patching a damaged ship for passage (`doc/simulation/logistics.md`, "Patched for passage"). A ship in a yard's hands
 * needn't stay till she is whole: her holes are stopped and her water pumped out in days, and she goes as she then is,
 * slow and with what was wrecked still wrecked, to a port that can mend her. Whose choice that is, and when, is in
 * `ai/sendOn.ts` for the staff, and an order for the player.
 *
 * The patch is the first work done on any damaged ship. Until it is done nothing of hers has been opened, and one that
 * can steam may go as she came if the port is falling; after it the yard begins to open her up, and she must be closed again.
 */

/**
 * What the patch takes, in days with a yard, a repair ship or a harbour's works to do it: judgement, set against the days ships
 * are recorded to have lain before they went on (`doc/verification.md`, "Patched for passage").
 */
const HOLD_DAYS = 4
const FURTHER_HOLD_DAYS = 2
const END_DAYS = 6
const GIRDER_DAYS = 10
const STEERING_DAYS = 3
/** Pumping out a section of machinery and shoring its bulkheads. Its boilers or engines aren't got going again: Agano's weren't in three months at Truk. */
const DROWNED_DAYS = 1
const BOMB_DAYS = 1
const BURNT_DAYS = 0.25
const SHELL_DAYS = 0.2
const SHELLS_MOST_DAYS = 4
const STORM_SHARE = 0.1
/** With only her own men and what is ashore at a bare anchorage it takes this many times as long: New Orleans had eleven days at Tulagi for a bow of coconut logs. */
const ANCHORAGE_PACE = 1.25
/** Closing up a ship that is opened for repair or refit takes as long as she has been open, and at most this: Mauritius and Sumatra were hurried away in a week. */
export const CLOSE_UP_DAYS = 7
/** With more work than this still to do on a ship in for a refit or an old repair, her machinery is apart: she can only be towed, as Vendetta and Rover were. */
const APART_DAYS = 90
/** And with more than this she is a wreck or half built, and stays. */
const STAYS_DAYS = 300
/** A ship that makes less than this is towed. */
const STEAMS_KNOTS = 5
/** A ship hit in port is taken in hand once this long has passed and her fires are out. */
const SETTLES_SECONDS = 6 * 3600

/** What a yard has in hand of a laid-up ship: what is wrong with her, since when, and how long it will all take. */
export interface Repair {
  since: SimTime
  days: number
  damage: ShipDamage
}

/** A ship ordered patched or closed up for passage: when she will be ready, when that was ordered, and what she was laid up for. */
export interface Passage {
  since: SimTime
  ready: SimTime
  before: { until: SimTime; why: string }
}

/** The yard's work on a ship, in days at a fleet base: what is wrong with her, or what is left of it where some was done before she was sent on. */
export function workOwed(model: ShipModel, damage: ShipDamage): number {
  const bill = repairBill(model, damage)
  return damage.owed ? damage.owed.days + Math.max(0, bill - damage.owed.bill) : bill
}

/** A yard takes a ship in hand for so many days, and what is wrong with her is kept till she is mended. */
export function takeInHand(state: SimState, ship: ShipState, days: number): void {
  delete ship.repair
  delete ship.passage
  // One hit again since she was patched wants patching afresh.
  if (ship.damage?.patched !== undefined && damageActive(ship)) delete ship.damage.patched
  if (days > 0 && ship.damage) ship.repair = { since: state.time, days, damage: ship.damage }
}

/** The kind of port a base repairs ships as today, as it has grown (`supply.ts`, `repairDays`). */
function portAt(state: SimState, world: World, baseId: string): Base['port'] | undefined {
  const [base, record] = [state.bases.find(each => each.id === baseId), world.data.bases[baseId]]
  return record && (base ? repairsAs(recordNow(record, base, state.time)) : record.port)
}

/** The days it takes to patch a damaged ship for passage at a base. */
export function patchDays(state: SimState, world: World, ship: Pick<ShipState, 'id' | 'side'>, damage: ShipDamage, baseId: string): number {
  const model = modelOf(world.data, ship.id)?.model
  if (!model || damage.patched !== undefined) return 0
  const steering = model.systems.filter(system => system.kind === 'steering')
  const work = [
    ...Array.from({ length: damage.opened }, (_, index) => (index === 0 ? HOLD_DAYS : FURTHER_HOLD_DAYS)),
    ...Object.keys(damage.ends ?? {}).map(() => END_DAYS),
    ...(girderGone(damage) >= GIRDER_CUT ? [GIRDER_DAYS] : []),
    ...(steering.length > 0 && steering.every(system => (damage.systems[system.index] as number) < 0.5) ? [STEERING_DAYS] : []),
    ...damage.drowned.map(() => DROWNED_DAYS),
    ...Array.from({ length: damage.bombsInside }, () => BOMB_DAYS),
    ...damage.burnt.filter(burnt => burnt > 0.5).map(() => BURNT_DAYS),
    Math.min(SHELLS_MOST_DAYS, damage.shellHits * SHELL_DAYS),
    (damage.stormDays ?? 0) * STORM_SHARE,
  ]
  const largest = Math.max(...work)
  const helped = state.ships.some(other => other.base === baseId && other.side === ship.side && other.id !== ship.id && !other.sunk && !other.laidUp && classOf(world.data, other.id)?.type === 'repairShip')
  const pace = portAt(state, world, baseId) === 'anchorage' && !helped ? ANCHORAGE_PACE : 1
  return Math.ceil(Math.max(1, (largest + (work.reduce((sum, days) => sum + days, 0) - largest) / 2) * pace))
}

/** The small systems a ship's own men put right with what a port has. */
const PUT_RIGHT: ReadonlySet<SystemKind> = new Set(['dieselGenerator', 'fireMain', 'pump', 'steering'])

/** Her holes stopped, her water out and her fires dead: what is destroyed, burnt or gone stays so, and machinery the water stood in doesn't run. */
export function patchUp(model: ShipModel, damage: ShipDamage, time: SimTime): ShipDamage {
  const none = damage.flood.map(() => 0)
  const drowned = new Set(damage.drowned)
  const patched: ShipDamage = {
    ...damage,
    flood: none,
    breach: [...none],
    leak: [...none],
    riddled: [...none],
    riddledPort: [...none],
    boundary: [...none],
    fire: [...none],
    heat: [...none],
    torn: {},
    girder: [],
    deliberate: [],
    shut: [],
    tunnel: [],
    smokedOut: [],
    risersCut: {},
    decisions: [],
    declined: [],
    readings: [],
    list: 0,
    trimM: 0,
    floodTons: 0,
    fireWaterTons: 0,
    systems: model.systems.map((system, index) => {
      if (PUT_RIGHT.has(system.kind)) return 1
      const machinery = system.kind === 'boiler' || system.kind === 'turbine' || system.kind === 'generator'
      return machinery && drowned.has(model.compartments[system.compartment]?.section ?? -1) ? 0 : (damage.systems[index] as number)
    }),
    patched: time,
  }
  for (const key of ['abandoned', 'ablazeSince', 'alongside', 'finishing', 'hopelessSince', 'ordnance', 'salvageParty', 'seaValves', 'toldCrippled', 'toldHit'] as const) delete patched[key]
  if (patched.fuel) patched.fuel = { state: 'purged', vapour: 0, spent: true }
  return patched
}

/**
 * The most a ship is driven with a patch over a hole below the waterline: Marblehead went from Tjilatjap to Trincomalee in eight days, some ten
 * knots, and New Orleans from Tulagi to Sydney in twelve, some six. San Francisco, with only shell holes, made thirteen to San Francisco.
 */
const PATCHED_KNOTS = 12

/** What a ship with some damage could make by herself, and with a patch what she is let make. */
function knotsWith(world: World, ship: Pick<ShipState, 'id'>, damage: ShipDamage | undefined): number {
  const found = modelOf(world.data, ship.id)
  const knots = found ? condition(found.shipClass, found.model, damage).maxSpeedKnots : 0
  return damage?.patched !== undefined && damage.opened > 0 ? Math.min(PATCHED_KNOTS, knots) : knots
}

export const steams = (world: World, ship: Pick<ShipState, 'damage' | 'id'>): boolean => knotsWith(world, ship, ship.damage) >= STEAMS_KNOTS

/** Whether a ship laid up with no damage on record, so many seconds of work still to do on her, has her machinery in pieces. */
const isApart = (ship: ShipState, left: number): boolean => !ship.repair && !ship.refitting && left / SECONDS_PER_DAY > APART_DAYS

/** What patching a ship for passage would come to: when she would be ready, and her speed then, 0 for one that must be towed. */
export interface PassageOffer {
  ready: SimTime
  knots: number
}

/** When a ship lying in a yard's hands could go to sea if it were ordered now, or why she can't. */
export function passageOffered(state: SimState, world: World, ship: ShipState): PassageOffer | { refused: string } {
  const { laidUp, base, time } = { ...ship, time: state.time }
  if (ship.sunk || ship.elsewhere || base === undefined || !laidUp) return { refused: 'She is not laid up.' }
  if (ship.settled && ship.settled.until > time) return { refused: ship.settled.how === 'sunk' ? 'She is on the bottom.' : 'She is aground.' }
  if (ship.rebuilding) return { refused: 'She is being rebuilt, and is in pieces.' }
  const before = ship.passage?.before ?? laidUp
  const found = modelOf(world.data, ship.id)
  const { repair } = ship
  let offer: PassageOffer
  if (ship.passage) offer = { ready: ship.passage.ready, knots: 0 }
  else {
    const done = repair ? (time - repair.since) / SECONDS_PER_DAY : 0
    const patch = repair ? patchDays(state, world, ship, repair.damage, base) : 0
    const left = (before.until - time) / SECONDS_PER_DAY
    if (!repair && !ship.refitting && left > STAYS_DAYS) return { refused: 'Too much of her is apart for her to be closed up.' }
    const days = repair ? (done < patch ? patch - done : Math.min(CLOSE_UP_DAYS, done - patch)) : CLOSE_UP_DAYS
    offer = { ready: Math.ceil((time + days * SECONDS_PER_DAY) / 3600) * 3600, knots: 0 }
  }
  if (offer.ready >= before.until) return { refused: 'She will be mended as soon as she could be patched.' }
  const knots = isApart(ship, before.until - (ship.passage?.since ?? time)) || !found ? 0 : knotsWith(world, ship, repair && patchUp(found.model, repair.damage, time))
  return { ...offer, knots: knots >= STEAMS_KNOTS ? Math.floor(knots) : 0 }
}

/** Calls off a ship's patching, or gives her back to the yard where it is done. Returns why not, if it can't be. */
function mendHere(state: SimState, world: World, ship: ShipState): string | undefined {
  if (ship.passage) {
    // The yard goes back to its work. Time spent closing her up is lost; time spent on her patch is not, as that comes first.
    const { before, since } = ship.passage
    const first = ship.repair !== undefined && (since - ship.repair.since) / SECONDS_PER_DAY < patchDays(state, world, ship, ship.repair.damage, ship.base ?? '')
    ship.laidUp = { ...before, until: before.until + (first ? 0 : 2 * (state.time - since)) }
    if (!first && ship.repair) ship.repair.since += 2 * (state.time - since)
    delete ship.passage
    return undefined
  }
  if (ship.base === undefined || ship.damage?.patched === undefined || ship.laidUp) return 'She is not being patched for passage.'
  dock(state, world, ship, ship.base)
  return undefined
}

/** Orders a ship patched for passage, or calls it off and has the yard go on with her. Returns why not, if it can't be. */
export function orderPassage(state: SimState, world: World, ship: ShipState, patch: boolean): string | undefined {
  if (!patch) {
    const why = mendHere(state, world, ship)
    if (why === undefined) ship.staysInYard = true
    return why
  }
  if (ship.passage) return 'She is already being patched for passage.'
  const offer = passageOffered(state, world, ship)
  if ('refused' in offer) return offer.refused
  if (ship.refitting) {
    deferRefit(state, ship, true)
    ship.laidUp ??= { until: offer.ready + SECONDS_PER_DAY, why: 'Being closed up after her refit' }
  }
  if (!ship.laidUp) return 'She is not laid up.'
  delete ship.staysInYard
  ship.passage = { since: state.time, ready: offer.ready, before: { ...ship.laidUp } }
  ship.laidUp = { until: offer.ready, why: ship.repair ? 'Being patched for passage' : 'Being closed up for sea' }
  return undefined
}

/** The work left on a laid-up ship, in days at a fleet base. A patch alone mends nothing for good. */
function leftToDo(state: SimState, world: World, ship: ShipState, model: ShipModel): number {
  const { passage, repair } = ship
  if (!repair) {
    const port = portAt(state, world, ship.base ?? '')
    return Math.max(0, ((passage?.before.until ?? ship.laidUp?.until ?? state.time) - (passage?.since ?? state.time)) / SECONDS_PER_DAY) / (port === 'fleetBase' ? 1 : port === 'harbour' ? 2 : 4)
  }
  const worked = Math.max(0, ((passage?.since ?? state.time) - repair.since) / SECONDS_PER_DAY - patchDays(state, world, ship, repair.damage, ship.base ?? ''))
  return workOwed(model, repair.damage) * Math.max(0, 1 - worked / repair.days)
}

/** A ship's patch is done: she lies in port with her damage as it leaves her, and may sail. */
function patched(state: SimState, world: World, ship: ShipState, model: ShipModel): void {
  const { repair, base, passage } = ship
  const days = leftToDo(state, world, ship, model)
  const apart = passage !== undefined && isApart(ship, passage.before.until - passage.since)
  delete ship.damage
  // Nothing is wrong with a ship closed up in the middle of a refit but the work not done.
  const damage = patchUp(model, repair ? repair.damage : ensureDamage(ship, model), state.time)
  if (apart) for (const system of model.systems) if (system.kind === 'turbine') damage.systems[system.index] = 0
  damage.owed = { days, bill: repairBill(model, damage) }
  ship.damage = damage
  delete ship.laidUp
  delete ship.repair
  delete ship.passage
  const position = base === undefined ? undefined : world.data.bases[base]?.position
  const knots = Math.floor(knotsWith(world, ship, damage))
  tell(state, { side: ship.side, kind: 'shipPatched', shipId: ship.id, ...(base !== undefined && { baseId: base }), ...(position && { position: { ...position } }), detail: knots >= STEAMS_KNOTS ? `She can make ${knots} knots.` : 'She can\'t steam, and must be towed.' })
}

/** How long a laid-up or patched ship would take to mend at a base of her side's, in days, given what is left to do on her. */
export function mendsIn(state: SimState, world: World, ship: ShipState, baseId: string): number {
  const model = modelOf(world.data, ship.id)?.model
  if (!model) return 0
  const damage = ship.damage ?? ship.repair?.damage ?? ensureDamage({ id: ship.id, side: ship.side, fuelTons: 0 }, model)
  const days = ship.laidUp ? leftToDo(state, world, ship, model) : workOwed(model, damage)
  return repairDays(state, world, { ...ship, damage: { ...damage, owed: { days, bill: repairBill(model, damage) } } }, baseId)
}

/**
 * Whether a laid-up ship can be got to sea at once from a port that is falling, and gets her ready to: the yard has only
 * begun on her patch, she isn't in dock, and she can still steam. She goes with her holes as they are. A submarine refitting
 * after a patrol has nothing wrong with her and goes too.
 */
export function leavesAsSheIs(state: SimState, world: World, ship: ShipState): boolean {
  const { repair, base } = ship
  if (!repair && !ship.refitting && !ship.rebuilding && (ship.passage?.before.why ?? ship.laidUp?.why) === REFIT) {
    delete ship.laidUp
    delete ship.passage
    return true
  }
  if (!ship.laidUp || !repair || base === undefined || ship.refitting || ship.rebuilding || ship.settled) return false
  const model = modelOf(world.data, ship.id)?.model
  const { damage } = repair
  if (!model || damage.abandoned !== undefined || (state.time - repair.since) / SECONDS_PER_DAY >= patchDays(state, world, ship, damage, base)) return false
  if (knotsWith(world, ship, damage) < STEAMS_KNOTS || damage.floodTons > model.reserveTons * 0.5) return false
  ship.damage = damage
  delete ship.laidUp
  delete ship.repair
  delete ship.passage
  return true
}

/** Damage done to a ship as she lay in port is taken in hand once her fires are out; one in hand already has it on top of what she was in for. */
function takeUpNew(state: SimState, world: World, ship: ShipState, model: ShipModel, damage: ShipDamage, base: string): void {
  if (damage.fire.some(fire => fire > 0) || state.time - (damage.toldHit ?? -Infinity) < SETTLES_SECONDS) return
  // A merchantman her crew has left to burn out is not worth a yard's time: she is lost where she lies.
  if (damage.abandoned !== undefined && isUnnamed(ship.id)) {
    sinkShip({ state, world }, ship, `Burnt out at ${(world.data.bases[base]?.name ?? base).replace(/ \(.*/, '')}`)
    return
  }
  if (!ship.laidUp) {
    dock(state, world, ship, base)
    return
  }
  const { passage, rebuilding, refitting } = ship
  const more = repairDays(state, world, ship, base) * SECONDS_PER_DAY
  const until = (passage?.before.until ?? ship.laidUp.until) + more
  const why = passage?.before.why ?? ship.laidUp.why
  const bill = repairBill(model, damage)
  damage.owed = { days: leftToDo(state, world, ship, model) + bill, bill }
  takeInHand(state, ship, Math.max(1, Math.ceil((until - state.time) / SECONDS_PER_DAY)))
  delete ship.damage
  ship.laidUp = { until, why }
  if (refitting) refitting.until += more
  if (rebuilding) rebuilding.until += more
}

/** Once an hour, before those whose yard work is done are told of: ships whose patch is, and ships hit where they lay in port. */
export function hourOfPatching(state: SimState, world: World): void {
  for (const ship of state.ships) {
    const { base, damage } = ship
    if (!ship.laidUp) {
      delete ship.repair
      delete ship.passage
    }
    if (ship.sunk || ship.elsewhere || base === undefined || (!damage && !ship.passage)) continue
    const model = modelOf(world.data, ship.id)?.model
    if (!model) continue
    if (damage && !(damage.patched !== undefined && !damageActive(ship))) takeUpNew(state, world, ship, model, damage, base)
    else if (ship.passage && ship.passage.ready <= state.time) patched(state, world, ship, model)
  }
}

/** The most a force can make for the patched ships in it; no limit without any. */
export function patchedKnots(state: SimState, world: World, taskForce: Pick<TaskForce, 'shipIds' | 'tows'>): number {
  const ships = shipsById(state)
  let knots = Infinity
  for (const id of taskForce.shipIds) {
    const ship = ships.get(id)
    if (ship?.damage?.patched === undefined || ship.sunk || taskForce.tows?.some(tow => tow.shipId === id)) continue
    knots = Math.min(knots, Math.max(STEAMS_KNOTS, Math.floor(knotsWith(world, ship, ship.damage))))
  }
  return knots
}

/** A ship can tow another up to this many times her own weight from port (`combat/disabled.ts` has the same for one at sea). */
const TOWS_UP_TO = 5
const HEAVY_TOW_KNOTS = 5

/** Of some ships in port, the one to tow another out: the heaviest that is whole and big enough, short of a carrier or a battleship. */
export function towerAmong(world: World, ships: readonly ShipState[], hull: ShipState): { ship: ShipState; knots: number } | undefined {
  const tons = classOf(world.data, hull.id)?.displacement.fullLoadTons ?? Infinity
  let best: { ship: ShipState; tons: number } | undefined
  for (const ship of ships) {
    const shipClass = classOf(world.data, ship.id)
    if (!shipClass || ship === hull || ship.damage || ship.laidUp || shipClass.type === 'submarine' || shipClass.type === 'battleship' || shipClass.type === 'battlecruiser' || shipClass.aircraft.flightDeck) continue
    const own = shipClass.displacement.fullLoadTons
    if (own * TOWS_UP_TO >= tons && (!best || own > best.tons)) best = { ship, tons: own }
  }
  return best && { ship: best.ship, knots: best.tons >= tons * 0.8 ? TOW_KNOTS : HEAVY_TOW_KNOTS }
}

/** The tows a force of these ships leaves port with, a tower for each that can't steam, or why it can't sail. */
export function towsFromPort(world: World, ships: readonly ShipState[]): NonNullable<TaskForce['tows']> | string {
  const free = [...ships]
  const tows: NonNullable<TaskForce['tows']> = []
  for (const hull of ships) {
    if (hull.damage?.patched === undefined || steams(world, hull)) continue
    const tower = towerAmong(world, free, hull)
    if (!tower) return `${world.data.ships[hull.id]?.name ?? 'She'} can't steam, and no ship chosen can tow her: choose an undamaged one of a fifth of her tonnage or more.`
    free.splice(free.indexOf(tower.ship), 1)
    tows.push({ shipId: hull.id, byId: tower.ship.id, speedKnots: tower.knots, disabled: true })
  }
  return tows
}
