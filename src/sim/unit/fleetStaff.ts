import type { Admiral, Navy, ShipType } from '../data/schema.ts'
import { timeOfDate } from '../data/check.ts'
import { ADMIRAL_RANKS } from '../data/schema.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import type { SimState, World } from '../state.ts'
import { type AdmiralState, CARRIER_TYPES, FLAG_MISSIONS, STAFF_RESTS_AT, ashoreBase, carrierAdmiral, compareSeniority, findAdmiral, flagCommand, flagshipFor, forceOf, inAction, navyOf, shoreCommand, tonsOf } from './admiral.ts'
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

/**
 * What each of the staff's fleets was called, from and until which day (`doc/data/sources.md`, "Fleets"): in turn where
 * history called it by turns. Outside these days no such fleet had a name, and it goes by a plain description.
 */
const NAMES: Record<Side, Record<Kind, readonly { from: string; until?: string; names: readonly [string, ...string[]] }[]>> = {
  allies: {
    landing: [{ from: '1943-03-15', names: ['Seventh Fleet'] }],
    striking: [{ from: '1943-03-15', until: '1944-04-26', names: ['Third Fleet'] }, { from: '1944-04-26', names: ['Third Fleet', 'Fifth Fleet'] }],
  },
  japan: {
    landing: [{ from: '1941-04-10', until: '1945-04-20', names: ['Second Fleet'] }],
    striking: [{ from: '1941-04-10', until: '1942-07-14', names: ['First Air Fleet'] }, { from: '1942-07-14', until: '1944-11-15', names: ['Third Fleet'] }],
  },
}
const DESCRIBED: Record<Kind, readonly [string]> = { landing: ['Landing and covering forces'], striking: ['Carrier forces'] }

/** What a side's fleet of a kind is called on a day: the names it takes by turns. */
export function namesFor(side: Side, kind: Kind, time: number): readonly [string, ...string[]] {
  return NAMES[side][kind].find(each => timeOfDate(each.from) <= time && (each.until === undefined || time < timeOfDate(each.until)))?.names ?? DESCRIBED[kind]
}

/** A fleet of the staff's takes the name of the day when its own has not come into use, or has gone out of it. */
function nameOfTheDay(state: SimState, fleet: FleetState): void {
  if (!fleet.staff) return
  const names = namesFor(fleet.side, fleet.staff, state.time)
  if (!names.includes(fleet.name)) fleet.name = names[0]
  if (fleet.next && !names.includes(fleet.next.name)) fleet.next.name = names.find(name => name !== fleet.name) ?? names[0]
}

/** The orders a commander of the staff's gives his fleet by his character alone: he never orders it to avoid battle. */
export function characterOrders(record: Admiral): FleetOrders {
  const { aggression, prudence } = record.traits
  return {
    posture: aggression >= 4 ? 'seek' : 'hold',
    risk: prudence >= 4 ? 'low' : prudence <= 2 ? 'high' : 'medium',
    objectives: record.aviator ? ['carriers'] : [],
  }
}

/** The aircraft each side has in its carriers. A staff knows the enemy's order of battle (`ai/carriers.ts`). */
function carrierAircraft(state: SimState, world: World): Record<Side, number> {
  const count: Record<Side, number> = { allies: 0, japan: 0 }
  for (const squadron of state.squadrons) {
    if ('shipId' in squadron.home && CARRIER_TYPES.has(classOf(world.data, squadron.home.shipId)?.type ?? 'transport')) count[squadron.side] += squadron.strength
  }
  return count
}

/**
 * The orders that suit the fleet's task and strength (`doc/admirals.md`, "The staff's fleets"). A landing fleet has
 * landings to cover, and does not leave them to look for a fight, as Spruance would not at Saipan. The striking fleet
 * seeks battle under a bold commander only while its side has at least as many aircraft in carriers as the enemy, and
 * runs high risks only then.
 */
