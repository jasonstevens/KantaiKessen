import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import { landShare } from './climate.ts'
import { TROPICAL_STORM_KNOTS, TYPHOON_KNOTS, type Typhoon, typhoonsAt } from './typhoons.ts'

const START = timeFromGmt(1942, 1, 1)
const SEEDS = 8
const YEARS = 2
const STEP = 6 * 3600

interface Storm {
  basin: string
  /** The month it first blew at tropical storm strength, 0 for January. */
  month: number
  peak: number
  track: Typhoon[]
}

/** Every storm over some years of some wars, as each six hours found it. */
function storms(): Storm[] {
  const found = new Map<string, Storm>()
  for (let seed = 1; seed <= SEEDS; seed++) {
    for (let time = START; time < START + YEARS * 365.25 * 86400; time += STEP) {
      for (const typhoon of typhoonsAt(seed, time)) {
        const key = `${seed}/${typhoon.id}`
        let storm = found.get(key)
        if (!storm && typhoon.windKnots >= TROPICAL_STORM_KNOTS) {
          storm = { basin: typhoon.basin, month: new Date(time * 1000).getUTCMonth(), peak: 0, track: [] }
          found.set(key, storm)
        }
        if (!storm) continue
        storm.peak = Math.max(storm.peak, typhoon.windKnots)
        storm.track.push(typhoon)
      }
    }
  }
  return [...found.values()]
}

const all = storms()
const perYear = (basin: string): number => all.filter(storm => storm.basin === basin).length / (SEEDS * YEARS)

describe('tropical cyclones', () => {
  it('come in each basin at about its published rate', () => {
    // The north-western Pacific's 26.7 a year (JTWC, 1959 to 2020) take in the South China Sea's.
    const western = perYear('north-western Pacific') + perYear('South China Sea')
    expect(western).toBeGreaterThan(26.7 * 0.75)
    expect(western).toBeLessThan(26.7 * 1.25)
    // The rest, against their published totals (`doc/data/sources.md`).
    const published: [string, number][] = [
      ['north-eastern Pacific', 16],
      ['Bay of Bengal', 3.6],
      ['Arabian Sea', 1.6],
      ['south-western Indian Ocean', 9],
      ['Australian region', 7],
      ['South Pacific', 9],
    ]
    for (const [basin, rate] of published) {
      expect(perYear(basin), basin).toBeGreaterThan(rate * 0.65)
      expect(perYear(basin), basin).toBeLessThan(rate * 1.35)
    }
  })

  it('come in each basin\'s season', () => {
    const share = (basin: string, months: number[]): number => {
      const of = all.filter(storm => storm.basin === basin)
      return of.filter(storm => months.includes(storm.month)).length / of.length
    }
    // July to October hold about two thirds of the north-western Pacific's; December to March most of the south's.
    expect(share('north-western Pacific', [6, 7, 8, 9])).toBeGreaterThan(0.55)
    expect(share('north-western Pacific', [1, 2])).toBeLessThan(0.08)
    for (const basin of ['south-western Indian Ocean', 'Australian region', 'South Pacific']) expect(share(basin, [11, 0, 1, 2, 3]), basin).toBeGreaterThan(0.85)
    expect(share('north-eastern Pacific', [0, 1, 2, 3, 11])).toBeLessThan(0.02)
  })

  it('become typhoons about three times in five in the north-western Pacific, and super typhoons now and then', () => {
    const western = all.filter(storm => storm.basin === 'north-western Pacific')
    const typhoons = western.filter(storm => storm.peak >= TYPHOON_KNOTS).length / western.length
    expect(typhoons).toBeGreaterThan(0.45)
    expect(typhoons).toBeLessThan(0.8)
    expect(western.filter(storm => storm.peak >= 130).length / western.length).toBeGreaterThan(0.05)
  })

  it('run west in the north-western Pacific and most recurve north and east, or die over land', () => {
    const western = all.filter(storm => storm.basin === 'north-western Pacific' && storm.track.length > 8)
    const westward = western.filter(storm => (storm.track[0] as Typhoon).heading > 250 && (storm.track[0] as Typhoon).heading < 330).length
    expect(westward / western.length).toBeGreaterThan(0.9)
    const recurved = western.filter(storm => storm.track.some(point => point.heading > 10 && point.heading < 90 && point.lat > 20)).length
    expect(recurved / western.length).toBeGreaterThan(0.35)
    expect(recurved / western.length).toBeLessThan(0.8)
    // The southern hemisphere's mirror: west, then south and east.
    const southern = all.filter(storm => storm.basin === 'South Pacific' && storm.track.length > 8)
    expect(southern.filter(storm => storm.track.some(point => point.heading > 100 && point.heading < 170)).length / southern.length).toBeGreaterThan(0.4)
  })

  it('weaken over land and cold water', () => {
    let overLand = 0
    let weakened = 0
    for (const storm of all) {
      storm.track.forEach((point, index) => {
        const later = storm.track[index + 2]
        if (!later || point.windKnots < 70) return
        if (landShare(point.lat, point.lon) > 0.8 && landShare(later.lat, later.lon) > 0.8) {
          overLand++
          if (later.windKnots < point.windKnots) weakened++
        }
      })
    }
    expect(overLand).toBeGreaterThan(10)
    expect(weakened / overLand).toBeGreaterThan(0.95)
    const cold = all.flatMap(storm => storm.track).filter(point => Math.abs(point.lat) > 38)
    for (const point of cold) expect(point.windKnots).toBeLessThan(110)
  })
})
