import { portNow, recordNow } from './data/ports.ts'
import { cannotRebuild, startRebuild, syncRebuilds } from './logistics/rebuild.ts'
import { keepShip, recallHeard } from './logistics/recall.ts'
import { deferRefit, refitDue } from './logistics/refit.ts'
import { cancelFlight, deckOf, hasCarriers, planFlight, rolesOf, roomAboard, strikePace } from './air/flights.ts'
import { PATROL_FT } from './air/height.ts'
import { holdStrike, planStrike } from './air/planStrike.ts'
import { isHeld } from './air/readiness.ts'
import { setSpecialAttack } from './air/special.ts'
import { flownByStaff, homeInfo, homeKey } from './air/squadrons.ts'
import { strikeAim, tooOldToStrike } from './air/aim.ts'
import { armsFor } from './air/torpedoStock.ts'
import { resume } from './air/wind.ts'
import type { FlightPart, Home, Load } from './air/types.ts'
import { orderLook } from './intel/looks.ts'
import type { BaseTarget, ShoreTarget } from './land/targets.ts'
import { orderLanding } from './land/invasion.ts'
import { startMarch, turnMarch } from './land/march.ts'
import { ALONGSIDE_NMI, type Loading, cannotJoin, divideWork, enterPort, formTaskForce, inBattle, joinTaskForces, newTaskForce, spell } from './logistics/convoy.ts'
import { moveFlotilla } from './logistics/flotilla.ts'
import { maxSpeedKnots, shipsById, towingKnots } from './logistics/fuel.ts'
import { decideDryShip } from './logistics/dryShip.ts'
import { fuelWarning } from './logistics/reach.ts'
import { orderPassage, patchedKnots } from './logistics/passage.ts'
import { cancelRendezvous, makesMeeting, orderRendezvous } from './logistics/rendezvous.ts'
import { ordersAt, routeToBase } from './logistics/standOff.ts'
import { OFF_BASE_NMI, settleCargo, splitCargo } from './logistics/supply.ts'
import { orderTakeOff } from './land/takeOff.ts'
import { UNLOADING_LABELS, hoursToUnload } from './logistics/unloading.ts'
import { endBombardment, orderBombardment } from './combat/bombard.ts'
import { setLandOrders } from './ai/ashore.ts'
import { rulePlan } from './ai/plans.ts'
import { sailHome } from './ai/theatre.ts'
import type { ShipState, SimState, World } from './state.ts'
import { condition, decide, modelOf } from './combat/damage.ts'
import { decideDisabled, heldByDisabled } from './combat/disabled.ts'
import { launchTorpedoes, tubesOf } from './combat/torpedo.ts'
import { type Directive, assignAdmiral, flyFlagAshore, promoteAdmiral, relieveAdmiral, restAdmiral, setDirective } from './unit/admiral.ts'
import type { FleetOrders } from './unit/fleet.ts'
import { type FleetFlag, appointFleetCommander, disbandFleet, formFleet, renameFleet, setFleetOrders, setNextInTurn, setTaskForceFleet, settleFleets } from './unit/fleetCommand.ts'
import { DISABLED_CHOICES, DRY_SHIP_CHOICES, type DisabledChoice, type DryShipChoice, FORMATIONS, type Formation, MAX_SPEED_KNOTS, type Side, type TaskForce } from './unit/taskForce.ts'
import { lightAt, sunAltitude } from './world/sky.ts'
import { type Position, distanceNmi } from './world/geometry.ts'
import { findRoute } from './world/pathfinding.ts'

/**
 * Every order a player or the AI can give. One member per line, in name order: each feature adds its own
 * (see CLAUDE.md, "Lists that grow").
 */
