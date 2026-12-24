import { dayOfWar } from './war/ending.ts'
import { dayOfOrdersAshore } from './ai/ashore.ts'
import { hourOfContest } from './ai/contest.ts'
import { dayOfEstimates, hourOfEstimates } from './ai/estimate.ts'
import { keepClear } from './ai/keepClear.ts'
import { hourOfSquadrons } from './ai/squadrons.ts'
import { dayOfTheatre, hourOfMissions, hourOfStaffFuel, hourOfWaitingLandings, staffRunsOperations } from './ai/theatre.ts'
import { hourOfTyphoonAvoidance } from './ai/weatherAvoid.ts'
import { speedMade } from './air/advance.ts'
import { airActionStep, underAirAttack } from './air/action.ts'
import { airStep } from './air/air.ts'
import { hourOfAntiSubmarine } from './air/antiSubmarine.ts'
import { dayOfAirArrivals } from './air/arrivals.ts'
import { sailOffRoute, turnIntoWind } from './air/wind.ts'
import { dayOfReplacements } from './air/replacements.ts'
import { staffTakes } from './air/squadrons.ts'
import { DISABLED_EVERY_SECONDS, disabledShips } from './combat/disabled.ts'
import { battleStep, damageTick, updateEngagements } from './combat/engagement.ts'
import { HEAVY_WEATHER_SECONDS, heavyWeatherStep, hourOfTyphoons } from './combat/heavyWeather.ts'
import { markSubmarines } from './combat/submarine.ts'
import { submarineActionStep } from './combat/submarineAction.ts'
import { moveSubmarines, offHerRoute } from './combat/submarineAi.ts'
import { DETECT_EVERY_SECONDS, detect } from './detect/contacts.ts'
import { tell } from './detect/messages.ts'
import { hourOfBombardments } from './combat/bombard.ts'
import { hourOfShoreWatch, minuteOfShore } from './combat/shore.ts'
import { dayOfLand, hourOfLandings, hourOfSupport } from './land/invasion.ts'
import { dayOfMarches } from './land/march.ts'
import { dayOfSurrender } from './land/surrender.ts'
import { hourOfCanal } from './logistics/canal.ts'
import { hourOfAtSea } from './logistics/atSea.ts'
import { dayOfConvoys, hourOfConvoys, hourOfUnloading } from './logistics/convoy.ts'
import { dayOfLooks, hourOfLeaving } from './intel/staffLooks.ts'
import { hourOfDryShips } from './logistics/dryShip.ts'
import { hourOfFlotillas, moveFlotillas } from './logistics/flotilla.ts'
import { hourOfFuel, submergedKnots } from './logistics/fuel.ts'
import { hourOfFuelWatch } from './logistics/reach.ts'
import { hourOfSendingOn } from './ai/sendOn.ts'
import { hourOfPatching } from './logistics/passage.ts'
import { hourOfRendezvous } from './logistics/rendezvous.ts'
import { dayOfPatrols, hourOfPatrols } from './logistics/patrols.ts'
import { SECONDS_PER_DAY, dayOfSupply, hourOfPort } from './logistics/supply.ts'
import { dayOfTrade } from './logistics/trade.ts'
import { countInPort } from './logistics/turning.ts'
import type { SimState, World } from './state.ts'
import { dayOfAdmirals, hourOfAdmirals } from './unit/admiral.ts'
import { hourOfFleets } from './unit/fleetCommand.ts'
import { hourOfFleetStaff } from './unit/fleetStaff.ts'
import { moveTaskForce } from './unit/taskForce.ts'
import { dayOfRebuilds, syncRebuilds, updateRebuilds } from './logistics/rebuild.ts'
import { hourOfRefits } from './logistics/refit.ts'
import { addAirGroup, updateShips } from './war/scenario.ts'

/** The theatre tick: task force movement and everything else that needn't be finer. */
export const THEATRE_TICK_SECONDS = 60
/** The engagement tick, which the whole war steps at while ships are close enough to fight. */
export const ENGAGEMENT_TICK_SECONDS = 1
/** Damage is carried forward this often while the war steps by the second. */
const DAMAGE_EVERY_SECONDS = 10

/** How long the next tick is. */
export function tickSeconds(state: SimState): number {
  return state.hot ? ENGAGEMENT_TICK_SECONDS : THEATRE_TICK_SECONDS
}

/**
 * What happens once a theatre tick: carriers' forces turn from enemy warships, into the wind or back, task forces out of action sail on,
 * sightings, fuel, and who is in action with whom.
 */
