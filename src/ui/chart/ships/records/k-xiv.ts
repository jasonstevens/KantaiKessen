import type { Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { deckGun, hatch, periscope } from './submarineParts.ts'

/**
 * The Dutch K XIV class submarine, from the builder's plan from above of K XIV, K XV and K XVI at 1 to 25 (De
 * Rotterdamsche Droogdok Mij.; Nationaal Archief 4.MST, 2275; `art/plans/README.md`), read over a grid of hundredths of
 * her length, with the side view at 1 to 100 (2274) for the heights. Her saddle tanks are awash at her waterline, so
 * her outline is theirs, with the tanks' top edge inside it and the slatted deck on her casing inside that. The two
 * 40 mm guns lay in watertight wells at the ends of her bridge platform, and are drawn shut in them as the plan has
 * them. The hydroplanes and the screws, under water, are left out.
 */
const FT = 241.5
const TANK = 2.4
const DECK = 5.4
const PLATFORM = 11.3
const BRIDGE = 15

/** The deck's edge, the same on both sides. */
const EDGE: Point[] = [
  [8.2, -0.01], [10, 0.23], [12, 0.37], [15, 0.58], [20, 0.92], [25, 1.26], [30, 1.6], [35, 1.86], [40, 2.02], [45, 2.14], [50, 2.18], [55, 2.17], [60, 2.12], [65, 1.98], [70, 1.8], [75, 1.52], [80, 1.18], [85, 0.86], [90, 0.58],
]

/** A well for a 40 mm gun: its round lid between the arms that lift it. */
const well = (x: number, way: 1 | -1) => [
  { kind: 'block' as const, circle: [x, 0, 0.66] as [number, number, number], z0: PLATFORM, z: PLATFORM + 0.9, colour: 'upperLight' as const },
  { kind: 'block' as const, circle: [x, 0, 0.16] as [number, number, number], z0: PLATFORM, z: PLATFORM + 1.5, colour: 'upper' as const },
  { kind: 'block' as const, rect: [Math.min(x + way * 0.6, x + way * 1.3), Math.max(x + way * 0.6, x + way * 1.3), 0.2, 0.44] as [number, number, number, number], z0: PLATFORM, z: PLATFORM + 0.7, colour: 'upper' as const, mirror: true },
]

/** The tender carried in the casing abaft the bridge, her transom aft. */
const TENDER: Point[] = curve([[30.7, 0], [30.72, 0.72], [31.4, 0.88], [32.4, 0.96], [33.3, 0.92], [34, 0.76], [34.6, 0.42], [34.92, 0]])
const across = (points: Point[], y: number, k = 1): Point[] => [...points.map(([x, h]): Point => [32.8 + (x - 32.8) * k, y + h * k]), ...points.map(([x, h]): Point => [32.8 + (x - 32.8) * k, y - h * k]).reverse()]

export const kXiv: ShipRecord = {
  name: 'K XIV class',
  asOf: 'K XIV as completed, 1933',
  planLengthFt: FT,
  hull: curve([
    [0, 0.06], [0.6, 0.26], [1.6, 0.47], [3, 0.64], [4.5, 0.75], [6, 0.88], [8, 1.16], [10, 1.51], [12, 1.83], [15, 2.22], [18, 2.6], [21, 2.96], [25, 3.42], [30, 3.82], [35, 4.08], [40, 4.23], [45, 4.3], [50, 4.28],
    [55, 4.2], [60, 4.06], [65, 3.85], [70, 3.52], [75, 3.08], [80, 2.56], [85, 1.94], [88, 1.52], [91, 1.1], [94, 0.72], [97, 0.36], [99, 0.13], [100, 0],
  ], 3),
  hullZ: 1.6,
  parts: [
    // The top of the saddle tanks, narrowed on each side for the exhausts, and her casing with its slatted deck.
    {
      kind: 'deck', id: 'tanks', surface: 'steel', z0: 1, z: TANK,
      half: [...curve([[6.3, 0], [6.7, 0.29], [7.6, 0.69], [9, 1.02], [11, 1.3], [15, 1.68], [20, 2.14], [25, 2.58], [27.4, 2.76]]), [28, 2.88], [29.8, 2.88], [29.9, 2.8], ...curve([[29.9, 2.8], [35, 3.06], [40, 3.24], [45, 3.32], [50, 3.32], [55, 3.25], [60, 3.14], [65, 2.98], [70, 2.74], [75, 2.42], [80, 2.04], [85, 1.6], [90, 1.14], [94, 0.72], [97, 0.36], [99.6, 0]])],
    },
    { kind: 'deck', id: 'casing', surface: 'steel', z0: 2, z: DECK, half: [[7.6, 0], ...curve([...EDGE, [94, 0.44], [97, 0.25], [99.4, 0]])] },
    { kind: 'deck', id: 'slats', surface: 'planking', z0: DECK - 0.4, z: DECK + 0.3, half: [[11.5, 0], ...curve(EDGE.filter(([x]) => x >= 12).map(([x, y]): Point => [x, y - 0.14])), [90, 0]] },
    // Aft: the hatches, the capstan, the bitts and the after boom's platform to port.
    ...hatch(18.6, 0, 0.44, DECK + 0.2),
    ...hatch(20.05, 0.14, 0.52, DECK + 0.2),
    { kind: 'block', circle: [21.45, -0.7, 0.34], z0: DECK, z: DECK + 1, colour: 'upperLight' },
    ...[18.25, 19].flatMap(x => [{ kind: 'block' as const, circle: [x, 0.62, 0.15] as [number, number, number], z0: DECK, z: DECK + 1.4, colour: 'upperLight' as const, mirror: true }]),
    { kind: 'block', poly: curve([[25.1, -1.3], [25.15, -1.75], [25.4, -2.12], [25.9, -2.3], [26.7, -2.34], [27.2, -2.2], [27.45, -1.85], [27.5, -1.5]]), z0: DECK - 0.8, z: DECK, colour: 'deck' },
    { kind: 'jib', from: [27.1, -1.2], to: [23.6, -1.02], z: DECK + 5, width: 0.2 },
    { kind: 'block', poly: across(TENDER, 0.52), z0: DECK, z: DECK + 2.4, colour: 'boat' },
    { kind: 'block', poly: across(TENDER, 0.52, 0.84), z0: DECK + 2.3, z: DECK + 2.5, colour: 'deck' },
    { kind: 'block', rect: [35.7, 37.6, -1.2, 0.24], z0: DECK, z: DECK + 0.8, colour: 'steel' },
    ...hatch(38.75, 0, 0.58, DECK + 0.2),
    { kind: 'block', circle: [39.05, -1.76, 0.24], z0: DECK, z: DECK + 1, colour: 'upperLight' },
    // The bridge: the platform with a gun's well at each end, and the tall fairwater round the periscopes between them.
    {
      kind: 'block', id: 'platform', z0: DECK, z: PLATFORM, colour: 'steel', receives: true, wall: 0.8,
      half: [[39.2, 0], [40.2, 0.62], ...curve([[40.2, 0.62], [40.75, 1.08], [41.4, 1.32], [42.1, 1.24], [42.6, 1.08], [44, 1.22], [46, 1.32], [51.9, 1.35], [52.8, 1.24], [53.4, 0.82], [53.62, 0]])],
    },
    ...well(41.4, -1),
    ...well(52.35, 1),
    {
      kind: 'block', id: 'bridge', z0: PLATFORM, z: BRIDGE, colour: 'upper', receives: true, wall: 2.4,
      half: curve([[43.3, 0], [43.55, 0.16], [45, 0.5], [46.6, 0.84], [48, 1.06], [49.2, 1.1], [50.1, 0.92], [50.6, 0.52], [50.75, 0]]),
    },
    { kind: 'block', half: curve([[43.7, 0], [43.75, 0.22], [44.4, 0.28], [46.4, 0.42], [46.95, 0.32], [47.15, 0]]), z0: BRIDGE, z: 17.6, colour: 'steel' },
    { kind: 'block', circle: [47.85, 0, 0.4], z0: BRIDGE, z: BRIDGE + 1.2, colour: 'upperLight' },
    { kind: 'block', circle: [49.45, 0, 0.25], z0: BRIDGE, z: BRIDGE + 3.4, colour: 'upperLight' },
    { kind: 'block', poly: [[49.3, 0.45], [50.4, 0.18], [50.5, 0.5], [50.1, 0.85], [49.3, 1]], z0: BRIDGE, z: BRIDGE + 3, colour: 'steel' },
    periscope(44.8, 33),
    periscope(45.7, 33),
    periscope(46.65, 33),
    { kind: 'mast', x: 43.55, y: 0, legs: [], z: 40, platform: 0.12, platformZ: 30 },
    // Forward: the 88 mm on its ring, the hatches, the long lids over the spare torpedoes and the boom to starboard.
    { kind: 'block', circle: [55.8, 0, 0.8], z0: DECK, z: DECK + 0.6, colour: 'steel', receives: true },
    ...deckGun({ x: 56, z: DECK + 0.4, dir: 0, barrelFt: 11.6, planLengthFt: FT, height: 4.6 }),
    { kind: 'block', rect: [55.05, 55.6, -1.32, -0.75], z0: DECK, z: DECK + 1.2, colour: 'upperLight' },
    ...hatch(59.2, 0, 0.6, DECK + 0.2),
    { kind: 'block', circle: [59.5, 1.84, 0.27], z0: DECK, z: DECK + 0.9, colour: 'upperLight' },
    { kind: 'block', circle: [59.6, -1.9, 0.14], z0: DECK, z: DECK + 0.9, colour: 'upperLight' },
    { kind: 'block', rect: [64.3, 70.45, -0.82, -0.36], z0: DECK, z: DECK + 0.7, colour: 'steel' },
    { kind: 'block', rect: [64.3, 70.45, -0.3, 0.3], z0: DECK, z: DECK + 0.8, colour: 'steel' },
    { kind: 'block', rect: [64.3, 70.45, 0.36, 0.82], z0: DECK, z: DECK + 0.7, colour: 'steel' },
    { kind: 'block', poly: curve([[70.75, 1.78], [70.8, 2.15], [71.05, 2.52], [71.6, 2.76], [72.4, 2.76], [72.95, 2.5], [73.1, 2.1], [73.12, 1.72]]), z0: DECK - 0.8, z: DECK, colour: 'deck' },
    { kind: 'jib', from: [72.4, 1.4], to: [69, 1.5], z: DECK + 5, width: 0.2 },
    { kind: 'block', half: [[77.4, 0], [78.7, 0.44], ...curve([[78.7, 0.44], [79.3, 0.5], [79.9, 0.42], [80.3, 0.22], [80.4, 0]])], z0: DECK, z: DECK + 2.2, colour: 'steel' },
    { kind: 'block', circle: [79.1, 0, 0.36], z0: DECK + 2.2, z: DECK + 3.2, colour: 'upperLight' },
    { kind: 'block', circle: [81.35, 0, 0.32], z0: DECK, z: DECK + 1.6, colour: 'upperLight' },
    ...[80.45, 81].map(x => ({ kind: 'block' as const, circle: [x, 1.08, 0.14] as [number, number, number], z0: DECK, z: DECK + 1.4, colour: 'upperLight' as const, mirror: true })),
    ...[83.85, 89.75, 93.6].flatMap(x => hatch(x, 0, 0.28, DECK + 0.2)),
    { kind: 'block', rect: [92, 93.2, -0.12, 0.12], z0: DECK, z: DECK + 1, colour: 'upperLight' },
  ],
}
