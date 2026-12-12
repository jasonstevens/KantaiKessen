import { describe, expect, it } from 'vitest'
import { airReach, starsIn } from './space.ts'

describe('what lies behind the globe', () => {
  it('scatters the same stars every time', () => {
    expect(starsIn(1394, 815)).toEqual(starsIn(1394, 815))
  })

  it.each([[1394, 815], [1874, 995], [333, 211]])('keeps every star wholly inside a canvas of %i by %i', (width, height) => {
    for (const star of starsIn(width, height)) {
      expect(star.x - star.radius).toBeGreaterThanOrEqual(0)
      expect(star.y - star.radius).toBeGreaterThanOrEqual(0)
      expect(star.x + star.radius).toBeLessThanOrEqual(width)
      expect(star.y + star.radius).toBeLessThanOrEqual(height)
    }
  })

  it('is as sparse and dim as the mockup: about 520 stars on a 1394 by 815 chart, most small and faint', () => {
    const stars = starsIn(1394, 815)
    expect(stars.length).toBeGreaterThan(420)
    expect(stars.length).toBeLessThan(620)
    for (const star of stars) {
      expect(star.alpha).toBeGreaterThanOrEqual(0.1)
      expect(star.alpha).toBeLessThanOrEqual(0.72)
      expect(star.radius).toBeLessThanOrEqual(1.3)
    }
    const faint = stars.filter(star => star.alpha < 0.3).length
    expect(faint / stars.length).toBeGreaterThan(0.7)
  })

  it('keeps the stars where they were when the window grows', () => {
    const small = starsIn(900, 600)
    const large = starsIn(1800, 1100)
    const kept = large.filter(star => star.x + star.radius <= 900 && star.y + star.radius <= 600)
    const order = (a: { x: number; y: number }, b: { x: number; y: number }) => a.x - b.x || a.y - b.y
    expect(kept.toSorted(order)).toEqual(small.toSorted(order))
  })

  it('draws the line of air about 20 pixels deep zoomed right out, growing more slowly than the globe', () => {
    expect(airReach(407.5)).toBeCloseTo(22.5, 6)
    expect(airReach(407.5 * 4)).toBeCloseTo(45, 6)
  })
})
