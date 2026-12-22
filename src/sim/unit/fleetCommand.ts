import { tell } from '../detect/messages.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import type { SimState, World } from '../state.ts'
import { type AdmiralState, OBJECTIVES, POSTURES, RISKS, RELIEVED_SECONDS, ashoreBase, comeAshore, compareSeniority, findAdmiral, flagsIn, flagshipFor, forceOf, harbourOf, inAction, nearestHarbour, sendOff, shoreCommand, titleOf, tonsOf, whereIs } from './admiral.ts'
import { DEFAULT_FLEET_ORDERS, type FleetOrders, type FleetState, TURN_SECONDS, fleetHeldBy } from './fleet.ts'
import type { Side, TaskForce } from './taskForce.ts'

/**
 * What a side does with its fleets (`doc/admirals.md`, "Fleets"): forms and names them, puts task forces in them,
 * gives each a commander and orders, and hands it from one admiral to the next.
 */

/** Where a fleet commander is to fly his flag: in one of his task forces, or ashore at a base. */
export type FleetFlag = { taskForceId: number } | { baseId: string }

/** A fleet's name is no longer than this. */
export const FLEET_NAME_LENGTH = 40

function findFleet(state: SimState, side: Side, id: number): FleetState | undefined {
  return state.fleets.find(fleet => fleet.id === id && fleet.side === side)
}

/** Why a side can't call a fleet by a name, if it can't. `own`: the fleet being named, whose own names are free to it. */
function cannotName(state: SimState, side: Side, name: string, own?: FleetState): string | undefined {
  const wanted = name.trim()
  if (wanted === '') return 'A fleet needs a name.'
  if (wanted.length > FLEET_NAME_LENGTH) return `A fleet's name is no more than ${FLEET_NAME_LENGTH} letters.`
  const same = (other: string | undefined): boolean => other?.toLowerCase() === wanted.toLowerCase()
  if (state.fleets.some(fleet => fleet !== own && fleet.side === side && (same(fleet.name) || same(fleet.next?.name)))) return 'You have a fleet of that name.'
  return undefined
}

export function formFleet(state: SimState, side: Side, name: string): string | undefined {
  const cannot = cannotName(state, side, name)
  if (cannot) return cannot
  state.fleets.push({ id: state.nextId++, side, name: name.trim(), orders: { ...DEFAULT_FLEET_ORDERS, objectives: [] }, inPort: [] })
  return undefined
}

export function renameFleet(state: SimState, side: Side, fleetId: number, name: string): string | undefined {
  const fleet = findFleet(state, side, fleetId)
  if (!fleet) return 'No such fleet.'
  const cannot = cannotName(state, side, name, fleet)
  if (cannot) return cannot
  fleet.name = name.trim()
  return undefined
}

/** The fleet is no more: its task forces go by their own admirals' directives again, and its commander is free. */
export function disbandFleet(state: SimState, world: World, side: Side, fleetId: number): string | undefined {
  const fleet = findFleet(state, side, fleetId)
  if (!fleet) return 'No such fleet.'
  const holder = fleet.commander && findAdmiral(state, side, fleet.commander.admiral)
  for (const taskForce of state.taskForces) if (taskForce.fleetId === fleet.id) delete taskForce.fleetId
  state.fleets = state.fleets.filter(other => other !== fleet)
  if (holder) lowerFlagAshore(state, world, holder)
  return undefined
}

/** He no longer flies a flag ashore for a fleet: he is ashore there, free for a command, unless he holds one ashore in history. */
function lowerFlagAshore(state: SimState, world: World, admiral: AdmiralState): void {
  if (admiral.ashore?.flag && !shoreCommand(world.data.admirals[admiral.id], state.time)) admiral.ashore = { base: admiral.ashore.base }
}

/** The player puts a task force in a fleet, or takes it out of the one it is in. */
export function setTaskForceFleet(state: SimState, world: World, side: Side, taskForceId: number, fleetId: number | null): string | undefined {
  const taskForce = state.taskForces.find(candidate => candidate.id === taskForceId && candidate.side === side)
  if (!taskForce) return 'No such task force.'
  if (fleetId === null) {
    if (taskForce.fleetId === undefined) return 'It is in no fleet.'
    delete taskForce.fleetId
    return undefined
  }
  const fleet = findFleet(state, side, fleetId)
  if (!fleet) return 'No such fleet.'
  if (taskForce.shipIds.every(id => classOf(world.data, id)?.type === 'submarine')) return 'Submarines on patrol are in no fleet.'
  if (taskForce.convoy) return 'The staff runs that convoy.'
  taskForce.fleetId = fleet.id
  return undefined
}

