import { geoDistance } from 'd3-geo'
import { timeOfDate } from '../../sim/data/check.ts'
import { sunAltitude, sunOverhead } from '../../sim/world/sky.ts'
import { describe, expect, it } from 'vitest'
import { CHART_NORTH, CHART_WEST, chartLon } from '../../sim/world/extent.ts'
import { DUSK_FROM, DUSK_TO, NIGHT_DARKNESS, chartOffset, maskGrid, maskLevel, maskRect, maskTileAt, nightDepth, pictureAt, sphereAt, sunHeight } from './globeMaths.ts'
import { type ChartView, chartY, clampCamera, project, viewFrame } from './projection.ts'

const size = { width: 1440, height: 856 }

function views(): [string, ChartView][] {
  const out: [string, ChartView][] = []
  for (const [name, centre] of [['the western Pacific', { lat: 12, lon: 140 }], ['the date line', { lat: -5, lon: 179.5 }], ['the Aleutians', { lat: 52, lon: -170 }]] as const) {
    for (const scale of [10, 400, 20000]) {
      out.push([`the globe on ${name} at ${scale}`, { camera: clampCamera({ ...centre, scale }, size, true), size, blend: 1 }])
      // Mid-morph the camera is as the morph found it, not clamped.
      for (const blend of [0.15, 0.5, 0.85]) out.push([`the morph at ${blend} on ${name} at ${scale}`, { camera: { ...centre, scale }, size, blend }])
    }
    out.push([`Mercator on ${name}`, { camera: { ...centre, scale: 30 }, size, blend: 0 }])
  }
  return out
}

describe('the terrain\'s working back from the canvas to the sphere', () => {
  it.each(views())('finds on %s the place projection.ts drew', (_name, view) => {
    const frame = viewFrame(view)
    let checked = 0
    // Places round the centre of the view, out to beyond its edges.
    const reach = Math.max(size.width, size.height) / view.camera.scale
    for (let across = -10; across <= 10; across++) {
      for (let down = -10; down <= 10; down++) {
        const lat = view.camera.lat + (down / 10) * reach
        const lon = chartLon(view.camera.lon) + (across / 10) * reach
        if (lat < -60 || lat > 70 || lon < 60 || lon > 250) continue
        // Mid-morph the far side of the globe folds back under the near side, which is the one drawn.
        if (view.blend > 0 && view.blend < 1 && geoDistance([lon, lat], [frame.rotateLon, frame.rotateLat]) > Math.PI / 2) continue
        const at = project(view, { lat, lon: lon > 180 ? lon - 360 : lon })
        if (!at || at.x < 0 || at.y < 0 || at.x > size.width || at.y > size.height) continue
        const found = sphereAt(frame, at.x - size.width / 2, at.y - size.height / 2)
        expect(found).toBeDefined()
        const offset = chartOffset(frame, found!.dLon)
        expect(offset).toBeDefined()
        // Within a hundredth of a pixel.
        const tolerance = 0.01 / view.camera.scale
        expect(Math.abs(frame.rotateLon + offset! - lon)).toBeLessThan(tolerance / Math.cos(lat * Math.PI / 180))
        expect(Math.abs(found!.lat - lat)).toBeLessThan(tolerance)
        // Its Mercator ordinate from the centre's, to the same hundredth of a pixel.
        expect(Math.abs(found!.dMercator - (chartY(lat) - chartY(frame.rotateLat)))).toBeLessThan(tolerance / Math.cos(lat * Math.PI / 180))
        checked++
      }
    }
    expect(checked).toBeGreaterThan(20)
  })

  it('finds nothing off the globe or over its horizon', () => {
    const view: ChartView = { camera: clampCamera({ lat: 0, lon: 160, scale: 10 }, size, true), size, blend: 1 }
    const frame = viewFrame(view)
    expect(sphereAt(frame, frame.k + 1, 0)).toBeUndefined()
    expect(sphereAt(frame, 0, -frame.k - 1)).toBeUndefined()
    expect(sphereAt(frame, frame.k - 1, 0)).toBeDefined()
  })

  it('reads a picture without a seam across the date line', () => {
    const view: ChartView = { camera: clampCamera({ lat: 0, lon: 180, scale: 2000 }, size, true), size, blend: 1 }
    const frame = viewFrame(view)
    const rect = { west: CHART_WEST, top: chartY(CHART_NORTH), width: 190, height: 160 }
    const reads = [-3, -1, 1, 3].map(dx => {
      const found = sphereAt(frame, dx, 0)!
      return pictureAt(frame, rect, chartOffset(frame, found.dLon)!, found.dMercator)[0]
    })
    // Evenly spaced either side of it, two pixels apart, and in the right place in the picture.
    const step = 2 / view.camera.scale / rect.width
    for (let at = 1; at < reads.length; at++) expect(reads[at]! - reads[at - 1]!).toBeCloseTo(step, 9)
    expect((reads[1]! + reads[2]!) / 2).toBeCloseTo((180 - CHART_WEST) / rect.width, 9)
  })

  it('leaves out what lies east of the chart', () => {
    const view: ChartView = { camera: clampCamera({ lat: 0, lon: -112, scale: 10 }, size, true), size, blend: 1 }
    const frame = viewFrame(view)
    const east = sphereAt(frame, 200, 0)!
    expect(chartOffset(frame, east.dLon)).toBeUndefined()
    const west = sphereAt(frame, -200, 0)!
    expect(chartOffset(frame, west.dLon)).toBeDefined()
  })
})

