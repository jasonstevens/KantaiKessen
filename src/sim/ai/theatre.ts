import { menTons } from '../logistics/needs.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { runOn } from '../air/aim.ts'
import { isHeld } from '../air/readiness.ts'
import { available, staffTakes } from '../air/squadrons.ts'
import type { FlightPart } from '../air/types.ts'
import { facing } from './ashore.ts'
import { COVER_DANGER } from '../air/staff.ts'
import { defenceFor } from '../air/specialDefence.ts'
import { boundFor, contestFor, dayAir, dayOfContests, hourOffBase, landingOn, pullsOut, tellPullingOut, underHisAir } from './contest.ts'
import { hourOfBombard, turnsBack } from './bombardment.ts'
import { awaitsGunfire, couldSilence, gunfireBy, gunsOverBeach } from './gunfire.ts'
import { boundByRoad, dayOfOverland, marchingOn, threatByRoad, wantedElsewhere } from './overland.ts'
import { dayOfMoves, dueToLeave, plannedFor, staffMovesTroops } from './redeploy.ts'
import { dayOfReserves } from './reserves.ts'
import { dayOfRuns, hourOfRun, landsByRun } from './runs.ts'
import { ON_STATION_NMI, dayOfPickets, picketStation } from './pickets.ts'
import { dayOfHeavies, dayOfOilers, dayOfScreens, dayOfStations, gatherEscortCarriers, gatherHeavies, keptFor } from './stations.ts'
import { MEN_FOR_EACH, MEN_FOR_EACH_OVERDUE, believedGarrison, believedShare, believedStrength, fieldsInUse, merchantsWorth, portSeen, raidIsOut, raidLearnt, worthOf } from './estimate.ts'
import { type PlanKind, allowed, dayOfPlans, holdPlan, notePlan, planFor } from './plans.ts'
import { DAY_DANGER_NMI, HOLDS_THE_DAY, type Proposal, type Types, type Weighing, addTypes, bolder, coveredByFighters, lengthOf, riskOrderFor, strikeAircraftNear, typesOfShips, weigh, worthAshore } from './risk.ts'
import { WARSHIP_VALUE } from '../combat/submarine.ts'
import { applyCommand } from '../command.ts'
import { nextRandom } from '../core/random.ts'
import { timeOfDate } from '../data/check.ts'
import { carries } from '../data/lift.ts'
import { holderNavy, nextPort, portNow, recordNow } from '../data/ports.ts'
import type { Base, GameData, ShipType } from '../data/schema.ts'
import { isUnnamed, unnamedClass } from '../data/ships.ts'
import type { Contact } from '../detect/contacts.ts'
import { tell } from '../detect/messages.ts'
import { lookFirst, raidTarget } from '../intel/staffLooks.ts'
import { canLand, orderLanding } from '../land/invasion.ts'
import { beingTakenOff } from '../land/takeOff.ts'
import { leaveIfThere } from '../logistics/canal.ts'
import { ALONGSIDE_NMI, type Loading, berth, cannotJoin, enterPort, formTaskForce, inBattle, joinTaskForces, sailTo, staffRunsConvoys, stopShort } from '../logistics/convoy.ts'
import { fuelShips, nearestOilBase, oilerOf, seaLetsFuel } from '../logistics/atSea.ts'
import { canMake, fastestToMake, toGo } from '../logistics/reach.ts'
import { dangerAt, safestWay, sailSafely, sailShort } from '../logistics/routing.ts'
import { patchedKnots } from '../logistics/passage.ts'
import { proposeOil } from '../logistics/rendezvous.ts'
import { classOf, maxSpeedKnots, rangeNmi, shipsById } from '../logistics/fuel.ts'
import { LOOK_ROUND } from '../logistics/standOff.ts'
import { BUILDERS, nextFieldWork } from '../land/fields.ts'
import { type BaseTarget, foughtFor } from '../land/targets.ts'
import { shipStopped } from '../land/roads.ts'
import { OFF_BASE_NMI, addTroops, menOf, settleCargo, strengthOf } from '../logistics/supply.ts'
import type { BaseState, ShipState, SimState, Troops, World } from '../state.ts'
import { type Risk, doctrineOf, staffAppoints } from '../unit/admiral.ts'
import { CARRIERS_STAND_OFF_NMI, type Mission, type Side, type TaskForce, WARSHIPS_STAND_OFF_NMI } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { isLand, segmentIsClear } from '../world/landMask.ts'
import { type Light, lightAt } from '../world/sky.ts'
import { type CarrierGroup, carrierGroups, carrierPracticeFor, fitForward, flyingFrom, groupsWanted, leastOf, standClear } from './massing.ts'
import { STATION_OIL_TONS, airfields, dayOfCarriers, denying, heldFromTheAir, hourOfHunt, outOfReach } from './carriers.ts'

/**
 * The theatre AI (`doc/ai.md`): each side's staff. Once a day it decides what its ships in port are to do
 * (invade a base that is due, cover the landing, raid, reinforce a base under attack, go out after a sighted
 * force) and once an hour it carries each task force's mission on. It runs the other side always, and the
 * player's side where they have left "Fleet operations" to it.
 */

/** A side has no more than this many invasions on at once, and starts no more than this many in a day. */
const INVASIONS_AT_ONCE = 8
const INVASIONS_A_DAY = 3
/** It starts on a base this long before the day it fell. */
export const LEAD_SECONDS = 12 * SECONDS_PER_DAY
/** Builders are sent to a base this long before the first day of work on its next field: the passage. */
const BUILDERS_AHEAD_SECONDS = 21 * SECONDS_PER_DAY
/**
 * It lands this many men for each it thinks is there, and never fewer than the fewest: the better odds while the
 * base is not long overdue, since a landing at long odds wins with far fewer lost, and the lesser once it is.
 */
const OVERDUE_SECONDS = 30 * SECONDS_PER_DAY
/** A landing that would be too long under his aircraft by day is weighed for sailing so much later. */
const SAILS_LATER_SECONDS = [6 * 3600, 12 * 3600, 18 * 3600]
export const FEWEST_MEN = 800
/** A staging base is no further than this from its target, and keeps this share of its garrison, or this many men if that is fewer. */
export const STAGING_REACH_NMI = 3000
const KEEP_SHARE = 0.25
/**
 * A formation raised with so many men is a division. One wanted elsewhere soon isn't spent on a landing it was never meant
 * for: what took such places was brigades, detachments and naval landing forces, going from one to the next, as Kawaguchi's
 * went from Miri to Cebu and Sakaguchi's from Davao to Balikpapan (`data/groundUnits`).
 */
const DIVISION_MEN = 10_000
const KEEP_MEN = 800
/**
 * For this long after the enemy has landed on a base it keeps enough men to hold it against all he could still bring
 * back (`keptAt`), and gives none to a relief elsewhere, nor does one only just taken.
 */
export const HOLD_LANDED_ON_SECONDS = 120 * SECONDS_PER_DAY
/** Men wanted only to hold and build are a party out of a formation, where the smallest there is worth more than this many times what is wanted. */
export const DETACH_ABOVE = 2
/**
 * Where no one base has the men, several each send what they can spare, if together it is enough: any in staging reach,
 * so long as the farthest is no more than this much farther than the nearest, or the first ashore would be long alone.
 */
const TOGETHER_SPREAD_NMI = 1500
/** The landing takes this many days of supplies for its men. */
const DAYS_OF_SUPPLIES = 45
/** A covering force comes from within this of the staging base, and stays this long. */
export const COVER_FROM_NMI = 1000
/**
 * Where that is not enough for what the landing may meet, more covering forces go with it, up to so many in all, from
 * as far as this, each only if it can be there no later than so many hours after the landing.
 */
const COVER_GATHER_NMI = 2000
const COVERS_MOST = 3
const COVER_LATE_HOURS = 12
const COVER_KNOTS = 18
/** A landing force with no warship of its own is joined at sea by escorts from a port this near its staging base. */
const ESCORT_FROM_NMI = 1200
/** Escorts this near their charge close up and join it: it sails on while they come, so they never find it stopped. */
const ESCORT_JOINS_NMI = 20
const ESCORT: ReadonlySet<ShipType> = new Set(['destroyer', 'escort', 'lightCruiser'])
const COVER_SECONDS = 16 * SECONDS_PER_DAY
/** A landing is weighed as lying off its beach for this long, and coming at this speed. */
export const LANDING_STAY_SECONDS = 2 * SECONDS_PER_DAY
export const LANDING_KNOTS = 12
/** How often men at sea for a base of the side's are weighed again. */
const RELIEF_WEIGHED_SECONDS = 6 * 3600
/** The speed of empty troopships on their way to where men wait. */
const FERRY_KNOTS = 14
/** Carriers come from within this of the target, where its garrison is thought at least this strong. */
export const CARRIERS_FROM_NMI = 2500
const CARRIERS_FOR_MEN = 2000
/** A carrier force stands this far off what it raids, for this long, and a side raids no oftener than this. */
const RAID_STANDOFF_NMI = CARRIERS_STAND_OFF_NMI
const RAID_KNOTS = 20
const RAID_SECONDS = 2 * SECONDS_PER_DAY
/** With a landing they come the day before it and stay two more, if it takes so long: as Nagumo's off Rabaul in January 1942, and Fletcher's off Guadalcanal, who left on the second evening. */
const LANDING_RAID_SECONDS = 3 * SECONDS_PER_DAY
/** Until then they wait this far off it, out of his search, or most of the way there from a nearer port. */
const RAID_WAIT_NMI = 450
const RAID_EVERY_SECONDS = 14 * SECONDS_PER_DAY
/** A base raided before is raided again only where the carriers can expect to destroy this much, a transport's worth or seven aircraft (judgement). */
const RAID_AGAIN_WORTH = 1.5
const RAID_REACH_NMI = 2500
/**
 * The Panama Canal's locks are a raid's target too, weighed as an airfield this many times nearer, and raided from
 * this far: they lie far beyond any other target (`doc/ai.md`).
 */
const CANAL_RAID_WORTH = 4
/**
 * The enemy's fleet in harbour is a target of its own, where heavy ships worth a battleship or more are believed to lie: the
 * staff thinks of so many of them at a time, the most worth for how far off they are first (judgement).
 */
const HARBOUR_RAID_SHIPS = 5
const HARBOURS_WEIGHED = 3
const HARBOUR_NEAR_NMI = 1000
const CANAL_RAID_REACH_NMI = 7500
/** A force goes out after a contact seen within this long, from within this far, with this much more than it is thought to be. */
const INTERCEPT_FRESH_SECONDS = 6 * 3600
const INTERCEPT_FROM_NMI = 600
const INTERCEPT_ODDS = 1.5
const INTERCEPTS_A_DAY = 2
const INTERCEPT_KNOTS = 24
/** It goes with no fewer ships than this, and destroyers than this, and no more ships than this. */
const INTERCEPT_FEWEST = 3
const INTERCEPT_DESTROYERS = 2
const INTERCEPT_MOST = 12
/**
 * The screen: destroyers for each heavy ship the staff sends out, where the port has them, up to so many in a force;
 * and the fewest a heavy ship sails with. Judged, from forces of the time: from one destroyer for seven cruisers
 * (Mikawa) to eleven for two battleships and a cruiser (Abe).
 */
export const SCREEN_WANTED = 2
export const SCREEN_MOST = 12
const SCREEN_LEAST = 1
/** It gives a contact up when it has not been seen for this long. */
const CONTACT_STALE_SECONDS = 36 * 3600
/** A ship goes on an operation if at 14 knots she could steam this many times the straight distance out. */
const OUT_AND_BACK = 2.6
/** With an oiler's cargo in company a force keeps to a speed she can fuel it at. */
const WITH_OILER_KNOTS = 14
/** The staff ferries no more troopships than this in a day to troops that have none, to bases with this many men to spare. */
const FERRIES_A_DAY = 2
export const FERRY_FOR_MEN = 800
/** They are ferried for no more men than this to a base at once, and with so many escorts or destroyers, where the port they leave has them. */
export const FERRY_MOST_MEN = 15_000
const FERRY_ESCORTS = 3
/** A side can bring men back to a base within a week by convoy from this far: two days to load, five at sea; and by night from as far as the runs go. */
const BACK_REACH_NMI = 5 * 24 * LANDING_KNOTS
const BACK_BY_NIGHT_NMI = 600
/** And no more than this: the most that got ashore in a week on Guadalcanal, "almost 5,000" by night from 29 August to 4 September 1942 ("Guadalcanal campaign"). */
const BACK_MOST_MEN = 5000
/** Troopships lost this near a place were lost going there, as far as the staff is concerned; fewer than so many teach it nothing (judgement). */
const TROOPSHIP_WATERS_NMI = 300
const TROOPSHIPS_LOST_LEAST = 3
/** He could land by one morning at a place this near another he is at: a night's steaming. A fight further off than that has this share of a garrison (judgement). */
const NEXT_ISLAND_NMI = 100
const GUARD_SHARE_IN_A_FIGHT = 0.5
/** A garrison sent to a place won is no fewer than this, as a party of builders is; and so many places are thought of in a day. */
const GARRISON_FEWEST = 500
const GARRISONS_TRIED = 4
/** An oiler goes out to a force that has stopped for want of fuel, and fuels its ships up to this share of their tanks. */
const RESCUE_FILL = 0.9
/** She gives it up and comes home after this long out. */
const RESCUE_SECONDS = 21 * SECONDS_PER_DAY
/** Further than this from every base of her side's, or where the danger on her way is this at its worst, she goes with an escort, and with so many where the port has them. */
const OWN_WATERS_NMI = 300
const ESCORTED_AT = 0.3
const OILER_ESCORTS = 2
/** She is not sent to a force this near an enemy port or an airfield he has aircraft on. */
const ENEMY_WATERS_NMI = 300
/** Nor is another sent to a force this soon after the one before was sunk. */
const AFTER_A_LOSS_SECONDS = 7 * SECONDS_PER_DAY
/** A ship sails on an operation with at least this share of her fuel. */
const SAIL_ABOVE_FUEL = 0.8
/**
 * Drawing out the American carriers (`doc/ai.md`). Japan mounts no such operation before this day: its first
 * advance was done by April 1942, and the Port Moresby and Midway operations were of May and June.
 */
const DRAW_OUT_FROM = timeOfDate('1942-04-15')
/** Nor sooner than this after the last one, nor with fewer fleet carriers fit and with aircraft than this. */
const DRAW_OUT_EVERY_SECONDS = 75 * SECONDS_PER_DAY
const DRAW_OUT_CARRIERS = 3
/** A base the Americans must defend lies within this of one of their fleet bases; and within this of a port Japan's carriers lie in. */
const MUST_DEFEND_NMI = 1300
const DRAW_OUT_REACH_NMI = 2500
/** The carriers keep off it this long, which sees the transports there and the landing fought. */
const DRAW_OUT_STAY_SECONDS = 12 * SECONDS_PER_DAY
/** Whose fleet bases count: it is the American carriers that are to be drawn out, so an outpost of their own fleet base. */
const DEFENDERS: ReadonlySet<string> = new Set(['unitedStates'])
/** The chance the Allies' codebreakers have warning of it: the Japanese naval code was being read in part from the spring of 1942. */
const WARNING_FROM = timeOfDate('1942-04-01')
const WARNING_CHANCE = 0.7
const WARNING_CHANCE_BEFORE = 0.2

/**
 * Night action in the staff's plans (`doc/admirals.md`): an admiral who seeks it has a run to a base, and a covering
 * force's approach, timed to arrive by night; one who avoids it, by day. The staff chooses the hour over the last of
 * the way, from this far out, by steaming no faster than the passage allows and no slower than this.
 */
const TIMED_FROM_NMI = 400
const TIMED_SLOWEST_KNOTS = 8

const CARRIERS: ReadonlySet<ShipType> = new Set(['escortCarrier', 'fleetCarrier', 'lightCarrier'])
/** Those that keep up with a raid. An escort carrier makes 16 to 19 knots. */
const FAST_CARRIERS: ReadonlySet<ShipType> = new Set(['fleetCarrier', 'lightCarrier'])
const LIGHT_CARRIERS: ReadonlySet<ShipType> = new Set(['escortCarrier', 'lightCarrier'])
const HEAVY: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship'])
/** Ships that don't go to sea without destroyers. */
export const SCREENED: ReadonlySet<ShipType> = new Set([...CARRIERS, ...HEAVY, 'heavyCruiser'])
export const GUNSHIPS: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship', 'destroyer', 'heavyCruiser', 'lightCruiser'])

/** Whether the staff plans a side's fleet operations: the other side's always, the player's where they have left them to it. */
export function staffRunsOperations(state: SimState, side: Side): boolean {
  return state.human !== side || state.staff.operations
}

export const nameOf = (world: World, baseId: string): string => (world.data.bases[baseId]?.name ?? baseId).replace(/ \(.*/, '')

/** The side's ports (not bare anchorages), nearest a place first. */
function portsNear(state: SimState, world: World, side: Side, at: Position): { base: BaseState; nmi: number }[] {
  const ports: { base: BaseState; nmi: number }[] = []
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side !== side || !record || portNow(world.data, base, state.time) === 'anchorage' || foughtFor(base)) continue
    ports.push({ base, nmi: distanceNmi(at, record.position) })
  }
  return ports.sort((a, b) => a.nmi - b.nmi)
}

/** All the side's bases not under attack, nearest a place first. */
export function basesNear(state: SimState, world: World, side: Side, at: Position): { base: BaseState; nmi: number }[] {
  const bases: { base: BaseState; nmi: number }[] = []
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side === side && record && !foughtFor(base)) bases.push({ base, nmi: distanceNmi(at, record.position) })
  }
  return bases.sort((a, b) => a.nmi - b.nmi)
}

