import { describe, expect, it } from 'vitest'
import { berthOf } from '../../sim/data/berths.ts'
import { type BaseView, buildView } from '../../sim/view.ts'
import { createWar } from '../../sim/war/scenario.ts'
import { distanceNmi, type Position } from '../../sim/world/geometry.ts'
import { chartLon } from '../../sim/world/extent.ts'
import { loadWorld } from '../../sim/world/testWorld.ts'
import { type Berth, harbourOf } from './berths.ts'
import { isDrawnLand } from './land.ts'
import { chartLand, loadNear } from './testLand.ts'

const world = loadWorld()
const land = chartLand()
const START_DATES = ['1941-12-08', '1942-06-08'] as const
const views = START_DATES.flatMap(date => {
  const state = createWar(world, date, 1)
  return (['allies', 'japan'] as const).map(side => ({ date, view: buildView(state, world, side) }))
})
/** Docks are land in the chart's coast: the chart draws them as basins, and ships in them aren't checked against it. */
const DOCKS = new Set(['dryDock', 'floatingDock'])
const METRES_PER_DEGREE = 111_195

function offset(at: Position, bearing: number, metres: number): Position {
  const radians = bearing * (Math.PI / 180)
  return { lat: at.lat + (metres * Math.cos(radians)) / METRES_PER_DEGREE, lon: at.lon + (metres * Math.sin(radians)) / (METRES_PER_DEGREE * Math.cos(at.lat * (Math.PI / 180))) }
}

const onLand = (at: Position): boolean => isDrawnLand(land, chartLon(at.lon), at.lat)

/** A hull's corners, in metres east and north of a place. */
function corners(place: Berth, lengthM: number, beamM: number, origin: Position): [number, number][] {
  const radians = place.heading * (Math.PI / 180)
  const along = [Math.sin(radians), Math.cos(radians)]
  const across = [Math.cos(radians), -Math.sin(radians)]
  const x = (place.position.lon - origin.lon) * METRES_PER_DEGREE * Math.cos(origin.lat * (Math.PI / 180))
  const y = (place.position.lat - origin.lat) * METRES_PER_DEGREE
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [
    x + ((a as number) * lengthM * (along[0] as number)) / 2 + ((b as number) * beamM * (across[0] as number)) / 2,
    y + ((a as number) * lengthM * (along[1] as number)) / 2 + ((b as number) * beamM * (across[1] as number)) / 2,
  ])
}

/** Whether two convex outlines overlap by more than a hair, by their separating axes. */
function overlap(first: [number, number][], second: [number, number][]): boolean {
  for (const shape of [first, second]) {
    for (let index = 0; index < shape.length; index++) {
      const [x1, y1] = shape[index] as [number, number]
      const [x2, y2] = shape[(index + 1) % shape.length] as [number, number]
      const normal = [y2 - y1, x1 - x2]
      const length = Math.hypot(normal[0] as number, normal[1] as number)
      const project = (points: [number, number][]): number[] => points.map(([x, y]) => (x * (normal[0] as number) + y * (normal[1] as number)) / length)
      const a = project(first)
      const b = project(second)
      if (Math.max(...a) <= Math.min(...b) + 0.5 || Math.max(...b) <= Math.min(...a) + 0.5) return false
    }
  }
  return true
}

const basesWithBerths = Object.entries(world.data.bases).filter(([, base]) => (base.berths ?? []).length > 0)

describe('a base\'s berths', () => {
  it('are each in the water the chart draws, within the harbour, a ship\'s place in it clear of the land', async () => {
    expect(basesWithBerths.map(([id]) => id)).toContain('pearl-harbor')
    for (const [id, base] of basesWithBerths) {
      await loadNear(land, base.position)
      for (const berth of base.berths ?? []) {
        expect(distanceNmi(berth.position, base.position) * 1852, `${id}: ${berth.name}`).toBeLessThan(6000)
        if (DOCKS.has(berth.kind)) continue
        const alongside = ['boats', 'pier', 'quay', 'submarinePier'].includes(berth.kind)
        const side = (berth.outboard ?? 'starboard') === 'starboard' ? 90 : -90
        const at = alongside ? offset(berth.position, berth.heading + side, 15) : berth.position
        expect(onLand(at), `${id}: ${berth.name}`).toBe(false)
      }
    }
  }, 600_000)
})

