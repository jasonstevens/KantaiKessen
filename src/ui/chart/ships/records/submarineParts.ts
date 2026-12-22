import type { Part, Point } from '../record.ts'

/**
 * The parts every submarine traced from her own booklet of plans is drawn with, each placed as her plan draws it, in
 * hundredths of her length: the casing over her pressure hull, the slatted walking deck on it, her deck gun, light
 * guns, hatches and periscopes. Sizes given in feet are the things' own.
 */

/** The casing (steel, its side faired into the hull) and the wooden walking deck laid on it, in one piece or stepping up towards the bow. */
export function casing({ edge, planks, z, bow }: { edge: Point[]; planks: Point[]; z: number; bow?: { from: number; z: number } }): Part[] {
  const cut = (points: Point[], from: number): Point[] => {
    const i = points.findIndex(([x]) => x > from)
    if (i <= 0) return points
    const [x0, y0] = points[i - 1]!
    const [x1, y1] = points[i]!
    return [[from, 0], [from, y0 + ((y1 - y0) * (from - x0)) / (x1 - x0)], ...points.slice(i)]
  }
  const parts: Part[] = [
    { kind: 'deck', id: 'casing', surface: 'steel', z0: 3, z, half: edge },
    { kind: 'deck', id: 'deck', surface: 'planking', z0: z - 0.4, z: z + 0.3, half: planks },
  ]
  if (bow) {
    parts.push(
      { kind: 'deck', id: 'bowCasing', surface: 'steel', z0: 3, z: bow.z, half: cut(edge, bow.from) },
      { kind: 'deck', id: 'bowDeck', surface: 'planking', z0: bow.z - 0.4, z: bow.z + 0.3, half: cut(planks, bow.from) },
    )
  }
  return parts
}

/** A round hatch in the deck, its coaming round it. */
export function hatch(x: number, y: number, r: number, z: number): Part[] {
  return [
    { kind: 'block', circle: [x, y, r], z0: z, z: z + 0.7, colour: 'steel' },
    { kind: 'block', circle: [x, y, r * 0.62], z0: z, z: z + 1, colour: 'upperLight' },
  ]
}

/** A deck gun on its foundation, its breech and its barrel, trained ahead or astern. */
export function deckGun({ x, z, dir, barrelFt, planLengthFt, platform = 0, height = 5 }: { x: number; z: number; dir: 0 | 180; barrelFt: number; planLengthFt: number; platform?: number; height?: number }): Part[] {
  const u = 100 / planLengthFt
  const way = dir === 0 ? 1 : -1
  const box = (from: number, to: number, half: number): [number, number, number, number] => {
    const a = x + way * from * u
    const b = x + way * to * u
    return [Math.min(a, b), Math.max(a, b), -half * u, half * u]
  }
  return [
    ...(platform > 0 ? [{ kind: 'block', circle: [x, 0, platform], z0: z, z: z + 0.5, colour: 'steel', receives: true } satisfies Part] : []),
    { kind: 'block', circle: [x, 0, 2.1 * u], z0: z, z: z + 2, colour: 'upper' },
    { kind: 'jib', from: [x - way * 2.5 * u, 0], to: [x + way * barrelFt * u, 0], z: z + height, width: 0.85 * u },
    { kind: 'block', rect: box(-3.4, 2.6, 0.75), z0: z + 2, z: z + height + 0.4, colour: 'upperLight' },
    { kind: 'block', rect: box(-1.2, 0.8, 2.1), z0: z + 2, z: z + height - 0.3, colour: 'upper' },
  ]
}

/** A single light gun on a pedestal, as the 20 mm on a conning tower's platform. */
export function lightGun(x: number, y: number, z: number, dir: number, planLengthFt: number, barrelFt = 6): Part {
  const u = 100 / planLengthFt
  return { kind: 'gun', x, y, r: 0.95 * u, dir, length: barrelFt * u, z: z + 4.5 }
}

/** A periscope's or a radar's standard. */
export function periscope(x: number, z: number, y = 0): Part {
  return { kind: 'mast', x, y, legs: [], z, platform: 0.17, platformZ: z - 6 }
}