/**
 * The ships lying at a base that could sail on an operation, by type: less those kept there for a base being fought
 * for near it (`stations.ts`), unless the operation is for that base.
 */
export function fitShips(state: SimState, data: GameData, baseId: string, side: Side, forBase?: string): { ship: ShipState; type: ShipType }[] {
  const fit: { ship: ShipState; type: ShipType }[] = []
  for (const ship of state.ships) {
    if (ship.base !== baseId || ship.side !== side || ship.laidUp || ship.sunk || ship.elsewhere || ship.withdraw || ship.damage || isUnnamed(ship.id)) continue
    const shipClass = classOf(data, ship.id)
    if (shipClass && ship.fuelTons >= shipClass.fuel.tons * SAIL_ABOVE_FUEL) fit.push({ ship, type: shipClass.type })
  }
  const kept = keptFor(state.contests, side, baseId, fit, forBase)
  return kept.size > 0 ? fit.filter(each => !kept.has(each.ship)) : fit
}

/** So many of the fit ships of some types, the first found. */
export function take(fit: { ship: ShipState; type: ShipType }[], types: ReadonlySet<ShipType> | ShipType, count: number): ShipState[] {
  return fit.filter(each => (typeof types === 'string' ? each.type === types : types.has(each.type))).slice(0, count).map(each => each.ship)
}

/**
 * The bases a side means to take, the longest due first: those it took in the war, from a few days before the day
 * each fell, and any of its own the enemy has taken that history never saw fall. `lead`: how long before their day.
 */
export function aims(state: SimState, world: World, side: Side, lead = LEAD_SECONDS): { base: BaseState; due: number }[] {
  const wanted: { base: BaseState; due: number }[] = []
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side === side || !record) continue
    // The day it took the base in history. One it held as the war opened and history never saw it lose is wanted
    // back at once; one history saw it lose and never retake was passed by, and is no aim.
    let due: number | undefined
    record.owners.forEach((owner, index) => {
      if (owner.side === side && index > 0) due = Math.min(due ?? Infinity, Math.max(state.startTime, timeOfDate(owner.from)))
    })
    if (due === undefined && record.owners.every(owner => owner.side === side)) due = state.startTime
    if (due !== undefined && due - lead <= state.time) wanted.push({ base, due })
  }
  return wanted.sort((a, b) => a.due - b.due || a.base.id.localeCompare(b.base.id))
}

export function order(state: SimState, world: World, taskForce: TaskForce, mission: Mission, detail: string): void {
  taskForce.mission = mission
  // Carriers under the staff fly under the staff.
  staffTakes(state, taskForce)
  // A force sent out on an operation goes under a flag officer, where the staff runs the side's operations.
  staffAppoints(state, world, taskForce)
  if (taskForce.side === state.human) tell(state, { side: taskForce.side, kind: 'staffOrder', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position }, detail, staff: true })
}

/**
 * The fastest economical speed, up to a ceiling, at which every ship of a force can steam so far with a fifth to
 * spare; its slowest worth having if none will do. A force with an oiler's cargo keeps to fuelling speed.
 */
export function cruise(state: SimState, world: World, taskForce: TaskForce, nmi: number, ceiling: number): number {
  const index = shipsById(state)
  const top = Math.min(taskForce.cargo?.oilTons ? WITH_OILER_KNOTS : ceiling, maxSpeedKnots(world.data, taskForce) ?? ceiling, patchedKnots(state, world, taskForce))
  if (taskForce.cargo?.oilTons) return top
  for (const knots of [24, 20, 18, 16, 14, 12]) {
    if (knots > top) continue
    const all = taskForce.shipIds.every(id => {
      const ship = index.get(id)
      const shipClass = classOf(world.data, id)
      return !ship || !shipClass || rangeNmi(shipClass, ship.fuelTons, knots) >= nmi * 1.2
    })
    if (all) return knots
  }
  return Math.min(top, 10)
}

/** The ships chosen, with as many of the port's destroyers added as the heavy ships among them want for a screen. */
function screened(world: World, fit: { ship: ShipState; type: ShipType }[], ships: ShipState[]): ShipState[] {
  const typeOf = (ship: ShipState): ShipType | undefined => classOf(world.data, ship.id)?.type
  const heavy = ships.filter(ship => SCREENED.has(typeOf(ship) as ShipType)).length
  const wanted = Math.min(SCREEN_MOST, heavy * SCREEN_WANTED) - ships.filter(ship => typeOf(ship) === 'destroyer').length
  return wanted > 0 ? [...ships, ...take(fit.filter(each => !ships.includes(each.ship)), 'destroyer', wanted)] : ships
}

/** A port's fit ships without the destroyers its carriers will want: a landing's escort or cover doesn't leave them with none to sail with. */
export function sparing(fit: { ship: ShipState; type: ShipType }[]): { ship: ShipState; type: ShipType }[] {
  let kept = Math.min(SCREEN_MOST, fit.filter(each => CARRIERS.has(each.type)).length * SCREEN_WANTED)
  return fit.filter(each => each.type !== 'destroyer' || kept-- <= 0)
}

/** The ships that may sail together: without the heavy ones, if there is no destroyer to go with them. */
function withScreen(world: World, ships: ShipState[]): ShipState[] {
  const typeOf = (ship: ShipState): ShipType => classOf(world.data, ship.id)?.type as ShipType
  return ships.filter(ship => typeOf(ship) === 'destroyer').length >= SCREEN_LEAST ? ships : ships.filter(ship => !SCREENED.has(typeOf(ship)))
}

/**
 * The ships of those chosen that can go so far and come back, with a screen for the heavy ones: where the port has no
 * destroyer that can go, no heavy ship goes, unless she is to get away as she is (`alone`). Where some can't make the
 * distance and the base has an oiler or a tanker and oil for her, they all go, and she goes with them, loaded.
 */
export function outfit(world: World, base: BaseState, fit: { ship: ShipState; type: ShipType }[], chosen: ShipState[], nmi: number, alone = false): { ships: ShipState[]; loading: Loading } {
  const allowed = (some: ShipState[]): ShipState[] => (alone ? some : withScreen(world, some))
  const ships = allowed(screened(world, fit, chosen))
  const reaches = (ship: ShipState): boolean => {
    const shipClass = classOf(world.data, ship.id)
    return shipClass !== undefined && rangeNmi(shipClass, ship.fuelTons, 14) >= nmi * OUT_AND_BACK
  }
  if (ships.every(reaches) || ships.length === 0) return { ships, loading: {} }
  if (base.oilTons >= 5000) {
    const oiler = take(fit, 'oiler', 1)
    if (oiler.length > 0) return { ships: [...ships, ...oiler], loading: { oilTons: 1e9 } }
    const tanker = Object.entries(base.shipping).find(([classId, count]) => count > 0 && world.data.classes[classId]?.type === 'oiler')
    if (tanker) return { ships, loading: { merchants: { [tanker[0]]: 1 }, oilTons: 1e9 } }
  }
  return { ships: allowed(ships.filter(reaches)), loading: {} }
}

/**
 * The ships to send after a sighted force, the lightest that are enough: destroyers, then light cruisers, then heavy
 * cruisers, and battleships only where they are wanted (`heavies`). Once the force is as large as it may be, a heavier
 * ship takes the place of a lighter one, the screen kept. Empty if the port can't make up enough.
 */
export function strikingForce(fit: { ship: ShipState; type: ShipType }[], need: number, heavies: boolean): ShipState[] {
  const able = fit.filter(each => GUNSHIPS.has(each.type) && (heavies || !HEAVY.has(each.type))).sort((a, b) => WARSHIP_VALUE[a.type] - WARSHIP_VALUE[b.type])
  const chosen: typeof able = []
  const destroyers = (): number => chosen.filter(each => each.type === 'destroyer').length
  for (const next of able) {
    if (chosen.length >= INTERCEPT_MOST) {
      if (next.type === 'destroyer') continue
      const heavy = [...chosen, next].filter(each => SCREENED.has(each.type)).length
      const spare = destroyers() > Math.max(INTERCEPT_DESTROYERS, heavy * SCREEN_WANTED)
      const out = chosen.findIndex(each => (spare ? each.type === 'destroyer' : each.type !== 'destroyer' && WARSHIP_VALUE[each.type] < WARSHIP_VALUE[next.type]))
      if (out < 0) continue
      chosen.splice(out, 1)
    }
    chosen.push(next)
    const sum = chosen.reduce((total, each) => total + WARSHIP_VALUE[each.type], 0)
    if (sum >= need && chosen.length >= INTERCEPT_FEWEST && destroyers() >= INTERCEPT_DESTROYERS) return chosen.map(each => each.ship)
  }
  return []
}

/** Sends a new force on its way, or puts it back in port if there is no way there. Returns whether it sailed. */
/**
 * Forces that go the safest way (`logistics/routing.ts`), as the convoys do: transports, oilers, groups moving from port to
 * port, and carriers and covering forces, which have no contact to catch. Those sent after one, or to be off a base by a
 * set hour, go the shortest.
 */
const GOES_SAFELY: ReadonlySet<string> = new Set(['cover', 'fuel', 'invade', 'raid', 'reinforce', 'retire'])

export function sail(state: SimState, world: World, taskForce: TaskForce, to: Position, home: string, knots: number): boolean {
  const back = world.data.bases[home]?.position
  taskForce.speedKnots = cruise(state, world, taskForce, (distanceNmi(taskForce.position, to) + (back ? distanceNmi(to, back) : 0)) * 1.15, knots)
  if (GOES_SAFELY.has(taskForce.mission?.kind ?? '') ? sailSafely(state, world, taskForce, to) : sailTo(world, taskForce, to)) return true
  const base = state.bases.find(candidate => candidate.id === home)
  if (base) berth(state, world, taskForce, base)
  return false
}

/**
 * The way the staff's forces would go from one place to another (`sail`), both ends on it. What a force risks is weighed
 * along this: from Bangkok to Victoria Point is 200 miles over the land, and 1,700 by sea, past Singapore.
 */
export const wayOf = (state: SimState, world: World, side: Side, from: Position, to: Position): Position[] => [from, ...(safestWay(state, world, side, from, to)?.route ?? []), to]

/**
 * Weighs a force's way into a port of its own side's, where it stays: by the way it would go (`sail`), and by what could
 * meet it before it is in.
 */
export function weighPassage(state: SimState, world: World, side: Side, from: Position, to: Position, ships: Types, knots: number, risk: Risk): Weighing {
  const way = wayOf(state, world, side, from, to)
  const arrive = state.time + (lengthOf(way) / knots) * 3600
  return weigh(state, world, { side, at: to, from, arrive, leave: arrive, ships, speedKnots: knots, risk, way, stays: true })
}

const lately = (state: SimState, since: SimTime | undefined): boolean => since !== undefined && state.time - since < HOLD_LANDED_ON_SECONDS

/** Whether a base gives up none of its men: it is being fought for, or, for a relief, the enemy landed there lately or it was only just taken. */
function keepsItsMen(state: SimState, base: BaseState, kind: 'invade' | 'reinforce'): boolean {
  return foughtFor(base) || (kind === 'reinforce' && (lately(state, base.landedOn) || lately(state, base.taken)))
}

/** The supplies the staff loads for men who are to fight. */
export function suppliesFor(data: GameData, troops: readonly Troops[]): number {
  return Math.round(menTons(data, troops, 'battle') * DAYS_OF_SUPPLIES + 300)
}

/** The mission of a force at sea when the war opens, as its staff would have given it: back afterwards to the port it would come in to. */
export function openingMission(state: SimState, world: World, taskForce: TaskForce, given: { kind: 'cover' | 'invade' | 'reinforce'; base: string }): Mission | undefined {
  const home = comingInTo(state, world, taskForce.side, taskForce.position)
  if (home === undefined) return undefined
  return given.kind === 'cover' ? { kind: 'cover', base: given.base, home, until: state.time + COVER_SECONDS } : { kind: given.kind, base: given.base, home }
}

/**
 * The troops and ships a base could send against so many defenders: undefined if it has not the men or the lift. A base
 * landed on lately keeps its men; one just taken without a fight gives them up only to land further on. `cargoShips`: only
 * in ships that couldn't land them on an enemy's beach.
 */
export function expedition(state: SimState, world: World, base: BaseState, target: string, need: number, kind: 'invade' | 'reinforce', part = false, planned: ReadonlySet<string> = new Set(), detach = false, cargoShips = false): { units: Troops[]; strength: number; stay: Troops[]; loading: Loading } | undefined {
  const all = menOf(base.garrison)
  if (keepsItsMen(state, base, kind)) return undefined
  // An enemy with a road to it is not to find it stripped by the ships.
  const bound = state.bases.find(each => each.id === target)
  const fight = bound !== undefined && bound.side === base.side && foughtFor(bound) ? bound.id : undefined
  const keep = Math.max(keptAt(state, world, base, fight), Math.min(all, threatByRoad(state, world, base.side, base) / MEN_FOR_EACH_OVERDUE))
  const guard = Math.min(all, guardOf(state, world, base, fight))
  // The fewest formations that are enough: the smallest that covers what is still wanted, else the largest and on.
  const units: Troops[] = []
  const stay: Troops[] = []
  let men = 0
  let strength = 0
  // A division the plan has for somewhere else soon waits for it, but for a base being fought for or a landing long overdue.
  let first: boolean | undefined
  const comesFirst = (): boolean => (first ??= (kind === 'reinforce' && state.bases.some(each => each.id === target && each.side === base.side && foughtFor(each))) || aims(state, world, base.side, -OVERDUE_SECONDS).some(aim => aim.base.id === target))
  const left = base.garrison
    .filter(each => (world.data.groundUnits[each.unitId]?.men ?? 0) < DIVISION_MEN || planned.has(each.unitId) || !wantedElsewhere(state, world, base, each.unitId, target) || comesFirst())
    .sort((a, b) => a.men - b.men || a.unitId.localeCompare(b.unitId))
  const worth = (each: Troops): number => each.men * (world.data.groundUnits[each.unitId]?.quality ?? 1)
  // Those the side's own plan has for the place go first and whole, whoever else holds the base they leave, unless a
  // beaten garrison inland would have it back. From a place won from an enemy who comes back they go less a guard.
  for (const each of left.filter(troops => planned.has(troops.unitId))) {
    if (base.ashore && all - men - each.men < keep) continue
    const rear = Math.max(0, Math.ceil(guard - (all - men - each.men)))
    if (rear > 0 && each.men - rear < FEWEST_MEN) continue
    if (rear > 0) stay.push({ unitId: each.unitId, men: rear })
    left.splice(left.indexOf(each), 1)
    units.push(rear > 0 ? { unitId: each.unitId, men: each.men - rear } : each)
    men += each.men - rear
    strength += worth({ ...each, men: each.men - rear })
  }
  while (strength < need) {
    const able = left.filter(each => all - men - each.men >= keep)
    let pick = able.find(each => worth(each) >= need - strength) ?? able.at(-1)
    if (!pick) {
      // Nothing can go whole: the largest formation goes, less a rear party to hold the base.
      const largest = left.at(-1)
      const rear = largest ? Math.ceil(keep - (all - men - largest.men)) : 0
      if (largest && largest.men - rear >= FEWEST_MEN) {
        stay.push({ unitId: largest.unitId, men: rear })
        left.pop()
        pick = { unitId: largest.unitId, men: largest.men - rear }
      }
    }
    if (!pick && part) break
    if (!pick) return undefined
    if (left.includes(pick)) left.splice(left.indexOf(pick), 1)
    units.push(pick)
    men += pick.men
    strength += worth(pick)
    if (stay.length > 0) break
  }
  if (strength < need && !part) return undefined
  /** Leaves so many men of a formation behind: the rest go as a party. */
  const leave = (unit: Troops, behind: number): void => {
    const rear = stay.find(each => each.unitId === unit.unitId)
    if (rear) rear.men += behind
    else stay.push({ unitId: unit.unitId, men: behind })
    units[units.indexOf(unit)] = { unitId: unit.unitId, men: unit.men - behind }
    men -= behind
    strength -= worth({ ...unit, men: behind })
  }
  // A party goes out of a formation far larger than is wanted, where that is asked for.
  const [only] = units
  if (detach && only && units.length === 1 && worth(only) > need * DETACH_ABOVE) leave(only, only.men - Math.min(only.men, Math.max(need, Math.ceil((need * only.men) / worth(only)))))
  // Lift: the largest troopships first, and a cargo ship for the stores if one lies there. A cargo ship with men in her
  // 'tween decks takes them from port to port, and not to an enemy's beach.
  const merchants: Record<string, number> = {}
  let lift = 0
  const assault = state.bases.some(each => each.id === target && each.side !== base.side)
  const classes = Object.entries(base.shipping).map(([classId, count]) => ({ classId, count, type: world.data.classes[classId]?.type, ...carries(world.data.classes[classId] as NonNullable<ReturnType<typeof classOf>>) })).sort((a, b) => b.troops - a.troops || a.classId.localeCompare(b.classId))
  for (const each of classes) {
    if (lift >= men || each.troops <= 0 || (assault && each.type === 'cargoShip') || (cargoShips && each.type !== 'cargoShip')) continue
    const ships = Math.min(each.count, Math.ceil((men - lift) / each.troops))
    merchants[each.classId] = ships
    lift += ships * each.troops
  }
  // With ships for only some of the largest formation, those go and the rest stay, if they are enough.
  const big = units.toSorted((a, b) => b.men - a.men)[0]
  const behind = men - lift
  if ((need > 0 || (part && planned.size > 0)) && big && behind > 0 && behind < big.men && lift >= FEWEST_MEN && (part || strength - worth({ ...big, men: behind }) >= need)) leave(big, behind)
  // A part of a landing takes the formations there is lift for, the largest first.
  while (part && lift < men && units.length > 0) {
    const last = units.sort((a, b) => b.men - a.men).pop() as Troops
    const rear = stay.findIndex(each => each.unitId === last.unitId)
    if (rear >= 0) stay.splice(rear, 1)
    men -= last.men
    strength -= last.men * (world.data.groundUnits[last.unitId]?.quality ?? 1)
  }
  if (lift < men || units.length === 0) return undefined
  for (const [classId, count] of Object.entries(merchants)) {
    // No more troopships than the men still going want.
    const troops = carries(world.data.classes[classId] as NonNullable<ReturnType<typeof classOf>>).troops
    if (troops > 0 && lift - troops >= men) {
      const spare = Math.min(count - 1, Math.floor((lift - men) / troops))
      merchants[classId] = count - spare
      lift -= spare * troops
    }
  }
  const cargo = classes.find(each => each.troops === 0 && each.suppliesTons > 0 && each.count > 0) ?? classes.find(each => each.type === 'cargoShip' && each.count > (merchants[each.classId] ?? 0))
  if (cargo) merchants[cargo.classId] = (merchants[cargo.classId] ?? 0) + 1
  // Craft to land them: tracked ones too where a reef lies off the beach, and never where none does.
  const reef = kind === 'invade' && world.data.bases[target]?.reef === true
  const craftThere = state.flotillas.filter(flotilla => flotilla.base === base.id && flotilla.side === base.side && world.data.craft[flotilla.craft]?.carries?.troops !== undefined)
  const boats = craftThere.find(flotilla => !world.data.craft[flotilla.craft]?.amphibious)
  const craft = [...(boats ? [boats] : []), ...(reef ? craftThere.filter(flotilla => world.data.craft[flotilla.craft]?.amphibious) : [])]
  return { units, strength, stay, loading: { merchants, units: units.map(each => each.unitId), suppliesTons: suppliesFor(world.data, units), ...(craft.length > 0 && { flotillas: craft.map(each => each.id) }) } }
}

