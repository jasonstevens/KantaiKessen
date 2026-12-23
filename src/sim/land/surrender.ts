import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { sideOf, timeOfDate } from '../data/check.ts'
import type { GameData, Navy, SurrenderPractice } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import { STARVING, addTroops, menOf, strengthOf } from '../logistics/supply.ts'
import type { BaseState, March, SimState, Troops, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { type CutOff, cutOff, marchCutOff } from './cutOff.ts'
import { FALLS, capture } from './invasion.ts'
import { atCrossing } from './march.ts'
import { pocketOf } from './roads.ts'
import { foughtFor, lose } from './targets.ts'

/**
 * Garrisons that give up (`doc/simulation/land.md`, "Giving up"). An army whose commanders surrendered gives up once it
 * is cut off and beaten, or its water has been cut, or it has had nothing to eat for a month; one whose commanders did
 * not never does. No dice: it is done on the day all of it is so.
 */

/** An enemy ashore worth this share of the garrison is across its water; and the days until it is cut, and from then until thirst ends it. */
const WATER_ODDS = 0.25
const WATER_DAYS = 5
const THIRST_DAYS = 2
/** The days without supplies that end a garrison. */
const HUNGER_DAYS = 30

const other = (side: Side): Side => (side === 'allies' ? 'japan' : 'allies')
const figure = (men: number): string => Math.round(men).toLocaleString('en-GB')
const dateOf = (time: SimTime): string => new Date(time * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const nameOf = (world: World, id: string): string => (world.data.bases[id]?.name ?? id).replace(/ \(.*/, '')
/** Whole days since a time. */
const daysSince = (state: SimState, since: SimTime): number => Math.floor((state.time - since) / SECONDS_PER_DAY)

const practices = new WeakMap<GameData, Map<Navy, { from: SimTime; practice: SurrenderPractice }[]>>()

/** What a navy's army did when it was cut off and could not go on, on a day: its latest practice on or before it. */
export function surrenderPracticeFor(data: GameData, navy: Navy, time: SimTime): SurrenderPractice {
  let byNavy = practices.get(data)
  if (!byNavy) {
    byNavy = new Map()
    for (const practice of Object.values(data.surrenderPractice)) byNavy.set(practice.navy, [...(byNavy.get(practice.navy) ?? []), { from: timeOfDate(practice.from), practice }])
    for (const list of byNavy.values()) list.sort((a, b) => a.from - b.from)
    practices.set(data, byNavy)
  }
  const list = byNavy.get(navy)
  const found = list?.findLast(each => each.from <= time)?.practice ?? list?.[0]?.practice
  if (!found) throw new Error(`surrenderPractice: nothing for ${navy}.`)
  return found
}

/** The practice of a force: that of the navy of the larger part of its men. */
function practiceOf(state: SimState, world: World, troops: readonly Troops[], side: Side): SurrenderPractice {
  const men = new Map<Navy, number>()
  for (const each of troops) {
    const navy = world.data.groundUnits[each.unitId]?.navy
    if (navy && sideOf(navy) === side) men.set(navy, (men.get(navy) ?? 0) + each.men)
  }
  const navy = [...men].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? (side === 'japan' ? 'japan' : 'unitedStates')
  return surrenderPracticeFor(world.data, navy, state.time)
}

/** Whether the commander of a force would surrender it. */
export const wouldGiveUp = (state: SimState, world: World, troops: readonly Troops[], side: Side): boolean => practiceOf(state, world, troops, side).capitulates

/** Men of a force are left behind, or are the last of it: the share its army let be taken alive are prisoners, and the rest are dead. Returns the prisoners. */
export function leaveBehind(state: SimState, world: World, troops: readonly Troops[], side: Side, men: number): number {
  const taken = Math.round(men * practiceOf(state, world, troops, side).prisoners)
  state.prisoners[side] += taken
  return taken
}

/** Why a garrison of an army that surrenders can't go on, where it can't. */
function cannotGoOn(state: SimState, base: BaseState): string | undefined {
  if (base.waterCut !== undefined && state.time - base.waterCut >= THIRST_DAYS * SECONDS_PER_DAY) return `its water was cut on ${dateOf(base.waterCut)}`
  if (base.noSupplies !== undefined && state.time - base.noSupplies >= HUNGER_DAYS * SECONDS_PER_DAY) return `it had had no supplies for ${daysSince(state, base.noSupplies)} days`
  return undefined
}

/** How a side's men are cut off, in words: how long without a ship, and whether none can get through or the supplies are running out. */
function cutOffWords(base: BaseState, cut: CutOff): string {
  const ship = cut.since === undefined ? 'no ship since the war opened' : `no ship since ${dateOf(cut.since)}`
  if (cut.why === 'ships') return `${ship}, and none could get through`
  if (base.waterCut !== undefined) return `${ship}, and no water`
  const days = Math.floor(cut.daysLeft)
  return `${ship}, and ${cut.daysLeft <= 0 ? 'no supplies' : days < 1 ? 'less than a day of supplies' : `${days} ${days === 1 ? 'day' : 'days'} of supplies`} left`
}

/** A garrison gives up, whole: its men are prisoners and its base goes to the enemy ashore there or at its water. */
export function giveUp(state: SimState, world: World, base: BaseState, cut: CutOff, why: string): void {
  const side = base.side
  const men = menOf(base.garrison)
  const at = world.data.bases[base.id]?.position
  const detail = `The garrison of ${nameOf(world, base.id)} has surrendered: ${figure(men)} men. It was cut off (${cutOffWords(base, cut)}), and ${why}.`
  state.prisoners[side] += men
  base.garrison = []
  const winner = other(side)
  const troops = base.ashore?.side === winner ? base.ashore.troops : []
  // An army waiting at the water is over it as soon as there is no one to stop it.
  for (const march of troops.length === 0 ? atCrossing(state, base.id, winner) : []) {
    addTroops(troops, march.troops)
    state.marches = state.marches.filter(each => each !== march)
  }
  capture(state, world, base, winner, troops)
  for (const to of [side, winner]) tell(state, { side: to, kind: 'garrisonSurrendered', baseId: base.id, ...(at && { position: { ...at } }), detail })
}

/** A beaten garrison, on a day it is attacked, gives up if its army does and it is cut off. Returns whether it did. */
export function givesUpBeaten(state: SimState, world: World, base: BaseState): boolean {
  const cut = wouldGiveUp(state, world, base.garrison, base.side) ? cutOff(state, world, base.side, base) : undefined
  if (!cut) return false
  giveUp(state, world, base, cut, 'it was beaten')
  return true
}

/** An army on the road is done for: it gives up if its army does, and is otherwise lost to its last man. */
export function giveUpMarch(state: SimState, world: World, march: March, why: string): void {
  const men = menOf(march.troops)
  const gaveUp = wouldGiveUp(state, world, march.troops, march.side)
  const taken = gaveUp ? men : leaveBehind(state, world, march.troops, march.side, men)
  if (gaveUp) state.prisoners[march.side] += men
  state.marches = state.marches.filter(each => each !== march)
  const at = world.data.bases[march.to]?.position
  const detail = `The army falling back from ${nameOf(world, march.from)} on ${nameOf(world, march.to)} ${gaveUp ? `has surrendered: ${figure(men)} men` : `is destroyed: ${figure(men)} men, ${figure(taken)} of them taken prisoner`}. ${why}.`
  for (const to of ['allies', 'japan'] as const) tell(state, { side: to, kind: gaveUp ? 'garrisonSurrendered' : 'landingFought', baseId: march.to, ...(at && { position: { ...at } }), detail })
}

/** The enemy ashore gets across a garrison's water, where its base's water came from outside the ground it holds. */
function dayOfWater(state: SimState, world: World, base: BaseState): void {
  const { ashore } = base
  const across = world.data.bases[base.id]?.water === 'outside' && ashore !== undefined && foughtFor(base) && strengthOf(world.data, ashore.troops) >= WATER_ODDS * strengthOf(world.data, base.garrison)
  if (!across) {
    delete base.waterFrom
    delete base.waterCut
    return
  }
  base.waterFrom ??= state.time
  if (base.waterCut === undefined && state.time - base.waterFrom >= WATER_DAYS * SECONDS_PER_DAY) {
    base.waterCut = state.time
    const at = world.data.bases[base.id]?.position
    for (const side of [base.side, ashore.side]) tell(state, { side, kind: 'waterCut', baseId: base.id, ...(at && { position: { ...at } }), detail: side === base.side ? 'the enemy ashore holds the reservoirs.' : 'our men hold the reservoirs.' })
  }
  // An army that does not give up for it wastes away as one with nothing to eat.
  if (base.waterCut !== undefined && !wouldGiveUp(state, world, base.garrison, base.side)) base.garrison = lose(base.garrison, menOf(base.garrison) * STARVING)
}

/** Whether there is someone for a garrison to give up to: an enemy fighting for its base, or an army of his at its water. */
const enemyThere = (state: SimState, base: BaseState): boolean => (base.ashore !== undefined && foughtFor(base)) || atCrossing(state, base.id, other(base.side)).length > 0

/** Whether a beaten army has a garrison to fall back on that the enemy after it has not beaten too: half his strength, as for a garrison. */
function hasRefuge(state: SimState, world: World, march: March): boolean {
  const to = state.bases.find(base => base.id === march.to && base.side === march.side)
  if (!to) return false
  // All its side has at the bases its roads lead on to from there, too.
  const pocket = new Set(pocketOf(state, world, march.side, to.id))
  const own = state.bases.reduce((sum, base) => sum + (pocket.has(base.id) ? strengthOf(world.data, base.garrison) : 0), 0)
  const enemy = state.bases.find(base => base.id === march.from)?.garrison ?? []
  const after = state.marches.reduce((sum, each) => sum + (each.road === march.road && each.side !== march.side ? strengthOf(world.data, each.troops) : 0), strengthOf(world.data, enemy))
  return own >= FALLS * after
}

/** Once a day, after the fight ashore: the garrisons and beaten armies that give up. */
export function dayOfSurrender(state: SimState, world: World): void {
  for (const base of state.bases) {
    if (menOf(base.garrison) > 0 && base.suppliesTons <= 0) base.noSupplies ??= state.time
    else delete base.noSupplies
    dayOfWater(state, world, base)
    const { ashore } = base
    // Men who have lost their base and hold out in the hills.
    const inland = ashore?.fellBack && wouldGiveUp(state, world, ashore.troops, ashore.side) ? cutOff(state, world, ashore.side, base) : undefined
    if (ashore && inland) {
      const men = menOf(ashore.troops)
      const at = world.data.bases[base.id]?.position
      const detail = `The men who fell back inland from ${nameOf(world, base.id)} have surrendered: ${figure(men)} men. They had lost their base and were cut off (${cutOffWords(base, inland)}).`
      state.prisoners[ashore.side] += men
      delete base.ashore
      delete base.defence
      for (const side of ['allies', 'japan'] as const) tell(state, { side, kind: 'garrisonSurrendered', baseId: base.id, ...(at && { position: { ...at } }), detail })
      continue
    }
    if (menOf(base.garrison) === 0 || !enemyThere(state, base)) continue
    const why = cannotGoOn(state, base)
    const cut = why && wouldGiveUp(state, world, base.garrison, base.side) ? cutOff(state, world, base.side, base) : undefined
    if (why && cut) giveUp(state, world, base, cut, why)
  }
  for (const march of [...state.marches]) {
    if (!march.beaten || state.bases.find(base => base.id === march.from)?.side === march.side || !wouldGiveUp(state, world, march.troops, march.side) || !marchCutOff(state, world, march) || hasRefuge(state, world, march)) continue
    giveUpMarch(state, world, march, 'It was cut off, and the enemy held the base it had left')
  }
}
