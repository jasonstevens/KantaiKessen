import type { Admiral, Navy } from '../data/schema.ts'
import { timeOfDate } from '../data/check.ts'
import { ADMIRAL_RANKS } from '../data/schema.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import type { SimState, World } from '../state.ts'
import { type AdmiralState, CARRIER_TYPES, FLAG_MISSIONS, STAFF_RESTS_AT, ashoreBase, carrierAdmiral, compareSeniority, findAdmiral, flagCommand, navyOf, shoreCommand } from './admiral.ts'
import { type FleetOrders, type FleetState, TURN_SECONDS, fleetHeldBy } from './fleet.ts'
import { appointFleetCommander, cannotCommandFleet, formFleet, settleFleets } from './fleetCommand.ts'
import { SIDES, type Side, type TaskForce } from './taskForce.ts'

/**
 * The staff's fleets (`doc/admirals.md`, "The staff's fleets"): what the player does for his own side, the other
 * side's staff does for its. It never forms a fleet, nor changes a fleet's commander, on the player's side.
 */

type Kind = NonNullable<FleetState['staff']>

/** The navy whose forces a side's staff puts in fleets. One per line, in name order. */
const FLEET_NAVY: Record<Side, Navy> = {
  allies: 'unitedStates',
  japan: 'japan',
}

/** The staff forms a fleet when this many task forces of a kind are at sea on operations at once: a level over one is none. */
const FORCES_FOR_A_FLEET = 2

/** The day Japan's carriers were made the Third Fleet: the First Air Fleet until then (`src/data/admirals/nagumo.json`). */
const THIRD_FLEET_FROM = '1942-07-14'

/** What a side's fleet of a kind is called, in turn where history called it by turns. */
function namesFor(side: Side, kind: Kind, time: number): readonly [string, ...string[]] {
  if (side === 'allies') return kind === 'striking' ? ['Third Fleet', 'Fifth Fleet'] : ['Seventh Fleet']
  if (kind === 'landing') return ['Second Fleet']
  return time < timeOfDate(THIRD_FLEET_FROM) ? ['First Air Fleet'] : ['Third Fleet']
}

/** The orders a commander of the staff's gives his fleet, by his character: he never orders it to avoid battle. */
export function characterOrders(record: Admiral): FleetOrders {
  const { aggression, prudence } = record.traits
  return {
    posture: aggression >= 4 ? 'seek' : 'hold',
    risk: prudence >= 4 ? 'low' : prudence <= 2 ? 'high' : 'medium',
    objectives: record.aviator ? ['carriers'] : [],
  }
}

/** The kind of the staff's fleets a task force belongs in: one with carriers in the striking fleet, another on operations in the landing fleet, and none for the rest. */
function kindOf(world: World, taskForce: TaskForce): Kind | undefined {
  if (!taskForce.mission || !FLAG_MISSIONS.has(taskForce.mission.kind) || navyOf(world, taskForce) !== FLEET_NAVY[taskForce.side] || !flagCommand(world, taskForce)) return undefined
  return taskForce.shipIds.some(id => CARRIER_TYPES.has(classOf(world.data, id)?.type ?? 'transport')) ? 'striking' : 'landing'
}

/**
 * The admiral the staff gives a fleet: of its navy, a vice admiral or higher whose flag is not at sea, the highest
 * grade first, so full admirals are fleet commanders; then a carrier admiral for the striking fleet and another for
 * the landing fleet; then the least strained, the longest ashore and the senior. One who holds a command ashore only
 * if he is a full admiral, whose command was the fleet's.
 */
