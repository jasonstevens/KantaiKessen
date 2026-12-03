import { describe, expect, it } from 'vitest'
import { bearingDegrees, destination, distanceNmi, interpolate, normaliseLon, samplePath } from './geometry.ts'

const pearlHarbor = { lat: 21.35, lon: -157.95 }
const tokyo = { lat: 35.45, lon: 139.8 }

describe('great-circle geometry', () => {
  it('measures a degree of latitude as 60 nautical miles', () => {
    expect(distanceNmi({ lat: 0, lon: 150 }, { lat: 1, lon: 150 })).toBeCloseTo(60, 6)
  })

  it('measures Pearl Harbor to Tokyo Bay across the date line', () => {
    expect(distanceNmi(pearlHarbor, tokyo)).toBeGreaterThan(3300)
    expect(distanceNmi(pearlHarbor, tokyo)).toBeLessThan(3400)
  })

  it('arrives where the bearing and distance say', () => {
    const bearing = bearingDegrees(pearlHarbor, tokyo)
    const arrived = destination(pearlHarbor, bearing, distanceNmi(pearlHarbor, tokyo))
    expect(arrived.lat).toBeCloseTo(tokyo.lat, 6)
    expect(arrived.lon).toBeCloseTo(tokyo.lon, 6)
  })

  it('keeps longitude between -180 and 180 when crossing the date line', () => {
    const across = destination({ lat: 0, lon: 179.5 }, 90, 60)
    expect(across.lon).toBeCloseTo(-179.5, 6)
    expect(normaliseLon(190)).toBe(-170)
    expect(normaliseLon(-190)).toBe(170)
  })

  it('interpolates to the midpoint, the same distance from each end', () => {
    const middle = interpolate(pearlHarbor, tokyo, 0.5)
    expect(distanceNmi(pearlHarbor, middle)).toBeCloseTo(distanceNmi(middle, tokyo), 6)
  })

  it('samples a path no coarser than asked, ends included', () => {
    const points = samplePath(pearlHarbor, tokyo, 100)
    expect(points[0]).toEqual(pearlHarbor)
    expect(points.at(-1)).toEqual(tokyo)
    for (let index = 1; index < points.length; index++) {
      expect(distanceNmi(points[index - 1]!, points[index]!)).toBeLessThanOrEqual(100.001)
    }
  })
})
