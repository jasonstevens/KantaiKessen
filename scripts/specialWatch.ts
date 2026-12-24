/**
 * Measures how near Japan comes to special attack through a war played without a browser, by more ways of counting than the
 * game's own (`doc/kamikaze-design.md`, 4.1). It measures only: the game's rule goes by the second of them, and nothing here is read by the game.
 *
 *   node scripts/specialWatch.ts <root> <opening> <seed> <until> [saved state] [where to save]
 *   node scripts/specialWatch.ts . 1941-12-08 1 1945-09-02
 *
 * With a saved state it goes on from there, with no strikes yet on record. With somewhere to save, it stops the day special
 * attack begins and writes the state as it was at the end of the day before.
 *
 * `root` is the folder of the game to run, so one copy of this can measure any branch that has special attack. Each month it prints, over the
 * last 180 days, the strike aircraft lost of those sent (a) at ships of any kind, at sea or in harbour; (b) at
 * forces with a carrier, as the rule counts them; (c) at forces with a carrier or six or more destroyers and escorts; the share of the aircraft in
 * squadrons of new crews; and where the enemy stands inside the inner defences. (b) and (c) go by the force a strike
 * attacked, or the one it was sent at if it never attacked, as that force truly was; ships in harbour are only in (a). The rule's own
 * column is the last 180 days that ended within the year in which half were lost, or those to today if there are none. It ends with the first day
 * each condition was met, and all three together, by each count over the last 180 days, and by the rule with a least number sent of 100 and of 150.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { ShipType } from '../src/sim/data/schema.ts'
import type { SpecialCase } from '../src/sim/air/special.ts'
import type { Flight } from '../src/sim/air/types.ts'
import type { SimState } from '../src/sim/state.ts'

const [root, opening, seed, until, saved, save] = process.argv.slice(2)
const end = Date.parse(until ?? '') / 1000
if (root === undefined || opening === undefined || Number.isNaN(Number(seed)) || Number.isNaN(end)) {
  console.error('node scripts/specialWatch.ts <root> <opening> <seed> <until> [saved state] [where to save]')
  process.exit(1)
}
const from = (path: string): string => pathToFileURL(resolve(root, 'src/sim', path)).href
const { specialCase, specialPractice, specialSide, GREEN_SHARE, LEAST_SENT, LOOK_BACK_DAYS, LOSS_SHARE, REMEMBERED_DAYS } = (await import(from('air/special.ts'))) as typeof import('../src/sim/air/special.ts')
const { classOf } = (await import(from('logistics/fuel.ts'))) as typeof import('../src/sim/logistics/fuel.ts')
const { tick } = (await import(from('step.ts'))) as typeof import('../src/sim/step.ts')
const { createWar } = (await import(from('war/scenario.ts'))) as typeof import('../src/sim/war/scenario.ts')
const { loadWorld } = (await import(from('world/testWorld.ts'))) as typeof import('../src/sim/world/testWorld.ts')

const DAY = 86_400
/** What (c) takes for a well-covered force. */
const ESCORTS = 6
const CARRIERS: ReadonlySet<ShipType> = new Set<ShipType>(['escortCarrier', 'fleetCarrier', 'lightCarrier'])
const ESCORTING: ReadonlySet<ShipType> = new Set<ShipType>(['destroyer', 'escort'])
/** The ways of counting: the rule's, carrier forces, well-covered forces. */
const COUNTS = ['a', 'b', 'c'] as const
type Count = (typeof COUNTS)[number]

const world = loadWorld()
const state = saved === undefined ? createWar(world, opening, Number(seed)) : (JSON.parse(readFileSync(saved, 'utf8')) as SimState)
if (saved !== undefined) state.strikeDays = []
const side = specialSide(world.data)
if (!side) throw new Error('No navy has a practice of special attack.')

/** The strikes in the air: how many each was sent with, and what the force it goes for is. */
const out = new Map<number, { flight: Flight; sent: number; forceId?: number; counts: readonly Count[] }>()
const ended: { day: number; sent: number; lost: number; counts: readonly Count[] }[] = []
const firstMet = new Map<string, string>()
const day = (time: number): string => new Date(time * 1000).toISOString().slice(0, 10)

function countsOf(forceId: number | undefined): readonly Count[] {
  const types = state.taskForces.find(force => force.id === forceId)?.shipIds.flatMap(id => classOf(world.data, id)?.type ?? []) ?? []
  if (types.some(type => CARRIERS.has(type))) return COUNTS
  return types.filter(type => ESCORTING.has(type)).length >= ESCORTS ? ['a', 'c'] : ['a']
}

