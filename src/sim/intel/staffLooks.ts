import { nightAt } from '../ai/contest.ts'
import { HEAVY_TYPES, LOOKED_AT_SECONDS, believedShare, fieldsInUse, merchantsWorth, vacated, worthOf } from '../ai/estimate.ts'
import { airfields, denying, refuge } from '../ai/carriers.ts'
import { type StaffPlan, notePlan, planFor } from '../ai/plans.ts'
import { type Weighing, doubted, riskOrderFor, typesOfShips, weigh, worthAshore } from '../ai/risk.ts'
import { fitShips, nameOf, order, outfit, sail, staffRunsOperations, take } from '../ai/theatre.ts'
import { isHeld } from '../air/readiness.ts'
import { available, squadronOf } from '../air/squadrons.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import type { ShipType } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import type { BaseTarget } from '../land/targets.ts'
import { formTaskForce } from '../logistics/convoy.ts'
import { classOf } from '../logistics/fuel.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import { SIDES, type Mission, type Side, type TaskForce } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { lookerFor, orderLook } from './looks.ts'

/**
 * What the staffs do about harbours (`doc/ai.md`, "Looking into harbours"): each sends an aircraft where a plan it holds
 * turns on ships nobody has seen, and thinks of moving its own fleet from a base the enemy has looked at. The same for
 * both sides.
 */

/** The staff looks into one base no more often than this (judgement): each look tells the enemy what it is thinking of. */
const STAFF_LOOK_EVERY_SECONDS = 3 * SECONDS_PER_DAY
/** What a look found is new enough for a raid to sail on for this long, and one that found nothing out is not flown again sooner (judgement). */
const RAID_LOOK_SECONDS = 5 * SECONDS_PER_DAY
/** What a raid on a base looked at is weighed as: his carriers this far off at dawn, for the day. */
const RAID_FROM_NMI = 200
const RAID_DAY_SECONDS = 12 * 3600
/** His carriers are weighed where they could be off the base within two days of now, at so far a day since they were seen. */
const STEAMING_NMI_A_DAY = 500
const WITHIN_DAYS = 2
const LATELY_SECONDS = SECONDS_PER_DAY
const CARRIERS: readonly ShipType[] = ['fleetCarrier', 'lightCarrier']
/** Ships in harbour are worth looking for before a raid when they are thought to be worth this: a battleship. */
const SHIPS_WORTH = 5
/** A raid that finds less than this share of the ships it came for goes for the field instead, or home (judgement). */
const WORTH_A_RAID = 0.25

/** Whether the staff sends out a side's looks: the other side's always, the player's where they are left to it. */
const staffLooksOut = (state: SimState, side: Side): boolean => state.human !== side || state.staff.looks

/** Once a day, after the staff has planned: a look into each base a plan held back turns on, and the harbours the enemy has looked into. */
export function dayOfLooks(state: SimState, world: World): void {
  for (const side of SIDES) {
    if (staffLooksOut(state, side)) sendLooks(state, world, side)
    for (const baseId of Object.keys(state.estimates[side].lookedAt).sort()) thinkOfLeaving(state, world, side, baseId)
    for (const plan of state.plans.filter(each => each.side === side && each.kind === 'withdraw' && each.standing === 'intended')) {
      // The staff thinks it over for a night. The player's sails on their word, or, with fleet operations left to the staff, unless they hold it.
      if (plan.ruling === 'go' || (plan.ruling === undefined && plan.renewed === state.time && staffRunsOperations(state, side) && state.time - plan.since >= SECONDS_PER_DAY / 2)) leave(state, world, plan)
    }
  }
}

/** Once an hour: harbours the player has said are to be left. */
export function hourOfLeaving(state: SimState, world: World): void {
  for (const plan of state.plans) if (plan.kind === 'withdraw' && plan.standing === 'intended' && plan.ruling === 'go') leave(state, world, plan)
}

