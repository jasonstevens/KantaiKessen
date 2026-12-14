import { describe, expect, it } from 'vitest'
import { type Position, bearingDegrees, destination, distanceNmi } from '../../sim/world/geometry.ts'
import { BLEND_MS, type Mover, THEATRE_TICK_SECONDS, type Track, carry, drawnAt, easing, fade, gameTime, retrack } from './glide.ts'

const AT: Position = { lat: 20, lon: 160 }
const T0 = 1_000_000
/** Land north of 25°N, for the tests: a line is clear while it stays south of it. */
const clear = (from: Position, to: Position): boolean => from.lat < 25 && to.lat < 25

const steaming = (position: Position, overrides: Partial<Mover> = {}): Mover => ({ position, motion: { heading: 90, knots: 30 }, tickSeconds: THEATRE_TICK_SECONDS, ...overrides })

describe('the clock between views', () => {
  it('runs at the clock\'s rate from when the view arrived, and stands while paused', () => {
    expect(gameTime({ time: T0, at: 5000, rate: 60 }, 5500)).toBe(T0 + 30)
    expect(gameTime({ time: T0, at: 5000, rate: 0 }, 9000)).toBe(T0)
    expect(gameTime({ time: T0, at: 5000, rate: 60 }, 4000)).toBe(T0)
  })
})

describe('carrying a thing on', () => {
  const track = (mover: Mover): Track => retrack(undefined, mover, T0, 0, undefined, clear)

  it('moves one under way along its course at its speed, no further than one step', () => {
    const moving = track(steaming(AT))
    for (const seconds of [0, 20, 60, 600]) {
      const at = carry(moving, T0 + seconds)
      expect(distanceNmi(AT, at)).toBeCloseTo((30 * Math.min(seconds, THEATRE_TICK_SECONDS)) / 3600, 6)
      if (seconds > 0) expect(bearingDegrees(AT, at)).toBeCloseTo(90, 3)
    }
  })

  it('never moves one that is stopped, in port or on deck', () => {
    const stopped = track({ position: AT, motion: undefined, tickSeconds: THEATRE_TICK_SECONDS })
    expect(carry(stopped, T0 + 30)).toBe(AT)
    expect(carry(track(steaming(AT, { motion: { heading: 90, knots: 0 } })), T0 + 30)).toBe(AT)
  })

  it('turns at a waypoint and stops at the last, as the war moves a task force', () => {
    const corner = destination(AT, 90, 0.2)
    const end = destination(corner, 0, 0.1)
    const moving = track(steaming(AT, { motion: { heading: 90, knots: 30, route: [corner, end] } }))
    // Twenty-four seconds at 30 knots is 0.2 miles: at the corner.
    expect(distanceNmi(carry(moving, T0 + 24), corner)).toBeLessThan(1e-6)
    expect(distanceNmi(carry(moving, T0 + 30), destination(corner, 0, 0.05))).toBeLessThan(1e-4)
    expect(distanceNmi(carry(moving, T0 + 60), end)).toBeLessThan(1e-6)
  })

  it('carries one across the date line with no jump', () => {
    const east = { lat: 0, lon: 179.995 }
    const moving = track(steaming(east))
    const at = carry(moving, T0 + 60)
    expect(at.lon).toBeLessThan(-179.99)
    expect(distanceNmi(east, at)).toBeCloseTo(0.5, 6)
  })

  it('holds one where its view put it if carrying on would take it over land, but not an aircraft', () => {
    const shore = { lat: 24.995, lon: 160 }
    expect(carry(track(steaming(shore, { motion: { heading: 0, knots: 30 } })), T0 + 60)).toBe(shore)
    expect(carry(track(steaming(shore, { motion: { heading: 0, knots: 30 }, overLand: true })), T0 + 60)).not.toBe(shore)
  })

  it('holds one that would be carried off the chart', () => {
    const edge = { lat: -59.999, lon: 160 }
    expect(carry(track(steaming(edge, { motion: { heading: 180, knots: 30 } })), T0 + 60)).toBe(edge)
  })
})

