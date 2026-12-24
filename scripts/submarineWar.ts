/**
 * The submarine war of both sides by half years, beside the record (`doc/verification.md`, "The submarine war"):
 *
 *   node scripts/submarineWar.ts [days] [scenario] [--seed=1] [--list] [--every=182]
 *
 * For each side and half year: the enemy's merchant ships and other ships its boats sank, in ships and gross tons, its
 * own boats lost and to what, torpedoes fired and the share that struck and that failed, and what became of the carrier
 * forces its boats found. `--list` prints every attack on a carrier force and every boat lost. It ends with the
 * processor time. The war is the same with this watching or not.
 */
import { SECONDS_PER_DAY, formatTime } from '../src/sim/core/clock.ts'
import { type SubmarineEvent, submarineLog } from '../src/sim/combat/submarine.ts'
import { sideOf, timeOfDate } from '../src/sim/data/check.ts'
import type { ShipType } from '../src/sim/data/schema.ts'
import { isUnnamed, shipRecord, unnamedClass } from '../src/sim/data/ships.ts'
import { classOf } from '../src/sim/logistics/fuel.ts'
import { tick } from '../src/sim/step.ts'
import type { ShipState } from '../src/sim/state.ts'
import type { Side, TaskForce } from '../src/sim/unit/taskForce.ts'
import { LOST } from '../src/sim/war/comparison.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { distanceNmi } from '../src/sim/world/geometry.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const flag = (name: string): string | undefined => process.argv.find(argument => argument.startsWith(`--${name}=`))?.slice(name.length + 3)
const days = Number(process.argv[2] ?? 200)
const scenario = process.argv.slice(3).find(argument => !argument.startsWith('--')) ?? '1941-12-08'
const seed = Number(flag('seed') ?? 1)
const list = process.argv.includes('--list')
const world = loadWorld()
const { data } = world
const state = createWar(world, scenario, seed)
const opened = state.time

const SIDES: readonly Side[] = ['allies', 'japan']
const CARRIERS: ReadonlySet<ShipType> = new Set(['escortCarrier', 'fleetCarrier', 'lightCarrier'])
const MERCHANTS: ReadonlySet<ShipType> = new Set(['cargoShip', 'oiler', 'transport'])
const typeOf = (id: string): ShipType => classOf(data, id)?.type ?? 'cargoShip'
/** Gross tons of a ship typical of each class, as `tradeWatch.ts` has them. */
const GROSS: Record<string, number> = { 'japanese-cargo-liner': 7000, 'japanese-freighter': 5400, 'japanese-small-freighter': 1900, 'japanese-tanker': 7000, 'japanese-transport': 6400, 'standard-cargo-ship-2a': 6600, 'standard-tanker-2tl': 9950 }
const grossOf = (id: string): number => (isUnnamed(id) ? GROSS[unnamedClass(id)] : undefined) ?? Math.round((classOf(data, id)?.displacement.fullLoadTons ?? 10_000) * 0.5)
const halfOf = (time: number): string => {
  const at = new Date(time * 1000)
  return at.getUTCFullYear() < 1942 ? '1942 H1' : `${at.getUTCFullYear()} H${at.getUTCMonth() < 6 ? 1 : 2}`
}
const day = (): string => `day ${((state.time - opened) / SECONDS_PER_DAY).toFixed(1)}`

interface Half {
  merchants: number
  tons: number
  warships: number
  warTons: number
  carriers: string[]
  boatsLost: Map<string, number>
  attacks: number
  fired: number
  struck: number
  duds: number
  hitting: number
  /** Carrier forces found by a boat (one for each boat, all the hours on end counting as one), those fired on, hit, and boat-days at sea and on station. */
  carrierFound: number
  carrierFiredOn: number
  carrierHit: number
  carrierDays: number
  sea: number
  station: number
  hours: number
}
const none = (): Half => ({ merchants: 0, tons: 0, warships: 0, warTons: 0, carriers: [], boatsLost: new Map(), attacks: 0, fired: 0, struck: 0, duds: 0, hitting: 0, carrierFound: 0, carrierFiredOn: 0, carrierHit: 0, carrierDays: 0, sea: 0, station: 0, hours: 0 })
const halves: Record<Side, Map<string, Half>> = { allies: new Map(), japan: new Map() }
/** A side's boats' half year. */
function half(side: Side): Half {
  const key = halfOf(state.time)
  let at = halves[side].get(key)
  if (!at) halves[side].set(key, (at = none()))
  return at
}
const hasCarrier = (force: TaskForce): boolean => force.shipIds.some(id => CARRIERS.has(typeOf(id)))
const together = new Map<string, number>()
const struck = new Map<string, number>()
/** Why approaches were given up, what started hunts, and how attacks were made. */
const gaveUp = new Map<string, number>()
const hunts = new Map<string, number>()
const approaches: Record<Side, number> = { allies: 0, japan: 0 }
const how: Record<Side, { surfaced: boolean; night: boolean; yards: number; solution: number }[]> = { allies: [], japan: [] }
/** Carriers that sailed from port, by whether six destroyers and escorts or more were with her, and those submarines torpedoed at sea: with how many screening, and how far from a port of her side's. */
const sailed: Record<Side, { thin: number; thick: number }> = { allies: { thin: 0, thick: 0 }, japan: { thin: 0, thick: 0 } }
const torpedoed: Record<Side, { screen: number; nmi: number; port: string }[]> = { allies: [], japan: [] }
const lying = new Set<string>()
const lastStruck = new Map<string, number>()
const screenOf = (id: string): number => state.taskForces.find(force => force.shipIds.includes(id))?.shipIds.filter(each => ['destroyer', 'escort'].includes(typeOf(each))).length ?? 0
function carrierStruck(ship: ShipState): void {
  if (!CARRIERS.has(typeOf(ship.id)) || state.time - (lastStruck.get(ship.id) ?? -Infinity) < 6 * 3600) return
  lastStruck.set(ship.id, state.time)
  const at = state.taskForces.find(force => force.shipIds.includes(ship.id))?.position
  if (!at) return
  const near = state.bases.filter(base => base.side === ship.side && data.bases[base.id]?.port !== 'anchorage').map(base => ({ port: base.id, nmi: distanceNmi(at, data.bases[base.id]!.position) })).sort((a, b) => a.nmi - b.nmi)[0]
  torpedoed[ship.side].push({ screen: screenOf(ship.id), nmi: near?.nmi ?? Infinity, port: near?.port ?? '' })
}
function carriersSail(): void {
  for (const ship of state.ships) {
    if (!CARRIERS.has(typeOf(ship.id))) continue
    if (ship.base !== undefined) lying.add(ship.id)
    else if (lying.delete(ship.id) && !ship.sunk && !ship.elsewhere) sailed[ship.side][screenOf(ship.id) < 6 ? 'thin' : 'thick']++
  }
}

