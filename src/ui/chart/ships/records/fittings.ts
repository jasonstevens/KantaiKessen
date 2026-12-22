import type { OffPlan, Part, Point } from '../record.ts'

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

/**
 * A Japanese 12 cm 3rd year gun in the open-backed shield the older destroyers and gunboats had, trained as drawn.
 * Sizes are in feet, so `ft`, her length, sets them in her own hundredths.
 */
export function shieldGun(x: number, dir: 0 | 180, z0: number, ft: number, y = 0): Part {
  const s = dir === 0 ? 1 : -1
  const at = (along: number, across: number): Point => [x + (s * along * 100) / ft, (across * 100) / ft]
  const half = [at(-2.2, 0), at(-2.2, 4.4), at(1.6, 4), at(2.6, 2.2), at(2.6, 0)]
  return { kind: 'turret', dir, ...(y ? { y } : {}), half: dir === 0 ? half : half.reverse(), barbette: [x, 260 / ft], barrels: [0], muzzle: x + (s * 1380) / ft, z0, barbetteZ: z0 + 0.8, z: z0 + 6.8, barrelZ: z0 + 5, barrelWidth: 90 / ft }
}

/**
 * A Japanese twin 12.7 cm Type 89 high-angle mount in the open, as the auxiliaries had it, laid level fore or aft: its
 * working platform and shield, and the two barrels. Sizes are in feet, as `shieldGun`'s are.
 */
export function highAngleTwin(x: number, dir: 0 | 180, z0: number, ft: number): Part[] {
  const s = dir === 0 ? 1 : -1
  const at = (along: number, across: number): Point => [x + (s * along * 100) / ft, (across * 100) / ft]
  const half = [at(-7.8, 0), at(-7.8, 4.4), at(-5.2, 6.9), at(4.2, 7), at(5.8, 5.2), at(5.8, 0)]
  return [
    { kind: 'turret', dir, half: dir === 0 ? half : half.reverse(), barbette: [x, 420 / ft], barrels: [-130 / ft, 130 / ft], muzzle: x + (s * 2300) / ft, z0, barbetteZ: z0 + 2, z: z0 + 10, barrelZ: z0 + 7.6, barrelWidth: 80 / ft },
  ]
}

/** A boat stowed at an angle, from the middle of her stern to her bow, `width` across. */
export function boatAcross(stern: Point, bow: Point, width: number, z0: number, z: number): Part {
  const long = Math.hypot(bow[0] - stern[0], bow[1] - stern[1])
  const [c, s] = [(bow[0] - stern[0]) / long, (bow[1] - stern[1]) / long]
  const flat = boat(0, long, 0, width, z0, z)
  if (flat.kind !== 'block' || !flat.poly) return flat
  return { ...flat, poly: flat.poly.map(([x, y]): Point => [stern[0] + x * c - y * s, stern[1] + x * s + y * c]) }
}

/** A bank of torpedo tubes on its turntable, from breech to muzzle, their mouths forward (`dir` 0) or aft (180). */
export function torpedoTubes(breech: number, muzzle: number, tubes: 2 | 3 | 4 | 5, z0: number, ft: number, { shield = false }: { shield?: boolean } = {}): Part[] {
  const long = muzzle - breech
  const pitch = 250 / ft
  const middle = breech + long * 0.46
  const out: Part[] = [{ kind: 'block', circle: [middle, 0, (pitch * tubes) / 2 + 0.15], z0, z: z0 + 1.6, colour: 'steel' }]
  for (let i = 0; i < tubes; i++) {
    const y = (i - (tubes - 1) / 2) * pitch
    const wide = pitch * 0.42
    out.push({ kind: 'block', capsule: [Math.min(breech, muzzle), Math.max(breech, muzzle), y - wide, y + wide], z0: z0 + 1.6, z: z0 + 4.2, colour: 'upper' })
  }
  if (shield) {
    const half = (pitch * tubes) / 2 + 0.12
    out.push({ kind: 'block', rect: [Math.min(breech + long * 0.12, breech + long * 0.52), Math.max(breech + long * 0.12, breech + long * 0.52), -half, half], z0: z0 + 1.6, z: z0 + 7, colour: 'upper' })
  } else {
    out.push({ kind: 'block', rect: [middle - Math.abs(long) * 0.05, middle + Math.abs(long) * 0.05, (-pitch * tubes) / 2, (pitch * tubes) / 2], z0: z0 + 1.6, z: z0 + 5, colour: 'upperLight' })
  }
  return out
}

/** Brown linoleum on a Japanese destroyer's decks, which no plan of the older classes marks. */
export const LINOLEUM: OffPlan = {
  plan: 'added',
  what: 'its linoleum',
  source: "the Imperial Navy's practice for her destroyers' decks, as the colour drawings of later ones show it: SnowCloudInSummer's Shigure of December 1944 (Wikimedia Commons, \"Fig of IJN DD Shigure(II) in 1944.gif\", CC BY-SA 3.0) and MacMoreno's Kagero class (\"Kagerō class destroyer outline and drawing.png\", CC BY-SA 4.0): brown linoleum on the upper deck aft and on the forecastle round the first gun, the rest bare steel. Her plan does not show her decks' finish",
}

/** A round outline through a few points read off a plan (Catmull-Rom), so that it runs without corners. */
export function curve(points: readonly Point[], per = 5): Point[] {
  const out: Point[] = []
  // The spline is centripetal, so a short span beside a long one doesn't overshoot into a nick.
  const mirrored = (a: Point, b: Point): Point => [2 * a[0] - b[0], 2 * a[1] - b[1]]
  const knot = (a: Point, b: Point): number => Math.max(1e-6, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])))
  for (let i = 0; i + 1 < points.length; i++) {
    const b = points[i]!
    const c = points[i + 1]!
    const a = points[i - 1] ?? mirrored(b, c)
    const d = points[i + 2] ?? mirrored(c, b)
    const before = knot(a, b)
    const span = knot(b, c)
    const after = knot(c, d)
    const at = (j: 0 | 1, t: number): number => {
      const from = span * ((b[j] - a[j]) / before - (c[j] - a[j]) / (before + span)) + c[j] - b[j]
      const to = span * ((d[j] - c[j]) / after - (d[j] - b[j]) / (span + after)) + c[j] - b[j]
      return b[j] + from * t + (3 * (c[j] - b[j]) - 2 * from - to) * t ** 2 + (2 * (b[j] - c[j]) + from + to) * t ** 3
    }
    for (let k = 0; k < per; k++) out.push([at(0, k / per), at(1, k / per)])
  }
  return [...out, points[points.length - 1]!]
}