function sendLooks(state: SimState, world: World, side: Side): void {
  const estimate = state.estimates[side]
  const wanted = new Map<string, number>()
  for (const plan of state.plans) {
    if (plan.side !== side || plan.standing !== 'held' || plan.ruling !== undefined || !plan.weighing?.goIfAbsent || state.time - plan.renewed >= SECONDS_PER_DAY) continue
    for (const rest of plan.weighing.rests ?? []) if (rest.baseId !== undefined && doubted(state.time, rest)) wanted.set(rest.baseId, Math.max(wanted.get(rest.baseId) ?? 0, rest.worth))
  }
  // The most a field has ever shown is believed of it until it is counted: one that keeps the carriers out of a fleet base of ours may have nothing left.
  for (const baseId of denying(state, world, side)) if (!wanted.has(baseId)) wanted.set(baseId, 0)
  for (const [baseId] of [...wanted].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
    if (state.time - (estimate.looksSent[baseId] ?? -Infinity) < STAFF_LOOK_EVERY_SECONDS) continue
    const by = lookerFor(state, world, side, baseId)
    if (by) orderLook(state, world, side, { squadronId: by.squadronId, aircraft: 1, baseId, staff: true })
  }
}

/**
 * Whether a raid on the ships in a base waits for a look into it: one is on its way or not yet read, or can be sent now. It waits
 * no longer once one has come to nothing, and goes on what the staff believes.
 */
export function lookFirst(state: SimState, world: World, side: Side, baseId: string): boolean {
  const { looks, looksSent } = state.estimates[side]
  const seen = looks[baseId]?.[0]?.time ?? -Infinity
  if (state.time - seen <= RAID_LOOK_SECONDS) return false
  if (state.looks.some(out => out.side === side && out.baseId === baseId)) return true
  if (state.time - (looksSent[baseId] ?? -Infinity) < RAID_LOOK_SECONDS || !staffLooksOut(state, side)) return false
  const by = lookerFor(state, world, side, baseId)
  return by !== undefined && typeof orderLook(state, world, side, { squadronId: by.squadronId, aircraft: 1, baseId, staff: true }) !== 'string'
}

const heaviesAt = (state: SimState, world: World, side: Side, baseId: string): { all: ShipState[]; heavy: ShipState[] } => {
  const all = state.ships.filter(ship => ship.base === baseId && ship.side === side && !ship.sunk && !ship.laidUp && !ship.elsewhere)
  return { all, heavy: all.filter(ship => HEAVY_TYPES.includes(classOf(world.data, ship.id)?.type as ShipType)) }
}

/**
 * What staying in a base the enemy has looked at would risk: the ships and aircraft there against the carriers of his that
 * were seen, counted or given away by signals near enough to come, as if they stood off it at dawn, with what he has ashore in
 * reach. Those the staff only supposes to be in some port or other don't count: a look alone frightens nobody.
 */
export function weighStaying(state: SimState, world: World, side: Side, baseId: string): Weighing | undefined {
  const at = world.data.bases[baseId]?.position
  const { all, heavy } = heaviesAt(state, world, side, baseId)
  if (!at || heavy.length === 0) return undefined
  const { groups } = state.estimates[side]
  const types: Partial<Record<ShipType, number>> = {}
  for (const type of CARRIERS) {
    const near = groups.reduce((sum, group) => sum + (group.from !== 'list' && distanceNmi(group.at, at) <= STEAMING_NMI_A_DAY * (WITHIN_DAYS + (state.time - (group.asOf ?? state.time)) / SECONDS_PER_DAY) ? (group.types[type] ?? 0) : 0), 0)
    if (near > 0) types[type] = near
  }
  const { dawn } = nightAt(state.time, at)
  const enemy = nearestOf(state, world, side, at)
  const from = destination(at, enemy ? bearingDegrees(at, enemy) : 0, RAID_FROM_NMI)
  return weigh(state, world, { side, at, from: at, way: [at], stays: true, arrive: dawn, leave: dawn + RAID_DAY_SECONDS, ships: typesOfShips(world, all), speedKnots: 1, risk: riskOrderFor(state, side, 'striking') }, [{ at: from, types, asOf: state.time, from: 'contact' }])
}

