import { describe, expect, it } from 'vitest'
import { weatherChart } from '../../sim/chartView.ts'
import { timeFromGmt } from '../../sim/core/clock.ts'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from '../../sim/world/extent.ts'
import { weatherAt } from '../../sim/world/weather.ts'
import { systemsAt } from '../../sim/world/systems.ts'
import { CLOUD_OPACITY, DRIFT_FADE, DRIFT_SECONDS, type StormPlace, cloudDrift, cloudFields, cloudThinning, coverAt, frontCloud, readAt, withFront } from './cloudMaths.ts'
import { chartY } from './projection.ts'

/** A spread of places over an area, the same each run. */
function places(west: number, north: number, size: number, count: number): { lon: number; lat: number }[] {
  const out = []
  for (let index = 0; index < count; index++) out.push({ lon: west + ((index * 0.618034) % 1) * size, lat: north - ((index * 0.7548777) % 1) * size })
  return out
}

const KIND_NAMES = ['cumulus', 'deck', 'convective', 'cirrus'] as const
const drift = cloudDrift(timeFromGmt(1942, 6, 4, 7, 30))

describe('the cloud as drawn', () => {
  it.each(KIND_NAMES.flatMap((kind, index) => [0.08, 0.5, 0.85].flatMap(footprint => [[kind, index, footprint] as const])))(
    'covers as much of an area of even cloud as the weather says, %s (kind %i) at %s degrees a pixel',
    (_kind, index, footprint) => {
      for (const c of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const kinds = [0, 0, 0, 0]
        kinds[index] = 1
        let sum = 0
        const spread = places(120, 50, 70, 6000)
        for (const { lon, lat } of spread) sum += coverAt({ cloud: c, fog: 0, kinds, wind: [12, -5] }, { x: lon, y: chartY(lat), lat, footprint }, drift).cloud
        // Within 0.04 of the weather's figure.
        expect(Math.abs(sum / spread.length - c)).toBeLessThan(0.04)
      }
    },
  )

  it('leaves clear sky clear and covers an overcast one, at every zoom', () => {
    for (const footprint of [0.002, 0.05, 1]) {
      for (const { lon, lat } of places(150, 10, 10, 400)) {
        const place = { x: lon, y: chartY(lat), lat, footprint }
        expect(coverAt({ cloud: 0, fog: 0, kinds: [0.25, 0.25, 0.25, 0.25], wind: [20, 3] }, place, drift).cloud).toBe(0)
        expect(coverAt({ cloud: 1, fog: 0, kinds: [0.25, 0.25, 0.25, 0.25], wind: [20, 3] }, place, drift).cloud).toBeCloseTo(1, 6)
      }
    }
  })

  it('keeps faith with the war\'s weather area by area', () => {
    const weather = weatherChart(7, timeFromGmt(1942, 8, 7, 3))
    const packed = cloudFields(weather)
    // Over boxes of each size across the chart, the cloud drawn less the weather's, at a zoom of about 20 pixels to a degree.
    const errors = (size: number): number[] => {
      const out: number[] = []
      for (let north = CHART_NORTH - 1; north - size >= CHART_SOUTH; north -= size + 2) {
        for (let west = CHART_WEST + 1; west + size <= CHART_EAST; west += size + 4) {
          let drawn = 0
          let data = 0
          const spread = places(west, north, size, 400)
          for (const { lon, lat } of spread) {
            const y = chartY(lat)
            const read = { ...readAt(packed, weather, lon, lat), front: frontCloud(weather.fronts, lon, lat) }
            const cover = coverAt(read, { x: lon, y, lat, footprint: 0.05 }, drift)
            const cloud = withFront(read.cloud, read.kinds, read.front).cloud
            drawn += cover.cloud
            data += cloud
            if (cloud === 0) expect(cover.cloud).toBe(0)
            if (read.fog === 0) expect(cover.fog).toBe(0)
          }
          out.push((drawn - data) / spread.length)
        }
      }
      return out
    }
    const rms = (list: number[]): number => Math.sqrt(list.reduce((sum, each) => sum + each * each, 0) / list.length)
    const tens = errors(10)
    const sixes = errors(6)
    // Every 10° box within 0.15 of the weather's mean cloud (the weather's own patches of cloud and clear are as large as
    // the drawn ones, so a box can fall on more of one), 6° boxes within 0.06 on the whole, and no lean either way.
    for (const error of tens) expect(Math.abs(error)).toBeLessThan(0.15)
    expect(rms(sixes)).toBeLessThan(0.06)
    expect(Math.abs(sixes.reduce((sum, each) => sum + each, 0) / sixes.length)).toBeLessThan(0.02)
  })

  it('draws each cold front as a line where the war has it, finer than the weather\'s grid', () => {
    let checked = 0
    let differ = 0
    let samples = 0
    for (let day = 0; day < 365; day += 23) {
      const time = timeFromGmt(1942, 1, 1, 0) + day * 86400
      const weather = weatherChart(4, time)
      const packed = cloudFields(weather)
      for (const low of systemsAt(4, time)) {
        const front = weather.fronts.find(each => each.id === low.id)
        if (!front || front.fronts < 0.8) continue
        // Across the front a spread and a quarter equatorward of the centre, in tenths of a degree, at the place's own latitude.
        const lat = low.lat - low.hemisphere * 1.25 * low.size
        const y = -1.25
        const lineLon = low.lon + ((0.8 + 0.45 * y + 0.05 * y * y) * low.size) / Math.cos((lat * Math.PI) / 180)
        if (lat < CHART_SOUTH + 3 || lat > CHART_NORTH - 3 || lineLon < CHART_WEST + 3 || lineLon > CHART_EAST - 3) continue
        checked++
        const band = (off: number): number => frontCloud([front], lineLon + off / Math.cos((lat * Math.PI) / 180), lat)
        // Solid on its line, and nothing of it a degree either side: finer than the grid's degree.
        expect(band(0)).toBeGreaterThan(0.9)
        expect(band(-1)).toBeLessThan(0.05)
        expect(band(1)).toBeLessThan(0.05)
        for (let off = -2; off <= 2.001; off += 0.1) {
          const lon = lineLon + off / Math.cos((lat * Math.PI) / 180)
          const read = readAt(packed, weather, lon, lat)
          const drawn = withFront(read.cloud, read.kinds, frontCloud(weather.fronts, lon, lat)).cloud
          differ += Math.abs(drawn - weatherAt(4, time, { lat, lon: lon > 180 ? lon - 360 : lon }).cloud)
          samples++
        }
      }
    }
    expect(checked).toBeGreaterThan(10)
    // The drawn cloud across the front within 0.08 of the war's on the whole (the rest is read off the hourly grid).
    expect(differ / samples).toBeLessThan(0.08)
  })

  it('draws fog only near where the weather has it', () => {
    const weather = weatherChart(7, timeFromGmt(1942, 8, 7, 3))
    const packed = cloudFields(weather)
    let foggy = 0
    for (let lat = 40; lat <= 60; lat += 0.37) {
      for (let lon = 140; lon <= 240; lon += 0.41) {
        const y = chartY(lat)
        const cover = coverAt(readAt(packed, weather, lon, lat), { x: lon, y, lat, footprint: 0.02 }, drift)
        if (cover.fog <= 0) continue
        foggy++
        // A point of the weather's grid with fog within the bend's reach (1.3 times 0.7°) and a point's spacing.
        let near = false
        for (let row = Math.floor(weather.north - lat - 3); row <= Math.ceil(weather.north - lat + 3); row++) {
          for (let col = Math.floor(lon - weather.west - 3); col <= Math.ceil(lon - weather.west + 3); col++) {
            if (row >= 0 && col >= 0 && row < weather.rows && col < weather.cols && weather.wet[row * weather.cols + col] === 2) near = true
          }
        }
        expect(near).toBe(true)
      }
    }
    expect(foggy).toBeGreaterThan(0)
  })

  it('winds a typhoon\'s cloud into bands about a clear eye, and covers as much of the sky about it as the weather says', () => {
    const storm: StormPlace = { x: 140, y: chartY(18), lat: 18, eyeNmi: 15, maxWindNmi: 25, cloudNmi: 400, hemisphere: 1 }
    const at = (east: number, north: number) => {
      const lat = 18 + north / 60
      return { x: 140 + east / 60 / Math.cos((18 * Math.PI) / 180), y: chartY(lat), lat, footprint: 0.01 }
    }
    const kinds = [0, 0.25, 0.75, 0]
    for (let angle = 0; angle < 360; angle += 30) {
      const radians = (angle * Math.PI) / 180
      expect(coverAt({ cloud: 1, fog: 0, kinds, wind: [0, 0] }, at(8 * Math.sin(radians), 8 * Math.cos(radians)), drift, [storm]).cloud).toBe(0)
      expect(coverAt({ cloud: 1, fog: 0, kinds, wind: [0, 0] }, at(30 * Math.sin(radians), 30 * Math.cos(radians)), drift, [storm]).cloud).toBeCloseTo(1, 6)
    }
    // In its bands, out to its cloud's edge, as much of the sky covered as the weather has.
    let sum = 0
    let count = 0
    for (let index = 0; index < 4000; index++) {
      const nmi = 60 + ((index * 0.618034) % 1) * 300
      const radians = ((index * 0.7548777) % 1) * 2 * Math.PI
      sum += coverAt({ cloud: 0.6, fog: 0, kinds, wind: [0, 0] }, at(nmi * Math.sin(radians), nmi * Math.cos(radians)), drift, [storm]).cloud
      count++
    }
    expect(Math.abs(sum / count - 0.6)).toBeLessThan(0.05)
  })

  it('is at most 94% opaque zoomed out and thins as the chart zooms in', () => {
    expect(CLOUD_OPACITY).toBeLessThanOrEqual(0.94)
    expect(cloudThinning(3)).toBe(1)
    let last = 1
    for (const scale of [10, 30, 100, 400, 1500, 10000, 200000]) {
      expect(cloudThinning(scale)).toBeLessThanOrEqual(last)
      last = cloudThinning(scale)
    }
    expect(cloudThinning(1500)).toBeLessThan(0.3)
  })

  it('drifts in layers that fade one into the next, never both gone, and never jumps', () => {
    const start = timeFromGmt(1943, 1, 1)
    let last: ReturnType<typeof cloudDrift> | undefined
    for (let seconds = 0; seconds < DRIFT_SECONDS * 3; seconds += 60) {
      const drift = cloudDrift(start + seconds)
      expect(drift.weights[0] + drift.weights[1]).toBeCloseTo(1, 9)
      for (const each of drift.seconds) expect(each).toBeLessThanOrEqual(DRIFT_SECONDS + DRIFT_FADE)
      if (last) {
        // The layer shown carries on where it was, or the next takes its place where it had got to.
        const same = drift.offsets[0][0] === last.offsets[0][0]
        const shown = same ? last.seconds[0] : last.seconds[1]
        expect(Math.abs(drift.seconds[0] - shown - 60)).toBeLessThan(1e-6)
        if (!same) expect(last.weights[1]).toBeGreaterThan(0.99)
      }
      last = drift
    }
  })
})
