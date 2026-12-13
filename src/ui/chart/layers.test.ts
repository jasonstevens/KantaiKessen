import { geoArea, geoContains } from 'd3-geo'
import { describe, expect, it } from 'vitest'
import type { BaseView, ContactView, SquadronView, TaskForceView } from '../../sim/view.ts'
import type { WeatherChart } from '../../sim/chartView.ts'
import { chartLon } from '../../sim/world/extent.ts'
import { destination, distanceNmi } from '../../sim/world/geometry.ts'
import { FAN_DEGREES, REACH_SHARE, UNREPORTED_KNOTS, clearingGrowth, enemyAirRings, gunRing, lostContactReach, lowVisibility, lowVisibilityText, passageText, polygon, ringPoints, rulerReading, ringStep, rulerStep, selectionRings, wedgePoints, windAt } from './layers.ts'
import { reachInView } from './layerDraw.ts'
import type { Ring } from './layers.ts'

const pearl = { lat: 21.35, lon: -157.95 }
const wake = { lat: 19.28, lon: 166.65 }
const at = (point: [number, number]) => ({ lat: point[1], lon: point[0] })

describe('the chart\'s layers\' geometry', () => {
  it('draws a ring true on the sphere, across the date line', () => {
    const ring = ringPoints({ lat: 28.2, lon: -177.37 }, 850)
    for (const point of ring) expect(distanceNmi({ lat: 28.2, lon: -177.37 }, at(point))).toBeCloseTo(850, -1)
    // Wound as an inside, not the rest of the world.
    expect(geoArea(polygon(ring))).toBeLessThan(Math.PI)
    expect(geoContains(polygon(ring), [chartLon(-177.37), 28.2])).toBe(true)
    expect(geoContains(polygon(ring), [chartLon(170), 28.2])).toBe(true)
  })

  it('draws a wedge between its bearings, closed at its centre, and a whole ring for the same bearing twice', () => {
    const wedge = wedgePoints(pearl, 600, 270, 30)
    expect(at(wedge[0]!)).toEqual(expect.objectContaining({ lat: pearl.lat }))
    expect(wedge.at(-1)).toEqual(wedge[0])
    const arc = wedge.slice(1, -1)
    for (const point of arc) expect(distanceNmi(pearl, at(point))).toBeCloseTo(600, 0)
    expect(distanceNmi(at(arc[0]!), destination(pearl, 270, 600))).toBeLessThan(1)
    expect(distanceNmi(at(arc.at(-1)!), destination(pearl, 30, 600))).toBeLessThan(1)
    expect(geoArea(polygon(wedge))).toBeLessThan(Math.PI)
    expect(wedgePoints(pearl, 600, 90, 90)).toEqual(ringPoints(pearl, 600))
  })

  it('reads a ruler from Pearl Harbor to Wake', () => {
    const reading = rulerReading(pearl, wake, 15)
    expect(reading.text).toBe('1,992 nmi · 273° · 5 d 13 hr at 15 knots')
    expect(reading.step).toBe(500)
    expect(reading.marks.map(mark => mark.nmi)).toEqual([500, 1000, 1500])
    for (const mark of reading.marks) expect(distanceNmi(pearl, mark.position)).toBeCloseTo(mark.nmi, 3)
    expect(distanceNmi(pearl, reading.middle)).toBeCloseTo(reading.nmi / 2, 3)
    expect(rulerReading(pearl, destination(pearl, 5, 4.3), 20).text).toBe('4.3 nmi · 005° · 13 min at 20 knots')
  })

  it('marks a ruler at a round distance, two to eight times', () => {
    for (const nmi of [3, 17, 95, 240, 1992, 6000]) {
      const step = rulerStep(nmi)
      expect(String(step)).toMatch(/^[125]0*$|^0\.[0-9]*[125]$/)
      expect(nmi / step).toBeLessThanOrEqual(8)
      expect(nmi / step).toBeGreaterThan(1)
    }
    expect(passageText(0.5)).toBe('30 min')
    expect(passageText(7.2)).toBe('7 hr')
    expect(passageText(133)).toBe('5 d 13 hr')
  })

  it('grows a lost contact\'s reach with the time since she was seen: a fan with a course, a circle without', () => {
    const seen = { id: 1, position: pearl, lastSeen: 0, held: false } as unknown as ContactView
    expect(lostContactReach({ ...seen, held: true }, 3600)).toBeUndefined()
    const circle = lostContactReach(seen, 3 * 3600)!
    expect(circle).toEqual({ reachNmi: 3 * UNREPORTED_KNOTS })
    const steaming = { ...seen, heading: 90, speedKnots: 15 }
    const fan = lostContactReach(steaming, 4 * 3600)!
    expect(fan.reachNmi).toBeCloseTo(4 * 15 * REACH_SHARE)
    expect(fan.course).toBe(90)
    expect(distanceNmi(pearl, fan.ahead!)).toBeCloseTo(60, 3)
    expect(lostContactReach(steaming, 8 * 3600)!.reachNmi).toBeGreaterThan(fan.reachNmi)
    expect(FAN_DEGREES).toBe(45)
  })

  it('rings a selected force\'s strike radius and radar, leaving out what it hasn\'t', () => {
    const taskForce = { id: 8, position: pearl, radarNmi: 14 } as unknown as TaskForceView
    const squadron = (role: string, radiusNmi: number, strikes: boolean, strength = 18): SquadronView => ({ taskForceId: 8, home: { shipId: 's' }, role, radiusNmi, strikes, strength }) as unknown as SquadronView
    const rings = selectionRings({ taskForce }, [squadron('fighter', 175, false), squadron('diveBomber', 250, true), squadron('torpedoBomber', 200, true), squadron('levelBomber', 900, true, 0)])
    expect(rings.map(ring => ring.label)).toEqual(['Strike radius 250 nmi', 'Radar 14 nmi'])
    expect(selectionRings({ taskForce: { ...taskForce, radarNmi: 0 } }, [])).toEqual([])
    const base = { id: 'midway', position: pearl, radarNmi: 0 } as unknown as BaseView
    const fighters = { home: { baseId: 'midway' }, role: 'fighter', radiusNmi: 150, strikes: false, strength: 12 } as unknown as SquadronView
    expect(selectionRings({ base }, [fighters]).map(ring => ring.label)).toEqual(['Fighter radius 150 nmi'])
  })

  it('rings the main guns of the selected ship, or the force\'s longest-reaching', () => {
    const ships = [{ id: 'a', gunRangeNmi: 9.4, battle: { position: wake } }, { id: 'b', gunRangeNmi: 16.2 }]
    const taskForce = { position: pearl, ships } as unknown as TaskForceView
    expect(gunRing(taskForce, undefined)).toEqual({ centre: pearl, nmi: 16.2, kind: 'guns', label: 'Main guns 16 nmi' })
    expect(gunRing(taskForce, 'a')).toEqual({ centre: wake, nmi: 9.4, kind: 'guns', label: 'Main guns 9.4 nmi' })
    expect(gunRing({ ...taskForce, ships: [{ id: 'c', gunRangeNmi: 0 }] } as unknown as TaskForceView, undefined)).toBeUndefined()
    expect(gunRing(undefined, 'a')).toBeUndefined()
  })

  it('rings only the airfields the view names, at the reckoned reach', () => {
    const bases = [{ id: 'truk', name: 'Truk', position: wake }, { id: 'pearlHarbor', name: 'Pearl Harbor', position: pearl }] as unknown as BaseView[]
    expect(enemyAirRings(bases, { radiusNmi: 850, baseIds: ['truk'] })).toEqual([{ centre: wake, nmi: 850, kind: 'enemyAir', label: 'Truk bombers 850 nmi' }])
    expect(enemyAirRings(bases, undefined)).toEqual([])
  })

  it('finds areas of rain and fog, the largest first, and the wind at a place', () => {
    const cols = 6
    const rows = 4
    const grid = () => new Uint8Array(cols * rows)
    const weather: WeatherChart = { time: 0, west: 150, north: 30, step: 1, cols, rows, cloud: grid(), visibility: grid().fill(255), wet: grid(), windKnots: grid().fill(12), windFrom: grid().fill(45), kind: grid(), storms: [], open: grid(), fronts: [] }
    for (const index of [0, 1, 6, 7, 12]) { weather.wet[index] = 1; weather.visibility[index] = 30 }
    weather.visibility[7] = 22
    for (const index of [10, 11]) { weather.wet[index] = 2; weather.visibility[index] = 4 }
    const areas = lowVisibility(weather)
    expect(areas.map(area => area.cells)).toEqual([5, 2])
    expect(areas.map(lowVisibilityText)).toEqual(['Rain · visibility 2 nmi', 'Fog · visibility 0.4 nmi'])
    expect(windAt(weather, { lat: 29, lon: 152 })).toEqual({ knots: 12, from: 90 })
    expect(windAt(weather, { lat: 0, lon: 152 })).toBeUndefined()
  })
})

