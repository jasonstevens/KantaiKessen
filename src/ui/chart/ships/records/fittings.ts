import type { Part, Point } from '../record.ts'

/** Small things many ships carry, each drawn the same way in every record that has one. */

/**
 * A boat stowed fore and aft, from x to x with its bow forward (`bow` 1) or aft (-1), its middle `y` from the centre
 * line and `width` across. A cutter or launch has a transom; a merchant ship's lifeboat is sharp at both ends.
 */
export function boat(x0: number, x1: number, y: number, width: number, z0: number, z: number, { bow = 1, sharp = false, mirror = false }: { bow?: 1 | -1; sharp?: boolean; mirror?: boolean } = {}): Part {
  const steps = 24
  const side: Point[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    // Full from a third of her length to a half, rounded in to the bow; the transom two thirds of her breadth.
    const fore = t > 0.42 ? Math.max(0, 1 - ((t - 0.42) / 0.58) ** 2.1) ** 0.72 : 1
    const aft = t < 0.42 ? (sharp ? Math.max(0, 1 - ((0.42 - t) / 0.42) ** 2.1) ** 0.72 : 1 - 0.34 * ((0.42 - t) / 0.42) ** 2) : 1
    const x = bow === 1 ? x0 + t * (x1 - x0) : x1 - t * (x1 - x0)
    side.push([x, (width / 2) * fore * aft])
  }
  const poly: Point[] = [...side.map(([x, h]): Point => [x, y - h]), ...side.reverse().map(([x, h]): Point => [x, y + h])]
  return { kind: 'block', poly, z0, z, colour: 'boat', ...(mirror ? { mirror } : {}) }
}

/** A light mount trained out on the beam, `side` 1 to starboard and -1 to port, with its barrels `apart` along her. */
export function mountAbeam(x: number, y: number, side: 1 | -1, barrels: 1 | 2 | 3, z: number, { length = 1.7, deep = 1.3, body = 1.35, apart = 0.4 }: { length?: number; deep?: number; body?: number; apart?: number } = {}): Part {
  const far = y + side * deep
  const at = barrels === 1 ? [0] : barrels === 2 ? [-apart / 2, apart / 2] : [-apart, 0, apart]
  return { kind: 'mount', rect: [x - length / 2, x + length / 2, Math.min(y, far), Math.max(y, far)], dir: side > 0 ? 90 : -90, barrels: at.map((d): Point => [x + d, far]), length: body, z }
}
