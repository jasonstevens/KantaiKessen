import { FIGHTS, emptyWar, fightOut } from '../src/sim/land/testFights.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

/** Plays the recorded fights ashore by the war's rules and prints predicted against recorded days: `node scripts/fightBench.ts [seeds]`. */
const seeds = Number(process.argv[2] ?? 10)
const world = loadWorld()
const war = emptyWar(world)
console.log('Fight           Ground          Predicted  Recorded  Base falls  Attackers lost')
for (const fight of FIGHTS) {
  const runs = Array.from({ length: seeds }, (_, seed) => fightOut(world, war, fight, seed + 1))
  const mean = (of: (run: (typeof runs)[number]) => number): number => runs.reduce((sum, run) => sum + of(run), 0) / seeds
  const ground = world.data.bases[fight.base]?.ground
  console.log(`${fight.name.padEnd(15)} ${`${ground?.kind}${ground?.prepared ? ', prepared' : ''}`.padEnd(16)} ${mean(run => run.days).toFixed(1).padStart(8)} ${String(fight.days).padStart(9)} ${mean(run => run.fell).toFixed(1).padStart(10)} ${mean(run => run.lost).toFixed(0).padStart(14)}  ${fight.fitted ? 'fitted' : 'check'}`)
}
