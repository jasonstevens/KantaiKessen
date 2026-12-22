import { formatTime, SECONDS_PER_DAY as DAY } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import type { GameData } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import { homeKey } from '../air/squadrons.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import type { Mission, TaskForce } from '../unit/taskForce.ts'
import type { Position } from '../world/geometry.ts'
import { findRoute, routeLengthNmi } from '../world/pathfinding.ts'
import { newTaskForce, sailTo } from './convoy.ts'
import { classOf } from './fuel.ts'
import { arrivalBase } from './supply.ts'

/**
 * The Panama Canal (`doc/simulation/canal.md`). It is a door at the chart's edge, not a passage: ships that came out
 * from the Atlantic through it reach the chart at Balboa, its Pacific end, and steam on to their base under the
 * staff; American ships recalled from the theatre steam to Balboa and leave the chart there. Its locks are a target:
 * bombed, they shut the canal for a time that grows with the damage, and while it is shut a ship due through it
 * waits, or goes round Cape Horn where the wait would be longer than that voyage.
 */

/** The days the voyage round Cape Horn adds to the canal's, and so the longest a ship waits for it to open. */
export const HORN_DAYS = 25
/** Where a ship round the Horn reaches the chart and one leaving by it goes: the chart's east edge south of the Horn. */
export const HORN_EDGE: Position = { lat: -57, lon: -66.1 }
/** The locks shut for this long for a single hit on a gate, and for this long once the hits drain Gatún Lake. */
const SHUT_LEAST_DAYS = 14
const SHUT_MOST_DAYS = 180
const HITS_TO_DRAIN = 12
/** A day of passage on record is used only if it falls this long or less before her arrival. */
const PASSAGE_WITHIN_DAYS = 120
/** A ship comes onto the chart within this of her own place, the edge or Balboa. */
const LEFT_WITHIN_NMI = 20

/**
 * A force put under the staff, as the theatre's staff orders one (`ai/theatre.ts`'s `order`, which this module can't
 * import: the theatre's staff imports it): its mission, the player told, and a carrier's aircraft under the staff too.
 */
function order(state: SimState, world: World, taskForce: TaskForce, mission: Mission, detail: string): void {
  taskForce.mission = mission
  taskForce.staff = true
  if (taskForce.side !== state.human) return
  tell(state, { side: taskForce.side, kind: 'staffOrder', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position }, detail, staff: true })
  for (const id of taskForce.shipIds) {
    if (!classOf(world.data, id)?.aircraft.flightDeck) continue
    const key = homeKey({ shipId: id })
    const kept = state.airOrders.find(candidate => homeKey(candidate.home) === key)
    if (kept) kept.staff = true
    else state.airOrders.push({ home: { shipId: id }, cap: 0, staff: true })
  }
}

/** The base holding the canal's locks, by the data. */
export function canalBaseId(data: GameData): string | undefined {
  return Object.entries(data.bases).find(([, base]) => base.canal)?.[0]
}

/** How long the locks are shut after so many hits, in days: two weeks for one, six months for the lake drained. */
export function shutDays(hits: number): number {
  if (hits <= 0) return 0
  return SHUT_LEAST_DAYS + (SHUT_MOST_DAYS - SHUT_LEAST_DAYS) * Math.min(1, (hits - 1) / (HITS_TO_DRAIN - 1))
}

/** Hits on the locks: they shut, or stay shut longer, counted from when they first shut. Tells the holder until when. */
export function hitLocks(state: SimState, world: World, base: BaseState, hits: number): void {
  if (hits <= 0) return
  const since = base.canalShut?.since ?? state.time
  const total = (base.canalShut?.hits ?? 0) + hits
  base.canalShut = { hits: total, since, until: since + Math.round(shutDays(total) * DAY) }
  const position = world.data.bases[base.id]?.position
  tell(state, { side: base.side, kind: 'canalShut', baseId: base.id, ...(position && { position: { ...position } }), detail: dayOf(base.canalShut.until) })
}

/** A time as its day: "3 March 1943". */
function dayOf(time: number): string {
  return formatTime(time).split(',')[0] as string
}

