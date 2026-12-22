import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import type { ShipState, SimState } from '../state.ts'
import type { Objective, Posture, Risk } from './admiral.ts'
import type { Side, TaskForce } from './taskForce.ts'

/**
 * Fleets (`doc/admirals.md`, "Fleets"): a level over task forces, commanded in turn. What a fleet is, and which one a
 * task force is in; what its side does with it is in `fleetCommand.ts`, and what the staff does in `fleetStaff.ts`.
 */

/** The fleet commander's orders, which come down to every task force under him in place of its own admiral's. */
export interface FleetOrders {
  posture: Posture
  risk: Risk
  objectives: Objective[]
}

/** What a fleet's orders are until others are given: as the staff would. */
export const DEFAULT_FLEET_ORDERS: FleetOrders = { posture: 'hold', risk: 'medium', objectives: [] }

export interface FleetState {
  id: number
  side: Side
  name: string
  /** They stand while the fleet has a commander in office. */
  orders: FleetOrders
  /**
   * The admiral in office, and since when. `acting`: the senior flag officer in its task forces, holding it since its
   * commander was lost. `prompted`: his side has been told his turn is up.
   */
  commander?: { admiral: string; since: SimTime; acting?: true; prompted?: true }
  /** The admiral given the fleet, until he takes it over; the one in office keeps it until then. */
  incoming?: string
  /** The admiral whose turn is next, and what the fleet is called while he has it: the same ships were Halsey's Third Fleet and Spruance's Fifth. */
  next?: { admiral: string; name: string }
  /** The ships of its task forces now lying in port: a force formed mostly of them is the fleet's again. */
  inPort: string[]
  /** The staff's own: the kind of task force it puts in it. */
  staff?: 'landing' | 'striking'
}

/**
 * How long a fleet commander's turn is before he is due to be relieved: the mean of the two whole turns the Pacific
 * Fleet's striking force was commanded in, Halsey's of 26 August 1944 to 26 January 1945 (153 days) and Spruance's
 * from then to 28 May 1945 (122 days); `doc/data/sources.md`, "Fleets".
 */
export const TURN_SECONDS = 137 * SECONDS_PER_DAY

/** The fleet a task force is in, if any. */
export function fleetOf(state: Pick<SimState, 'fleets'>, taskForce: Pick<TaskForce, 'fleetId'>): FleetState | undefined {
  return taskForce.fleetId === undefined ? undefined : state.fleets.find(fleet => fleet.id === taskForce.fleetId)
}

/** The orders that come down to a task force from its fleet: none where it is in none, or the fleet has no commander in office. */
export function fleetOrdersFor(state: Pick<SimState, 'fleets'>, taskForce: Pick<TaskForce, 'fleetId'>): FleetOrders | undefined {
  const fleet = fleetOf(state, taskForce)
  return fleet?.commander && fleet.orders
}

/** The fleet an admiral holds, if any: in office, or on his way to it. */
export function fleetHeldBy(state: Pick<SimState, 'fleets'>, admiralId: string): FleetState | undefined {
  return state.fleets.find(fleet => fleet.commander?.admiral === admiralId || fleet.incoming === admiralId)
}

/**
 * Whether an admiral's flag flies over a fleet and not over the task force it is in: that force's own flag officer,
 * where it has one, commands it. An acting commander is still a task force's admiral.
 */
export function fliesFleetFlag(state: Pick<SimState, 'fleets'>, admiralId: string): boolean {
  const fleet = fleetHeldBy(state, admiralId)
  return fleet !== undefined && !(fleet.commander?.admiral === admiralId && fleet.commander.acting)
}

/** Takes ships out of the fleets' lists of ships in port. */
function leavePort(state: Pick<SimState, 'fleets'>, ids: ReadonlySet<string>): void {
  for (const fleet of state.fleets) if (fleet.inPort.some(id => ids.has(id))) fleet.inPort = fleet.inPort.filter(id => !ids.has(id))
}

/**
 * A task force has just been formed, its ships still with the forces or in the ports they came from: it is in the
 * fleet more than half of them were in, whether detached at sea or sailing again after lying in port.
 */
export function formedInFleet(state: SimState, taskForce: TaskForce, ships: readonly ShipState[]): void {
  if (state.fleets.length === 0) return
  for (const fleet of state.fleets) {
    if (fleet.side !== taskForce.side) continue
    const from = ships.filter(ship => (ship.taskForceId === undefined ? fleet.inPort.includes(ship.id) : state.taskForces.find(other => other.id === ship.taskForceId)?.fleetId === fleet.id))
    if (from.length * 2 > ships.length) taskForce.fleetId = fleet.id
  }
  leavePort(state, new Set(ships.map(ship => ship.id)))
}

/** A task force has gone into port, where it is no more: its fleet keeps its ships until they sail again. */
export function fleetInPort(state: SimState, taskForce: TaskForce, shipIds: readonly string[]): void {
  const fleet = fleetOf(state, taskForce)
  if (fleet) fleet.inPort = [...new Set([...fleet.inPort, ...shipIds])]
}
