/**
 * Watches what becomes of ships disabled at sea in a war without a browser (`src/sim/combat/disabled.ts`):
 *
 *   node scripts/hulkWatch.ts [days] [scenario] [seed] [--log]
 *
 * At the end it prints, for each side, how many ships lay disabled, were ordered sunk, were sunk so, would not sink, were
 * left, were taken in tow and were brought home, and what became of those left. `--log` adds a line for each ship.
 *
 * It reads the whole truth of the state and changes nothing, so a war it watches is the war `headless.ts` plays.
 */
import { SECONDS_PER_DAY, formatTime } from '../src/sim/core/clock.ts'
import { classOf } from '../src/sim/logistics/fuel.ts'
import type { ShipState } from '../src/sim/state.ts'
import { tick } from '../src/sim/step.ts'
import { SIDES, type Side } from '../src/sim/unit/taskForce.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const given = process.argv.slice(2).filter(argument => !argument.startsWith('--'))
const days = Number(given[0] ?? 200)
const scenario = given[1] ?? '1941-12-08'
const seed = Number(given[2] ?? 1)
const world = loadWorld()
const state = createWar(world, scenario, seed)
const until = state.time + days * SECONDS_PER_DAY

/** A ship that lay disabled, and what was done with her, from the first time to the last. */
interface Lay {
  ship: ShipState
  side: Side
  since: number
  scuttled?: true
  towed?: true
  left?: number
  failed: number
  torpedoes: number
  home?: true
  /** Lying disabled at the last look. */
  lying: boolean
}

const seen = new Map<string, Lay>()
while (state.time < until && !state.ended) {
  tick(state, world)
  if (state.time % 300 !== 0) continue
  const now = new Set<string>()
  const afloat = new Set(state.ships)
  for (const { disabled, side, tows } of state.taskForces) {
    if (!disabled) continue
    now.add(disabled.shipId)
    let lay = seen.get(disabled.shipId)
    if (!lay) {
      const ship = state.ships.find(each => each.id === disabled.shipId)
      if (!ship) continue
      seen.set(disabled.shipId, (lay = { ship, side, since: state.time, failed: 0, torpedoes: 0, lying: true }))
    }
    lay.lying = true
    if (disabled.scuttleAt !== undefined) lay.scuttled = true
    if (tows?.some(tow => tow.shipId === disabled.shipId)) lay.towed = true
    if (disabled.left !== undefined) lay.left ??= state.time
    lay.failed = Math.max(lay.failed, disabled.tries?.filter(each => each.failed).length ?? 0)
    lay.torpedoes = Math.max(lay.torpedoes, disabled.tries?.reduce((sum, each) => sum + (each.means === 'torpedoes' ? each.fired : 0), 0) ?? 0)
  }
  for (const [id, lay] of seen) {
    // In port; a merchant ship without a name is one of the port's shipping from then on.
    if (!lay.ship.sunk && (lay.ship.base !== undefined || !afloat.has(lay.ship))) lay.home = true
    if (!now.has(id)) lay.lying = false
  }
}

/** How she stands at the end, in a word or two. */
function fate(lay: Lay): string {
  if (lay.ship.sunk) return lay.ship.sunk.how.startsWith('Scuttled') ? 'scuttled' : lay.ship.sunk.how.startsWith('Found adrift') ? 'found and sunk' : 'sank'
  return lay.lying ? (lay.left === undefined ? 'still lying' : 'adrift') : lay.home ? 'home' : 'under way'
}

if (process.argv.includes('--log')) {
  for (const lay of seen.values()) {
    const did = [lay.towed && 'towed', lay.scuttled && 'ordered sunk', lay.torpedoes > 0 && `${lay.torpedoes} torpedoes`, lay.failed > 0 && `would not sink ${lay.failed}`, lay.left !== undefined && 'left'].filter(Boolean).join(', ')
    console.log(`${formatTime(lay.since)} ${lay.side} ${lay.ship.id} (${classOf(world.data, lay.ship.id)?.type ?? 'merchant'}): ${did || 'stood by'}; ${fate(lay)}${lay.ship.sunk ? `, ${((lay.ship.sunk.time - lay.since) / 3600).toFixed(1)} h: ${lay.ship.sunk.how}` : ''}`)
  }
}
for (const side of SIDES) {
  const all = [...seen.values()].filter(lay => lay.side === side)
  const count = (test: (lay: Lay) => unknown): number => all.filter(test).length
  const left = all.filter(lay => lay.left !== undefined)
  const fates = new Map<string, number>()
  for (const lay of left) fates.set(fate(lay), (fates.get(fate(lay)) ?? 0) + 1)
  console.log(`${scenario} seed ${seed} ${side}: disabled ${all.length}; ordered sunk ${count(lay => lay.scuttled)}, scuttled ${count(lay => fate(lay) === 'scuttled')}, would not sink ${count(lay => lay.failed > 0)}, torpedoes ${all.reduce((sum, lay) => sum + lay.torpedoes, 0)}; left ${left.length}${left.length > 0 ? ` (${[...fates].map(([how, many]) => `${many} ${how}`).join(', ')})` : ''}; towed ${count(lay => lay.towed)}, towed home ${count(lay => lay.towed && lay.home)}; in port or under way otherwise ${count(lay => !lay.towed && ['home', 'under way'].includes(fate(lay)))}; sank otherwise ${count(lay => fate(lay) === 'sank' && lay.left === undefined)}; all ships sunk ${state.ships.filter(ship => ship.side === side && ship.sunk).length}`)
}
