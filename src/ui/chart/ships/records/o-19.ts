import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { deckGun, hatch, periscope } from './submarineParts.ts'

/**
 * The Dutch O 19 class submarine, from the design office's plan from above of O 20 at 1 to 25 (N.V. Nederlandsche
 * Vereenigde Scheepsbouw Bureaux; Nationaal Archief 4.MST, 2743; `art/plans/README.md`), read over a grid of hundredths
 * of her length, with the outside view at 1 to 50 (2742) for the heights. Her saddle tanks are awash at her waterline,
 * so her outline is theirs; on them are the lids of her twenty mine shafts, ten a side, and inside them the slatted
 * deck on her casing. The hydroplanes and the screws, under water, and the jackstays over her are left out.
 */
const FT = 264.8
const u = 100 / FT
const TANK = 3
const DECK = 7
const FOREDECK = 8.6
const PLATFORM = 12.4
const BRIDGE = 16.4

const EDGE: Point[] = curve([
  [11, 0.06], [13, 0.24], [15, 0.42], [17, 0.62], [20, 0.96], [23, 1.3], [25.3, 1.5], [28.5, 1.62], [33, 1.8], [38, 2.02], [44, 2.17], [50, 2.21], [56, 2.18], [62, 2.06], [68, 1.86], [74, 1.58], [81, 1.17], [87, 0.8], [91, 0.52], [95, 0.28], [98.8, 0.04],
])
const cut = (from: number, to: number, inset: number): Point[] => EDGE.filter(([x]) => x >= from && x <= to).map(([x, y]): Point => [x, Math.max(0, y - inset)])

const block = (rect: [number, number, number, number], z0: number, height: number, colour: 'deck' | 'steel' | 'upperLight' = 'steel', mirror = false): Part => ({ kind: 'block', rect, z0, z: z0 + height, colour, mirror })
const bollard = (x: number, y: number, z: number): Part => ({ kind: 'block', circle: [x, y, 0.13], z0: z, z: z + 1.4, colour: 'upperLight', mirror: true })
/** A 40 mm on its lift: the round lid it rises through, its shield and its barrel, trained `dir` degrees from ahead. */
function bofors(x: number, dir: number): Part[] {
  const a = (dir * Math.PI) / 180
  const turned = (points: Point[]): Point[] => points.map(([p, q]): Point => [x + (p * Math.cos(a) - q * Math.sin(a)) * u, (p * Math.sin(a) + q * Math.cos(a)) * u])
  return [
    { kind: 'block', circle: [x, 0, 0.78], z0: PLATFORM, z: PLATFORM + 0.6, colour: 'steel', receives: true },
    { kind: 'block', poly: turned([[-3, -1.6], [1.8, -1.6], [2.6, -0.9], [2.6, 0.9], [1.8, 1.6], [-3, 1.6]]), z0: PLATFORM + 0.6, z: PLATFORM + 4, colour: 'upper' },
    { kind: 'gun', x, y: 0, r: 0.2, dir, length: 9 * u, z: PLATFORM + 4.6 },
  ]
}
/** A mine shaft's lid, straight inboard and rounded outboard, on the slope of the tank. */
const lid = (i: number): Part => {
  const x = 41.6 + 1.852 * i
  return { kind: 'block', poly: [[x - 0.78, 2.52], [x + 0.78, 2.52], [x + 0.78, 3.2], ...curve([[x + 0.78, 3.2], [x + 0.68, 3.55], [x + 0.42, 3.8], [x, 3.86], [x - 0.42, 3.8], [x - 0.68, 3.55], [x - 0.78, 3.2]])], z0: 1, z: 2.4, colour: 'steel', mirror: true }
}

