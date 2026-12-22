/**
 * Plays an air bench over a number of seeds and prints the spread of results:
 *
 *   node scripts/airBench.ts [bench|all] [seeds] [--watch] [--log] [--jobs N] [--from N] [--json]
 *
 * --watch steps each seed a minute at a time and prints what an observer saw: who found whom and when, what the
 * strikes met and dropped at, and what the carriers had aboard as they were hit. --log prints the first seed's air
 * messages as they came. --jobs shares the seeds among so many processes. --from starts at a later seed, and --json
 * prints each seed's record in place of the summary.
 */
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { AIR_BENCHES } from '../src/sim/air/airBench.ts'
import { formatTime } from '../src/sim/core/clock.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { type SeedRecord, playSeed, summary } from './airWatch.ts'

const { positionals, values } = parseArgs({ allowPositionals: true, options: { from: { type: 'string' }, jobs: { type: 'string' }, json: { type: 'boolean' }, log: { type: 'boolean' }, watch: { type: 'boolean' } } })
const name = positionals[0] ?? Object.keys(AIR_BENCHES)[0] ?? ''
const seeds = Number(positionals[1] ?? 20)
const from = Number(values.from ?? 1)
const jobs = Number(values.jobs ?? 1)
const names = name === 'all' ? Object.keys(AIR_BENCHES) : [name]
for (const each of names) if (!AIR_BENCHES[each]) throw new Error(`There is no air bench "${each}". There are: ${Object.keys(AIR_BENCHES).join(', ')}.`)

/** Seeds of a bench played in a process of their own. */
function elsewhere(bench: string, first: number, count: number): Promise<SeedRecord[]> {
  const args = [fileURLToPath(import.meta.url), bench, String(count), '--from', String(first), '--json', ...(values.watch ? ['--watch'] : [])]
  return new Promise((resolve, reject) => {
    execFile(process.execPath, args, { maxBuffer: 1 << 28 }, (error, stdout) => (error ? reject(error) : resolve(JSON.parse(stdout) as SeedRecord[])))
  })
}

if (jobs > 1) {
  /** Seeds given to a process at a time. */
  const LOT = 10
  const lots = names.flatMap(bench => Array.from({ length: Math.ceil(seeds / LOT) }, (_, index) => ({ bench, first: from + index * LOT, count: Math.min(LOT, seeds - index * LOT) })))
  const records = new Map<string, SeedRecord[]>(names.map(bench => [bench, []]))
  const left = new Map<string, number>(names.map(bench => [bench, lots.filter(lot => lot.bench === bench).length]))
  const work = async (): Promise<void> => {
    for (let lot = lots.shift(); lot; lot = lots.shift()) {
      const { bench, first, count } = lot
      records.get(bench)?.push(...(await elsewhere(bench, first, count)))
      left.set(bench, (left.get(bench) ?? 0) - 1)
      const setup = AIR_BENCHES[bench]
      if (left.get(bench) === 0 && setup) console.log(summary(setup, (records.get(bench) ?? []).sort((a, b) => a.seed - b.seed)).join('\n'))
    }
  }
  await Promise.all(Array.from({ length: jobs }, work))
} else {
  const world = loadWorld()
  for (const bench of names) {
    const setup = AIR_BENCHES[bench]
    if (!setup) continue
    const records: SeedRecord[] = []
    for (let seed = from; seed < from + seeds; seed++) {
      records.push(playSeed(world, setup, seed, values.watch ?? false, state => {
        if (seed !== from || !values.log) return
        for (const message of state.messages) if (message.kind !== 'aircraftSighted') console.log(`${formatTime(message.time, -12)} ${message.side} ${message.kind} ${message.shipId ?? message.baseId ?? message.taskForceName ?? ''} ${message.detail ?? ''}${message.estimate ? JSON.stringify(message.estimate.types ?? message.estimate.count) : ''}`)
      }))
    }
    console.log(values.json ? JSON.stringify(records) : summary(setup, records).join('\n'))
  }
}
