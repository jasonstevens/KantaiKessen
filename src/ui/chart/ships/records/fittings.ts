import type { OffPlan, Part, Point } from '../record.ts'
import { curve } from './curve.ts'

/**
 * The fittings ships' plans draw alike (boats, floats, light guns, gun shields, torpedo tubes, bitts and winches), as
 * parts of a record. Each fitting has one drawing here, whichever navy's ship carries it. `fittings` gives them as big
 * as the thing itself was, in feet, by its middle; the functions before it draw the same things from the size and place
 * her plan gives them, in hundredths of her length.
 */

/** A boat's outline from her middle, `way` 1 with her stem forward: a fine stem, and a fuller stern or a transom (`square`). */
function boatOutline(x: number, y: number, length: number, beam: number, way: 1 | -1, square: boolean): Point[] {
  const half: Point[] = curve(square
    ? [[-0.5, 0.36], [-0.44, 0.42], [-0.3, 0.47], [-0.1, 0.5], [0.1, 0.49], [0.25, 0.43], [0.36, 0.33], [0.44, 0.19], [0.48, 0.09], [0.5, 0]]
    : [[-0.5, 0], [-0.48, 0.1], [-0.43, 0.23], [-0.34, 0.37], [-0.22, 0.46], [-0.05, 0.5], [0.12, 0.48], [0.26, 0.41], [0.37, 0.29], [0.45, 0.14], [0.5, 0]], 3)
  const side = half.map(([along, across]): Point => [x + way * along * length, y + across * beam])
  return [...side, ...half.filter(([, across]) => across > 0).map(([along, across]): Point => [x + way * along * length, y - across * beam]).reverse()]
}

/**
 * A boat stowed under her canvas cover, from x to x as the plan draws her, her bow forward (`bow` 1) or aft (-1), her
 * middle `y` from the centre line and `width` across. A cutter or launch has a transom; a lifeboat is `sharp` at both ends.
 */
export function coveredBoat(x0: number, x1: number, y: number, width: number, z0: number, z: number, { bow = 1, sharp = false, mirror = false }: { bow?: 1 | -1; sharp?: boolean; mirror?: boolean } = {}): Part {
  return { kind: 'block', poly: boatOutline((x0 + x1) / 2, y, x1 - x0, width, bow, !sharp), z0, z, colour: 'boat', ...(mirror ? { mirror } : {}) }
}

/** A covered boat stowed at an angle, from the middle of her stern to her bow, `width` across. */
export function coveredBoatAcross(stern: Point, bow: Point, width: number, z0: number, z: number): Part {
  const long = Math.hypot(bow[0] - stern[0], bow[1] - stern[1])
  const [c, s] = [(bow[0] - stern[0]) / long, (bow[1] - stern[1]) / long]
  const poly = boatOutline(long / 2, 0, long, width, 1, true).map(([x, y]): Point => [stern[0] + x * c - y * s, stern[1] + x * s + y * c])
  return { kind: 'block', poly, z0, z, colour: 'boat' }
}

/** A pair of mooring bitts on their base plate, its middle and half its length, along her or `across`. */
export function bittsAt(x: number, y: number, z: number, half: number, { across = false, mirror = false }: { across?: boolean; mirror?: boolean } = {}): Part[] {
  const [a, b] = across ? [half * 0.32, half] : [half, half * 0.32]
  const [p, q] = across ? [0, half * 0.55] : [half * 0.55, 0]
  return [
    { kind: 'block', rect: [x - a, x + a, y - b, y + b], z0: z, z: z + 0.4, colour: 'steel', mirror },
    { kind: 'block', circle: [x - p, y - q, half * 0.25], z0: z, z: z + 2.4, colour: 'upperLight', mirror },
    { kind: 'block', circle: [x + p, y + q, half * 0.25], z0: z, z: z + 2.4, colour: 'upperLight', mirror },
  ]
}

