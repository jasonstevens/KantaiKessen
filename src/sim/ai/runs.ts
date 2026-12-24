import { WARSHIP_VALUE } from '../combat/submarine.ts'
import { FAST_STORES_TONS, carries } from '../data/lift.ts'
import { portNow } from '../data/ports.ts'
import type { ShipType } from '../data/schema.ts'
import { orderLanding } from '../land/invasion.ts'
import { shipCalled, shipStopped } from '../land/roads.ts'
import { foughtFor } from '../land/targets.ts'
import { ALONGSIDE_NMI, enterPort, formTaskForce, stopShort } from '../logistics/convoy.ts'
import { classOf, maxSpeedKnots } from '../logistics/fuel.ts'
import { OFF_BASE_NMI, addTroops, capacityOf, menOf, settleCargo, strengthOf } from '../logistics/supply.ts'
import type { BaseState, SimState, Troops, World } from '../state.ts'
import type { Mission, Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { facing } from './ashore.ts'
import { lightAt } from '../world/sky.ts'
import { type Contest, contestFor, dayAir, goTo, nightAt, nightHours, pullsOut, shortestWay, tellPullingOut, wayBySea } from './contest.ts'
import { MEN_FOR_EACH, MEN_FOR_EACH_OVERDUE } from './estimate.ts'
import { allowed, holdPlan, notePlan } from './plans.ts'
import { addTypes, describeTypes, typesOfShips, weigh } from './risk.ts'
import { stagingFor } from './stations.ts'
import { FEWEST_MEN, fitShips, nameOf, order, riskAt, spareMen, wayLeft } from './theatre.ts'

/**
 * Fast runs (`doc/ai.md`, "Runs"): where the enemy holds the day at a base being fought for, men and stores go in by
 * night in destroyers and light cruisers, which are gone again before he can fly. The same for both sides.
 */

/** The most ships in a run, and one in so many carries nothing and screens the rest. */
export const RUN_SHIPS = 8
const RUN_SCREEN_ONE_IN = 4
const RUN_FEWEST = 2
/** Stores go where the men there have less than this many days of them. */
const STORES_DAYS = 7
const TONS_PER_MAN_DAY = 0.004
/** A first landing of no more men than this goes in by runs, where it can't go by day. */
const FIRST_RUN_MEN = 1800
const RUN_KNOTS = 28
const ARRIVE_AFTER_DUSK_SECONDS = 3 * 3600
const ON_THE_SPOT_SECONDS = 3 * 3600
/** After so many runs in turn were met by the enemy within this of the base, the next brings drums and does not stop. */
const MET_RUNS = 2
const MET_NMI = 30
const DRUM_KNOTS = 12
const DRUM_RECOVERED = 0.2
/** Men taken aboard from a beach in an hour, as many as are put ashore. */
const MEN_PER_HOUR = 600
/** One run to a base in a night. */
const BETWEEN_RUNS_SECONDS = 18 * 3600
const RUNNERS: ReadonlySet<ShipType> = new Set(['destroyer', 'lightCruiser'])

type Run = Extract<Mission, { kind: 'run' }>

/** What the side's men at a contested base are short of: men, by what they are worth, and tons of stores. */
export function wantsAt(state: SimState, world: World, side: Side, base: BaseState, first = 0): { men: number; stores: number } {
  const own = base.side === side ? base.garrison : base.ashore?.side === side ? base.ashore.troops : []
  const stock = base.side === side ? base.suppliesTons : base.ashore?.side === side ? base.ashore.suppliesTons : 0
  const faced = facing(state, world, side, base)
  const wanted = base.side === side ? (foughtFor(base) ? faced * MEN_FOR_EACH_OVERDUE : 0) : faced * MEN_FOR_EACH
  return { men: Math.max(0, first, Math.ceil(wanted - strengthOf(world.data, own))), stores: Math.max(0, menOf(own) * TONS_PER_MAN_DAY * STORES_DAYS - stock) }
}

/** The men for a run out of a garrison's spare: whole formations' shares, the largest first. */
function draw(garrison: readonly Troops[], men: number): Troops[] {
  const drawn: Troops[] = []
  let left = men
  for (const each of [...garrison].sort((a, b) => b.men - a.men || a.unitId.localeCompare(b.unitId))) {
    const going = Math.min(left, each.men)
    if (going > 0) drawn.push({ unitId: each.unitId, men: going })
    left -= going
  }
  return drawn
}

/** Sends a run to a contested base if this is the hour to sail for the night to come. */
export function runTonight(state: SimState, world: World, contest: Contest): void {
  const { side } = contest
  const data = world.data
  const base = state.bases.find(each => each.id === contest.base)
  const staging = state.bases.find(each => each.id === contest.staging && each.side === side && !foughtFor(each))
  const at = data.bases[contest.base]?.position
  const from = contest.staging !== undefined ? data.bases[contest.staging]?.position : undefined
  if (!contest.runs || !base || !staging || !at || !from || (contest.lastRun !== undefined && state.time - contest.lastRun < BETWEEN_RUNS_SECONDS)) return
  const off = base.ashore?.side === side && base.ashore.takeOff === true
  const wants = wantsAt(state, world, side, base, contest.first)
  const drums = (contest.met ?? 0) >= MET_RUNS
  const spare = off || drums ? 0 : Math.min(spareMen(state, world, staging, contest.base), wants.men)
  if (!off && spare < 100 && wants.stores <= 0) return
  // The runners lying there, the fastest.
  const fit = fitShips(state, data, staging.id, side, contest.base).filter(each => RUNNERS.has(each.type))
    .map(each => ({ ...each, knots: classOf(data, each.ship.id)?.machinery.maxSpeedKnots ?? 0 }))
    .sort((a, b) => b.knots - a.knots || a.ship.id.localeCompare(b.ship.id)).slice(0, RUN_SHIPS)
  if (fit.length < RUN_FEWEST) return
  const knots = Math.min(RUN_KNOTS, (fit.at(-1) as (typeof fit)[number]).knots - 2)
  const nmi = (contest.wayNmi ??= wayBySea(world, from, at))
  const eta = state.time + (nmi / knots) * 3600
  const { dusk, dawn } = nightAt(eta, at)
  const risk = riskAt(state, world, side, base, 'landing')
  const latest = Math.min(nightHours(eta, at, knots, risk)?.leave ?? dawn - ON_THE_SPOT_SECONDS, dawn) - ON_THE_SPOT_SECONDS / 3
  if (eta < dusk + ARRIVE_AFTER_DUSK_SECONDS - 1800 || eta > latest) return
  const screens = Math.floor(fit.length / RUN_SCREEN_ONE_IN)
  const loaders = fit.slice(0, fit.length - screens)
  const ships = fit.map(each => each.ship)
  const out = state.taskForces.filter(each => each.side === side && each.mission !== undefined && each.mission.kind !== 'retire' && 'base' in each.mission && each.mission.base === base.id)
  const types = typesOfShips(world, ships)
  const weighing = weigh(state, world, { side, at, from, way: shortestWay(world, from, at), arrive: eta, leave: eta + ON_THE_SPOT_SECONDS, ships: addTypes(types, typesOfShips(world, out.flatMap(each => each.shipIds.map(id => ({ id }))))), speedKnots: knots, risk })
  const to = nameOf(world, base.id)
  if (!allowed(state, side, 'run', base.id, weighing.go)) {
    holdPlan(state, world, side, 'run', base.id, `the run to ${to} tonight`, weighing)
    return
  }
  const lift = loaders.reduce((sum, each) => sum + carries(classOf(data, each.ship.id) as NonNullable<ReturnType<typeof classOf>>).troops, 0)
  const troops = draw(staging.garrison, Math.min(spare, lift))
  const men = menOf(troops)
  const room = loaders.reduce((sum, each) => sum + (FAST_STORES_TONS as Partial<Record<ShipType, number>>)[each.type]!, 0)
  const stores = off || (men > 0 && wants.stores <= 0) ? 0 : Math.min(room, staging.suppliesTons, drums ? room : wants.stores)
  if (!off && men === 0 && stores <= 0) return
  // The first ashore on an enemy base go in no fewer than a landing would.
  if (base.side !== side && !base.ashore && men < Math.min(FEWEST_MEN, contest.first ?? 0)) return
  // What of a formation stays is put back once those that go are aboard.
  const stay = troops.map(each => ({ unitId: each.unitId, men: (staging.garrison.find(other => other.unitId === each.unitId)?.men ?? 0) - each.men }))
  for (const each of staging.garrison) each.men = troops.find(other => other.unitId === each.unitId)?.men ?? each.men
  const force = formTaskForce(state, world, side, staging.id, ships, `${to} express`, { units: troops.map(each => each.unitId), suppliesTons: stores })
  addTroops(staging.garrison, stay.filter(each => each.men > 0))
  if (typeof force === 'string') return
  contest.lastRun = state.time
  const carrying = [men > 0 ? `${men.toLocaleString('en-GB')} men` : '', stores > 0 ? `${Math.round(stores)} tons of ${drums ? 'stores in drums' : 'stores'}` : ''].filter(each => each !== '').join(' and ')
  order(state, world, force, { kind: 'run', base: base.id, home: staging.id, ...(drums && { drums: true as const }), ...(off && { off: true as const }) },
    off ? `The staff has sent warships from ${nameOf(world, staging.id)} to bring our men away from ${to} tonight.` : `The staff is running ${carrying} to ${to} tonight from ${nameOf(world, staging.id)}.`)
  goTo(world, force, at, 0, knots)
  notePlan(state, world, {
    side, kind: 'run', base: base.id, standing: 'ordered', weighing, taskForceIds: [force.id],
    why: `${off ? `Bringing men away from ${to}` : `Running ${carrying} to ${to}`} by night from ${nameOf(world, staging.id)}, in ${describeTypes(types)}, for the enemy's aircraft hold the day there. ${weighing.why}`,
  })
}

/** Whether a run at a base has had the enemy near: a warship of his seen within `MET_NMI` of it in the last hour. */
function metThere(state: SimState, side: Side, at: Position): boolean {
  return state.contacts.some(contact => contact.side === side && state.time - contact.lastSeen <= 3600 && distanceNmi(contact.position, at) <= MET_NMI
    && Object.entries(contact.estimate.types ?? {}).some(([type, count]) => count > 0 && type !== 'submarine' && WARSHIP_VALUE[type as ShipType] > 0 && !['cargoShip', 'oiler', 'transport'].includes(type)))
}

/** An hour of a run's work: in, on the spot and out again. */
export function hourOfRun(state: SimState, world: World, taskForce: TaskForce, mission: Run): void {
  const { side } = taskForce
  const base = state.bases.find(each => each.id === mission.base)
  const at = world.data.bases[mission.base]?.position
  const home = state.bases.find(each => each.id === mission.home && each.side === side)
  const homeAt = world.data.bases[mission.home]?.position
  if (!base || !at || !home || !homeAt) {
    taskForce.mission = { kind: 'retire', base: mission.home }
    taskForce.route = []
    return
  }
  const knots = Math.min(RUN_KNOTS, (maxSpeedKnots(world.data, taskForce) ?? RUN_KNOTS) - 2)
  settleCargo(state, world.data, taskForce)
  const turnBack = (): void => {
    mission.back = true
    delete taskForce.landing
    taskForce.route = []
  }
  if (!mission.back) {
    const why = pullsOut(state, world, taskForce, mission)
    // Not in the daylight it was timed to miss, nor to a base that is no longer to be fought for.
    // It is the light at the hour it would get there that counts: a long run is a night at sea before the one it is timed for.
    // By the way it goes, not as the crow flies: from Singapore round to Kota Bharu it would seem to come in before dark.
    const nmi = wayLeft(taskForce, at)
    const hopeless = nmi > OFF_BASE_NMI && lightAt(state.time + (nmi / knots) * 3600, at).daylight >= 0.5
    if (why !== undefined || hopeless) {
      if (why !== undefined) tellPullingOut(state, world, taskForce, mission.base, why)
      if (!mission.off) shipStopped(state, mission.base, side, 'turnedBack')
      turnBack()
    }
  }
  if (mission.back) {
    if (goTo(world, taskForce, homeAt, ALONGSIDE_NMI, knots)) enterPort(state, world, taskForce, home)
    return
  }
  const within = mission.drums ? ALONGSIDE_NMI + 2 : OFF_BASE_NMI - 2
  if (!goTo(world, taskForce, at, within, mission.drums && distanceNmi(taskForce.position, at) < 2 * DRUM_KNOTS ? DRUM_KNOTS : knots) && mission.there === undefined) {
    // Off an enemy's base it stops where it means to lie, and doesn't run on under his guns until the hour is up.
    if (base.side !== side && !mission.drums) stopShort(taskForce, at, within - 0.5)
    return
  }
  // With nobody left to fight there it goes in to the port, as any force does.
  if (base.side === side && !foughtFor(base) && portNow(world.data, base, state.time) !== 'anchorage') {
    enterPort(state, world, taskForce, base)
    return
  }
  if (!mission.drums) taskForce.route = []
  mission.there ??= state.time
  if (metThere(state, side, at)) mission.met = true
  const cargo = taskForce.cargo
  if (mission.drums) {
    // Thrown over the side as she passes: most are never found.
    const found = (cargo?.suppliesTons ?? 0) * DRUM_RECOVERED
    if (base.side === side) base.suppliesTons += found
    else if (base.ashore?.side === side) base.ashore.suppliesTons += found
    delete taskForce.cargo
  } else if (mission.off) {
    if (base.ashore?.side === side) embark(state, world, taskForce, base)
  } else if (cargo && (menOf(cargo.troops) > 0 || cargo.suppliesTons > 0) && !taskForce.landing) orderLanding(state, world, taskForce, mission.base)
  const aboard = menOf(taskForce.cargo?.troops ?? [])
  const done = mission.drums || (mission.off ? base.ashore?.side !== side || aboard >= capacityOf(state, world.data, taskForce).troops : aboard === 0 && (taskForce.cargo?.suppliesTons ?? 0) <= 0)
  if (!done && state.time - mission.there < ON_THE_SPOT_SECONDS) return
  const contest = contestFor(state, side, mission.base)
  if (contest) contest.met = mission.met ? (contest.met ?? 0) + 1 : 0
  turnBack()
  goTo(world, taskForce, homeAt, ALONGSIDE_NMI, knots)
}

/** An hour's boats bring men off a beach to the ships lying there. */
function embark(state: SimState, world: World, taskForce: TaskForce, base: BaseState): void {
  const ashore = base.ashore
  if (!ashore) return
  const capacity = capacityOf(state, world.data, taskForce)
  const cargo = (taskForce.cargo ??= { oilTons: 0, suppliesTons: 0, troops: [], capacity })
  const going = draw(ashore.troops, Math.min(MEN_PER_HOUR, capacity.troops - menOf(cargo.troops)))
  for (const each of ashore.troops) each.men -= going.find(other => other.unitId === each.unitId)?.men ?? 0
  ashore.troops = ashore.troops.filter(each => each.men > 0)
  addTroops(cargo.troops, going)
  if (menOf(going) > 0) shipCalled(state, base, taskForce.side)
  if (ashore.troops.length > 0) return
  // The last are off: there is no one left to fight.
  delete base.ashore
  delete base.defence
}

/** Whether men or stores are to go in to a base by night: the enemy holds the day, and there is something to carry. */
function runsWanted(state: SimState, world: World, contest: Contest): boolean {
  const base = state.bases.find(each => each.id === contest.base)
  if (!base || dayAir(state, world, contest.side, contest.base) !== 'theirs') return false
  if (base.ashore?.side === contest.side && base.ashore.takeOff) return true
  if (base.side !== contest.side && base.ashore?.side !== contest.side && contest.first === undefined) return false
  const wants = wantsAt(state, world, contest.side, base, contest.first)
  return wants.men > 0 || wants.stores > 0
}

/** Once a day, once the contests are renewed: where each one's men and stores are gathered, and whether they go in by night. */
export function dayOfRuns(state: SimState, world: World, side: Side): void {
  for (const contest of state.contests) {
    if (contest.side !== side) continue
    const staging = stagingFor(state, world, side, contest.base)?.id
    if (staging !== contest.staging) delete contest.wayNmi
    if (staging === undefined) delete contest.staging
    else contest.staging = staging
    if (staging !== undefined && runsWanted(state, world, contest)) contest.runs = true
    else delete contest.runs
  }
}

/** Takes a small first landing in by runs, where the enemy holds the day and there is a base to run from. Returns whether it does. */
export function landsByRun(state: SimState, world: World, side: Side, base: BaseState, need: number): boolean {
  if (need > FIRST_RUN_MEN || dayAir(state, world, side, base.id) !== 'theirs') return false
  const staging = stagingFor(state, world, side, base.id)?.id
  if (staging === undefined) return false
  let contest = contestFor(state, side, base.id)
  if (!contest) {
    contest = { side, base: base.id, since: state.time, role: 'attack', live: state.time }
    state.contests.push(contest)
  }
  contest.first = need
  contest.staging = staging
  contest.runs = true
  return true
}