submarineLog.on = (event: SubmarineEvent) => {
  if (event.kind === 'approach' && hasCarrier(event.target)) {
    const key = `${event.boats.id}:${event.target.id}`
    if (state.time - (together.get(key) ?? -Infinity) > 8 * 3600) half(event.boats.side).carrierFound++
    together.set(key, state.time)
  }
  if (event.kind === 'hit') carrierStruck(event.ship)
  if (event.kind === 'hit') struck.set(event.ship.id, (struck.get(event.ship.id) ?? 0) + 1)
  if (event.kind === 'gaveUp') gaveUp.set(`${event.boats.side}: ${event.why}`, (gaveUp.get(`${event.boats.side}: ${event.why}`) ?? 0) + 1)
  if (event.kind === 'approach') approaches[event.boats.side]++
  if (event.kind === 'hunt') hunts.set(`${event.boats.side}: ${event.why}`, (hunts.get(`${event.boats.side}: ${event.why}`) ?? 0) + 1)
  if (event.kind !== 'attack') return
  how[event.boats.side].push({ surfaced: event.surfaced, night: event.night, yards: event.yards, solution: event.solution })
  const at = half(event.boats.side)
  at.attacks++
  at.fired += event.fired
  at.struck += event.hits + event.duds
  at.duds += event.duds
  if (event.hits + event.duds > 0) at.hitting++
  if (!hasCarrier(event.target)) return
  at.carrierFiredOn++
  if (event.hits + event.duds > 0) at.carrierHit++
  if (list) console.log(`${day()}: ${event.boats.name} fired ${event.fired} at ${shipRecord(data, event.ship.id)?.name ?? event.type} of ${event.target.name} (${event.target.shipIds.filter(id => ['destroyer', 'escort'].includes(typeOf(id))).length} screening, ${event.knots.toFixed(0)} knots, ${event.night ? 'night' : 'day'}): ${event.hits} hits, ${event.duds} duds`)
}

const down = new Set<string>()
const merchantsLost: Record<Side, number> = { allies: 0, japan: 0 }
const carriersLost: Record<Side, string[]> = { allies: [], japan: [] }
function losses(): void {
  for (const ship of state.ships) {
    if (!ship.sunk || down.has(ship.id)) continue
    down.add(ship.id)
    const type = typeOf(ship.id)
    const { shellHits = 0, bombHits = 0, torpedoHits = 0 } = ship.damage ?? {}
    const bySubs = Math.min(torpedoHits, struck.get(ship.id) ?? 0)
    const name = shipRecord(data, ship.id)?.name ?? ship.id
    if (type === 'submarine') {
      const how = torpedoHits > 0 ? (bySubs > 0 ? 'a submarine' : 'other torpedoes') : ship.sunk.how.replace(/ (at|off|by|in|of) .*/, '').toLowerCase()
      const lost = half(ship.side).boatsLost
      lost.set(how, (lost.get(how) ?? 0) + 1)
      if (list) console.log(`${day()}: ${ship.side} boat ${name} lost: ${ship.sunk.how}`)
      continue
    }
    if (MERCHANTS.has(type)) merchantsLost[ship.side]++
    const mine = bySubs > 0 && 10 * bySubs >= Math.max(10 * (torpedoHits - bySubs), 4 * bombHits, shellHits)
    if (CARRIERS.has(type)) carriersLost[ship.side].push(`${name} (${mine ? 'submarine' : ship.sunk.how.toLowerCase()}, ${day()})`)
    if (!mine) continue
    const at = half(ship.side === 'allies' ? 'japan' : 'allies')
    if (MERCHANTS.has(type)) {
      at.merchants++
      at.tons += grossOf(ship.id)
    } else {
      at.warships++
      at.warTons += classOf(data, ship.id)?.displacement.standardTons ?? 0
      if (CARRIERS.has(type)) at.carriers.push(name)
    }
  }
}

