/**
 * Plays the war without a browser, each side's staff against the other's, and prints what happened:
 *
 *   node scripts/headless.ts [days] [scenario] [--seed=1] [--engaged] [--log] [--causes]
 *
 * Each month it prints the bases that changed hands and the ships each side lost, beside what history has for the
 * same month (from the dates in `bases/` and the fates in `ships/`). `--log` prints the staff's landings and the
 * bases taken as they happen. It ends with each side's losses by type of ship beside history's for the same days,
 * so runs of several seeds can be set side by side; `--causes` adds how each side's ships went down. How long the run took is printed for interest; it is held to no target.
 *
 * At every tick it checks that no ship is on land (`shipsOnLand`: task forces, ships in action and flotillas, and
 * every ten minutes each ship on her station), prints the count at the end, and exits with an error if there were any.
 */
import { SECONDS_PER_DAY, formatTime } from '../src/sim/core/clock.ts'
import { sideOf, timeOfDate } from '../src/sim/data/check.ts'
import { classOf } from '../src/sim/logistics/fuel.ts'
import { tick } from '../src/sim/step.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { shipsOnLand } from '../src/sim/war/onLand.ts'
import { LOST, standing } from '../src/sim/war/score.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const days = Number(process.argv[2] ?? 1350)
const world = loadWorld()
const state = createWar(world, process.argv.slice(3).find(argument => !argument.startsWith('--')) ?? '1941-12-08', Number(process.argv.find(argument => argument.startsWith('--seed='))?.slice(7) ?? 1))
const log = process.argv.includes('--log')

/** With --engaged, prints the forces in action after any day spent mostly in action, to find fights that never end. */
let dumps = 0
function printEngaged(): void {
  if (!process.argv.includes('--engaged') || dumps++ >= 3) return
  console.log(`${formatTime(state.time)}: salvos ${state.salvos.length}, torpedoes ${state.torpedoes.length}`)
  for (const engagement of state.engagements) {
    for (const id of engagement.taskForceIds) {
      const taskForce = state.taskForces.find(candidate => candidate.id === id)
      if (taskForce) console.log(`In action: ${taskForce.name} (${taskForce.side}) ${JSON.stringify(taskForce.battle)}`)
    }
  }
}

const HEAVY = new Set(['battlecruiser', 'battleship', 'escortCarrier', 'fleetCarrier', 'heavyCruiser', 'lightCarrier', 'lightCruiser'])
/** A ship's column in the table: carriers, battleships and cruisers by name, the rest by number. */
function describe(ids: string[]): string {
  const heavy = ids.filter(id => HEAVY.has(classOf(world.data, id)?.type ?? '')).map(id => world.data.ships[id]?.name ?? id)
  const rest = ids.length - heavy.length
  return [...heavy, ...(rest > 0 ? [`${rest} smaller`] : [])].join(', ') || 'none'
}

/** What history has for a stretch of the war: the bases that changed hands and the ships sunk, by the side that lost them. */
function history(from: number, to: number): { bases: string[]; lost: Record<'allies' | 'japan', string[]> } {
  const bases: string[] = []
  for (const record of Object.values(world.data.bases)) {
    record.owners.forEach((owner, index) => {
      const time = timeOfDate(owner.from)
      if (index > 0 && time >= from && time < to) bases.push(`${record.name.replace(/ \(.*/, '')} to ${owner.side}`)
    })
  }
  const lost: Record<'allies' | 'japan', string[]> = { allies: [], japan: [] }
  for (const [id, ship] of Object.entries(world.data.ships)) {
    if (!LOST.has(ship.fate.kind) || ship.fate.date === undefined) continue
    const time = timeOfDate(ship.fate.date)
    if (time >= from && time < to) lost[sideOf(ship.navy)].push(id)
  }
  return { bases, lost }
}

const holders = new Map(state.bases.map(base => [base.id, base.side]))
const sunk = new Set<string>()
let monthFrom = state.time
let taken: string[] = []
let lost: Record<'allies' | 'japan', string[]> = { allies: [], japan: [] }
let seenMessage = 0
let hotSeconds = 0
/** Ships found on land, tick by tick, and the first few of them. */
let onLand = 0
const firstOnLand: string[] = []

function month(): void {
  const was = history(monthFrom, state.time)
  console.log(`\n${formatTime(monthFrom).split(',')[0]} to ${formatTime(state.time).split(',')[0]}`)
  console.log(`  Bases taken: ${taken.join('; ') || 'none'}`)
  console.log(`    in history: ${was.bases.join('; ') || 'none'}`)
  for (const side of ['allies', 'japan'] as const) {
    console.log(`  ${side} lost: ${describe(lost[side])}`)
    console.log(`    in history: ${describe(was.lost[side])}`)
  }
  const japan = standing(state, world, 'japan')
  console.log(`  Japan against history: ${japan.score} (bases ${japan.basesScore}, ships ${japan.shipsScore}); merchant ships lost: allies ${japan.enemyMerchantsLost}, japan ${japan.merchantsLost}`)
  monthFrom = state.time
  taken = []
  lost = { allies: [], japan: [] }
}