/** The warships at a staging base that would go with a landing or a relief, and what they load for the way. */
export function escortsAt(state: SimState, world: World, side: Side, staging: BaseState, nmi: number, target: string): { ships: ShipState[]; loading: Loading } {
  const fit = sparing(fitShips(state, world.data, staging.id, side, target))
  return outfit(world, staging, fit, [...take(fit, 'destroyer', 6), ...take(fit, 'escort', 4), ...take(fit, 'lightCruiser', 1)], nmi)
}

/** Forms the force for a landing or a relief at a staging base and sends it on its way. */
export function send(state: SimState, world: World, side: Side, target: BaseState, staging: BaseState, direct: number, found: { units: Troops[]; stay: Troops[]; loading: Loading }, kind: 'invade' | 'reinforce'): boolean {
  const data = world.data
  const record = data.bases[target.id]
  if (!record) return false
  const to = nameOf(world, target.id)
  // By the way it will go: Shanghai is half as far again from Bangkok by sea as over the land between, and escorts with the oil for that ran dry.
  const nmi = Math.max(direct, lengthOf(wayOf(state, world, side, data.bases[staging.id]?.position ?? record.position, record.position)))
  const escorts = escortsAt(state, world, side, staging, nmi, target.id)
  const loading = { ...found.loading, ...(escorts.loading.oilTons !== undefined && { oilTons: escorts.loading.oilTons }), merchants: { ...found.loading.merchants, ...escorts.loading.merchants } }
  // A formation that leaves a rear party embarks without it.
  for (const rear of found.stay) {
    const whole = staging.garrison.find(each => each.unitId === rear.unitId)
    if (whole) whole.men -= rear.men
  }
  const force = formTaskForce(state, world, side, staging.id, escorts.ships, kind === 'invade' ? `${to} invasion force` : `${to} relief force`, loading)
  addTroops(staging.garrison, found.stay)
  if (typeof force === 'string') return false
  const men = menOf(found.units).toLocaleString('en-GB')
  const arrive = state.time + (nmi / LANDING_KNOTS) * 3600
  const gunfire = kind === 'invade' ? gunfireBy(state, world, side, target, arrive) : undefined
  order(state, world, force, { kind, base: target.id, home: staging.id, ...(kind === 'reinforce' && { arrive }), ...(gunfire !== undefined && { gunfire }) }, kind === 'invade' ? `The staff has sent ${men} men from ${nameOf(world, staging.id)} to take ${to}.` : `The staff has sent ${men} men from ${nameOf(world, staging.id)} to hold ${to}.`)
  const sailed = sail(state, world, force, record.position, staging.id, 14)
  if (sailed && !escorts.ships.some(ship => ESCORT.has(classOf(data, ship.id)?.type as ShipType))) escort(state, world, side, force, staging, nmi)
  return sailed
}

/** Escorts for a landing force that sailed with none: from the nearest port that has them, to join it at sea. */
function escort(state: SimState, world: World, side: Side, force: TaskForce, staging: BaseState, nmi: number): void {
  const data = world.data
  const stagingAt = data.bases[staging.id]?.position ?? force.position
  for (const { base, nmi: from } of basesNear(state, world, side, stagingAt)) {
    if (from > ESCORT_FROM_NMI) break
    if (base === staging) continue
    const there = sparing(fitShips(state, data, base.id, side))
    const able = outfit(world, base, there, [...take(there, 'destroyer', 4), ...take(there, 'escort', 2)], from + nmi)
    if (!able.ships.some(ship => ESCORT.has(classOf(data, ship.id)?.type as ShipType))) continue
    const group = formTaskForce(state, world, side, base.id, able.ships, `${force.name.replace(/ (invasion|relief) force$/, '')} escort group`, able.loading)
    if (typeof group === 'string') continue
    order(state, world, group, { kind: 'escort', taskForceId: force.id, home: base.id }, `The staff has sent escorts from ${nameOf(world, base.id)} to join ${force.name}.`)
    sail(state, world, group, force.position, base.id, 22)
    return
  }
}

interface Company {
  base: BaseState
  ships: ShipState[]
  loading: Loading
}

interface Cover extends Company {
  worth: number
  /** From near the staging base: it goes whatever the landing may meet. */
  near: boolean
}

/**
 * The covering forces a landing could have, less ships already spoken for: first that of the port near the staging base
 * that has the most to send, then those of the other ports in reach, the strongest first.
 */
function coversFor(state: SimState, world: World, side: Side, target: BaseState, staging: BaseState, nmi: number, taken: ReadonlySet<ShipState> = new Set()): Cover[] {
  const data = world.data
  const record = data.bases[target.id]
  if (!record) return []
  const stagingAt = data.bases[staging.id]?.position ?? record.position
  const covers: Cover[] = []
  for (const { base, nmi: from } of basesNear(state, world, side, stagingAt)) {
    if (from > COVER_GATHER_NMI) break
    const near = from <= COVER_FROM_NMI
    const out = distanceNmi(data.bases[base.id]?.position ?? record.position, record.position)
    if (!near && out / COVER_KNOTS > nmi / LANDING_KNOTS + COVER_LATE_HOURS) continue
    const there = sparing(fitShips(state, data, base.id, side, target.id)).filter(each => !taken.has(each.ship))
    const heavy = [...take(there, HEAVY, 2), ...take(there, 'heavyCruiser', 4), ...take(there, 'lightCruiser', 2)]
    if (heavy.length === 0) continue
    const able = outfit(world, base, there, [...heavy, ...take(there, 'destroyer', 6)], out)
    // Weighed by what of it can go, its destroyers aside; destroyers alone are no covering force.
    const worth = able.ships.filter(ship => heavy.includes(ship)).reduce((sum, ship) => sum + WARSHIP_VALUE[classOf(data, ship.id)?.type as ShipType], 0)
    if (worth >= (near ? 0.1 : WARSHIP_VALUE.heavyCruiser)) covers.push({ base, ...able, worth, near })
  }
  covers.sort((x, y) => Number(y.near) - Number(x.near) || y.worth - x.worth)
  return covers.slice(0, COVERS_MOST)
}

/** Sends a landing's covering force, where it has one. */
function sendCover(state: SimState, world: World, side: Side, target: BaseState, cover: Company): void {
  const to = nameOf(world, target.id)
  const covering = formTaskForce(state, world, side, cover.base.id, cover.ships, `${to} covering force`, cover.loading)
  if (typeof covering === 'string') return
  order(state, world, covering, { kind: 'cover', base: target.id, home: cover.base.id, until: state.time + COVER_SECONDS }, `The staff has sent a covering force from ${nameOf(world, cover.base.id)} for the landing at ${to}.`)
  sail(state, world, covering, standOff(world, target.id, cover.base.id, WARSHIPS_STAND_OFF_NMI), cover.base.id, COVER_KNOTS)
}

/** The ships and men out on an operation at a base: every force of the side's whose mission is there. */
const outAt = (state: SimState, side: Side, baseId: string): TaskForce[] => state.taskForces.filter(taskForce => taskForce.side === side && taskForce.mission !== undefined && 'base' in taskForce.mission && taskForce.mission.base === baseId && taskForce.mission.kind !== 'retire')

/** Whether the side's men ashore at a base are out of supplies, or losing by what its staff believes. */
function pressedAt(state: SimState, world: World, side: Side, base: BaseState): boolean {
  if (!base.ashore) return false
  const own = base.side === side
  const men = strengthOf(world.data, own ? base.garrison : base.ashore.troops)
  const estimate = state.estimates[side]
  const facing = own ? estimate.ashore[base.id] : believedGarrison(state, world, side, base.id)
  return (own ? base.suppliesTons : base.ashore.suppliesTons) <= 0 || (facing !== undefined && men < facing.men * facing.quality)
}

/** The risk a side's staff will run for a base: its fleet's order for forces of the kind, and a step more where its men there are starving or losing. */
export function riskAt(state: SimState, world: World, side: Side, base: BaseState, kind: 'landing' | 'striking'): Risk {
  const risk = riskOrderFor(state, side, kind)
  return pressedAt(state, world, side, base) ? bolder(risk) : risk
}

/**
 * Weighs a landing before anything sails: its escort and cover with what is out there already, for the days it lies
 * off the beach. Carriers go too where the base is thought strongly held, or where they give the cover from the air
 * the landing would be held for the want of.
 */
function weighLanding(state: SimState, world: World, side: Side, target: BaseState, staging: BaseState, nmi: number, need: number, carriers: readonly CarrierGroup[], given: boolean, alone = false, later = 0): { weighing: Weighing; covers: number; carriers: number } {
  const data = world.data
  const from = data.bases[staging.id]?.position ?? { lat: 0, lon: 0 }
  const escorts = escortsAt(state, world, side, staging, nmi, target.id).ships
  const could = alone ? [] : coversFor(state, world, side, target, staging, nmi, new Set([...escorts, ...carriers.flatMap(each => each.ships)]))
  const way = wayOf(state, world, side, from, data.bases[target.id]?.position ?? from)
  const arrive = state.time + later + (lengthOf(way) / LANDING_KNOTS) * 3600
  const already = outAt(state, side, target.id).flatMap(taskForce => taskForce.shipIds.map(id => ({ id })))
  let covers = could[0]?.near ? 1 : 0
  const proposal = (groups: number): Proposal => {
    const others = carriers.slice(0, groups).flatMap(each => each.ships)
    return {
      side, at: data.bases[target.id]?.position ?? from, from, way, arrive, leave: arrive + LANDING_STAY_SECONDS, speedKnots: LANDING_KNOTS,
      ships: addTypes({ transport: 1 }, typesOfShips(world, [...escorts, ...could.slice(0, covers).flatMap(each => each.ships), ...already, ...others])),
      risk: alone ? 'medium' : riskAt(state, world, side, target, 'landing'), carrierFighters: fightersAboard(state, world, [...already, ...others]),
    }
  }
  // Where the side's own fighters ashore hold the day over the place there is nothing to risk carriers for.
  const believed = fieldsInUse(state, side).reduce((sum, field) => sum + (distanceNmi(data.bases[field.base.id]?.position ?? from, data.bases[target.id]?.position ?? from) <= DAY_DANGER_NMI ? field.aircraft : 0), 0)
  const held = coveredByFighters(state, world, side, data.bases[target.id]?.position ?? from, Infinity, believed)
  // One group of them (or as many as make a whole one), or all where that is not enough or the enemy may meet it with nearly as much (`groupsWanted`).
  const whole = leastOf(state, world, carriers) ?? 1
  let go = given ? carriers.length : !held && (need >= CARRIERS_FOR_MEN * MEN_FOR_EACH_OVERDUE || staysOver(state, world, side, target)) ? Math.min(whole, carriers.length) : 0
  // Guns that cover every beach are shelled before men go in to it, and by heavier ones.
  const guns = need > 0 ? gunsOverBeach(state, world, side, target) : undefined
  const judge = (groups: number): Weighing => {
    const judged = weigh(state, world, proposal(groups))
    if (!guns || [...could.slice(0, covers).map(each => each.ships.map(ship => ship.id)), ...outAt(state, side, target.id).flatMap(each => (each.mission?.kind === 'cover' ? [each.shipIds] : []))].some(ids => couldSilence(world, ids, guns))) return judged
    judged.go = false
    judged.wantsShips = true
    judged.why += ` Guns of up to ${Math.round(guns.calibreMm)} mm cover its beaches, and it has not the ships with heavier to silence them first.`
    return judged
  }
  let weighing = judge(go)
  const more = (groups: number): void => {
    const better = judge(groups)
    if (!better.go && !(!weighing.go && better.wantsAir === undefined && weighing.wantsAir)) return
    weighing = better
    go = groups
  }
  if (!weighing.go && carriers.length > 0 && go === 0) more(whole)
  if ((go > 0 || !weighing.go) && groupsWanted(weighing, carriers, whole) > go) more(carriers.length)
  // Not enough to meet what may come: more covering forces go, or none of the more distant ones if all would not do.
  const least = covers
  while (weighing.wantsShips && covers < could.length) {
    covers++
    weighing = judge(go)
  }
  if (!weighing.go) covers = least
  // Troopships with nothing to fight for them don't go where his aircraft hold the day, against men ashore.
  if (weighing.go && need > 0 && weighing.aircraft >= HOLDS_THE_DAY && believedGarrison(state, world, side, target.id).men > 0 && Object.keys(proposal(go).ships).every(type => type === 'transport')) {
    weighing.go = false
    weighing.wantsShips = true
    weighing.why += ' No landing goes in under his aircraft without an escort.'
  }
  return { weighing, covers, carriers: go }
}

/**
 * The troopships a side has lost near a place lately, each for less the longer ago it was: what the staff has learnt of sending men
 * there. After the Bismarck Sea Japan sent no convoy to Lae again, nor after mid-November 1942 to Guadalcanal.
 */
export function troopshipsLostNear(state: SimState, world: World, side: Side, at: Position): number {
  let lost = 0
  for (const ship of state.ships) {
    if (ship.side !== side || !ship.sunk || state.time - ship.sunk.time >= HOLD_LANDED_ON_SECONDS || distanceNmi(ship.sunk.position, at) > TROOPSHIP_WATERS_NMI) continue
    if (classOf(world.data, ship.id)?.type === 'transport') lost += 1 - (state.time - ship.sunk.time) / HOLD_LANDED_ON_SECONDS
  }
  return lost
}

/**
 * Why men on their way to a base of the side's are to turn back, if they are: looked at every few hours until they are
 * near, by what is now believed and with the force as it is, since what it was weighed on when it sailed may be days old.
 */
function reliefStopped(state: SimState, world: World, taskForce: TaskForce, mission: Extract<Mission, { kind: 'reinforce' }>, at: Position): string | undefined {
  const { side } = taskForce
  if (!taskForce.staff || state.time % RELIEF_WEIGHED_SECONDS !== 0 || menOf(taskForce.cargo?.troops ?? []) === 0) return undefined
  const nmi = wayLeft(taskForce, at)
  const target = state.bases.find(base => base.id === mission.base)
  // One the player has ordered goes on, and so does one timed on a bombardment, which has its own rule (`turnsBack`).
  if (!target || mission.dawn !== undefined || distanceNmi(taskForce.position, at) <= (LANDING_KNOTS * RELIEF_WEIGHED_SECONDS) / 3600 || (['convoy', 'troopMove'] as const).some(kind => planFor(state, side, kind, target.id)?.ruling === 'go')) return undefined
  const arrive = state.time + (nmi / LANDING_KNOTS) * 3600
  const there = [taskForce, ...outAt(state, side, target.id).filter(each => each !== taskForce)].flatMap(each => each.shipIds.map(id => ({ id })))
  const what = { side, at, speedKnots: LANDING_KNOTS, ships: typesOfShips(world, there), risk: foughtFor(target) ? riskAt(state, world, side, target, 'landing') : 'medium' as const, carrierFighters: fightersAboard(state, world, there) }
  // At a base nobody fights for it goes in to port and is safe there, as it was weighed to when it sailed (`weighPassage`).
  const stay = (from: SimTime): { leave: SimTime; stays?: true } => (foughtFor(target) ? { leave: from + LANDING_STAY_SECONDS } : { leave: from, stays: true })
  let weighing = weigh(state, world, { ...what, from: taskForce.position, way: [taskForce.position, ...taskForce.route, at], arrive, ...stay(arrive) })
  // An hour sooner or later can bring another evening within his search: only what is now believed of him turns it back,
  // so it is weighed for the hour it sailed for too.
  const home = world.data.bases[mission.home]?.position
  if (!weighing.go && home && mission.arrive !== undefined && mission.arrive > state.time) weighing = weigh(state, world, { ...what, from: home, way: wayOf(state, world, side, home, at), arrive: mission.arrive, ...stay(mission.arrive) })
  return weighing.go ? undefined : `${weighing.why.charAt(0).toLowerCase()}${weighing.why.slice(1, -1)}`
}

