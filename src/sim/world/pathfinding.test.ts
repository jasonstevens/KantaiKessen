import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { CHART_NORTH, CHART_SOUTH, chartLon } from './extent.ts'
import { type Position, destination, distanceNmi, samplePath } from './geometry.ts'
import { BLOCKS_PER_DEGREE, CELLS_PER_BLOCK, CELL_COLS, CELL_ROWS, FINE_PER_CELL, FINE_PER_DEGREE, type LandMask, cellCentre, cellCol, cellIsCut, cellIsLand, cellRow, createLandMask, isLand, packFineLevel, packLandMask, seaRoundNmi, segmentIsClear } from './landMask.ts'
import { findRoute, isOpenSea, routeLengthNmi } from './pathfinding.ts'
import { loadWorld } from './testWorld.ts'

const { mask, data } = loadWorld()

const offOahu = { lat: 21.0, lon: -158.0 }
const offTokyoBay = { lat: 34.5, lon: 140.2 }
const offSydney = { lat: -33.9, lon: 151.6 }
const coralSea = { lat: -15, lon: 155 }
const southChinaSea = { lat: 12, lon: 114 }
const bayOfBengal = { lat: 12, lon: 88 }
const offSanDiego = { lat: 32.5, lon: -118 }
const truk = { lat: 7.0, lon: 152.2 }

/** Every route must stay on water for its whole length, however it was found. */
function expectAtSea(from: Position, route: Position[]): void {
  let previous = from
  for (const waypoint of route) {
    expect(segmentIsClear(mask, previous, waypoint)).toBe(true)
    for (const point of samplePath(previous, waypoint, 1)) expect(isLand(mask, point.lat, point.lon)).toBe(false)
    previous = waypoint
  }
}

describe('the land mask', () => {
  it('tells how far round a place is all water, never too far', () => {
    let near = 0
    for (const { position } of Object.values(data.bases)) {
      for (const [north, east] of [[0.1, 0], [-0.1, 0.05], [0.03, -0.12], [0, 0.2]] as const) {
        const from = { lat: position.lat + north, lon: position.lon + east }
        const nmi = seaRoundNmi(mask, from)
        if (nmi === 0) continue
        near++
        for (let bearing = 0; bearing < 360; bearing += 30) expect(segmentIsClear(mask, from, destination(from, bearing, nmi)), `${position.lat} ${position.lon}`).toBe(true)
      }
    }
    expect(near).toBeGreaterThan(100)
    expect(seaRoundNmi(mask, offTokyoBay)).toBeLessThanOrEqual(4)
  })

  it('knows land from sea', () => {
    expect(isLand(mask, -25, 135)).toBe(true) // central Australia
    expect(isLand(mask, 36, 138)).toBe(true) // Honshu
    expect(isLand(mask, 0, -160)).toBe(false) // mid-Pacific
    expect(isLand(mask, 21.0, -158.0)).toBe(false)
  })

  it('counts everywhere off the chart as land', () => {
    expect(isLand(mask, 0, 0)).toBe(true)
    expect(isLand(mask, CHART_NORTH + 1, 170)).toBe(true)
    expect(isLand(mask, CHART_SOUTH - 1, 170)).toBe(true)
  })

  it('reads back from its file what was packed into it', () => {
    // One cell of land alone in a block, a block all land, and the rest sea.
    const cells = new Uint8Array(Math.ceil((CELL_COLS * CELL_ROWS) / 8))
    const land: [number, number][] = [[1234, 567]]
    for (let y = 0; y < CELLS_PER_BLOCK; y++) for (let x = 0; x < CELLS_PER_BLOCK; x++) land.push([5000 + x, 3000 + y])
    for (const [col, row] of land) cells[(row * CELL_COLS + col) >> 3]! |= 1 << ((row * CELL_COLS + col) & 7)
    const small = createLandMask(packLandMask(cells))
    expect(small.coastBlocks).toHaveLength(1)
    for (const [col, row] of land) expect(cellIsLand(small, col, row)).toBe(true)
    for (const [col, row] of [[1233, 567], [1235, 567], [1234, 566], [1234, 568], [4999, 3000], [5000 + CELLS_PER_BLOCK, 3000 + CELLS_PER_BLOCK - 1], [0, 0]] as const) {
      expect(cellIsLand(small, col, row)).toBe(false)
    }
  })

  it('refuses a file that is not a land mask', () => {
    expect(() => createLandMask(new Uint8Array(64))).toThrow()
  })

  it('lets nothing sail across a neck of land', () => {
    // The Kra Isthmus, and Cape York's base.
    expect(segmentIsClear(mask, { lat: 10.0, lon: 98.0 }, { lat: 10.0, lon: 99.6 })).toBe(false)
    expect(segmentIsClear(mask, { lat: -16.0, lon: 141.0 }, { lat: -16.0, lon: 146.0 })).toBe(false)
  })
})

