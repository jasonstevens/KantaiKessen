import { timeOfDate } from '../data/check.ts'
import type { Experience, GameData } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { available, chance, committed, fromWater, homeFields, homeInfo, isReequipping } from './squadrons.ts'
import { reinforced } from './ferry.ts'
import type { Squadron } from './types.ts'
import { dayOfWear } from './wear.ts'
import { pressed } from '../land/targets.ts'

/**
 * Pilots and replacements (`doc/simulation/air.md`). Each side is sent so many aircraft with crews a day, more as
 * the war goes on; they fill the squadrons that have fallen below what they opened with, at bases and aboard
 * carriers in port. New crews are as good as their navy was training them by then, and a squadron that is mostly
 * new crews is no better than they are.
 *
 * Crews get better with time together and with action, and a squadron takes a newer type once it is in service and
 * its side has the aircraft to spare.
 */

/** Aircraft with crews reaching the theatre a day, from each date. In date order. */
const PER_DAY: Record<Side, [string, number][]> = {
  allies: [
    ['1941-12-01', 6],
    ['1942-07-01', 14],
    ['1943-01-01', 30],
    ['1943-07-01', 50],
    ['1944-01-01', 80],
    ['1945-01-01', 110],
  ],
  japan: [
    ['1941-12-01', 6],
    ['1942-07-01', 9],
    ['1943-01-01', 14],
    ['1944-01-01', 22],
    ['1945-01-01', 16],
  ],
}

/** How good a new crew is, from each date: Japan's training was cut and cut again, and the Allies' was not. In date order. */
const NEW_CREWS: Record<Side, [string, Experience][]> = {
  allies: [['1941-12-01', 'trained']],
  japan: [
    ['1941-12-01', 'trained'],
    ['1943-07-01', 'green'],
  ],
}

/** A squadron is no better than its new crews once they are more than this share of it. */
const MOSTLY_NEW = 0.5
/** About this share of what a squadron opened with joins it in a day: a detachment of two gets one in five days, not one a day. */
const JOIN_A_DAY = 0.1
/** Days of output held back for losses: squadrons take a newer type only from what the side has above it. */
const KEPT_FOR_LOSSES_DAYS = 10
/** How long a squadron is out of the line learning a type it has just been given. */
export const WORKING_UP_DAYS = 14
/** Days together that make green crews trained, from each date: Japan had little fuel to train with from 1944. In date order. */
const TRAINED_IN_DAYS: Record<Side, [string, number][]> = {
  allies: [['1941-12-01', 60]],
  japan: [
    ['1941-12-01', 90],
    ['1944-01-01', 180],
  ],
}
/** A day on which a squadron met the enemy teaches its crews as much as this many without. */
const ACTION_WORTH_DAYS = 5
/** Days in action that make trained crews veterans. */
export const VETERAN_IN_ACTIONS = 8
const DAY = 86400
const RANK: Record<Experience, number> = { green: 0, trained: 1, veteran: 2 }

function latest<T>(table: [string, T][], time: number): T {
  let value = (table[0] as [string, T])[1]
  for (const [from, each] of table) if (timeOfDate(from) <= time) value = each
  return value
}

/** How many aircraft a side is sent in a day at a time, and how good their crews are. */
export function replacementRate(side: Side, time: number): { perDay: number; crews: Experience } {
  return { perDay: latest(PER_DAY[side], time), crews: latest(NEW_CREWS[side], time) }
}

/** Whether a squadron is somewhere replacements can reach it: at one of the bases they get to (`ferry.ts`), or in a carrier lying in one. */
function reachable(state: SimState, world: World, squadron: Squadron, bases: ReadonlySet<string>): boolean {
  const info = homeInfo(state, world, squadron.home)
  if (!info || info.side !== squadron.side) return false
  if (info.kind === 'base') return info.base.suppliesTons > 0 && !pressed(world.data, info.base) && bases.has(info.base.id)
  return info.ship.base !== undefined && bases.has(info.ship.base) && !info.ship.laidUp
}

/** A carrier's aircraft that came down elsewhere and wait to go back to her: they are made up to nothing where they are. */
const astray = (squadron: Squadron): boolean => squadron.establishment === 0 && squadron.strength > 0

/** A carrier in port has her own aircraft back from the fields and ships they came down on, where replacements could come from there. */
function gatherIn(state: SimState, world: World, squadron: Squadron, bases: ReadonlySet<string>): void {
  if (!('shipId' in squadron.home)) return
  for (const stray of state.squadrons) {
    const room = (squadron.establishment ?? 0) - squadron.strength
    if (room <= 0) return
    if (stray === squadron || !astray(stray) || stray.side !== squadron.side || stray.name !== squadron.name || stray.aircraft !== squadron.aircraft || !reachable(state, world, stray, bases)) continue
    const back = Math.min(room, available(state, stray))
    stray.strength -= back
    squadron.strength += back
  }
}

/** Those whose carrier is gone are a squadron of the field they are on. */
function settleStrays(state: SimState): void {
  if (!state.squadrons.some(astray)) return
  const afloat = new Set(state.ships.flatMap(ship => (ship.sunk ? [] : [ship.id])))
  const aboard = new Set(state.squadrons.flatMap(squadron => ('shipId' in squadron.home && afloat.has(squadron.home.shipId) && (squadron.establishment ?? 0) > 0 ? [`${squadron.side}:${squadron.name}`] : [])))
  for (const squadron of state.squadrons) if (astray(squadron) && !aboard.has(`${squadron.side}:${squadron.name}`)) squadron.establishment = squadron.strength
}

