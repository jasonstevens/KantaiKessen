/**
 * Follows the submarine war of a war played without a browser, link by link (`doc/simulation/submarines.md`):
 *
 *   node scripts/submarineWatch.ts [days] [scenario] [--seed=1] [--list]
 *
 * For each side: the boats at sea and on station, the passes of enemy carrier forces, other warships and merchant
 * ships within a boat's reach, how many of those passes she got in on, the torpedoes fired and what they hit, what
 * was sunk by submarines and by what else, beside history's losses for the same days, and how the boats were lost.
 * `--list` prints every attack on a carrier force and every carrier sunk as it happens.
 */
import { formatTime } from '../src/sim/core/clock.ts'
import { SECONDS_PER_DAY } from '../src/sim/core/clock.ts'
import { speedMade } from '../src/sim/air/advance.ts'
import { sideOf, timeOfDate } from '../src/sim/data/check.ts'
import type { ShipType } from '../src/sim/data/schema.ts'
import { shipRecord } from '../src/sim/data/ships.ts'
import { submarineLog } from '../src/sim/combat/submarine.ts'
import { classOf } from '../src/sim/logistics/fuel.ts'
import { tick } from '../src/sim/step.ts'
import type { Side, TaskForce } from '../src/sim/unit/taskForce.ts'
import { LOST } from '../src/sim/war/comparison.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { type Position, distanceNmi } from '../src/sim/world/geometry.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const days = Number(process.argv[2] ?? 120)
const scenario = process.argv.slice(3).find(argument => !argument.startsWith('--')) ?? '1941-12-08'
const seed = Number(process.argv.find(argument => argument.startsWith('--seed='))?.slice(7) ?? 1)
const list = process.argv.includes('--list')
const world = loadWorld()
const { data } = world
const state = createWar(world, scenario, seed)
const opened = state.time

const SIDES: readonly Side[] = ['allies', 'japan']
const CARRIERS: ReadonlySet<ShipType> = new Set(['escortCarrier', 'fleetCarrier', 'lightCarrier'])
const MERCHANTS: ReadonlySet<ShipType> = new Set(['cargoShip', 'oiler', 'repairShip', 'seaplaneTender', 'tender', 'transport'])
const typeOf = (id: string): ShipType => classOf(data, id)?.type ?? 'cargoShip'
type Kind = 'carriers' | 'merchants' | 'warships'
const KINDS: readonly Kind[] = ['carriers', 'warships', 'merchants']
const kindOfShip = (id: string): Kind | 'submarine' => (CARRIERS.has(typeOf(id)) ? 'carriers' : MERCHANTS.has(typeOf(id)) ? 'merchants' : typeOf(id) === 'submarine' ? 'submarine' : 'warships')
function kindOf(force: TaskForce): Kind {
  const kinds = force.shipIds.map(kindOfShip)
  return kinds.includes('carriers') ? 'carriers' : kinds.includes('merchants') ? 'merchants' : 'warships'
}
const day = (): string => `day ${((state.time - opened) / SECONDS_PER_DAY).toFixed(1)}`
function near(at: Position): string {
  let best = { nmi: Infinity, id: '' }
  for (const base of state.bases) {
    const position = data.bases[base.id]?.position
    if (position && distanceNmi(position, at) < best.nmi) best = { nmi: distanceNmi(position, at), id: base.id }
  }
  return `${best.nmi.toFixed(0)} nmi from ${(data.bases[best.id]?.name ?? '').replace(/ \(.*/, '')}`
}