/** The enemy's nearest base to a place. */
function nearestOf(state: SimState, world: World, side: Side, at: Position): Position | undefined {
  let best: { at: Position; nmi: number } | undefined
  for (const base of state.bases) {
    const there = base.side === side ? undefined : world.data.bases[base.id]?.position
    const nmi = there ? distanceNmi(there, at) : Infinity
    if (there && (!best || nmi < best.nmi)) best = { at: there, nmi }
  }
  return best?.at
}

/** The port heavy ships would leave a base for: the nearest out of the enemy's reach that he has not looked at lately either. */
const refugeFrom = (state: SimState, world: World, side: Side, baseId: string): BaseState | undefined => {
  const at = world.data.bases[baseId]?.position
  return at && refuge(state, world, side, at, airfields(state, world, side), id => state.estimates[side].lookedAt[id] !== undefined || vacated(state, side, id))
}

/** A base the enemy has looked at, with heavy ships in it: the staff weighs staying, and means to leave where it should not. */
export function thinkOfLeaving(state: SimState, world: World, side: Side, baseId: string): void {
  if (planFor(state, side, 'withdraw', baseId)?.standing === 'ordered' || !able(state, world, side, baseId).some(ship => HEAVY_TYPES.includes(classOf(world.data, ship.id)?.type as ShipType))) return
  const weighing = weighStaying(state, world, side, baseId)
  const to = weighing && !weighing.go ? refugeFrom(state, world, side, baseId) : undefined
  if (!weighing || !to) return
  const before = planFor(state, side, 'withdraw', baseId)
  const why = `The enemy has looked at ${nameOf(world, baseId)}, and may come for the ships there: they are to leave for ${nameOf(world, to.id)}. His carriers seen near enough to come would be worth ${weighing.theirs} off it at dawn; the ships there and the aircraft in reach are worth ${weighing.ours}${weighing.wantsShips ? '' : ', and are too long under his aircraft without fighters over them'}.`
  const plan = notePlan(state, world, { side, kind: 'withdraw', base: baseId, standing: 'intended', why, weighing })
  if (before || side !== state.human) return
  const position = world.data.bases[baseId]?.position
  tell(state, { side, kind: 'leavingAdvised', baseId, planId: plan.id, ...(position && { position: { ...position } }), detail: `The enemy has looked at ${nameOf(world, baseId)}. The staff expects a carrier raid, and proposes to move the fleet to ${nameOf(world, to.id)}.` })
}

/** The ships in a base that could sail from it now. */
const able = (state: SimState, world: World, side: Side, baseId: string): ShipState[] => fitShips(state, world.data, baseId, side).map(each => each.ship)

/** The heavy ships of a base leave it, with what cruisers and destroyers there are to go with them. */
function leave(state: SimState, world: World, plan: StaffPlan): void {
  const { side } = plan
  const base = state.bases.find(each => each.id === plan.base && each.side === side)
  const from = world.data.bases[plan.base]?.position
  const to = refugeFrom(state, world, side, plan.base)
  const at = to && world.data.bases[to.id]?.position
  if (!base || !from || !to || !at) return
  const fit = fitShips(state, world.data, base.id, side)
  // One way: `outfit` reckons on a passage out and back.
  const { ships, loading } = outfit(world, base, fit, [...take(fit, new Set(HEAVY_TYPES), fit.length), ...take(fit, 'lightCruiser', 2)], distanceNmi(from, at) / 2, true)
  if (ships.length === 0) return
  const force = formTaskForce(state, world, side, base.id, ships, `${nameOf(world, to.id)} fleet`, loading)
  if (typeof force === 'string') return
  state.estimates[side].vacated[base.id] = state.time + LOOKED_AT_SECONDS
  notePlan(state, world, { side, kind: 'withdraw', base: base.id, standing: 'ordered', why: plan.why, ...(plan.weighing && { weighing: plan.weighing }), taskForceIds: [force.id] })
  order(state, world, force, { kind: 'retire', base: to.id }, `The staff has sent the fleet at ${nameOf(world, base.id)} away to ${nameOf(world, to.id)}: the enemy has looked at it.`)
  sail(state, world, force, at, base.id, 20)
}

