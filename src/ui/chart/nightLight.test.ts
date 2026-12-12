import { describe, expect, it } from 'vitest'
import { bearingDegrees, destination, distanceNmi } from '../../sim/world/geometry.ts'
import { beamCorners, shellProgress, starShellBrightness } from './nightLight.ts'

const SAVO = { lat: -9.2, lon: 159.8 }

describe('the night drawn close in', () => {
  it('draws a shell only while it is in flight, from where it was fired to where it falls', () => {
    const shell = { firedAt: 100, landsAt: 120 }
    expect(shellProgress(shell, 99)).toBeUndefined()
    expect(shellProgress(shell, 100)).toBe(0)
    expect(shellProgress(shell, 110)).toBeCloseTo(0.5)
    expect(shellProgress(shell, 120)).toBe(1)
    expect(shellProgress(shell, 121)).toBeUndefined()
  })

  it('dims a star shell only over the last of its burning', () => {
    expect(starShellBrightness({ left: 1 })).toBe(1)
    expect(starShellBrightness({ left: 0.2 })).toBe(1)
    expect(starShellBrightness({ left: 0.1 })).toBeCloseTo(0.5)
    expect(starShellBrightness({ left: 0 })).toBe(0)
  })

  it('throws a searchlight\'s beam from its lamp, widening evenly either side of the line to its target', () => {
    const to = destination(SAVO, 40, 3)
    const [lamp, left, right] = beamCorners({ from: SAVO, to })
    expect(lamp).toEqual(SAVO)
    expect(distanceNmi(left, to)).toBeCloseTo(distanceNmi(right, to), 3)
    expect(distanceNmi(left, right)).toBeGreaterThan(0)
    expect(distanceNmi(left, right)).toBeLessThan(distanceNmi(SAVO, to) / 4)
    // Either edge lies a little off the line to the target, one to each side.
    const offLine = (corner: typeof left): number => ((bearingDegrees(SAVO, corner) - 40 + 540) % 360) - 180
    expect(offLine(left)).toBeGreaterThan(0)
    expect(offLine(right)).toBeLessThan(0)
  })
})
