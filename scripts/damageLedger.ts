/**
 * Runs the ledger of both navies (`src/sim/combat/damageLedger.ts`; `doc/japan-damage-control-design.md`, sections 7 and
 * 9) through the damage model and prints each kind of attack for the two navies side by side: the share lost in the
 * record, the share lost here, the design's bound, and the share lost with nothing changed but the crews:
 *
 *   node scripts/damageLedger.ts [seeds] [--events] [--jobs N]
 *
 * --events prints a line for every event as well. --jobs shares the work among so many processes.
 */
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { type CaseManner, type DamageCase } from '../src/sim/combat/damageCases.ts'
import { runCase } from '../src/sim/combat/damageCaseRun.ts'
import { LEDGER, type LedgerBucket, type LedgerEvent } from '../src/sim/combat/damageLedger.ts'
import { timeFromGmt } from '../src/sim/core/clock.ts'
import type { World } from '../src/sim/state.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const { positionals, values } = parseArgs({ allowPositionals: true, options: { events: { type: 'boolean' }, jobs: { type: 'string' }, part: { type: 'string' } } })
const seeds = Number(positionals[0] ?? 30)
const jobs = Number(values.jobs ?? 1)

/** Who mans the ships: her own navy's crews, the other navy's of the same day, or the American ones of 1944 in every ship. */
type Crews = 'american1944' | 'exchanged' | 'own'

function manned(world: World, crews: Crews): World {
  if (crews === 'own') return world
  const entries = Object.entries(world.data.crews)
  const latest = world.data.crews['unitedStates-1944']
  if (!latest) throw new Error('There is no entry unitedStates-1944 in crews/.')
  const other = { japan: 'unitedStates', unitedStates: 'japan' } as const
  const changed = entries.map(([id, entry]) => {
    if (crews === 'american1944') return [id, { ...entry, damageControl: latest.damageControl }]
    return [id, entry.navy === 'japan' || entry.navy === 'unitedStates' ? { ...entry, navy: other[entry.navy] } : entry]
  })
  return { ...world, data: { ...world.data, crews: Object.fromEntries(changed) } }
}

// One torpedo at places drawn evenly along a destroyer, by the same warhead for both navies (section 7, row C).
const PLACES = 24
const SPREAD_SHIPS = ['fubuki', 'kagero', 'benson', 'fletcher']
const WARHEADS = { 'torpex, 432 kg': '432 kg', 'Type 93, 490 kg': 'ijn-61cm-type-93' }
const spread = SPREAD_SHIPS.flatMap(ship => Object.entries(WARHEADS).flatMap(([warhead, weapon]) => Array.from({ length: PLACES }, (_, index): DamageCase & { ship: string; warhead: string } => ({
  id: `${ship}/${warhead}/${index}`, name: ship, source: '', heldOut: true, ship, warhead, time: timeFromGmt(1943, 12, 1), hours: 24, recorded: { lost: true },
  events: [{ atSeconds: 0, kind: 'torpedo', along: (index + 0.5) / PLACES, from: index % 2 === 0 ? 'port' : 'starboard', weapon }],
}))))

interface Job { item: DamageCase; crews: Crews; seeds: number }

interface Outcome { runs: number; lost: number; manners: Partial<Record<CaseManner | 'abandoned', number>>; hours: number[] }

const work: Job[] = [
  ...LEDGER.flatMap(item => [{ item, crews: 'own' as const, seeds }, { item, crews: 'exchanged' as const, seeds }, ...(item.bucket === 'A3' ? [{ item, crews: 'american1944' as const, seeds }] : [])]),
  ...spread.flatMap(item => (['own', 'exchanged'] as const).map(crews => ({ item, crews, seeds: Math.max(4, Math.round(seeds / 5)) }))),
]

function outcomeOf(world: World, { item, seeds: count }: Job): Outcome {
  const outcome: Outcome = { runs: count, lost: 0, manners: {}, hours: [] }
  for (let seed = 1; seed <= count; seed++) {
    const run = runCase(world, item, seed)
    if (!run.lost) continue
    outcome.lost++
    if (run.hours !== undefined) outcome.hours.push(run.hours)
    const manner = run.manner ?? 'abandoned'
    outcome.manners[manner] = (outcome.manners[manner] ?? 0) + 1
  }
  return outcome
}