describe('routes by sea', () => {
  it('sails straight across open ocean', () => {
    const route = findRoute(mask, offOahu, { lat: 5, lon: -170 })
    expect(route).toHaveLength(1)
  })

  const voyages: [string, Position, Position][] = [
    ['Oahu to Tokyo Bay', offOahu, offTokyoBay],
    ['Tokyo Bay to Sydney', offTokyoBay, offSydney],
    ['Truk to the Coral Sea', truk, coralSea],
    ['the South China Sea to the Bay of Bengal', southChinaSea, bayOfBengal],
    ['San Diego to the Coral Sea', offSanDiego, coralSea],
    ['Sydney to the Bay of Bengal', offSydney, bayOfBengal],
  ]

  it.each(voyages)('routes %s without crossing land', (_name, from, to) => {
    const route = findRoute(mask, from, to)
    expect(route).toBeDefined()
    expectAtSea(from, route!)
    expect(route!.at(-1)).toEqual(to)
    // Never shorter than the great circle, and not absurdly longer.
    const length = routeLengthNmi(from, route!)
    expect(length).toBeGreaterThanOrEqual(distanceNmi(from, to) - 0.001)
    expect(length).toBeLessThan(distanceNmi(from, to) * 2.5)
  })

  // Each is far shorter through its strait than round the land beside it, so the length shows the strait was used.
  const straits: [string, Position, Position][] = [
    ['Malacca', { lat: 6.0, lon: 97.5 }, { lat: 2.5, lon: 101.6 }],
    ['San Bernardino', { lat: 12.9, lon: 124.6 }, { lat: 12.3, lon: 124.0 }],
    ['Singapore', { lat: 2.5, lon: 101.6 }, { lat: 1.5, lon: 105.0 }],
    ['Sunda', { lat: -5.0, lon: 106.5 }, { lat: -7.0, lon: 104.8 }],
    ['Surigao', { lat: 10.6, lon: 125.4 }, { lat: 9.6, lon: 124.9 }],
    ['the mouth of Tokyo Bay', { lat: 35.4, lon: 139.8 }, { lat: 34.5, lon: 140.2 }],
  ]

  it.each(straits)('threads %s', (_name, from, to) => {
    const route = findRoute(mask, from, to)
    expect(route).toBeDefined()
    expectAtSea(from, route!)
    expect(routeLengthNmi(from, route!)).toBeLessThan(distanceNmi(from, to) * 1.3)
  })

  it('finds the same route each time', () => {
    expect(findRoute(mask, southChinaSea, bayOfBengal)).toEqual(findRoute(mask, southChinaSea, bayOfBengal))
  })

  it('finds the same routes whatever it has looked for before', () => {
    // A copy of the mask knows nothing yet: what is kept from one search to the next is kept by mask.
    const cold: LandMask = { ...mask }
    const ways = [[offTokyoBay, southChinaSea], [offSanDiego, truk], [bayOfBengal, coralSea]] as const
    const warm = ways.map(([from, to]) => findRoute(mask, from, to))
    expect(ways.toReversed().map(([from, to]) => findRoute(cold, from, to)).toReversed()).toEqual(warm)
    expect(ways.map(([from, to]) => findRoute(mask, from, to))).toEqual(warm)
  }, 60_000)

  it('refuses at once a water with no way in', () => {
    // A lagoon of its own making, so no harbour's entrance channel can open it: a ring of land round a patch of sea.
    const cells = new Uint8Array(Math.ceil((CELL_COLS * CELL_ROWS) / 8))
    const [col0, row0] = [cellCol(-150), cellRow(10)]
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) continue
        const cell = (row0 + dy) * CELL_COLS + col0 + dx
        cells[cell >> 3]! |= 1 << (cell & 7)
      }
    }
    const ringed = createLandMask(packLandMask(cells))
    const lagoon = { lat: 10, lon: -150 }
    const outside = { lat: 10, lon: -149 }
    expect(isLand(ringed, lagoon.lat, lagoon.lon)).toBe(false)
    expect(isOpenSea(ringed, lagoon)).toBe(false)
    expect(isOpenSea(ringed, outside)).toBe(true)
    const before = performance.now()
    expect(findRoute(ringed, outside, lagoon)).toBeUndefined()
    expect(performance.now() - before).toBeLessThan(50)
    // Inside the lagoon a ship can still move about.
    expect(findRoute(ringed, lagoon, cellCentre(col0 - 3, row0 - 3))).toBeDefined()
  })

  /** A lagoon 280 fine cells across ringed by land 20 thick, in an area of the finer level three blocks square, with a gap in its ring as wide as asked. */
  function finerLagoon(gap: number): { small: LandMask; lagoon: Position; outside: Position; wall: Position } {
    const blockCol = Math.floor((210 - 15) * BLOCKS_PER_DEGREE)
    const blockRow = Math.floor((70 - 10) * BLOCKS_PER_DEGREE)
    const side = 3 * CELLS_PER_BLOCK * FINE_PER_CELL
    const fine = new Uint8Array(Math.ceil((side * side) / 8))
    for (let row = 100; row < 380; row++) {
      for (let col = 100; col < 380; col++) {
        const inWall = row < 120 || row >= 360 || col < 120 || col >= 360
        if (!inWall || (row < 120 && col >= 240 && col < 240 + gap)) continue
        fine[(row * side + col) >> 3]! |= 1 << ((row * side + col) & 7)
      }
    }
    const small = createLandMask(packLandMask(new Uint8Array(Math.ceil((CELL_COLS * CELL_ROWS) / 8))), packFineLevel([{ blockCol, blockRow, blockCols: 3, blockRows: 3, fine }]))
    const at = (col: number, row: number): Position => ({ lat: 70 - (blockRow * CELLS_PER_BLOCK * FINE_PER_CELL + row + 0.5) / FINE_PER_DEGREE, lon: 15 + (blockCol * CELLS_PER_BLOCK * FINE_PER_CELL + col + 0.5) / FINE_PER_DEGREE - 360 })
    return { small, lagoon: at(240, 240), outside: at(240, 40), wall: at(200, 110) }
  }

  it('threads a channel narrower than a cell where the finer level cuts the coast', () => {
    const { small, lagoon, outside, wall } = finerLagoon(2)
    expect(isLand(small, wall.lat, wall.lon)).toBe(true)
    expect(isLand(small, lagoon.lat, lagoon.lon)).toBe(false)
    expect(cellIsCut(small, cellCol(wall.lon), cellRow(wall.lat))).toBe(false)
    expect(isOpenSea(small, lagoon)).toBe(true)
    const route = findRoute(small, outside, lagoon)
    expect(route).toBeDefined()
    let previous = outside
    for (const waypoint of route!) {
      expect(segmentIsClear(small, previous, waypoint)).toBe(true)
      for (const point of samplePath(previous, waypoint, 0.01)) expect(isLand(small, point.lat, point.lon)).toBe(false)
      previous = waypoint
    }
    // Through the gap, 2 fine cells (about 116 metres) wide.
    expect(routeLengthNmi(outside, route!)).toBeLessThan(distanceNmi(outside, lagoon) * 1.2)
  })

  it('keeps a water shut in by the finer level shut', () => {
    const { small, lagoon, outside } = finerLagoon(0)
    expect(isOpenSea(small, lagoon)).toBe(false)
    expect(findRoute(small, outside, lagoon)).toBeUndefined()
    expect(segmentIsClear(small, outside, lagoon)).toBe(false)
  })

  // As `scripts/buildLand.ts` shut and opened them, with the finer level over it (`scripts/buildOsmCoast.ts`).
  const waters: [string, number, number, boolean][] = [
    ['the Caribbean', -75, 15, false],
    ['the Gulf of Mexico', -90, 25, false],
    ['Hudson Bay', -85, 60, false],
    ['the Atlantic off the United States', -72, 35, false],
    ['the Atlantic off Argentina', -67, -46, false],
    ['the Mediterranean', 20, 35, false],
    ['the Black Sea', 34, 43, false],
    ['the Baltic', 20, 58, false],
    ['the Caspian', 51, 42, false],
    ['the Pacific off Panama', -79.5, 8.5, true],
    ['the approach to Cape Horn', -66.2, -57, true],
    ['the Atlantic off the Cape of Good Hope', 17, -36, true],
    ['the Indian Ocean', 70, -10, true],
    ['the Red Sea', 38.5, 20, true],
    ['the Persian Gulf', 51, 27, true],
  ]

  it.each(waters)('keeps %s as the land mask was built, open or shut', (_name, lon, lat, open) => {
    expect(isLand(mask, lat, lon) ? false : isOpenSea(mask, { lat, lon })).toBe(open)
  })

  // Each harbour whose entrance is traced (`doc/data/sources.md`, "Harbour entrances").
  const channels = Object.values(data.bases).filter(base => base.channel).map(base => [base.name, base.channel!] as const)

  it.each(channels)('keeps the entrance to %s open', (_name, channel) => {
    const from = channel[0]!
    const to = channel.at(-1)!
    let length = 0
    for (let at = 1; at < channel.length; at++) length += distanceNmi(channel[at - 1]!, channel[at]!)
    const route = findRoute(mask, from, to)
    expect(route).toBeDefined()
    expectAtSea(from, route!)
    expect(routeLengthNmi(from, route!)).toBeLessThan(length * 1.3 + 0.2)
  })

  // Each base in an area of OpenStreetMap's coast (`scripts/buildOsmCoast.ts`, `AREAS`), from open sea beyond the area.
  const osm = JSON.parse(readFileSync(new URL('../../../public/world/osm/index.json', import.meta.url), 'utf8')) as { areas: { name: string; west: number; east: number; south: number; north: number }[] }
  const inAreas = Object.values(data.bases).flatMap(base => {
    const lon = chartLon(base.position.lon)
    const area = osm.areas.find(each => lon > each.west && lon < each.east && base.position.lat > each.south && base.position.lat < each.north)
    return area ? [[base.name, area.name, base.position, area] as const] : []
  })

  it.each(inAreas)('reaches %s (%s) from the sea beyond its area', (_name, _area, position, area) => {
    // The nearest open sea a tenth of a degree past the area's edge, round the compass.
    const reach = Math.max(area.east - area.west, area.north - area.south) / 2 + 0.1
    const middle = { lat: (area.north + area.south) / 2, lon: (area.west + area.east) / 2 }
    const outside = Array.from({ length: 16 }, (_, index) => (index * Math.PI) / 8)
      .map(angle => ({ lat: middle.lat + reach * Math.cos(angle), lon: ((middle.lon + reach * Math.sin(angle) + 180) % 360) - 180 }))
      .filter(at => !isLand(mask, at.lat, at.lon) && isOpenSea(mask, at))
      .sort((a, b) => distanceNmi(a, position) - distanceNmi(b, position))[0]
    expect(outside).toBeDefined()
    const route = findRoute(mask, outside!, position)
    expect(route).toBeDefined()
    expectAtSea(outside!, route!)
  })

  it('refuses a destination on land', () => {
    expect(findRoute(mask, offSydney, { lat: -25, lon: 135 })).toBeUndefined()
  })
})