/** Whether each objective is one, and given once. */
function objectivesStand(objectives: unknown): boolean {
  return Array.isArray(objectives) && new Set(objectives).size === objectives.length && objectives.every(objective => OBJECTIVES.includes(objective))
}

/** The player changes a fleet's orders: each field given is set. */
export function setFleetOrders(state: SimState, side: Side, fleetId: number, change: Partial<FleetOrders>): string | undefined {
  const fleet = findFleet(state, side, fleetId)
  if (!fleet) return 'No such fleet.'
  if (change.posture !== undefined && !POSTURES.includes(change.posture)) return 'No such posture.'
  if (change.risk !== undefined && !RISKS.includes(change.risk)) return 'No such risk.'
  if (change.objectives !== undefined && !objectivesStand(change.objectives)) return 'Each objective once, from carriers, transports and warships.'
  fleet.orders = {
    posture: change.posture ?? fleet.orders.posture,
    risk: change.risk ?? fleet.orders.risk,
    objectives: change.objectives ? [...change.objectives] : fleet.orders.objectives,
  }
  return undefined
}

/**
 * Whether an admiral could be given a fleet now, and if not why. One who holds a command ashore can: he commands the
 * fleet from there, as Halsey did the Third Fleet from Nouméa.
 */
export function cannotCommandFleet(state: SimState, admiral: AdmiralState): string | undefined {
  if (admiral.killed) return 'He was killed in action.'
  if (admiral.leave) return admiral.leave.until === undefined ? 'He has left the fleet.' : 'He is on leave.'
  if (admiral.relieved !== undefined && state.time - admiral.relieved < RELIEVED_SECONDS) return 'He was relieved of his last command less than 60 days ago.'
  const held = fleetHeldBy(state, admiral.id)
  // An acting commander can be confirmed in his fleet.
  if (held && !(held.commander?.admiral === admiral.id && held.commander.acting)) return held.incoming === admiral.id ? `He is to take over ${held.name}.` : `He commands ${held.name}.`
  if (admiral.travel) return 'He is on his way to his new post.'
  return undefined
}

/** The admiral whose turn is next, and what the fleet will be called while he has it. */
export function setNextInTurn(state: SimState, side: Side, fleetId: number, next: { admiralId: string; name: string } | null): string | undefined {
  const fleet = findFleet(state, side, fleetId)
  if (!fleet) return 'No such fleet.'
  if (next === null) {
    delete fleet.next
    return undefined
  }
  const admiral = findAdmiral(state, side, next.admiralId)
  if (!admiral) return 'No such admiral.'
  if (admiral.killed) return 'He was killed in action.'
  if (admiral.leave && admiral.leave.until === undefined) return 'He has left the fleet.'
  const held = fleetHeldBy(state, admiral.id)
  if (held) return held.incoming === admiral.id ? `He is to take over ${held.name}.` : `He commands ${held.name}.`
  if (state.fleets.some(other => other !== fleet && other.next?.admiral === admiral.id)) return 'He is next in turn for another fleet.'
  const cannot = cannotName(state, side, next.name, fleet)
  if (cannot) return cannot
  fleet.next = { admiral: admiral.id, name: next.name.trim() }
  return undefined
}

/** The ship a fleet commander hoists his flag in by default: the heaviest warship of the fleet at sea that flies none. */
function fleetFlagship(state: SimState, world: World, fleet: FleetState): { flagship: string; taskForce: TaskForce } | undefined {
  let best: { flagship: string; taskForce: TaskForce } | undefined
  for (const taskForce of state.taskForces) {
    if (taskForce.fleetId !== fleet.id || inAction(state, taskForce)) continue
    const flagship = flagshipFor(state, world, taskForce)
    if (flagship !== undefined && (!best || tonsOf(world, flagship) > tonsOf(world, best.flagship))) best = { flagship, taskForce }
  }
  return best
}

/**
 * An admiral is given a fleet, or the one in office shifts his flag. He goes to where he is to fly it: the ship or
 * base given, or, with neither, where he is if his flag flies in the fleet or he holds a command ashore, else the
 * fleet's heaviest warship at sea, else ashore. The one in office keeps the fleet until he takes it over.
 */
