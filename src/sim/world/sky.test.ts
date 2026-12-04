import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import { lightAt, moon, sunAltitude, sunOverhead } from './sky.ts'

const PEARL_HARBOR = { lat: 21.35, lon: -157.95 }
const SAVO_ISLAND = { lat: -9.13, lon: 159.82 }

describe('the sun and moon', () => {
  it('raises the sun over Pearl Harbor on 7 December 1941 when it rose: 06:26 local, 16:56 GMT', () => {
    const recorded = timeFromGmt(1941, 12, 7, 16, 56)
    expect(sunAltitude(recorded - 240, PEARL_HARBOR)).toBeLessThan(-0.83)
    expect(sunAltitude(recorded + 240, PEARL_HARBOR)).toBeGreaterThan(-0.83)
  })

  it('puts the sun overhead where it stands straight up, on the tropic of Capricorn at the December solstice', () => {
    const solstice = timeFromGmt(1941, 12, 22, 6, 44)
    const overhead = sunOverhead(solstice)
    expect(sunAltitude(solstice, overhead)).toBeGreaterThan(89.99)
    expect(overhead.lat).toBeCloseTo(-23.44, 1)
    // 06:44 GMT is a little before noon at 80 degrees east.
    expect(overhead.lon).toBeCloseTo(78.6, 0)
  })

  it('has the moon full and new when it was', () => {
    // Full on 3 December 1941 at 20:51 GMT; new on 12 August 1942 at 02:28 GMT.
    expect(moon(timeFromGmt(1941, 12, 3, 20, 51), PEARL_HARBOR).fraction).toBeGreaterThan(0.99)
    expect(moon(timeFromGmt(1942, 8, 12, 2, 28), PEARL_HARBOR).fraction).toBeLessThan(0.01)
  })

  it('makes the night of Savo Island as dark as it was: no moon up at 01:36 on 9 August 1942', () => {
    const light = lightAt(timeFromGmt(1942, 8, 8, 14, 36), SAVO_ISLAND)
    expect(light.level).toBe('night')
    expect(light.moonUp).toBe(false)
    expect(light.moonlight).toBe(0)
  })

  it('goes from night through twilight to day', () => {
    const levels = new Set<string>()
    let last = -1
    for (let minute = 0; minute <= 180; minute += 5) {
      const light = lightAt(timeFromGmt(1941, 12, 7, 15, 0) + minute * 60, PEARL_HARBOR)
      expect(light.daylight).toBeGreaterThanOrEqual(last)
      last = light.daylight
      levels.add(light.level)
    }
    expect([...levels]).toEqual(['night', 'twilight', 'day'])
  })
})