describe('the ships lying in port', () => {
  const ports: { date: string; base: BaseView; flotillas: ReturnType<typeof buildView>['flotillas'] }[] = views.flatMap(({ date, view }) => view.bases.filter(base => base.ships.length > 1 || (base.harbour?.wrecks.length ?? 0) > 0).map(base => ({ date, base, flotillas: view.flotillas })))

  it('lie in water, at both start dates, none overlapping another, a wreck or the land', async () => {
    for (const { date, base, flotillas } of ports) {
      await loadNear(land, base.position)
      const harbour = harbourOf(base, land, flotillas)
      const hulls = [
        ...base.ships.map((ship, index) => ({ name: ship.name, place: harbour.berths[index] as Berth, lengthM: ship.lengthM, beamM: ship.beamM, docked: DOCKS.has(berthOf(world.data.bases[base.id]!, harbour.berths[index]?.at ?? '')?.kind ?? '') })),
        ...(base.harbour?.wrecks ?? []).map((wreck, index) => ({ name: `${wreck.name} (wreck)`, place: harbour.wrecks[index] as Berth, lengthM: wreck.lengthM, beamM: wreck.beamM, docked: false })),
      ]
      const outlines = hulls.map(hull => corners(hull.place, hull.lengthM, hull.beamM, base.position))
      for (const [index, hull] of hulls.entries()) {
        if (!hull.docked) expect(onLand(hull.place.position), `${date} ${base.id}: ${hull.name} on land`).toBe(false)
        for (let other = index + 1; other < hulls.length; other++) {
          expect(overlap(outlines[index] as [number, number][], outlines[other] as [number, number][]), `${date} ${base.id}: ${hull.name} and ${(hulls[other] as { name: string }).name}`).toBe(false)
        }
      }
    }
  }, 600_000)

  it('lie at the berth the scenario gives them, each fitting it, bows the berth\'s way', async () => {
    let assigned = 0
    for (const { base, flotillas } of ports) {
      const record = world.data.bases[base.id]!
      if (!base.ships.some(ship => ship.berth)) continue
      await loadNear(land, base.position)
      const harbour = harbourOf(base, land, flotillas)
      for (const [index, ship] of base.ships.entries()) {
        if (!ship.berth) continue
        assigned++
        const berth = berthOf(record, ship.berth.name)!
        const place = harbour.berths[index] as Berth
        expect(ship.lengthM, `${base.id}: ${ship.name} at ${berth.name}`).toBeLessThanOrEqual(berth.lengthM)
        expect(place.heading, `${base.id}: ${ship.name} at ${berth.name}`).toBeCloseTo(berth.heading, 5)
        // Within the berth: her middle no further from it than half its length along, and the ships abreast of her across.
        const reach = Math.hypot(berth.lengthM / 2, ((ship.berth.slot ?? 0) + 1) * 40)
        expect(distanceNmi(place.position, berth.position) * 1852, `${base.id}: ${ship.name} at ${berth.name}`).toBeLessThan(reach)
      }
    }
    expect(assigned).toBeGreaterThan(30)
  }, 600_000)
})

describe('Pearl Harbor at the opening of the war', () => {
  const view = views.find(each => each.date === '1941-12-08' && each.view.side === 'allies')!.view
  const pearl = view.bases.find(base => base.id === 'pearl-harbor')!
  const at = (name: string) => pearl.ships.find(ship => ship.name === name)

  it('has the battleships along Ford Island as they lay, and the wrecks', () => {
    expect(at('Maryland')?.berth).toEqual({ name: 'F-5', slot: 0 })
    expect(at('Tennessee')?.berth).toEqual({ name: 'F-6', slot: 0 })
    expect(at('West Virginia')?.berth).toEqual({ name: 'F-6', slot: 1 })
    expect(at('West Virginia')?.settled).toBe('sunk')
    expect(at('California')?.berth).toEqual({ name: 'F-3' })
    expect(at('Nevada')?.settled).toBe('beached')
    expect(at('Pennsylvania')?.berth).toEqual({ name: 'Dry Dock No. 1' })
    expect(pearl.harbour?.wrecks.map(wreck => `${wreck.name} ${wreck.how} ${wreck.berth}`).toSorted()).toEqual(['Arizona sunk F-7', 'Oglala capsized B-3', 'Oklahoma capsized F-5', 'Utah capsized F-11'])
  })

  it('lays every ship the scenario berths there at her berth', async () => {
    await loadNear(land, pearl.position)
    const harbour = harbourOf(pearl, land, view.flotillas)
    const record = world.data.bases['pearl-harbor']!
    const scenario = world.data.scenarios['1941-12-08']!
    const berths = new Map<string, { berth: string; slot?: number }>()
    for (const port of scenario.ports) for (const [ship, berth] of Object.entries(port.berths ?? {})) if (port.base === 'pearl-harbor') berths.set(ship, berth)
    for (const laid of scenario.laidUp) if (laid.base === 'pearl-harbor' && laid.berth) berths.set(laid.ship, laid.berth)
    expect(berths.size).toBe(pearl.ships.length)
    for (const [index, ship] of pearl.ships.entries()) {
      const berth = berths.get(ship.id)
      expect(ship.berth, ship.name).toEqual(berth && { name: berth.berth, ...(berth.slot !== undefined && { slot: berth.slot }) })
      expect((harbour.berths[index] as Berth).heading, ship.name).toBeCloseTo(berthOf(record, berth!.berth)!.heading, 5)
    }
  }, 600_000)
})

describe('Puget Sound at the opening of the war', () => {
  it('has Warspite and Colorado at their berths in the yard', async () => {
    const view = views.find(each => each.date === '1941-12-08' && each.view.side === 'allies')!.view
    const yard = view.bases.find(base => base.id === 'puget-sound')!
    const record = world.data.bases['puget-sound']!
    await loadNear(land, yard.position)
    const harbour = harbourOf(yard, land, view.flotillas)
    for (const name of ['Warspite', 'Colorado']) {
      const index = yard.ships.findIndex(ship => ship.name === name)
      const ship = yard.ships[index]!
      expect(ship.berth, name).toBeDefined()
      const berth = berthOf(record, ship.berth!.name)!
      const place = harbour.berths[index] as Berth
      expect(place.heading, name).toBeCloseTo(berth.heading, 5)
      expect(distanceNmi(place.position, berth.position) * 1852, name).toBeLessThan(berth.lengthM / 2 + 40)
    }
  }, 600_000)
})