interface Tally {
  /** Times a force of the kind came within a boat's reach, a pass being all the hours on end it stayed there. */
  passes: number
  looks: number
  chance: number
  reached: number
  in: number
  attacks: number
  fired: number
  hits: number
  duds: number
  hitting: number
  forceHours: number
  steamedNmi: number
  sunk: number
}
const none = (): Tally => ({ passes: 0, looks: 0, chance: 0, reached: 0, in: 0, attacks: 0, fired: 0, hits: 0, duds: 0, hitting: 0, forceHours: 0, steamedNmi: 0, sunk: 0 })
const tallies: Record<Side, Record<Kind, Tally>> = { allies: { carriers: none(), merchants: none(), warships: none() }, japan: { carriers: none(), merchants: none(), warships: none() } }
const boatHours: Record<Side, { sea: number; station: number; hours: number }> = { allies: { sea: 0, station: 0, hours: 0 }, japan: { sea: 0, station: 0, hours: 0 } }
const lostTo = new Map<string, number>()
/** When a boat last had a force in reach, by the two of them. */
const together = new Map<string, number>()
/** Torpedoes from submarines that hit each ship. */
const struck = new Map<string, number>()

const speeds: Record<Side, number[]> = { allies: [], japan: [] }
submarineLog.on = event => {
  const { boats, target } = event
  if (event.kind === 'lost') {
    lostTo.set(`${boats.side} escorts`, (lostTo.get(`${boats.side} escorts`) ?? 0) + 1)
    return
  }
  const kind = kindOf(target)
  const tally = tallies[boats.side][kind]
  if (event.kind === 'approach') {
    const key = `${boats.id}:${target.id}`
    if (state.time - (together.get(key) ?? -Infinity) > 8 * 3600) tally.passes++
    together.set(key, state.time)
    tally.looks++
    tally.chance += event.chance
    if (event.reaches) tally.reached++
    if (event.in) tally.in++
    if (kind === 'carriers') speeds[boats.side].push(event.knots)
    if (list && kind === 'carriers') console.log(`${day()}: ${boats.side} ${boats.name} ${event.in ? 'GOT IN' : event.reaches ? 'kept out' : 'too far off'} on ${target.name}, ${event.nmi.toFixed(0)} nmi, ${event.knots.toFixed(0)} knots, ${event.screen} screening, ${event.night ? 'night' : 'day'}, chance ${(100 * event.chance).toFixed(0)}%; ${near(target.position)}; ${target.mission?.kind ?? 'no mission'}`)
    return
  }
  tally.attacks++
  tally.fired += event.fired
  tally.hits += event.hits
  tally.duds += event.duds
  if (event.hits > 0) tally.hitting++
  if (event.hits > 0) struck.set(event.ship.id, (struck.get(event.ship.id) ?? 0) + event.hits)
  if (list && kind === 'carriers') console.log(`${day()}: ${boats.side} ${boats.name} fired ${event.fired} at ${shipRecord(data, event.ship.id)?.name} (${event.type}): ${event.hits} hits, ${event.duds} duds`)
}

const down = new Set<string>()
const sunk: { side: Side; id: string; type: ShipType; by: string }[] = []
function watchLosses(): void {
  for (const ship of state.ships) {
    if (!ship.sunk || down.has(ship.id)) continue
    down.add(ship.id)
    const { shellHits = 0, bombHits = 0, torpedoHits = 0 } = ship.damage ?? {}
    const bySubmarine = Math.min(torpedoHits, struck.get(ship.id) ?? 0)
    const weights = { submarine: 10 * bySubmarine, 'other torpedoes': 10 * (torpedoHits - bySubmarine), bombs: 4 * bombHits, shells: shellHits }
    const most = Object.entries(weights).sort((a, b) => b[1] - a[1])[0]
    const by = most && most[1] > 0 ? most[0] : ship.sunk.how.replace(/ (at|off|by|in|of) .*/, '').toLowerCase()
    sunk.push({ side: ship.side, id: ship.id, type: typeOf(ship.id), by })
    const kind = kindOfShip(ship.id)
    if (kind === 'submarine') {
      if (by !== 'depth charged') lostTo.set(`${ship.side} ${by}`, (lostTo.get(`${ship.side} ${by}`) ?? 0) + 1)
    } else if (by === 'submarine') tallies[ship.side === 'allies' ? 'japan' : 'allies'][kind].sunk++
    if (list && kind === 'carriers') console.log(`${day()}: ${ship.side} SUNK ${shipRecord(data, ship.id)?.name}: ${ship.sunk.how}; ${bySubmarine} submarine torpedoes, ${torpedoHits - bySubmarine} others, ${bombHits} bombs, ${shellHits} shells; ${near(ship.sunk.position)}`)
  }
}