describe('the enemy\'s airfields\' reach', () => {
  const size = { width: 1440, height: 856 }
  const ring = (lat: number, lon: number): Ring => ({ centre: { lat, lon }, nmi: 850, kind: 'enemyAir', label: '' })

  it('is drawn with fewer points the smaller it is on the canvas, and never fewer than it was', () => {
    expect(ringStep(100)).toBeGreaterThan(ringStep(1000))
    expect(ringStep(1e7)).toBe(2)
    expect(ringStep(1)).toBeLessThanOrEqual(10)
  })

  it('leaves out close in on the globe the rings wholly beyond the view, and fills the view inside one', () => {
    const view = { camera: { lat: 10, lon: 140, scale: 1200 }, size, blend: 1 }
    const near = ring(12, 141)
    const edge = ring(10, 140 + 850 / 60)
    const far = ring(40, 170)
    expect(reachInView(view, [edge, far], 0.15)).toEqual({ shown: [edge], covered: false })
    expect(reachInView(view, [edge, near, far], 0.15).covered).toBe(true)
    // Far out, and flat, every ring is drawn.
    expect(reachInView({ ...view, camera: { ...view.camera, scale: 9 } }, [far], 20).shown).toEqual([far])
    expect(reachInView({ ...view, blend: 0 }, [far], 0.15).shown).toEqual([far])
  })
})

describe('the cloud\'s clearing round the pointer', () => {
  it('is the size set with the whole globe in view, and grows smoothly with the zoom to twice it close in', () => {
    expect(clearingGrowth(5)).toBe(1)
    expect(clearingGrowth(10)).toBe(1)
    expect(clearingGrowth(100)).toBeCloseTo(1.5)
    expect(clearingGrowth(1000)).toBe(2)
    expect(clearingGrowth(200000)).toBe(2)
    for (let scale = 10; scale < 1000; scale *= 1.1) expect(clearingGrowth(scale * 1.1)).toBeGreaterThan(clearingGrowth(scale))
  })
})
