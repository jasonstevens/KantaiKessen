import { beingTakenOff } from '../land/takeOff.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import { foughtFor } from '../land/targets.ts'
import { menOf } from '../logistics/supply.ts'
import type { BaseState, SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { contestFor } from './contest.ts'
import { behindTheArmy, canLeave, moveByRoad, upToTheArmy, wayByRoad } from './overland.ts'
import { allowed, holdPlan, notePlan } from './plans.ts'
import { type Weighing, addTypes, typesOfShips } from './risk.ts'
import { wantsAt } from './runs.ts'
import { HOLD_LANDED_ON_SECONDS, LANDING_KNOTS, STAGING_REACH_NMI, basesNear, escortsAt, expedition, keptForReliefs, nameOf, send, spareMen, weighPassage } from './theatre.ts'

/**
 * Men moved between a side's bases (`doc/ai.md`, "Troop moves"): each formation to where the side's own plan has it
 * next, which is where history had it, and the nearest with men to spare to where a base being fought for is supplied from.
 */

/** The staff's lead for a move: as for a landing. */
const PLAN_LEAD_SECONDS = 12 * SECONDS_PER_DAY
const TROOP_MOVES_A_DAY = 2
/** The ports behind an army that a formation's way to is weighed to, the nearest first. */
const PORTS_TRIED = 3
/** A guard left by those who have gone up to the army is not sent after them. */
const FEWEST_MARCHED = 2000
/** Fewer than this are not worth a convoy. */
const FEWEST_GATHERED = 500

/** Whether the staff moves a side's troops from base to base: the other side's always, the player's where they have left it to them. */
export function staffMovesTroops(state: SimState, side: Side): boolean {
  return state.human !== side || state.staff.troopMoves
}

/** Where a formation is to be by the side's own plan, twelve days from now. */
function plannedBase(state: SimState, world: World, unitId: string): string | undefined {
  return world.data.groundUnits[unitId]?.stations.findLast(station => timeOfDate(station.from) <= state.time + PLAN_LEAD_SECONDS)?.base
}

/** Whether a formation's plan has a move for it still to come within the staff's lead, rather than where it was to be already. */
const dueYet = (state: SimState, world: World, unitId: string): boolean =>
  world.data.groundUnits[unitId]?.stations.some(station => timeOfDate(station.from) > state.time && timeOfDate(station.from) <= state.time + PLAN_LEAD_SECONDS) === true

/** The formations of a side's garrisons that its plan has for a base, and that are not there. */
export function plannedFor(state: SimState, world: World, side: Side, baseId: string): Set<string> {
  const planned = new Set<string>()
  for (const base of state.bases) {
    if (base.side !== side || base.id === baseId || foughtFor(base)) continue
    for (const troops of base.garrison) if (plannedBase(state, world, troops.unitId) === baseId) planned.add(troops.unitId)
  }
  return planned
}

/**
 * Whether a formation stays to hold the base it is at, whatever the plan has for it: one sent there though the plan never
 * had it there, while the base is newly taken or the enemy has lately landed on it. The plan has others come to hold it,
 * and knows nothing of these.
 */
function staysToHold(state: SimState, world: World, base: BaseState, unitId: string): boolean {
  if (![base.landedOn, base.taken].some(since => since !== undefined && state.time - since < HOLD_LANDED_ON_SECONDS)) return false
  return !(world.data.groundUnits[unitId]?.stations ?? []).some(station => station.base === base.id && timeOfDate(station.from) <= state.time + PLAN_LEAD_SECONDS)
}

/** The most men of one formation due to leave a base for another of the side's: what it wants troopships for. */
export function dueToLeave(state: SimState, world: World, base: BaseState): number {
  let most = 0
  for (const troops of base.garrison) {
    const to = menOf(base.garrison) > troops.men && !staysToHold(state, world, base, troops.unitId) ? plannedBase(state, world, troops.unitId) : undefined
    if (to !== undefined && to !== base.id && canLeave(state, world, base, troops) && !wayByRoad(state, world, base.side, base.id, to) && state.bases.some(each => each.id === to && each.side === base.side && !foughtFor(each))) most = Math.max(most, troops.men)
  }
  return most
}

/** Men on their way by sea to a base. */
const boundTo = (state: SimState, side: Side, baseId: string): number =>
  state.taskForces.reduce((sum, each) => sum + (each.side === side && each.mission?.kind === 'reinforce' && each.mission.base === baseId ? menOf(each.cargo?.troops ?? []) : 0), 0)

/** Whether troops could sail from one base of the side's to another now, with the escort there is. */
function weighMove(state: SimState, world: World, side: Side, from: BaseState, to: BaseState, nmi: number): Weighing {
  const nowhere = { lat: 0, lon: 0 }
  const ships = addTypes({ transport: 1 }, typesOfShips(world, escortsAt(state, world, side, from, nmi, to.id).ships))
  return weighPassage(state, world, side, world.data.bases[from.id]?.position ?? nowhere, world.data.bases[to.id]?.position ?? nowhere, ships, LANDING_KNOTS, 'medium')
}

/** Men sent to where a base being fought for is run to from, as many as are wanted there and not yet gathered. */
function gather(state: SimState, world: World, side: Side): number {
  let sent = 0
  for (const contest of state.contests) {
    if (sent >= TROOP_MOVES_A_DAY) break
    const base = state.bases.find(each => each.id === contest.base)
    const staging = state.bases.find(each => each.id === contest.staging)
    if (contest.side !== side || !contest.runs || !base || !staging || (base.ashore?.side === side && base.ashore.takeOff) || beingTakenOff(state, side, base.id)) continue
    const short = wantsAt(state, world, side, base, contest.first).men - spareMen(state, world, staging, contest.base) - boundTo(state, side, staging.id)
    const at = world.data.bases[staging.id]?.position
    if (short < FEWEST_GATHERED || !at) continue
    // What the nearest base with any to spare can give, a convoy a day: more follow from there or beyond.
    for (const { base: from, nmi } of basesNear(state, world, side, at)) {
      if (nmi > STAGING_REACH_NMI) break
      if (from === staging || contestFor(state, side, from.id)) continue
      const found = expedition(state, world, from, staging.id, short, 'reinforce', true)
      if (!found || menOf(found.units) < FEWEST_GATHERED || !weighMove(state, world, side, from, staging, nmi).go || !send(state, world, side, staging, from, nmi, found, 'reinforce')) continue
      sent++
      break
    }
  }
  return sent
}

/** Sends one formation from one base of the side's to another, as much of it as there are troopships for, if the weighing lets it go. */
function move(state: SimState, world: World, side: Side, from: BaseState, to: BaseState, unitId: string): boolean {
  const [fromAt, at] = [world.data.bases[from.id]?.position, world.data.bases[to.id]?.position]
  if (!fromAt || !at) return false
  const found = expedition(state, world, from, to.id, 0, 'invade', true, new Set([unitId]))
  if (!found) return false
  const nmi = distanceNmi(fromAt, at)
  const weighing = weighMove(state, world, side, from, to, nmi)
  const name = world.data.groundUnits[unitId]?.name ?? unitId
  if (!allowed(state, side, 'troopMove', to.id, weighing.go)) {
    holdPlan(state, world, side, 'troopMove', to.id, `the move of the ${name} to ${nameOf(world, to.id)}`, weighing)
    return false
  }
  const known = new Set(state.taskForces.map(each => each.id))
  if (!send(state, world, side, to, from, nmi, found, 'reinforce')) return false
  notePlan(state, world, { side, kind: 'troopMove', base: to.id, standing: 'ordered', weighing, taskForceIds: state.taskForces.filter(each => !known.has(each.id)).map(each => each.id), why: `Moving ${found.stay.length > 0 ? `${menOf(found.units).toLocaleString('en-GB')} men of the` : 'the'} ${name} from ${nameOf(world, from.id)} to ${nameOf(world, to.id)}, where it is next wanted. ${weighing.why}` })
  return true
}

/** Once a day: what a contest wants first, then the formations due at another of the side's bases. */
export function dayOfMoves(state: SimState, world: World, side: Side): void {
  let sent = gather(state, world, side)
  const kept = keptForReliefs(state, world, side)
  for (const from of state.bases) {
    if (from.side !== side || foughtFor(from) || contestFor(state, side, from.id)) continue
    for (const troops of [...from.garrison]) {
      if (sent >= TROOP_MOVES_A_DAY) return
      // One the plan has for a place an army is marching on follows it: by its own roads, or by sea to the nearest port behind it.
      const behind = behindTheArmy(state, world, side, troops.unitId)
      const up = behind.includes(from) ? upToTheArmy(state, world, side, from, behind, troops.unitId) : undefined
      if (up && troops.men >= FEWEST_MARCHED && !staysToHold(state, world, from, troops.unitId) && canLeave(state, world, from, troops)) {
        if (moveByRoad(state, world, side, from, up, troops.unitId)) sent++
        continue
      }
      if (behind.length > 0 && !behind.includes(from) && menOf(from.garrison) > troops.men && !staysToHold(state, world, from, troops.unitId) && canLeave(state, world, from, troops) && !kept(from)) {
        const at = world.data.bases[from.id]?.position ?? { lat: 0, lon: 0 }
        const nmi = (base: BaseState): number => distanceNmi(at, world.data.bases[base.id]?.position ?? at)
        if (behind.sort((a, b) => nmi(a) - nmi(b)).slice(0, PORTS_TRIED).some(base => move(state, world, side, from, base, troops.unitId))) sent++
        continue
      }
      const to = state.bases.find(base => base.id === plannedBase(state, world, troops.unitId))
      // No base is left with nobody in it for the sake of the plan.
      if (menOf(from.garrison) <= troops.men || staysToHold(state, world, from, troops.unitId)) continue
      if (!to || to === from || to.side !== side || !canLeave(state, world, from, troops)) continue
      const way = wayByRoad(state, world, side, from.id, to.id)
      // One that has marched on from where the plan last had it is not marched back there.
      if (way && !dueYet(state, world, troops.unitId)) continue
      if (way && moveByRoad(state, world, side, from, to, troops.unitId)) {
        sent++
        continue
      }
      if (foughtFor(to) || kept(from)) continue
      if (move(state, world, side, from, to, troops.unitId)) sent++
    }
  }
}