const began = performance.now()
const startedAt = state.time
for (let day = 0; day < days; day++) {
  const until = state.time + SECONDS_PER_DAY
  let hot = 0
  while (state.time < until && !state.ended) {
    if (state.hot) hot++
    tick(state, world)
    const aground = shipsOnLand(state, world, state.time % 600 === 0)
    onLand += aground.length
    for (const each of aground.slice(0, 5 - firstOnLand.length)) firstOnLand.push(`${formatTime(state.time)}: ${each}`)
  }
  hotSeconds += hot
  if (hot > SECONDS_PER_DAY / 2) printEngaged()
  for (const base of state.bases) {
    if (holders.get(base.id) === base.side) continue
    holders.set(base.id, base.side)
    taken.push(`${(world.data.bases[base.id]?.name ?? base.id).replace(/ \(.*/, '')} to ${base.side}`)
    if (log) console.log(`${formatTime(state.time)}: ${world.data.bases[base.id]?.name ?? base.id} falls to ${base.side}`)
  }
  for (const ship of state.ships) {
    if (!ship.sunk || sunk.has(ship.id) || ship.id.includes('~')) continue
    sunk.add(ship.id)
    lost[ship.side].push(ship.id)
  }
  if (log) {
    for (const taskForce of state.taskForces) {
      if (taskForce.id <= seenMessage || !taskForce.mission || taskForce.mission.kind === 'retire') continue
      console.log(`${formatTime(state.time)}: ${taskForce.side} ${taskForce.name} (${taskForce.mission.kind}, ${taskForce.shipIds.length} ships${taskForce.cargo ? `, ${taskForce.cargo.troops.reduce((sum, each) => sum + each.men, 0)} men` : ''})`)
    }
    seenMessage = Math.max(seenMessage, ...state.taskForces.map(taskForce => taskForce.id))
  }
  if ((day + 1) % 30 === 0 || day === days - 1 || state.ended) month()
  if (state.ended) {
    console.log(`\nThe war ended on ${formatTime(state.ended.time)}${state.ended.beaten ? `, ${state.ended.beaten} beaten outright` : ''}: allies ${standing(state, world, 'allies').result} (${standing(state, world, 'allies').score}), japan ${standing(state, world, 'japan').result} (${standing(state, world, 'japan').score}).`)
    break
  }
}
const seconds = (performance.now() - began) / 1000
const held = { allies: 0, japan: 0 }
for (const base of state.bases) held[base.side]++
console.log(`\n${days} days to ${formatTime(state.time)} in ${seconds.toFixed(1)} s (${hotSeconds} s of it in action): Allies hold ${held.allies} bases and Japan ${held.japan}; ${state.taskForces.length} task forces at sea.`)
console.log(`Ships found on land: ${onLand}${firstOnLand.length > 0 ? `, the first ${firstOnLand.join('; ')}` : ''}.`)
if (onLand > 0) process.exitCode = 1

/** Each side's losses over the whole run by type of ship, beside history's for the same days. */
const whole = history(startedAt, state.time)
const typeOf = (id: string): string => classOf(world.data, id)?.type ?? 'unknown'
for (const side of ['allies', 'japan'] as const) {
  const mine = [...sunk].filter(id => state.ships.find(ship => ship.id === id)?.side === side)
  const types = [...new Set([...mine, ...whole.lost[side]].map(typeOf))].sort()
  console.log(`${side} lost by type (history): ${types.map(type => `${type} ${mine.filter(id => typeOf(id) === type).length} (${whole.lost[side].filter(id => typeOf(id) === type).length})`).join(', ')}`)
}

/** How each side's ships went down, with --causes: the cause as the sinking recorded it, shorn of names and places. */
if (process.argv.includes('--causes')) {
  for (const side of ['allies', 'japan'] as const) {
    const causes = new Map<string, number>()
    for (const ship of state.ships) {
      if (!ship.sunk || ship.side !== side || ship.id.includes('~')) continue
      // What hit her: whichever of shells, bombs and torpedoes she took, a torpedo counting as ten shells and a bomb as four.
      const hits = { shells: ship.damage?.shellHits ?? 0, bombs: 4 * (ship.damage?.bombHits ?? 0), torpedoes: 10 * (ship.damage?.torpedoHits ?? 0) }
      const most = Object.entries(hits).sort((a, b) => b[1] - a[1])[0]
      const from = most && most[1] > 0 ? `, mostly ${most[0]}` : ''
      const key = `${typeOf(ship.id) === 'submarine' ? 'submarine' : HEAVY.has(typeOf(ship.id)) ? 'heavy ship' : 'light ship'}: ${ship.sunk.how.replace(/ (at|off|by|in|of) .*/, '')}${from}`
      causes.set(key, (causes.get(key) ?? 0) + 1)
    }
    console.log(`${side} lost by cause: ${[...causes].sort((a, b) => b[1] - a[1]).map(([cause, count]) => `${cause} ${count}`).join('; ')}`)
  }
}
