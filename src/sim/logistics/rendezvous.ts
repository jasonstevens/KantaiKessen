import { heldByDisabled } from '../combat/disabled.ts'
import { tell } from '../detect/messages.ts'
import type { Message } from '../detect/messages.ts'
import type { SimState, World } from '../state.ts'
import type { Rendezvous, TaskForce } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { isLand } from '../world/landMask.ts'
import { findRoute } from '../world/pathfinding.ts'
import { FUELLING_KNOTS, fuelsUnderWay, oilerOf } from './atSea.ts'
import { formTaskForce, sailTo } from './convoy.ts'
import { classOf, maxSpeedKnots, shipsById } from './fuel.ts'
import { canMake, fastestToMake, isOilerForce } from './reach.ts'
import { pressed } from '../land/targets.ts'

/**
 * A rendezvous for oil (`doc/simulation/logistics.md`, "Fuel at sea"): an oiler force sent to a point to wait, or a
 * force and an oiler force sent to meet. Both sail to the meeting point; once together they steam on along the
 * taker's way at fuelling speed (or lie stopped, for a navy that couldn't fuel under way), the oiler fuelling its
 * ships (`atSea.ts`), until it is fuelled or her oil is gone; then each takes up what it was doing.
 */

/** Two forces this near are together. */
export const RENDEZVOUS_NMI = 10
/** A force fuelled to this share of its tanks has what it came for. */
const FUELLED = 0.95
/** A rendezvous not kept within this long is given up. */
const RENDEZVOUS_SECONDS = 10 * 86_400
/** An oiler is sent from a base with at least this much oil. */
const BASE_OIL_TONS = 3000
/** The staff proposes no meeting further than this from the force. */
const PROPOSE_REACH_NMI = 3000

/** What the staff proposes for a force short of oil: to meet an oiler force at sea, or one sent from a base. */
export type OilProposal = NonNullable<Message['proposal']>

/** Where a force meets an oiler force: where the oiler waits; else the point each would reach at the same time at its speed. */
export function meetingPoint(world: World, taker: TaskForce, giver: TaskForce): Position {
  if (giver.rendezvous && giver.rendezvous.withId === undefined) return { ...giver.rendezvous.at }
  const giverKnots = giver.route.length > 0 ? giver.speedKnots : 0
  const takerKnots = Math.max(1, taker.speedKnots)
  const apart = distanceNmi(taker.position, giver.position)
  const share = takerKnots / (takerKnots + giverKnots)
  const at = destination(taker.position, bearingDegrees(taker.position, giver.position), apart * share)
  return isLand(world.mask, at.lat, at.lon) ? { ...giver.position } : at
}

/** Whether a force can get to a place at some speed on what it has; the fastest whole speed it would, if so. */
function reachable(state: SimState, world: World, taskForce: TaskForce, at: Position): number | undefined {
  return fastestToMake(state, world.data, taskForce, distanceNmi(taskForce.position, at) * 1.1)
}

/** A side's base that could send an oiler, loaded: its oil, and an oiler of the fleet or a tanker lying there. */
function oilerAt(state: SimState, world: World, side: TaskForce['side'], baseId: string): { shipIds: string[]; tanker?: string } | undefined {
  const base = state.bases.find(each => each.id === baseId && each.side === side && !pressed(world.data, each))
  if (!base || base.oilTons < BASE_OIL_TONS) return undefined
  const oiler = state.ships.find(ship => ship.base === baseId && ship.side === side && !ship.laidUp && !ship.sunk && !ship.elsewhere && classOf(world.data, ship.id)?.type === 'oiler')
  if (oiler) return { shipIds: [oiler.id] }
  const tanker = Object.entries(base.shipping).find(([classId, count]) => count > 0 && world.data.classes[classId]?.type === 'oiler')
  return tanker ? { shipIds: [], tanker: tanker[0] } : undefined
}

/**
 * The staff's proposal for oil for a force: to meet the nearest of its side's oiler forces at sea that it can reach;
 * failing that, an oiler sent from the base that could meet it nearest. Undefined if there is neither.
 */