export function appointFleetCommander(state: SimState, world: World, side: Side, fleetId: number, admiralId: string, flag?: FleetFlag): string | undefined {
  const fleet = findFleet(state, side, fleetId)
  if (!fleet) return 'No such fleet.'
  const admiral = findAdmiral(state, side, admiralId)
  if (!admiral) return 'No such admiral.'
  const inOffice = fleet.commander?.admiral === admiral.id && !fleet.commander.acting
  if (inOffice && !flag) return 'He already commands it.'
  const cannot = inOffice ? (admiral.travel ? 'He is on his way to his new post.' : undefined) : cannotCommandFleet(state, admiral)
  if (cannot) return cannot
  const coming = fleet.incoming === undefined ? undefined : findAdmiral(state, side, fleet.incoming)
  if (coming) return `${titleOf(world, coming)} is on his way to take it over.`
  const own = forceOf(state, admiral)
  const shore = shoreCommand(world.data.admirals[admiral.id], state.time)
  if (shore && flag) return `He holds a command ashore, and will command from there: ${shore.command}.`

  let to: { flagship: string; taskForce: TaskForce } | { base: string } | undefined
  if (flag && 'taskForceId' in flag) {
    const taskForce = state.taskForces.find(candidate => candidate.id === flag.taskForceId && candidate.side === side)
    if (!taskForce || taskForce.fleetId !== fleet.id) return 'That task force is not in the fleet.'
    if (own !== taskForce) {
      if (inAction(state, taskForce)) return 'It is in action.'
      const flagship = flagshipFor(state, world, taskForce)
      if (flagship === undefined) return 'It has no warship that doesn\'t already fly a flag.'
      to = { flagship, taskForce }
    } else if (inOffice) return 'His flag flies there already.'
  } else if (flag) {
    if (!harbourOf(state, world, side, flag.baseId)) return 'Not a harbour of his side\'s with no enemy ashore.'
    if (inOffice && admiral.flagship === undefined && admiral.ashore?.base === flag.baseId) return 'His flag flies there already.'
    if (admiral.flagship !== undefined || ashoreBase(state, world, admiral) !== flag.baseId) to = { base: flag.baseId }
  } else if (!shore && own?.fleetId !== fleet.id) {
    to = fleetFlagship(state, world, fleet)
    if (!to && own) {
      const at = whereIs(state, world, admiral)
      const base = at && nearestHarbour(state, world, side, at)
      if (!base) return 'Your side holds no harbour for his flag.'
      to = { base }
    }
  }
  if (to && inAction(state, own)) return 'His own force is in action.'

  delete admiral.relieved
  // Before he goes: a man on his way to fly a fleet's flag is not on his way to command the force it flies in.
  if (!inOffice) fleet.incoming = admiral.id
  if (to && 'flagship' in to) sendOff(state, world, admiral, to.taskForce.position, { flagship: to.flagship, taskForceId: to.taskForce.id })
  else if (to) sendOff(state, world, admiral, world.data.bases[to.base]?.position, { base: to.base })
  return undefined
}

/** A fleet's own flag officer at sea of the highest seniority, who takes it over when its commander is lost: none who holds another fleet. */
function seniorIn(state: SimState, fleet: FleetState): AdmiralState | undefined {
  return state.taskForces.filter(taskForce => taskForce.fleetId === fleet.id)
    .flatMap(taskForce => flagsIn(state, taskForce))
    .filter(admiral => admiral.relieved === undefined && !fleetHeldBy(state, admiral.id))
    .sort(compareSeniority)[0]
}

/** The incoming admiral takes the fleet over from the one in office, who goes ashore, next in turn where the fleet is held in turns. */
function takeOver(state: SimState, world: World, fleet: FleetState, admiral: AdmiralState): void {
  const office = fleet.commander
  const outgoing = office && office.admiral !== admiral.id ? findAdmiral(state, fleet.side, office.admiral) : undefined
  const was = fleet.name
  const turn = fleet.next?.admiral === admiral.id ? fleet.next : undefined
  delete fleet.incoming
  fleet.commander = { admiral: admiral.id, since: state.time }
  if (turn) {
    delete fleet.next
    if (outgoing && !office?.acting) fleet.next = { admiral: outgoing.id, name: was }
    fleet.name = turn.name
  }
  if (outgoing && !office?.acting) {
    // On his way to shift his flag, he stops: he is ashore at his navy's home port.
    delete outgoing.travel
    if (outgoing.flagship !== undefined) comeAshore(state, world, outgoing)
    else lowerFlagAshore(state, world, outgoing)
  }
  if (fleet.side !== state.human) return
  const from = outgoing ? ` from ${titleOf(world, outgoing)}` : ''
  tell(state, { side: fleet.side, kind: 'admiral', fleetId: fleet.id, detail: `${titleOf(world, admiral)} has taken over ${was}${from}${fleet.name !== was ? `; it is now ${fleet.name}` : ''}.` })
}

