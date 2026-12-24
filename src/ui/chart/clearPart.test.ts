import { describe, expect, it } from 'vitest'
import { type Covers, clearPart, inSight, middleOf } from './clearPart.ts'
import { type Camera, cameraPlacing, project } from './projection.ts'

const size = { width: 1394, height: 815 }
const panel = { left: 1002, top: 12, right: 1382, bottom: 500 }
const covers: Covers = { list: 204, panel, foot: [{ left: 216, top: 375, right: 990, bottom: 803 }] }

describe('the part of the chart left clear', () => {
  it('is between the list and the panel, over whatever stands on the foot', () => {
    expect(clearPart(size, { list: 0, foot: [] })).toEqual({ left: 0, top: 56, right: 1394, bottom: 815 })
    expect(clearPart(size, covers)).toEqual({ left: 204, top: 56, right: 1002, bottom: 375 })
  })

  it('lets a panel lie over the place sooner than put it in a slit', () => {
    expect(clearPart({ width: 600, height: 300 }, { list: 204, panel: { left: 208, top: 0, right: 588, bottom: 200 }, foot: [{ left: 0, top: 100, right: 600, bottom: 300 }] })).toEqual({ left: 0, top: 56, right: 600, bottom: 300 })
  })

  it('counts a place as hidden under a panel, a sheet, an alert, the list or the edge', () => {
    expect(inSight({ x: 600, y: 200 }, size, covers)).toBe(true)
    expect(inSight({ x: 1100, y: 200 }, size, covers)).toBe(false)
    expect(inSight({ x: 1100, y: 600 }, size, covers)).toBe(true)
    expect(inSight({ x: 600, y: 600 }, size, covers)).toBe(false)
    expect(inSight({ x: 100, y: 200 }, size, covers)).toBe(false)
    expect(inSight({ x: 700, y: 10 }, size, covers)).toBe(false)
    expect(inSight({ x: 300, y: 200 }, size, { ...covers, alerts: { left: 216, top: 100, right: 556, bottom: 360 } })).toBe(false)
    expect(inSight(undefined, size, covers)).toBe(false)
  })

  it('takes a place asked for to its middle, in both projections', () => {
    const at = middleOf(clearPart(size, covers))
    for (const globe of [true, false]) {
      for (const place of [{ lat: -9, lon: 160 }, { lat: 35, lon: 140 }, { lat: 52, lon: -176 }]) {
        const from: Camera = { lat: 10, lon: 159, scale: 30 }
        const camera = cameraPlacing(from, size, globe, place, at.x, at.y)
        const shown = project({ camera, size, blend: globe ? 1 : 0 }, place)!
        expect(camera.scale).toBeCloseTo(30)
        expect(Math.hypot(shown.x - at.x, shown.y - at.y)).toBeLessThan(3)
      }
    }
  })
})
