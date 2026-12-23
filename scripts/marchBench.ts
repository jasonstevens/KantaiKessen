import { timeOfDate } from '../src/sim/data/check.ts'
import { emptyWar } from '../src/sim/land/testFights.ts'
import { CAMPAIGNS, campaign } from '../src/sim/land/testMarches.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

/**
 * Plays the land campaigns of the first six months by the rules of the road and of giving up, with no war round them, and
 * prints the day of each event beside the day worked out by hand and the day of the record:
 * `node scripts/marchBench.ts [seed] [--log]`.
 */
const args = process.argv.slice(2)
const seed = Number(args.find(arg => !arg.startsWith('--')) ?? 1)
const world = loadWorld()
const war = emptyWar(world)
const day = (time: number): string => new Date(time * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
console.log(`${'Event'.padEnd(30)}${'By the rules'.padEnd(16)}${'By hand'.padEnd(28)}${'Recorded'.padEnd(16)}Days off`)
for (const each of CAMPAIGNS) {
  const { on, prisoners, log } = campaign(world, war, each, seed)
  console.log(`\n${each.name}: ${prisoners.toLocaleString('en-GB')} taken prisoner`)
  for (const { what, hand, record, fitted } of each.events) {
    const time = on.get(what)
    const off = time === undefined ? '' : Math.round((time - timeOfDate(record)) / 86_400)
    console.log(`${what.padEnd(30)}${(time === undefined ? 'never' : day(time)).padEnd(16)}${hand.map(date => day(timeOfDate(date as string))).join(' to ').padEnd(28)}${day(timeOfDate(record)).padEnd(16)}${String(off).padStart(4)}  ${fitted ? 'fitted' : 'held out'}`)
  }
  if (args.includes('--log')) for (const line of log) console.log(`    ${line}`)
}
