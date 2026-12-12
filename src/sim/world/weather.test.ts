import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import { troughLat, northernSummer } from './climate.ts'
import { chartLon, fromChartLon } from './extent.ts'
import { systemsAt } from './systems.ts'
import { typhoonsAt } from './typhoons.ts'
import { type Weather, flyingWeather, weatherAt } from './weather.ts'

const START = timeFromGmt(1942, 1, 1)
const HOUR = 3600

/** Whether the wind blows from within so many degrees of a direction. */
const from = (weather: Weather, direction: number, within: number): boolean => Math.abs(((weather.windFrom - direction + 540) % 360) - 180) <= within

describe('the weather', () => {
  it('is the same for the same seed, time and place, and differs with the seed', () => {
    const at = { lat: 10, lon: 150 }
    expect(weatherAt(7, START, at)).toEqual(weatherAt(7, START, at))
    const differing = Array.from({ length: 20 }, (_, hour) => START + hour * 36000).filter(time => weatherAt(7, time, at).cloud !== weatherAt(8, time, at).cloud)
    expect(differing.length).toBeGreaterThan(15)
  })

  it('keeps every figure in its range everywhere on the chart', () => {
    for (let lat = -60; lat <= 70; lat += 10) {
      for (let lon = -180; lon < 180; lon += 20) {
        for (let hour = 0; hour < 9000; hour += 173) {
          const weather = weatherAt(3, START + hour * HOUR, { lat, lon })
          expect(weather.cloud).toBeGreaterThanOrEqual(0)
          expect(weather.cloud).toBeLessThanOrEqual(1)
          expect(weather.visibilityNmi).toBeGreaterThan(0)
          expect(weather.visibilityNmi).toBeLessThanOrEqual(26)
          expect(weather.windKnots).toBeGreaterThanOrEqual(0)
          expect(weather.windKnots).toBeLessThan(200)
          expect(weather.windFrom).toBeGreaterThanOrEqual(0)
          expect(weather.windFrom).toBeLessThan(360)
          expect(weather.seaState).toBeGreaterThanOrEqual(0)
          expect(weather.seaState).toBeLessThanOrEqual(9)
          expect(weather.pressureHpa).toBeGreaterThan(900)
          expect(weather.pressureHpa).toBeLessThan(1060)
        }
      }
    }
  })

  it('changes smoothly over time and place, and has no seam at the date line', () => {
    for (let hour = 0; hour < 300; hour += 7) {
      const time = START + hour * HOUR
      const here = weatherAt(5, time, { lat: 12, lon: 179.99 })
      const across = weatherAt(5, time, { lat: 12, lon: -179.99 })
      expect(Math.abs(here.cloud - across.cloud)).toBeLessThan(0.03)
      expect(Math.abs(here.pressureHpa - across.pressureHpa)).toBeLessThan(0.3)
      const later = weatherAt(5, time + 60, { lat: 12, lon: 179.99 })
      expect(Math.abs(here.cloud - later.cloud)).toBeLessThan(0.03)
    }
  })

  it('blows round a low anticlockwise in the north and clockwise in the south, in towards it', () => {
    let checked = 0
    let right = 0
    let inward = 0
    for (let day = 0; day < 365; day += 9) {
      const time = START + day * 86400
      for (const low of systemsAt(11, time)) {
        if (low.kind !== 'low' || low.envelope < 0.7 || Math.abs(low.lat) < 30 || Math.abs(low.lat) > 58) continue
        for (const bearing of [0, 90, 180, 270]) {
          const radians = (bearing * Math.PI) / 180
          const lat = low.lat + Math.cos(radians) * low.size * 0.8
          const lon = fromChartLon(low.lon + (Math.sin(radians) * low.size * 0.8) / Math.cos((low.lat * Math.PI) / 180))
          const weather = weatherAt(11, time, { lat, lon })
          if (weather.typhoon !== undefined) continue
          // The wind blows towards (from + 180); round a northern low it blows with the low on its left.
          const toward = ((weather.windFrom + 180) * Math.PI) / 180
          const outward = [Math.sin(radians), Math.cos(radians)] as const
          const wind = [Math.sin(toward), Math.cos(toward)] as const
          const cross = outward[0] * wind[1] - outward[1] * wind[0]
          checked++
          if (Math.sign(cross) === Math.sign(low.lat)) right++
          if (outward[0] * wind[0] + outward[1] * wind[1] < 0) inward++
        }
      }
    }
    expect(checked).toBeGreaterThan(200)
    expect(right / checked).toBeGreaterThan(0.85)
    expect(inward / checked).toBeGreaterThan(0.6)
  })

  it('draws a mature low\'s cold front as frontal cloud, with less behind it and a clearer sky in the highs', () => {
    let frontal = 0
    let fronts = 0
    let behind = 0
    let behindCloud = 0
    let highs = 0
    let highCloud = 0
    let everywhere = 0
    let places = 0
    for (let day = 0; day < 365; day += 11) {
      const time = START + day * 86400
      for (const system of systemsAt(4, time)) {
        if (system.envelope < 0.8) continue
        // East in spreads at the place's own latitude, as the low lays its fronts.
        const at = (east: number, poleward: number) => {
          const lat = system.lat + system.hemisphere * poleward * system.size
          return { lat, lon: fromChartLon(system.lon + (east * system.size) / Math.cos((lat * Math.PI) / 180)) }
        }
        if (system.kind === 'low' && system.age > 0.3) {
          // On the cold front, a spread and more south-east of the centre; and well behind it, to the west.
          const front = weatherAt(4, time, at(0.8 - 0.45 * 1.2 + 0.05 * 1.44, -1.2))
          fronts++
          if (front.kind === 'frontal' && front.cloud > 0.7) frontal++
          behind++
          behindCloud += weatherAt(4, time, at(-1.2, -1)).cloud
        }
        if (system.kind === 'high') {
          highs++
          highCloud += weatherAt(4, time, at(0, 0)).cloud
        }
      }
      for (let lat = -50; lat <= 60; lat += 10) {
        for (let lon = 130; lon <= 250; lon += 20) {
          everywhere += weatherAt(4, time, { lat, lon: fromChartLon(lon) }).cloud
          places++
        }
      }
    }
    expect(fronts).toBeGreaterThan(30)
    expect(frontal / fronts).toBeGreaterThan(0.8)
    expect(behindCloud / behind).toBeLessThan(0.75)
    expect(highs).toBeGreaterThan(20)
    expect(highCloud / highs).toBeLessThan(everywhere / places)
  })

  it('lays the equatorial trough\'s cloud where the season has it, and the stratus off Peru', () => {
    for (const month of [1, 8]) {
      const time = timeFromGmt(1942, month, 15)
      const trough = troughLat(chartLon(-150), northernSummer(time))
      let inTrough = 0
      let outside = 0
      for (let hour = 0; hour < 24 * 30; hour += 5) {
        inTrough += weatherAt(2, time + hour * HOUR, { lat: trough, lon: -150 }).cloud
        outside += weatherAt(2, time + hour * HOUR, { lat: trough + 14, lon: -150 }).cloud
      }
      expect(inTrough).toBeGreaterThan(outside * 1.3)
    }
    let deck = 0
    for (let hour = 0; hour < 24 * 60; hour += 7) if (weatherAt(2, timeFromGmt(1942, 9, 1) + hour * HOUR, { lat: -18, lon: -84 }).kind === 'deck') deck++
    expect(deck / ((24 * 60) / 7)).toBeGreaterThan(0.5)
  })

  it('brings fog to the Kurils in summer, hardly in winter, and never over land', () => {
    const share = (month: number, lat: number, lon: number): number => {
      let fog = 0
      let count = 0
      for (let seed = 1; seed <= 3; seed++) {
        for (let hour = 0; hour < 24 * 28; hour += 3) {
          const weather = weatherAt(seed, timeFromGmt(1943, month, 1) + hour * HOUR, { lat, lon })
          if (weather.fog) {
            fog++
            expect(weather.visibilityNmi).toBeLessThan(2)
          }
          count++
        }
      }
      return fog / count
    }
    expect(share(7, 47, 153)).toBeGreaterThan(0.15)
    expect(share(1, 47, 153)).toBeLessThan(0.03)
    expect(share(7, 21, -158)).toBe(0)
    // Hokkaido's interior and the plains of Manchuria.
    expect(share(7, 43.5, 142.8)).toBe(0)
    expect(share(7, 45, 125)).toBe(0)
  })

  it('blows the trades, the westerlies and the monsoons from where they blow', () => {
    const fromShare = (lat: number, lon: number, month: number, direction: number): number => {
      let count = 0
      let right = 0
      for (let hour = 0; hour < 24 * 28; hour += 5) {
        const weather = weatherAt(6, timeFromGmt(1943, month, 1) + hour * HOUR, { lat, lon })
        if (weather.typhoon !== undefined) continue
        count++
        if (from(weather, direction, 60)) right++
      }
      return right / count
    }
    // The north-east trades off Hawaii, the south-east trades off Samoa, the westerlies of the forties.
    expect(fromShare(18, -155, 3, 60)).toBeGreaterThan(0.7)
    expect(fromShare(-16, -172, 7, 120)).toBeGreaterThan(0.7)
    expect(fromShare(-45, 100, 7, 270)).toBeGreaterThan(0.6)
    // The south-west monsoon over the Bay of Bengal in July, the north-east in January.
    expect(fromShare(14, 88, 7, 225)).toBeGreaterThan(0.7)
    expect(fromShare(14, 88, 1, 45)).toBeGreaterThan(0.6)
  })

  it('cuts visibility in rain and fog', () => {
    let rain = 0
    for (let lat = -40; lat <= 55; lat += 5) {
      for (let hour = 0; hour < 3000; hour += 11) {
        const weather = weatherAt(9, START + hour * HOUR, { lat, lon: 170 })
        if (weather.rain) rain++
        if (weather.fog) expect(weather.visibilityNmi).toBeLessThan(2)
        else if (weather.rain) expect(weather.visibilityNmi).toBeLessThan(6)
      }
    }
    expect(rain).toBeGreaterThan(0)
  })

  it('blows a storm in a typhoon, with little to see and nothing flying, and calmer and clearer in its eye', () => {
    let storms = 0
    for (let day = 0; day < 365; day += 3) {
      const time = timeFromGmt(1943, 1, 1) + day * 86400
      for (const typhoon of typhoonsAt(8, time)) {
        if (typhoon.windKnots < 80 || Math.abs(typhoon.lat) < 8 || Math.abs(typhoon.lat) > 30) continue
        // One alone: another's cloud can cover an eye.
        if (typhoonsAt(8, time).some(other => other !== typhoon && Math.hypot(other.lat - typhoon.lat, other.lon - typhoon.lon) * 60 < other.cloudNmi + typhoon.cloudNmi)) continue
        const centre = { lat: typhoon.lat, lon: fromChartLon(typhoon.lon) }
        const wall = weatherAt(8, time, { lat: centre.lat + typhoon.maxWindNmi / 60, lon: centre.lon })
        expect(wall.typhoon).toBe(typhoon.id)
        expect(wall.windKnots).toBeGreaterThan(typhoon.windKnots * 0.7)
        expect(wall.visibilityNmi).toBeLessThan(1)
        expect(wall.seaState).toBe(9)
        expect(flyingWeather(wall)).toBe(false)
        const eye = weatherAt(8, time, centre)
        expect(eye.windKnots).toBeLessThan(wall.windKnots * 0.5)
        expect(eye.cloud).toBeLessThan(0.3)
        storms++
      }
    }
    expect(storms).toBeGreaterThan(5)
  })
})
