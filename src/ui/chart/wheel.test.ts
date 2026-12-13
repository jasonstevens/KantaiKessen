import { describe, expect, it } from 'vitest'
import { GESTURE_GAP_MS, guessDevice, type WheelReading, wheelKind, zoomFactor } from './wheel.ts'

const event = (reading: Partial<WheelReading>): WheelReading => ({ deltaX: 0, deltaY: 0, deltaMode: 0, ctrlKey: false, timeStamp: 1000, ...reading })

describe('a wheel event over the chart', () => {
  it('is a pinch with Control held, as browsers send a trackpad pinch', () => {
    expect(wheelKind(event({ deltaY: 2.5, ctrlKey: true }), undefined)).toBe('pinch')
    expect(wheelKind(event({ deltaY: 2.5, ctrlKey: true }), { kind: 'pan', at: 990 })).toBe('pinch')
  })

  it('is a swipe when a trackpad sent it', () => {
    // Chrome and Safari: the old delta is three times the new, reversed.
    expect(guessDevice(event({ deltaY: 7, wheelDeltaY: -21 }))).toBe('pan')
    // Sideways.
    expect(guessDevice(event({ deltaX: 3, deltaY: 0 }))).toBe('pan')
    // Firefox, without the old delta: small whole pixels.
    expect(guessDevice(event({ deltaY: -6 }))).toBe('pan')
  })

  it('is a wheel when a mouse sent it', () => {
    // Chrome on a Mac: a notch is 120 in the old delta and a fraction in the new.
    expect(guessDevice(event({ deltaY: 4.000244140625, wheelDeltaY: -120 }))).toBe('wheel')
    // Chrome on Windows.
    expect(guessDevice(event({ deltaY: 100, wheelDeltaY: -120 }))).toBe('wheel')
    // Firefox counts lines.
    expect(guessDevice(event({ deltaY: 3, deltaMode: 1 }))).toBe('wheel')
    // Firefox in pixels: a large step.
    expect(guessDevice(event({ deltaY: 102 }))).toBe('wheel')
  })

  it('keeps the kind its gesture began as, a swipe through its momentum', () => {
    const swipe = { kind: 'pan' as const, at: 1000 }
    expect(wheelKind(event({ deltaY: 120, timeStamp: 1000 + GESTURE_GAP_MS - 1 }), swipe)).toBe('pan')
    expect(wheelKind(event({ deltaY: 120, timeStamp: 1000 + GESTURE_GAP_MS + 1 }), swipe)).toBe('wheel')
    expect(wheelKind(event({ deltaY: 2, timeStamp: 1010 }), { kind: 'wheel', at: 1000 })).toBe('wheel')
  })

  it("doesn't carry a pinch into the swipe after it", () => {
    expect(wheelKind(event({ deltaY: 5, wheelDeltaY: -15, timeStamp: 1010 }), { kind: 'pinch', at: 1000 })).toBe('pan')
  })

  it('zooms in for an upward pinch or wheel, a pinch more for each pixel', () => {
    expect(zoomFactor('wheel', -100, 0)).toBeGreaterThan(1)
    expect(zoomFactor('pinch', 10, 0)).toBeLessThan(1)
    expect(zoomFactor('pinch', -10, 0)).toBeGreaterThan(zoomFactor('wheel', -10, 0))
    expect(zoomFactor('wheel', -3, 1)).toBeCloseTo(zoomFactor('wheel', -48, 0))
  })
})