export function proposeOil(state: SimState, world: World, taskForce: TaskForce): OilProposal | undefined {
  // A force with its tanks as full as a meeting would leave them has nothing to gain from one.
  if (fuelled(state, world, taskForce) || heldByDisabled(taskForce)) return undefined
  let best: (OilProposal & { nmi: number }) | undefined
  for (const other of state.taskForces) {
    if (other === taskForce || other.side !== taskForce.side || !isOilerForce(state, world.data, other) || heldByDisabled(other)) continue
    if (other.rendezvous?.withId !== undefined && other.rendezvous.withId !== taskForce.id) continue
    if (other.convoy) continue
    const at = meetingPoint(world, taskForce, other)
    const nmi = distanceNmi(taskForce.position, at)
    if (nmi > PROPOSE_REACH_NMI || (best && nmi >= best.nmi) || reachable(state, world, taskForce, at) === undefined) continue
    best = { withId: other.id, name: other.name, at, nmi }
  }
  if (best) {
    const { nmi: _, ...proposal } = best
    return proposal
  }
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side !== taskForce.side || !record || !oilerAt(state, world, taskForce.side, base.id)) continue
    const apart = distanceNmi(taskForce.position, record.position)
    if (apart > PROPOSE_REACH_NMI * 2) continue
    // The oiler sails at fuelling speed to meet it as it comes on.
    const share = Math.max(1, taskForce.speedKnots) / (Math.max(1, taskForce.speedKnots) + FUELLING_KNOTS)
    let at = destination(taskForce.position, bearingDegrees(taskForce.position, record.position), apart * share)
    if (isLand(world.mask, at.lat, at.lon)) at = { ...taskForce.position }
    const nmi = distanceNmi(taskForce.position, at)
    if ((best && nmi >= best.nmi) || reachable(state, world, taskForce, at) === undefined) continue
    best = { fromBase: base.id, name: `an oiler from ${record.name.replace(/ \(.*/, '')}`, at, nmi }
  }
  if (!best) return undefined
  const { nmi: _, ...proposal } = best
  return proposal
}

/** What a force was doing, kept so it can go back to it once fuelled. */
function previousOf(taskForce: TaskForce): Rendezvous['previous'] {
  const destination = taskForce.route.at(-1)
  return {
    ...(destination && { destination: { ...destination } }),
    speedKnots: taskForce.speedKnots,
    ...(taskForce.mission && { mission: taskForce.mission }),
    ...(taskForce.staff && { staff: true }),
    ...(taskForce.convoy && { convoy: taskForce.convoy }),
  }
}

/** Sets a force on its way to a rendezvous: off whatever it was doing, which it takes up again afterwards. */
function setOut(state: SimState, world: World, taskForce: TaskForce, rendezvous: Omit<Rendezvous, 'previous' | 'since' | 'phase'>): void {
  const previous = taskForce.rendezvous?.previous ?? previousOf(taskForce)
  taskForce.rendezvous = { ...rendezvous, phase: 'closing', since: state.time, previous }
  delete taskForce.mission
  delete taskForce.convoy
  delete taskForce.landing
  delete taskForce.takingOff
  if (distanceNmi(taskForce.position, rendezvous.at) > 1) sailTo(world, taskForce, rendezvous.at)
  else taskForce.route = []
}

/** Ends a force's rendezvous, and its partner's: each takes up what it was doing before. */
export function endRendezvous(state: SimState, world: World, taskForce: TaskForce): void {
  const rendezvous = taskForce.rendezvous
  if (!rendezvous) return
  delete taskForce.rendezvous
  const { previous } = rendezvous
  taskForce.route = previous.destination ? findRoute(world.mask, taskForce.position, previous.destination) ?? [] : []
  taskForce.speedKnots = Math.min(previous.speedKnots, maxSpeedKnots(world.data, taskForce) ?? previous.speedKnots)
  if (previous.mission) taskForce.mission = previous.mission
  if (previous.convoy) taskForce.convoy = previous.convoy
  if (previous.staff) taskForce.staff = true
  const partner = rendezvous.withId === undefined ? undefined : state.taskForces.find(other => other.id === rendezvous.withId)
  if (partner?.rendezvous?.withId === taskForce.id) endRendezvous(state, world, partner)
}

