import { describe, expect, it } from 'vitest'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST, chartLon, fromChartLon } from '../../sim/world/extent.ts'
import { distanceNmi } from '../../sim/world/geometry.ts'
import { type ChartView, boundsInView, clampCamera, globeRadius, initialCamera, morphCamera, panBy, project, unproject, zoomAbout } from './projection.ts'

const size = { width: 1440, height: 856 }
const tokyo = { lat: 35.45, lon: 139.8 }
const guadalcanal = { lat: -9.5, lon: 160 }
const offOahu = { lat: 21, lon: -158 }
const places = [tokyo, guadalcanal, offOahu, { lat: -33.9, lon: 151.6 }, { lat: 52, lon: -175 }]

/** Mercator zoomed out as far as it goes: the whole theatre. */
const mercator: ChartView = { camera: clampCamera({ lat: 0, lon: 180, scale: 0 }, size, false), size, blend: 0 }
const globe: ChartView = { camera: clampCamera({ ...guadalcanal, scale: 12 }, size, true), size, blend: 1 }

describe('the chart\'s projections', () => {
  it.each([['Mercator', mercator], ['the globe', globe]])('finds on %s the position it drew', (_name, view) => {
    for (const place of places) {
      const at = project(view, place)
      if (!at) continue
      const back = unproject(view, at.x, at.y)!
      expect(distanceNmi(place, back)).toBeLessThan(0.01)
    }
  })

  it('opens on the western Pacific, twice as close as the whole theatre', () => {
    const camera = initialCamera(size)
    const opening: ChartView = { camera, size, blend: 0 }
    expect(camera.scale * Math.cos(camera.lat * Math.PI / 180)).toBeCloseTo(mercator.camera.scale * Math.cos(mercator.camera.lat * Math.PI / 180) * 2)
    for (const place of [tokyo, guadalcanal, { lat: 1.3, lon: 103.8 }]) {
      const at = project(opening, place)!
      expect(at.x).toBeGreaterThan(0)
      expect(at.x).toBeLessThan(size.width)
      expect(at.y).toBeGreaterThan(0)
      expect(at.y).toBeLessThan(size.height)
    }
  })

  // The canvas at 1440 by 900 and at 1920 by 1080, and a smaller window, with the open forces list over 204 pixels of it.
  it.each([[{ width: 1394, height: 815 }], [{ width: 1874, height: 995 }], [{ width: 1100, height: 700 }]])('opens the globe framed as the user\'s view on a canvas of %o', canvas => {
    const covered = 204
    const opening: ChartView = { camera: initialCamera(canvas, true, covered), size: canvas, blend: 1 }
    const clear = canvas.width - covered
    const across = (place: { lat: number; lon: number }) => (project(opening, place)!.x - covered) / clear
    const down = (place: { lat: number; lon: number }) => project(opening, place)!.y / canvas.height
    // Manila Bay just right of the list, Truk near the middle, Pearl Harbor near the right edge.
    expect(across({ lat: 14.5, lon: 120.9 })).toBeGreaterThan(0)
    expect(across({ lat: 14.5, lon: 120.9 })).toBeLessThan(0.15)
    expect(across({ lat: 7.45, lon: 151.85 })).toBeGreaterThan(0.35)
    expect(across({ lat: 7.45, lon: 151.85 })).toBeLessThan(0.6)
    expect(across({ lat: 21.35, lon: -157.95 })).toBeGreaterThan(0.85)
    expect(across({ lat: 21.35, lon: -157.95 })).toBeLessThan(1)
    // Kure near the top edge and Darwin near the bottom, both on the canvas.
    expect(down({ lat: 34.24, lon: 132.55 })).toBeGreaterThan(0)
    expect(down({ lat: 34.24, lon: 132.55 })).toBeLessThan(0.15)
    expect(down({ lat: -12.46, lon: 130.84 })).toBeGreaterThan(0.8)
    expect(down({ lat: -12.46, lon: 130.84 })).toBeLessThan(1)
  })

  it('opens the globe at about the user\'s zoom of 20.9 on a window like theirs, and further out on a smaller one', () => {
    const large = initialCamera({ width: 1874, height: 995 }, true, 204).scale
    expect(large).toBeGreaterThan(20)
    expect(large).toBeLessThan(21.5)
    expect(initialCamera({ width: 1394, height: 815 }, true, 204).scale).toBeLessThan(large)
  })

  it('shows the whole theatre on the canvas in Mercator when zoomed right out', () => {
    for (const corner of [{ lat: 60, lon: 60 }, { lat: -50, lon: -110 }]) {
      const at = project(mercator, corner)!
      expect(at.x).toBeGreaterThanOrEqual(-0.5)
      expect(at.x).toBeLessThanOrEqual(size.width + 0.5)
      expect(at.y).toBeGreaterThanOrEqual(-0.5)
      expect(at.y).toBeLessThanOrEqual(size.height + 0.5)
    }
  })

  it('keeps north up and meridians evenly spaced in Mercator', () => {
    const west = project(mercator, { lat: 0, lon: 140 })!
    const middle = project(mercator, { lat: 0, lon: 160 })!
    const east = project(mercator, { lat: 0, lon: 180 })!
    expect(middle.x - west.x).toBeCloseTo(east.x - middle.x, 6)
    expect(project(mercator, { lat: 40, lon: 160 })!.x).toBeCloseTo(middle.x, 6)
    expect(project(mercator, { lat: 40, lon: 160 })!.y).toBeLessThan(middle.y)
  })

  it('swells with latitude in Mercator and not on the globe', () => {
    // Ten degrees of longitude at 50°N against ten at the equator, each seen from where it is.
    const span = (view: ChartView, lat: number) => {
      const from = project(view, { lat, lon: 155 })!
      const to = project(view, { lat, lon: 165 })!
      return Math.hypot(to.x - from.x, to.y - from.y)
    }
    expect(span(mercator, 50) / span(mercator, 0)).toBeCloseTo(1, 2)
    const north: ChartView = { camera: clampCamera({ lat: 50, lon: 160, scale: 12 }, size, true), size, blend: 1 }
    const equator: ChartView = { camera: clampCamera({ lat: 0, lon: 160, scale: 12 }, size, true), size, blend: 1 }
    expect(span(north, 50) / span(equator, 0)).toBeCloseTo(Math.cos((50 * Math.PI) / 180), 2)
  })

  it('hides what is over the globe\'s horizon, and has no position off its edge', () => {
    expect(project(globe, { lat: 20, lon: 70 })).toBeUndefined()
    expect(project(globe, guadalcanal)).toEqual({ x: size.width / 2, y: size.height / 2 })
    expect(unproject(globe, 5, 5)).toBeUndefined()
  })

  it('lets the globe shrink no further than the canvas\'s shorter side', () => {
    const furthest: ChartView = { camera: clampCamera({ ...guadalcanal, scale: 0 }, size, true), size, blend: 1 }
    expect(globeRadius(furthest) * 2).toBeCloseTo(Math.min(size.width, size.height), 6)
  })

  it('eases the zoom through the morph from the flat chart zoomed right out, so the globe doesn\'t jump as it settles', () => {
    const from = mercator.camera
    expect(morphCamera(from, size, 0).scale).toBeCloseTo(from.scale, 9)
    expect(morphCamera(from, size, 1).scale).toBeCloseTo(clampCamera(from, size, true).scale, 9)
    let previous = from.scale
    for (let step = 1; step <= 50; step++) {
      const scale = morphCamera(from, size, step / 50).scale
      expect(Math.abs(scale - previous)).toBeLessThan(previous * 0.05)
      previous = scale
    }
  })

  it('carries every position smoothly through the morph', () => {
    const camera = clampCamera({ ...guadalcanal, scale: 12 }, size, true)
    let previous = project({ camera, size, blend: 0 }, tokyo)!
    for (let step = 1; step <= 50; step++) {
      const at = project({ camera, size, blend: step / 50 }, tokyo)!
      expect(Math.hypot(at.x - previous.x, at.y - previous.y)).toBeLessThan(40)
      previous = at
    }
    // The centre of the view stays at the centre of the canvas throughout.
    for (const blend of [0, 0.3, 0.7, 1]) {
      const centre = project({ camera, size, blend }, guadalcanal)!
      expect(centre.x).toBeCloseTo(size.width / 2, 6)
      expect(centre.y).toBeCloseTo(size.height / 2, 6)
    }
  })

  it.each([['Mercator', false], ['the globe', true]])('keeps the position under the pointer when zooming on %s', (_name, isGlobe) => {
    const blend = isGlobe ? 1 : 0
    const camera = clampCamera({ ...guadalcanal, scale: 30 }, size, isGlobe)
    const held = unproject({ camera, size, blend }, 900, 300)!
    const zoomed = zoomAbout(camera, size, isGlobe, 900, 300, 2)
    expect(zoomed.scale).toBeGreaterThan(camera.scale * 1.5)
    const now = project({ camera: zoomed, size, blend }, held)!
    expect(Math.hypot(now.x - 900, now.y - 300)).toBeLessThan(1.5)
  })

  it.each([['Mercator', false], ['the globe', true]])('drags the chart with the pointer on %s', (_name, isGlobe) => {
    const blend = isGlobe ? 1 : 0
    const camera = clampCamera({ ...guadalcanal, scale: 30 }, size, isGlobe)
    const centre = { x: size.width / 2, y: size.height / 2 }
    const dragged = panBy(camera, size, isGlobe, 120, -80)
    const now = project({ camera: dragged, size, blend }, guadalcanal)!
    expect(now.x).toBeCloseTo(centre.x + 120, -1)
    expect(now.y).toBeCloseTo(centre.y - 80, -1)
  })

  it('stops the globe\'s centre at 79°W, with Balboa still within reach and what lies east of it still shown', () => {
    const balboa = { lat: 8.95, lon: -79.57 }
    expect(clampCamera({ ...balboa, scale: 40 }, size, true).lon).toBeCloseTo(balboa.lon, 9)
    const capeHorn = { lat: -56, lon: -67 }
    const clamped = clampCamera({ ...capeHorn, scale: 12 }, size, true)
    expect(clamped.lon).toBeCloseTo(-79, 9)
    expect(project({ camera: clamped, size, blend: 1 }, capeHorn)).toBeDefined()
    // Dragged and zoomed east, it gets no further.
    expect(panBy(clampCamera({ ...balboa, scale: 40 }, size, true), size, true, -1e5, 0).lon).toBeCloseTo(-79, 9)
    expect(zoomAbout(clamped, size, true, size.width - 5, size.height / 2, 1.5).lon).toBeCloseTo(-79, 9)
    // The flat chart is as it was: close in, its centre goes on east of 79°W towards the chart's edge.
    expect(clampCamera({ ...capeHorn, scale: 400 }, size, false).lon).toBeGreaterThan(-72)
  })

  it('eases the centre through the morph from a flat chart centred east of the globe\'s limit, so it doesn\'t jump at the end', () => {
    const from = clampCamera({ lat: -40, lon: -70, scale: 400 }, size, false)
    expect(morphCamera(from, size, 0).lon).toBeCloseTo(from.lon, 9)
    expect(morphCamera(from, size, 1).lon).toBeCloseTo(-79, 9)
    let previous = from.lon
    for (let step = 1; step <= 50; step++) {
      const lon = morphCamera(from, size, step / 50).lon
      expect(Math.abs(lon - previous)).toBeLessThan(0.5)
      previous = lon
    }
  })

  it('never lets the camera leave the chart', () => {
    for (const isGlobe of [false, true]) {
      const camera = panBy(clampCamera({ ...offOahu, scale: 40 }, size, isGlobe), size, isGlobe, -1e6, 1e6)
      expect(camera.lat).toBeLessThanOrEqual(CHART_NORTH)
      expect(camera.lat).toBeGreaterThanOrEqual(CHART_SOUTH)
      expect(camera.lon < 0 ? camera.lon + 360 : camera.lon).toBeLessThanOrEqual(CHART_EAST)
    }
  })
})