/** Every so many jobs from the first given, so that the slow ones are shared out. */
function part(first: number, step: number): Outcome[] {
  const world = loadWorld()
  const worlds = { american1944: manned(world, 'american1944'), exchanged: manned(world, 'exchanged'), own: world }
  return work.filter((_, index) => index % step === first).map(job => outcomeOf(worlds[job.crews], job))
}

function elsewhere(first: number, step: number): Promise<Outcome[]> {
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [fileURLToPath(import.meta.url), String(seeds), '--part', `${first}/${step}`], { maxBuffer: 1 << 28 }, (error, stdout) => (error ? reject(error) : resolve(JSON.parse(stdout) as Outcome[])))
  })
}

const MANNERS: Record<CaseManner | 'abandoned', string> = { abandoned: 'given up', blownUp: 'blown up', brokeInTwo: 'broken in two', burned: 'burnt out', capsized: 'capsized', foundered: 'foundered', plunged: 'plunged' }

const percent = (share: number): string => `${Math.round(share * 100)}%`
const mean = (numbers: number[]): number => numbers.reduce((sum, value) => sum + value, 0) / Math.max(1, numbers.length)

function report(outcomes: Outcome[]): void {
  const world = loadWorld()
  const found = new Map(work.map((job, index) => [`${job.crews}/${job.item.id}`, outcomes[index] as Outcome]))
  const of = (item: DamageCase, crews: Crews): Outcome => found.get(`${crews}/${item.id}`) as Outcome
  const share = (items: DamageCase[], crews: Crews): number => mean(items.map(item => of(item, crews).lost / of(item, crews).runs))
  const japanese = (item: DamageCase): boolean => world.data.ships[item.ship]?.navy === 'japan'
  const manners = (items: DamageCase[]): string => {
    const counts = new Map<string, number>()
    for (const item of items) for (const [manner, count] of Object.entries(of(item, 'own').manners)) counts.set(manner, (counts.get(manner) ?? 0) + count)
    const all = [...counts.values()].reduce((sum, count) => sum + count, 0)
    return [...counts].sort((a, b) => b[1] - a[1]).map(([manner, count]) => `${MANNERS[manner as CaseManner]} ${percent(count / all)}`).join(', ')
  }
  const misses: string[] = []
  const check = (what: string, value: number, bound: readonly [number, number] | undefined): string => {
    if (!bound) return ''
    const [least, most] = bound
    const inside = value >= least - 1e-9 && value <= most + 1e-9
    if (!inside) misses.push(`${what}: ${percent(value)}, bound ${percent(least)} to ${percent(most)}`)
    return `${percent(least)} to ${percent(most)}${inside ? '' : '  MISSED'}`
  }
  const row = (cells: string[]): void => {
    const widths = [50, 18, 7, 24, 16]
    console.log(cells.map((cell, index) => cell.padEnd(widths[index] ?? 0)).join('').trimEnd())
  }
  const line = (label: string, items: LedgerEvent[], bound?: readonly [number, number], within = false): void => {
    const lost = items.filter(item => item.recorded.lost)
    const [own, exchanged] = [share(items, 'own'), share(items, 'exchanged')]
    if (within && Math.abs(own - exchanged) > 0.1) misses.push(`${label}: ${percent(own)}, with the crews exchanged ${percent(exchanged)}, more than 10 points`)
    row([label, `${lost.length} of ${items.length} (${percent(lost.length / items.length)})`, percent(own), check(label, own, bound), percent(exchanged), manners(items)])
  }
  const bucket = (...buckets: LedgerBucket[]): LedgerEvent[] => LEDGER.filter(item => buckets.includes(item.bucket))
  const ours = (items: LedgerEvent[], japan: boolean): LedgerEvent[] => items.filter(item => japanese(item) === japan)

  console.log(`The ledger of both navies, ${seeds} seeds\n`)
  row(['', 'Recorded lost', 'Model', 'Bound', 'Crews exchanged', 'How, in the model'])
  line('A1 Japan, cruisers 6,500 tons up, 1 or 2 torpedoes', bucket('A1'), [0.05, 0.35], true)
  line('A2 United States, cruisers, 1 or 2', bucket('A2'), [0.03, 0.25], true)
  line('A3 Japan, cruisers under 5,500 tons, 1 or 2', bucket('A3'), [0.35, 0.8])
  line('B  Japan, cruisers, 3 torpedoes or more', ours(bucket('B'), true), [0.85, 1])
  line('B  United States, the same', ours(bucket('B'), false), [0.85, 1])
  line('E  Japan, all cruisers', ours(bucket('A1', 'A3', 'B', 'F'), true), [0.55, 0.75], true)
  line('E  United States, all cruisers', ours(bucket('A2', 'B', 'F'), false), [0.2, 0.4], true)
  line('D  Japan, carriers, 1 or 2', ours(bucket('D'), true), [0.25, 0.6])
  line('D  United States, carriers, 1 or 2', ours(bucket('D'), false), [0.1, 0.5])
  line('   Japan, carriers, more, or with bombs', ours(bucket('G'), true))
  line('   United States, the same', ours(bucket('G'), false))
  for (const japan of [true, false]) {
    const all = ours(bucket('D'), japan).map(item => of(item, 'own'))
    const lost = all.reduce((sum, outcome) => sum + outcome.lost, 0)
    const burnt = all.reduce((sum, outcome) => sum + (outcome.manners.burned ?? 0) + (outcome.manners.blownUp ?? 0), 0)
    const label = `D  ${japan ? 'Japan' : 'United States'}: of those lost, by petrol or explosives`
    row([label, '', percent(burnt / Math.max(1, lost)), check(label, burnt / Math.max(1, lost), [2 / 3, 1])])
  }
  console.log(`A3 with American crews of 1944: ${percent(share(bucket('A3'), 'american1944'))}`)

  console.log('\nC  A destroyer, one torpedo anywhere along her (recorded: Japan 71%, the United States 69 to 77%, of attacks and by any hand)')
  for (const warhead of Object.keys(WARHEADS)) {
    const by = SPREAD_SHIPS.map(ship => ({ ship, items: spread.filter(item => item.ship === ship && item.warhead === warhead) }))
    for (const { ship, items } of by) {
      const label = `C  ${ship}, ${warhead}`
      const [own, exchanged] = [share(items, 'own'), share(items, 'exchanged')]
      if (Math.abs(own - exchanged) > 0.1) misses.push(`${label}: ${percent(own)}, with the crews exchanged ${percent(exchanged)}, more than 10 points`)
      row([label, '', percent(own), check(label, own, [0.55, 0.85]), percent(exchanged), manners(items)])
    }
    const [japan, america] = [by.slice(0, 2), by.slice(2)].map(two => share(two.flatMap(({ items }) => items), 'own')) as [number, number]
    if (Math.abs(japan - america) > 0.1) misses.push(`C  the two navies' destroyers with ${warhead}: ${percent(japan)} and ${percent(america)}, more than 10 points apart`)
  }

  console.log('\nAmerican destroyers hit by one torpedo, where the Bureau of Ships puts it')
  const amidships = (item: LedgerEvent): boolean => item.events.every(({ along }) => along !== undefined && along >= 0.2 && along <= 0.78)
  for (const [label, items] of [['   amidships', bucket('C').filter(amidships)], ['   near an end', bucket('C').filter(item => !amidships(item))], ['   all', bucket('C')]] as const) {
    line(label, items)
    row([`   ${label.trim()}, by the torpedo alone`, `${items.filter(item => item.recorded.lost && !item.otherHand).length} of ${items.length} (${percent(items.filter(item => item.recorded.lost && !item.otherHand).length / items.length)})`])
  }

  console.log(misses.length === 0 ? '\nEvery bound is held.' : `\nOutside their bounds:\n${misses.map(miss => `  ${miss}`).join('\n')}`)
  if (!values.events) return
  console.log('\nEvery event')
  for (const item of LEDGER) {
    const own = of(item, 'own')
    const hours = own.hours.toSorted((a, b) => a - b)[Math.floor(own.hours.length / 2)]
    console.log(`  ${item.bucket.padEnd(3)}${item.id.padEnd(28)}${(item.recorded.lost ? `lost${item.otherHand ? ` (${item.otherHand})` : ''}` : 'saved').padEnd(33)}${percent(own.lost / own.runs).padStart(4)}  crews exchanged ${percent(of(item, 'exchanged').lost / own.runs).padStart(4)}  ${hours === undefined ? '' : `${hours.toFixed(1)} h`.padEnd(8)}${manners([item])}`)
  }
}

if (values.part !== undefined) {
  const [first, step] = values.part.split('/').map(Number) as [number, number]
  console.log(JSON.stringify(part(first, step)))
} else {
  const parts = jobs > 1 ? await Promise.all(Array.from({ length: jobs }, (_, first) => elsewhere(first, jobs))) : [part(0, 1)]
  report(work.map((_, index) => (parts[index % parts.length] as Outcome[])[Math.floor(index / parts.length)] as Outcome))
}