/**
 * Orders a rendezvous for a force: to meet another (an oiler force, or a force an oiler force is to fuel), to meet
 * an oiler sent from a base, or, for an oiler force, to wait at a point. Returns why it can't, or the force that
 * takes the oil.
 */
export function orderRendezvous(state: SimState, world: World, taskForce: TaskForce, order: { withId?: number; fromBase?: string; at?: Position; staff?: boolean }): string | TaskForce {
  const data = world.data
  if (order.withId === undefined && order.fromBase === undefined) {
    if (!order.at) return 'A rendezvous needs a force to meet, a base to send an oiler from, or a point to wait at.'
    if (!isOilerForce(state, data, taskForce)) return 'Only a force with an oiler and oil aboard can be sent to wait for others.'
    if (isLand(world.mask, order.at.lat, order.at.lon) || !findRoute(world.mask, taskForce.position, order.at)) return 'There is no way there by sea.'
    if (taskForce.rendezvous?.withId !== undefined) cancelRendezvous(state, world, taskForce)
    setOut(state, world, taskForce, { at: { ...order.at }, role: 'give' })
    return taskForce
  }
  let other: TaskForce | undefined
  if (order.fromBase !== undefined) {
    const lying = oilerAt(state, world, taskForce.side, order.fromBase)
    const record = data.bases[order.fromBase]
    if (!lying || !record) return 'That base has no oiler, or not the oil for one.'
    const formed = formTaskForce(state, world, taskForce.side, order.fromBase, state.ships.filter(ship => lying.shipIds.includes(ship.id)), `Oiler for ${taskForce.name}`.slice(0, 80), { oilTons: 1e9, ...(lying.tanker && { merchants: { [lying.tanker]: 1 } }) })
    if (typeof formed === 'string') return formed
    // The staff takes the oiler out and brings her home once she has given what she can.
    formed.staff = true
    formed.mission = { kind: 'retire', base: order.fromBase }
    other = formed
  } else {
    other = state.taskForces.find(each => each.id === order.withId && each.side === taskForce.side)
    if (!other || other === taskForce) return 'No such task force.'
    if (heldByDisabled(other)) return `${other.name} is lying by a disabled ship and can't leave her.`
  }
  const otherGives = isOilerForce(state, data, other)
  const thisGives = isOilerForce(state, data, taskForce)
  if (!otherGives && !thisGives) return 'Neither force has an oiler with oil aboard.'
  const [taker, giver] = otherGives ? [taskForce, other] : [other, taskForce]
  const taken = giver.rendezvous?.withId === undefined ? undefined : state.taskForces.find(each => each.id === giver.rendezvous?.withId)
  if (taken && taken !== taker && taken.rendezvous?.withId === giver.id) return `${giver.name} is already meeting ${taken.name}.`
  if (taker.rendezvous) cancelRendezvous(state, world, taker)
  const at = meetingPoint(world, taker, giver)
  setOut(state, world, taker, { at, role: 'take', withId: giver.id })
  setOut(state, world, giver, { at: { ...at }, role: 'give', withId: taker.id })
  // The oiler steams to meet it as fast as the both of them can be sure of.
  if (order.fromBase !== undefined) giver.speedKnots = Math.min(maxSpeedKnots(data, giver) ?? FUELLING_KNOTS, 16)
  tell(state, { side: taker.side, kind: 'rendezvous', taskForceId: taker.id, taskForceName: taker.name, position: { ...at }, detail: `${taker.name} is to meet ${giver.name} for oil.`, ...(order.staff && { staff: true }) })
  return taker
}

/** Calls a force's rendezvous off, and its partner's: each goes back to what it was doing. */
export function cancelRendezvous(state: SimState, world: World, taskForce: TaskForce): void {
  endRendezvous(state, world, taskForce)
}

/** Whether every ship of a force has what it came for. */
function fuelled(state: SimState, world: World, taskForce: TaskForce): boolean {
  const ships = shipsById(state)
  return taskForce.shipIds.every(id => {
    const ship = ships.get(id)
    const shipClass = classOf(world.data, id)
    return !ship || ship.sunk || !shipClass || ship.fuelTons >= shipClass.fuel.tons * FUELLED
  })
}

