import { beforeEach, describe, expect, it } from 'vitest'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import { hasWorks } from '../land/ground.ts'
import { roadsFrom } from '../land/roads.ts'
import { emptyWar } from '../land/testFights.ts'
import { menOf } from '../logistics/supply.ts'
import type { BaseState, SimState } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { loadWorld } from '../world/testWorld.ts'
import { canLeave, dayOfOverland, marchingOn } from './overland.ts'
import { rulePlan } from './plans.ts'
import { dayOfMoves } from './redeploy.ts'
import { dayOfTheatre } from './theatre.ts'

const world = loadWorld()
const war = emptyWar(world)
/** Every base empty of men, so that only what a test puts there is on the land. */
let state: SimState
beforeEach(() => {
  state = structuredClone(war)
  for (const side of ['allies', 'japan'] as const) for (const base of state.bases) if (base.side !== side) state.estimates[side].garrisons[base.id] = { men: 0, quality: 1, asOf: state.time, from: 'fought' }
})

const at = (id: string): BaseState => state.bases.find(base => base.id === id)!
function hold(id: string, side: Side, men: number, unitId = side === 'japan' ? 'ija-5th-division' : 'hong-kong-garrison'): BaseState {
  const base = at(id)
  base.side = side
  base.garrison = men > 0 ? [{ unitId, men }] : []
  base.suppliesTons = 1e6
  delete base.ashore
  return base
}
const believe = (side: Side, id: string, men: number): void => {
  state.estimates[side].garrisons[id] = { men, quality: 1, asOf: state.time, from: 'fought' }
}