/** Once a day: each side's new aircraft and crews join its squadrons, the emptiest first. */
export function dayOfReplacements(state: SimState, world: World): void {
  for (const squadron of state.squadrons) {
    squadron.establishment ??= squadron.strength
    dayOfWear(state, world, squadron)
  }
  settleStrays(state)
  for (const side of ['allies', 'japan'] as const) {
    const { perDay, crews } = replacementRate(side, state.time)
    // What is not wanted today waits, up to a month's worth.
    state.airPool[side] = Math.min(perDay * 30, state.airPool[side] + perDay)
    const bases = reinforced(state, world, side)
    const short = state.squadrons
      .filter(squadron => squadron.side === side && squadron.strength < (squadron.establishment ?? 0) && reachable(state, world, squadron, bases))
      .sort((a, b) => a.strength / (a.establishment as number) - b.strength / (b.establishment as number) || a.id - b.id)
    for (const squadron of short) gatherIn(state, world, squadron, bases)
    for (const squadron of short) {
      const establishment = squadron.establishment as number
      const join = Math.min(Math.floor(state.airPool[side]), establishment - squadron.strength, chance(state, establishment * JOIN_A_DAY))
      if (state.airPool[side] < 1) break
      if (join <= 0) continue
      state.airPool[side] -= join
      // Its own crews without aircraft take the first of them: they are not new.
      const back = Math.min(join, squadron.rescued ?? 0)
      if (back > 0) squadron.rescued = (squadron.rescued ?? 0) - back
      squadron.newCrews = ((squadron.newCrews ?? 0) * squadron.strength + join - back) / (squadron.strength + join)
      // What the old hands had learnt is spread over more crews.
      const old = (squadron.strength + back) / (squadron.strength + join)
      squadron.seasoning = (squadron.seasoning ?? 0) * old
      squadron.actions = (squadron.actions ?? 0) * old
      squadron.strength += join
      if (squadron.newCrews > MOSTLY_NEW && RANK[crews] < RANK[squadron.experience]) {
        squadron.experience = crews
        squadron.newCrews = 0
        squadron.seasoning = 0
        squadron.actions = 0
      }
    }
    reequip(state, world, side, perDay, bases)
  }
  for (const squadron of state.squadrons) season(state, squadron)
}

/** A day more together: green crews become trained with time, sooner if they have fought, and trained crews veterans only by fighting. */
function season(state: SimState, squadron: Squadron): void {
  if (squadron.strength <= 0 || squadron.experience === 'veteran') return
  squadron.seasoning = (squadron.seasoning ?? 0) + 1
  const actions = squadron.actions ?? 0
  const judged = squadron.experience === 'green'
    ? squadron.seasoning + actions * ACTION_WORTH_DAYS >= latest(TRAINED_IN_DAYS[squadron.side], state.time)
    : actions >= VETERAN_IN_ACTIONS
  if (!judged) return
  squadron.experience = squadron.experience === 'green' ? 'trained' : 'veteran'
  squadron.seasoning = 0
  squadron.actions = 0
  squadron.newCrews = 0
}

/**
 * The newest type in service that took over from a squadron's own, straight or through types between, and that can
 * work from where it lives: a carrier's squadron takes only what flies from a deck.
 */
export function successor(data: GameData, type: string, time: number, deck: boolean): string | undefined {
  const own = data.aircraft[type]
  if (!own) return undefined
  const line = new Set([type])
  for (let grew = true; grew;) {
    grew = false
    for (const [id, aircraft] of Object.entries(data.aircraft)) {
      if (line.has(id) || !aircraft.replaces?.some(old => line.has(old))) continue
      line.add(id)
      grew = true
    }
  }
  let best: string | undefined
  for (const id of [...line].sort()) {
    const aircraft = data.aircraft[id]
    if (id === type || !aircraft || timeOfDate(aircraft.from) > time || aircraft.from <= own.from || (deck && !aircraft.carrier) || fromWater(aircraft) !== fromWater(own)) continue
    if (!best || aircraft.from > (data.aircraft[best]?.from ?? '')) best = id
  }
  return best
}

/**
 * Squadrons flying a type that has been taken over from are given the newer one, those with the oldest aircraft
 * first: where replacements can reach them, with none of their aircraft out, and from what their side has made
 * beyond what it keeps for losses. They are then out of the line while they learn it.
 */
function reequip(state: SimState, world: World, side: Side, perDay: number, bases: ReadonlySet<string>): void {
  const spare = perDay * (30 - KEPT_FOR_LOSSES_DAYS)
  const due = state.squadrons.flatMap(squadron => {
    if (squadron.side !== side || squadron.strength <= 0 || isReequipping(state, squadron) || squadron.servicing.length > 0 || committed(state, squadron) > 0 || !reachable(state, world, squadron, bases)) return []
    const info = homeInfo(state, world, squadron.home)
    const newer = successor(world.data, squadron.aircraft, state.time, info?.kind === 'carrier')
    return newer ? [{ squadron, newer, from: world.data.aircraft[squadron.aircraft]?.from ?? '' }] : []
  }).sort((a, b) => a.from.localeCompare(b.from) || a.squadron.id - b.squadron.id)
  for (const { squadron, newer } of due) {
    // A squadron larger than all the side can ever have spare is not kept waiting for ever.
    const cost = Math.min(squadron.strength, spare)
    if (state.airPool[side] - cost < perDay * KEPT_FOR_LOSSES_DAYS) break
    state.airPool[side] -= cost
    squadron.aircraft = newer
    squadron.reequipping = state.time + WORKING_UP_DAYS * DAY
    const info = homeInfo(state, world, squadron.home)
    tell(state, { side, kind: 'squadronReequipped', ...homeFields(squadron.home), detail: `${squadron.name} has been given the ${world.data.aircraft[newer]?.name ?? newer}.`, ...(info && { position: { ...info.position } }) })
  }
}
