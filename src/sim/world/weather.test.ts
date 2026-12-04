import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import { weatherAt } from './weather.ts'

const START = timeFromGmt(1942, 1, 1)

describe('generated weather', () => {
  it('is the same for the same seed, time and place, and differs with the seed', () => {
    const at = { lat: 10, lon: 150 }
    expect(weatherAt(7, START, at)).toEqual(weatherAt(7, START, at))
    const differing = Array.from({ length: 20 }, (_, hour) => START + hour * 36000).filter(time => weatherAt(7, time, at).cloud !== weatherAt(8, time, at).cloud)
    expect(differing.length).toBeGreaterThan(15)
  })

  it('keeps every figure in its range everywhere on the chart', () => {
    for (let lat = -50; lat <= 60; lat += 10) {
      for (let lon = -180; lon < 180; lon += 20) {
        for (let hour = 0; hour < 500; hour += 23) {
          const weather = weatherAt(3, START + hour * 3600, { lat, lon })
          expect(weather.cloud).toBeGreaterThanOrEqual(0)
          expect(weather.cloud).toBeLessThanOrEqual(1)
          expect(weather.visibilityNmi).toBeGreaterThan(0)
          expect(weather.visibilityNmi).toBeLessThanOrEqual(24)
          expect(weather.windKnots).toBeGreaterThanOrEqual(0)
          expect(weather.windFrom).toBeGreaterThanOrEqual(0)
          expect(weather.windFrom).toBeLessThan(360)
          expect(weather.seaState).toBeGreaterThanOrEqual(0)
          expect(weather.seaState).toBeLessThanOrEqual(9)
        }
      }
    }
  })

  it('changes smoothly over time and place, and has no seam at the date line', () => {
    for (let hour = 0; hour < 300; hour += 7) {
      const time = START + hour * 3600
      const here = weatherAt(5, time, { lat: 12, lon: 179.99 })
      expect(Math.abs(here.cloud - weatherAt(5, time, { lat: 12, lon: -179.99 }).cloud)).toBeLessThan(0.02)
      expect(Math.abs(here.cloud - weatherAt(5, time + 60, { lat: 12, lon: 179.99 }).cloud)).toBeLessThan(0.02)
    }
  })

  it('cuts visibility in rain and fog', () => {
    let rain = 0
    let fog = 0
    for (let lat = -40; lat <= 55; lat += 5) {
      for (let hour = 0; hour < 3000; hour += 11) {
        const weather = weatherAt(9, START + hour * 3600, { lat, lon: 170 })
        if (weather.rain) rain++
        if (weather.fog) fog++
        if (weather.fog) expect(weather.visibilityNmi).toBeLessThan(3)
        else if (weather.rain) expect(weather.visibilityNmi).toBeLessThan(6)
        else expect(weather.visibilityNmi).toBeGreaterThan(10)
        if (weather.fog) expect(lat).toBeGreaterThan(40)
      }
    }
    expect(rain).toBeGreaterThan(0)
    expect(fog).toBeGreaterThan(0)
  })
})