export type Command =
  | { type: 'AppointFleetCommander'; fleetId: number; admiralId: string; flag?: FleetFlag }
  | { type: 'AssignAdmiral'; admiralId: string; taskForceId: number }
  | { type: 'CancelFlight'; flightId: number }
  | { type: 'ClearRoute'; taskForceId: number }
  | { type: 'Decide'; shipId: string; decisionId: number; accept: boolean }
  | { type: 'DecideDisabledShip'; taskForceId: number; decisionId: number; choice: DisabledChoice; staff?: boolean }
  | { type: 'DecideDryShip'; taskForceId: number; decisionId: number; choice: DryShipChoice; staff?: boolean }
  | { type: 'DeferRefit'; shipId: string; defer: boolean }
  | { type: 'DetachShips'; taskForceId: number; shipIds: string[]; name: string }
  | { type: 'DisbandFleet'; fleetId: number }
  | { type: 'EnterPort'; taskForceId: number; base: string }
  | { type: 'FireTorpedoes'; shipId: string }
  | { type: 'FlyFlagAshore'; admiralId: string; baseId: string }
  | { type: 'FormFleet'; name: string }
  | { type: 'FormTaskForce'; base: string; shipIds: string[]; name: string; loading?: Loading }
  | { type: 'HoldStrike'; squadrons: FlightPart[]; load: Load }
  | { type: 'JoinTaskForce'; taskForceId: number; intoId: number }
  | { type: 'JudgeClaim'; claimId: number; believed: boolean }
  | { type: 'KeepShip'; shipId: string; keep: boolean }
  | { type: 'Land'; taskForceId: number; base: string }
  | { type: 'LaunchTorpedoes'; taskForceId: number }
  | { type: 'March'; base: string; to: string; units?: string[] }
  | { type: 'MoveFlotilla'; flotillaId: number; base: string; suppliesTons?: number; men?: number }
  | { type: 'OrderBaseAttack'; squadrons: FlightPart[]; baseId: string; what: BaseTarget; approach?: 'high' | 'low' }
  | { type: 'OrderBombardment'; taskForceId: number; baseId: string; what?: ShoreTarget; stop?: true }
  | { type: 'OrderLook'; squadronId: number; aircraft: number; baseId: string }
  | { type: 'OrderSearch'; squadronId: number; aircraft: number; fromBearing: number; toBearing: number; rangeNmi: number }
  | { type: 'OrderStrike'; squadrons: FlightPart[]; contactId: number; approach?: 'high' | 'low' }
  | { type: 'OrderTransfer'; squadrons: FlightPart[]; home: Home }
  | { type: 'PatchShip'; shipId: string; patch: boolean }
  | { type: 'PromoteAdmiral'; admiralId: string }
  | { type: 'Rebuild'; shipId: string; class: string }
  | { type: 'Rendezvous'; taskForceId: number; withId?: number; fromBase?: string; at?: Position; cancel?: boolean; staff?: boolean }
  | { type: 'ReleaseConn'; shipId: string }
  | { type: 'RelieveAdmiral'; admiralId: string }
  | { type: 'RenameFleet'; fleetId: number; name: string }
  | { type: 'RestAdmiral'; admiralId: string }
  | { type: 'RulePlan'; planId: number; ruling: 'go' | 'hold' | null }
  | { type: 'SetAirOrders'; home: Home; cap?: number; capFt?: number | null; lowCap?: number; staff?: boolean }
  | { type: 'SetBattleOrders'; taskForceId: number; orders: BattleOrdersChange }
  | { type: 'SetDirective'; admiralId: string; directive: Partial<Directive> }
  | { type: 'SetFleetOrders'; fleetId: number; orders: Partial<FleetOrders> }
  | { type: 'SetFlightOpsCourse'; taskForceId: number; course: 'automatic' | 'hold' }
  | { type: 'SetHelm'; shipId: string; heading: number; speedKnots: number }
  | { type: 'SetLandOrders'; base: string; attack: boolean | null }
  | { type: 'SetMission'; taskForceId: number; mission: { kind: 'intercept'; contactId: number } | { kind: 'retire'; base: string } | null }
  | { type: 'SetNextInTurn'; fleetId: number; next: { admiralId: string; name: string } | null }
  | { type: 'SetPatrol'; taskForceId: number; patrol: { centre: Position; radiusNmi: number; targets: 'merchants' | 'warships' } | null }
  /** `base`: sent to a base, and not to a point at sea; off an enemy's it stops short (`logistics/standOff.ts`), but for `rightIn`. */
  | { type: 'SetRoute'; taskForceId: number; destination: Position; base?: string; rightIn?: true }
  | { type: 'SetSpecialAttack'; authorised: boolean }
  | { type: 'SetSpeed'; taskForceId: number; knots: number }
  | { type: 'SetStaff'; what: keyof SimState['staff']; on: boolean }
  | { type: 'SetTarget'; shipId: string; mark: number | null }
  | { type: 'SetTaskForceFleet'; taskForceId: number; fleetId: number | null }
  | { type: 'TakeConn'; shipId: string }
  | { type: 'TakeMenOff'; taskForceId: number; stop?: true }
  | { type: 'TurnMarch'; marchId: number; order: 'back' | 'halt' | 'on' }

/** A change to a task force's battle orders: each field given is set, and `null` clears it. */
export interface BattleOrdersChange {
  auto?: boolean
  formation?: Formation | null
  heading?: number | null
  holdFire?: boolean
  /** At night: light every target, show no light, or (`null`) as the navy's doctrine has it. */
  lights?: 'dark' | 'illuminate' | null
  /** Its destroyers and escorts lay smoke. */
  smoke?: boolean
  speedKnots?: number | null
  /** The contact its ships are to fire on. */
  targetContactId?: number | null
}

export { ALONGSIDE_NMI }

/** An order is applied or refused; an applied one may carry a warning: one that leaves a force short of fuel, or, `about` unloading, one that takes hours. */
export type CommandResult = { ok: true; warning?: string; about?: 'unloading' } | { ok: false; reason: string }

const HELD_BY_DISABLED = 'It is lying by a disabled ship: tow her, sink her or leave her, or detach the ships with her.'

function refuse(reason: string): CommandResult {
  return { ok: false, reason }
}