describe('what is in view', () => {
  const steps = [0, 0.02, 0.1, 0.3, 0.5, 0.7, 0.9, 0.98, 1]

  it('holds all the canvas shows, and little more close in, on both projections and all through the morph', () => {
    for (const place of [...places, { lat: 60, lon: -150 }, { lat: 1.3, lon: 85 }]) for (const scale of [40, 1000, 200_000]) for (const blend of steps) {
      const view: ChartView = { camera: { ...place, scale }, size, blend }
      const { west, east, south, north } = boundsInView(view)
      expect(chartLon(place.lon)).toBeGreaterThan(west)
      expect(chartLon(place.lon)).toBeLessThan(east)
      // Nothing along the box's edges is on the canvas, but where the chart itself ends.
      const inside: string[] = []
      for (let step = 0; step <= 40; step++) {
        const lat = south + ((north - south) * step) / 40
        const lon = west + ((east - west) * step) / 40
        const edges = [...(west > CHART_WEST ? [[west, lat]] : []), ...(east < CHART_EAST ? [[east, lat]] : []), ...(south > CHART_SOUTH ? [[lon, south]] : []), ...(north < CHART_NORTH ? [[lon, north]] : [])] as [number, number][]
        for (const [edgeLon, edgeLat] of edges) {
          const at = project(view, { lat: edgeLat, lon: fromChartLon(edgeLon) })
          if (at && at.x > 1 && at.x < size.width - 1 && at.y > 1 && at.y < size.height - 1) inside.push(`${edgeLon} ${edgeLat} at ${at.x} ${at.y}`)
        }
      }
      expect(inside, `${place.lat} ${place.lon} at ${scale}, blend ${blend}`).toEqual([])
      // Whole, it would be ruled with a close zoom's grid lines by the hundred thousand.
      if (scale >= 1000) expect(east - west, `${place.lat} ${place.lon} at ${scale}, blend ${blend}`).toBeLessThan((10 * size.width) / scale)
    }
  })
})
