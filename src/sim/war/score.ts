import { WARSHIP_VALUE } from '../combat/submarine.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { sideOf, timeOfDate } from '../data/check.ts'
import type { Base, GameData, ShipType } from '../data/schema.ts'
import { isUnnamed } from '../data/ships.ts'
import { classOf } from '../logistics/fuel.ts'
import { classInHistory } from '../logistics/rebuild.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'

/**
 * The war's score and ending (`doc/simulation/war.md`). A side is scored against the war as it went: the bases
 * it holds beside those it held on the same date, the ships it has lost beside those it had lost, and the
 * enemy's likewise. The war ends on 15 August 1945, or sooner when one side's capital ships and ports are gone.
 */

/** The war ends at the start of this day, GMT, if it has not ended sooner. */
export const WAR_ENDS = timeOfDate('1945-08-15')
/** What a base counts for, by its port. One per line, in name order. */
export const PORT_POINTS: Record<Base['port'], number> = {
  anchorage: 2,
  fleetBase: 15,
  harbour: 5,
}
/** The fates that are a ship lost to the war: sunk, scuttled after damage, or wrecked past repair. */
export const LOST: ReadonlySet<string> = new Set(['constructiveLoss', 'scuttled', 'sunk'])
/** The ships whose loss is a fleet's: with none of them left, and half its ports gone, a side is beaten. */
const CAPITAL: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship', 'fleetCarrier', 'lightCarrier'])
const PORTS_LOST_SHARE = 0.5
/** A score this far ahead of history is a victory, and this far a decisive one; as far behind, a defeat. */
const VICTORY_POINTS = 40
const DECISIVE_POINTS = 150

export const RESULTS = ['decisiveVictory', 'victory', 'draw', 'defeat', 'decisiveDefeat'] as const
export type Result = (typeof RESULTS)[number]

/** Ships lost, by type, with what they count for. */
export interface Losses {
  byType: Partial<Record<ShipType, number>>
  points: number
}

/** One side of the war at a date: what it holds, and what it has lost since the war opened. */
export interface Ledger {
  bases: number
  basePoints: number
  lost: Losses
}

/** How a side stands against history. */
export interface Standing {
  side: Side
  /** The side as it is, and the enemy as far as the side knows him (in full once the war is over). */
  own: Ledger
  enemy: Ledger
  /** Both as they were on this date in history. */
  ownInHistory: Ledger
  enemyInHistory: Ledger
  /** Merchant ships and transports lost, which history has no count of here. */
  merchantsLost: number
  enemyMerchantsLost: number
  /** Men of the side's taken prisoner, and of the enemy's: a tally beside the score, which counts bases and ships alone. */
  prisonersLost: number
  prisonersTaken: number
  /** Points ahead of history for bases, for ships, and together. */
  basesScore: number
  shipsScore: number
  score: number
  result: Result
}

const other = (side: Side): Side => (side === 'allies' ? 'japan' : 'allies')
const noLosses = (): Losses => ({ byType: {}, points: 0 })
const noLedger = (): Ledger => ({ bases: 0, basePoints: 0, lost: noLosses() })

function count(losses: Losses, type: ShipType): void {
  losses.byType[type] = (losses.byType[type] ?? 0) + 1
  losses.points += WARSHIP_VALUE[type]
}

const remembered = new Map<string, Record<Side, Ledger>>()