/** A deck winch, its drum between its frames on its bed: its middle, and half its size along her and across. */
export function winchAt(x: number, y: number, z: number, a: number, b: number, { fore = false, mirror = false }: { fore?: boolean; mirror?: boolean } = {}): Part[] {
  const drum: [number, number, number, number] = fore ? [x - a * 0.72, x + a * 0.72, y - b * 0.42, y + b * 0.42] : [x - a * 0.42, x + a * 0.42, y - b * 0.72, y + b * 0.72]
  const ends: [number, number, number, number][] = fore
    ? [[x - a, x - a * 0.72, y - b * 0.8, y + b * 0.8], [x + a * 0.72, x + a, y - b * 0.8, y + b * 0.8]]
    : [[x - a * 0.8, x + a * 0.8, y - b, y - b * 0.72], [x - a * 0.8, x + a * 0.8, y + b * 0.72, y + b]]
  return [
    { kind: 'block', rect: [x - a, x + a, y - b, y + b], z0: z, z: z + 0.5, colour: 'steel', mirror },
    { kind: 'block', rect: drum, z0: z, z: z + 3, colour: 'upperLight', mirror },
    ...ends.map((rect): Part => ({ kind: 'block', rect, z0: z, z: z + 3.8, colour: 'upper', mirror })),
  ]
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

/** Brown linoleum on a Japanese destroyer's decks, which no plan of the older classes marks. */
export const LINOLEUM: OffPlan = {
  plan: 'added',
  what: 'its linoleum',
  source: "the Imperial Navy's practice for her destroyers' decks, as the colour drawings of later ones show it: SnowCloudInSummer's Shigure of December 1944 (Wikimedia Commons, \"Fig of IJN DD Shigure(II) in 1944.gif\", CC BY-SA 3.0) and MacMoreno's Kagero class (\"Kagerō class destroyer outline and drawing.png\", CC BY-SA 4.0): brown linoleum on the upper deck aft and on the forecastle round the first gun, the rest bare steel. Her plan does not show her decks' finish",
}

/**
 * The fittings of a ship of this length in feet, each placed in her own hundredths of her length: a 27-foot whaler is
 * 27 feet on a ship of any length.
 * Directions are in degrees from ahead, to starboard; `mirror` draws a fitting again on the port side.
 */
export interface Fittings {
  /** A pair of mooring bitts on their base plate, fore and aft: their middle, and the plate's length (about 7 feet on a large ship). */
  bitts: (x: number, y: number, z: number, options?: { lengthFt?: number; across?: boolean; mirror?: boolean }) => Part[]
  /** A boat stowed fore and aft, her stem forward (aft if `aft`): her middle, length and beam. */
  boat: (x: number, y: number, z: number, lengthFt: number, beamFt: number, options?: { aft?: boolean; mirror?: boolean; square?: boolean }) => Part[]
  /** A Carley float lying flat, fore and aft (or across her): its middle, length and breadth. */
  float: (x: number, y: number, z: number, lengthFt: number, widthFt: number, options?: { across?: boolean; mirror?: boolean }) => Part[]
  /** A 5-inch/38 in its enclosed single mount on the centre line, by the pivot its working circle is drawn round. */
  house5: (x: number, z: number, dir: 0 | 180) => Part
  /** Several barrels on an open mount turned to `dir`, as a pom-pom or a multiple Bofors: how many barrels, their spread and length, and the mount's size. */
  multiple: (x: number, y: number, z: number, dir: 0 | 180, barrels: number, options?: { lengthFt?: number; widthFt?: number; depthFt?: number; mirror?: boolean }) => Part[]
  /** A single light gun on its pedestal. */
  light: (x: number, y: number, z: number, dir: number, options?: { barrelFt?: number; mirror?: boolean }) => Part[]
  /** An open gun on its pedestal, its base's radius and its barrel's length from the pivot in feet. */
  openMount: (x: number, y: number, z: number, dir: 0 | 180, gun: { calibreIn: number; barrelFt: number; baseFt: number }) => Part[]
  /** A gun in an open-backed shield on the centre line: its pivot, the shield's depth ahead of and behind it and half its breadth, and its muzzle's distance from the pivot, in feet. */
  shielded: (x: number, z: number, dir: 0 | 180, shape: { front: number; back: number; half: number; muzzle: number; heightFt?: number; barrels?: number[] }) => Part
  /** A deck winch: its drum between its frames, on its bed, across her (or fore and aft): its middle, its size along her and across. */
  winch: (x: number, y: number, z: number, alongFt: number, acrossFt: number, options?: { mirror?: boolean; fore?: boolean }) => Part[]
  /** A bank of torpedo tubes on the centre line, `count` abreast, from x to x, their mouths at the end `dir` points to, 21-inch unless `boreIn` says otherwise, under a splinter shield over their after half if `shield`. */
  tubes: (x0: number, x1: number, z: number, count: number, dir: 0 | 180, options?: { boreIn?: number; y?: number; pivot?: number; mirror?: boolean; shield?: boolean }) => Part[]
  /** The Royal Navy's twin 4.7-inch destroyer mounting (CP Mark XIX) in its open-backed shield, by its pivot, with the loading platform behind it. */
  twin47: (x: number, z: number, dir: 0 | 180) => Part[]
}

export function fittings(planLengthFt: number): Fittings {
  const u = 100 / planLengthFt
  return {
    bitts(x, y, z, { lengthFt = 7, across = false, mirror = false } = {}) {
      return bittsAt(x, y, z, (lengthFt * u) / 2, { across, mirror })
    },
    winch(x, y, z, alongFt, acrossFt, { mirror = false, fore = false } = {}) {
      return winchAt(x, y, z, (alongFt * u) / 2, (acrossFt * u) / 2, { fore, mirror })
    },
    boat(x, y, z, lengthFt, beamFt, { aft = false, mirror = false, square = false } = {}) {
      const way = aft ? -1 : 1
      return [
        { kind: 'block', poly: boatOutline(x, y, lengthFt * u, beamFt * u, way, square), z0: z, z: z + 3.2, colour: 'boat', mirror },
        { kind: 'block', poly: boatOutline(x - way * 0.01 * lengthFt * u, y, lengthFt * u * 0.84, beamFt * u * 0.72, way, square), z0: z + 3.1, z: z + 3.3, colour: 'deck', mirror },
      ]
    },
    float(x, y, z, lengthFt, widthFt, { across = false, mirror = false } = {}) {
      const a = ((across ? widthFt : lengthFt) * u) / 2
      const b = ((across ? lengthFt : widthFt) * u) / 2
      const rounded = (p: number, q: number): Point[] => {
        const r = Math.min(p, q)
        return Array.from({ length: 24 }, (_, i): Point => {
          const t = ((i + 0.5) * Math.PI) / 12
          return [x + Math.sign(Math.cos(t)) * (p - r) + r * Math.cos(t), y + Math.sign(Math.sin(t)) * (q - r) + r * Math.sin(t)]
        })
      }
      const ring = 1.1 * u
      return [
        { kind: 'block', poly: rounded(a, b), z0: z, z: z + 1.4, colour: 'upperLight', mirror },
        { kind: 'block', poly: rounded(a - ring, b - ring), z0: z + 1.3, z: z + 1.5, colour: 'deck', mirror },
      ]
    },
    house5(x, z, dir) {
      const at = (feet: number) => x + (dir === 0 ? feet : -feet) * u
      const half = ([[4.8, 0], [4.8, 4.6], [3.8, 5.5], [-7.6, 5.5], [-8.6, 4.6], [-8.6, 0]] as Point[]).map(([along, across]): Point => [at(along), across * u])
      return { kind: 'turret', dir, half, barbette: [x, 5 * u], barrels: [0], muzzle: at(16), z0: z, barbetteZ: z + 1.5, z: z + 10.5, barrelZ: z + 6, barrelWidth: 0.9 * u }
    },
    multiple(x, y, z, dir, barrels, { lengthFt = 7, widthFt = 7, depthFt = 7, mirror = false } = {}) {
      const w = (widthFt * u) / 2
      const d = (depthFt * u) / 2
      const face = dir === 0 ? x + d : x - d
      const spread = w * 1.3
      return [{
        kind: 'mount', rect: [x - d, x + d, y - w, y + w], dir, length: lengthFt * u, z: z + 7, mirror,
        barrels: Array.from({ length: barrels }, (_, i): Point => [face, y + (barrels === 1 ? 0 : (i / (barrels - 1) - 0.5) * spread)]),
      }]
    },
    light(x, y, z, dir, { barrelFt = 6.5, mirror = false } = {}) {
      return [{ kind: 'gun', x, y, r: 1.05 * u, dir, length: barrelFt * u, z: z + 5, mirror }]
    },
    openMount(x, y, z, dir, { calibreIn, barrelFt, baseFt }) {
      const way = dir === 0 ? 1 : -1
      const along = (from: number, to: number): [number, number] => way === 1 ? [x + from * u, x + to * u] : [x - to * u, x - from * u]
      const box = (from: number, to: number, halfFt: number): [number, number, number, number] => [...along(from, to), y - halfFt * u, y + halfFt * u]
      const size = calibreIn / 5
      return [
        { kind: 'block', circle: [x, y, baseFt * u], z0: z, z: z + 1.4, colour: 'steel' },
        { kind: 'block', rect: box(-2.6 * size, 3.2 * size, 2 * size), z0: z + 1.4, z: z + 4.6, colour: 'upper' },
        { kind: 'block', rect: box(barrelFt * 0.45, barrelFt, 0.42 * size + 0.12), z0: z + 5, z: z + 6, colour: 'upperLight' },
        { kind: 'block', rect: box(-4.6 * size, barrelFt * 0.45, 0.8 * size), z0: z + 4.6, z: z + 6.6, colour: 'upperLight' },
      ]
    },
    shielded(x, z, dir, { front, back, half, muzzle, heightFt = 8, barrels = [0] }) {
      const way = dir === 0 ? 1 : -1
      const shape: Point[] = [[x - way * back * u, 0], [x - way * back * u, half * 0.86 * u], [x + way * front * 0.2 * u, half * u], [x + way * front * 0.72 * u, half * 0.9 * u], [x + way * front * u, half * 0.55 * u], [x + way * front * u, 0]]
      return { kind: 'turret', dir, half: way === 1 ? shape : shape.reverse(), barbette: [x, half * 1.02 * u], barrels: barrels.map(each => each * u), muzzle: x + way * muzzle * u, z0: z, barbetteZ: z + 1, z: z + heightFt, barrelZ: z + heightFt * 0.62, barrelWidth: 0.95 * u, hoods: [] }
    },
    tubes(x0, x1, z, count, dir, { boreIn = 21, y = 0, pivot = (x0 + x1) / 2, mirror = false, shield = false } = {}) {
      const size = boreIn / 21
      const pitch = 2.35 * size * u
      const r = 1.02 * size * u
      const middle = (count - 1) / 2
      const parts: Part[] = [{ kind: 'block', circle: [pivot, y, (count * 1.18 * size + 1.2) * u], z0: z, z: z + 1.2, colour: 'steel', receives: true, mirror }]
      for (let i = 0; i < count; i++) {
        const at = y + (i - middle) * pitch
        // The tubes are cut short at the breech and end in the mouths' spoons.
        parts.push({ kind: 'block', capsule: [x0, x1, at - r, at + r], z0: z + 1.5, z: z + 4.6, colour: 'upperLight', mirror })
      }
      if (shield) {
        const long = x1 - x0
        const half = middle * pitch + r + 0.3 * u
        const [from, to] = dir === 0 ? [x0 + long * 0.12, x0 + long * 0.52] : [x1 - long * 0.52, x1 - long * 0.12]
        return [...parts, { kind: 'block', rect: [from, to, y - half, y + half], z0: z + 1.6, z: z + 7, colour: 'upper', mirror }]
      }
      const seat = dir === 0 ? pivot - 1.5 * u : pivot + 1.5 * u
      parts.push({ kind: 'block', rect: [seat - 1.6 * u, seat + 1.6 * u, y - (middle * pitch + r), y + middle * pitch + r], z0: z + 4.6, z: z + 5.6, colour: 'upper', mirror })
      parts.push({ kind: 'block', circle: [seat, y, 1.7 * u], z0: z + 5.6, z: z + 8, colour: 'upperLight', mirror })
      return parts
    },
    twin47(x, z, dir) {
      const way = dir === 0 ? 1 : -1
      const shape = ([[-3.6, 0], [-3.6, 6.7], [0, 6.7], [5, 5.8], [5, 0]] as Point[]).map(([along, across]): Point => [x + way * along * u, across * u])
      const [from, to] = way === 1 ? [-7.3, -3.4] : [3.4, 7.3]
      return [
        { kind: 'block', rect: [x + from! * u, x + to! * u, -3.1 * u, 3.1 * u], z0: z + 1.5, z: z + 4.5, colour: 'steel', receives: true, wall: 1 },
        {
          kind: 'turret', dir, half: way === 1 ? shape : shape.reverse(), barbette: [x, 3.8 * u], barrels: [-1.55 * u, 1.55 * u], muzzle: x + way * 15 * u,
          z0: z, barbetteZ: z + 1.5, z: z + 9, barrelZ: z + 5.4, barrelWidth: 0.9 * u, hoods: [],
        },
      ]
    },
  }
}
