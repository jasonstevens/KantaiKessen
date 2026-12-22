import type { SimTime } from './core/clock.ts'
import type { SimState, World } from './state.ts'
import { type AdmiralState, titleOf } from './unit/admiral.ts'
import { type FleetOrders, TURN_SECONDS, fleetOf } from './unit/fleet.ts'
import type { Side, TaskForce } from './unit/taskForce.ts'

/** What a side sees of its own fleets (`doc/admirals.md`, "Fleets"): never the enemy's, nor that it has any. */
export interface FleetView {
  id: number
  name: string
  orders: FleetOrders
  /** The admiral in office, since when, and when his turn is up; an acting commander has no turn. */
  commander?: { id: string; title: string; since: SimTime; acting: boolean; dueAt?: SimTime; due: boolean }
  /** The admiral on his way to take it over, and when he arrives; without a time, he waits for an action to end. */
  incoming?: { id: string; title: string; arrives?: SimTime }
  /** Whose turn is next, and what the fleet is called in it. */
  next?: { id: string; title: string; name: string }
  taskForceIds: number[]
  /** How many of its ships lie in port, to be in it again when they sail together. */
  shipsInPort: number
}

/** A side's fleets, by name. */
export function fleetViews(state: SimState, world: World, side: Side): FleetView[] {
  const find = (id: string | undefined): AdmiralState | undefined => (id === undefined ? undefined : state.admirals.find(admiral => admiral.id === id && admiral.side === side))
  return state.fleets.filter(fleet => fleet.side === side).map((fleet): FleetView => {
    const office = find(fleet.commander?.admiral)
    const incoming = find(fleet.incoming)
    const next = find(fleet.next?.admiral)
    const acting = fleet.commander?.acting === true
    const dueAt = (fleet.commander?.since ?? 0) + TURN_SECONDS
    return {
      id: fleet.id,
      name: fleet.name,
      orders: { ...fleet.orders, objectives: [...fleet.orders.objectives] },
      ...(office && fleet.commander && { commander: { id: office.id, title: titleOf(world, office), since: fleet.commander.since, acting, ...(!acting && { dueAt }), due: !acting && state.time >= dueAt } }),
      ...(incoming && { incoming: { id: incoming.id, title: titleOf(world, incoming), ...(incoming.travel && { arrives: incoming.travel.arrives }) } }),
      ...(next && fleet.next && { next: { id: next.id, title: titleOf(world, next), name: fleet.next.name } }),
      taskForceIds: state.taskForces.filter(taskForce => taskForce.fleetId === fleet.id).map(taskForce => taskForce.id),
      shipsInPort: fleet.inPort.length,
    }
  }).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
}

/** The fleet a task force is in, as its card says it, and whether its orders stand: they do while it has a commander. */
export function forceFleetView(state: SimState, taskForce: TaskForce): { fleet?: { id: number; name: string; ordersStand: boolean } } {
  const fleet = fleetOf(state, taskForce)
  return fleet ? { fleet: { id: fleet.id, name: fleet.name, ordersStand: fleet.commander !== undefined } } : {}
}
