import { describe, expect, it } from 'vitest'
import { timeOfDate } from '../data/check.ts'
import type { ShipType } from '../data/schema.ts'
import { classOf } from '../logistics/fuel.ts'
import type { SimState } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { anotherWay, carrierGroups, carrierPracticeFor, fitForPassage, flyingFrom, groupsWanted, screenFor } from './massing.ts'
import type { Weighing } from './risk.ts'

const world = loadWorld()
const at = (baseId: string): Position => world.data.bases[baseId]!.position
const typeOf = (id: string): ShipType => classOf(world.data, id)!.type
const DECKS: readonly ShipType[] = ['fleetCarrier', 'lightCarrier']

/** The war on a day, with a side's carriers and so many of its destroyers and cruisers lying fuelled in one port. */
function massed(side: Side, day: string, base: string, carriers: number, destroyers: number): SimState {
  const state = createWar(world, '1942-06-08', 3)
  state.time = timeOfDate(day)
  state.taskForces = []
  const navy = side === 'japan' ? 'japan' : 'unitedStates'
  const left: Partial<Record<ShipType, number>> = { fleetCarrier: carriers, destroyer: destroyers, heavyCruiser: 8, lightCruiser: 4 }
  for (const ship of state.ships) {
    delete ship.taskForceId
    ship.laidUp = { until: state.time + 1e9, why: 'Under repair' }
    if (ship.side !== side || ship.sunk || world.data.ships[ship.id]?.navy !== navy) continue
    const type = DECKS.includes(typeOf(ship.id)) ? 'fleetCarrier' : typeOf(ship.id)
    if ((left[type] ?? 0) <= 0) continue
    left[type] = (left[type] as number) - 1
    delete ship.laidUp
    delete ship.elsewhere
    delete ship.damage
    ship.base = base
    ship.fuelTons = classOf(world.data, ship.id)!.fuel.tons
    if (type === 'fleetCarrier' && !flyingFrom(state, side).has(ship.id)) state.squadrons.push({ ...state.squadrons[0]!, id: state.nextId++, side, strength: 18, home: { shipId: ship.id } })
  }
  return state
}
const groupsOf = (state: SimState, side: Side, base: string) => carrierGroups(state, world, side, state.bases.find(each => each.id === base)!, flyingFrom(state, side), 500)
const count = (ships: readonly { id: string }[], type: ShipType): number => ships.filter(ship => typeOf(ship.id) === type).length

describe('massing carriers', () => {
  it('follows each navy\'s practice of the day', () => {
    for (const navy of ['japan', 'unitedStates'] as const) {
      const entries = Object.values(world.data.carrierPractice).filter(each => each.navy === navy)
      for (const entry of entries) expect(carrierPracticeFor(world, navy, timeOfDate(entry.from))).toBe(entry)
    }
    // More of them together as the war goes on, for the Americans.
    const together = ['1942-06-08', '1943-12-01', '1944-07-01'].map(day => carrierPracticeFor(world, 'unitedStates', timeOfDate(day)).together)
    expect(together).toEqual([...together].sort((a, b) => a - b))
    expect(together[0]).toBeLessThan(together[2]!)
  })

  it('makes groups no larger than the practice, each with a screen, and no ship in two', () => {
    for (const [side, base, day] of [['japan', 'truk', '1944-06-15'], ['allies', 'pearl-harbor', '1944-07-15'], ['allies', 'pearl-harbor', '1942-08-01']] as const) {
      const state = massed(side, day, base, 7, 40)
      const practice = carrierPracticeFor(world, side === 'japan' ? 'japan' : 'unitedStates', state.time)
      const lying = state.ships.filter(ship => ship.base === base && !ship.laidUp && ship.side === side && DECKS.includes(typeOf(ship.id))).length
      const groups = groupsOf(state, side, base)
      const carriers = groups.map(group => group.carriers.length)
      expect(carriers.reduce((sum, each) => sum + each, 0)).toBe(Math.min(lying, practice.together))
      expect(Math.max(...carriers)).toBeLessThanOrEqual(practice.group)
      expect(Math.max(...carriers) - Math.min(...carriers)).toBeLessThanOrEqual(1)
      for (const group of groups) expect(count(group.ships, 'destroyer')).toBeGreaterThanOrEqual(screenFor(practice, group.carriers.length))
      const ids = groups.flatMap(group => group.ships.map(ship => ship.id))
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('shares out destroyers that are too few, and sends no carrier with none', () => {
    const state = massed('japan', '1944-06-15', 'truk', 6, 5)
    expect(groupsOf(state, 'japan', 'truk').map(group => count(group.ships, 'destroyer'))).toEqual([3, 2])
    expect(groupsOf(massed('japan', '1944-06-15', 'truk', 3, 0), 'japan', 'truk')).toEqual([])
  })

  it('sends one group where it is far the stronger, and all where it is not', () => {
    const weighing = (go: boolean, odds?: number): Weighing => ({ ours: 1, theirs: 1, aircraft: 0, daylightHours: 0, go, why: '', ...(odds !== undefined && { odds }) })
    expect([groupsWanted(weighing(true), [1, 2, 3]), groupsWanted(weighing(true, 4), [1, 2, 3])]).toEqual([1, 1])
    expect([groupsWanted(weighing(true, 1.2), [1, 2, 3]), groupsWanted(weighing(false), [1, 2, 3])]).toEqual([3, 3])
    expect(groupsWanted(weighing(true), [])).toBe(0)
  })

  it('lets a whole group make a passage with half its screen, and a lone carrier only with all of hers', () => {
    const fit = (carriers: number, destroyers: number): boolean => {
      const state = massed('allies', '1944-07-15', 'pearl-harbor', carriers, destroyers)
      return fitForPassage(state, world, groupsOf(state, 'allies', 'pearl-harbor'))
    }
    expect([fit(4, 8), fit(4, 3)]).toEqual([true, false])
    expect([fit(1, 4), fit(1, 2)]).toEqual([true, false])
  })

  it('goes by different ways between two ports, none much longer than the usual', () => {
    const state = createWar(world, '1942-06-08', 3)
    const ways = Array.from({ length: 8 }, () => anotherWay(state, world, 'allies', at('pearl-harbor'), at('noumea'))).filter(way => way !== undefined)
    expect(ways.length).toBeGreaterThan(3)
    expect(new Set(ways.map(way => JSON.stringify(way))).size).toBe(ways.length)
    for (const way of ways) {
      expect(way.at(-1)).toEqual(at('noumea'))
      const nmi = [at('pearl-harbor'), ...way].reduce((sum, point, index, all) => (index === 0 ? 0 : sum + distanceNmi(all[index - 1]!, point)), 0)
      expect(nmi).toBeLessThan(distanceNmi(at('pearl-harbor'), at('noumea')) * 1.3)
    }
  })
})