describe('a new view', () => {
  /** The track at a view, then where it was drawn when the next view came this many seconds of the war later. */
  const before = (mover: Mover, seconds: number): { last: Track; drawn: Position } => {
    const last = retrack(undefined, mover, T0, 0, undefined, clear)
    return { last, drawn: drawnAt(last, T0 + seconds, seconds * 1000) }
  }

  it('changes nothing drawn where the thing went on as it was carried', () => {
    const { last, drawn } = before(steaming(AT), 60)
    const next = retrack(last, steaming(destination(AT, 90, 0.5)), T0 + 60, 60_000, drawn, clear)
    expect(next.error).toBeUndefined()
  })

  it('eases a small difference out, from what was drawn to where the view puts it', () => {
    const { last, drawn } = before(steaming(AT), 60)
    // It turned during the step: half a mile north-east of where it began, not due east.
    const truth = destination(AT, 45, 0.5)
    const next = retrack(last, steaming(truth, { motion: { heading: 45, knots: 30 } }), T0 + 60, 60_000, drawn, clear)
    expect(next.error).toBeDefined()
    expect(distanceNmi(drawnAt(next, T0 + 60, 60_000), drawn)).toBeLessThan(1e-6)
    const halfway = drawnAt(next, T0 + 60, 60_000 + BLEND_MS / 2)
    expect(distanceNmi(halfway, carry(next, T0 + 60))).toBeGreaterThan(0)
    expect(distanceNmi(drawnAt(next, T0 + 60, 60_000 + BLEND_MS), truth)).toBeLessThan(1e-9)
    expect(easing(next, 60_000 + BLEND_MS / 2)).toBe(true)
    expect(easing(next, 60_000 + BLEND_MS)).toBe(false)
  })

  it('puts it there at once where the jump is more than a step\'s worth', () => {
    const { last, drawn } = before(steaming(AT), 60)
    const next = retrack(last, steaming(destination(AT, 90, 5)), T0 + 60, 60_000, drawn, clear)
    expect(next.error).toBeUndefined()
    expect(drawnAt(next, T0 + 60, 60_000)).toBe(next.position)
  })

  it('puts it there at once where it is new, or the war\'s time went back (a save loaded)', () => {
    expect(retrack(undefined, steaming(AT), T0, 0, undefined, clear).error).toBeUndefined()
    const { last, drawn } = before(steaming(AT), 30)
    expect(retrack(last, steaming(destination(AT, 0, 0.1)), T0 - 600, 1000, drawn, clear).error).toBeUndefined()
  })

  it('puts it there at once where easing onto it would cross land', () => {
    const shore = { lat: 24.9999, lon: 160 }
    const last = retrack(undefined, steaming(shore, { motion: { heading: 90, knots: 30 } }), T0, 0, undefined, clear)
    const drawn = { lat: 25.001, lon: 160 }
    expect(retrack(last, steaming(shore, { motion: { heading: 90, knots: 30 } }), T0 + 1, 1000, drawn, clear).error).toBeUndefined()
  })

  it('eases across the date line as anywhere else', () => {
    const east = { lat: 0, lon: 179.999 }
    const { last, drawn } = before(steaming(east), 60)
    const truth = destination(east, 80, 0.5)
    const next = retrack(last, steaming(truth, { motion: { heading: 80, knots: 30 } }), T0 + 60, 60_000, drawn, clear)
    expect(next.error).toBeDefined()
    expect(next.error!.nmi).toBeLessThan(0.1)
  })

  it('carries on from when a position was new, where the war moved it less often than the views came', () => {
    const last = retrack(undefined, steaming(AT), T0, 0, undefined, clear)
    // A view a second on, the war having moved it only once a minute: it is where it was.
    const next = retrack(last, steaming(AT), T0 + 1, 1000, drawnAt(last, T0 + 1, 1000), clear)
    expect(next.since).toBe(T0)
    expect(next.error).toBeUndefined()
    expect(distanceNmi(carry(next, T0 + 30), carry(last, T0 + 30))).toBe(0)
  })

  it('starts carrying one just got under way from the view it starts in', () => {
    const last = retrack(undefined, { position: AT, motion: undefined, tickSeconds: THEATRE_TICK_SECONDS }, T0, 0, undefined, clear)
    const next = retrack(last, steaming(AT), T0 + 600, 1000, AT, clear)
    expect(next.since).toBe(T0 + 600)
  })

  it('eases back to the view\'s place when the clock stops', () => {
    const { last, drawn } = before(steaming(AT), 30)
    const next = retrack(last, steaming(AT), T0, 30_000, drawn, clear)
    expect(next.error).toBeDefined()
    expect(distanceNmi(drawnAt(next, T0, 30_000 + BLEND_MS), AT)).toBeLessThan(1e-9)
  })

  it('takes the course and speed of a thing whose view hasn\'t them from where the views put it', () => {
    const observed = { position: AT, motion: undefined, tickSeconds: THEATRE_TICK_SECONDS, observed: true }
    const last = retrack(undefined, observed, T0, 0, undefined, clear)
    const on = destination(AT, 120, 0.2)
    const next = retrack(last, { ...observed, position: on }, T0 + 60, 1000, AT, clear)
    expect(next.motion?.heading).toBeCloseTo(120, 3)
    expect(next.motion?.knots).toBeCloseTo(12, 3)
    // Not from views far apart, where it may have done anything between.
    expect(retrack(last, { ...observed, position: on }, T0 + 3600, 1000, AT, clear).motion).toBeUndefined()
  })
})

describe('easing', () => {
  it('runs from all of the difference to none over its time', () => {
    expect(fade(0)).toBe(1)
    expect(fade(BLEND_MS / 2)).toBeCloseTo(0.5, 6)
    expect(fade(BLEND_MS)).toBe(0)
  })
})
