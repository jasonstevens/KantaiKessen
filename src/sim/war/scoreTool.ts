import { WARSHIP_VALUE } from '../combat/submarine.ts'
import type { Base, ShipType } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Comparison, type Ledger, comparison, ledgersNow, other, setBeside } from './comparison.ts'
import { PORT_WORTH } from './ending.ts'

/**
 * A tool, not a part of the game: one figure for how far a war has gone from history, for the scripts that measure wars
 * (`scripts/headless.ts`, `scripts/staffWatch.ts`, `scripts/fallsWatch.ts`). The player never sees it (the user's call,
 * 23 December 2026), so nothing in the interface, the worker, a side's view or the war's own steps may import it; its test
 * holds that. A side is ahead by the bases it holds beyond history's, the ships it has kept and the enemy's it has sunk.
 */

/** A score this far ahead of history is a victory, and this far a decisive one; as far behind, a defeat. */
const VICTORY_POINTS = 40
const DECISIVE_POINTS = 150

export const RESULTS = ['decisiveVictory', 'victory', 'draw', 'defeat', 'decisiveDefeat'] as const
export type Result = (typeof RESULTS)[number]

/** A side's war beside history, with the points it is ahead for bases, for ships, and together. */
export interface Score extends Comparison {
  basesScore: number
  shipsScore: number
  score: number
  result: Result
}

const inTenths = (points: number): number => Math.round(points * 10) / 10

/** What a side's bases count for, by their ports. */
export function basePoints({ bases }: Ledger): number {
  return (Object.entries(bases) as [Base['port'], number][]).reduce((sum, [port, held]) => sum + held * PORT_WORTH[port], 0)
}

/** What a side's ships lost count for, by their types. */
export function lossPoints({ lost }: Ledger): number {
  return (Object.entries(lost) as [ShipType, number][]).reduce((sum, [type, ships]) => sum + ships * WARSHIP_VALUE[type], 0)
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
 * How a side stands against history, in points. A side beaten outright has a decisive defeat whatever its score, and its
 * enemy a decisive victory. `all`: every loss counts while the war goes on; without it, of the enemy's only those the side saw.
 */
export function scoreOf(state: SimState, world: World, side: Side, all = false): Score {
  const war = all ? setBeside(state, world, side, ledgersNow(state, world)) : comparison(state, world, side)
  const basesScore = basePoints(war.own) - basePoints(war.ownInHistory)
  const shipsScore = lossPoints(war.ownInHistory) - lossPoints(war.own) + (lossPoints(war.enemy) - lossPoints(war.enemyInHistory))
  const score = inTenths(basesScore + shipsScore)
  const beaten = state.ended?.beaten
  return {
    ...war,
    basesScore,
    shipsScore: inTenths(shipsScore),
    score,
    result: beaten === side ? 'decisiveDefeat' : beaten === other(side) ? 'decisiveVictory' : resultOf(score),
  }
}