describe('the staff by road', () => {
  it('marches on the next aim with half as many men again as it believes hold it, and not with fewer', () => {
    for (const [believed, goes] of [[6000, true], [12_000, false]] as const) {
      state = structuredClone(war)
      hold('singora', 'japan', 15_000)
      hold('penang', 'allies', 5000)
      hold('kota-bharu', 'japan', 0)
      believe('japan', 'penang', believed)
      dayOfOverland(state, world, 'japan')
      expect(state.marches.some(march => march.to === 'penang'), `${believed}`).toBe(goes)
      expect(menOf(at('singora').garrison)).toBeGreaterThan(0)
      expect(state.plans.some(plan => plan.kind === 'march' && plan.base === 'penang' && plan.standing === (goes ? 'ordered' : 'intended'))).toBe(true)
    }
  })

  it('goes no sooner than its lead before the day, less the march', () => {
    hold('bangkok', 'japan', 15_000, 'ija-55th-division')
    hold('moulmein', 'allies', 1000)
    believe('japan', 'moulmein', 1000)
    dayOfOverland(state, world, 'japan')
    expect(state.marches.filter(march => march.to === 'moulmein')).toEqual([])
    state.time = timeOfDate('1942-01-05')
    dayOfOverland(state, world, 'japan')
    expect(state.marches.filter(march => march.to === 'moulmein')).toHaveLength(1)
  })

  it('follows a beaten enemy at once, whatever the odds', () => {
    hold('penang', 'japan', 6000)
    hold('port-swettenham', 'allies', 15_000)
    believe('japan', 'port-swettenham', 15_000)
    dayOfOverland(state, world, 'japan')
    expect(state.marches).toEqual([])
    state.marches.push({ id: state.nextId++, side: 'allies', road: roadsFrom(world.data, 'penang').find(road => road.to === 'port-swettenham')!.id, from: 'penang', to: 'port-swettenham', troops: [{ unitId: 'hong-kong-garrison', men: 3000 }], suppliesTons: 100, doneNmi: 0, began: state.time, beaten: true })
    dayOfOverland(state, world, 'japan')
    expect(state.marches.filter(march => march.side === 'japan' && march.to === 'port-swettenham')).toHaveLength(1)
  })

  it('makes no landing where an army is marching', () => {
    hold('singora', 'japan', 15_000)
    hold('penang', 'allies', 1000)
    hold('kota-bharu', 'japan', 0)
    believe('japan', 'penang', 1000)
    dayOfOverland(state, world, 'japan')
    expect(marchingOn(state, 'japan', at('penang'))).toBe(true)
    dayOfTheatre(state, world)
    expect(state.taskForces.some(force => force.mission?.kind === 'invade' && force.mission.base === 'penang')).toBe(false)
  })

  it('moves no formation by its plan off a base the enemy has taken the place next door to', () => {
    const base = hold('rangoon', 'allies', 0)
    base.garrison = [{ unitId: '1st-burma-division', men: 12_000 }, { unitId: '17th-indian-division', men: 14_000 }]
    hold('moulmein', 'japan', 500)
    expect(canLeave(state, world, base, base.garrison[0]!)).toBe(true)
    at('moulmein').taken = state.time
    expect(canLeave(state, world, base, base.garrison[0]!)).toBe(false)
    state.time = timeOfDate('1942-03-08')
    dayOfMoves(state, world, 'allies')
    expect(menOf(base.garrison)).toBe(26_000)
  })

  it('falls back on prepared works when it is not confident, and not otherwise', () => {
    const [works, from] = state.bases.flatMap(base => (hasWorks(world.data.bases[base.id], 'allies', state.time) ? roadsFrom(world.data, base.id).filter(road => !road.route.crossing).map(road => [base.id, road.to] as const) : []))[0]!
    for (const [enemy, goes] of [[9000, true], [3000, false]] as const) {
      state = structuredClone(war)
      hold(works, 'allies', 1000)
      const base = hold(from, 'allies', 10_000)
      const next = roadsFrom(world.data, from).find(road => road.to !== works)!.to
      hold(next, 'japan', enemy)
      at(next).taken = state.time
      believe('allies', next, enemy)
      dayOfOverland(state, world, 'allies')
      expect(state.marches.some(march => march.from === from && march.to === works)).toBe(goes)
      expect(menOf(base.garrison)).toBe(goes ? 0 : 10_000)
      expect(state.plans.some(plan => plan.kind === 'fallBack')).toBe(goes)
    }
  })

  it('sends men to a fight from the next base, and leaves none open to the enemy for it', () => {
    hold('penang', 'allies', 2000)
    at('penang').ashore = { side: 'japan', troops: [{ unitId: 'ija-5th-division', men: 8000 }], since: state.time, suppliesTons: 1000 }
    state.estimates.allies.ashore['penang'] = { men: 8000, quality: 1, asOf: state.time, from: 'fought' }
    hold('port-swettenham', 'allies', 6000)
    dayOfOverland(state, world, 'allies')
    expect(state.marches.some(march => march.from === 'port-swettenham' && march.to === 'penang')).toBe(true)
  })

  it('sends a formation its plan has with an army up to it by road, whether or not more men are wanted there yet', () => {
    state.time = timeOfDate('1942-01-05')
    hold('penang', 'japan', 1000)
    hold('singora', 'japan', 500)
    hold('kota-bharu', 'japan', 500)
    hold('bangkok', 'japan', 13_000, 'ija-imperial-guards-division')
    const march = { id: state.nextId++, side: 'japan' as const, road: roadsFrom(world.data, 'penang').find(road => road.to === 'port-swettenham')!.id, from: 'penang', to: 'port-swettenham', troops: [{ unitId: 'ija-5th-division', men: 13_000 }], suppliesTons: 1000, doneNmi: 5, began: state.time }
    hold('port-swettenham', 'allies', 1000)
    // Another army beside it, going elsewhere, is not the one it is wanted with.
    hold('moulmein', 'allies', 1000)
    const other = { ...march, id: state.nextId++, road: roadsFrom(world.data, 'bangkok').find(road => road.to === 'moulmein')!.id, from: 'bangkok', to: 'moulmein' }
    state.marches = [other]
    dayOfMoves(state, world, 'japan')
    expect(state.marches).toEqual([other])
    state.marches = [march, other]
    dayOfMoves(state, world, 'japan')
    const up = state.marches.find(each => each.troops.some(troops => troops.unitId === 'ija-imperial-guards-division'))
    expect(up).toMatchObject({ from: 'bangkok', to: 'singora' })
    // A guard stays where nobody else would.
    expect(menOf(at('bangkok').garrison)).toBe(500)
  })

  it('sends on after an army all its plan has for where it is going, though there are enough there', () => {
    for (const [date, goes] of [['1942-02-01', true], ['1942-01-05', false]] as const) {
      state = structuredClone(war)
      state.time = timeOfDate(date)
      const bangkok = hold('bangkok', 'japan', 14_000, 'ija-33rd-division')
      const moulmein = hold('moulmein', 'allies', 4000)
      believe('japan', 'moulmein', 4000)
      moulmein.ashore = { side: 'japan', troops: [{ unitId: 'ija-55th-division', men: 13_000 }], since: state.time, suppliesTons: 1000, byRoad: 'bangkok' }
      dayOfOverland(state, world, 'japan')
      expect(state.marches.some(march => march.from === 'bangkok' && march.to === 'moulmein'), date).toBe(goes)
      expect(menOf(bangkok.garrison)).toBe(goes ? 800 : 14_000)
    }
  })

  it('sends a party, not a division, on a place nobody holds, unless the plan has the division beyond it', () => {
    state.time = timeOfDate('1941-12-20')
    const lingayen = hold('lingayen', 'japan', 12_000, 'ija-21st-division')
    hold('vigan', 'japan', 0)
    hold('subic-bay', 'allies', 0)
    hold('manila', 'allies', 40_000)
    believe('japan', 'manila', 40_000)
    dayOfOverland(state, world, 'japan')
    expect(state.marches.filter(march => march.from === 'lingayen').map(march => [march.to, menOf(march.troops)])).toEqual([['subic-bay', 800]])
    expect(menOf(lingayen.garrison)).toBe(11_200)
    hold('bangkok', 'japan', 13_000, 'ija-55th-division')
    hold('moulmein', 'allies', 0)
    state.time = timeOfDate('1942-01-05')
    dayOfOverland(state, world, 'japan')
    expect(menOf(state.marches.find(march => march.to === 'moulmein')!.troops)).toBeGreaterThan(12_000)
  })

  it('does not strip a base for one that counts for less, and sends what it can spare', () => {
    for (const [id, side] of [['singapore', 'allies'], ['singapore', 'japan']] as const) {
      const enemy = side === 'allies' ? 'japan' : 'allies'
      for (const [garrison, goes] of [[12_000, false], [40_000, true]] as const) {
        state = structuredClone(war)
        // Nobody else is near enough to come by sea.
        for (const base of state.bases) if (base.side !== side) believe(side, base.id, 0)
        const unit = side === 'allies' ? '8th-australian-division' : 'ija-5th-division'
        hold('kuantan', side, 0)
        const base = hold(id, side, garrison / 2, unit)
        base.garrison.push({ unitId: side === 'allies' ? 'singapore-fortress' : 'ija-21st-division', men: garrison / 2 })
        const next = hold('port-swettenham', side, 1000)
        next.ashore = { side: enemy, troops: [{ unitId: side === 'allies' ? 'ija-18th-division' : 'hong-kong-garrison', men: 9000 }], since: state.time, suppliesTons: 1000 }
        state.estimates[side].ashore['port-swettenham'] = { men: 9000, quality: 1, asOf: state.time, from: 'fought' }
        dayOfOverland(state, world, side)
        expect(state.marches.some(march => march.from === id && march.to === 'port-swettenham'), `${side} ${garrison}`).toBe(goes)
      }
    }
  })

  it('does nothing with "Troop moves" off, and stops a march the player holds', () => {
    const singora = hold('singora', 'japan', 15_000)
    hold('penang', 'allies', 1000)
    believe('japan', 'penang', 1000)
    state.human = 'japan'
    state.staff.troopMoves = false
    dayOfTheatre(state, world)
    expect(menOf(singora.garrison)).toBe(15_000)
    state.staff.troopMoves = true
    dayOfOverland(state, world, 'japan')
    const plan = state.plans.find(each => each.kind === 'march')!
    rulePlan(state, 'japan', plan.id, 'hold')
    expect(state.marches[0]!.halted).toBe(true)
    rulePlan(state, 'japan', plan.id, null)
    expect(state.marches[0]!.halted).toBeUndefined()
    state.time += SECONDS_PER_DAY
  })
})
