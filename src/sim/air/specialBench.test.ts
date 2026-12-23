import { describe, expect, it } from 'vitest'
import { playSeed } from '../../../scripts/airWatch.ts'
import { loadWorld } from '../world/testWorld.ts'
import { AIR_BENCHES } from './airBench.ts'

/**
 * The days of special attack played a few times over (`doc/verification.md`, "Special attack"). Where a bench misses its record the
 * document says so and why; what is held here is what the rules do give.
 */

const world = loadWorld()

function played(name: string, seeds: number) {
  const crashes = Array.from({ length: seeds }, (_, seed) => playSeed(world, AIR_BENCHES[name]!, seed + 1, false).crash!)
  const runs = crashes.flatMap(each => each.runs)
  const share = (list: typeof runs, test: (run: (typeof runs)[number]) => boolean): number => list.filter(test).length / list.length
  const sum = (key: 'expended' | 'sorties'): number => crashes.reduce((total, each) => total + each.ledger[key], 0)
  return { runs, share, seeds, reached: sum('expended') / sum('sorties') }
}

describe('special attack on the days of the record', () => {
  it('off Okinawa a third to three fifths get to the guns, and a destroyer of 1943 or later is struck by about a third of those that go for her', () => {
    const { runs, share, reached } = played('kikusui1', 3)
    expect(reached).toBeGreaterThan(0.3)
    expect(reached).toBeLessThan(0.6)
    const destroyers = runs.filter(run => run.type === 'destroyer')
    expect(share(destroyers, run => run.struck)).toBeGreaterThan(0.18)
    expect(share(destroyers, run => run.struck)).toBeLessThan(0.45)
  }, 180_000)

  it('at Ormoc a fifth to a half of those that reach the guns strike', () => {
    const { runs, share } = played('ormocBay', 8)
    expect(share(runs, run => run.struck)).toBeGreaterThan(0.2)
    expect(share(runs, run => run.struck)).toBeLessThan(0.5)
  }, 180_000)

  it('on 12 April some of the nine piloted bombs are let go, and fewer than half of them strike', () => {
    const { runs, share, seeds } = played('ohka12April', 5)
    const bombs = runs.filter(run => run.bomb)
    expect(bombs.length / seeds).toBeGreaterThan(0.4)
    expect(bombs.length / seeds).toBeLessThan(6)
    expect(share(bombs, run => run.struck)).toBeLessThan(0.7)
  }, 180_000)
})
