/**
 * What a wheel event over the chart means. A trackpad's two-finger swipe pans the chart and its pinch zooms; a mouse
 * wheel zooms (the user's call, 13 December 2026: "switch to pinch-to-zoom and swipe-to-pan", the trackpad told from
 * the wheel by a guess). Browsers don't say which device sent a wheel event, so the guess is read from the event.
 */

/** A pinch (or a wheel with Control held), a swipe to pan, or a mouse wheel's notch. */
export type WheelKind = 'pinch' | 'pan' | 'wheel'

/** The parts of a wheel event the guess reads; `wheelDeltaY` is the old, unstandard delta Chrome and Safari still give. */
export interface WheelReading {
  deltaX: number
  deltaY: number
  deltaMode: number
  ctrlKey: boolean
  wheelDeltaY?: number | undefined
  timeStamp: number
}

/** Events closer together than this are one gesture, a swipe's momentum included, and keep the kind it began as. */
export const GESTURE_GAP_MS = 150

export interface WheelGesture {
  kind: WheelKind
  at: number
}

/**
 * The kind of a wheel event, given the gesture before it. A pinch is always a pinch, since browsers mark a trackpad's
 * pinch as a wheel with Control held. Otherwise a gesture keeps the kind it began as, so a swipe's momentum isn't read
 * as a wheel as it slows, nor a fast wheel as a swipe.
 */
export function wheelKind(event: WheelReading, before: WheelGesture | undefined): WheelKind {
  if (event.ctrlKey) return 'pinch'
  if (before && before.kind !== 'pinch' && event.timeStamp - before.at < GESTURE_GAP_MS) return before.kind
  return guessDevice(event)
}

/** A trackpad's swipe or a mouse wheel's notch, from one event alone. */
export function guessDevice(event: WheelReading): 'pan' | 'wheel' {
  // Lines or pages: a mouse wheel (Firefox's, with a notched wheel).
  if (event.deltaMode !== 0) return 'wheel'
  // Sideways: a trackpad (a mouse wheel goes sideways only with Shift held, and panning is right for that too).
  if (event.deltaX !== 0) return 'pan'
  // Chrome and Safari give a trackpad's old delta as exactly three times the new one, reversed; a wheel's notch is 120.
  if (event.wheelDeltaY !== undefined && event.wheelDeltaY !== 0) return event.wheelDeltaY === -3 * event.deltaY ? 'pan' : 'wheel'
  // Without it: a trackpad moves in small whole pixels, a wheel in larger steps or fractions (Chrome's 4.000244 on a Mac).
  return Number.isInteger(event.deltaY) && Math.abs(event.deltaY) < 50 ? 'pan' : 'wheel'
}

/** How much a pinch's wheel delta zooms: its deltas are small, so it zooms more for each than a wheel does. */
export const PINCH_ZOOM_RATE = 0.01
/** How much a wheel's delta zooms. */
export const WHEEL_ZOOM_RATE = 0.0015

/** The factor a pinch or a wheel zooms the chart by. */
export function zoomFactor(kind: 'pinch' | 'wheel', deltaY: number, deltaMode: number): number {
  // A line is about 16 pixels, a page about 800.
  const pixels = deltaY * (deltaMode === 1 ? 16 : deltaMode === 2 ? 800 : 1)
  return Math.exp(-pixels * (kind === 'pinch' ? PINCH_ZOOM_RATE : WHEEL_ZOOM_RATE))
}