/** What a landing does where fewer men can be found than are wanted. */
interface Short {
  /** It goes with this many, if no more can be brought: all that are wanted before its day, and the lesser odds from then on. */
  least: number
  /** With this many it could go once its day has come: while they can be found they are kept for it. */
  enough: number
  /** The men landings due sooner wait with today: the bases they are at, and how many are over what those could go with. */
  promised: { from: ReadonlySet<BaseState>; over: number }[]
}

/** Brings up from the rear what a landing is held for the want of: heavy ships, and escort carriers for its cover. */
function gatherFor(state: SimState, world: World, side: Side, target: BaseState, staging: BaseState, weighing: Weighing, cover = true): void {
  if (weighing.wantsShips) gatherHeavies(state, world, side, target, staging)
  if (weighing.wantsAir && cover) gatherEscortCarriers(state, world, side, target)
}

/**
 * Sends men to a base: from the nearest base that has enough of them and the lift; or, for a landing no one base
 * can mount, from every base near the target that can spare some, if together they are enough.
 */
export function launch(state: SimState, world: World, side: Side, target: BaseState, need: number, kind: 'invade' | 'reinforce', carriersFollow = false, short?: Short): boolean {
  const record = world.data.bases[target.id]
  if (!record) return false
  const to = nameOf(world, target.id)
  const builders = kind === 'reinforce' && !foughtFor(target)
  // Fleet carriers are not risked under his airfields for a few men.
  const small = !carriersFollow && (kind === 'reinforce' || need < CARRIERS_FOR_MEN * MEN_FOR_EACH_OVERDUE)
  // The formations the side's own plan has for it, from wherever they lie, before any other.
  const planned = kind === 'invade' ? plannedFor(state, world, side, target.id) : new Set<string>()
  const near = basesNear(state, world, side, record.position).filter(each => each.base !== target)
  const least = Math.min(need, short?.least ?? need)
  // The carriers are reckoned by the destroyers the men's own escort leaves them.
  const escorting = (from: readonly { staging: BaseState; nmi: number }[]): Set<ShipState> => new Set(from.flatMap(each => escortsAt(state, world, side, each.staging, each.nmi, target.id).ships))
  const parts: { staging: BaseState; nmi: number; found: ReturnType<typeof expedition> }[] = []
  for (const { base: staging, nmi } of planned.size > 0 ? near : []) {
    if (!staging.garrison.some(each => planned.has(each.unitId))) continue
    const found = expedition(state, world, staging, target.id, need, kind, false, planned)
    if (!found) continue
    parts.push({ staging, nmi, found })
    break
  }
  for (const { base: staging, nmi } of near) {
    if (nmi > STAGING_REACH_NMI || parts.length > 0) break
    const found = expedition(state, world, staging, target.id, need, kind, false, undefined, builders)
    if (!found) continue
    parts.push({ staging, nmi, found })
    break
  }
  if (parts.length === 0) {
    if (kind === 'reinforce') return false
    let strength = 0
    // From each base that could send some, the nearest first, with those not much farther: the first company that is enough, or else the strongest.
    const able = near.filter(({ base: staging, nmi }) => nmi <= STAGING_REACH_NMI && expedition(state, world, staging, target.id, need, kind, true) !== undefined)
    for (const [index, nearest] of able.entries()) {
      if (strength >= need) break
      const together: typeof parts = []
      let worth = 0
      for (const { base: staging, nmi } of able.slice(index)) {
        if (nmi > nearest.nmi + TOGETHER_SPREAD_NMI || worth >= need) break
        const found = expedition(state, world, staging, target.id, need - worth, kind, true)
        if (!found) continue
        together.push({ staging, nmi, found })
        worth += found.strength
      }
      if (worth > strength) {
        parts.splice(0, parts.length, ...together)
        strength = worth
      }
    }
    if (strength < least) {
      // It waits for men, and says so. Those there are stay promised to it while with them it could yet go.
      if (short) notePlan(state, world, { side, kind: 'landing', base: target.id, standing: 'held', why: `Waiting for men for the landing on ${to}. ${Math.round(need).toLocaleString('en-GB')} are wanted, and ${strength > 0 ? `${Math.round(strength).toLocaleString('en-GB')} could be brought together` : 'no base in reach has any to spare with the ships to carry them'}.` })
      if (short && strength >= short.enough) short.promised.push({ from: new Set(parts.map(each => each.staging)), over: strength - short.enough })
      // The ships and the cover it would lack are brought up while the men are, not after them.
      const rear = near.find(({ base, nmi }) => nmi <= STAGING_REACH_NMI && !foughtFor(base))
      const lead = parts[0] ?? (rear && { staging: rear.base, nmi: rear.nmi })
      if (short && lead) gatherFor(state, world, side, target, lead.staging, weighLanding(state, world, side, target, lead.staging, lead.nmi, need, carriersFor(state, world, side, target, { light: small, gather: carriersFollow ? CARRIERS_FROM_NMI : (lead.nmi * RAID_KNOTS) / LANDING_KNOTS, taken: escorting([lead]) }), carriersFollow).weighing)
      return false
    }
  }
  // Men promised to a landing due sooner are not spent on this one, but for any over what that one could go with.
  const draws = (short?.promised ?? []).map(promise => ({ promise, men: parts.reduce((sum, each) => sum + (promise.from.has(each.staging) ? (each.found?.strength ?? 0) : 0), 0) }))
  if (draws.some(({ promise, men }) => men > promise.over)) return false
  // A landing is weighed, and so is a relief; builders for a base nobody fights for go with their escort alone.
  const plan: { kind: PlanKind; what: string } = kind === 'invade' ? { kind: 'landing', what: `the landing on ${to}` } : { kind: 'convoy', what: builders ? `the ${wantsBuilders(state, world, target) ? 'builders' : 'garrison'} for ${to}` : `the relief of ${to}` }
  // Those of more than one port meet off it, each if it can be there as soon as the landing.
  const gather = carriersFollow ? CARRIERS_FROM_NMI : ((parts[0]?.nmi ?? 0) * RAID_KNOTS) / LANDING_KNOTS
  const carriers = builders ? [] : carriersFor(state, world, side, target, { light: small, gather, taken: escorting(parts) })
  const lostThere = troopshipsLostNear(state, world, side, record.position)
  // Each part goes by its own way: those that should not are left out, and the rest go if they are enough.
  const goingAt = (later: number): { going: typeof parts; enough: boolean; lead?: ReturnType<typeof weighLanding>; refused?: ReturnType<typeof weighLanding> } => {
    const all = parts.map(part => ({ part, weighed: weighLanding(state, world, side, target, part.staging, part.nmi, kind === 'invade' ? need : 0, carriers, carriersFollow, builders, later) }))
    // The last men sent there went down with as many ships as these would go in.
    const ships = parts.reduce((sum, { found }) => sum + Object.values(found?.loading.merchants ?? {}).reduce((all, count) => all + count, 0), 0)
    for (const { weighed } of all) {
      if (!weighed.weighing.go || lostThere < Math.max(TROOPSHIPS_LOST_LEAST, ships)) continue
      weighed.weighing.go = false
      weighed.weighing.why += ` ${Math.round(lostThere)} troopships were lost in those waters lately, and it would go in ${ships}.`
    }
    const go = all.filter(({ weighed }) => weighed.weighing.go)
    const strength = go.reduce((sum, { part }) => sum + (part.found?.strength ?? 0), 0)
    return { going: go.map(({ part }) => part), enough: go.length > 0 && (go.length === all.length || strength >= least), lead: go[0]?.weighed, refused: all.find(({ weighed }) => !weighed.weighing.go)?.weighed }
  }
  const now = goingAt(0)
  const weighed = (now.enough ? now.lead : now.refused) as ReturnType<typeof weighLanding>
  if (!allowed(state, side, plan.kind, target.id, now.enough)) {
    holdPlan(state, world, side, plan.kind, target.id, plan.what, weighed.weighing)
    if (!builders) gatherFor(state, world, side, target, (parts[0] as (typeof parts)[number]).staging, weighed.weighing, kind === 'invade')
    const held = planFor(state, side, plan.kind, target.id)
    // Held by the hours of daylight alone, it may do by sailing later in the day: it waits in port until then, and its men with it.
    const wait = short && held && held.ruling === undefined && weighed.weighing.wantsAir && !weighed.weighing.wantsShips ? SAILS_LATER_SECONDS.find(later => goingAt(later).enough) : undefined
    if (short && held && wait !== undefined) {
      held.sails = state.time + wait
      held.why += ` It is to sail in ${wait / 3600} hours, with less of the way by day.`
      short.promised.push({ from: new Set(parts.map(each => each.staging)), over: 0 })
    }
    return false
  }
  if (now.enough) parts.splice(0, parts.length, ...now.going)
  const { staging: first } = parts[0] as (typeof parts)[number]
  let sent = false
  let went = 0
  const gone: BaseState[] = []
  // Where the one base could not sail its force after all, the next that has the men is tried.
  const others = parts.length > 1 ? [] : near.slice(near.findIndex(each => each.base === first) + 1).filter(each => each.nmi <= STAGING_REACH_NMI)
  for (const { base: staging, nmi } of others) parts.push({ staging, nmi, found: undefined })
  const single = others.length > 0
  for (const part of parts) {
    if (sent && single) break
    const { staging, nmi } = part
    const found = (part.found ??= expedition(state, world, staging, target.id, need, kind, false, undefined, builders))
    if (!found || !send(state, world, side, target, staging, nmi, found, kind)) continue
    if (!sent) {
      // The carriers first, as they were weighed: a covering force from their port would take their destroyers, and they would stay behind.
      if (weighed.carriers > 0 && !carriersFollow) carrierForce(state, world, side, target, `${to} carrier force`, `to strike ${to} before the landing and cover it`, { stay: LANDING_RAID_SECONDS, on: landingDue(state, world, side, target) - SECONDS_PER_DAY, light: small, gather, most: weighed.carriers })
      for (const cover of coversFor(state, world, side, target, staging, nmi).slice(0, weighed.covers)) sendCover(state, world, side, target, cover)
    }
    sent = true
    went += menOf(found.units)
    gone.push(staging)
  }
  if (sent) {
    for (const { promise, men } of draws) promise.over -= men
    const men = went.toLocaleString('en-GB')
    notePlan(state, world, { side, kind: plan.kind, base: target.id, standing: 'ordered', why: `${kind === 'invade' ? `Landing ${men} men on` : `Taking ${men} men to`} ${to}, from ${nameOf(world, (gone[0] as BaseState).id)}${gone.length > 1 ? ' and elsewhere' : ''}. ${weighed.weighing.why}`, weighing: weighed.weighing, taskForceIds: outAt(state, side, target.id).map(each => each.id) })
  }
  return sent
}

/** A force on station steams up and down a line this long at this speed: one lying stopped is a submarine's to sink. */
const BEAT_NMI = 24
const BEAT_KNOTS = 15
/** Its route holds as many hours' steaming as that, so that it never runs out between two hours. */
const BEAT_LEGS = 6

/** Keeps a force that is where it is wanted under way there, up and down a line across the way to what it watches. */
export function keepWay(state: SimState, world: World, taskForce: TaskForce, stand: Position, facing: Position, home: string): void {
  const bound = taskForce.route.at(-1)
  if (taskForce.route.length >= 2 && taskForce.speedKnots > 0 && bound && distanceNmi(bound, stand) <= BEAT_NMI * 0.6) return
  const homeAt = world.data.bases[home]?.position
  const bearing = bearingDegrees(stand, facing)
  for (const turn of [90, 45, 135, 0]) {
    const ends = [turn, turn + 180].map(each => destination(stand, (bearing + each) % 360, BEAT_NMI / 2)).sort((a, b) => distanceNmi(taskForce.position, a) - distanceNmi(taskForce.position, b))
    const [near, far] = ends as [Position, Position]
    if (!segmentIsClear(world.mask, near, far) || !segmentIsClear(world.mask, taskForce.position, near)) continue
    taskForce.route = Array.from({ length: BEAT_LEGS }, (_, leg) => ({ ...(leg % 2 === 0 ? near : far) }))
    taskForce.speedKnots = cruise(state, world, taskForce, homeAt ? distanceNmi(stand, homeAt) * 1.15 : 0, BEAT_KNOTS)
    return
  }
  taskForce.route = []
}

/** Whether a side's landing or relief at a base is still on its way, with none of it there. */
function yetToCome(state: SimState, side: Side, baseId: string, at: Position): boolean {
  const coming = outAt(state, side, baseId).filter(each => each.mission?.kind === 'invade' || each.mission?.kind === 'reinforce')
  return coming.length > 0 && coming.every(each => each.landing === undefined && distanceNmi(each.position, at) > OFF_BASE_NMI)
}

/**
 * Whether a side's carriers stay by a landing until fighters ashore take it over (`specialDefence/`, `carriersStay`): its ships have met kamikazes, his fields
 * reach it, and it has not the fighters ashore near it to hold the day. Without that they leave when the men are ashore.
 */
function staysOver(state: SimState, world: World, side: Side, target: BaseState): boolean {
  const at = world.data.bases[target.id]?.position
  return at !== undefined && defenceFor(state, world, side)?.carriersStay === true && !coveredByFighters(state, world, side, at, DAY_DANGER_NMI)
    && dangerAt(state, side, at).fields >= COVER_DANGER
}

/** When the first of a side's landings or reliefs under way to a base will be there, or now. */
function landingDue(state: SimState, world: World, side: Side, target: BaseState): SimTime {
  const at = world.data.bases[target.id]?.position
  const hours = at ? outAt(state, side, target.id).flatMap(each => (each.mission?.kind === 'invade' || each.mission?.kind === 'reinforce' ? [wayLeft(each, at) / Math.max(1, each.speedKnots)] : [])) : []
  return state.time + (hours.length > 0 ? Math.min(...hours) : 0) * 3600
}

/** What a raid on a base may destroy, by the staff's picture: the aircraft on its field, and the heavy ships and the merchantmen seen in its port, in what they are worth. The canal is worth any. */
function raidWorth(state: SimState, world: World, side: Side, target: BaseState): number {
  if (world.data.bases[target.id]?.canal) return Infinity
  const aircraft = fieldsInUse(state, side).find(field => field.base.id === target.id)?.aircraft ?? 0
  return worthAshore(aircraft) + merchantsWorth(state, side, target.id) + state.estimates[side].groups.reduce((sum, group) => sum + (group.baseId === target.id ? worthOf(group.types) : 0), 0)
}

/** What the heavy ships and merchantmen believed to lie in an enemy harbour are worth, a guess for less the older it is. */
const shipsIn = (state: SimState, side: Side, base: BaseState): number => merchantsWorth(state, side, base.id) + state.estimates[side].groups.reduce((sum, group) => sum + (group.baseId === base.id ? worthOf(group.types) * believedShare(state, group) : 0), 0)

/**
 * A raid on the enemy's fleet in harbour, by all the carriers of a port that has a group of them or more. An aircraft looks
 * first where one can reach. Returns whether there is one to come: gone, or waiting for its look.
 */
export function raidHarbour(state: SimState, world: World, side: Side): boolean {
  const harbours = state.bases.flatMap(base => {
    const at = world.data.bases[base.id]?.position
    const worth = base.side === side || !at ? 0 : shipsIn(state, side, base)
    const nmi = at && worth >= HARBOUR_RAID_SHIPS ? basesNear(state, world, side, at)[0]?.nmi : undefined
    return nmi !== undefined && nmi <= RAID_REACH_NMI ? [{ base, worth: worth / (HARBOUR_NEAR_NMI + nmi) }] : []
  }).sort((a, b) => b.worth - a.worth || a.base.id.localeCompare(b.base.id))
  for (const { base } of harbours.slice(0, HARBOURS_WEIGHED)) {
    if (carriersFor(state, world, side, base, { reach: RAID_REACH_NMI, whole: true }).length === 0) continue
    if (lookFirst(state, world, side, base.id)) {
      const to = nameOf(world, base.id)
      notePlan(state, world, { side, kind: 'carriers', base: base.id, standing: 'held', why: `Waiting for an aircraft to look into ${to} before the carriers' raid on the ships believed to lie there.` })
      return true
    }
    if (raid(state, world, side, base, RAID_REACH_NMI, true)) {
      state.lastRaid[side] = state.time
      return true
    }
  }
  return false
}

/** The place so far off a base towards a force's home, or, where that is land, the nearest sea to either side of it at that distance. */
export function standOff(world: World, baseId: string, homeId: string, nmi: number): Position {
  const at = world.data.bases[baseId]?.position ?? { lat: 0, lon: 0 }
  const home = world.data.bases[homeId]?.position
  if (!home) return at
  const bearing = bearingDegrees(at, home)
  for (const turn of LOOK_ROUND) {
    const off = destination(at, (bearing + turn + 360) % 360, nmi)
    if (!isLand(world.mask, off.lat, off.lon)) return off
  }
  return destination(at, bearing, nmi)
}

