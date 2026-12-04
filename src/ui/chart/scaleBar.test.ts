import { describe, expect, it } from 'vitest'
import { MAX_SCALE } from './projection.ts'
import { formatZoom, scaleBar } from './scaleBar.ts'

describe('the scale bar', () => {
  it('shows a round length of arc and its distance over the ground', () => {
    expect(scaleBar(7, 160)).toMatchObject({ arc: '20°', distance: '2,222 km', nauticalMiles: '1,200 nmi', pixels: 140 })
    expect(scaleBar(8000, 160)).toMatchObject({ arc: '1′', nauticalMiles: '1 nmi', distance: '1.9 km' })
    expect(scaleBar(20000, 160)).toMatchObject({ arc: '20″', nauticalMiles: '0.33 nmi', distance: '620 m' })
    expect(scaleBar(100, 160)).toMatchObject({ arc: '1°', distance: '111 km' })
    expect(scaleBar(400, 160)).toMatchObject({ arc: '20′', distance: '37 km' })
    expect(scaleBar(4000, 160)).toMatchObject({ arc: '2′', distance: '3.7 km' })
    expect(scaleBar(400000, 160)).toMatchObject({ arc: '1″', distance: '30 m' })
  })

  it('marks a kilometre where the bar is a few kilometres long', () => {
    const full = scaleBar(4000, 160)
    expect(full).toMatchObject({ arc: '2′', distance: '3.7 km' })
    expect(full.kilometrePixels).toBeCloseTo(full.pixels / 3.704, 5)
    // Further out a kilometre is too short to mark; closer in the bar is under two.
    expect(scaleBar(400, 160).kilometrePixels).toBeUndefined()
    expect(scaleBar(8000, 160).kilometrePixels).toBeGreaterThan(24)
    expect(scaleBar(20000, 160).kilometrePixels).toBeUndefined()
    for (let scale = 5; scale <= MAX_SCALE * 100; scale *= 1.07) {
      const bar = scaleBar(scale, 160)
      if (bar.kilometrePixels !== undefined) expect(bar.kilometrePixels).toBeLessThan(bar.pixels)
    }
  })

  it('is never wider than its room, and never tiny, at any zoom the chart allows', () => {
    for (let scale = 5; scale <= MAX_SCALE; scale *= 1.07) {
      const bar = scaleBar(scale, 160)
      expect(bar.pixels).toBeLessThanOrEqual(160)
      expect(bar.pixels).toBeGreaterThan(50)
    }
  })
})

describe('the zoom number', () => {
  it('gives pixels to a degree to three figures', () => {
    expect(formatZoom(7.1234)).toBe('7.12')
    expect(formatZoom(1500)).toBe('1,500')
    expect(formatZoom(18764.2)).toBe('18,800')
    expect(formatZoom(MAX_SCALE)).toBe('200,000')
  })
})