describe('the night', () => {
  it('is no darker by day or until the sun has set', () => {
    expect(nightDepth(30)).toBe(0)
    expect(nightDepth(0)).toBe(0)
    expect(nightDepth(-DUSK_FROM)).toBe(0)
  })

  it('deepens smoothly from sunset to the end of astronomical twilight, and no further', () => {
    let last = 0
    for (let below = DUSK_FROM + 0.25; below <= DUSK_TO; below += 0.25) {
      const depth = nightDepth(-below)
      expect(depth).toBeGreaterThan(last)
      // No step anyone could see between neighbours a quarter of a degree apart.
      expect(depth - last).toBeLessThan(0.01)
      last = depth
    }
    expect(nightDepth(-DUSK_TO)).toBeCloseTo(NIGHT_DARKNESS, 12)
    expect(nightDepth(-60)).toBeCloseTo(NIGHT_DARKNESS, 12)
  })

  it('finds the sun overhead under it, on the horizon a quarter of the way round, and below it opposite', () => {
    expect(sunHeight(-22, 0, -22)).toBeCloseTo(90, 5)
    expect(sunHeight(0, 90, 0)).toBeCloseTo(0, 9)
    expect(sunHeight(10, 180, -10)).toBeCloseTo(-90, 5)
  })

  it('finds the sun as high as the almanac does, from where it is overhead', () => {
    for (const time of [timeOfDate('1941-12-08'), timeOfDate('1942-06-04') + 7 * 3600, timeOfDate('1943-03-21') + 19 * 3600]) {
      const sun = sunOverhead(time)
      for (const place of [{ lat: 21.3, lon: -157.9 }, { lat: -9.4, lon: 160 }, { lat: 35, lon: 139.7 }, { lat: 60, lon: -170 }]) {
        expect(sunHeight(place.lat, place.lon - sun.lon, sun.lat)).toBeCloseTo(sunAltitude(time, place), 1)
      }
    }
  })
})

describe('the tiles of the land\'s shape', () => {
  it('are about a texel to a pixel of the canvas', () => {
    for (const pixels of [10, 48, 600, 40000]) {
      const texels = 2 ** maskLevel(pixels)
      expect(texels / pixels).toBeGreaterThan(0.7)
      expect(texels / pixels).toBeLessThan(1.42)
    }
  })

  it('cover the chart, each lying where it is found', () => {
    for (const level of [3, 6, 12, 20]) {
      const { cols, rows } = maskGrid(level)
      const last = maskRect(level, cols - 1, rows - 1)
      expect(last.west + last.width).toBeGreaterThanOrEqual(250)
      expect(last.top + last.height).toBeGreaterThanOrEqual(chartY(-60))
      const middle = maskRect(level, Math.floor(cols / 2), Math.floor(rows / 2))
      expect(maskTileAt(level, middle.west + middle.width / 2, middle.top + middle.height / 2)).toEqual({ col: Math.floor(cols / 2), row: Math.floor(rows / 2) })
    }
  })

  it('are read without a seam across the date line', () => {
    const view: ChartView = { camera: clampCamera({ lat: -8, lon: 180, scale: 5000 }, size, true), size, blend: 1 }
    const frame = viewFrame(view)
    const level = maskLevel(view.camera.scale * 2)
    for (const dx of [-30, -1, 1, 30]) {
      const found = sphereAt(frame, dx, 0)!
      const offset = chartOffset(frame, found.dLon)!
      const lon = frame.rotateLon + offset
      // East of the date line is west longitude, which the chart runs on past 180.
      expect(lon > 180).toBe(dx > 0)
      const mercatorY = chartY(frame.rotateLat) + found.dMercator
      const tile = maskTileAt(level, lon, mercatorY)
      const rect = maskRect(level, tile.col, tile.row)
      // Where the shader reads it, inside the tile, matching where the place is.
      const [across, down] = pictureAt(frame, rect, offset, found.dMercator)
      expect(across).toBeGreaterThanOrEqual(0)
      expect(across).toBeLessThan(1)
      expect(down).toBeGreaterThanOrEqual(0)
      expect(down).toBeLessThan(1)
      expect(rect.west + across * rect.width).toBeCloseTo(lon, 9)
    }
  })
})