/** The fighters aboard ships. */
export function fightersAboard(state: SimState, world: World, ships: readonly Pick<ShipState, 'id'>[]): number {
  const ids = new Set(ships.map(ship => ship.id))
  return state.squadrons.reduce((sum, squadron) => sum + ('shipId' in squadron.home && ids.has(squadron.home.shipId) && world.data.aircraft[squadron.aircraft]?.role === 'fighter' ? squadron.strength : 0), 0)
}

/**
 * The groups of carriers a side could send against a base (`massing.ts`): those of the nearest port that has some with an
 * air group aboard, and, up to what their navy sends together, of others no further off than `gather`; `light`: no fleet carrier;
 * `whole`: those of the port in reach that can send the most, a group of its navy's at least.
 */
function carriersFor(state: SimState, world: World, side: Side, target: BaseState, { reach = CARRIERS_FROM_NMI, light = false, gather = 0, whole = false, taken }: CarriersFrom = {}): CarrierGroup[] {
  const record = world.data.bases[target.id]
  if (!record) return []
  const flies = flyingFrom(state, side)
  if (whole) {
    // Of the ports in reach, the one that can send the most: the nearest may have a carrier or two while the fleet lies further back.
    const from = (port: BaseState, nmi: number): CarrierGroup[] => {
      const found = carrierGroups(state, world, side, port, flies, nmi, { types: FAST_CARRIERS, whole: true })
      const going = fitForward(state, world, found) ? found : found.filter(group => fitForward(state, world, [group]))
      return leastOf(state, world, going) === undefined ? [] : going
    }
    const sent = (groups: CarrierGroup[]): number => groups.reduce((sum, each) => sum + each.carriers.length, 0)
    return basesNear(state, world, side, record.position).filter(({ nmi }) => nmi <= reach && nmi >= RAID_STANDOFF_NMI * 1.5)
      .reduce<CarrierGroup[]>((best, { base, nmi }) => {
        const found = from(base, nmi)
        return sent(found) > sent(best) ? found : best
      }, [])
  }
  const groups: CarrierGroup[] = []
  let most = Infinity
  for (const { base, nmi } of basesNear(state, world, side, record.position)) {
    if (nmi > (groups.length > 0 ? Math.min(reach, gather) : reach) || most <= 0) break
    if (nmi < RAID_STANDOFF_NMI * 1.5) continue
    const found = carrierGroups(state, world, side, base, flies, nmi, { most, whole: true, ...(light && { types: LIGHT_CARRIERS }), ...(taken && { taken }) })
    if (groups.length === 0 && found[0]) most = carrierPracticeFor(world, world.data.ships[found[0].carriers[0]?.id ?? '']?.navy ?? 'unitedStates', state.time).together
    most -= found.reduce((sum, each) => sum + each.carriers.length, 0)
    groups.push(...found)
  }
  // Where not all have a screen that can go so far, those that have one go without the rest.
  return fitForward(state, world, groups) ? groups : groups.filter(group => fitForward(state, world, [group]))
}

/** From how far a side's carriers come, whether without its fleet carriers, and how far off more than one port may send some. */
interface CarriersFrom {
  reach?: number
  light?: boolean
  gather?: number
  /** Fast carriers alone, from the port that can send the most of them. */
  whole?: boolean
  /** Ships already spoken for. */
  taken?: ReadonlySet<ShipState>
}

/** Sends carriers against a base, so many groups of them at the most. Returns whether any sailed. */
function carrierForce(state: SimState, world: World, side: Side, target: BaseState, name: string, why: string, { stay, on, most = Infinity, ...from }: CarriersFrom & { stay?: number; on?: SimTime; most?: number }): boolean {
  let sailed = false
  for (const { base, ships, loading } of carriersFor(state, world, side, target, from).slice(0, most)) {
    const force = formTaskForce(state, world, side, base.id, ships, name, loading)
    if (typeof force === 'string') continue
    order(state, world, force, { kind: 'raid', base: target.id, home: base.id, ...(stay !== undefined && { stay }), ...(on !== undefined && { on }) }, `The staff has sent carriers from ${nameOf(world, base.id)} ${why}.`)
    if (sail(state, world, force, standClear(state, world, side, target.id, base.id, RAID_STANDOFF_NMI) ?? standOff(world, target.id, base.id, RAID_STANDOFF_NMI), base.id, 20)) sailed = true
  }
  return sailed
}

/** A raid by carriers alone, weighed first: only where they can fight whatever carriers are believed near. */
function raid(state: SimState, world: World, side: Side, target: BaseState, reach: number, harbour = false): boolean {
  const found = carriersFor(state, world, side, target, { reach, whole: harbour })
  const port = found[0]?.base
  const from = port && world.data.bases[port.id]?.position
  if (!port || !from) return false
  const to = nameOf(world, target.id)
  const stand = standClear(state, world, side, target.id, port.id, RAID_STANDOFF_NMI)
  if (!stand) return false
  const way = wayOf(state, world, side, from, stand)
  const arrive = state.time + (lengthOf(way) / RAID_KNOTS) * 3600
  const weighed = (groups: readonly CarrierGroup[]): Weighing => {
    const ships = groups.flatMap(group => group.ships)
    return weigh(state, world, { side, at: stand, from, way, arrive, leave: arrive + RAID_SECONDS, ships: typesOfShips(world, ships), speedKnots: RAID_KNOTS, risk: riskOrderFor(state, side, 'striking'), carrierFighters: fightersAboard(state, world, ships) })
  }
  const least = harbour ? found.length : (leastOf(state, world, found) ?? 1)
  let weighing = weighed(found.slice(0, least))
  const most = groupsWanted(weighing, found, least)
  if (most > least) weighing = weighed(found)
  // What it goes for: his aircraft on the field and his ships in the port, against what is risked for it; and of both, what the last raid there found and what it cost.
  const believed = raidWorth(state, world, side, target)
  const learnt = raidLearnt(state, world, side, target.id)
  const gain = Number.isFinite(believed) ? believed * learnt.share : believed
  if (weighing.go && (weighing.ashore ?? 0) > gain) {
    weighing.go = false
    weighing.why += ` What is believed at ${to} (worth ${Math.round(gain)}) is not worth that.`
  } else if (weighing.go && ((weighing.ashore ?? 0) + learnt.cost > gain || (learnt.share < 1 && gain < RAID_AGAIN_WORTH))) {
    weighing.go = false
    weighing.why += ` By the last raid in those waters it could expect to destroy what is worth ${gain.toFixed(1)} at ${to}, at a cost of ${learnt.cost.toFixed(1)}.`
  }
  if (!allowed(state, side, 'carriers', target.id, weighing.go)) {
    holdPlan(state, world, side, 'carriers', target.id, `the carrier raid on ${to}`, weighing)
    return false
  }
  if (!carrierForce(state, world, side, target, `${to} raiding force`, harbour ? `against the fleet at ${to}` : `to raid ${to}`, { reach, most, whole: harbour })) return false
  const out = outAt(state, side, target.id).filter(each => each.mission?.kind === 'raid')
  state.estimates[side].raids[target.id] = { time: state.time, ships: out.flatMap(each => each.shipIds), expected: Number.isFinite(believed) ? believed : 0, gained: 0, cost: 0 }
  notePlan(state, world, { side, kind: 'carriers', base: target.id, standing: 'ordered', why: `Raiding ${harbour ? `the fleet at ${to}` : to} with carriers from ${nameOf(world, port.id)}. ${weighing.why}`, weighing, taskForceIds: outAt(state, side, target.id).map(each => each.id) })
  return true
}

/**
 * Japan's staff mounts a landing, with its carriers, on a base the Americans must defend, to bring their carriers
 * out to battle as Midway was meant to. The base is the enemy's airfield nearest one of his fleet bases that the
 * carriers and a landing force can reach. The Allies' codebreakers may have warning of it.
 */
export function drawOut(state: SimState, world: World, missions: Mission[]): void {
  if (state.time < DRAW_OUT_FROM || (state.drawOut && state.time - state.drawOut.time < DRAW_OUT_EVERY_SECONDS)) return
  const data = world.data
  // There is nobody to draw out once his fleet carriers are gone: the staff knows his order of battle.
  if (!state.ships.some(ship => ship.side === 'allies' && !ship.sunk && classOf(data, ship.id)?.type === 'fleetCarrier')) return
  const flying = new Set(state.squadrons.flatMap(squadron => (squadron.side === 'japan' && 'shipId' in squadron.home && squadron.strength > 0 ? [squadron.home.shipId] : [])))
  let ours = 0
  const lairs: Position[] = []
  const fleetBases: Position[] = []
  for (const base of state.bases) {
    const record = data.bases[base.id]
    if (!record) continue
    if (base.side !== 'japan') {
      if (portSeen(state, world, 'japan', base) === 'fleetBase' && DEFENDERS.has(holderNavy(record, state.time) ?? '')) fleetBases.push(record.position)
      continue
    }
    const carriers = fitShips(state, data, base.id, 'japan').filter(each => each.type === 'fleetCarrier' && flying.has(each.ship.id)).length
    if (carriers === 0) continue
    ours += carriers
    lairs.push(record.position)
  }
  if (ours < DRAW_OUT_CARRIERS) return
  const nearest = (at: Position, places: Position[]): number => places.reduce((least, each) => Math.min(least, distanceNmi(at, each)), Infinity)
  const wanted: { base: BaseState; cost: number }[] = []
  for (const base of state.bases) {
    const record = data.bases[base.id]
    if (base.side === 'japan' || !record?.airfield || portSeen(state, world, 'japan', base) === 'fleetBase' || foughtFor(base)) continue
    if (missions.some(mission => mission.kind === 'invade' && mission.base === base.id)) continue
    const defended = nearest(record.position, fleetBases)
    const reach = nearest(record.position, lairs)
    if (defended <= MUST_DEFEND_NMI && reach <= DRAW_OUT_REACH_NMI) wanted.push({ base, cost: defended + reach / 2 })
  }
  wanted.sort((a, b) => a.cost - b.cost || a.base.id.localeCompare(b.base.id))
  for (const { base } of wanted.slice(0, 6)) {
    const to = nameOf(world, base.id)
    const need = Math.max(FEWEST_MEN, Math.ceil(believedStrength(state, world, 'japan', base.id) * MEN_FOR_EACH))
    if (!launch(state, world, 'japan', base, need, 'invade', true)) continue
    carrierForce(state, world, 'japan', base, `${to} carrier striking force`, `to bring the enemy's carriers to battle off ${to}`, { stay: DRAW_OUT_STAY_SECONDS, on: landingDue(state, world, 'japan', base) - SECONDS_PER_DAY, gather: CARRIERS_FROM_NMI })
    const known = nextRandom(state.random, state.seed, 'signals') < (state.time >= WARNING_FROM ? WARNING_CHANCE : WARNING_CHANCE_BEFORE)
    state.drawOut = { base: base.id, time: state.time, known }
    if (known) tell(state, { side: 'allies', kind: 'signalsIntelligence', baseId: base.id, position: { ...data.bases[base.id]!.position }, detail: `Signals intelligence: Japan is mounting an operation against ${to}, with its carriers.` })
    return
  }
}

/** What a contact is thought to be worth in a fight. */
export function threat(contact: Contact): number {
  let worth = 0
  for (const [type, count] of Object.entries(contact.estimate.types ?? {})) worth += WARSHIP_VALUE[type as ShipType] * count
  return worth
}

/** Whether a contact is thought to be submarines and nothing else: not what the staff sends gunships after. */
export function onlySubmarines(contact: Contact): boolean {
  const types = Object.entries(contact.estimate.types ?? {}).filter(([, count]) => count > 0)
  return types.length > 0 && types.every(([type]) => type === 'submarine')
}

/** Whether a contact is thought to hold a battleship, a battlecruiser or a carrier. */
export function holdsCapitalShip(contact: Contact): boolean {
  return Object.entries(contact.estimate.types ?? {}).some(([type, count]) => count > 0 && (HEAVY.has(type as ShipType) || CARRIERS.has(type as ShipType)))
}

/** What an oiler sent to a force is called, by which the staff knows of her loss. */
const oilerFor = (taskForce: TaskForce): string => `Oiler for ${taskForce.name}`.slice(0, 80)

/**
 * An oiler or a tanker, loaded, for each of a side's forces that has stopped for want of fuel, or been left to wait
 * for oil, and has none coming. A force with an oiler of its own fuels itself from her (`logistics/atSea.ts`).
 * None goes to a submarine, nor into waters the enemy's ports or aircraft command, nor soon after the one before was
 * sunk; and none goes far from her side's bases without an escort.
 */
function rescue(state: SimState, world: World, side: Side): void {
  const data = world.data
  const coming = new Set(state.taskForces.flatMap(taskForce => (taskForce.mission?.kind === 'fuel' ? [taskForce.mission.taskForceId] : [])))
  let hostile: Position[] | undefined
  for (const stranded of state.taskForces) {
    if (stranded.side !== side || !(stranded.outOfFuel || stranded.awaitingOil) || coming.has(stranded.id) || stranded.rendezvous || oilerOf(state, data, stranded)) continue
    if (stranded.submerged !== undefined) continue
    hostile ??= [...airfields(state, world, side), ...state.bases.flatMap(base => { const record = data.bases[base.id]; return base.side !== side && record && portSeen(state, world, side, base) !== 'anchorage' ? [record.position] : [] })]
    if (hostile.some(at => distanceNmi(at, stranded.position) <= ENEMY_WATERS_NMI)) continue
    const name = oilerFor(stranded)
    if (state.messages.some(message => message.side === side && message.kind === 'shipSunk' && message.taskForceName === name && state.time - message.time < AFTER_A_LOSS_SECONDS)) continue
    const near = basesNear(state, world, side, stranded.position)
    for (const { base } of near) {
      if (base.oilTons < 3000) continue
      const fit = sparing(fitShips(state, data, base.id, side))
      const oiler = take(fit, 'oiler', 1)
      const tanker = Object.entries(base.shipping).find(([classId, count]) => count > 0 && data.classes[classId]?.type === 'oiler')
      if (oiler.length === 0 && !tanker) continue
      // Not by a way under the enemy's airfields; and with an escort far out, or where there is much to fear.
      const from = data.bases[base.id]?.position
      const way = from && safestWay(state, world, side, from, stranded.position, true, 0)
      if (!way || way.refused) continue
      const far = (near[0]?.nmi ?? Infinity) > OWN_WATERS_NMI || way.peak >= ESCORTED_AT
      const escorts = far ? [...take(fit, 'escort', OILER_ESCORTS), ...take(fit, 'destroyer', OILER_ESCORTS)].slice(0, OILER_ESCORTS) : []
      if (far && escorts.length === 0) continue
      const force = formTaskForce(state, world, side, base.id, [...oiler, ...escorts], name, { oilTons: 1e9, ...(oiler.length === 0 && tanker && { merchants: { [tanker[0]]: 1 } }) })
      if (typeof force === 'string') continue
      order(state, world, force, { kind: 'fuel', taskForceId: stranded.id, home: base.id, since: state.time }, `The staff has sent an oiler from ${nameOf(world, base.id)} to ${stranded.name}, which is out of fuel.`)
      sail(state, world, force, stranded.position, base.id, WITH_OILER_KNOTS)
      break
    }
  }
}

/**
 * The port a force with nothing to do comes in to: the nearest with oil enough that is out of reach of the enemy's
 * aircraft and fleet, or that its side's own aircraft hold; the nearest with the oil where none is; and failing that
 * the nearest port.
 */
export function comingInTo(state: SimState, world: World, side: Side, at: Position): string | undefined {
  const ports = portsNear(state, world, side, at)
  const oiled = ports.filter(port => port.base.oilTons >= STATION_OIL_TONS)
  const clear = outOfReach(state, world, side)
  const safe = (port: BaseState): boolean => {
    const there = (world.data.bases[port.id] as Base).position
    return clear(there) || heldFromTheAir(state, world, side, there)
  }
  return (oiled.find(port => safe(port.base)) ?? oiled[0] ?? ports[0])?.base.id
}

/** Whether a base has a field to build soon, or is a place its side made a port of or is soon to, and has too few men for it: nobody mends a field or holds a harbour with none. */
function wantsBuilders(state: SimState, world: World, base: BaseState): boolean {
  const record = world.data.bases[base.id]
  const work = record && nextFieldWork(record, base, state.time)
  const soon = state.time + BUILDERS_AHEAD_SECONDS
  const port = record?.ports !== undefined && recordNow(record, base, soon) !== record
  return (port || (work !== undefined && work <= soon)) && !foughtFor(base) && menOf(base.garrison) < BUILDERS
}

/** The men the staff leaves at a base: some at a port or a place that is to be one, none at any other anchorage, but always those building a field there or due to begin, and those hunting the enemy inland. `fight`: for this one of the side's own, being fought for. */
export function keptAt(state: SimState, world: World, base: BaseState, fight?: string): number {
  const record = world.data.bases[base.id]
  const men = menOf(base.garrison)
  const work = record && nextFieldWork(record, base, state.time)
  const building = work !== undefined && work <= state.time + BUILDERS_AHEAD_SECONDS ? Math.min(BUILDERS, men) : 0
  // And those hunting a beaten garrison in the hills behind it, as many as an attack on it wants.
  const hunting = base.ashore ? Math.min(men, Math.ceil((facing(state, world, base.side, base) * MEN_FOR_EACH_OVERDUE * men) / Math.max(1, strengthOf(world.data, base.garrison)))) : 0
  // Where the enemy landed lately, enough to hold it if he came again with all he has in reach: all of them while that is a
  // great deal, and no more than elsewhere once he has nothing left to come with.
  const holding = lately(state, base.landedOn) ? Math.min(men, couldBringBack(state, world, base.side, base) / MEN_FOR_EACH_OVERDUE) : 0
  return Math.max(building, hunting, holding, Math.min(men, guardOf(state, world, base, fight)), portNow(world.data, base, state.time) === 'anchorage' && !(record && nextPort(record, base, state.time)) ? 0 : Math.min(KEEP_MEN, men * KEEP_SHARE))
}

