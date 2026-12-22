import { describe, expect, it } from 'vitest'
import { loadWorld } from '../world/testWorld.ts'
import { type CaseResult, resultOf, scoresOf } from './damageCaseRun.ts'
import { DAMAGE_CASES } from './damageCases.ts'

/**
 * The damage model against ships that were really hit (`doc/damage-design.md`, section 8.2), at a few seeds each:
 * enough to catch a rule broken. `scripts/damageCases.ts` runs them all, the held-out cases among them, at as many
 * seeds as it is asked for.
 */
const world = loadWorld()
const SEEDS = 12
const byId = new Map<string, CaseResult>()

function result(id: string): CaseResult {
  let found = byId.get(id)
  if (!found) {
    const item = DAMAGE_CASES.find(candidate => candidate.id === id)
    if (!item) throw new Error(`There is no case "${id}".`)
    found = resultOf(world, item, SEEDS)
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

  it('that a cruiser hit at either end lived through are not lost here', () => {
    for (const id of ['chicago-savo', 'portland']) expect(result(id).p, id).toBeLessThan(0.05)
  })

  it('that sent Shokaku home from Santa Cruz leave her afloat', () => {
    expect(result('shokaku-santa-cruz').p).toBeLessThan(0.2)
  })

  it('come out near what happened, over the set the model was set by', () => {
    const scores = scoresOf(DAMAGE_CASES.filter(item => !item.heldOut).map(item => result(item.id)))
    expect(scores.loss).toBeLessThan(0.3)
  }, 120_000)
})
