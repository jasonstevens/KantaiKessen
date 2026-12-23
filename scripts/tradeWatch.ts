/**
 * Follows a side's sea trade through a war played without a browser (`doc/simulation/logistics.md`, "The home islands' trade"):
 *
 *   node scripts/tradeWatch.ts [days] [scenario] [--seed=1]
 *
 * Each 30 days: Japan's merchant ships at sea and lying in port on an average day and the forces they sail in, what was
 * landed in the ports of the home islands from outside them, the oil and supplies in those ports and in the fleet's
 * ports abroad, and the merchant ships each side lost with those that fell to submarines, in ships and gross tons. At
 * the end: Japan's merchant tonnage sunk by submarines in each quarter, what was landed in each year, the bases that fell and
 * when, and the processor time.
 */
import { SECONDS_PER_DAY, formatTime } from '../src/sim/core/clock.ts'
import { submarineLog } from '../src/sim/combat/submarine.ts'
import { isUnnamed, unnamedClass } from '../src/sim/data/ships.ts'
import { classOf } from '../src/sim/logistics/fuel.ts'
import { tick } from '../src/sim/step.ts'
import type { Side } from '../src/sim/unit/taskForce.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { scoreOf } from '../src/sim/war/scoreTool.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const days = Number(process.argv[2] ?? 150)
const world = loadWorld()
const { data } = world
const state = createWar(world, process.argv.slice(3).find(argument => !argument.startsWith('--')) ?? '1941-12-08', Number(process.argv.find(argument => argument.startsWith('--seed='))?.slice(7) ?? 1))
const opened = state.time

/** The ports of the home islands: Japan's own, Hokkaido to Kyushu. */
const HOME = new Set(['hakodate', 'hashirajima', 'kagoshima', 'kobe', 'kure', 'maizuru', 'moji', 'muroran', 'nagasaki', 'nagoya', 'ominato', 'osaka', 'otaru', 'saeki', 'sasebo', 'tokuyama', 'yokosuka'])
const ABROAD = ['truk', 'palau', 'mako', 'takao', 'singapore', 'rabaul', 'saipan', 'kwajalein']
/** Gross tons of a ship typical of each class: from the class's own source where it gives them, the rest judged. */
const GROSS: Record<string, number> = { 'japanese-cargo-liner': 7000, 'japanese-freighter': 5400, 'japanese-small-freighter': 1900, 'japanese-tanker': 7000, 'japanese-transport': 6400, 'standard-cargo-ship-2a': 6600, 'standard-tanker-2tl': 9950 }
const MERCHANT = new Set(['cargoShip', 'oiler', 'transport'])
const isMerchant = (id: string): boolean => MERCHANT.has(classOf(data, id)?.type ?? '')
const grossOf = (id: string): number => (isUnnamed(id) ? GROSS[unnamedClass(id)] : undefined) ?? Math.round((classOf(data, id)?.displacement.fullLoadTons ?? 10_000) * 0.5)

const struck = new Map<string, number>()
let shots = 0
submarineLog.on = event => {
  if (event.kind !== 'attack') return
  if (event.boats.side === 'allies') shots++
  if (event.hits > 0) struck.set(event.ship.id, (struck.get(event.ship.id) ?? 0) + event.hits)
}

interface Count { ships: number; gross: number; bySubs: number; subGross: number }
const none = (): Count => ({ ships: 0, gross: 0, bySubs: 0, subGross: 0 })
let lost: Record<Side, Count> = { allies: none(), japan: none() }
const quarters = new Map<string, number>()
const boatsLost: Record<Side, number> = { allies: 0, japan: 0 }
const down = new Set<string>()
let landed = { oil: 0, supplies: 0 }
const yearly = new Map<number, { oil: number; supplies: number }>()
let hours = 0
let ships = 0
let gross = 0
let forces = 0
let loadedShips = 0
/** Hours each port has had ships short of oil and none to give them. */
const hungry = new Map<string, number>()
let monthFrom = state.time
const aboard = new Map<number, { oil: number; supplies: number }>()
const holders = new Map(state.bases.map(base => [base.id, base.side]))
const falls: string[] = []
const k = (tons: number): string => `${(tons / 1000).toFixed(0)}k`

function losses(): void {
  for (const ship of state.ships) {
    if (!ship.sunk || down.has(ship.id)) continue
    down.add(ship.id)
    if (classOf(data, ship.id)?.type === 'submarine') boatsLost[ship.side]++
    if (!isMerchant(ship.id)) continue
    const count = lost[ship.side]
    const tons = grossOf(ship.id)
    count.ships++
    count.gross += tons
    const hits = ship.damage?.torpedoHits ?? 0
    const subs = Math.min(hits, struck.get(ship.id) ?? 0)
    if (subs === 0 || 10 * subs < Math.max(10 * (hits - subs), 4 * (ship.damage?.bombHits ?? 0), ship.damage?.shellHits ?? 0)) continue
    count.bySubs++
    count.subGross += tons
    if (ship.side !== 'japan') continue
    const at = new Date(state.time * 1000)
    const key = `${at.getUTCFullYear()} Q${Math.floor(at.getUTCMonth() / 3) + 1}`
    quarters.set(key, (quarters.get(key) ?? 0) + tons)
  }
}