/** The men a base can give up and still be held. */
export function spareMen(state: SimState, world: World, base: BaseState, fight?: string): number {
  return Math.floor(menOf(base.garrison) - keptAt(state, world, base, fight))
}

/**
 * Whether the enemy comes by sea to take the side's bases near a place: he has landed on one of them, or has one he took, within
 * a convoy's reach of it. Japan had 43 men in all the Gilberts until the raid on Makin of August 1942, and 1,500 there and
 * companies on Nauru and Ocean Island within the month (`doc/verification.md`, "Islands that change hands").
 */
export function comesBySea(state: SimState, world: World, side: Side, at: Position): boolean {
  return state.bases.some(base => {
    if (base.lostAt?.[side] === undefined && !(base.side === side && base.landedOn !== undefined)) return false
    const there = world.data.bases[base.id]?.position
    return there !== undefined && distanceNmi(there, at) <= BACK_REACH_NMI
  })
}

/** What each base is to be held with, while the staff has the hour in hand: asked for many times over as it looks for men. Never saved. */
const guards = new WeakMap<SimState, { time: SimTime; men: Map<string, number> }>()

/**
 * The men a place won from the enemy is held with against his coming back (`menToHold`), once he has shown that he comes. A
 * fight for one of the side's bases may have half of them, but not from a place itself taken lately, nor from one so near the fight that
 * he could as well land there next: the last 2,053 men left Guadalcanal, and 136 aircraft, for Tulagi across the water. A counter-landing has none of them: the garrisons
 * sent to the Solomons had gone on from there to Guadalcanal, 28,000 men at once.
 */
export function guardOf(state: SimState, world: World, base: BaseState, fight?: string): number {
  if (base.lostAt?.[base.side === 'japan' ? 'allies' : 'japan'] === undefined) return 0
  let known = guards.get(state)
  if (known?.time !== state.time) guards.set(state, (known = { time: state.time, men: new Map() }))
  const key = `${base.side} ${base.id}`
  let men = known.men.get(key)
  if (men === undefined) {
    const at = world.data.bases[base.id]?.position
    known.men.set(key, (men = at && comesBySea(state, world, base.side, at) ? menToHold(state, world, base.side, base) : 0))
  }
  const [here, there] = [world.data.bases[base.id]?.position, fight === undefined ? undefined : world.data.bases[fight]?.position]
  return here && there && !lately(state, base.taken) && distanceNmi(here, there) > NEXT_ISLAND_NMI ? men * GUARD_SHARE_IN_A_FIGHT : men
}

/** The men a side's base is short of to hold it, less those on their way: a garrison is sent (`GARRISON_FEWEST` at the least). */
function shortOfGuard(state: SimState, world: World, base: BaseState): number {
  if (foughtFor(base)) return 0
  const coming = state.taskForces.reduce((sum, each) => sum + (each.side === base.side && (each.mission?.kind === 'reinforce' || each.mission?.kind === 'invade') && each.mission.base === base.id ? menOf(each.cargo?.troops ?? []) : 0), 0)
  return guardOf(state, world, base) - menOf(base.garrison) - coming
}

/** The places won that are the most in want of a garrison, the barest first. */
function thinnest(state: SimState, world: World, side: Side): { base: BaseState; short: number }[] {
  return state.bases.flatMap(base => {
    const short = base.side === side ? shortOfGuard(state, world, base) : 0
    return short >= GARRISON_FEWEST ? [{ base, short, share: menOf(base.garrison) / (menOf(base.garrison) + short) }] : []
  }).sort((a, b) => a.share - b.share || b.short - a.short || a.base.id.localeCompare(b.base.id)).slice(0, GARRISONS_TRIED)
}

/** A base's troopships, the largest first; `assault`: only those that could go to an enemy's beach (`expedition`). */
function troopshipsAt(world: World, base: BaseState, assault = false): { classId: string; count: number; troops: number }[] {
  return Object.entries(base.shipping)
    .map(([classId, count]) => ({ classId, count, troops: carries(world.data.classes[classId] as NonNullable<ReturnType<typeof classOf>>).troops }))
    .filter(each => each.troops > 0 && each.count > 0 && !(assault && world.data.classes[each.classId]?.type === 'cargoShip'))
    .sort((a, b) => b.troops - a.troops)
}

/** The men they have room for. */
const liftOf = (world: World, base: BaseState, assault = false): number => troopshipsAt(world, base, assault).reduce((sum, each) => sum + each.count * each.troops, 0)

/** Whether a base has not the troopships to send a relief of so many, or a convoy of it worth sending. */
const lacksLift = (world: World, base: BaseState, men: number): boolean => liftOf(world, base) < Math.min(men, FERRY_FOR_MEN)

/** The bases the men a side's bases are waiting for would come from, and how many from each: those of a base supplied by night first, then of any other relief or party of builders. */
function reliefsFrom(state: SimState, world: World, side: Side): Map<BaseState, number> {
  const from = new Map<BaseState, number>()
  const wants = (base: BaseState, men: number): void => {
    from.set(base, Math.max(from.get(base) ?? 0, men))
  }
  for (const contest of state.contests) {
    const at = contest.side === side && contest.runs && contest.staging !== undefined ? world.data.bases[contest.staging]?.position : undefined
    const near = at && basesNear(state, world, side, at).find(({ base, nmi }) => nmi <= STAGING_REACH_NMI && base.id !== contest.staging && !foughtFor(base) && spareMen(state, world, base, contest.base) >= FERRY_FOR_MEN)
    if (near) wants(near.base, spareMen(state, world, near.base, contest.base))
  }
  for (const target of state.bases) {
    const fought = foughtFor(target)
    const at = target.side === side && (fought || wantsBuilders(state, world, target)) ? world.data.bases[target.id]?.position : undefined
    if (!at) continue
    const men = fought ? Math.max(BUILDERS, Math.round(menOf(target.ashore?.troops ?? []) * 0.5)) : BUILDERS
    const near = basesNear(state, world, side, at).find(({ base, nmi }) => nmi <= STAGING_REACH_NMI && base !== target && !keepsItsMen(state, base, 'reinforce') && spareMen(state, world, base, fought ? target.id : undefined) >= men)
    if (near) wants(near.base, men)
  }
  return from
}

/** The escort empty troopships have from a port: such as would go with men, but fewer, and none that carriers there want. */
function ferryEscort(state: SimState, world: World, side: Side, from: BaseState, to: BaseState): { ships: ShipState[]; loading: Loading } {
  const [at, there] = [world.data.bases[from.id]?.position, world.data.bases[to.id]?.position]
  const fit = sparing(fitShips(state, world.data, from.id, side))
  const escorts = take(fit, 'escort', FERRY_ESCORTS)
  return outfit(world, from, fit, [...escorts, ...take(fit, 'destroyer', FERRY_ESCORTS - escorts.length)], at && there ? distanceNmi(at, there) : 0)
}

/**
 * Whether empty troopships could go from one base of the side's to another with the escort there is for them: only where nothing it
 * could not meet is thought able to meet them. Ships that lie where his aircraft come by day are in no less danger from them there than at sea.
 */
function ferryGoes(state: SimState, world: World, side: Side, from: BaseState, to: BaseState): boolean {
  const [at, there] = [world.data.bases[from.id]?.position, world.data.bases[to.id]?.position]
  if (!at || !there) return false
  const weighing = weighPassage(state, world, side, at, there, addTypes({ transport: 1 }, typesOfShips(world, ferryEscort(state, world, side, from, to).ships)), FERRY_KNOTS, 'medium')
  return weighing.go || (!weighing.wantsShips && underHisAir(state, world, side, at) && !underHisAir(state, world, side, there))
}

/** The room for men in empty troopships on their way to each of a side's bases already. */
function roomBound(state: SimState, world: World, side: Side): Map<string, number> {
  const bound = new Map<string, number>()
  for (const { side: whose, mission, name, shipIds } of state.taskForces) {
    if (whose !== side || mission?.kind !== 'retire' || !name.startsWith('Transports for')) continue
    bound.set(mission.base, (bound.get(mission.base) ?? 0) + shipIds.reduce((sum, id) => sum + (isUnnamed(id) ? carries(world.data.classes[unnamedClass(id)] as NonNullable<ReturnType<typeof classOf>>).troops : 0), 0))
  }
  return bound
}

/** Sends empty troopships of a class from one base of the side's to another, if they may go. */
function ferry(state: SimState, world: World, side: Side, from: BaseState, to: BaseState, classId: string, ships: number): boolean {
  const at = world.data.bases[to.id]?.position
  if (!at || !ferryGoes(state, world, side, from, to)) return false
  const escorts = ferryEscort(state, world, side, from, to)
  const force = formTaskForce(state, world, side, from.id, escorts.ships, `Transports for ${nameOf(world, to.id)}`, { ...escorts.loading, merchants: { ...escorts.loading.merchants, [classId]: ships } })
  if (typeof force === 'string') return false
  force.mission = { kind: 'retire', base: to.id }
  staffTakes(state, force)
  return sail(state, world, force, at, from.id, FERRY_KNOTS)
}

/** The men a base has room for in ships that carry them between ports and can't land them. */
export const cargoRoom = (world: World, base: BaseState): number => troopshipsAt(world, base).reduce((sum, each) => sum + (world.data.classes[each.classId]?.type === 'cargoShip' ? each.count * each.troops : 0), 0)

/** Sends such ships, empty, for so many men at a base, from the nearest that has any. Returns whether some are on their way there. */
export function ferryCargoShips(state: SimState, world: World, side: Side, to: BaseState, men: number): boolean {
  const at = world.data.bases[to.id]?.position
  if (!at || (roomBound(state, world, side).get(to.id) ?? 0) >= FERRY_FOR_MEN) return at !== undefined
  for (const { base: from } of basesNear(state, world, side, at)) {
    const best = from === to ? undefined : troopshipsAt(world, from).find(each => world.data.classes[each.classId]?.type === 'cargoShip')
    if (best && best.count * best.troops >= FERRY_FOR_MEN && ferry(state, world, side, from, to, best.classId, Math.min(best.count, Math.ceil(men / best.troops)))) return true
  }
  return false
}

/** Whether a base's troopships are wanted for a relief that has too few, there or at a base they could be sent to: a planned move leaves them for it. */
export function keptForReliefs(state: SimState, world: World, side: Side): (base: BaseState) => boolean {
  const lacking = [...reliefsFrom(state, world, side)].filter(([base, men]) => lacksLift(world, base, men)).map(([base]) => base)
  const known = new Map<BaseState, boolean>()
  return base => {
    let kept = known.get(base)
    if (kept === undefined) known.set(base, (kept = liftOf(world, base) > 0 && lacking.some(each => each === base || ferryGoes(state, world, side, base, each))))
    return kept
  }
}

/**
 * Troopships for the bases a landing would be staged from that have men to spare and none to carry them: those
 * near what the side means to take, the longest due first, from the nearest bases with ships that are not staging bases
 * wanting their own. Bases that have each too few for their own men give them up to one that comes before them.
 */
function ferryLift(state: SimState, world: World, side: Side): void {
  const data = world.data
  // The staging bases, and the most men each has to send, and for a landing: first where men are wanted for a base in need of them, last where a formation is due to leave.
  const staging = new Map([...reliefsFrom(state, world, side)].map(([base, men]) => [base, { men, assault: false }]))
  const waiting = [...staging].some(([base, { men }]) => lacksLift(world, base, men))
  const wants = (base: BaseState, men: number, assault: boolean): void => {
    const already = staging.get(base)
    staging.set(base, { men: Math.max(already?.men ?? 0, men), assault: assault || already?.assault === true })
  }
  // Then where a formation is that the side's own plan has for a landing, however far.
  for (const { base: target } of aims(state, world, side)) {
    const planned = plannedFor(state, world, side, target.id)
    if (planned.size === 0) continue
    for (const base of state.bases) {
      if (base.side !== side || keepsItsMen(state, base, 'invade')) continue
      const men = menOf(base.garrison.filter(each => planned.has(each.unitId)))
      if (men > 0) wants(base, men, true)
    }
  }
  for (const { base: target } of aims(state, world, side)) {
    const at = data.bases[target.id]?.position
    if (!at) continue
    for (const { base, nmi } of basesNear(state, world, side, at)) {
      if (nmi > STAGING_REACH_NMI) break
      const spare = spareMen(state, world, base)
      if (spare >= FERRY_FOR_MEN) wants(base, spare, true)
    }
  }
  for (const base of state.bases) {
    const men = base.side === side && !waiting && !keepsItsMen(state, base, 'invade') ? dueToLeave(state, world, base) : 0
    if (men > 0) wants(base, men, false)
  }
  const bound = roomBound(state, world, side)
  const order = [...staging.keys()]
  const given = new Set<BaseState>()
  let sent = 0
  for (const [index, base] of order.entries()) {
    const { men, assault } = staging.get(base) as { men: number; assault: boolean }
    const record = data.bases[base.id]
    let lacking = Math.min(men, FERRY_MOST_MEN) - liftOf(world, base, assault) - (bound.get(base.id) ?? 0)
    if (!record || given.has(base)) continue
    for (const { base: from } of lacking > 0 ? basesNear(state, world, side, record.position) : []) {
      if (sent >= FERRIES_A_DAY) return
      if (lacking <= 0) break
      const best = from === base ? undefined : troopshipsAt(world, from, assault)[0]
      if (!best) continue
      // One that is a staging base too gives up what its own men don't want; or, if it has too few for them and comes after, all it has.
      const own = staging.get(from)
      const over = Math.floor((liftOf(world, from, own?.assault) - (own?.men ?? 0)) / best.troops)
      const able = over > 0 ? Math.min(best.count, over) : liftOf(world, from, own?.assault) < (own?.men ?? 0) && order.indexOf(from) > index ? best.count : 0
      if (able === 0) continue
      const ships = Math.min(able, Math.ceil(lacking / best.troops))
      if (!ferry(state, world, side, from, base, best.classId, ships)) continue
      sent++
      given.add(from)
      lacking -= ships * best.troops
    }
  }
  // Last, for garrisons: they go in to a port, and any ship that carries men between ports does. The first of them whose men have none.
  for (const { base: target, short } of thinnest(state, world, side)) {
    const at = data.bases[target.id]?.position as Position
    const home = basesNear(state, world, side, at).find(({ base, nmi }) => nmi <= STAGING_REACH_NMI && base !== target && !keepsItsMen(state, base, 'reinforce') && spareMen(state, world, base) >= GARRISON_FEWEST)?.base
    const position = home && data.bases[home.id]?.position
    if (!home || !position) continue
    const lacking = Math.min(short, spareMen(state, world, home)) - liftOf(world, home) - (bound.get(home.id) ?? 0)
    if (lacking < GARRISON_FEWEST) continue
    for (const { base: from } of basesNear(state, world, side, position)) {
      const best = from === home || given.has(from) || staging.has(from) ? undefined : troopshipsAt(world, from).find(each => data.classes[each.classId]?.type === 'cargoShip')
      if (best && ferry(state, world, side, from, home, best.classId, Math.min(best.count, Math.ceil(lacking / best.troops)))) return
    }
  }
}

/** The most men he is believed to have put ashore on one of the side's bases within a convoy's reach of a place: what he has done there he could do again. */
function hasBrought(state: SimState, world: World, side: Side, target: BaseState): number {
  const at = world.data.bases[target.id]?.position
  let most = 0
  for (const base of at ? state.bases : []) {
    const lost = base.lostAt?.[side]
    // What holds a place he took long ago is what he has gathered there since.
    if (lost === undefined || !lately(state, lost) || base.side === side || distanceNmi(world.data.bases[base.id]?.position ?? { lat: 90, lon: 0 }, at as Position) > BACK_REACH_NMI) continue
    most = Math.max(most, believedGarrison(state, world, side, base.id).men)
  }
  return most
}

/**
 * The men to have ashore on a base taken so as to hold it against what the enemy could bring back within a week, by
 * where his men are believed to be: those the strongest of his bases near enough can spare, by convoy, but only by night
 * where the side's own aircraft that can sink ships reach the place. As many as his staff would want the odds against,
 * by the side's own rule.
 */
export function menToHold(state: SimState, world: World, side: Side, target: BaseState): number {
  return Math.ceil(Math.min(couldBringBack(state, world, side, target), Math.max(BACK_MOST_MEN, hasBrought(state, world, side, target))) / MEN_FOR_EACH_OVERDUE)
}

/** The men the strongest of the enemy's bases near enough to a base of the side's is believed able to spare to land on it. */
export function couldBringBack(state: SimState, world: World, side: Side, target: BaseState): number {
  const at = world.data.bases[target.id]?.position
  if (!at) return 0
  const reach = strikeAircraftNear(state, world, side, at) < HOLDS_THE_DAY ? BACK_REACH_NMI : BACK_BY_NIGHT_NMI
  let most = 0
  for (const base of state.bases) {
    const from = base.side !== side && base !== target ? world.data.bases[base.id]?.position : undefined
    if (from && distanceNmi(from, at) <= reach) most = Math.max(most, believedStrength(state, world, side, base.id) * (1 - KEEP_SHARE))
  }
  return most
}