export const o19: ShipRecord = {
  name: 'O 19 class',
  asOf: 'O 20 as completed, 1939',
  planLengthFt: FT,
  hull: curve([
    [0, 0.04], [0.8, 0.28], [2, 0.62], [3.7, 1.02], [6, 1.47], [8, 1.79], [10, 2.06], [13, 2.38], [16, 2.68], [21, 3.17], [25, 3.6], [29, 3.94], [33, 4.18], [37, 4.36], [42, 4.5], [48, 4.56], [54, 4.51], [60, 4.35],
    [66, 4.05], [71, 3.68], [76, 3.21], [81, 2.72], [85, 2.28], [88, 1.88], [91, 1.44], [93.5, 1.12], [95.5, 0.86], [97.5, 0.5], [99, 0.2], [100, 0],
  ], 3),
  hullZ: 1.4,
  parts: [
    {
      kind: 'deck', id: 'tanks', surface: 'steel', z0: 1, z: TANK,
      half: [[6.1, 0], ...curve([[6.12, 0.02], [9, 0.38], [12, 0.76], [16, 1.22], [20, 1.62], [24, 2], [27, 2.18], [30, 2.24], [34, 2.29], [42, 2.33], [50, 2.34], [60, 2.3], [66, 2.24], [71, 2.1], [76, 1.86], [81, 1.54], [87, 1.12], [91, 0.79], [95, 0.42], [98.8, 0.06]]), [99.3, 0]],
    },
    ...Array.from({ length: 10 }, (_, i) => lid(i)),
    { kind: 'deck', id: 'casing', surface: 'steel', z0: 2, z: DECK, half: [[10.5, 0], ...cut(10, 75.5, 0), [75.6, 0]] },
    { kind: 'deck', id: 'foredeck', surface: 'steel', z0: 2, z: FOREDECK, half: [[75.6, 0], [75.6, 1.49], ...cut(75.7, 99, 0), [99.2, 0]] },
    { kind: 'deck', id: 'slats', surface: 'planking', z0: DECK - 0.4, z: DECK + 0.3, half: [[14.2, 0], ...cut(14.2, 75.5, 0.12), [75.6, 0]] },
    { kind: 'deck', id: 'foreslats', surface: 'planking', z0: FOREDECK - 0.4, z: FOREDECK + 0.3, half: [[75.9, 0], [75.9, 1.34], ...cut(76, 91.8, 0.12), [91.8, 0]] },
    // Aft: the hatches, the bitts, the capstan and telephone buoy, and the after boom on its cross-beam.
    { kind: 'block', half: [[11, 0], [11.9, 0.45], [11.9, 0]], z0: DECK, z: DECK + 1, colour: 'steel' },
    ...hatch(15.15, 0.02, 0.5, DECK + 0.2),
    block([17.5, 18.85, -0.45, 0.45], DECK, 0.6, 'deck'),
    ...[19, 19.65].map(x => bollard(x, 0.58, DECK)),
    { kind: 'block', circle: [20.85, -0.5, 0.33], z0: DECK, z: DECK + 1.6, colour: 'upperLight' },
    block([20.3, 21, 0.25, 0.7], DECK, 1.4),
    { kind: 'block', circle: [22.55, -0.22, 0.56], z0: DECK, z: DECK + 1, colour: 'upperLight' },
    { kind: 'block', circle: [22.55, -0.22, 0.2], z0: DECK + 1, z: DECK + 1.5, colour: 'steel' },
    block([21.5, 23.2, 0.42, 0.84], DECK, 0.6, 'deck'),
    block([26.4, 29.3, -0.48, 0.6], DECK, 0.5, 'deck'),
    { kind: 'jib', from: [28.5, -1.2], to: [28.5, 1.2], z: DECK + 6, width: 0.16 },
    { kind: 'jib', from: [28.5, 1.05], to: [31.6, 0], z: DECK + 8, width: 0.16 },
    block([33.1, 37.8, -1.1, -0.1], DECK, 0.6),
    block([33.1, 37.8, 0.1, 1.1], DECK, 0.6),
    // The bridge: the platform with a 40 mm on its lift at each end, and between them the periscopes' casing and the closed wheelhouse.
    {
      kind: 'block', id: 'platform', z0: DECK, z: PLATFORM, colour: 'steel', receives: true, wall: 2.6,
      half: curve([[38.2, 0], [38.7, 0.24], [39.7, 0.68], [40.9, 1.12], [42.1, 1.32], [43.6, 1.42], [46, 1.47], [50, 1.46], [51.2, 1.32], [52.4, 1.4], [53.6, 1.46], [54.7, 1.26], [55.4, 0.78], [55.72, 0.28], [55.75, 0]]),
    },
    ...hatch(40, 0, 0.5, PLATFORM),
    ...bofors(41.9, 218),
    {
      kind: 'block', half: [[43.1, 0], [43.1, 0.36], [44.4, 0.42], [46.2, 0.66], ...curve([[46.2, 0.66], [47.2, 0.92], [48.2, 1.3], [49.2, 1.42], [50, 1.26], [50.6, 0.9], [50.95, 0.4], [51, 0]])],
      z0: PLATFORM, z: BRIDGE, colour: 'upper', receives: true, wall: 1.8,
    },
    { kind: 'block', half: curve([[43.7, 0], [43.72, 0.2], [44, 0.27], [46, 0.27], [46.5, 0.2], [46.6, 0]]), z0: BRIDGE, z: 19, colour: 'steel' },
    { kind: 'block', circle: [47.75, 0, 0.52], z0: BRIDGE, z: BRIDGE + 1, colour: 'upperLight' },
    { kind: 'block', half: [[48.95, 0], [48.95, 1.3], ...curve([[49.2, 1.3], [50, 1.14], [50.5, 0.78], [50.8, 0.34], [50.84, 0]])], z0: BRIDGE, z: BRIDGE + 1.4, colour: 'steel' },
    periscope(44.5, 36),
    periscope(45.3, 36),
    periscope(46.2, 36),
    ...hatch(51.6, 0, 0.55, PLATFORM),
    ...bofors(54, 0),
    // Forward: the 88 mm, the lids over the spare torpedoes, the forward boom on its cross-beam and the anchor gear.
    { kind: 'block', circle: [57.6, 0, 0.72], z0: DECK, z: DECK + 0.7, colour: 'steel', receives: true },
    ...deckGun({ x: 57.6, z: DECK + 0.4, dir: 0, barrelFt: 11.6, planLengthFt: FT, height: 4.4 }),
    { kind: 'block', circle: [57.35, -0.98, 0.26], z0: DECK, z: DECK + 1.4, colour: 'upperLight' },
    ...[-0.62, 0.62].map((y): Part => block([60.2, 62.4, y - 0.16, y + 0.16], DECK, 0.7)),
    ...hatch(63.3, 0, 0.5, DECK + 0.2),
    ...[-0.66, 0.02, 0.7].map((y): Part => block([70, 75.2, y - 0.22, y + 0.22], DECK, 0.7)),
    ...[72.4, 73.1].map(x => bollard(x, 1.32, DECK)),
    { kind: 'jib', from: [74.7, -1.36], to: [74.7, 1.36], z: DECK + 7, width: 0.16 },
    { kind: 'jib', from: [74.6, 1.3], to: [71.6, 0.12], z: DECK + 8, width: 0.16 },
    ...[-0.62, 0.02, 0.66].map((y): Part => block([76.1, 79, y - 0.22, y + 0.22], FOREDECK, 0.7)),
    ...hatch(82.5, 0.06, 0.5, FOREDECK + 0.2),
    ...[82.5, 83.15].map(x => bollard(x, 0.94, FOREDECK)),
    { kind: 'block', circle: [83.8, 0.1, 0.32], z0: FOREDECK, z: FOREDECK + 4, colour: 'upper' },
    { kind: 'block', circle: [83.8, -0.44, 0.24], z0: FOREDECK, z: FOREDECK + 1.6, colour: 'upperLight' },
    block([84.6, 85.5, -0.44, 0.44], FOREDECK, 1.4, 'upperLight'),
    block([87.4, 88.4, -0.4, 0.4], FOREDECK, 1),
    { kind: 'jib', from: [91.3, -0.42], to: [92.5, 0], z: FOREDECK + 4, width: 0.14 },
    { kind: 'jib', from: [91.3, 0.42], to: [92.5, 0], z: FOREDECK + 4, width: 0.14 },
    { kind: 'jib', from: [92.5, 0], to: [98.8, 0], z: FOREDECK + 2.4, width: 0.12 },
  ],
}
