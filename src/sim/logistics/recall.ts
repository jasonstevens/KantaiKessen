import { formatTime, SECONDS_PER_DAY as DAY } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import { isUnnamed } from '../data/ships.ts'
import { tell } from '../detect/messages.ts'
import type { ShipState, SimState, World } from '../state.ts'
import { canalBaseId, recallByCanal } from './canal.ts'

/**
 * Recalls (`doc/simulation/logistics.md`, "Recalls"). A ship whose record has her leaving the theatre is recalled
 * on that day and goes the next time she lies in port. Her side may keep her instead, for the rest of the war: the
 * commander judging that the theatre she was wanted in matters less than this one. Nothing is given up for it; what
 * keeping her costs elsewhere is outside the chart.
 */

/** How many days before a ship's recall her side hears of it and may keep her. */
export const RECALL_NOTICE_DAYS = 30

/** The day a ship is recalled, where her record has one in this war and she is still in it to go. */
export function recallOf(state: SimState, data: World['data'], ship: ShipState): number | undefined {
  if (ship.sunk || isUnnamed(ship.id)) return undefined
  if (ship.elsewhere && !ship.elsewhere.arrives) return undefined
  const leaves = data.ships[ship.id]?.leaves
  if (leaves === undefined) return undefined
  const time = timeOfDate(leaves)
  return time > state.startTime ? time : undefined
}

/** A recall her side has heard of: within the notice before it, or past it with her not yet gone. */
export function recallHeard(state: SimState, data: World['data'], ship: ShipState): number | undefined {
  const time = recallOf(state, data, ship)
  return time !== undefined && state.time >= time - RECALL_NOTICE_DAYS * DAY ? time : undefined
}

/** Keeps a recalled ship in the theatre for good, or lets her go after all. */
export function keepShip(ship: ShipState, keep: boolean): void {
  if (keep) ship.kept = true
  else delete ship.kept
}

/**
 * Once a day: each side hears of the recalls coming in the notice, and the recalled ships not kept go from port:
 * an American ship by the Panama Canal (`canal.ts`), any other from the port she lies at.
 */
export function dayOfRecalls(state: SimState, world: World): void {
  const { data } = world
  for (const ship of [...state.ships]) {
    const time = recallOf(state, data, ship)
    if (time === undefined) continue
    const heard = time - RECALL_NOTICE_DAYS * DAY
    if (heard > state.startTime && heard > state.time - DAY && heard <= state.time) {
      tell(state, { side: ship.side, kind: 'shipRecalled', shipId: ship.id, detail: formatTime(time).split(',')[0] as string })
    }
    if (ship.kept || ship.base === undefined || ship.elsewhere || time > state.time) continue
    if (recallByCanal(state, world, ship)) continue
    const position = data.bases[ship.base]?.position
    tell(state, { side: ship.side, kind: 'shipWithdrawn', shipId: ship.id, baseId: ship.base, ...(position && { position: { ...position } }), ...(ship.base === canalBaseId(data) && { detail: 'through the Panama Canal' }) })
    delete ship.base
    delete ship.berth
    delete ship.settled
    delete ship.laidUp
    delete ship.repair
    delete ship.passage
    ship.elsewhere = { where: 'withdrawn from the theatre' }
  }
}