/** Sends the landing on a base that is due, if there are the men and the ships for it and it should go: whether it sailed. */
function landOn(state: SimState, world: World, side: Side, base: BaseState, due: SimTime, promised: Short['promised']): boolean {
  const odds = state.time > due + OVERDUE_SECONDS ? MEN_FOR_EACH_OVERDUE : MEN_FOR_EACH
  // Men already ashore there count, and are not reinforced when they are enough or are to be brought away.
  const there = base.ashore?.side === side ? strengthOf(world.data, base.ashore.troops) : 0
  const wanted = Math.ceil(believedStrength(state, world, side, base.id) * odds) - there
  if (there > 0 && (wanted <= 0 || base.ashore?.takeOff || beingTakenOff(state, side, base.id) || contestFor(state, side, base.id)?.runs)) return false
  const need = Math.max(FEWEST_MEN, wanted)
  // One going in by night counts among those on at once from its first run: until then it takes no ships from the rest,
  // and goes by day if it can.
  if (there === 0 && contestFor(state, side, base.id)?.lastRun !== undefined && landsByRun(state, world, side, base, need)) return false
  // Enough to hold it too, if they can be found before its day; from then on, enough to take it.
  const hold = there > 0 ? 0 : menToHold(state, world, side, base)
  const enough = Math.max(FEWEST_MEN, Math.ceil(believedStrength(state, world, side, base.id) * MEN_FOR_EACH_OVERDUE) - there)
  const short = { least: state.time >= due ? enough : need, enough, promised }
  // One the enemy took from the side longer ago than a counter-landing would be is taken back to be kept, or not at all.
  const lost = base.lostAt?.[side]
  const toKeep = there === 0 && lost !== undefined && !lately(state, lost)
  if ((hold > need && launch(state, world, side, base, hold, 'invade', false, { ...short, least: hold })) || ((hold <= need || (state.time >= due && !toKeep)) && launch(state, world, side, base, need, 'invade', false, short))) {
    delete contestFor(state, side, base.id)?.first
    return true
  }
  if (there === 0 && !landsByRun(state, world, side, base, need)) delete contestFor(state, side, base.id)?.first
  return false
}

/** Once an hour: the landings that waited in port for the dark sail, if they still should. */
export function hourOfWaitingLandings(state: SimState, world: World): void {
  for (const plan of [...state.plans]) {
    if (plan.sails === undefined || plan.sails > state.time) continue
    delete plan.sails
    const { side } = plan
    const out = state.taskForces.filter(each => each.side === side && each.mission?.kind === 'invade')
    if (plan.standing !== 'held' || plan.ruling || !staffRunsOperations(state, side) || out.length >= INVASIONS_AT_ONCE) continue
    const aim = aims(state, world, side).find(each => each.base.id === plan.base)
    if (aim && !marchingOn(state, side, aim.base)) landOn(state, world, side, aim.base, aim.due, [])
  }
}

/** Once a day: each side's staff, where it runs the fleet, decides what its ships are to do. */
export function dayOfTheatre(state: SimState, world: World): void {
  const data = world.data
  dayOfPlans(state)
  dayOfContests(state, world)
  for (const side of ['allies', 'japan'] as const) {
    if (staffRunsConvoys(state, side)) rescue(state, world, side)
    if (!staffRunsOperations(state, side)) {
      if (staffMovesTroops(state, side)) {
        dayOfOverland(state, world, side)
        dayOfMoves(state, world, side)
      }
      continue
    }
    ferryLift(state, world, side)
    const missions = state.taskForces.filter(taskForce => taskForce.side === side && taskForce.mission).map(taskForce => taskForce.mission as Mission)

    // Forces lying stopped at sea with nothing to do come in: the other side's as the war opens, the player's that were handed over.
    for (const taskForce of state.taskForces) {
      if (taskForce.side !== side || taskForce.mission || taskForce.convoy || taskForce.patrol || taskForce.landing || taskForce.submerged !== undefined || taskForce.route.length > 0 || taskForce.rendezvous || taskForce.awaitingOil || taskForce.disabled) continue
      if (side === state.human && !taskForce.staff) continue
      // On the war's first day a force with oil for others is left to be met (`hourOfStaffFuel`).
      if (state.time === state.startTime && taskForce.cargo?.oilTons) continue
      const port = comingInTo(state, world, side, taskForce.position)
      if (port === undefined) continue
      taskForce.mission = { kind: 'retire', base: port }
      staffTakes(state, taskForce)
      taskForce.route = []
    }

    // By road first: what it does takes no ships, and no landing is made where an army is marching.
    if (staffMovesTroops(state, side)) dayOfOverland(state, world, side)
    dayOfRuns(state, world, side)

    // A base with the enemy ashore is sent men: by transport, where they don't go in by night (`runs.ts`).
    for (const base of state.bases) {
      if (base.side !== side || !base.ashore || !foughtFor(base) || contestFor(state, side, base.id)?.runs || missions.some(mission => mission.kind === 'reinforce' && mission.base === base.id) || boundByRoad(state, side, base.id).length > 0) continue
      launch(state, world, side, base, Math.max(500, Math.round(menOf(base.ashore.troops) * 0.5)), 'reinforce')
    }

    // Landings on the bases that are due.
    let landings = missions.filter(mission => mission.kind === 'invade').length + state.contests.filter(contest => contest.side === side && contest.first !== undefined && contest.lastRun !== undefined).length
    let begun = 0
    const promised: Short['promised'] = []
    for (const { base, due } of aims(state, world, side)) {
      if (landings >= INVASIONS_AT_ONCE || begun >= INVASIONS_A_DAY) break
      if (missions.some(mission => mission.kind === 'invade' && mission.base === base.id) || marchingOn(state, side, base)) continue
      if (landOn(state, world, side, base, due, promised)) {
        landings++
        begun++
      }
    }

    if (staffMovesTroops(state, side)) dayOfMoves(state, world, side)

    // A force for each sighted enemy that a port nearby can beat.
    let sorties = 0
    const chased = new Set(missions.flatMap(mission => (mission.kind === 'intercept' ? [mission.contactId] : [])))
    for (const contact of state.contacts) {
      if (sorties >= INTERCEPTS_A_DAY) break
      if (contact.side !== side || contact.level === 'detected' || state.time - contact.lastSeen > INTERCEPT_FRESH_SECONDS || chased.has(contact.id) || onlySubmarines(contact)) continue
      // One making for a base of the side's is met there (`contest.ts`).
      if (boundFor(state, world, contact)) continue
      const worth = threat(contact)
      if (worth <= 0) continue
      for (const { base, nmi } of basesNear(state, world, side, contact.position)) {
        if (nmi > INTERCEPT_FROM_NMI) break
        const fit = fitShips(state, data, base.id, side)
          .filter(each => GUNSHIPS.has(each.type) && rangeNmi(classOf(data, each.ship.id) as NonNullable<ReturnType<typeof classOf>>, each.ship.fuelTons, 14) >= nmi * OUT_AND_BACK)
        const ships = strikingForce(fit, worth * INTERCEPT_ODDS, holdsCapitalShip(contact))
        if (ships.length === 0) continue
        // Weighed as any sortie is: out to where it would be met by then, and back.
        const at = runOn(contact, state.time, (nmi / INTERCEPT_KNOTS) * 3600)
        const arrive = state.time + (nmi / INTERCEPT_KNOTS) * 3600
        if (!weigh(state, world, { side, at, from: data.bases[base.id]?.position ?? at, arrive, leave: arrive, ships: typesOfShips(world, ships), speedKnots: INTERCEPT_KNOTS, risk: riskOrderFor(state, side, 'striking') }).go) continue
        const force = formTaskForce(state, world, side, base.id, ships, `${nameOf(world, base.id)} striking force`)
        if (typeof force === 'string') continue
        order(state, world, force, { kind: 'intercept', contactId: contact.id, home: base.id }, `The staff has sent a force from ${nameOf(world, base.id)} after contact ${contact.id}.`)
        if (sail(state, world, force, runOn(contact, state.time, 3600), base.id, INTERCEPT_KNOTS)) sorties++
        break
      }
    }

    // A base with a field to build soon and too few men to build it is sent builders: one such party a day.
    // They have three weeks' notice, so they go with what ships the day's landings and sorties leave.
    for (const base of state.bases) {
      if (base.side !== side || !wantsBuilders(state, world, base) || missions.some(mission => mission.kind === 'reinforce' && mission.base === base.id)) continue
      if (launch(state, world, side, base, BUILDERS, 'reinforce')) break
    }

    // And a place won from him that he may come back to, a garrison: the one most in want of it first, one a day.
    for (const { base, short } of thinnest(state, world, side)) if (launch(state, world, side, base, Math.ceil(short), 'reinforce')) break

    // With what ships that leaves, men from the rear to where the landings to come would be staged from.
    if (staffMovesTroops(state, side)) dayOfReserves(state, world, side)

    dayOfStations(state, world, side)
    dayOfHeavies(state, world, side)
    dayOfScreens(state, world, side)
    dayOfOilers(state, world, side)
    dayOfPickets(state, world, side)

    // An operation to bring the American carriers out, when Japan has the carriers for one.
    if (side === 'japan') drawOut(state, world, missions)

    // The carriers: after the enemy's, against his landings, and forward to the front.
    dayOfCarriers(state, world, side)

    // A carrier raid now and then, on the nearest of the enemy's airfields, or the Panama Canal's locks; before others, one
    // that keeps the fleet out of a stocked fleet base of ours. His fleet in harbour comes first, whatever other carriers are out.
    if (state.time - state.lastRaid[side] >= RAID_EVERY_SECONDS && !raidIsOut(state, side) && !raidHarbour(state, world, side) && !missions.some(mission => mission.kind === 'raid')) {
      let best: { base: BaseState; weighed: number; reach: number; denies: boolean } | undefined
      const deniers = denying(state, world, side)
      for (const base of state.bases) {
        const record = data.bases[base.id]
        // Nothing is sent to strike a place where nothing is believed to be.
        if (base.side === side || !record?.airfield || raidWorth(state, world, side, base) <= 0) continue
        const reach = record.canal ? CANAL_RAID_REACH_NMI : RAID_REACH_NMI
        // From the nearest base its carriers could stand off from it towards: one of ours may lie next door to a field that has been passed by.
        const port = basesNear(state, world, side, record.position).find(each => each.nmi >= RAID_STANDOFF_NMI * 1.5)
        const denies = deniers.has(base.id)
        const weighed = port && port.nmi / (record.canal ? CANAL_RAID_WORTH : 1)
        if (port && weighed !== undefined && port.nmi <= reach && (!best || (denies === best.denies ? weighed < best.weighed : denies))) best = { base, weighed, reach, denies }
      }
      if (best && raid(state, world, side, best.base, best.reach)) state.lastRaid[side] = state.time
    }
  }
}

/**
 * A carrier force strikes the base it stands off, once a day by daylight. What its carriers hold armed for ships that may
 * be reported goes too (`planStrike` takes it): near an enemy field that is every bomber they have.
 */
export function strike(state: SimState, world: World, taskForce: TaskForce, baseId: string, nmi: number, what: BaseTarget): void {
  for (const id of taskForce.shipIds) {
    const parts: FlightPart[] = []
    let strikers = 0
    const held = state.flights.filter(flight => isHeld(flight) && 'shipId' in flight.home && flight.home.shipId === id).flatMap(flight => flight.parts)
    for (const squadron of state.squadrons) {
      if (!('shipId' in squadron.home) || squadron.home.shipId !== id) continue
      const aircraft = world.data.aircraft[squadron.aircraft]
      const ready = available(state, squadron) + held.reduce((sum, part) => sum + (part.squadronId === squadron.id ? part.count : 0), 0)
      if (!aircraft || ready <= 0 || aircraft.radiusNmi < nmi) continue
      if (aircraft.bombs || aircraft.torpedo) {
        if (aircraft.role === 'fighter') continue
        parts.push({ squadronId: squadron.id, count: ready })
        strikers += ready
      } else if (aircraft.role === 'fighter') parts.push({ squadronId: squadron.id, count: Math.floor(ready / 2) })
    }
    if (strikers >= 6) applyCommand(state, world, taskForce.side, { type: 'OrderBaseAttack', squadrons: parts.filter(part => part.count > 0), baseId, what }, 'staff')
  }
}

/** The staff keeps this much in hand on a passage: a force goes at a speed it can make the way at with this much more. */
const STAFF_FUEL_MARGIN = 1.15
/** Slower than this a force makes so little way it is better met with oil. */
const SLOWEST_USEFUL_KNOTS = 10

/**
 * Once an hour, the staff minds the fuel of the forces it runs that are under way (`doc/ai.md`, "Fuel"): the other
 * side's always, the player's that are left to it, and, where the player leaves "Fleet operations" to it, those the
 * war opened with at sea that the player has given no order. A force that can't make its way at its speed with a
 * margin is slowed to the fastest speed that does; one that can't make it at any useful speed is sent to meet an
 * oiler force or an oiler from a base, or failing both to the nearest base with oil.
 */
export function hourOfStaffFuel(state: SimState, world: World): void {
  const data = world.data
  const engaged = new Set(state.engagements.flatMap(engagement => engagement.taskForceIds))
  for (const taskForce of [...state.taskForces]) {
    if (taskForce.side === state.human && state.staff.operations && taskForce.opening && taskForce.submerged === undefined && !(taskForce.disabled && taskForce.disabled.choice === undefined && state.time < taskForce.disabled.deadline)) {
      staffTakes(state, taskForce)
      delete taskForce.opening
    }
    if (taskForce.side === state.human && !taskForce.staff) continue
    if (engaged.has(taskForce.id) || taskForce.outOfFuel || taskForce.awaitingOil || taskForce.convoy || taskForce.patrol || taskForce.submerged !== undefined || taskForce.tows || taskForce.dryShip || taskForce.slowedToFuel) continue
    const going = toGo(taskForce)
    if (!going || taskForce.speedKnots <= 0) continue
    const nmi = going.nmi * STAFF_FUEL_MARGIN
    if (canMake(state, data, taskForce, nmi, taskForce.speedKnots)) continue
    const fastest = fastestToMake(state, data, taskForce, nmi)
    if (taskForce.rendezvous) {
      if (fastest !== undefined) taskForce.speedKnots = Math.min(taskForce.speedKnots, fastest)
      continue
    }
    // An oiler force at sea within reach is met rather than the way crawled; one from a base only where it must be.
    const proposal = proposeOil(state, world, taskForce)
    const meet = proposal && (proposal.withId !== undefined || fastest === undefined || fastest < SLOWEST_USEFUL_KNOTS)
    if (proposal && meet) {
      const result = applyCommand(state, world, taskForce.side, { type: 'Rendezvous', taskForceId: taskForce.id, ...(proposal.withId !== undefined && { withId: proposal.withId }), ...(proposal.fromBase !== undefined && { fromBase: proposal.fromBase }), staff: true }, 'staff')
      if (result.ok) {
        // It goes to the meeting as fast as it can be sure of getting there.
        const meeting = (taskForce as TaskForce).rendezvous?.at
        const at = meeting ? fastestToMake(state, data, taskForce, distanceNmi(taskForce.position, meeting) * STAFF_FUEL_MARGIN) : undefined
        if (at !== undefined) taskForce.speedKnots = Math.min(taskForce.speedKnots, at)
        continue
      }
    }
    if (fastest !== undefined && fastest >= SLOWEST_USEFUL_KNOTS) {
      taskForce.speedKnots = Math.min(taskForce.speedKnots, fastest)
      continue
    }
    // No oiler to meet: the nearest base with oil it can reach, as slowly as it must.
    const port = nearestOilBase(state, world, taskForce.side, taskForce.position)
    if (!port || (taskForce.mission?.kind === 'retire' && taskForce.mission.base === port.baseId)) {
      if (fastest !== undefined) taskForce.speedKnots = Math.min(taskForce.speedKnots, fastest)
      continue
    }
    const knots = fastestToMake(state, data, taskForce, port.nmi * STAFF_FUEL_MARGIN)
    if (knots === undefined) {
      if (fastest !== undefined) taskForce.speedKnots = Math.min(taskForce.speedKnots, fastest)
      continue
    }
    taskForce.mission = { kind: 'retire', base: port.baseId }
    staffTakes(state, taskForce)
    taskForce.route = []
    if (sailShort(state, world, taskForce, world.data.bases[port.baseId]?.position ?? taskForce.position)) taskForce.speedKnots = knots
  }
}

/** The light a force's commander would have it arrive in: by night if he seeks night action, by day if he avoids it. */
export function wantedLight(state: SimState, world: World, taskForce: TaskForce): 'day' | 'night' | undefined {
  const night = doctrineOf(state, world, taskForce).night
  return night === 'seek' ? 'night' : night === 'avoid' ? 'day' : undefined
}

/**
 * The speed to steam the rest of the way at so as to arrive in the light wanted: the fastest, up to `full`, that does,
 * once within `TIMED_FROM_NMI`; `full` where none from it down to `TIMED_SLOWEST_KNOTS` does.
 */
export function timedSpeed(time: number, to: Position, nmi: number, full: number, want: Light['level']): number {
  if (nmi > TIMED_FROM_NMI || full <= TIMED_SLOWEST_KNOTS) return full
  for (let knots = full; knots >= TIMED_SLOWEST_KNOTS; knots--) {
    if (lightAt(time + Math.round((nmi / knots) * 3600), to).level === want) return knots
  }
  return full
}

