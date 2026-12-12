import type { SimTime } from '../core/clock.ts'

/**
 * Hashed numbers and smooth noise for the weather: the same seed and arguments always give the same value, so the
 * weather is a function of the war's seed, the time and the place, and nothing of it is kept in the state.
 */

export function hash(seed: number, x: number, y: number, z: number, field: number): number {
  let h = (seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(field, 1274126177)) >>> 0
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0
  h = (h ^ (h >>> 16)) >>> 0
  return h / 4294967296
}

const ease = (t: number): number => t * t * (3 - 2 * t)

/**
 * A smooth field from 0 to 1 over place and time, in features about `degrees` across that change over about `hours`.
 * `lon` is chart longitude, so the field has no seam at the date line.
 */
export function field(seed: number, id: number, lat: number, lon: number, time: SimTime, degrees: number, hours: number): number {
  const x = lon / degrees
  const y = (lat + 90) / degrees
  const z = time / 3600 / hours
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const z0 = Math.floor(z)
  const fx = ease(x - x0)
  const fy = ease(y - y0)
  const fz = ease(z - z0)
  let value = 0
  for (let dz = 0; dz <= 1; dz++) {
    for (let dy = 0; dy <= 1; dy++) {
      for (let dx = 0; dx <= 1; dx++) {
        const weight = (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz)
        value += weight * hash(seed, x0 + dx, y0 + dy, z0 + dz, id)
      }
    }
  }
  return value
}
