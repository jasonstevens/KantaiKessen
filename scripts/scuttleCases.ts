/**
 * Sinks six hulks of the record as their own side did, and prints what it took (`src/sim/combat/scuttleCases.ts`):
 *
 *   node scripts/scuttleCases.ts [seeds]
 */
import { SCUTTLE_CASES, runScuttle } from '../src/sim/combat/scuttleCases.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const seeds = Number(process.argv[2] ?? 40)
const world = loadWorld()
for (const item of SCUTTLE_CASES) {
  const all = Array.from({ length: seeds }, (_, index) => runScuttle(world, item, index + 1))
  const runs = all.filter(run => !run.goneBefore)
  const mean = (of: (run: (typeof runs)[number]) => number): string => (runs.reduce((sum, run) => sum + of(run), 0) / Math.max(1, runs.length)).toFixed(1)
  const hours = runs.flatMap(run => run.hours ?? []).sort((a, b) => a - b)
  console.log(`${item.id}: gone before the order ${all.length - runs.length} of ${all.length}; then sunk ${runs.filter(run => run.sunk).length}, a go failed in ${runs.filter(run => run.failed > 0).length}, left afloat ${runs.filter(run => run.left).length}; torpedoes ${mean(run => run.torpedoes)}, went off ${mean(run => run.worked)}, rounds ${mean(run => run.rounds)}; hours to sink ${hours[0]?.toFixed(1) ?? '-'} / ${hours[Math.floor(hours.length / 2)]?.toFixed(1) ?? '-'} / ${hours.at(-1)?.toFixed(1) ?? '-'}. Record: ${item.recorded}`)
}