function theatre(state: SimState, world: World): void {
  keepClear(state, world)
  turnIntoWind(state, world, THEATRE_TICK_SECONDS)
  // Those under air attack are moved ship by ship too (`air/action.ts`).
  const attacking = new Set(state.submarineActions.map(action => action.boatsId))
  const engaged = new Set([...state.engagements.flatMap(engagement => engagement.taskForceIds), ...underAirAttack(state)])
  moveSubmarines(state, world, THEATRE_TICK_SECONDS)
  for (const taskForce of state.taskForces) {
    // One whose action is just over is still off its route until it has found its way back to it (`updateEngagements`).
    if (engaged.has(taskForce.id) || taskForce.battle || taskForce.outOfFuel || offHerRoute(taskForce) || attacking.has(taskForce.id)) continue
    // Into the wind for its carriers (`air/wind.ts`), or clear of enemy warships (`ai/keepClear.ts`): its route waits.
    if (taskForce.intoWind || taskForce.keepingClear) {
      sailOffRoute(taskForce, THEATRE_TICK_SECONDS)
      continue
    }
    if (taskForce.route.length === 0) continue
    // A boat that is down makes only what her battery gives; a carrier force makes good its turns into the wind.
    moveTaskForce(taskForce, (THEATRE_TICK_SECONDS * (taskForce.submerged ? submergedKnots(world.data, taskForce) : speedMade(state, world.data, taskForce))) / Math.max(1, taskForce.speedKnots))
    // The staff's own convoys and patrols report when they unload or reach their station, not at each leg's end; nor does a force
    // on a mission, whose route is laid afresh each hour (`ai/contest.ts`, `hourOffBase`): its legs' ends are no arrival.
    if (taskForce.route.length === 0 && !taskForce.staff && !taskForce.mission) tell(state, { side: taskForce.side, kind: 'taskForceArrived', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position } })
  }
  moveFlotillas(state, world, THEATRE_TICK_SECONDS)
  airStep(state, world, THEATRE_TICK_SECONDS)
  if (state.time % DETECT_EVERY_SECONDS === 0) detect(state, world)
  minuteOfShore(state, world)
  if (state.time % DISABLED_EVERY_SECONDS === 0) disabledShips(state, world)
  if (state.time % HEAVY_WEATHER_SECONDS === 0) heavyWeatherStep(state, world)
  if (state.time % 3600 === 0) {
    hourOfPatching(state, world)
    countInPort(state)
    updateShips(state, world.data)
    for (const ship of hourOfCanal(state, world)) addAirGroup(state, world.data, ship)
    updateRebuilds(state, world)
    hourOfRefits(state, world)
    hourOfFuel(state, world.data)
    hourOfAtSea(state, world)
    hourOfPort(state, world.data)
    hourOfUnloading(state, world)
    hourOfConvoys(state, world)
    hourOfShoreWatch(state, world)
    markSubmarines(state, world.data)
    hourOfAntiSubmarine(state, world)
    hourOfPatrols(state, world)
    hourOfEstimates(state, world)
    hourOfLandings(state, world)
    hourOfBombardments(state, world)
    hourOfSupport(state, world)
    hourOfFlotillas(state, world)
    hourOfAdmirals(state, world)
    hourOfFleets(state, world)
    hourOfFleetStaff(state, world)
    hourOfContest(state, world)
    hourOfLeaving(state, world)
    hourOfSendingOn(state, world)
    hourOfMissions(state, world)
    hourOfWaitingLandings(state, world)
    hourOfRendezvous(state, world)
    hourOfStaffFuel(state, world)
    hourOfSquadrons(state, world)
    hourOfDryShips(state, world)
    hourOfFuelWatch(state, world)
    hourOfTyphoonAvoidance(state, world)
    hourOfTyphoons(state, world)
    if (state.time % SECONDS_PER_DAY === 0) {
      dayOfSupply(state, world)
      dayOfMarches(state, world)
      dayOfOrdersAshore(state, world)
      dayOfLand(state, world)
      dayOfSurrender(state, world)
      dayOfEstimates(state, world)
      dayOfConvoys(state, world)
      dayOfTrade(state, world)
      dayOfPatrols(state, world)
      dayOfRebuilds(state, world)
      dayOfAirArrivals(state, world)
      dayOfReplacements(state, world)
      dayOfAdmirals(state, world)
      dayOfTheatre(state, world)
      dayOfLooks(state, world)
      dayOfWar(state, world)
    }
  }
  updateEngagements(state, world)
}

/**
 * The staff's day as the war opens, so that what is due on the opening day is ordered on it and not a day later. Its
 * orders only: supplies, arrivals, repairs and the fighting ashore count a day once it has passed.
 */
function openingDay(state: SimState, world: World): void {
  // A force at sea with its orders is its staff's; the player's carries its orders out too, until they give it others.
  for (const taskForce of state.taskForces) if (taskForce.mission && staffRunsOperations(state, taskForce.side)) staffTakes(state, taskForce)
  dayOfEstimates(state, world, false)
  dayOfConvoys(state, world)
  dayOfTrade(state, world)
  dayOfPatrols(state, world)
  dayOfAdmirals(state, world)
  dayOfTheatre(state, world)
  dayOfLooks(state, world)
}

/** Advances the war by one tick: a second while ships are close enough to fight, a theatre tick otherwise. */
export function tick(state: SimState, world: World): void {
  // The war is over: nothing moves.
  if (state.ended) return
  if (state.scenario !== undefined && state.time === state.startTime) openingDay(state, world)
  syncRebuilds(state, world)
  airActionStep(state, world)
  submarineActionStep(state, world)
  if (state.hot) {
    battleStep(state, world, ENGAGEMENT_TICK_SECONDS)
    state.time += ENGAGEMENT_TICK_SECONDS
    if (state.time % DAMAGE_EVERY_SECONDS === 0) damageTick(state, world, DAMAGE_EVERY_SECONDS)
    if (state.time % THEATRE_TICK_SECONDS === 0) theatre(state, world)
    return
  }
  if (state.engagements.length > 0 || state.airActions.length > 0 || state.submarineActions.length > 0) battleStep(state, world, THEATRE_TICK_SECONDS)
  state.time += THEATRE_TICK_SECONDS
  damageTick(state, world, THEATRE_TICK_SECONDS)
  theatre(state, world)
}

/** Advances the war by a number of whole ticks. */
export function advance(state: SimState, world: World, ticks: number): void {
  for (let count = 0; count < ticks; count++) tick(state, world)
}

/** Advances the war by a length of time, in whole theatre ticks. */
export function advanceSeconds(state: SimState, world: World, seconds: number): void {
  const until = state.time + seconds
  while (state.time < until && !state.ended) tick(state, world)
}
