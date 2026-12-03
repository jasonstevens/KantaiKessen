import { describe, expect, it } from 'vitest'
import { type Position, distanceNmi, samplePath } from './geometry.ts'
import { isLand, segmentIsClear } from './landMask.ts'
import { findRoute, routeLengthNmi } from './pathfinding.ts'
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
    expect(isLand(mask, 70, 170)).toBe(true)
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

  it('refuses a destination on land', () => {
    expect(findRoute(mask, offSydney, { lat: -25, lon: 135 })).toBeUndefined()
  })
})
