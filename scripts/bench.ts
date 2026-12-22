/**
 * Plays a historical bench over a number of seeds and prints the spread of results:
 *
 *   node scripts/bench.ts [bench] [seeds] [minutes after]
 *
 * With minutes after, the bench is played on for so long past its end, for what became of the ships hurt in it.
 */
import { BENCHES } from '../src/sim/combat/benches.ts'
import { benchState, runBench } from '../src/sim/combat/bench.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const world = loadWorld()
const name = process.argv[2] ?? Object.keys(BENCHES)[0] ?? ''
const seeds = Number(process.argv[3] ?? 20)
const after = Number(process.argv[4] ?? 0)
const bench = BENCHES[name]
if (!bench) throw new Error(`There is no bench "${name}". There are: ${Object.keys(BENCHES).join(', ')}.`)

const began = performance.now()
const totals = { allies: { sunk: 0, scuttled: 0, abandoned: 0, crippled: 0, hit: 0, shells: 0, torpedoes: 0, shellHits: 0, torpedoHits: 0 }, japan: { sunk: 0, scuttled: 0, abandoned: 0, crippled: 0, hit: 0, shells: 0, torpedoes: 0, shellHits: 0, torpedoHits: 0 } }
const fire = { minutes: 0, last: 0 }
/** How many seeds each ship was lost in: sunk, or afloat and abandoned. */
const lostCount = new Map<string, number>()
for (let seed = 1; seed <= seeds; seed++) {
  const state = benchState(world, seed, bench.time, bench.forces)
  const outcome = runBench(world, state, bench.minutes + after)
  fire.minutes += outcome.fire.minutes
  fire.last += outcome.fire.last
  for (const side of ['allies', 'japan'] as const) {
    totals[side].scuttled += outcome[side].scuttled.length
    totals[side].sunk += outcome[side].sunk.length
    totals[side].abandoned += outcome[side].abandoned.length
    for (const id of outcome[side].abandoned) lostCount.set(id, (lostCount.get(id) ?? 0) + 1)
    totals[side].crippled += outcome[side].crippled.length
    totals[side].hit += outcome[side].hit.length
    totals[side].shells += outcome[side].shells
    totals[side].torpedoes += outcome[side].torpedoes
    totals[side].shellHits += outcome[side].shellHits
    totals[side].torpedoHits += outcome[side].torpedoHits
    for (const id of outcome[side].sunk) lostCount.set(id, (lostCount.get(id) ?? 0) + 1)
  }
  if (seeds <= 10) console.log(`seed ${seed}: allies sunk [${outcome.allies.sunk.join(', ')}] crippled [${outcome.allies.crippled.join(', ')}]; japan sunk [${outcome.japan.sunk.join(', ')}] crippled [${outcome.japan.crippled.join(', ')}] hit [${outcome.japan.hit.join(', ')}]`)
}
console.log(`${bench.name}: ${seeds} seeds, ${bench.minutes + after} minutes each, ${((performance.now() - began) / 1000).toFixed(1)} s`)
console.log(`  guns firing in ${(fire.minutes / seeds).toFixed(0)} minutes, the last ${(fire.last / seeds).toFixed(0)} minutes in`)
console.log(`  recorded: ${bench.recorded}`)
for (const side of ['allies', 'japan'] as const) {
  const total = totals[side]
  console.log(`  ${side}: a seed sunk ${(total.sunk / seeds).toFixed(2)} (scuttled ${(total.scuttled / seeds).toFixed(2)}), abandoned ${(total.abandoned / seeds).toFixed(2)}, crippled ${(total.crippled / seeds).toFixed(2)}, hit and afloat ${(total.hit / seeds).toFixed(2)}; fired ${Math.round(total.shells / seeds)} shells and ${(total.torpedoes / seeds).toFixed(1)} torpedoes; took ${(total.shellHits / seeds).toFixed(1)} shell hits and ${(total.torpedoHits / seeds).toFixed(2)} torpedo hits`)
}
console.log(`  lost, by share of seeds: ${[...lostCount].sort((a, b) => b[1] - a[1]).map(([id, count]) => `${id} ${Math.round((100 * count) / seeds)}%`).join(', ')}`)