function findTaskForce(state: SimState, side: Side, id: number): TaskForce | undefined {
  return state.taskForces.find(taskForce => taskForce.id === id && taskForce.side === side)
}

/**
 * Applies one side's command to the state, or refuses it with a reason. A side can only command its own forces.
 * Applied commands are logged, but for those the staff gives as the war runs: it gives them again in a replay.
 */
export function applyCommand(state: SimState, world: World, side: Side, command: Command, by?: 'staff'): CommandResult {
  syncRebuilds(state, world)
  const players = by !== 'staff' && side === state.human
  const before = players ? whoRuns(state, side) : undefined
  const result = apply(state, world, side, command)
  if (result.ok) {
    if (by !== 'staff') state.log.push({ time: state.time, command })
    if (before) airFollows(state, side, before)
    // A fleet whose commander this order took is held by the next man at once.
    settleFleets(state, world)
    // A force the player has given an order to is no longer one the war opened with and left alone (`doc/ai.md`).
    if ('taskForceId' in command && side === state.human && !('staff' in command && command.staff)) {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (taskForce) delete taskForce.opening
    }
  }
  return result
}

/** Which of the side's ships at sea are in forces the staff runs. */
function whoRuns(state: SimState, side: Side): Map<string, boolean> {
  return new Map(state.taskForces.flatMap(taskForce => (taskForce.side === side ? taskForce.shipIds.map(id => [id, taskForce.staff === true] as const) : [])))
}

/** A force's aircraft go with it: ships the player's order gave to the staff fly under it, and those it took back are the player's to fly. */
function airFollows(state: SimState, side: Side, before: ReadonlyMap<string, boolean>): void {
  const changed = [...whoRuns(state, side)].filter(([id, staff]) => before.has(id) && before.get(id) !== staff)
  for (const staff of [true, false]) flownByStaff(state, changed.flatMap(([id, now]) => (now === staff ? [id] : [])), staff)
}

/** An order that set a force's course or speed is warned of where it leaves the force without the fuel to get there. */
function warned(state: SimState, world: World, taskForce: TaskForce): CommandResult {
  const warning = fuelWarning(state, world, taskForce)
  return warning ? { ok: true, warning } : { ok: true }
}

/** The ships named, if each is one of the side's and there is at least one, none twice. */
function namedShips(state: SimState, side: Side, ids: readonly string[]): ShipState[] | undefined {
  if (ids.length === 0 || new Set(ids).size !== ids.length) return undefined
  const index = shipsById(state)
  const ships: ShipState[] = []
  for (const id of ids) {
    const ship = index.get(id)
    if (!ship || ship.side !== side) return undefined
    ships.push(ship)
  }
  return ships
}

/** One of the side's ships in a task force, which is the only kind a captain can be given orders on. */
function findShip(state: SimState, side: Side, id: string): ShipState | undefined {
  return state.ships.find(ship => ship.id === id && ship.side === side && ship.taskForceId !== undefined && !ship.sunk)
}

/** A command's result from the reason it was refused, if it was. */
function done(reason: string | undefined): CommandResult {
  return reason === undefined ? { ok: true } : refuse(reason)
}