/**
 * Once an hour, each rendezvous goes on: the forces close the meeting point; once together they sail on as one at
 * fuelling speed along the taker's way; and it ends when the taker is fuelled, the oil is gone, a partner is lost,
 * or it has not been kept in ten days.
 */
export function hourOfRendezvous(state: SimState, world: World): void {
  const data = world.data
  const engaged = new Set(state.engagements.flatMap(engagement => engagement.taskForceIds))
  for (const taskForce of [...state.taskForces]) {
    const rendezvous = taskForce.rendezvous
    if (!rendezvous || engaged.has(taskForce.id) || !state.taskForces.includes(taskForce)) continue
    const partner = rendezvous.withId === undefined ? undefined : state.taskForces.find(other => other.id === rendezvous.withId)
    const kept = rendezvous.withId === undefined || partner?.rendezvous?.withId === taskForce.id
    const giver = rendezvous.role === 'give' ? taskForce : partner
    const taker = rendezvous.role === 'take' ? taskForce : partner
    const oilGone = giver !== undefined && !oilerOf(state, data, giver)
    const done = taker !== undefined && rendezvous.phase === 'together' && fuelled(state, world, taker)
    if (!kept || oilGone || done || state.time - rendezvous.since > RENDEZVOUS_SECONDS) {
      if (done || oilGone) {
        const name = taker?.name ?? taskForce.name
        tell(state, { side: taskForce.side, kind: 'rendezvous', taskForceId: taker?.id ?? taskForce.id, taskForceName: name, position: { ...taskForce.position }, detail: done ? `${name} has fuelled from ${giver?.name ?? 'its oiler'} and goes on.` : `${giver?.name ?? 'The oiler'} has given all her oil; ${name} goes on.` })
      }
      endRendezvous(state, world, taskForce)
      continue
    }
    // Only the taker steers the two once they are together; an oiler waiting with no one yet coming lies at its point.
    if (rendezvous.role === 'give' && (rendezvous.phase === 'together' || !partner)) {
      if (!partner && distanceNmi(taskForce.position, rendezvous.at) > 1 && taskForce.route.length === 0) sailTo(world, taskForce, rendezvous.at)
      continue
    }
    if (!partner || !taker || !giver || !partner.rendezvous) continue
    if (rendezvous.phase === 'closing') {
      if (distanceNmi(taskForce.position, partner.position) > RENDEZVOUS_NMI) {
        // Each makes for the point; one already there waits for the other.
        for (const each of [taker, giver]) if (each.route.length === 0 && distanceNmi(each.position, rendezvous.at) > 1) sailTo(world, each, rendezvous.at)
        continue
      }
      rendezvous.phase = 'together'
      partner.rendezvous.phase = 'together'
      tell(state, { side: taker.side, kind: 'rendezvous', taskForceId: taker.id, taskForceName: taker.name, position: { ...taker.position }, detail: `${taker.name} has met ${giver.name} and is fuelling from her.`, ...(taker.staff && { staff: true }) })
      const navy = oilerOf(state, data, giver)?.shipClass.navy
      const under = navy !== undefined && fuelsUnderWay(navy, state.time)
      const way = rendezvous.previous.destination
      taker.route = under && way ? findRoute(world.mask, taker.position, way) ?? [] : []
      taker.speedKnots = Math.min(FUELLING_KNOTS, maxSpeedKnots(data, taker) ?? FUELLING_KNOTS, maxSpeedKnots(data, giver) ?? FUELLING_KNOTS)
    }
    // Together: the oiler keeps station on the taker, along its way at its speed. She is put where it is, so the
    // two follow one route from one point: from a point of her own its first leg could cut a coast.
    giver.position = { ...taker.position }
    giver.route = taker.route.map(waypoint => ({ ...waypoint }))
    giver.speedKnots = taker.speedKnots
    giver.heading = taker.heading
  }
}

/** Whether a force could get to a meeting at its present speed: for the warning on a rendezvous order. */
export function makesMeeting(state: SimState, world: World, taskForce: TaskForce): boolean {
  const at = taskForce.rendezvous?.at
  return !at || canMake(state, world.data, taskForce, distanceNmi(taskForce.position, at) * 1.1, taskForce.speedKnots)
}
