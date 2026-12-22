import { afterEach, describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import { squallOver } from './squall.ts'
import { fixWeather } from './weather.ts'

const DAY = timeFromGmt(1942, 10, 26, 0, 0)
afterEach(() => fixWeather())

/** The share of an area of sea under squalls, over a day. */
function share(): number {
  let under = 0
  let all = 0
  for (let hour = 0; hour < 24; hour++) for (let x = 0; x < 20; x++) for (let y = 0; y < 20; y++) {
    all++
    if (squallOver({ seed: 7 }, DAY + hour * 3600, { lat: -8 + y * 0.2, lon: 160 + x * 0.2 })) under++
  }
  return under / all
}

describe('rain squalls', () => {
  it('lie on a part of the sea under broken cloud, more of it the thicker that is, and none under a clear sky or a flat deck', () => {
    fixWeather({ cloud: 0.4, kind: 'cumulus' })
    expect(share()).toBeCloseTo(0.06, 1.5)
    const thin = share()
    fixWeather({ cloud: 0.8, kind: 'convective' })
    expect(share()).toBeGreaterThan(thin * 2)
    fixWeather({ cloud: 0, kind: 'clear' })
    expect(share()).toBe(0)
    fixWeather({ cloud: 0.9, kind: 'deck' })
    expect(share()).toBe(0)
  })

  it('are where they are however often it is asked, and pass', () => {
    fixWeather({ cloud: 0.8, kind: 'convective' })
    const over = (hours: number): boolean[] => Array.from({ length: 200 }, (_, x) => squallOver({ seed: 7 }, DAY + hours * 3600, { lat: -8, lon: 150 + x * 0.2 }))
    expect(over(0)).toEqual(over(0))
    expect(over(0)).not.toEqual(over(1))
  })
})
