import { timeOfDate } from '../data/check.ts'
import type { Base, ShipType } from '../data/schema.ts'
import { classOf } from '../logistics/fuel.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'

/**
 * The war's ending (`doc/simulation/war.md`): on 15 August 1945, or sooner when one side's carriers, battleships and half
 * its ports are gone.
 */

/** The war ends at the start of this day, GMT, if it has not ended sooner. */
export const WAR_ENDS = timeOfDate('1945-08-15')
/** What a base counts for beside another, by its port: in the war's ending, in what the staff strips to help what, and in the tools' score. One per line, in name order. */
export const PORT_WORTH: Record<Base['port'], number> = {
  anchorage: 2,
  fleetBase: 15,
  harbour: 5,
}
/** The ships whose loss is a fleet's: with none of them left, and half its ports gone, a side is beaten. */
const CAPITAL: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship', 'fleetCarrier', 'lightCarrier'])
const PORTS_LOST_SHARE = 0.5

/** The side that is beaten outright, if either is: no capital ship afloat or to come, and half its ports lost. */
export function beaten(state: SimState, world: World): Side | undefined {
  const capital: Record<Side, number> = { allies: 0, japan: 0 }
  for (const ship of state.ships) {
    if (ship.sunk || (ship.elsewhere && !ship.elsewhere.arrives)) continue
    if (CAPITAL.has(classOf(world.data, ship.id)?.type as ShipType)) capital[ship.side]++
  }
  for (const side of ['allies', 'japan'] as const) {
    if (capital[side] > 0) continue
    let had = 0
    let has = 0
    for (const base of state.bases) {
      const record = world.data.bases[base.id]
      if (!record || record.port === 'anchorage') continue
      let first: Side | undefined
      for (const owner of record.owners) if (first === undefined || timeOfDate(owner.from) <= state.startTime) first = owner.side
      if (first !== side) continue
      had += PORT_WORTH[record.port]
      if (base.side === side) has += PORT_WORTH[record.port]
    }
    if (had > 0 && has <= had * (1 - PORTS_LOST_SHARE)) return side
  }
  return undefined
}

/** Once a day: the war ends on its last day, or when one side is beaten outright. */
export function dayOfWar(state: SimState, world: World): void {
  if (state.ended) return
  const loser = beaten(state, world)
  if (loser) state.ended = { time: state.time, beaten: loser }
  else if (state.time >= WAR_ENDS) state.ended = { time: state.time }
}
