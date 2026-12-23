import { describe, expect, it } from 'vitest'
import type { Position } from './geometry.ts'
import { nearbyOf } from './nearby.ts'

describe('what could be near a place', () => {
  // A scatter over the whole globe, the same each time.
  const things = Array.from({ length: 3000 }, (_, index): { id: number; position: Position } => ({ id: index, position: { lat: ((index * 37.77) % 178) - 89, lon: ((index * 101.31) % 360) - 180 } }))
  const apart = (a: number, b: number): number => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))

  it('leaves out nothing within the degrees asked for, across the date line too, and keeps the order', () => {
    const near = nearbyOf(things, 2.5, () => 5)
    for (const at of things) {
      const found = near(at.position)
      const within = things.filter(each => Math.abs(each.position.lat - at.position.lat) <= 2.5 && apart(each.position.lon, at.position.lon) <= 5)
      expect(within.every(each => found.includes(each))).toBe(true)
      expect(found.every((each, index) => index === 0 || each.id > (found[index - 1] as { id: number }).id)).toBe(true)
    }
  })

  it('leaves out most of what is far off', () => {
    const near = nearbyOf(things, 2.5, () => 5)
    expect(near({ lat: 10, lon: 179.9 }).length).toBeLessThan(things.length / 20)
  })
})
