/**
 * Runs the recorded cases of ships that were hit (`doc/damage-design.md`, section 8.2) and prints how the damage model
 * agrees with what happened to them:
 *
 *   node scripts/damageCases.ts [seeds] [case] [--brief]
 *
 * The cases the model was set by and those held out are scored apart, and each navy's within them; the seventeen large ships torpedoed (`doc/torpedo-damage-design.md`) are a third set, held out too. With a case's id
 * only that one is run; --brief prints the scores and the cases that miss, not a line for every case.
 */
import { parseArgs } from 'node:util'
import { type CaseResult, mannerAgrees, resultOf, scoresOf, timeAgrees } from '../src/sim/combat/damageCaseRun.ts'
import { DAMAGE_CASES, LARGE_SHIP_CASES } from '../src/sim/combat/damageCases.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const { positionals, values } = parseArgs({ allowPositionals: true, options: { brief: { type: 'boolean' } } })
const seeds = Number(positionals[0] ?? 60)
const only = positionals[1]
const world = loadWorld()
const cases = [...DAMAGE_CASES, ...LARGE_SHIP_CASES].filter(item => only === undefined || item.id === only)
if (cases.length === 0) throw new Error(`There is no case "${only}".`)

const began = performance.now()
const results = cases.map(item => resultOf(world, item, seeds))
const hoursOf = (hours: number): string => (hours < 1 ? `${Math.round(hours * 60)} min` : `${hours.toFixed(1)} h`)

function line(result: CaseResult): string {
  const { item, p, hours, manners, list, firesOut, abandoned } = result
  const { recorded } = item
  const said = recorded.lost ? `lost${recorded.manner ? ` ${recorded.manner}` : ''}${recorded.hours ? ` ${hoursOf(recorded.hours[0])}` : ''}` : 'saved'
  const miss = [Math.abs(p - Number(recorded.lost)) > 0.5 ? 'LOSS' : '', timeAgrees(result) === false ? 'time' : '', mannerAgrees(result) === false ? 'manner' : ''].filter(Boolean).join(' ')
  return [
    item.id.padEnd(24),
    said.padEnd(26),
    `lost ${`${Math.round(p * 100)}%`.padStart(4)}`,
    (hours === undefined ? '' : hoursOf(hours)).padStart(7),
    manners.map(([manner, count]) => `${manner} ${count}`).join(', ').padEnd(44),
    `abandoned ${Math.round(abandoned * 100)}%`.padEnd(15),
    `list ${list === undefined ? '-' : list.toFixed(1)}${recorded.listDegrees ? ` (${recorded.listDegrees.join('-')})` : ''}`.padEnd(18),
    `fires out ${firesOut === undefined ? '-' : hoursOf(firesOut)}${recorded.firesOutHours ? ` (${recorded.firesOutHours.join('-')} h)` : ''}`.padEnd(30),
    miss,
  ].join('  ').trimEnd()
}

const japanese = ({ item }: CaseResult): boolean => world.data.ships[item.ship]?.navy === 'japan'
for (const [name, set] of [['Fitting set', results.filter(({ item }) => !item.heldOut)], ['Held-out set', results.filter(({ item }) => item.heldOut && !LARGE_SHIP_CASES.includes(item))], ['Large ships torpedoed, held out', results.filter(({ item }) => LARGE_SHIP_CASES.includes(item))]] as const) {
  if (set.length === 0) continue
  console.log(`\n${name}, ${seeds} seeds`)
  for (const result of set) {
    const text = line(result)
    if (!values.brief || /LOSS|time$|manner$/.test(text)) console.log(`  ${text}`)
  }
  for (const [who, some] of [['all', set], ['Allied', set.filter(result => !japanese(result))], ['Japanese', set.filter(japanese)]] as const) {
    if (some.length === 0) continue
    const scores = scoresOf(some)
    console.log(`  ${who.padEnd(9)} ${String(scores.cases).padStart(2)} cases: loss score ${scores.loss.toFixed(3)}, time score ${scores.time.toFixed(2)}, manner score ${scores.manner.toFixed(2)}`)
  }
}
console.log(`\n${((performance.now() - began) / 1000).toFixed(0)} s`)
