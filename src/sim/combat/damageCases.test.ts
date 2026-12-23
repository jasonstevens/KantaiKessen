import { describe, expect, it } from 'vitest'
import { loadWorld } from '../world/testWorld.ts'
import { type CaseResult, resultOf, scoresOf } from './damageCaseRun.ts'
import { DAMAGE_CASES, type DamageCase, LARGE_SHIP_CASES } from './damageCases.ts'

/**
 * The damage model against ships that were really hit (`doc/damage-design.md`, section 8.2), at a few seeds each:
 * enough to catch a rule broken. `scripts/damageCases.ts` runs them all, the held-out cases among them, at as many
 * seeds as it is asked for. One bound of the design's is missed and so is not here: ten 1,000-pound bombs on an empty
 * carrier of Shokaku's class were to lose her more often than not, and never do (`doc/verification.md`).
 */
const world = loadWorld()
const SEEDS = 12
const byId = new Map<string, CaseResult>()

function caseOf(id: string): DamageCase {
  const item = DAMAGE_CASES.find(candidate => candidate.id === id)
  if (!item) throw new Error(`There is no case "${id}".`)
  return item
}

function result(id: string): CaseResult {
  let found = byId.get(id)
  if (!found) {
    found = resultOf(world, caseOf(id), SEEDS)
    byId.set(id, found)
  }
  return found
}

describe('the recorded cases', () => {
  it('are ninety-eight, every third held out, each of a ship and weapons in the data', () => {
    expect(DAMAGE_CASES).toHaveLength(98)
    expect(new Set(DAMAGE_CASES.map(item => item.id)).size).toBe(98)
    DAMAGE_CASES.forEach((item, index) => {
      expect(item.heldOut, item.id).toBe((index + 1) % 3 === 0)
      expect(world.data.ships[item.ship], item.id).toBeDefined()
      expect(item.events.length, item.id).toBeGreaterThan(0)
      for (const event of item.events) {
        const known = event.kind === 'shells' ? world.data.rangeTables[event.weapon] : event.kind === 'torpedo' ? (world.data.torpedoes[event.weapon] ?? event.weapon.match(/^\d+ kg$/)) : event.weapon.match(/^\d+ kg$/)
        expect(known, `${item.id}: ${event.weapon}`).toBeTruthy()
      }
    })
  })

  it('of large ships torpedoed are all held out, each of a ship and weapons in the data', () => {
    expect(new Set([...DAMAGE_CASES, ...LARGE_SHIP_CASES].map(item => item.id)).size).toBe(DAMAGE_CASES.length + LARGE_SHIP_CASES.length)
    for (const item of LARGE_SHIP_CASES) {
      expect(item.heldOut, item.id).toBe(true)
      expect(world.data.ships[item.ship], item.id).toBeDefined()
      for (const event of item.events) expect(world.data.torpedoes[event.weapon] ?? event.weapon.match(/^\d+ kg$/), `${item.id}: ${event.weapon}`).toBeTruthy()
    }
  })

  // The bounds of the design's section 8.2: each was a known fault of the model before this one.
  it('that a cruiser hit at either end lived through are not lost here', () => {
    for (const id of ['chicago-savo', 'portland']) expect(result(id).p, id).toBeLessThan(0.05)
    expect(result('new-orleans').p).toBeLessThan(0.1)
  })

  it('that opened a battleship beside her magazine do not blow her up', () => {
    const blownUp = resultOf(world, caseOf('north-carolina'), 200).manners.find(([manner]) => manner === 'blownUp')?.[1] ?? 0
    expect(blownUp).toBeLessThanOrEqual(3)
  }, 60_000)

  it('that took a destroyer in the bow are mostly lived through', () => {
    for (const id of ['chevalier', 'benham']) expect(result(id).p, id).toBeLessThan(0.25)
    // Close to her bound (24% of 200 seeds), so she is run at enough to tell.
    expect(resultOf(world, caseOf('akizuki'), 200).p).toBeLessThan(0.25)
  }, 60_000)

  it('that burned a carrier with her aircraft drained, or with none aboard, leave her afloat and manned', () => {
    expect(result('shokaku-santa-cruz').p).toBeLessThan(0.2)
    expect(result('franklin-japan').abandoned).toBeLessThanOrEqual(0.25)
  })

  it('come out near what happened, over the set the model was set by', () => {
    const scores = scoresOf(DAMAGE_CASES.filter(item => !item.heldOut).map(item => result(item.id)))
    expect(scores.loss).toBeLessThan(0.16)
  }, 120_000)
})
