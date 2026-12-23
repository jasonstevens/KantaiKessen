import { SECONDS_PER_DAY } from '../core/clock.ts'
import { sideOf, timeOfDate } from '../data/check.ts'
import type { Base, GameData, ShipType } from '../data/schema.ts'
import { isUnnamed } from '../data/ships.ts'
import { classOf } from '../logistics/fuel.ts'
import { classInHistory } from '../logistics/rebuild.ts'
import { specialSide } from '../air/special.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'

/**
 * The war beside the war as it went (`doc/simulation/war.md`): on one date, the bases each side holds, the ships it has
 * lost and its men taken prisoner. It counts and doesn't judge: no points, no result.
 */

/** The fates that are a ship lost to the war: sunk, scuttled after damage, or wrecked past repair. */
export const LOST: ReadonlySet<string> = new Set(['constructiveLoss', 'scuttled', 'sunk'])

/** Named ships lost, by type. */
export type Losses = Partial<Record<ShipType, number>>

/** One side of the war at a date: the bases it holds, by their port, and what it has lost since the war opened. */
export interface Ledger {
  bases: Record<Base['port'], number>
  lost: Losses
  /** Merchant ships and transports lost, and men taken prisoner; undefined where history's figure is not on record here. */
  merchants?: number
  prisoners?: number
}

/** A side's war beside history. */
export interface Comparison {
  /** The side as it is, and the enemy as far as the side knows him (in full once the war is over). */
  own: Ledger
  enemy: Ledger
  /** Both as they were on this date in history. */
  ownInHistory: Ledger
  enemyInHistory: Ledger
  /** Special attack, once the side knows anything of it, beside what it was in history. */
  special?: SpecialFigures
}

/**
 * What special attack cost and did. The side that flew it knows what left, came home and went in, and what it claims; the
 * side attacked, what struck its ships or fell close aboard, what it shot down and the ships it lost by it. Once the war is over each knows both.
 */
export interface SpecialFigures {
  flown?: { sorties: number; returned: number; expended: number; claimed: number }
  met?: { crashed: number; nearMisses: number; shotDown: number; sunk: number }
  inHistory: typeof SPECIAL_IN_HISTORY
}

/**
 * History's whole count, October 1944 to August 1945: 2,550 missions to the end of Okinawa (US Strategic Bombing Survey, Summary
 * Report); 314 struck a ship, 160 fell close enough aboard to damage one and 46 ships sunk (COMINCH Information Bulletin No. 29, chapter II); and
 * 2,525 airmen of the navy and 1,387 of the army killed (Wikipedia, "Kamikaze").
 */
export const SPECIAL_IN_HISTORY = { sorties: 2550, crashed: 314, nearMisses: 160, sunk: 46, airmen: 3912 } as const

function specialFigures(state: SimState, world: World, side: Side): SpecialFigures | undefined {
  const special = state.special
  if (!special) return undefined
  const { ledger } = special
  const flier = specialSide(world.data)
  const flown = (side === flier || state.ended !== undefined) && ledger.sorties > 0
  const met = (side !== flier || state.ended !== undefined) && special.met !== undefined
  if (!flown && !met) return undefined
  return {
    ...(flown && { flown: { sorties: ledger.sorties, returned: ledger.returned, expended: ledger.expended, claimed: ledger.claimed } }),
    ...(met && { met: { crashed: ledger.crashed, nearMisses: ledger.nearMisses, shotDown: ledger.shotDown, sunk: ledger.sunk } }),
    inHistory: SPECIAL_IN_HISTORY,
  }
}

export const other = (side: Side): Side => (side === 'allies' ? 'japan' : 'allies')
const noLedger = (): Ledger => ({ bases: { anchorage: 0, fleetBase: 0, harbour: 0 }, lost: {} })

/** How many bases a side holds, whatever their ports. */
export const basesHeld = ({ bases }: Ledger): number => bases.anchorage + bases.fleetBase + bases.harbour

function count(losses: Losses, type: ShipType): void {
  losses[type] = (losses[type] ?? 0) + 1
}

const remembered = new Map<string, Record<Side, Ledger>>()

/** Both sides as history had them at a date, for a war that opened at another: bases held, and ships and prisoners lost between the two. */
export function historyAt(data: GameData, startTime: number, time: number): Record<Side, Ledger> {
  const day = Math.floor(time / SECONDS_PER_DAY)
  const key = `${startTime}:${day}`
  const known = remembered.get(key)
  if (known) return known
  const ledgers: Record<Side, Ledger> = { allies: noLedger(), japan: noLedger() }
  for (const record of Object.values(data.bases)) {
    let holder: Side | undefined
    for (const owner of record.owners) if (holder === undefined || timeOfDate(owner.from) <= time) holder = owner.side
    if (holder) ledgers[holder].bases[record.port]++
  }
  for (const [id, ship] of Object.entries(data.ships)) {
    // A ship of a what-if has no fate in this war's history to set beside it.
    if (ship.whatIf !== undefined || !LOST.has(ship.fate.kind) || ship.fate.date === undefined) continue
    // Lost after she had left for another sea, she is no loss of this war.
    if (ship.leaves !== undefined && ship.fate.date > ship.leaves) continue
    const when = timeOfDate(ship.fate.date)
    // As she was the day she was lost: Chitose, converted by then, is a light carrier, whatever this war has made of her.
    const type = data.classes[classInHistory(data, id, when) ?? '']?.type
    if (type && when >= startTime && when <= time) count(ledgers[sideOf(ship.navy)].lost, type)
  }
  for (const { side, date, men } of Object.values(data.prisoners)) {
    const when = timeOfDate(date)
    if (when >= startTime && when <= time) ledgers[side].prisoners = (ledgers[side].prisoners ?? 0) + men
  }
  if (remembered.size > 64) remembered.clear()
  remembered.set(key, ledgers)
  return ledgers
}

/** Both sides as the war has them now. With `knownTo`, the other side's losses are only those that side saw. */
export function ledgersNow(state: SimState, world: World, knownTo?: Side): Record<Side, Ledger> {
  const ledgers: Record<Side, Ledger> = { allies: noLedger(), japan: noLedger() }
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (record) ledgers[base.side].bases[record.port]++
  }
  const merchants: Record<Side, number> = { allies: 0, japan: 0 }
  for (const ship of state.ships) {
    if (!ship.sunk) continue
    if (knownTo !== undefined && ship.side !== knownTo && !ship.sunk.seen) continue
    if (isUnnamed(ship.id)) merchants[ship.side]++
    else {
      const type = classOf(world.data, ship.id)?.type
      if (type) count(ledgers[ship.side].lost, type)
    }
  }
  for (const side of ['allies', 'japan'] as const) {
    ledgers[side].merchants = merchants[side]
    ledgers[side].prisoners = state.prisoners[side]
  }
  return ledgers
}

/** A side's war beside history. While the war goes on it counts only the enemy ships the side saw sink; once it is over, all of them. */
export function comparison(state: SimState, world: World, side: Side): Comparison {
  const special = specialFigures(state, world, side)
  return { ...setBeside(state, world, side, ledgersNow(state, world, state.ended ? undefined : side)), ...(special && { special }) }
}

/** Ledgers of the war now, from one side, beside history's of the same date. */
export function setBeside(state: SimState, world: World, side: Side, now: Record<Side, Ledger>): Comparison {
  const then = historyAt(world.data, state.startTime, state.time)
  return { own: now[side], enemy: now[other(side)], ownInHistory: then[side], enemyInHistory: then[other(side)] }
}
