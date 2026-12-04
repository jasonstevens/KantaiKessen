/**
 * Plays an air bench over a number of seeds and prints the spread of results:
 *
 *   node scripts/airBench.ts [bench] [seeds] [--log]
 *
 * With --log, the first seed's air messages are printed as they came.
 */
import { AIR_BENCHES, airBenchState, runAirBench } from '../src/sim/air/airBench.ts'
import { formatTime } from '../src/sim/core/clock.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const world = loadWorld()
const name = process.argv[2] ?? Object.keys(AIR_BENCHES)[0] ?? ''
const seeds = Number(process.argv[3] ?? 20)
const bench = AIR_BENCHES[name]
if (!bench) throw new Error(`There is no air bench "${name}". There are: ${Object.keys(AIR_BENCHES).join(', ')}.`)

const began = performance.now()
const totals = { allies: { carriersSunk: 0, carriersAbandoned: 0, carriersOut: 0, bombHits: 0, torpedoHits: 0, aircraftLost: 0 }, japan: { carriersSunk: 0, carriersAbandoned: 0, carriersOut: 0, bombHits: 0, torpedoHits: 0, aircraftLost: 0 } }
const sunkCount = new Map<string, number>()
for (let seed = 1; seed <= seeds; seed++) {
  const state = airBenchState(world, seed, bench)
  const outcome = runAirBench(world, state, bench.hours)
  for (const side of ['allies', 'japan'] as const) {
    for (const key of ['carriersSunk', 'carriersAbandoned', 'carriersOut', 'bombHits', 'torpedoHits', 'aircraftLost'] as const) totals[side][key] += outcome[side][key]
    for (const id of outcome[side].sunk) sunkCount.set(id, (sunkCount.get(id) ?? 0) + 1)
  }
  if (seed === 1 && process.argv.includes('--log')) {
    for (const message of state.messages) if (message.kind !== 'aircraftSighted') console.log(`${formatTime(message.time, -12)} ${message.side} ${message.kind} ${message.shipId ?? message.baseId ?? message.taskForceName ?? ''} ${message.detail ?? ''}${message.estimate ? JSON.stringify(message.estimate.types ?? message.estimate.count) : ''}`)
  }
}
console.log(`${bench.name}: ${seeds} seeds, ${bench.hours} hours each, ${((performance.now() - began) / 1000).toFixed(1)} s`)
console.log(`  recorded: ${bench.recorded}`)
for (const side of ['allies', 'japan'] as const) {
  const total = totals[side]
  console.log(`  ${side}: a seed lost ${(total.carriersSunk / seeds).toFixed(2)} carriers sunk and ${(total.carriersAbandoned / seeds).toFixed(2)} abandoned, with ${(total.carriersOut / seeds).toFixed(2)} more unable to fly, and ${Math.round(total.aircraftLost / seeds)} aircraft; took ${(total.bombHits / seeds).toFixed(1)} bomb hits and ${(total.torpedoHits / seeds).toFixed(2)} torpedo hits`)
}
console.log(`  sunk, by share of seeds: ${[...sunkCount].sort((a, b) => b[1] - a[1]).map(([id, count]) => `${id} ${Math.round((100 * count) / seeds)}%`).join(', ')}`)