/** Seconds until the canal is open to a side: 0 when it is, Infinity when the side does not hold its Pacific end. */
export function canalShutFor(state: SimState, data: GameData, side: ShipState['side']): number {
  const id = canalBaseId(data)
  const base = id === undefined ? undefined : state.bases.find(candidate => candidate.id === id)
  if (!base || base.side !== side) return Infinity
  return base.canalShut ? Math.max(0, base.canalShut.until - state.time) : 0
}

/** What a ship due through the canal does: comes through, waits for it to open, or goes round Cape Horn. */
export function canalChoice(shutForSeconds: number): 'come' | 'wait' | 'horn' {
  if (shutForSeconds <= 0) return 'come'
  return shutForSeconds <= HORN_DAYS * DAY ? 'wait' : 'horn'
}

/**
 * When a ship that came through the canal reaches Balboa: the day she passed it where that is on record (and not
 * long before her arrival), else worked back from the day she reached her base, at her cruising speed by the
 * shortest way by sea. `routes` keeps the distances worked out, by base.
 */
export function canalArrival(world: World, record: GameData['ships'][string], arrives: { time: number; base: string }, routes: Map<string, number>): number | undefined {
  const canal = canalBaseId(world.data)
  const from = canal === undefined ? undefined : world.data.bases[canal]?.position
  const to = world.data.bases[arrives.base]?.position
  if (!record.canal || !from || !to) return undefined
  if (record.canal.date !== undefined) {
    const passed = timeOfDate(record.canal.date)
    if (passed <= arrives.time && arrives.time - passed <= PASSAGE_WITHIN_DAYS * DAY) return passed
  }
  let nmi = routes.get(arrives.base)
  if (nmi === undefined) {
    const route = findRoute(world.mask, from, to)
    nmi = route ? routeLengthNmi(from, route) : 0
    routes.set(arrives.base, nmi)
  }
  const knots = world.data.classes[record.class]?.fuel.atKnots ?? 15
  return arrives.time - Math.round((nmi / knots) * 3600)
}

/** The distances from Balboa worked out for each chart, by base: the same for every war on it. */
const ROUTES = new WeakMap<World['mask'], Map<string, number>>()

/** At the war's opening: each ship still to come that came through the canal is due at Balboa instead of her base. */
export function openCanalArrivals(state: SimState, world: World): void {
  let routes = ROUTES.get(world.mask)
  if (!routes) {
    routes = new Map()
    ROUTES.set(world.mask, routes)
  }
  for (const ship of state.ships) {
    const arrives = ship.elsewhere?.arrives
    const record = world.data.ships[ship.id]
    if (!arrives || !record) continue
    const time = canalArrival(world, record, arrives, routes)
    if (time === undefined) continue
    arrives.time = Math.max(state.startTime + 3600, time)
    arrives.through = 'canal'
  }
}

/**
 * Once an hour: the locks that have been shut long enough open again; the ships due at Balboa or the Horn come onto
 * the chart, one force for each base they are bound for, under the staff; those due through the canal while it is
 * shut wait for it, or are sent round the Horn. Returns the ships come onto the chart, for their air groups to be
 * made up (`war/scenario.ts`'s `addAirGroup`).
 */