function hour(): void {
  carriersSail()
  for (const side of SIDES) half(side).hours++
  for (const force of state.taskForces) {
    if (force.submerged !== undefined) {
      half(force.side).sea += force.shipIds.length
      if (force.patrol?.onStation) half(force.side).station += force.shipIds.length
    } else if (hasCarrier(force)) half(force.side === 'allies' ? 'japan' : 'allies').carrierDays += 1 / 24
  }
}

/** History's boats lost by half year, from the ships' fates. */
const recorded: Record<Side, Map<string, number>> = { allies: new Map(), japan: new Map() }
for (const [id, ship] of Object.entries(data.ships)) {
  if (typeOf(id) !== 'submarine' || !LOST.has(ship.fate.kind) || ship.fate.date === undefined) continue
  const time = timeOfDate(ship.fate.date)
  if (time < opened || time >= opened + days * SECONDS_PER_DAY) continue
  const map = recorded[sideOf(ship.navy)]
  map.set(halfOf(time), (map.get(halfOf(time)) ?? 0) + 1)
}

const share = (part: number, whole: number): string => (whole === 0 ? '-' : `${((100 * part) / whole).toFixed(0)}%`)
function report(): void {
  console.log(`\n${scenario}, seed ${seed}, to ${formatTime(state.time)}: ${(process.cpuUsage().user / 1e6).toFixed(0)} s of processor time`)
  for (const side of SIDES) {
    console.log(`${side} boats`)
    for (const [key, at] of halves[side]) {
      console.log(`  ${key}: sank ${at.merchants} merchant ships of ${Math.round(at.tons / 1000)}k gross, ${at.warships} others of ${Math.round(at.warTons / 1000)}k${at.carriers.length > 0 ? ` (${at.carriers.join(', ')})` : ''}; lost ${[...at.boatsLost.values()].reduce((sum, count) => sum + count, 0)} (${recorded[side].get(key) ?? 0} in history)${[...at.boatsLost].map(([how, count]) => ` ${how} ${count}`).join(',')}`)
      console.log(`    attacks ${at.attacks}, fired ${at.fired}, struck ${share(at.struck, at.fired)}, of them duds ${share(at.duds, at.struck)}, attacks that struck ${share(at.hitting, at.attacks)}; at sea ${(at.sea / at.hours).toFixed(0)}, on station ${(at.station / at.hours).toFixed(0)}; carrier forces: ${at.carrierDays.toFixed(0)} days at sea, found ${at.carrierFound}, fired on ${at.carrierFiredOn}, hit ${at.carrierHit}`)
    }
    console.log(`  ${side} merchant ships lost to all causes ${merchantsLost[side]}; carriers lost: ${carriersLost[side].join(', ') || 'none'}`)
  }
}

const every = Number(flag('every') ?? 182) * SECONDS_PER_DAY
while (state.time < opened + days * SECONDS_PER_DAY && !state.ended) {
  tick(state, world)
  if (state.time % 600 === 0) losses()
  if (state.time % 3600 === 0) hour()
  if ((state.time - opened) % every === 0) report()
}
losses()
report()
const top = (counts: ReadonlyMap<string, number>): string => [...counts].sort((a, b) => b[1] - a[1]).map(([what, count]) => `${what} ${count}`).join(', ') || 'none'
console.log(`\nApproaches: ${SIDES.map(side => `${side} ${approaches[side]}`).join(', ')}. Given up: ${top(gaveUp)}\nHunts: ${top(hunts)}`)
for (const side of SIDES) {
  const all = how[side]
  const middle = [...all].sort((a, b) => a.yards - b.yards)[Math.floor(all.length / 2)]?.yards ?? 0
  console.log(`${side} attacks: by night ${share(all.filter(each => each.night).length, all.length)}, on the surface ${share(all.filter(each => each.surfaced).length, all.length)}, from ${middle} yards in the middle, solution ${(all.reduce((sum, each) => sum + each.solution, 0) / Math.max(1, all.length)).toFixed(2)}`)
}
for (const side of SIDES) {
  const { thin, thick } = sailed[side]
  const hits = torpedoed[side]
  const near = hits.filter(each => each.nmi <= 50)
  console.log(`${side} carriers: ${thin + thick} sailings, ${thin} with fewer than six screening; torpedoed by submarines ${hits.length}, ${((100 * hits.length) / Math.max(1, thin + thick)).toFixed(1)} a hundred sailings, ${hits.filter(each => each.screen < 6).length} with fewer than six screening; ${near.length} within 50 miles of a port (${near.map(each => each.port).join(', ')})`)
}
