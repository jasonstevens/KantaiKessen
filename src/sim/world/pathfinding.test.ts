import { describe, expect, it } from 'vitest'
import { CHART_NORTH, CHART_SOUTH } from './extent.ts'
import { type Position, distanceNmi, samplePath } from './geometry.ts'
import { CELLS_PER_BLOCK, CELL_COLS, CELL_ROWS, cellCentre, cellCol, cellIsLand, cellRow, createLandMask, isLand, packLandMask, segmentIsClear } from './landMask.ts'
import { findRoute, isOpenSea, routeLengthNmi } from './pathfinding.ts'
import { loadWorld } from './testWorld.ts'

const { mask } = loadWorld()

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

  it('refuses a destination on land', () => {
    expect(findRoute(mask, offSydney, { lat: -25, lon: 135 })).toBeUndefined()
  })
})