/**
 * What a carrier force off a base strikes this morning, or `wait` for word of what lies there: where ships in its harbour
 * were what it came for, one of its own aircraft looks first. Found, they are struck, if they are worth more than the
 * field; with less than a quarter of them there it is the field, or, with nothing on that either, `home`.
 */
export function raidTarget(state: SimState, world: World, taskForce: TaskForce, mission: Extract<Mission, { kind: 'raid' }>, target: BaseState, day: number): BaseTarget | 'home' | 'wait' {
  const record = world.data.bases[target.id]
  if (!record || record.canal) return record?.canal ? 'locks' : 'airfield'
  const { side } = taskForce
  const estimate = state.estimates[side]
  // Its airmen have had a day at the field: what lies in the harbour comes next.
  const field = mission.field === mission.struck && mission.struck !== undefined ? 0 : worthAshore(fieldsInUse(state, side).find(each => each.base.id === target.id)?.aircraft ?? 0)
  const expected = estimate.groups.reduce((sum, group) => sum + (group.baseId === target.id ? worthOf(group.types) * believedShare(state, group) : 0), 0)
  // Merchantmen its airmen have seen there, or a look has, are struck once they are worth more than what is left on the field.
  const merchants = merchantsWorth(state, side, target.id)
  if (mission.looked !== day) {
    if (expected < SHIPS_WORTH) return merchants > field ? 'ships' : 'airfield'
    mission.looked = day
    mission.expected = Math.max(mission.expected ?? 0, expected)
    const squadron = state.squadrons
      .filter(each => 'shipId' in each.home && taskForce.shipIds.includes(each.home.shipId) && (world.data.aircraft[each.aircraft]?.radiusNmi ?? 0) >= distanceNmi(taskForce.position, record.position) && world.data.aircraft[each.aircraft]?.role !== 'fighter')
      .sort((a, b) => Number(world.data.aircraft[b.aircraft]?.role === 'floatplane') - Number(world.data.aircraft[a.aircraft]?.role === 'floatplane') || a.id - b.id)
      .find(each => {
        // Where all its bombers are held armed for ships, one of them is told off to look.
        const held = available(state, each) > 0 ? undefined : state.flights.filter(isHeld).flatMap(flight => flight.parts).find(part => part.squadronId === each.id && part.count > 1)
        if (held) held.count -= 1
        const looks = typeof orderLook(state, world, side, { squadronId: each.id, aircraft: 1, baseId: target.id, staff: true }) !== 'string'
        if (held && !looks) held.count += 1
        return looks
      })
    return squadron ? 'wait' : merchants > field ? 'ships' : 'airfield'
  }
  // Its aircraft is on its way there still.
  if (state.looks.some(out => out.side === side && out.baseId === target.id && out.over === undefined && state.flights.some(flight => flight.id === out.flightId && flight.parts.some(part => {
    const home = squadronOf(state, part.squadronId)?.home
    return home !== undefined && 'shipId' in home && taskForce.shipIds.includes(home.shipId)
  })))) return 'wait'
  const look = estimate.looks[target.id]?.[0]
  if (!look || state.time - look.time > LATELY_SECONDS) return merchants > field ? 'ships' : 'airfield'
  const found = worthOf(Object.fromEntries(HEAVY_TYPES.map(type => [type, look.types[type] ?? 0])))
  const there = (found >= (mission.expected ?? 0) * WORTH_A_RAID ? found : 0) + merchants
  if (there > field) return 'ships'
  // One that is there for a landing stays for it, whatever is in the harbour.
  return field > 0 || mission.struck !== undefined || mission.on !== undefined || mission.stay !== undefined ? 'airfield' : 'home'
}
