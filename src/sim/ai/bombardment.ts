import { FIELD_OUT_EFFECT, orderBombardment, shareWorth } from '../combat/bombard.ts'
import { gunsKnown } from '../combat/shore.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import type { ShipType } from '../data/schema.ts'
import { foughtFor } from '../land/targets.ts'
import { formTaskForce, stopShort } from '../logistics/convoy.ts'
import { classOf, maxSpeedKnots } from '../logistics/fuel.ts'
import { OFF_BASE_NMI, menOf } from '../logistics/supply.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import type { Mission, Side, TaskForce } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { type Contest, dayAir, goTo, nightAt, passesGuns, pullsOut, shortestWay, tellPullingOut } from './contest.ts'
import { fieldsInUse } from './estimate.ts'
import { allowed, holdPlan, notePlan } from './plans.ts'
import { DAY_DANGER_NMI, addTypes, describeTypes, typesOfShips, weigh } from './risk.ts'
import { wantsAt } from './runs.ts'
import { FEWEST_MEN, LANDING_KNOTS, basesNear, cruise, escortsAt, expedition, fitShips, nameOf, order, outfit, riskAt, send, spareMen, standOff, wayOf } from './theatre.ts'

/**
 * The staff's use of ships' guns on an airfield (`doc/ai.md`, "Bombardments"): fast heavy ships sent in by night to put
 * out the field that holds the day over a base being fought for, and a transport convoy timed for the morning after.
 */

/** What keeps a field out through the day that follows: out, and a day's mending besides. */
const dayOutEffect = (): number => FIELD_OUT_EFFECT * 2
const WORTH_FIRING = 25
const WORTH_SHELLING = 20
const STUNG_SECONDS = 7 * SECONDS_PER_DAY
export const NIGHT_WORK_KNOTS = 26
export const BOMBARD_FROM_NMI = 1300
const ARRIVE_AFTER_DUSK_SECONDS = 3 * 3600
const PASSAGE_KNOTS = 18
/** It waits this far off until it is time to go in, and has so long there. */
const WAIT_NMI = 200
const IN_KNOTS = 28
const THERE_SECONDS = 2 * 3600
const TURNS_BACK_BEFORE_SECONDS = 3 * 3600
const HEAVY: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship', 'heavyCruiser'])

/** The enemy field worth shelling for a contest's sake: at the base or within his day's reach of it, with aircraft enough. The one with most. */
export function fieldToShell(state: SimState, world: World, contest: Contest): BaseState | undefined {
  const at = world.data.bases[contest.base]?.position
  if (!at) return undefined
  return fieldsInUse(state, contest.side)
    .filter(({ base, aircraft }) => aircraft >= WORTH_SHELLING && distanceNmi(world.data.bases[base.id]?.position ?? { lat: 90, lon: 0 }, at) <= DAY_DANGER_NMI)
    .sort((a, b) => b.aircraft - a.aircraft || a.base.id.localeCompare(b.base.id))[0]?.base
}

/** Whether the side has cause to: men wait to go in to the base, or that field's aircraft have sunk ships of its own near there of late. */
function hasCause(state: SimState, world: World, contest: Contest, field: BaseState): boolean {
  const base = state.bases.find(each => each.id === contest.base)
  const staging = state.bases.find(each => each.id === contest.staging)
  if (contest.runs && base && staging && wantsAt(state, world, contest.side, base, contest.first).men >= FEWEST_MEN && spareMen(state, world, staging, contest.base) >= FEWEST_MEN) return true
  const at = world.data.bases[field.id]?.position
  return at !== undefined && state.ships.some(ship => ship.side === contest.side && ship.sunk !== undefined && state.time - ship.sunk.time < STUNG_SECONDS && (ship.damage?.bombHits ?? 0) > 0 && distanceNmi(ship.sunk.position, at) <= DAY_DANGER_NMI)
}

