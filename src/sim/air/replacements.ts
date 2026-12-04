import { timeOfDate } from '../data/check.ts'
import type { Experience } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { homeInfo } from './squadrons.ts'
import type { Squadron } from './types.ts'

/**
 * Pilots and replacements (`doc/simulation/air.md`). Each side is sent so many aircraft with crews a day, more as
 * the war goes on; they fill the squadrons that have fallen below what they opened with, at bases and aboard
 * carriers in port. New crews are as good as their navy was training them by then, and a squadron that is mostly
 * new crews is no better than they are.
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
/** No more than this share of what a squadron opened with joins it in a day. */
const JOIN_A_DAY = 0.1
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

/** Whether a squadron is somewhere replacements can reach it: a base with supplies, or a carrier lying in port. */
function reachable(state: SimState, world: World, squadron: Squadron): boolean {
  const info = homeInfo(state, world, squadron.home)
  if (!info || info.side !== squadron.side) return false
  if (info.kind === 'base') return info.base.suppliesTons > 0 && !info.base.ashore
  return info.ship.base !== undefined && !info.ship.laidUp
}

/** Once a day: each side's new aircraft and crews join its squadrons, the emptiest first. */
export function dayOfReplacements(state: SimState, world: World): void {
  for (const squadron of state.squadrons) squadron.establishment ??= squadron.strength
  for (const side of ['allies', 'japan'] as const) {
    const { perDay, crews } = replacementRate(side, state.time)
    // What is not wanted today waits, up to a month's worth.
    state.airPool[side] = Math.min(perDay * 30, state.airPool[side] + perDay)
    const short = state.squadrons
      .filter(squadron => squadron.side === side && squadron.strength < (squadron.establishment ?? 0) && reachable(state, world, squadron))
      .sort((a, b) => a.strength / (a.establishment as number) - b.strength / (b.establishment as number) || a.id - b.id)
    for (const squadron of short) {
      const establishment = squadron.establishment as number
      const join = Math.min(Math.floor(state.airPool[side]), establishment - squadron.strength, Math.max(1, Math.ceil(establishment * JOIN_A_DAY)))
      if (join <= 0) break
      state.airPool[side] -= join
      squadron.newCrews = ((squadron.newCrews ?? 0) * squadron.strength + join) / (squadron.strength + join)
      squadron.strength += join
      if (squadron.newCrews > MOSTLY_NEW && RANK[crews] < RANK[squadron.experience]) {
        squadron.experience = crews
        squadron.newCrews = 0
      }
    }
  }
}
