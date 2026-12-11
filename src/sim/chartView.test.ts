import { describe, expect, it } from 'vitest'
import { advanceSeconds } from './step.ts'
import { buildView } from './view.ts'
import { enemyAir, searchViews, weatherChart } from './chartView.ts'
import { SIDES } from './unit/taskForce.ts'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from './world/extent.ts'
import { loadWorld } from './world/testWorld.ts'
import { createWar } from './war/scenario.ts'

const world = loadWorld()
const SCENARIO = '1941-12-08'

/** A war played for its first day, when both sides fly searches. */
const day = (() => {
  const state = createWar(world, SCENARIO, 7)
  advanceSeconds(state, world, 20 * 3600)
  return state
})()

describe('the chart\'s layers in the view', () => {
  it('carries each side\'s own searches, never the enemy\'s', () => {
    for (const side of SIDES) {
      const view = buildView(day, world, side)
      const own = new Set(day.flights.filter(flight => flight.side === side && flight.mission === 'search').map(flight => flight.sector?.search ?? flight.id))
      expect(view.searches.length).toBeGreaterThan(0)
      for (const search of view.searches) {
        expect(own.has(search.id)).toBe(true)
        expect(search.aircraft).toBeGreaterThan(0)
        expect(search.reachedNmi).toBeGreaterThanOrEqual(0)
        expect(search.reachedNmi).toBeLessThanOrEqual(search.rangeNmi)
      }
    }
  })

  it('keeps a search\'s sector on each aircraft it is split into', () => {
    const split = day.flights.filter(flight => flight.sector)
    expect(split.length).toBeGreaterThan(0)
    for (const flight of split) {
      expect(flight.parts.reduce((sum, part) => sum + part.count, 0)).toBe(1)
      const { fromBearing, toBearing, bearing } = flight.sector!
      const width = ((toBearing - fromBearing + 360) % 360) || 360
      expect(((bearing - fromBearing + 360) % 360)).toBeLessThanOrEqual(width)
    }
    // Every aircraft of a search is drawn under the one search.
    for (const side of SIDES) {
      const searches = searchViews(day, world, side)
      expect(new Set(searches.map(search => search.id)).size).toBe(searches.length)
      for (const search of searches) expect(search.legs.length).toBe(search.aircraft)
    }
  })

  it('reckons the enemy\'s bomber reach the same whatever the enemy holds, and only for enemy airfields', () => {
    for (const side of SIDES) {
      const before = enemyAir(day, world.data, side)
      expect(before).toBeDefined()
      const enemyBases = new Set(day.bases.filter(base => base.side !== side).map(base => base.id))
      for (const id of before!.baseIds) expect(enemyBases.has(id)).toBe(true)
      // The enemy's squadrons emptied: nothing the side is told changes.
      const emptied = structuredClone(day)
      for (const squadron of emptied.squadrons) if (squadron.side !== side) squadron.strength = 0
      expect(enemyAir(emptied, world.data, side)).toEqual(before)
    }
  })

  it('gives a radar range only for the side\'s own bases', () => {
    for (const side of SIDES) {
      const view = buildView(day, world, side)
      const ownIds = new Set(day.bases.filter(base => base.side === side).map(base => base.id))
      for (const base of view.bases) if (!ownIds.has(base.id)) expect(base.radarNmi).toBeUndefined()
      expect(view.bases.some(base => (base.radarNmi ?? 0) > 0)).toBe(side === 'allies')
    }
  })

  it('gives every own ship its main guns\' reach and every force its radar\'s', () => {
    const view = buildView(day, world, 'allies')
    const ships = view.taskForces.flatMap(force => force.ships)
    expect(ships.some(ship => ship.gunRangeNmi > 5)).toBe(true)
    for (const ship of ships) expect(ship.gunRangeNmi).toBeLessThan(25)
    for (const force of view.taskForces) expect(force.radarNmi).toBeGreaterThanOrEqual(0)
  })

  it('samples the weather over the whole chart once an hour, the same for both sides', () => {
    const hour = Math.floor(day.time / 3600) * 3600
    const chart = weatherChart(day.seed, hour)
    expect(chart.cols).toBe(CHART_EAST - CHART_WEST + 1)
    expect(chart.rows).toBe(CHART_NORTH - CHART_SOUTH + 1)
    for (const grid of [chart.cloud, chart.visibility, chart.wet, chart.windKnots, chart.windFrom]) expect(grid).toHaveLength(chart.cols * chart.rows)
    expect(weatherChart(day.seed, hour + 1800)).toBe(chart)
    expect(weatherChart(day.seed, hour + 3600).time).toBe(chart.time + 3600)
    expect(chart.wet.some(wet => wet > 0)).toBe(true)
    expect(buildView(day, world, 'allies').weather.cloud).toEqual(buildView(day, world, 'japan').weather.cloud)
  })
})
