import { clearOfLand } from '../ai/battleAi.ts'
import { modelOf, condition } from '../combat/damage.ts'
import { enterBattle } from '../combat/engagement.ts'
import { shipsById } from '../logistics/fuel.ts'
import type { SimState, World } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { CAP_COVER_NMI } from './attack.ts'
import { helmUnderAttack } from './helm.ts'
import { stepAttack } from './strike.ts'
import type { Flight } from './types.ts'
import { inPort } from './wind.ts'

/**
 * A task force at sea under air attack (`doc/simulation/air.md`, "The air action"): while raids are on it its ships
 * have places and a motion of their own, as in a surface action, and once one is going in the war steps by the second.
 */

/** An air action is over when nothing has been coming in for this long (judgement). */
const AIR_ACTION_QUIET_SECONDS = 120

/** Whether a raid is attacking a force, its torpedoes still running, or on its way in on it and near. */
function presses(flight: Flight, taskForce: TaskForce): boolean {
  if (flight.side === taskForce.side) return false
  if (flight.attack?.taskForceId === taskForce.id && flight.attack.ended === undefined) return true
  return flight.armed && flight.phase === 'outbound' && flight.target?.taskForceId === taskForce.id && distanceNmi(flight.position, taskForce.position) <= CAP_COVER_NMI
}

/** The best speed a force's ships make together under attack: what the slowest that isn't crippled can do. */
function topSpeed(state: SimState, world: World, taskForce: TaskForce): number {
  const ships = shipsById(state)
  let speed = Infinity
  let best = 0
  const each = taskForce.shipIds.map(id => {
    const ship = ships.get(id)
    const found = modelOf(world.data, id)
    return ship && found && ship.fuelTons > 0 ? condition(found.shipClass, found.model, ship.damage).maxSpeedKnots : 0
  })
  for (const knots of each) best = Math.max(best, knots)
  for (const knots of each) if (knots >= best * 0.5) speed = Math.min(speed, knots)
  return Number.isFinite(speed) ? speed : 0
}

/** Puts a force at sea in action against aircraft, if it isn't: its ships take their own places and work up to speed. */
export function openAirAction(state: SimState, world: World, taskForce: TaskForce): void {
  const open = state.airActions.find(action => action.taskForceId === taskForce.id)
  if (open) {
    open.pressed = state.time
    return
  }
  if (taskForce.submerged !== undefined || inPort(state, world, taskForce)) return
  state.airActions.push({ taskForceId: taskForce.id, began: state.time, pressed: state.time })
  const ships = shipsById(state)
  const own = taskForce.shipIds.flatMap(id => ships.get(id) ?? [])
  const fresh = own.filter(ship => !ship.battle)
  // Lying stopped, it gets under way: it comes back once they have gone.
  if (!taskForce.battle && taskForce.route.length === 0 && !taskForce.outOfFuel && !taskForce.disabled) taskForce.layAt = { ...taskForce.position }
  enterBattle(world, taskForce, own)
  if (taskForce.intoWind) for (const ship of fresh) if (ship.battle) ship.battle.speedKnots = taskForce.intoWind.speedKnots
  taskForce.battle ??= { heading: taskForce.heading, speedKnots: topSpeed(state, world, taskForce), mode: 'orders', gunsFree: true }
}

/** The task forces in an air action, by id. */
export function underAirAttack(state: SimState): Set<number> {
  return new Set(state.airActions.map(action => action.taskForceId))
}

/** Carries every air action on: each second while an attack is going in, each theatre tick otherwise. Called before the ships move. */
export function airActionStep(state: SimState, world: World): void {
  if (state.airActions.length === 0) return
  const kept: typeof state.airActions = []
  const ships = shipsById(state)
  for (const action of state.airActions) {
    const taskForce = state.taskForces.find(candidate => candidate.id === action.taskForceId)
    if (!taskForce) continue
    for (const flight of [...state.flights]) if (flight.attack?.taskForceId === taskForce.id && flight.attack.ended === undefined) stepAttack(state, world, flight)
    if (state.flights.some(flight => presses(flight, taskForce))) action.pressed = state.time
    if (state.hot) helmUnderAttack(state, world, taskForce, taskForce.shipIds.flatMap(id => ships.get(id) ?? []))
    if (state.time - action.pressed > AIR_ACTION_QUIET_SECONDS) continue
    kept.push(action)
    if (taskForce.battle && taskForce.battle.mode === 'orders' && !state.engagements.some(engagement => engagement.taskForceIds.includes(taskForce.id)) && state.time % 60 === 0) {
      taskForce.battle.speedKnots = topSpeed(state, world, taskForce)
      taskForce.battle.heading = clearOfLand(world, taskForce.position, taskForce.battle.heading)
    }
  }
  state.airActions = kept
}
