/**
 * Sends forces past a submarine on her station, many times over, and prints how wide a lane she finds them in, how
 * often one found is fired on, and what the torpedoes do, to set beside the record (`doc/verification.md`):
 *
 *   node scripts/submarineBench.ts [passes] [from, as 1943-10-15]
 */
import { PASSING, passingBench } from '../src/sim/combat/submarineBench.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const passes = Number(process.argv[2] ?? 2000)
const from = process.argv[3] ?? '1941-12-08'
const world = loadWorld()
for (const passing of PASSING) {
  const t = passingBench(world, passing, passes, 1, from)
  const share = (part: number, whole: number): string => `${((100 * part) / Math.max(1, whole)).toFixed(0)}%`
  console.log(`${passing.name}: found over ${t.foundNmi.toFixed(1)} nmi, fired on over ${t.firedOnNmi.toFixed(1)}; of those found ${share(t.firedOn, t.found)} fired on, ${(t.attacks / Math.max(1, t.firedOn)).toFixed(1)} times; ${share(t.hits + t.duds, t.fired)} of torpedoes hit, ${t.duds} of them duds, and ${share(t.withHit, t.attacks)} of attacks; ${t.hunts} hunts, ${share(t.byHunters, t.hunts)} of which sank her; ${t.boatsLost - t.byHunters} boats lost otherwise`)
}
