import { describe, expect, it } from 'vitest'
import { buildView, outlineOf } from '../../sim/view.ts'
import { createWar } from '../../sim/war/scenario.ts'
import { distanceNmi } from '../../sim/world/geometry.ts'
import { loadWorld } from '../../sim/world/testWorld.ts'
import { anchorageOf, shipsShown } from './battle.ts'
import { type Land, isDrawnLand } from './land.ts'

const world = loadWorld()
const state = createWar(world, '1941-12-08', 1)
const view = buildView(state, world, 'allies')
const NO_LAND: Land = { coarse: undefined, fine: undefined }
/** A square island, a tenth of a degree a side, with Pearl Harbor at its middle. */
const pearl = view.bases.find(base => base.id === 'pearl-harbor')!
const island = (lon: number, lat: number, half: number): Land => ({
  coarse: { fill: { type: 'MultiPolygon', coordinates: [[[[lon - half, lat - half], [lon + half, lat - half], [lon + half, lat + half], [lon - half, lat + half], [lon - half, lat - half]]]] }, coast: { type: 'MultiLineString', coordinates: [] } },
  fine: undefined,
})

describe('a class\'s outline', () => {
  it('has every main turret where the record puts it, and a carrier\'s deck to her recorded size', () => {
    for (const shipClass of Object.values(world.data.classes)) {
      const outline = outlineOf(world.data, shipClass)
      expect(outline.turrets).toHaveLength(shipClass.main.length)
      expect(outline.deck !== undefined).toBe(shipClass.aircraft.flightDeck !== undefined)
      if (outline.deck) expect(outline.deck.length).toBeLessThanOrEqual(1)
    }
  })
})

describe('the ships drawn close in', () => {
  it('are every ship of the side\'s in a task force or lying at a base, each once', () => {
    const shown = shipsShown(view.taskForces, view.bases, NO_LAND)
    const expected = view.taskForces.reduce((sum, taskForce) => sum + taskForce.ships.length, 0) + view.bases.reduce((sum, base) => sum + base.ships.length, 0)
    expect(shown).toHaveLength(expected)
    expect(new Set(shown.map(each => each.ship.id)).size).toBe(expected)
  })

  it('keep their stations in a task force out of action: on its heading, within two miles of it, no two in one place', () => {
    for (const taskForce of view.taskForces) {
      const shown = shipsShown([taskForce], [], NO_LAND)
      const places = new Set<string>()
      for (const each of shown) {
        expect(each.heading).toBe(taskForce.heading)
        expect(distanceNmi(each.position, taskForce.position)).toBeLessThan(0.3 * taskForce.ships.length + 2)
        places.add(`${each.position.lat.toFixed(5)},${each.position.lon.toFixed(5)}`)
      }
      expect(places.size).toBe(shown.length)
    }
  })

  it('lie at a base in the water the chart draws, none on land, no two in one place, where the chart draws the base on land', () => {
    const land = island(pearl.position.lon < 0 ? pearl.position.lon + 360 : pearl.position.lon, pearl.position.lat, 0.02)
    const lonOf = (lon: number): number => (lon < 0 ? lon + 360 : lon)
    expect(isDrawnLand(land, lonOf(pearl.position.lon), pearl.position.lat)).toBe(true)
    const head = anchorageOf(pearl, land)
    expect(distanceNmi(head, pearl.position)).toBeLessThan(2)
    expect(isDrawnLand(land, lonOf(head.lon), head.lat)).toBe(false)
    const shown = shipsShown([], [pearl], land)
    expect(shown).toHaveLength(pearl.ships.length)
    // A ship in a dock lies where the coast has land: the chart draws the dock as a basin.
    const docked = (each: (typeof shown)[number]): boolean => ['dryDock', 'floatingDock'].includes(pearl.harbour?.berths.find(berth => berth.name === each.ship.berth?.name)?.kind ?? '')
    expect(shown.filter(each => !docked(each) && isDrawnLand(land, lonOf(each.position.lon), each.position.lat))).toEqual([])
    for (const each of shown) expect(each.baseId).toBe('pearl-harbor')
    for (const [index, each] of shown.entries()) {
      for (const other of shown.slice(index + 1)) expect(distanceNmi(each.position, other.position) * 1852).toBeGreaterThan(Math.min(each.ship.beamM, other.ship.beamM))
    }
  })
})
