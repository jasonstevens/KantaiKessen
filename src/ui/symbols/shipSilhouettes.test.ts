import { describe, expect, it } from 'vitest'
import { SHIP_TYPES } from '../../sim/data/schema.ts'
import { ICON_SILHOUETTES, SILHOUETTES } from './shipSilhouettes.ts'

describe('ship type silhouettes', () => {
  it('has one for every ship type, and each ship drawn on an icon: a closed path inside its box, long and low as a ship is', () => {
    for (const { path, width, height, ship } of [...SHIP_TYPES.map(type => SILHOUETTES[type]), ...Object.values(ICON_SILHOUETTES)]) {
      expect(ship).not.toBe('')
      expect(path.startsWith('M')).toBe(true)
      expect(path.endsWith('Z')).toBe(true)
      expect(width / height).toBeGreaterThan(3)
      const points = [...path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(match => [Number(match[1]), Number(match[2])] as const)
      expect(points.length).toBeGreaterThan(50)
      for (const [x, y] of points) {
        expect(x).toBeGreaterThanOrEqual(0)
        expect(x).toBeLessThanOrEqual(width)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThanOrEqual(height)
      }
      // It reaches both ends of its box and stands on its waterline.
      expect(Math.min(...points.map(point => point[0]))).toBeLessThan(0.5)
      expect(Math.max(...points.map(point => point[0]))).toBeGreaterThan(width - 0.5)
      expect(Math.max(...points.map(point => point[1]))).toBeGreaterThan(height - 0.5)
    }
  })
})
