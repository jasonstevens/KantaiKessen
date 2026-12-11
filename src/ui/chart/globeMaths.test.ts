import { geoDistance } from 'd3-geo'
import { describe, expect, it } from 'vitest'
import { CHART_NORTH, CHART_WEST, chartLon } from '../../sim/world/extent.ts'
import { chartOffset, pictureAt, sphereAt } from './globeMaths.ts'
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
      return pictureAt(frame, rect, chartOffset(frame, found.dLon)!, chartY(found.lat))[0]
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
