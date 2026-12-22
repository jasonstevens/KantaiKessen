import { sideOf, timeOfDate } from '../data/check.ts'
import { shipRecord } from '../data/ships.ts'
import type { AirPractice, GameData, Navy } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import type { Home } from './types.ts'

/**
 * How each navy worked its aircraft, by date (`src/data/airPractice/`, `doc/simulation/air.md`). Everything that
 * follows a navy's habit reads it through `practiceFor`, so that an admiral's doctrine can one day change a part of it
 * for his own force in that one place.
 */

const entries = new WeakMap<GameData, Map<Navy, { from: number; practice: AirPractice }[]>>()

/** A navy's practice on a day: its latest entry on or before it. One without its own (it had no carriers) goes by its side's largest. */
export function practiceOf(data: GameData, navy: Navy, time: number): AirPractice {
  let byNavy = entries.get(data)
  if (!byNavy) {
    byNavy = new Map()
    for (const practice of Object.values(data.airPractice)) byNavy.set(practice.navy, [...(byNavy.get(practice.navy) ?? []), { from: timeOfDate(practice.from), practice }])
    for (const list of byNavy.values()) list.sort((a, b) => b.from - a.from)
    entries.set(data, byNavy)
  }
  const list = byNavy.get(navy) ?? byNavy.get(sideOf(navy) === 'japan' ? 'japan' : 'unitedStates')
  const found = list?.find(entry => entry.from <= time) ?? list?.at(-1)
  if (!found) throw new Error(`airPractice: nothing for ${navy}.`)
  return found.practice
}

/** The practice of a ship's or a base's navy today. */
export function practiceFor(state: SimState, world: World, home: Home): AirPractice {
  if ('shipId' in home) return practiceOf(world.data, shipRecord(world.data, home.shipId)?.navy ?? 'unitedStates', state.time)
  const side = state.bases.find(base => base.id === home.baseId)?.side ?? 'allies'
  const owner = world.data.bases[home.baseId]?.owners.findLast(entry => entry.side === side)?.navy
  return practiceOf(world.data, owner ?? (side === 'japan' ? 'japan' : 'unitedStates'), state.time)
}