/** What went ashore at home in the last hour, from convoys that loaded elsewhere. */
function landings(): void {
  const now = new Map<number, { oil: number; supplies: number }>()
  for (const force of state.taskForces) {
    if (force.side !== 'japan' || !force.convoy || HOME.has(force.convoy.from) || !HOME.has(force.convoy.to)) continue
    now.set(force.id, { oil: force.cargo?.oilTons ?? 0, supplies: force.cargo?.suppliesTons ?? 0 })
    const was = aboard.get(force.id)
    if (!was || !(force.unloading || force.convoy.back || !force.cargo || force.convoy.topUp)) continue
    const year = new Date(state.time * 1000).getUTCFullYear()
    const sum = yearly.get(year) ?? { oil: 0, supplies: 0 }
    yearly.set(year, sum)
    const oil = Math.max(0, was.oil - (force.cargo?.oilTons ?? 0))
    const supplies = Math.max(0, was.supplies - (force.cargo?.suppliesTons ?? 0))
    landed.oil += oil
    landed.supplies += supplies
    sum.oil += oil
    sum.supplies += supplies
  }
  aboard.clear()
  for (const [id, cargo] of now) aboard.set(id, cargo)
}

function hour(): void {
  hours++
  for (const force of state.taskForces) {
    if (force.side !== 'japan' || force.submerged !== undefined) continue
    const merchants = force.shipIds.filter(isMerchant)
    if (merchants.length === 0) continue
    forces++
    ships += merchants.length
    if (force.cargo) loadedShips += merchants.length
    for (const id of merchants) gross += grossOf(id)
  }
  for (const base of state.bases) if (base.side === 'japan' && base.oilTons < 100 && state.ships.some(ship => ship.base === base.id && !ship.sunk && ship.fuelTons < (classOf(data, ship.id)?.fuel.tons ?? 0) * 0.5)) hungry.set(base.id, (hungry.get(base.id) ?? 0) + 1)
}

function month(): void {
  const home = state.bases.filter(base => HOME.has(base.id) && base.side === 'japan')
  const inPort = state.bases.filter(base => base.side === 'japan').reduce((sum, base) => sum + Object.values(base.shipping).reduce((all, count) => all + count, 0), 0)
  const turning = state.bases.reduce((sum, base) => sum + (base.turning ?? []).reduce((all, each) => all + each.count, 0), 0)
  const span = (state.time - monthFrom) / SECONDS_PER_DAY
  const at = (id: string): string => {
    const base = state.bases.find(each => each.id === id)
    return base?.side === 'japan' ? `${id} ${k(base.oilTons)}/${k(base.suppliesTons)}` : `${id} -`
  }
  console.log(`\n${formatTime(monthFrom).split(',')[0]} to ${formatTime(state.time).split(',')[0]} (day ${Math.round((state.time - opened) / SECONDS_PER_DAY)})`)
  console.log(`  At sea on an average day: ${(ships / hours).toFixed(0)} ships, ${k(gross / hours)} gross, in ${(forces / hours).toFixed(0)} forces, ${(loadedShips / hours).toFixed(0)} loaded; in port at the end ${inPort}, and ${turning} more between voyages`)
  console.log(`  Landed at home a day: oil ${(landed.oil / span).toFixed(0)}, supplies ${(landed.supplies / span).toFixed(0)}`)
  console.log(`  At home: oil ${k(home.reduce((sum, base) => sum + base.oilTons, 0))}, supplies ${k(home.reduce((sum, base) => sum + base.suppliesTons, 0))}; ${home.map(base => at(base.id)).join(', ')}`)
  console.log(`  Abroad: ${ABROAD.map(at).join(', ')}; port-days with ships short of oil ${[...hungry].map(([id, spent]) => `${id} ${(spent / 24).toFixed(1)}`).join(', ') || 'none'}`)
  for (const side of ['allies', 'japan'] as const) console.log(`  ${side} merchant ships lost: ${lost[side].ships}, ${k(lost[side].gross)} gross; by submarines ${lost[side].bySubs}, ${k(lost[side].subGross)}`)
  console.log(`  Submarines lost so far: allies ${boatsLost.allies}, japan ${boatsLost.japan}; standing on all losses ${JSON.stringify((({ score, basesScore, shipsScore }) => ({ score, basesScore, shipsScore }))(scoreOf(state, world, 'japan', true)))}`)
  monthFrom = state.time
  hours = ships = gross = forces = loadedShips = 0
  hungry.clear()
  landed = { oil: 0, supplies: 0 }
  lost = { allies: none(), japan: none() }
}

for (let day = 1; day <= days && !state.ended; day++) {
  const until = state.time + SECONDS_PER_DAY
  while (state.time < until && !state.ended) {
    tick(state, world)
    if (state.time % 3600 !== 0) continue
    hour()
    landings()
    losses()
  }
  for (const base of state.bases) {
    if (holders.get(base.id) === base.side) continue
    holders.set(base.id, base.side)
    falls.push(`day ${day} ${base.id} ${base.side}`)
  }
  if (day % 30 === 0 || day === days) month()
}
console.log(`\nJapan's merchant tonnage sunk by submarines: ${[...quarters].map(([quarter, tons]) => `${quarter} ${k(tons)}`).join(', ')}; Allied attacks ${shots}`)
console.log(`Landed at home by year: ${[...yearly].map(([year, sum]) => `${year} oil ${k(sum.oil)}, supplies ${k(sum.supplies)}`).join('; ')}`)
console.log(`Falls: ${falls.join('; ')}`)
console.log(`Processor time ${(process.cpuUsage().user / 1e6).toFixed(0)} s`)