/** Both sides as history had them at a date, for a war that opened at another: bases held, and ships lost between the two. */
export function historyAt(data: GameData, startTime: number, time: number): Record<Side, Ledger> {
  const day = Math.floor(time / SECONDS_PER_DAY)
  const key = `${startTime}:${day}`
  const known = remembered.get(key)
  if (known) return known
  const ledgers: Record<Side, Ledger> = { allies: noLedger(), japan: noLedger() }
  for (const record of Object.values(data.bases)) {
    let holder: Side | undefined
    for (const owner of record.owners) if (holder === undefined || timeOfDate(owner.from) <= time) holder = owner.side
    if (!holder) continue
    ledgers[holder].bases++
    ledgers[holder].basePoints += PORT_POINTS[record.port]
  }
  for (const [id, ship] of Object.entries(data.ships)) {
    // A ship of a what-if has no fate in this war's history to score against.
    if (ship.whatIf !== undefined || !LOST.has(ship.fate.kind) || ship.fate.date === undefined) continue
    // Lost after she had left for another sea, she is no loss of this war.
    if (ship.leaves !== undefined && ship.fate.date > ship.leaves) continue
    const when = timeOfDate(ship.fate.date)
    // As she was the day she was lost: Chitose, converted by then, is a light carrier, whatever this war has made of her.
    const type = data.classes[classInHistory(data, id, when) ?? '']?.type
    if (type && when >= startTime && when <= time) count(ledgers[sideOf(ship.navy)].lost, type)
  }
  if (remembered.size > 64) remembered.clear()
  remembered.set(key, ledgers)
  return ledgers
}

/** Both sides as the war has them now. With `knownTo`, the other side's losses are only those that side saw. */
export function ledgersNow(state: SimState, world: World, knownTo?: Side): { ledgers: Record<Side, Ledger>; merchants: Record<Side, number> } {
  const ledgers: Record<Side, Ledger> = { allies: noLedger(), japan: noLedger() }
  const merchants: Record<Side, number> = { allies: 0, japan: 0 }
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (!record) continue
    ledgers[base.side].bases++
    ledgers[base.side].basePoints += PORT_POINTS[record.port]
  }
  for (const ship of state.ships) {
    if (!ship.sunk) continue
    if (knownTo !== undefined && ship.side !== knownTo && !ship.sunk.seen) continue
    if (isUnnamed(ship.id)) merchants[ship.side]++
    else {
      const type = classOf(world.data, ship.id)?.type
      if (type) count(ledgers[ship.side].lost, type)
    }
  }
  return { ledgers, merchants }
}

/** The result a score stands for. */
export function resultOf(score: number): Result {
  if (score >= DECISIVE_POINTS) return 'decisiveVictory'
  if (score >= VICTORY_POINTS) return 'victory'
  if (score > -VICTORY_POINTS) return 'draw'
  if (score > -DECISIVE_POINTS) return 'defeat'
  return 'decisiveDefeat'
}

/**
 * How a side stands against history. While the war goes on it counts only the enemy losses it saw; once it is
 * over, all of them. A side beaten outright has a decisive defeat whatever its score, and its enemy a decisive
 * victory. `all`: every loss counts while it goes on too, for the tools that measure a war; never for a player's view.
 */
export function standing(state: SimState, world: World, side: Side, all = false): Standing {
  const enemy = other(side)
  const now = ledgersNow(state, world, all || state.ended ? undefined : side)
  const then = historyAt(world.data, state.startTime, state.time)
  const basesScore = now.ledgers[side].basePoints - then[side].basePoints
  const shipsScore = then[side].lost.points - now.ledgers[side].lost.points + (now.ledgers[enemy].lost.points - then[enemy].lost.points)
  const score = Math.round((basesScore + shipsScore) * 10) / 10
  const beaten = state.ended?.beaten
  return {
    side,
    own: now.ledgers[side],
    enemy: now.ledgers[enemy],
    ownInHistory: then[side],
    enemyInHistory: then[enemy],
    merchantsLost: now.merchants[side],
    enemyMerchantsLost: now.merchants[enemy],
    prisonersLost: state.prisoners[side],
    prisonersTaken: state.prisoners[enemy],
    basesScore,
    shipsScore: Math.round(shipsScore * 10) / 10,
    score,
    result: beaten === side ? 'decisiveDefeat' : beaten === enemy ? 'decisiveVictory' : resultOf(score),
  }
}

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
      had += PORT_POINTS[record.port]
      if (base.side === side) has += PORT_POINTS[record.port]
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