export function hourOfCanal(state: SimState, world: World): ShipState[] {
  const came: ShipState[] = []
  const { data } = world
  const canal = canalBaseId(data)
  const held = canal === undefined ? undefined : state.bases.find(base => base.id === canal)
  if (held?.canalShut && held.canalShut.until <= state.time) {
    delete held.canalShut
    const position = data.bases[held.id]?.position
    tell(state, { side: held.side, kind: 'canalOpen', baseId: held.id, ...(position && { position: { ...position } }) })
  }
  const forming = new Map<string, TaskForce>()
  for (const ship of state.ships) {
    const arrives = ship.elsewhere?.arrives
    if (!arrives?.through || arrives.time > state.time) continue
    const record = data.ships[ship.id]
    const target = record && arrivalBase(state, record.navy, arrives.base)
    if (!record || !target) continue
    if (arrives.through === 'canal') {
      const shut = canalShutFor(state, data, ship.side)
      const choice = canalChoice(shut)
      if (choice === 'wait') {
        arrives.time += shut
        continue
      }
      if (choice === 'horn') {
        arrives.through = 'horn'
        arrives.time += HORN_DAYS * DAY
        continue
      }
    }
    const start = arrives.through === 'canal' ? data.bases[canal as string]?.position : HORN_EDGE
    if (!start) continue
    const through = arrives.through
    const key = `${through} ${target.id}`
    ship.fuelTons = classOf(data, ship.id)?.fuel.tons ?? ship.fuelTons
    delete ship.elsewhere
    const bound = data.bases[target.id]?.name ?? target.id
    let taskForce = forming.get(key)
    if (taskForce) {
      taskForce.shipIds.push(ship.id)
      ship.taskForceId = taskForce.id
      taskForce.name = `Reinforcements for ${bound}`
    } else {
      taskForce = newTaskForce(state, world, ship.side, record.name, start, 0, [ship])
      forming.set(key, taskForce)
    }
    came.push(ship)
    tell(state, { side: ship.side, kind: 'shipArrived', shipId: ship.id, ...(through === 'canal' && { baseId: canal }), position: { ...start }, detail: `${through === 'canal' ? 'through the Panama Canal' : 'round Cape Horn'}, bound for ${bound}` })
  }
  for (const [key, taskForce] of forming) {
    const target = key.slice(key.indexOf(' ') + 1)
    const at = data.bases[target]?.position
    if (!at) continue
    order(state, world, taskForce, { kind: 'retire', base: target }, `The staff is bringing ${taskForce.name} on to ${data.bases[target]?.name ?? target}.`)
    sailTo(world, taskForce, at)
  }
  return came
}

/**
 * A recalled American ship in port goes home by the canal (`recall.ts`): from any port but Balboa she sails there
 * under the staff; at Balboa she goes through, waits for it to open, or leaves round the Horn. Returns whether she
 * has been dealt with here; a ship of another navy, or with no canal held, leaves from port as she always did.
 */
export function recallByCanal(state: SimState, world: World, ship: ShipState): boolean {
  const { data } = world
  const canal = canalBaseId(data)
  if (data.ships[ship.id]?.navy !== 'unitedStates' || canal === undefined || ship.base === undefined || canalShutFor(state, data, ship.side) === Infinity) return false
  if (ship.laidUp) return true
  if (ship.base === canal) {
    const choice = canalChoice(canalShutFor(state, data, ship.side))
    if (choice === 'come') return false
    if (choice === 'horn') {
      const taskForce = newTaskForce(state, world, ship.side, `${data.ships[ship.id]?.name ?? ship.id}, recalled`, data.bases[canal]?.position ?? HORN_EDGE, 0, [ship])
      order(state, world, taskForce, { kind: 'leave', at: { ...HORN_EDGE }, by: 'round Cape Horn' }, `The staff is sending ${taskForce.name} home round Cape Horn: the Panama Canal is shut.`)
      sailTo(world, taskForce, HORN_EDGE)
    }
    return true
  }
  const at = data.bases[canal]?.position
  if (!at) return false
  const taskForce = newTaskForce(state, world, ship.side, `${data.ships[ship.id]?.name ?? ship.id}, recalled`, data.bases[ship.base]?.position ?? at, 0, [ship])
  order(state, world, taskForce, { kind: 'retire', base: canal }, `The staff is sending ${taskForce.name} to ${data.bases[canal]?.name ?? canal}, for the Panama Canal.`)
  sailTo(world, taskForce, at)
  return true
}

/** A force leaving by the chart's edge has reached it: its ships are gone from the theatre. Returns whether it has. */
export function leaveIfThere(state: SimState, taskForce: TaskForce, at: Position, by: string): boolean {
  if (Math.hypot(taskForce.position.lat - at.lat, (taskForce.position.lon - at.lon) * Math.cos(at.lat * (Math.PI / 180))) * 60 > LEFT_WITHIN_NMI) return false
  for (const id of taskForce.shipIds) {
    const ship = state.ships.find(each => each.id === id)
    if (!ship || ship.sunk) continue
    delete ship.taskForceId
    delete ship.battle
    delete ship.readyAt
    delete ship.conned
    delete ship.helm
    ship.elsewhere = { where: 'withdrawn from the theatre' }
    tell(state, { side: ship.side, kind: 'shipWithdrawn', shipId: ship.id, position: { ...taskForce.position }, detail: by })
  }
  state.taskForces = state.taskForces.filter(other => other !== taskForce)
  for (const engagement of state.engagements) engagement.taskForceIds = engagement.taskForceIds.filter(id => id !== taskForce.id)
  return true
}