export function ordersFor(kind: Kind, record: Admiral, own: number, enemy: number): FleetOrders {
  const orders = characterOrders(record)
  if (kind === 'striking' && own >= enemy) return orders
  return { ...orders, posture: 'hold', risk: orders.risk === 'high' ? 'medium' : orders.risk }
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

/** A flagship fit for a fleet commander and his staff: a heavy cruiser or heavier, as Kondo's Atago, Nagumo's Shokaku and Spruance's Indianapolis were. One per line, in name order. */
const FLEET_FLAGSHIPS: ReadonlySet<ShipType> = new Set([
  'battlecruiser',
  'battleship',
  'fleetCarrier',
  'heavyCruiser',
  'lightCarrier',
])

/** A main force has this many such ships: a cruiser out alone, or with destroyers, is a detachment. */
const HEAVY_SHIPS_IN_A_MAIN_FORCE = 2

/**
 * The fleet's main force: the heaviest of its forces of its own kind on operations, out of action, with a ship fit to
 * fly its commander's flag. A sortie from port against a passing contact is none.
 */
function mainForce(state: SimState, world: World, fleet: FleetState): TaskForce | undefined {
  let best: { taskForce: TaskForce; tons: number } | undefined
  for (const taskForce of state.taskForces) {
    if (taskForce.fleetId !== fleet.id || kindOf(world, taskForce) !== fleet.staff || taskForce.mission?.kind === 'intercept' || inAction(state, taskForce)) continue
    const flagship = flagshipFor(state, world, taskForce)
    const type = flagship === undefined ? undefined : classOf(world.data, flagship)?.type
    if (type === undefined || !FLEET_FLAGSHIPS.has(type)) continue
    const heavy = taskForce.shipIds.filter(id => FLEET_FLAGSHIPS.has(classOf(world.data, id)?.type ?? 'transport'))
    if (heavy.length < HEAVY_SHIPS_IN_A_MAIN_FORCE) continue
    const tons = heavy.reduce((sum, id) => sum + tonsOf(world, id), 0)
    if (!best || tons > best.tons) best = { taskForce, tons }
  }
  return best?.taskForce
}

/** The staff gives a fleet to an admiral. He goes to sea in its main force if it has one out, else waits ashore for one to sail; one who holds a command ashore commands from there. */
function appoint(state: SimState, world: World, fleet: FleetState, admiral: AdmiralState): void {
  const main = mainForce(state, world, fleet)
  const base = ashoreBase(state, world, admiral)
  const flag = shoreCommand(world.data.admirals[admiral.id], state.time) ? undefined : main ? { taskForceId: main.id } : base === undefined ? undefined : { baseId: base }
  appointFleetCommander(state, world, fleet.side, fleet.id, admiral.id, flag)
  settleFleets(state, world)
}

/** A fleet commander ashore, or whose flagship lies in port or has left the fleet, hoists his flag in its main force when it sails. */
function goToSea(state: SimState, world: World, fleet: FleetState): void {
  const office = fleet.commander && !fleet.commander.acting && fleet.incoming === undefined ? findAdmiral(state, fleet.side, fleet.commander.admiral) : undefined
  if (!office || office.travel || shoreCommand(world.data.admirals[office.id], state.time) || forceOf(state, office)?.fleetId === fleet.id) return
  const main = mainForce(state, world, fleet)
  if (main) appointFleetCommander(state, world, fleet.side, fleet.id, office.id, { taskForceId: main.id })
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
  const aircraft = carrierAircraft(state, world)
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
      nameOfTheDay(state, fleet)
      rotate(state, world, fleet)
      goToSea(state, world, fleet)
      const record = fleet.commander && world.data.admirals[fleet.commander.admiral]
      if (record) fleet.orders = ordersFor(kind, record, aircraft[side], aircraft[side === 'allies' ? 'japan' : 'allies'])
    }
  }
}