function followStrikes(): void {
  const flying = new Map(state.flights.filter(flight => flight.side === side).map(flight => [flight.id, flight]))
  for (const [id, { flight, sent, counts }] of out) {
    if (flight.sent) continue
    // Down again with what is left of it, or all lost.
    const left = flight.phase === 'landing' ? flight.parts.reduce((sum, part) => sum + part.count, 0) : 0
    ended.push({ day: Math.floor(state.time / DAY), sent, lost: Math.max(0, sent - left), counts })
    out.delete(id)
  }
  for (const [id, flight] of flying) {
    if (!flight.sent) continue
    const forceId = flight.attack?.taskForceId ?? flight.target?.taskForceId
    const known = out.get(id)
    if (!known || known.forceId !== forceId) out.set(id, { flight, sent: flight.sent.count, ...(forceId !== undefined && { forceId }), counts: countsOf(forceId) })
  }
}

/** Whether half of so many were lost over any 180 days that ended within the year, as the rule has it but for the number. */
function failingOf(least: number): boolean {
  const today = Math.floor(state.time / DAY)
  for (let last = today; last > today - REMEMBERED_DAYS; last--) {
    const over = state.strikeDays.filter(each => each.side === side && each.day <= last && each.day > last - LOOK_BACK_DAYS)
    const sent = over.reduce((sum, each) => sum + each.sent, 0)
    if (sent >= least && over.reduce((sum, each) => sum + each.lost, 0) / sent >= LOSS_SHARE) return true
  }
  return false
}
/** The least numbers sent that are compared. */
const LEASTS = [100, 150] as const

const percent = (share: number): string => `${Math.round(share * 100)}%`
const within = (of: Count): { sent: number; lost: number } => ended.reduce((sum, each) => (each.counts.includes(of) ? { sent: sum.sent + each.sent, lost: sum.lost + each.lost } : sum), { sent: 0, lost: 0 })
const shown = ({ sent, lost }: { sent: number; lost: number }): string => `${sent === 0 ? '-' : percent(lost / sent)} of ${sent}`
const line = (...cells: string[]): void => console.log(cells.map((cell, at) => cell.padEnd(at === 0 ? 12 : 16)).join('').trimEnd())

function look(print: boolean): void {
  const since = Math.floor(state.time / DAY) - LOOK_BACK_DAYS
  while (ended[0] && ended[0].day <= since) ended.shift()
  const practice = specialPractice(world.data, state.time)
  if (!practice || !side) return
  const found: SpecialCase = specialCase(state, world, side, practice)
  const met = (what: string, is: boolean): void => {
    if (is && !firstMet.has(what)) firstMet.set(what, day(state.time))
  }
  met('new crews', found.newCrews)
  met('enemy inside the line', found.broken)
  for (const count of COUNTS) {
    const { sent, lost } = within(count)
    const failing = sent >= LEAST_SENT && lost / sent >= LOSS_SHARE
    met(`losses (${count})`, failing)
    met(`all three (${count})`, failing && found.newCrews && found.broken)
  }
  for (const least of LEASTS) {
    const failing = failingOf(least)
    met(`losses (the rule, ${least})`, failing)
    met(`all three (the rule, ${least})`, failing && found.newCrews && found.broken)
  }
  if (print) line(day(state.time), ...COUNTS.map(count => shown(within(count))), percent(found.green), shown(found), found.landings.join(', ') || 'nowhere')
}

console.log(`${root}, ${opening}, seed ${seed}. Wanted: ${percent(LOSS_SHARE)} lost of ${LEAST_SENT} or more sent in ${LOOK_BACK_DAYS} days that ended within ${REMEMBERED_DAYS}, ${percent(GREEN_SHARE)} new crews, the enemy inside the line.`)
line('', '(a) all ships', '(b) carriers', '(c) covered', 'new crews', 'the rule', 'enemy inside at')
let today = Math.floor(state.time / DAY)
/** The state in the last minute of a day, and which day. */
let kept = { day: 0, state: '' }
while (state.time < end && !state.ended) {
  if (save !== undefined && kept.day !== today && Math.floor((state.time + 60) / DAY) !== today) kept = { day: today, state: JSON.stringify(state) }
  tick(state, world)
  followStrikes()
  if (save !== undefined && state.special?.authorised !== undefined) {
    writeFileSync(save, kept.state)
    look(true)
    break
  }
  if (Math.floor(state.time / DAY) === today) continue
  today = Math.floor(state.time / DAY)
  look(day(state.time).endsWith('-01'))
}
look(true)
for (const what of ['new crews', 'enemy inside the line', ...COUNTS.map(count => `losses (${count})`), ...COUNTS.map(count => `all three (${count})`), ...LEASTS.flatMap(least => [`losses (the rule, ${least})`, `all three (the rule, ${least})`])]) console.log(`First met, ${what}: ${firstMet.get(what) ?? 'never'}`)
if (state.special?.authorised !== undefined) console.log(`Kamikaze attacks began ${day(state.special.authorised)}.`)