/** The commander in office is gone: the senior flag officer in the fleet's task forces acts, or it has none. */
function succeed(state: SimState, world: World, fleet: FleetState, lost: AdmiralState | undefined): void {
  const acting = seniorIn(state, fleet)
  if (acting) fleet.commander = { admiral: acting.id, since: state.time, acting: true }
  else delete fleet.commander
  if (fleet.side !== state.human) return
  const gone = lost ? `${titleOf(world, lost)} no longer commands ${fleet.name}` : `${fleet.name} has no commander`
  tell(state, { side: fleet.side, kind: 'admiral', fleetId: fleet.id, detail: acting ? `${gone}. ${titleOf(world, acting)}, the senior flag officer in it, is acting commander, and its orders stand.` : `${gone}, and there is no flag officer in it to act: its task forces go by their own directives until it has a commander.` })
}

/** Whether an admiral can hold a fleet no longer: killed, on leave or gone from the theatre, or relieved. */
function outOfOffice(admiral: AdmiralState | undefined): boolean {
  return !admiral || admiral.killed !== undefined || admiral.leave !== undefined || admiral.relieved !== undefined
}

/**
 * Brings every fleet's command up to date: one who has reached his post takes over once the man in office is out of
 * action, one lost is succeeded, and the player is told once when a commander's turn is up. Changes nothing with
 * nothing to change.
 */
export function settleFleets(state: SimState, world: World): void {
  if (state.fleets.length === 0) return
  const ships = shipsById(state)
  for (const fleet of state.fleets) {
    const find = (id: string | undefined): AdmiralState | undefined => (id === undefined ? undefined : findAdmiral(state, fleet.side, id))
    const next = find(fleet.next?.admiral)
    if (fleet.next && (!next || next.killed || (next.leave && next.leave.until === undefined))) delete fleet.next
    if (fleet.commander && outOfOffice(find(fleet.commander.admiral))) succeed(state, world, fleet, find(fleet.commander.admiral))
    if (fleet.incoming !== undefined) {
      const incoming = find(fleet.incoming)
      const office = find(fleet.commander?.admiral)
      if (outOfOffice(incoming)) {
        delete fleet.incoming
        if (fleet.side === state.human && incoming) tell(state, { side: fleet.side, kind: 'admiral', fleetId: fleet.id, detail: `${titleOf(world, incoming)} will not take over ${fleet.name} after all.` })
      } else if (incoming && !incoming.travel && !(office && inAction(state, forceOf(state, office)))) takeOver(state, world, fleet, incoming)
    }
    const office = find(fleet.commander?.admiral)
    // Ashore, he commands from there with his flag flying.
    if (office && !fleet.commander?.acting && office.flagship === undefined && !office.travel && !office.ashore?.flag) {
      const base = ashoreBase(state, world, office)
      if (base) office.ashore = { base, flag: true }
    }
    if (office && fleet.commander && fleet.side === state.human && !fleet.commander.acting && !fleet.commander.prompted && fleet.incoming === undefined && state.time - fleet.commander.since >= TURN_SECONDS) {
      fleet.commander.prompted = true
      const relief = find(fleet.next?.admiral)
      tell(state, { side: fleet.side, kind: 'rotationDue', fleetId: fleet.id, detail: `${titleOf(world, office)} has commanded ${fleet.name} for ${Math.floor((state.time - fleet.commander.since) / 86_400)} days and is due to be relieved.${relief ? ` ${titleOf(world, relief)} is next in turn.` : ' Nobody is next in turn.'}` })
    }
    if (fleet.inPort.length > 0) fleet.inPort = fleet.inPort.filter(id => ships.get(id)?.base !== undefined && !ships.get(id)?.sunk)
  }
}

/** Once an hour, after the admirals have reached their posts (`hourOfAdmirals`). */
export function hourOfFleets(state: SimState, world: World): void {
  settleFleets(state, world)
}