function candidate(state: SimState, world: World, fleet: FleetState): AdmiralState | undefined {
  const ships = shipsById(state)
  const fit = (admiral: AdmiralState): number[] => {
    const record = world.data.admirals[admiral.id]
    return [-ADMIRAL_RANKS.indexOf(admiral.rank), record && carrierAdmiral(world, record) === (fleet.staff === 'striking') ? 0 : 1, Math.round(admiral.strain * 20), admiral.ashoreSince]
  }
  return state.admirals
    .filter(admiral => {
      const record = world.data.admirals[admiral.id]
      if (admiral.side !== fleet.side || record?.navy !== FLEET_NAVY[fleet.side] || ADMIRAL_RANKS.indexOf(admiral.rank) < ADMIRAL_RANKS.indexOf('viceAdmiral')) return false
      if (admiral.strain >= STAFF_RESTS_AT || cannotCommandFleet(state, admiral) !== undefined || fleetHeldBy(state, admiral.id)) return false
      if (shoreCommand(record, state.time) && admiral.rank !== 'admiral') return false
      return admiral.flagship === undefined || ships.get(admiral.flagship)?.taskForceId === undefined
    })
    .map(admiral => ({ admiral, fit: fit(admiral) }))
    .sort((a, b) => a.fit.map((each, index) => each - (b.fit[index] ?? 0)).find(each => each !== 0) ?? compareSeniority(a.admiral, b.admiral))[0]?.admiral
}

/** The staff gives a fleet to an admiral, who commands it from ashore: its task forces last one operation, and a flag in one would be back in port within weeks. */
function appoint(state: SimState, world: World, fleet: FleetState, admiral: AdmiralState): void {
  const record = world.data.admirals[admiral.id]
  const base = ashoreBase(state, world, admiral)
  const flag = base === undefined || shoreCommand(record, state.time) ? undefined : { baseId: base }
  appointFleetCommander(state, world, fleet.side, fleet.id, admiral.id, flag)
  settleFleets(state, world)
}

/** The staff changes a fleet's commander when his turn is up or he is worn, and another is there to take it: the one next in turn, if he is fit to. */
function rotate(state: SimState, world: World, fleet: FleetState): void {
  if (fleet.incoming !== undefined) return
  const office = fleet.commander && findAdmiral(state, fleet.side, fleet.commander.admiral)
  const kept = office && fleet.commander && !fleet.commander.acting && (shoreCommand(world.data.admirals[office.id], state.time) !== undefined || (state.time - fleet.commander.since < TURN_SECONDS && office.strain < STAFF_RESTS_AT))
  if (kept) return
  const next = fleet.next && findAdmiral(state, fleet.side, fleet.next.admiral)
  const relief = next && next.flagship === undefined && next.strain < STAFF_RESTS_AT && cannotCommandFleet(state, next) === undefined ? next : candidate(state, world, fleet)
  if (!relief) return
  if (office && !fleet.commander?.acting && fleet.staff) {
    const names = namesFor(fleet.side, fleet.staff, state.time)
    fleet.next = { admiral: relief.id, name: names.find(name => name !== fleet.name && !state.fleets.some(other => other.side === fleet.side && other.name === name)) ?? names[0] }
  }
  appoint(state, world, fleet, relief)
}

/** Once an hour: the other side's staff puts the forces it has on operations in its fleets, forming one where it needs it, and gives each fleet its commander and orders. */
export function hourOfFleetStaff(state: SimState, world: World): void {
  for (const side of SIDES) {
    if (side === state.human) continue
    const forces: Record<Kind, TaskForce[]> = { landing: [], striking: [] }
    for (const taskForce of state.taskForces) {
      const kind = taskForce.side === side ? kindOf(world, taskForce) : undefined
      if (kind) forces[kind].push(taskForce)
    }
    for (const kind of ['landing', 'striking'] as const) {
      let fleet = state.fleets.find(each => each.side === side && each.staff === kind)
      if (!fleet) {
        if (forces[kind].length < FORCES_FOR_A_FLEET) continue
        const asked: FleetState = { id: 0, side, name: '', orders: { posture: 'hold', risk: 'medium', objectives: [] }, inPort: [], staff: kind }
        // With nobody to command it there is no fleet to form.
        if (!candidate(state, world, asked) || formFleet(state, side, namesFor(side, kind, state.time)[0]) !== undefined) continue
        fleet = state.fleets[state.fleets.length - 1] as FleetState
        fleet.staff = kind
      }
      for (const taskForce of forces[kind]) taskForce.fleetId = fleet.id
      rotate(state, world, fleet)
      const record = fleet.commander && world.data.admirals[fleet.commander.admiral]
      if (record) fleet.orders = characterOrders(record)
    }
  }
}
