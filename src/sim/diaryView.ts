import type { Navy } from './data/schema.ts'
import { shipRecord } from './data/ships.ts'
import type { DiaryEntry } from './diary.ts'
import type { SimState, World } from './state.ts'
import type { Side } from './unit/taskForce.ts'

/** A ship in the diary, by the name she is known by. */
export interface DiaryShip {
  id: string
  name: string
  navy: Navy
}

/** One entry of a side's war diary, with the names it is read by. */
export interface DiaryView extends Omit<DiaryEntry, 'action' | 'side'> {
  shipName?: string
  shipNavy?: Navy
  baseName?: string
  action?: { began: number; lost: DiaryShip[]; crippled: DiaryShip[]; hit: DiaryShip[]; claims: string[] }
}

/** So many of the latest entries go with every view; the rest are asked for with `diaryView`. */
export const DIARY_SHOWN = 100

/** A side's war diary, the oldest first: all of it, or the last so many entries. */
export function diaryView(state: SimState, world: World, side: Side, last = Infinity): DiaryView[] {
  const own = state.diary.filter(entry => entry.side === side)
  const named = (id: string): DiaryShip[] => {
    const record = shipRecord(world.data, id)
    return record ? [{ id, name: record.name, navy: record.navy }] : []
  }
  return own.slice(Math.max(0, own.length - last)).map(({ side: _side, detail, action, ...entry }) => {
    const ship = entry.shipId === undefined ? undefined : shipRecord(world.data, entry.shipId)
    const base = entry.baseId === undefined ? undefined : world.data.bases[entry.baseId]
    // A boat doesn't come back: her side never learns how she was lost.
    const boat = entry.kind === 'shipLost' && ship !== undefined && world.data.classes[ship.class]?.type === 'submarine'
    return {
      ...entry,
      ...(entry.position && { position: { ...entry.position } }),
      ...(detail !== undefined && !boat && { detail }),
      ...(ship && { shipName: ship.name, shipNavy: ship.navy }),
      ...(base && { baseName: base.name.replace(/ \(.*/, '') }),
      ...(action && { action: { began: action.began, lost: action.lost.flatMap(named), crippled: action.crippled.flatMap(named), hit: action.hit.flatMap(named), claims: [...action.claims] } }),
    }
  })
}
