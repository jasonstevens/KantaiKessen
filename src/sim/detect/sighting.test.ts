import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import { lightAt } from '../world/sky.ts'
import type { Weather } from '../world/weather.ts'
import { horizonNmi, lookoutHeightM, radarRangeNmi, sightingRanges } from './sighting.ts'

const SAVO_ISLAND = { lat: -9.13, lon: 159.82 }
const CLEAR: Weather = { cloud: 0.2, kind: 'cumulus', visibilityNmi: 20, rain: false, fog: false, windKnots: 8, windFrom: 100, seaState: 2, pressureHpa: 1013 }
const METRES_PER_NMI = 1852

describe('sighting ranges', () => {
  it('lets Japanese lookouts make out cruisers at Savo Island at about the 12,500 metres they did, and Allied ones at under half that', () => {
    // 01:36 local on 9 August 1942; Chokai's lookouts sighted the southern group's cruisers at about 12,500 metres.
    const light = lightAt(timeFromGmt(1942, 8, 8, 14, 36), SAVO_ISLAND)
    const japan = sightingRanges(lookoutHeightM('heavyCruiser'), 'japan', 'heavyCruiser', light, CLEAR)
    expect(japan.detected * METRES_PER_NMI).toBeGreaterThan(11000)
    expect(japan.detected * METRES_PER_NMI).toBeLessThan(14000)
    const allies = sightingRanges(lookoutHeightM('heavyCruiser'), 'allies', 'heavyCruiser', light, CLEAR)
    expect(allies.detected).toBeLessThan(japan.detected / 2)
  })

  it('sees further at night under a moon, and further still by day', () => {
    // Full on 3 December 1941; at 12:00 GMT it is high over the central Pacific at night.
    const at = { lat: 10, lon: 170 }
    const moonlit = lightAt(timeFromGmt(1941, 12, 3, 12), at)
    const dark = lightAt(timeFromGmt(1941, 12, 18, 12), at)
    const day = lightAt(timeFromGmt(1941, 12, 3, 0), at)
    expect(moonlit.level).toBe('night')
    expect(moonlit.moonlight).toBeGreaterThan(0.5)
    expect(dark.moonlight).toBe(0)
    const range = (light: typeof day): number => sightingRanges(30, 'allies', 'battleship', light, CLEAR).detected
    expect(range(moonlit)).toBeGreaterThan(range(dark) * 1.4)
    expect(range(day)).toBeGreaterThan(range(moonlit) * 2)
  })

  it('by day sees a ship when her masts clear the horizon, and no further than the air lets it', () => {
    const day = lightAt(timeFromGmt(1941, 12, 3, 0), { lat: 10, lon: 170 })
    const perfect = { ...CLEAR, visibilityNmi: 60 }
    expect(sightingRanges(35, 'allies', 'battleship', day, perfect).detected).toBeCloseTo(horizonNmi(35) + horizonNmi(45), 5)
    expect(sightingRanges(35, 'allies', 'battleship', day, CLEAR).detected).toBe(20)
    expect(sightingRanges(35, 'allies', 'battleship', day, { ...CLEAR, fog: true, visibilityNmi: 1 }).detected).toBe(1)
  })

  it('tells types nearer than it sights, and identity nearer still, in any light', () => {
    for (let hour = 0; hour < 48; hour += 1) {
      const ranges = sightingRanges(28, 'japan', 'lightCruiser', lightAt(timeFromGmt(1942, 6, 8, hour), { lat: 0, lon: 160 }), CLEAR)
      expect(ranges.identified).toBeLessThan(ranges.classified)
      expect(ranges.classified).toBeLessThanOrEqual(ranges.detected)
    }
  })

  it('finds a large ship by radar at the set\'s range, and a smaller one nearer', () => {
    expect(radarRangeNmi(14, 'battleship')).toBe(14)
    expect(radarRangeNmi(14, 'lightCruiser')).toBeLessThan(14)
  })
})