function apply(state: SimState, world: World, side: Side, command: Command): CommandResult {
  if ('squadrons' in command && new Set(command.squadrons.map(part => `${part.squadronId}${part.special ? ' special' : ''}`)).size !== command.squadrons.length) return refuse('The same squadron was named twice.')
  switch (command.type) {
    case 'AppointFleetCommander':
      return done(appointFleetCommander(state, world, side, command.fleetId, command.admiralId, command.flag))
    case 'AssignAdmiral':
      return done(assignAdmiral(state, world, side, command.admiralId, command.taskForceId))
    case 'CancelFlight': {
      const flight = state.flights.find(candidate => candidate.id === command.flightId && candidate.side === side)
      if (!flight) return refuse('No such flight.')
      if (flight.phase === 'returning' || flight.phase === 'circling' || flight.phase === 'landing') return refuse('It is already on its way back.')
      if (flight.phase === 'launching') return refuse('It is taking off; recall it once it has formed up.')
      cancelFlight(state, flight)
      return { ok: true }
    }
    case 'ClearRoute': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      taskForce.route = []
      delete taskForce.unloading
      return { ok: true }
    }
    case 'Decide': {
      const ship = state.ships.find(candidate => candidate.id === command.shipId && candidate.side === side)
      if (!ship || !decide({ state, world }, ship, command.decisionId, command.accept)) return refuse('That decision is no longer waiting.')
      return { ok: true }
    }
    case 'DecideDisabledShip': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce || taskForce.disabled?.id !== command.decisionId) return refuse('That decision is no longer waiting.')
      if (!DISABLED_CHOICES.includes(command.choice)) return refuse('No such choice.')
      return done(decideDisabled(state, world, taskForce, command.choice))
    }
    case 'DecideDryShip': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce || taskForce.dryShip?.id !== command.decisionId) return refuse('That decision is no longer waiting.')
      if (!DRY_SHIP_CHOICES.includes(command.choice)) return refuse('No such choice.')
      const why = decideDryShip(state, world, taskForce, command.choice)
      return why === undefined ? warned(state, world, taskForce) : refuse(why)
    }
    case 'DeferRefit': {
      const ship = state.ships.find(each => each.id === command.shipId && each.side === side && !each.sunk)
      if (!ship) return refuse('No such ship.')
      if (!ship.refitting && !refitDue(state, world.data, ship)) return refuse('She has no refit due.')
      if (!command.defer && !ship.refitDeferred) return refuse('Her refit is not put off.')
      deferRefit(state, ship, command.defer)
      return { ok: true }
    }
    case 'DetachShips': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      if (command.name.trim() === '') return refuse('A task force needs a name.')
      const ships = namedShips(state, side, command.shipIds)
      if (!ships || ships.some(ship => ship.taskForceId !== taskForce.id)) return refuse('Those ships are not all in that task force.')
      if (ships.length === taskForce.shipIds.length) return refuse('Detaching every ship would leave no task force behind.')
      taskForce.shipIds = taskForce.shipIds.filter(id => !command.shipIds.includes(id))
      const detached = newTaskForce(state, world, side, command.name.trim(), taskForce.position, taskForce.heading, ships)
      detached.speedKnots = Math.min(taskForce.speedKnots, maxSpeedKnots(world.data, detached) ?? taskForce.speedKnots)
      splitCargo(state, world.data, taskForce, detached)
      divideWork(state, world, taskForce, detached)
      return { ok: true }
    }
    case 'DisbandFleet':
      return done(disbandFleet(state, world, side, command.fleetId))
    case 'EnterPort': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      const record = world.data.bases[command.base]
      const base = state.bases.find(held => held.id === command.base && held.side === side)
      if (!record || !base) return refuse('That is not one of your bases.')
      if (distanceNmi(taskForce.position, record.position) > ALONGSIDE_NMI) return refuse(`The task force must be within ${ALONGSIDE_NMI} nautical miles of the base to enter port.`)
      if (inBattle(state, taskForce.id)) return refuse('The task force is in battle: it can enter port once the firing has died away.')
      settleCargo(state, world.data, taskForce)
      const hours = hoursToUnload(state, world, taskForce, recordNow(record, base, state.time))
      delete taskForce.landing
      delete taskForce.takingOff
      const { name } = taskForce
      enterPort(state, world, taskForce, base)
      return hours > 0 ? { ok: true, warning: `Unloading ${UNLOADING_LABELS[recordNow(record, base, state.time).unloading.over]}: about ${spell(hours)}. ${name} goes in when it is empty.`, about: 'unloading' } : { ok: true }
    }
    case 'FireTorpedoes': {
      const ship = findShip(state, side, command.shipId)
      const found = ship && modelOf(world.data, ship.id)
      if (!ship?.conned || !found) return refuse('You do not have the conn of that ship.')
      const target = state.ships.find(candidate => candidate.id === ship.battle?.targetId)
      if (!ship.battle || !target?.battle) return refuse('She has no target.')
      tubesOf(ship, found.shipClass)
      const night = lightAt(state.time, ship.battle.position).daylight < 0.5
      if (launchTorpedoes(state, world, ship, found.shipClass, condition(found.shipClass, found.model, ship.damage), target, night) === 0) return refuse('No torpedoes bear on the target, or it is out of their range.')
      const engagement = state.engagements.find(candidate => candidate.taskForceIds.includes(ship.taskForceId as number))
      if (engagement) engagement.lastFire = state.time
      return { ok: true }
    }
    case 'FlyFlagAshore':
      return done(flyFlagAshore(state, world, side, command.admiralId, command.baseId))
    case 'FormFleet':
      return done(formFleet(state, side, command.name))
    case 'FormTaskForce': {
      const ships = command.shipIds.length === 0 ? [] : namedShips(state, side, command.shipIds)
      if (!ships) return refuse('Those ships are not all at that base.')
      const formed = formTaskForce(state, world, side, command.base, ships, command.name, command.loading)
      return typeof formed === 'string' ? refuse(formed) : { ok: true }
    }
    case 'HoldStrike': {
      const flight = holdStrike(state, world, side, command.squadrons, command.load)
      return typeof flight === 'string' ? refuse(flight) : { ok: true }
    }
    case 'JoinTaskForce': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      const into = findTaskForce(state, side, command.intoId)
      if (!taskForce || !into || taskForce === into) return refuse('No such task force.')
      if (distanceNmi(taskForce.position, into.position) > ALONGSIDE_NMI) return refuse(`The task forces must be within ${ALONGSIDE_NMI} nautical miles of each other to join.`)
      const cannot = cannotJoin(state, taskForce, into)
      if (cannot) return refuse(cannot)
      joinTaskForces(state, world, taskForce, into)
      return { ok: true }
    }
    case 'JudgeClaim': {
      const claim = state.estimates[side].claims.find(each => each.id === command.claimId)
      if (!claim) return refuse('No such claim.')
      if (command.believed) {
        delete claim.struck
        claim.held = true
      } else {
        claim.struck = 'player'
        delete claim.held
      }
      return { ok: true }
    }
    case 'KeepShip': {
      const ship = state.ships.find(each => each.id === command.shipId && each.side === side && !each.sunk)
      if (!ship) return refuse('No such ship.')
      if (recallHeard(state, world.data, ship) === undefined) return refuse('She is not recalled.')
      keepShip(ship, command.keep)
      return { ok: true }
    }
    case 'Land': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      const why = orderLanding(state, world, taskForce, command.base)
      return why === undefined ? { ok: true } : refuse(why)
    }
    case 'LaunchTorpedoes': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      if (!taskForce.battle) return refuse('The task force is not in action.')
      taskForce.orders = { ...taskForce.orders, launchOrdered: state.time }
      return { ok: true }
    }
    case 'March': {
      const march = startMarch(state, world, side, command.base, command.to, command.units)
      return typeof march === 'string' ? refuse(march) : { ok: true }
    }
    case 'MoveFlotilla': {
      const flotilla = state.flotillas.find(candidate => candidate.id === command.flotillaId && candidate.side === side)
      if (!flotilla) return refuse('No such flotilla.')
      const why = moveFlotilla(state, world, flotilla, command.base, command.suppliesTons, command.men)
      return why === undefined ? { ok: true } : refuse(why)
    }
    case 'OrderBaseAttack': {
      const base = state.bases.find(candidate => candidate.id === command.baseId)
      const record = world.data.bases[command.baseId]
      if (!base || !record) return refuse('No such base.')
      // At a base of the side's own, only the enemy's men ashore on it.
      if (base.side === side && (command.what !== 'troops' || !base.ashore)) return refuse('That is not an enemy base.')
      if (command.what === 'locks' && !record.canal) return refuse('There are no locks there.')
      if (command.what === 'patrol') {
        if (!record.airfield) return refuse('There is no airfield there.')
        const patrol = planFlight(state, world, side, { mission: 'cap', parts: command.squadrons, target: { baseId: command.baseId, what: 'patrol', position: { ...record.position } } })
        return typeof patrol === 'string' ? refuse(patrol) : { ok: true }
      }
      const flights = planStrike(state, world, side, { mission: 'baseAttack', parts: command.squadrons, ...(command.approach && { approach: command.approach }), target: { baseId: command.baseId, what: command.what, position: { ...record.position } } })
      return typeof flights === 'string' ? refuse(flights) : { ok: true }
    }
    case 'OrderBombardment': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      if (!command.stop) return done(orderBombardment(state, world, taskForce, command.baseId, command.what))
      endBombardment(state, world, taskForce)
      return { ok: true }
    }
    case 'OrderLook': {
      const flight = orderLook(state, world, side, { squadronId: command.squadronId, aircraft: command.aircraft, baseId: command.baseId })
      return typeof flight === 'string' ? refuse(flight) : { ok: true }
    }
    case 'OrderSearch': {
      const valid = [command.fromBearing, command.toBearing].every(bearing => Number.isFinite(bearing) && bearing >= 0 && bearing <= 360) && Number.isFinite(command.rangeNmi)
      if (!valid) return refuse('A search needs its two bearings, 0 to 360, and a range.')
      const flight = planFlight(state, world, side, { mission: 'search', parts: [{ squadronId: command.squadronId, count: command.aircraft }], search: { fromBearing: command.fromBearing % 360, toBearing: command.toBearing % 360, rangeNmi: command.rangeNmi } })
      return typeof flight === 'string' ? refuse(flight) : { ok: true }
    }
    case 'OrderStrike': {
      const contact = state.contacts.find(candidate => candidate.id === command.contactId && candidate.side === side)
      if (!contact) return refuse('No such contact.')
      const first = state.squadrons.find(squadron => squadron.id === command.squadrons[0]?.squadronId && squadron.side === side)
      const from = first && homeInfo(state, world, first.home)
      if (!from) return refuse('There is no such squadron.')
      if (tooOldToStrike(contact, state.time)) return refuse('The last report of them is too old to send a strike on.')
      // It is sent to where the contact should be when it gets there, run on from the last report.
      const parts = rolesOf(state, world, command.squadrons)
      if (parts.length === 0) return refuse('No aircraft were chosen.')
      const held = state.flights.some(flight => isHeld(flight) && first !== undefined && homeKey(flight.home) === homeKey(first.home))
      const pace = strikePace(deckOf(from), parts, 'strike', held)
      const bombs = strikeAim(contact, state.time, from.position, pace.knots, pace.deckSeconds)
      // A field's torpedoes take time to put on: where that would bring them there after dark, they take bombs.
      const arms = armsFor(state, world, from, command.squadrons, contact.estimate)
      const later = strikeAim(contact, state.time, from.position, pace.knots, pace.deckSeconds + arms.seconds)
      const inTime = arms.torpedoes && (arms.seconds === 0 || sunAltitude(state.time + pace.deckSeconds + arms.seconds + (distanceNmi(from.position, later) / pace.knots) * 3600, later) > 0)
      const position = inTime ? later : bombs
      const flights = planStrike(state, world, side, { mission: 'strike', parts: command.squadrons, ...(command.approach && { approach: command.approach }), ...(arms.torpedoes && { torpedoes: inTime ? 'all' as const : 'atHand' as const }), target: { taskForceId: contact.taskForceId, position, ...(hasCarriers(contact.estimate) && { carriers: true }) } })
      return typeof flights === 'string' ? refuse(flights) : { ok: true }
    }
    case 'OrderTransfer': {
      if ('shipId' in command.home && command.squadrons.reduce((sum, part) => sum + part.count, 0) > roomAboard(state, world, command.home.shipId)) return refuse('She has no room for them.')
      const flight = planFlight(state, world, side, { mission: 'transfer', parts: command.squadrons, transferTo: command.home })
      return typeof flight === 'string' ? refuse(flight) : { ok: true }
    }
    case 'PatchShip': {
      const ship = state.ships.find(each => each.id === command.shipId && each.side === side && !each.sunk)
      if (!ship) return refuse('No such ship.')
      const why = orderPassage(state, world, ship, command.patch)
      return why === undefined ? { ok: true } : refuse(why)
    }
    case 'PromoteAdmiral':
      return done(promoteAdmiral(state, side, command.admiralId))
    case 'Rebuild': {
      const ship = state.ships.find(each => each.id === command.shipId && each.side === side && !each.sunk)
      if (!ship) return refuse('No such ship.')
      const cannot = cannotRebuild(state, world.data, ship, command.class)
      if (cannot) return refuse(cannot)
      startRebuild(state, world.data, ship, command.class)
      return { ok: true }
    }
    case 'Rendezvous': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      if (command.cancel) {
        if (!taskForce.rendezvous) return refuse('It has no rendezvous.')
        cancelRendezvous(state, world, taskForce)
        return { ok: true }
      }
      if (heldByDisabled(taskForce)) return refuse(HELD_BY_DISABLED)
      const order = { ...(command.withId !== undefined && { withId: command.withId }), ...(command.fromBase !== undefined && { fromBase: command.fromBase }), ...(command.at && { at: command.at }), ...(command.staff && { staff: true }) }
      const taker = orderRendezvous(state, world, taskForce, order)
      if (typeof taker === 'string') return refuse(taker)
      return makesMeeting(state, world, taker) ? { ok: true } : { ok: true, warning: `${taker.name} hasn't the fuel to reach the meeting point at ${taker.speedKnots} knots: slow down, or meet nearer.` }
    }
    case 'ReleaseConn': {
      const ship = findShip(state, side, command.shipId)
      if (!ship?.conned) return refuse('You do not have the conn of that ship.')
      delete ship.conned
      delete ship.helm
      delete ship.orderedTargetId
      return { ok: true }
    }
    case 'RelieveAdmiral':
      return done(relieveAdmiral(state, world, side, command.admiralId))
    case 'RenameFleet':
      return done(renameFleet(state, side, command.fleetId, command.name))
    case 'RestAdmiral':
      return done(restAdmiral(state, side, command.admiralId))
    case 'RulePlan':
      return done(rulePlan(state, side, command.planId, command.ruling))
    case 'SetAirOrders': {
      const info = homeInfo(state, world, command.home)
      if (!info || info.side !== side) return refuse('No such ship or base.')
      if (command.cap !== undefined && (!Number.isInteger(command.cap) || command.cap < 0 || command.cap > 99)) return refuse('Fighters aloft is a whole number.')
      if (command.lowCap !== undefined && (!Number.isInteger(command.lowCap) || command.lowCap < 0 || command.lowCap > 99)) return refuse('Fighters kept low is a whole number.')
      if (command.capFt !== undefined && command.capFt !== null && !(command.capFt >= PATROL_FT.least && command.capFt <= PATROL_FT.most)) return refuse(`A patrol stands between ${PATROL_FT.least.toLocaleString('en-GB')} and ${PATROL_FT.most.toLocaleString('en-GB')} feet.`)
      const key = homeKey(command.home)
      let order = state.airOrders.find(candidate => homeKey(candidate.home) === key)
      if (!order) {
        order = { home: { ...command.home }, cap: 0 }
        state.airOrders.push(order)
      }
      if (command.cap !== undefined) order.cap = command.cap
      if (command.capFt === null) delete order.capFt
      else if (command.capFt !== undefined) order.capFt = command.capFt
      if (command.lowCap !== undefined) order.lowCap = command.lowCap
      if (command.staff !== undefined) order.staff = command.staff
      // The low patrol of dive bombers is the staff's: it stands down with it.
      if (command.staff === false) delete order.inner
      return { ok: true }
    }
    case 'SetBattleOrders': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      const change = command.orders
      const orders = { ...taskForce.orders }
      if (change.heading !== undefined) {
        if (change.heading === null) delete orders.heading
        else if (change.heading >= 0 && change.heading < 360) orders.heading = change.heading
        else return refuse('A course is from 0 to 359 degrees.')
      }
      if (change.speedKnots !== undefined) {
        const fastest = maxSpeedKnots(world.data, taskForce) ?? MAX_SPEED_KNOTS
        if (change.speedKnots === null) delete orders.speedKnots
        else if (change.speedKnots >= 0 && change.speedKnots <= fastest) orders.speedKnots = change.speedKnots
        else return refuse(`That speed is out of range: its slowest ship makes ${fastest} knots.`)
      }
      if (change.holdFire !== undefined) orders.holdFire = change.holdFire
      if (change.lights !== undefined) {
        if (change.lights === null) delete orders.lights
        else if (change.lights === 'dark' || change.lights === 'illuminate') orders.lights = change.lights
        else return refuse('Lights are "dark" or "illuminate".')
      }
      if (change.smoke !== undefined) orders.smoke = change.smoke
      if (change.auto !== undefined) orders.auto = change.auto
      if (change.targetContactId !== undefined) {
        const contact = state.contacts.find(candidate => candidate.id === change.targetContactId && candidate.side === side)
        if (change.targetContactId === null) delete orders.targetTaskForceId
        else if (contact) orders.targetTaskForceId = contact.taskForceId
        else return refuse('No such contact.')
      }
      if (change.formation !== undefined) {
        if (change.formation === null) delete taskForce.formation
        else if (FORMATIONS.includes(change.formation)) taskForce.formation = change.formation
        else return refuse('No such formation.')
      }
      taskForce.orders = orders
      return { ok: true }
    }
    case 'SetDirective':
      return done(setDirective(state, side, command.admiralId, command.directive))
    case 'SetFleetOrders':
      return done(setFleetOrders(state, side, command.fleetId, command.orders))
    case 'SetFlightOpsCourse': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      if (command.course !== 'automatic' && command.course !== 'hold') return refuse('Flight operations are "automatic" or "hold".')
      if (command.course === 'hold') {
        taskForce.holdCourse = true
        resume(state, world, taskForce)
      } else delete taskForce.holdCourse
      return { ok: true }
    }
    case 'SetHelm': {
      const ship = findShip(state, side, command.shipId)
      if (!ship?.conned) return refuse('You do not have the conn of that ship.')
      if (!(command.heading >= 0 && command.heading < 360)) return refuse('A course is from 0 to 359 degrees.')
      if (!(command.speedKnots >= 0 && command.speedKnots <= MAX_SPEED_KNOTS)) return refuse('That speed is out of range.')
      ship.helm = { heading: command.heading, speedKnots: command.speedKnots }
      return { ok: true }
    }
    case 'SetLandOrders':
      return done(setLandOrders(state, side, command.base, command.attack))
    case 'SetMission': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      const mission = command.mission
      if (mission !== null && heldByDisabled(taskForce)) return refuse(HELD_BY_DISABLED)
      if (mission?.kind === 'retire') {
        if (!state.bases.some(base => base.id === mission.base && base.side === side)) return refuse('That is not one of your bases.')
        if (!findRoute(world.mask, taskForce.position, (world.data.bases[mission.base] as NonNullable<(typeof world.data.bases)[string]>).position)) return refuse('There is no way there by sea.')
      }
      if (taskForce.rendezvous) cancelRendezvous(state, world, taskForce)
      delete taskForce.unloading
      delete taskForce.takingOff
      delete taskForce.layAt
      if (mission === null) {
        delete taskForce.mission
        delete taskForce.staff
        return { ok: true }
      }
      const home = state.bases
        .filter(base => base.side === side && world.data.bases[base.id] !== undefined && portNow(world.data, base, state.time) !== 'anchorage')
        .map(base => ({ id: base.id, nmi: distanceNmi(taskForce.position, (world.data.bases[base.id] as NonNullable<(typeof world.data.bases)[string]>).position) }))
        .sort((a, b) => a.nmi - b.nmi)[0]?.id
      if (mission.kind === 'retire') {
        taskForce.mission = { kind: 'retire', base: mission.base }
      } else {
        if (!state.contacts.some(contact => contact.id === mission.contactId && contact.side === side)) return refuse('No such contact.')
        if (home === undefined) return refuse('There is no port for it to come back to.')
        taskForce.mission = { kind: 'intercept', contactId: mission.contactId, home }
      }
      taskForce.staff = true
      taskForce.route = []
      delete taskForce.convoy
      delete taskForce.landing
      delete taskForce.unloading
      endBombardment(state, world, taskForce)
      delete taskForce.patrol
      // It sails as it is told to, and doesn't lie where it is until the hour is up.
      if (mission.kind === 'retire') sailHome(state, world, taskForce, mission.base)
      return { ok: true }
    }
    case 'SetNextInTurn':
      return done(setNextInTurn(state, side, command.fleetId, command.next))
    case 'SetPatrol': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      if (command.patrol === null) {
        delete taskForce.patrol
        return { ok: true }
      }
      if (taskForce.submerged === undefined) return refuse('Only a task force of submarines can be given a patrol.')
      const { centre, radiusNmi, targets } = command.patrol
      if (!(radiusNmi >= 10 && radiusNmi <= 300)) return refuse('A patrol area is from 10 to 300 nautical miles across its radius.')
      const route = findRoute(world.mask, taskForce.position, centre)
      if (!route) return refuse('There is no way there by sea.')
      if (taskForce.rendezvous) cancelRendezvous(state, world, taskForce)
      taskForce.patrol = { centre: { ...centre }, radiusNmi, targets }
      delete taskForce.approach
      taskForce.route = route
      delete taskForce.staff
      delete taskForce.mission
      return { ok: true }
    }
    case 'SetRoute': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      if (heldByDisabled(taskForce)) return refuse(HELD_BY_DISABLED)
      if (command.base !== undefined && !world.data.bases[command.base]) return refuse('No such base.')
      // Sent where it is to land or to bombard already, it goes on with that.
      if (command.base !== undefined && ordersAt(taskForce, command.base)) {
        if (taskForce.route.length === 0 && distanceNmi(taskForce.position, world.data.bases[command.base]!.position) > OFF_BASE_NMI) taskForce.route = routeToBase(state, world, taskForce, command.base, true) ?? []
        return { ok: true }
      }
      const route = command.base === undefined ? findRoute(world.mask, taskForce.position, command.destination) : routeToBase(state, world, taskForce, command.base, command.rightIn === true)
      if (!route) return refuse('There is no way there by sea.')
      // A route from the admiral takes the force out of the staff's hands, and off whatever it was about.
      if (taskForce.rendezvous) cancelRendezvous(state, world, taskForce)
      taskForce.route = route
      delete taskForce.convoy
      delete taskForce.takingOff
      delete taskForce.layAt
      delete taskForce.landing
      delete taskForce.unloading
      endBombardment(state, world, taskForce)
      delete taskForce.mission
      delete taskForce.approach
      delete taskForce.patrol
      delete taskForce.staff
      delete taskForce.awaitingOil
      return warned(state, world, taskForce)
    }
    case 'SetSpecialAttack': return done(setSpecialAttack(state, world, side, command.authorised))
    case 'SetSpeed': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      const fastest = Math.min(maxSpeedKnots(world.data, taskForce) ?? MAX_SPEED_KNOTS, patchedKnots(state, world, taskForce))
      if (!(command.knots >= 0 && command.knots <= fastest)) return refuse(`That speed is out of range: its slowest ship makes ${fastest} knots.`)
      if (taskForce.tows && command.knots > towingKnots(taskForce)) return refuse(`It has a ship in tow: no more than ${towingKnots(taskForce)} knots.`)
      taskForce.speedKnots = command.knots
      delete taskForce.slowedToFuel
      return warned(state, world, taskForce)
    }
    case 'SetStaff': {
      if (state.human !== side) return refuse('The staff runs everything for that side.')
      state.staff[command.what] = command.on
      return { ok: true }
    }
    case 'SetTarget': {
      const ship = findShip(state, side, command.shipId)
      if (!ship?.conned) return refuse('You do not have the conn of that ship.')
      if (command.mark === null) {
        delete ship.orderedTargetId
        return { ok: true }
      }
      const target = state.ships[command.mark]
      if (!target || target.side === side || !target.battle?.seen) return refuse('That ship is not in sight.')
      ship.orderedTargetId = target.id
      return { ok: true }
    }
    case 'SetTaskForceFleet':
      return done(setTaskForceFleet(state, world, side, command.taskForceId, command.fleetId))
    case 'TakeConn': {
      const ship = findShip(state, side, command.shipId)
      if (!ship) return refuse('No such ship at sea.')
      if (!ship.battle) return refuse('A ship can be conned only while her task force is in action.')
      // One ship at a time: the captain can't be on two bridges.
      for (const other of state.ships) {
        if (other.side !== side || !other.conned) continue
        delete other.conned
        delete other.helm
        delete other.orderedTargetId
      }
      ship.conned = true
      ship.helm = { heading: ship.battle.heading, speedKnots: ship.battle.orderedSpeed }
      return { ok: true }
    }
    case 'TakeMenOff': {
      const taskForce = findTaskForce(state, side, command.taskForceId)
      if (!taskForce) return refuse('No such task force.')
      if (!command.stop && heldByDisabled(taskForce)) return refuse(HELD_BY_DISABLED)
      return done(orderTakeOff(state, world, taskForce, command.stop === true))
    }
    case 'TurnMarch':
      return done(turnMarch(state, world, side, command.marchId, command.order))
  }
}