/** Sends a force to shell the field near a contest on the first night it can be there. Returns whether one sails. */
export function bombardTonight(state: SimState, world: World, contest: Contest): boolean {
  const { side } = contest
  const { data } = world
  const field = fieldToShell(state, world, contest)
  const at = field && data.bases[field.id]?.position
  if (!field || !at || !hasCause(state, world, contest, field)) return false
  if (state.taskForces.some(each => each.side === side && each.mission?.kind === 'bombard' && each.mission.base === field.id)) return false
  const risk = riskAt(state, world, side, field, 'landing')
  for (const { base: port, nmi } of basesNear(state, world, side, at)) {
    if (nmi > BOMBARD_FROM_NMI) break
    if (foughtFor(port)) continue
    const fit = fitShips(state, data, port.id, side, contest.base)
    const heavy = fit.filter(each => HEAVY.has(each.type) && (classOf(data, each.ship.id)?.machinery.maxSpeedKnots ?? 0) >= NIGHT_WORK_KNOTS)
      .map(each => ({ ship: each.ship, worth: shareWorth(data, each.ship.id, each.ship.rounds) }))
      .filter(each => each.worth >= WORTH_FIRING / 2)
      .sort((a, b) => b.worth - a.worth || a.ship.id.localeCompare(b.ship.id))
    const chosen: ShipState[] = []
    let effect = 0
    for (const each of heavy) {
      if (effect >= dayOutEffect()) break
      chosen.push(each.ship)
      effect += each.worth
    }
    if (effect < WORTH_FIRING) continue
    // Never under guns as heavy as its own.
    if (gunsKnown(state, world, field).calibreMm >= Math.max(...chosen.map(ship => Math.max(0, ...(classOf(data, ship.id)?.main ?? []).map(mount => data.guns[mount.gun]?.calibreMm ?? 0))))) continue
    const cruiser = fit.find(each => each.type === 'lightCruiser' && (classOf(data, each.ship.id)?.machinery.maxSpeedKnots ?? 0) >= NIGHT_WORK_KNOTS)
    const { ships, loading } = outfit(world, port, fit, [...chosen, ...(cruiser ? [cruiser.ship] : [])], nmi)
    // An oiler would keep it from being in and out in a night, and it goes with a screen or not at all.
    if (loading.oilTons !== undefined || !chosen.every(ship => ships.includes(ship))) continue
    if (passesGuns(state, world, side, data.bases[port.id]?.position ?? at, field, chosen)) continue
    const knots = Math.min(IN_KNOTS, ...ships.map(ship => (classOf(data, ship.id)?.machinery.maxSpeedKnots ?? IN_KNOTS) - 2))
    const soonest = state.time + (Math.max(0, nmi - WAIT_NMI) / PASSAGE_KNOTS + Math.min(nmi, WAIT_NMI) / knots) * 3600
    let arrive = nightAt(soonest, at).dusk + ARRIVE_AFTER_DUSK_SECONDS
    if (arrive < soonest) arrive = nightAt(soonest + SECONDS_PER_DAY / 2, at).dusk + ARRIVE_AFTER_DUSK_SECONDS
    if (arrive < soonest) arrive += SECONDS_PER_DAY
    const from = data.bases[port.id]?.position ?? at
    const weighing = weigh(state, world, { side, at, from, way: shortestWay(world, from, at), arrive, leave: arrive + THERE_SECONDS, ships: typesOfShips(world, ships), speedKnots: knots, risk })
    const to = nameOf(world, field.id)
    if (!allowed(state, side, 'bombard', field.id, weighing.go)) {
      holdPlan(state, world, side, 'bombard', field.id, `the bombardment of the airfield at ${to}`, weighing)
      return false
    }
    const force = formTaskForce(state, world, side, port.id, ships, `${to} bombardment force`, loading)
    if (typeof force === 'string') continue
    order(state, world, force, { kind: 'bombard', base: field.id, home: port.id, arrive }, `The staff has sent a force from ${nameOf(world, port.id)} to shell the airfield at ${to} by night.`)
    goTo(world, force, standOff(world, field.id, port.id, WAIT_NMI), 0, PASSAGE_KNOTS)
    notePlan(state, world, { side, kind: 'bombard', base: field.id, standing: 'ordered', weighing, taskForceIds: [force.id], why: `Shelling the airfield at ${to} by night from ${nameOf(world, port.id)}, with ${describeTypes(typesOfShips(world, ships))}${effect >= dayOutEffect() ? ', to put it out through the day after' : ''}. ${weighing.why}` })
    // Men who wait to go in go by transport for the morning after, if the shelling is to put the field out for the day.
    if (effect >= dayOutEffect() && contest.runs) contest.convoyAt = nightAt(arrive, at).dawn
    return true
  }
  return false
}

