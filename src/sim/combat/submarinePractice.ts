import { timeOfDate } from '../data/check.ts'
import type { AntiSubmarine, Experience, GameData, Navy, PatrolArea, SubmarinePractice } from '../data/schema.ts'
import { shipRecord } from '../data/ships.ts'
import type { ShipState } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'

/**
 * How each navy used its submarines and hunted the enemy's, by date (`src/data/submarinePractice/`,
 * `src/data/antiSubmarine/`), the waters its staff sends boats to (`src/data/patrolAreas/`), and how good a boat's
 * crew is. What differs between the sides is all here, as data: the rules are the same for both.
 */

type Dated = { navy: Navy; from: string }
type Entries<T> = Map<Navy, { from: number; entry: T }[]>

/** A lookup of a navy's latest entry on or before a time. A navy with none of its own goes by the American. */
function byDate<T extends Dated>(kind: 'antiSubmarine' | 'submarinePractice', of: (data: GameData) => Record<string, T>): (data: GameData, navy: Navy, time: number) => T {
  const cache = new WeakMap<GameData, Entries<T>>()
  return (data, navy, time) => {
    let entries = cache.get(data)
    if (!entries) {
      entries = new Map()
      for (const entry of Object.values(of(data))) entries.set(entry.navy, [...(entries.get(entry.navy) ?? []), { from: timeOfDate(entry.from), entry }])
      for (const list of entries.values()) list.sort((a, b) => b.from - a.from)
      cache.set(data, entries)
    }
    const list = entries.get(navy) ?? entries.get('unitedStates')
    const found = list?.find(each => each.from <= time) ?? list?.at(-1)
    if (!found) throw new Error(`${kind}: nothing for ${navy}.`)
    return found.entry
  }
}

/** How a navy uses its submarines on a day. */
export const submarinePracticeFor = byDate<SubmarinePractice>('submarinePractice', data => data.submarinePractice)

/** What a navy hunts submarines with on a day. */
export const antiSubmarineFor = byDate<AntiSubmarine>('antiSubmarine', data => data.antiSubmarine)

/** The navy of a ship; a merchant ship with no name of her own has her side's largest. */
export const navyOf = (data: GameData, ship: Pick<ShipState, 'id' | 'side'>): Navy => shipRecord(data, ship.id)?.navy ?? (ship.side === 'japan' ? 'japan' : 'unitedStates')

/** How a boat's navy uses her on a day. */
export const practiceOf = (data: GameData, boat: Pick<ShipState, 'id' | 'side'>, time: number): SubmarinePractice => submarinePracticeFor(data, navyOf(data, boat), time)

export type NamedArea = PatrolArea & { id: string }
const areas = new WeakMap<GameData, Record<Side, NamedArea[]>>()

/** The waters a side's staff sends its boats to, by name. */
export function patrolAreasOf(data: GameData, side: Side): NamedArea[] {
  let sides = areas.get(data)
  if (!sides) {
    const all = Object.entries(data.patrolAreas).map(([id, area]) => ({ id, ...area })).sort((a, b) => a.name.localeCompare(b.name))
    sides = { allies: all.filter(area => area.side === 'allies'), japan: all.filter(area => area.side === 'japan') }
    areas.set(data, sides)
  }
  return sides[side]
}

/** A crew is green on her first patrol and a veteran one from her sixth. Judgement. */
const VETERAN_AFTER = 5

/** How good a boat's crew is, by the patrols she has finished. */
export function crewOf(boat: Pick<ShipState, 'patrols'>): Experience {
  const patrols = boat.patrols ?? 0
  return patrols === 0 ? 'green' : patrols < VETERAN_AFTER ? 'trained' : 'veteran'
}
