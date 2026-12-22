import type { SimTime } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import type { Crews, GameData, Navy, ShipType } from '../data/schema.ts'

/** What a navy's crews could do about damage from a day: the latest of its entries in `src/data/crews/` on or before it. */
export type DamageControl = Crews['damageControl']

/** Two 60-gallon-a-minute petrol pumps in a destroyer, four in a cruiser, six in a capital ship: 0.23 cubic metres a minute each. */
const PETROL_PUMPS = { capital: 1.4, cruiser: 0.9, destroyer: 0.45 }

const entries = new WeakMap<GameData, Map<Navy, { from: SimTime; damageControl: DamageControl }[]>>()

export function damageControlOf(data: GameData, navy: Navy, time: SimTime): DamageControl {
  let byNavy = entries.get(data)
  if (!byNavy) {
    byNavy = new Map()
    for (const { navy: whose, from, damageControl } of Object.values(data.crews)) byNavy.set(whose, [...(byNavy.get(whose) ?? []), { from: timeOfDate(from), damageControl }])
    for (const list of byNavy.values()) list.sort((a, b) => b.from - a.from)
    entries.set(data, byNavy)
  }
  const list = byNavy.get(navy)
  const found = list?.find(entry => entry.from <= time) ?? list?.at(-1)
  if (!found) throw new Error(`crews: nothing for ${navy}.`)
  return found.damageControl
}

/** Which of the three sizes the data gives a figure for a ship is. */
export function sizeOf(type: ShipType): 'capital' | 'cruiser' | 'destroyer' {
  switch (type) {
    case 'battlecruiser':
    case 'battleship':
    case 'fleetCarrier':
      return 'capital'
    case 'destroyer':
    case 'escort':
      return 'destroyer'
    default:
      return 'cruiser'
  }
}

/**
 * What her portable pumps move, in cubic metres a minute. Those driven by petrol always run; the electric submersible
 * ones, the rest of what a navy's ships carried, only while she has power of any kind.
 */
export function portablePumpsOf(control: DamageControl, type: ShipType, power: boolean): number {
  const all = control.portablePumps[sizeOf(type)]
  return power ? all : Math.min(all, PETROL_PUMPS[sizeOf(type)])
}
