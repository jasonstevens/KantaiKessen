import { SECONDS_PER_DAY, formatTime } from '../src/sim/core/clock.ts'
import { pressed } from '../src/sim/land/targets.ts'
import { facing } from '../src/sim/ai/ashore.ts'
import { dailyUse, menOf, strengthOf } from '../src/sim/logistics/supply.ts'
import type { BaseState, LandForce } from '../src/sim/state.ts'
import { advanceSeconds } from '../src/sim/step.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

/**
 * Plays a war with nobody playing and prints, for each day of every fight ashore, both sides' men, what they are worth,
 * their stores and orders, and what each side has on the way there by sea; and, for the bases named, each day whether
 * they are fought for or not: `node scripts/landWatch.ts [days] [scenario] [seed] [base,base]`.
 */
const [days = '150', scenario = '1941-12-08', seed = '1', named = ''] = process.argv.slice(2)
const world = loadWorld()
const state = createWar(world, scenario, Number(seed))
const watched = new Set(named.split(',').filter(each => each !== ''))

const doing = (force: LandForce | undefined): string => (force?.attacks ? `attacks from ${Math.round(force.began ?? 0)}` : 'holds')

/** What a side has bound for a base: men, tons and ships. */
function bound(base: BaseState, side: BaseState['side']): string {
  let [men, tons, forces] = [0, 0, 0]
  for (const taskForce of state.taskForces) {
    if (taskForce.side !== side || !taskForce.cargo) continue
    const to = taskForce.convoy && !taskForce.convoy.back ? taskForce.convoy.to : taskForce.unloading?.base ?? (taskForce.mission && 'base' in taskForce.mission && taskForce.mission.kind !== 'retire' ? taskForce.mission.base : undefined)
    if (to !== base.id) continue
    forces++
    men += menOf(taskForce.cargo.troops)
    tons += taskForce.cargo.suppliesTons
  }
  return forces > 0 ? `, ${men} men and ${Math.round(tons)} t bound there in ${forces}` : ''
}

for (let day = 0; day < Number(days); day++) {
  advanceSeconds(state, world, SECONDS_PER_DAY)
  for (const base of state.bases) {
    if (!base.ashore && !watched.has(base.id)) continue
    const { ashore } = base
    const own = `${base.side} ${menOf(base.garrison)} (${Math.round(strengthOf(world.data, base.garrison))}), ${Math.round(base.suppliesTons)} t of ${dailyUse(state, world.data, base).toFixed(0)} a day, ${doing(base.defence)}, thinks ${Math.round(facing(state, world, base.side, base))}${bound(base, base.side)}`
    const theirs = ashore ? ` | ${ashore.side} ${menOf(ashore.troops)} (${Math.round(strengthOf(world.data, ashore.troops))}), ${Math.round(ashore.suppliesTons)} t, ${doing(ashore)}, thinks ${Math.round(facing(state, world, ashore.side, base))}${ashore.fellBack ? ', fell back' : ''}${bound(base, ashore.side)}` : ''
    console.log(`${formatTime(state.time).replace(', 00:00', '')} ${base.id}: ${own}${theirs}${pressed(world.data, base) ? ' | pressed' : ''}`)
  }
}