/** Whether a force on its way in to a port of its side's that nobody fights for has the oil to get there, and on to the nearest with oil: it has no need of enough to go back. */
function makesPort(state: SimState, world: World, taskForce: TaskForce, baseId: string, short: (nmi: number) => boolean): boolean {
  const base = state.bases.find(each => each.id === baseId && each.side === taskForce.side && !foughtFor(each))
  const at = world.data.bases[baseId]?.position
  const oil = base && at && nearestOilBase(state, world, taskForce.side, at)
  return at !== undefined && oil !== undefined && !short(wayLeft(taskForce, at) + oil.nmi)
}

/** How far a force has still to steam along its route to a place. */
export function wayLeft(taskForce: TaskForce, to: Position): number {
  if (taskForce.route.length === 0) return distanceNmi(taskForce.position, to)
  let nmi = 0
  let from = taskForce.position
  for (const point of taskForce.route) {
    nmi += distanceNmi(from, point)
    from = point
  }
  return nmi + distanceNmi(from, to)
}

/** Whether a ship of a force has only just the fuel to go so far, with the margin its admiral keeps (`doc/admirals.md`). */
function shortFor(state: SimState, world: World, taskForce: TaskForce, index: ReadonlyMap<string, ShipState> = shipsById(state)): (nmi: number) => boolean {
  const margin = doctrineOf(state, world, taskForce).homeMargin
  return nmi => taskForce.shipIds.some(id => {
    const ship = index.get(id)
    const shipClass = classOf(world.data, id)
    return ship !== undefined && shipClass !== undefined && rangeNmi(shipClass, ship.fuelTons, 12) < nmi * margin
  })
}

/** Gets a force under way to a place: the safest way where its mission wants that, `spare` more miles of oil allowed for. False without a way there. */
function getUnderWay(state: SimState, world: World, taskForce: TaskForce, to: Position, ceiling: number, low: boolean, spare: number): boolean {
  let nmi = distanceNmi(taskForce.position, to)
  // The safest way, if the oil will take it there and it has no ship in tow.
  const tow = taskForce.tows?.find(each => each.disabled)
  const way = GOES_SAFELY.has(taskForce.mission?.kind ?? '') && !tow && !low ? safestWay(state, world, taskForce.side, taskForce.position, to) : undefined
  if (way && fastestToMake(state, world.data, taskForce, way.nmi * STAFF_FUEL_MARGIN) !== undefined) {
    nmi = way.nmi
    taskForce.route = way.route.map(point => ({ ...point }))
  } else if (!sailShort(state, world, taskForce, to)) return false
  taskForce.speedKnots = tow ? tow.speedKnots : cruise(state, world, taskForce, (nmi + spare) * 1.15, ceiling)
  return true
}

/** The speed forces go home at, oil allowing. */
const HOME_KNOTS = 16

/** A force told to go back to a port sails for it at once: one off it already goes in on the hour (`hourOfMissions`). */
export function sailHome(state: SimState, world: World, taskForce: TaskForce, port: string): void {
  const at = world.data.bases[port]?.position
  if (!at) return
  const nmi = distanceNmi(taskForce.position, at)
  if (nmi <= ALONGSIDE_NMI) return
  getUnderWay(state, world, taskForce, at, HOME_KNOTS, !taskForce.cargo?.oilTons && shortFor(state, world, taskForce)(nmi), 0)
}

/** Once an hour: every task force with a mission gets on with it. */
export function hourOfMissions(state: SimState, world: World): void {
  const data = world.data
  const index = shipsById(state)
  const engaged = new Set(state.engagements.flatMap(engagement => engagement.taskForceIds))
  for (const taskForce of [...state.taskForces]) {
    const mission = taskForce.mission
    // One lying by a disabled ship waits by her, until she is in tow (`combat/disabled.ts`).
    if (!mission || taskForce.outOfFuel || (taskForce.disabled && taskForce.disabled.choice !== 'tow')) continue
    const side = taskForce.side
    // One going home goes on home till a shot is fired.
    if (engaged.has(taskForce.id) && (mission.kind !== 'retire' || inBattle(state, taskForce.id))) {
      // In action its ships are fought, not sailed; but a landing force that has reached its beach lands under fire.
      const at = mission.kind === 'invade' || mission.kind === 'reinforce' ? data.bases[mission.base]?.position : undefined
      if ((mission.kind === 'invade' || mission.kind === 'reinforce') && at && !taskForce.landing && distanceNmi(taskForce.position, at) <= OFF_BASE_NMI && state.bases.some(base => base.id === mission.base && (mission.kind === 'invade' ? base.side !== side : base.side === side && base.ashore))) orderLanding(state, world, taskForce, mission.base)
      continue
    }
    const goHome = (home: string): void => {
      const held = state.bases.some(base => base.id === home && base.side === side)
      const port = held ? home : portsNear(state, world, side, taskForce.position)[0]?.base.id
      delete taskForce.landing
      if (port === undefined) delete taskForce.mission
      else {
        taskForce.mission = { kind: 'retire', base: port }
        taskForce.route = []
        sailHome(state, world, taskForce, port)
      }
    }
    if (mission.kind === 'leave') {
      // Out of the theatre by the chart's edge (`logistics/canal.ts`).
      if (!leaveIfThere(state, taskForce, mission.at, mission.by) && (taskForce.route.length === 0 || taskForce.speedKnots === 0) && !sailTo(world, taskForce, mission.at)) delete taskForce.mission
      continue
    }
    if (mission.kind === 'run') {
      hourOfRun(state, world, taskForce, mission)
      continue
    }
    const homeAt = data.bases[mission.kind === 'retire' ? mission.base : mission.home]?.position
    const toHome = homeAt ? distanceNmi(taskForce.position, homeAt) : 0
    // Time to turn back: a ship of it has only just the fuel to get home.
    const short = shortFor(state, world, taskForce, index)
    const low = !taskForce.cargo?.oilTons && short(toHome) && !(mission.kind === 'reinforce' && makesPort(state, world, taskForce, mission.base, short))
    // Within a day or two of the place, a run or a covering force is timed to arrive by night or by day, as its admiral inclines.
    const timeArrival = (to: Position, within: number, ceiling: number): void => {
      if (mission.kind !== 'cover' && mission.kind !== 'reinforce') return
      const want = wantedLight(state, world, taskForce)
      const nmi = wayLeft(taskForce, to) - within
      if (!want || nmi > TIMED_FROM_NMI || taskForce.route.length === 0 || taskForce.speedKnots <= 0) return
      const full = cruise(state, world, taskForce, (nmi + (homeAt ? distanceNmi(to, homeAt) : 0)) * 1.15, ceiling)
      taskForce.speedKnots = timedSpeed(state.time, to, nmi, full, want)
      mission.timed = want
    }
    const make = (to: Position, within: number, ceiling = 18): boolean => {
      if (distanceNmi(taskForce.position, to) <= within) return true
      if (taskForce.route.length > 0 && taskForce.speedKnots > 0) {
        timeArrival(to, within, ceiling)
        return false
      }
      if (getUnderWay(state, world, taskForce, to, ceiling, low, mission.kind === 'retire' || !homeAt ? 0 : distanceNmi(to, homeAt))) timeArrival(to, within, ceiling)
      else delete taskForce.mission
      return false
    }
    if (mission.kind === 'retire') {
      const base = state.bases.find(candidate => candidate.id === mission.base && candidate.side === side)
      const record = base && data.bases[base.id]
      if (!base || !record) goHome(mission.base)
      else if (make(record.position, ALONGSIDE_NMI, HOME_KNOTS)) enterPort(state, world, taskForce, base)
      continue
    }
    if (mission.kind === 'escort') {
      const other = state.taskForces.find(candidate => candidate.id === mission.taskForceId && candidate.side === side)
      // Its charge is gone, has landed its men and turned for home, or is too far for the oil left.
      if (!other || low || (other.mission?.kind !== 'invade' && other.mission?.kind !== 'reinforce' && !(other.mission && other.shipIds.some(id => CARRIERS.has(classOf(data, id)?.type as ShipType))))) goHome(mission.home)
      else if (distanceNmi(taskForce.position, other.position) <= ESCORT_JOINS_NMI && !cannotJoin(state, taskForce, other)) joinTaskForces(state, world, taskForce, other)
      else if (taskForce.route.length === 0 || state.time % 7200 === 0) {
        if (!sailTo(world, taskForce, other.position)) goHome(mission.home)
        else taskForce.speedKnots = cruise(state, world, taskForce, (distanceNmi(taskForce.position, other.position) + toHome) * 1.2, 24)
      }
      continue
    }
    if (mission.kind === 'picket') {
      const station = low ? undefined : picketStation(state, world, taskForce, mission)
      if (!station) goHome(mission.home)
      else if ('join' in station) taskForce.mission = { kind: 'escort', taskForceId: station.join.id, home: mission.home }
      else if (distanceNmi(taskForce.position, station.at) <= ON_STATION_NMI) keepWay(state, world, taskForce, station.at, station.facing, mission.home)
      else if (!sailTo(world, taskForce, station.at)) goHome(mission.home)
      else taskForce.speedKnots = cruise(state, world, taskForce, (distanceNmi(taskForce.position, station.at) + toHome) * 1.2, 24)
      continue
    }
    if (mission.kind === 'fuel') {
      const other = state.taskForces.find(candidate => candidate.id === mission.taskForceId && candidate.side === side)
      // Done when its ships (its tankers too) are fuelled, or it is under way again with the fuel to make port; given
      // up when she has no oil left to give, or has been out too long.
      const full = other?.shipIds.every(id => {
        const ship = index.get(id)
        const shipClass = classOf(data, id)
        return !ship || ship.sunk || !shipClass || ship.fuelTons >= shipClass.fuel.tons * RESCUE_FILL * 0.95
      })
      const port = other && nearestOilBase(state, world, side, other.position)
      const going = other && !other.outOfFuel && !other.awaitingOil && other.route.length > 0 && port !== undefined && canMake(state, data, other, port.nmi, Math.min(other.speedKnots, 14))
      if (!other || full || going || !taskForce.cargo?.oilTons || (mission.since !== undefined && state.time - mission.since > RESCUE_SECONDS)) {
        if (other && full) delete other.awaitingOil
        goHome(mission.home)
      } else if (distanceNmi(taskForce.position, other.position) <= ALONGSIDE_NMI) {
        taskForce.route = []
        if (seaLetsFuel(state, taskForce.position).ok) fuelShips(state, world, taskForce.cargo, other.shipIds, RESCUE_FILL)
      } else if (taskForce.route.length === 0 || state.time % 21_600 === 0) {
        if (!sailTo(world, taskForce, other.position)) goHome(mission.home)
      }
      continue
    }
    if (mission.kind === 'hunt') {
      if (low || hourOfHunt(state, world, taskForce, mission, toHome)) goHome(mission.home)
      continue
    }
    if (mission.kind === 'intercept') {
      const contact = state.contacts.find(candidate => candidate.id === mission.contactId && candidate.side === side)
      if (!contact || low || state.time - contact.lastSeen > CONTACT_STALE_SECONDS) goHome(mission.home)
      else if (taskForce.route.length === 0 || state.time % 7200 === 0) {
        if (!sailTo(world, taskForce, runOn(contact, state.time, 3600))) goHome(mission.home)
        else taskForce.speedKnots = cruise(state, world, taskForce, (distanceNmi(taskForce.position, contact.position) + toHome) * 1.2, 24)
      }
      continue
    }
    const target = state.bases.find(candidate => candidate.id === mission.base)
    const record = target && data.bases[target.id]
    if (!target || !record) {
      delete taskForce.mission
      continue
    }
    if ((mission.kind === 'invade' || mission.kind === 'reinforce') && turnsBack(state, world, side, mission)) {
      tellPullingOut(state, world, taskForce, target.id, 'the enemy\'s airfield is not believed out of use')
      if (mission.kind === 'reinforce') shipStopped(state, target.id, side, 'turnedBack')
      goHome(mission.home)
      continue
    }
    if (mission.kind === 'reinforce') {
      const against = reliefStopped(state, world, taskForce, mission, record.position)
      if (against !== undefined) {
        tellPullingOut(state, world, taskForce, target.id, against)
        shipStopped(state, target.id, side, 'turnedBack')
      }
      if (target.side !== side || low || against !== undefined) goHome(mission.home)
      else if (foughtFor(target)) {
        // At a base being fought for it lies off, puts its men ashore and comes away with its escort.
        settleCargo(state, data, taskForce)
        if (!canLand(state, world, taskForce, target)) goHome(mission.home)
        else if (make(record.position, OFF_BASE_NMI - 2)) {
          taskForce.route = []
          if (!taskForce.landing) orderLanding(state, world, taskForce, target.id)
        }
      } else if (taskForce.landing) delete taskForce.landing
      else if (make(record.position, ALONGSIDE_NMI)) enterPort(state, world, taskForce, target)
      continue
    }
    if (mission.kind === 'bombard') {
      if (hourOfBombard(state, world, taskForce, mission, low) === 'home') goHome(mission.home)
      continue
    }
    if (mission.kind === 'barrier' || mission.kind === 'cover') {
      const done = low ? '' : hourOffBase(state, world, taskForce, mission)
      if (done !== undefined) {
        if (done !== '') tellPullingOut(state, world, taskForce, target.id, done)
        goHome(mission.home)
      } else if (mission.kind === 'cover' && taskForce.route.length > 0 && distanceNmi(taskForce.position, record.position) > DAY_DANGER_NMI && dayAir(state, world, side, target.id) !== 'theirs') timeArrival(record.position, 25, 18)
      continue
    }
    if (mission.kind === 'raid') {
      // Come to cover a landing, they stay for the ships that lie there and bring up its stores until fighters ashore take it over.
      const stays = mission.on !== undefined && state.time > mission.on && (target.side === side || target.ashore?.side === side) && staysOver(state, world, side, target)
      // Their days off it are counted from when the first of the men are there: a landing late in coming, or still coming, isn't left to go in without them.
      if (mission.on !== undefined && mission.until !== undefined && yetToCome(state, side, target.id, record.position)) mission.until = Math.max(mission.until, state.time + SECONDS_PER_DAY)
      if (low || (!stays && (target.side === side || (mission.until !== undefined && state.time >= mission.until)))) {
        goHome(mission.home)
        continue
      }
      const against = pullsOut(state, world, taskForce, mission)
      if (against !== undefined) {
        tellPullingOut(state, world, taskForce, target.id, against)
        goHome(mission.home)
        continue
      }
      if (mission.on !== undefined && state.time > mission.on) {
        // The landing it came to cover is ashore or has turned back; one that came for more than that stays while there are men ashore to bring the enemy out.
        const waits = (mission.stay ?? 0) > LANDING_RAID_SECONDS && target.ashore?.side === side
        if (!waits && !stays && !landingOn(state, side, target.id)) {
          goHome(mission.home)
          continue
        }
      }
      const early = mission.on !== undefined && state.time < mission.on - ((RAID_WAIT_NMI - RAID_STANDOFF_NMI) / RAID_KNOTS) * 3600
      const off = early && homeAt ? Math.max(RAID_STANDOFF_NMI, Math.min(RAID_WAIT_NMI, distanceNmi(record.position, homeAt) * 0.8)) : RAID_STANDOFF_NMI
      const stand = standClear(state, world, side, target.id, mission.home, off)
      if (!stand) {
        tellPullingOut(state, world, taskForce, target.id, 'submarines have torpedoed our ships wherever it might stand')
        goHome(mission.home)
        continue
      }
      if (distanceNmi(taskForce.position, stand) > 15 && taskForce.route.length > 0 && distanceNmi(taskForce.route.at(-1) as Position, stand) > 15) taskForce.route = []
      if (!make(stand, 15)) continue
      keepWay(state, world, taskForce, stand, record.position, mission.home)
      // With the base its side's there is nothing there to strike.
      if (early || target.side === side) continue
      mission.until ??= state.time + (mission.stay ?? RAID_SECONDS)
      const day = Math.floor(state.time / SECONDS_PER_DAY)
      if (mission.struck !== day && lightAt(state.time, taskForce.position).daylight >= 0.9) {
        const what = raidTarget(state, world, taskForce, mission, target, day)
        if (what === 'wait') continue
        if (what === 'home') {
          tellPullingOut(state, world, taskForce, target.id, 'the ships it came for are not there')
          goHome(mission.home)
          continue
        }
        mission.struck = day
        if (what === 'airfield') mission.field = day
        strike(state, world, taskForce, target.id, distanceNmi(taskForce.position, record.position), what)
      }
      continue
    }
    // An invasion.
    settleCargo(state, data, taskForce)
    const men = menOf(taskForce.cargo?.troops ?? [])
    if (target.side === side) {
      // Taken: what is still aboard goes ashore, and the force lies there, its transports ready for the next landing.
      if (taskForce.landing) continue
      if (canLand(state, world, taskForce, target) && distanceNmi(taskForce.position, record.position) <= OFF_BASE_NMI) taskForce.landing = { base: target.id }
      else goHome(target.id)
      continue
    }
    // Home when there is nothing left aboard to land: transports don't lie off a beach through the fight ashore.
    if (low || (men === 0 && !taskForce.landing && (target.ashore?.side !== side || !taskForce.cargo?.suppliesTons))) {
      goHome(mission.home)
      continue
    }
    const waits = taskForce.landing ? 'go' : awaitsGunfire(state, world, taskForce, mission, target)
    if (waits === 'home') {
      tellPullingOut(state, world, taskForce, target.id, 'the guns over its beaches have not been shelled')
      goHome(mission.home)
      continue
    }
    if (waits === 'wait') continue
    if (make(record.position, OFF_BASE_NMI - 2)) {
      taskForce.route = []
      if (!taskForce.landing && men > 0) orderLanding(state, world, taskForce, target.id)
    } else stopShort(taskForce, record.position, OFF_BASE_NMI - 2.5)
  }
}