const began = performance.now()
while (state.time < opened + days * SECONDS_PER_DAY && !state.ended) {
  tick(state, world)
  if (state.time % 600 === 0) watchLosses()
  if (state.time % 3600 !== 0) continue
  for (const force of state.taskForces) {
    if (force.submerged !== undefined) {
      boatHours[force.side].sea += force.shipIds.length
      if (force.patrol?.onStation) boatHours[force.side].station += force.shipIds.length
      continue
    }
    if (force.shipIds.length === 0) continue
    const tally = tallies[force.side === 'allies' ? 'japan' : 'allies'][kindOf(force)]
    tally.forceHours++
    tally.steamedNmi += force.outOfFuel ? 0 : force.route.length > 0 || force.intoWind ? speedMade(state, data, force) : 0
  }
  for (const side of SIDES) boatHours[side].hours++
}
watchLosses()

console.log(`\n${days} days from ${scenario}, seed ${seed}, to ${formatTime(state.time)}, in ${((performance.now() - began) / 1000).toFixed(0)} s`)
for (const side of SIDES) {
  const hours = boatHours[side]
  console.log(`${side} submarines: ${(hours.sea / hours.hours).toFixed(1)} at sea on an average day, ${(hours.station / hours.hours).toFixed(1)} on station`)
  for (const kind of KINDS) {
    const t = tallies[side][kind]
    console.log(`  against ${kind}: ${(t.forceHours / 24).toFixed(0)} force-days at sea, ${(t.steamedNmi / Math.max(1, t.forceHours)).toFixed(1)} knots on average; passes ${t.passes}, looks ${t.looks} at ${((100 * t.chance) / Math.max(1, t.looks)).toFixed(1)}%, could reach ${t.reached}, got in ${t.in}; attacks ${t.attacks}, with a hit ${t.hitting}; fired ${t.fired}, hits ${t.hits}, duds ${t.duds}; sunk ${t.sunk}`)
  }
  const knots = speeds[side]
  console.log(`  knots of carrier forces as looked at: ${[[0, 1], [1, 10], [10, 15], [15, 20], [20, 25], [25, 40]].map(([from, to]) => `${from}-${to} ${knots.filter(each => each >= from! && each < to!).length}`).join(', ')}`)
}
const inHistory: Record<Side, string[]> = { allies: [], japan: [] }
for (const [id, ship] of Object.entries(data.ships)) {
  if (!LOST.has(ship.fate.kind) || ship.fate.date === undefined) continue
  const time = timeOfDate(ship.fate.date)
  if (time >= opened && time < state.time) inHistory[sideOf(ship.navy)].push(id)
}
for (const side of SIDES) {
  const mine = sunk.filter(each => each.side === side)
  const types = [...new Set([...mine.map(each => each.type), ...inHistory[side].map(typeOf)])].sort()
  console.log(`${side} lost, by submarines of all (history, all causes): ${types.map(type => `${type} ${mine.filter(each => each.type === type && each.by === 'submarine').length} of ${mine.filter(each => each.type === type).length} (${inHistory[side].filter(id => typeOf(id) === type).length})`).join(', ')}`)
  console.log(`  carriers: ${mine.filter(each => CARRIERS.has(each.type)).map(each => `${shipRecord(data, each.id)?.name} (${each.by})`).join(', ') || 'none'}`)
}
console.log(`Submarines lost to: ${[...lostTo].sort((a, b) => a[0].localeCompare(b[0])).map(([to, count]) => `${to} ${count}`).join(', ') || 'none'}`)
