/**
 * Plays a war with nobody playing and prints how the land campaigns went, beside history's days
 * (`doc/overland-design.md`, 11): `node scripts/fallsWatch.ts [days] [scenario] [seed] [--log] [--bases=kota-bharu,penang]`.
 *
 * It prints the day each base named first fell to the side that took it in history (by its file's `owners`), or that it stood; every 30 days
 * each side's men taken prisoner and how the bases stand against history; and with `--log` each change of hands, march,
 * retreat and surrender as it happens.
 */
import { SECONDS_PER_DAY, formatTime } from '../src/sim/core/clock.ts'
import { timeOfDate as parseDate } from '../src/sim/data/check.ts'
import { menOf } from '../src/sim/logistics/supply.ts'
import { tick } from '../src/sim/step.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { scoreOf } from '../src/sim/war/scoreTool.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const given = process.argv.slice(2).filter(argument => !argument.startsWith('--'))
const [days = '150', scenario = '1941-12-08', seed = '1'] = given
const log = process.argv.includes('--log')
const NAMED = 'kota-bharu,penang,port-swettenham,singapore,hong-kong,manila,bataan,corregidor,moulmein,rangoon,batavia,surabaya'
const named = (process.argv.find(argument => argument.startsWith('--bases='))?.slice('--bases='.length) ?? NAMED).split(',')

const world = loadWorld()
const state = createWar(world, scenario, Number(seed))
const opened = state.time
const dayOf = (time: number): string => ((time - opened) / SECONDS_PER_DAY).toFixed(0)
const holders = new Map(state.bases.map(base => [base.id, base.side]))
const fell = new Map<string, { time: number; how: string }>()
const garrisons = new Map<string, number>()
const marches = new Set<number>()
let lastMessage = 0
const until = opened + Number(days) * SECONDS_PER_DAY
const began = process.cpuUsage()

while (state.time < until && !state.ended) {
  tick(state, world)
  if (state.time % 3600 !== 0) continue
  for (const base of state.bases) {
    if (holders.get(base.id) !== base.side) {
      const ashore = base.ashore ? `, ${menOf(base.ashore.troops)} holding out` : ''
      if (log) console.log(`${formatTime(state.time)} (day ${dayOf(state.time)}) ${base.side} took ${base.id}: ${garrisons.get(base.id) ?? 0} men before, ${menOf(base.garrison)} now${ashore}`)
      holders.set(base.id, base.side)
      if (!fell.has(base.id)) fell.set(base.id, { time: state.time, how: `${base.side}${ashore}` })
    }
    garrisons.set(base.id, menOf(base.garrison))
  }
  if (log) {
    for (const march of state.marches) {
      if (marches.has(march.id)) continue
      marches.add(march.id)
      console.log(`${formatTime(state.time)} (day ${dayOf(state.time)}) ${march.side} march: ${menOf(march.troops)} men from ${march.from} to ${march.to}${march.beaten ? ', beaten' : ''}`)
    }
    for (const message of state.messages) {
      if (message.id <= lastMessage) continue
      lastMessage = message.id
      if (message.side === 'allies' && ['garrisonSurrendered', 'waterCut'].includes(message.kind)) console.log(`${formatTime(state.time)} (day ${dayOf(state.time)}) ${message.detail}`)
    }
  }
  if ((state.time - opened) % (30 * SECONDS_PER_DAY) === 0) {
    const { basesScore, shipsScore } = scoreOf(state, world, 'japan', true)
    console.log(`Day ${dayOf(state.time)}: Japan against history on bases ${basesScore}, on ships ${shipsScore}; prisoners: Allied ${state.prisoners.allies}, Japanese ${state.prisoners.japan}`)
  }
}

console.log(`\n${scenario}, seed ${seed}, ${days} days, ${(process.cpuUsage(began).user / 1e6).toFixed(0)} s of processor time; prisoners: Allied ${state.prisoners.allies}, Japanese ${state.prisoners.japan}`)
for (const id of named) {
  const record = world.data.bases[id]
  const first = fell.get(id)
  const history = record?.owners.find(owner => owner.from !== undefined && parseDate(owner.from) > opened)
  const base = state.bases.find(each => each.id === id)
  const now = base ? `; at the end ${base.side}'s, ${menOf(base.garrison)} men${base.ashore ? ` against ${menOf(base.ashore.troops)} ashore` : ''}` : ''
  console.log(`  ${id}: ${first ? `day ${dayOf(first.time)} (${first.how})` : 'stood'}; history ${history?.from ? `day ${dayOf(parseDate(history.from))}` : 'none'}${now}`)
}