/** An hour of a bombardment force's work: to its wait, in, its rounds fired, and out. */
export function hourOfBombard(state: SimState, world: World, taskForce: TaskForce, mission: Extract<Mission, { kind: 'bombard' }>, low: boolean): 'home' | undefined {
  const at = world.data.bases[mission.base]?.position
  const base = state.bases.find(each => each.id === mission.base)
  const knots = Math.min(IN_KNOTS, (maxSpeedKnots(world.data, taskForce) ?? IN_KNOTS) - 2)
  const home = world.data.bases[mission.home]?.position
  if (!at || !base || !home || low) return 'home'
  const nmi = distanceNmi(taskForce.position, at)
  if (taskForce.bombarding) return undefined
  if (mission.fired) {
    // Out of his aircraft's reach as fast as it came.
    if (nmi > DAY_DANGER_NMI + 10) return 'home'
    goTo(world, taskForce, home, 0, knots)
    return undefined
  }
  if (base.side === taskForce.side) return 'home'
  const why = pullsOut(state, world, taskForce, mission)
  if (why !== undefined) {
    tellPullingOut(state, world, taskForce, mission.base, why)
    return 'home'
  }
  // Late: not in time to be done before day.
  if (state.time + (nmi / knots) * 3600 > mission.arrive + 4 * 3600) return 'home'
  if (nmi <= OFF_BASE_NMI - 2) {
    if (orderBombardment(state, world, taskForce, mission.base) !== undefined) return 'home'
    mission.fired = true
    return undefined
  }
  if (state.time + (nmi / knots) * 3600 >= mission.arrive - 1800) {
    goTo(world, taskForce, at, OFF_BASE_NMI - 3, knots)
    stopShort(taskForce, at, OFF_BASE_NMI - 3)
    return undefined
  }
  const wait = standOff(world, mission.base, mission.home, WAIT_NMI)
  if (goTo(world, taskForce, wait, 10, Math.max(12, cruise(state, world, taskForce, (distanceNmi(taskForce.position, wait) + distanceNmi(at, home)) * 1.2, PASSAGE_KNOTS)))) taskForce.route = []
  return undefined
}

/** Once an hour while a convoy is to go in on a bombardment: it sails from the staging base at the hour that has it there at first light. */
export function convoyForDawn(state: SimState, world: World, contest: Contest): void {
  const { side } = contest
  const dawn = contest.convoyAt as SimTime
  const base = state.bases.find(each => each.id === contest.base)
  const staging = state.bases.find(each => each.id === contest.staging && each.side === side && !foughtFor(each))
  const [at, from] = [world.data.bases[contest.base]?.position, world.data.bases[contest.staging ?? '']?.position]
  const hours = at && from ? distanceNmi(at, from) * 1.1 / LANDING_KNOTS : Infinity
  if (!base || !staging || !at || state.time > dawn - (hours - 3) * 3600) {
    delete contest.convoyAt
    return
  }
  if (state.time < dawn - hours * 3600) return
  delete contest.convoyAt
  const wants = wantsAt(state, world, side, base, contest.first)
  const found = expedition(state, world, staging, base.id, Math.max(wants.men, 1), base.side === side ? 'reinforce' : 'invade', true)
  if (!found || menOf(found.units) < FEWEST_MEN) return
  const nmi = distanceNmi(at, from as NonNullable<typeof from>)
  const kind = base.side === side ? 'reinforce' : 'invade'
  const weighing = weigh(state, world, { side, at, from: from as NonNullable<typeof from>, way: wayOf(state, world, side, from as NonNullable<typeof from>, at), arrive: dawn, leave: dawn + SECONDS_PER_DAY / 2, speedKnots: LANDING_KNOTS, risk: riskAt(state, world, side, base, 'landing'), ships: addTypes({ transport: 1 }, typesOfShips(world, escortsAt(state, world, side, staging, nmi, base.id).ships)) })
  const known = new Set(state.taskForces.map(each => each.id))
  // His aircraft are what the shelling is to stop, and are asked after again before dawn: here it is only the player's word.
  if (!allowed(state, side, 'convoy', base.id, true) || !send(state, world, side, base, staging, nmi, found, kind)) return
  const sailed = state.taskForces.filter(each => !known.has(each.id))
  for (const each of sailed) if (each.mission?.kind === kind) {
    each.mission.dawn = dawn
    each.speedKnots = LANDING_KNOTS
  }
  notePlan(state, world, { side, kind: 'convoy', base: base.id, standing: 'ordered', weighing, taskForceIds: sailed.map(each => each.id), why: `Taking ${menOf(found.units).toLocaleString('en-GB')} men to ${nameOf(world, base.id)} by transport from ${nameOf(world, staging.id)}, to be there at first light once the enemy's field has been shelled. It turns back if the field is not believed out. ${weighing.why}` })
}

/** Whether a convoy timed on a bombardment is to turn back: three hours before its dawn the enemy is still believed to hold the day there, or will by dusk. */
export function turnsBack(state: SimState, world: World, side: Side, mission: Extract<Mission, { kind: 'invade' | 'reinforce' }>): boolean {
  if (mission.dawn === undefined || state.time < mission.dawn - TURNS_BACK_BEFORE_SECONDS) return false
  const at = world.data.bases[mission.base]?.position
  const { dawn } = mission
  delete mission.dawn
  if (!at) return true
  const dusk = nightAt(dawn + 6 * 3600, at).dusk
  return dayAir(state, world, side, mission.base) === 'theirs' || Object.entries(state.estimates[side].fields).some(([id, field]) => {
    const there = world.data.bases[id]?.position
    return field.aircraft >= WORTH_SHELLING && there !== undefined && distanceNmi(there, at) <= DAY_DANGER_NMI && state.bases.some(base => base.id === id && base.side !== side) && (field.outUntil ?? -Infinity) < dusk
  })
}

