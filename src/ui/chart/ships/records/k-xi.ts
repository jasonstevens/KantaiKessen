import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { deckGun, hatch, periscope } from './submarineParts.ts'

/**
 * The Dutch K XI class submarine, from the builder's plan from above of K XIII at 1 to 25 (Fijenoord; Nationaal Archief
 * 4.MST, 2234; `art/plans/README.md`), read over a grid of hundredths of her length, with the outside view at 1 to 50
 * (2235) for the heights. Her saddle tanks are awash at her waterline, so her outline is theirs, with the tanks' top
 * edge inside it and the slatted deck on her casing inside that. The hydroplanes and the screws, under water, and the
 * jackstays over her are left out.
 */
const FT = 218.8
const TANK = 2.2
const DECK = 5.5
const FOREDECK = 6.7
const BRIDGE = 12

const EDGE: Point[] = curve([[10, 0.1], [11.5, 0.33], [13, 0.54], [15, 0.8], [17, 1.04], [19, 1.27], [21.3, 1.46], [24, 1.58], [28, 1.74], [33, 1.9], [40, 2.05], [47, 2.1], [54, 2.1]])
/** The platform the gun's crew stand on swells out over the tanks on each side. */
const SWELL: Point[] = curve([[54, 2.1], [54.7, 2.2], [55.4, 2.48], [56.1, 2.66], [56.7, 2.7], [57.3, 2.66], [58, 2.46], [58.7, 2.2], [59.4, 2.08]])
const FORWARD: Point[] = curve([[59.4, 2.08], [63, 2.02], [67, 1.92], [72, 1.76], [76, 1.62], [78.8, 1.48]])
const BOW: Point[] = curve([[78.8, 1.48], [81.3, 1.24], [84, 0.98], [88, 0.8], [92, 0.6], [95, 0.38], [98, 0.14], [99.4, 0]])

const block = (rect: [number, number, number, number], z0: number, height: number, colour: 'deck' | 'steel' | 'upperLight' = 'steel', mirror = false): Part => ({ kind: 'block', rect, z0, z: z0 + height, colour, mirror })
const bollard = (x: number, y: number, z: number, mirror = true): Part => ({ kind: 'block', circle: [x, y, 0.15], z0: z, z: z + 1.4, colour: 'upperLight', mirror })
const TENDER: Point[] = curve([[30.6, 0], [30.62, 0.78], [31.4, 0.98], [32.6, 1.1], [33.6, 1.04], [34.4, 0.8], [35, 0.42], [35.35, 0]])
const tender = (k: number): Point[] => [...TENDER.map(([x, h]): Point => [32.9 + (x - 32.9) * k, -0.27 + h * k]), ...TENDER.map(([x, h]): Point => [32.9 + (x - 32.9) * k, -0.27 - h * k]).reverse()]

export const kXi: ShipRecord = {
  name: 'K XI class',
  asOf: 'K XIII as completed, 1926',
  planLengthFt: FT,
  hull: curve([
    [0, 0.05], [1, 0.26], [2, 0.44], [3, 0.55], [4, 0.62], [6, 0.86], [8, 1.17], [10, 1.5], [12, 1.8], [14, 2.05], [16, 2.27], [18, 2.49], [21, 2.82], [25, 3.36], [30, 3.82], [35, 4.12], [40, 4.32], [45, 4.43], [50, 4.46],
    [55, 4.38], [60, 4.18], [65, 3.86], [70, 3.48], [75, 3.08], [80, 2.7], [85, 2.25], [90, 1.78], [93, 1.4], [95, 1.1], [97, 0.72], [99, 0.26], [100, 0],
  ], 3),
  hullZ: 1.5,
  parts: [
    {
      kind: 'deck', id: 'tanks', surface: 'steel', z0: 1, z: TANK,
      half: [[8.7, 0], ...curve([[8.72, 0.04], [10, 0.64], [12, 1.22], [14, 1.64], [17, 2.1], [20, 2.46], [25, 2.94], [30, 3.29], [35, 3.56], [40, 3.76], [47, 3.86], [55, 3.79], [60, 3.6], [66, 3.27], [70, 3], [75, 2.66], [80, 2.31], [85, 1.96], [90, 1.56], [94, 1.08], [97, 0.56], [99.5, 0]])],
    },
    { kind: 'deck', id: 'casing', surface: 'steel', z0: 2, z: DECK, half: [[9.4, 0], ...EDGE, ...SWELL.slice(1), ...FORWARD.slice(1), [78.8, 0]] },
    { kind: 'deck', id: 'foredeck', surface: 'steel', z0: 2, z: FOREDECK, half: [[78.8, 0], ...BOW] },
    { kind: 'deck', id: 'slats', surface: 'planking', z0: DECK - 0.4, z: DECK + 0.3, half: [[13.5, 0], ...[...EDGE, ...SWELL.slice(1), ...FORWARD.slice(1)].filter(([x]) => x >= 13.5).map(([x, y]): Point => [x, y - 0.13]), [78.8, 0]] },
    { kind: 'deck', id: 'foreslats', surface: 'planking', z0: FOREDECK - 0.4, z: FOREDECK + 0.3, half: [[79, 0], ...BOW.filter(([x]) => x > 79 && x < 91.8).map(([x, y]): Point => [x, y - 0.12]), [91.8, 0]] },
    // Aft: the bitts, the telephone buoy, the capstan, the after boom to starboard and the tender in her chocks.
    ...[17.15, 17.8].map(x => bollard(x, 0.84, DECK)),
    { kind: 'block', circle: [19.5, 0.12, 0.6], z0: DECK, z: DECK + 1, colour: 'upperLight' },
    { kind: 'block', circle: [19.5, 0.12, 0.22], z0: DECK + 1, z: DECK + 1.5, colour: 'steel' },
    { kind: 'block', circle: [21.35, -0.84, 0.29], z0: DECK, z: DECK + 1.8, colour: 'upperLight' },
    block([21.7, 22.4, -0.5, 0.05], DECK, 0.7),
    { kind: 'jib', from: [25.9, 1.28], to: [28.8, 1.28], z: DECK + 5, width: 0.18 },
    { kind: 'block', poly: tender(1), z0: DECK, z: DECK + 2.6, colour: 'boat' },
    { kind: 'block', poly: tender(0.84), z0: DECK + 2.5, z: DECK + 2.7, colour: 'deck' },
    block([36.7, 37.3, -0.75, 0.42], DECK, 0.6),
    ...hatch(38.05, 0.05, 0.62, DECK + 0.2),
    { kind: 'block', circle: [37.7, 1.72, 0.23], z0: DECK, z: DECK + 1.4, colour: 'upperLight' },
    // The bridge: a long fairwater pointed at both ends, screened round, with the periscopes' casing in it.
    {
      kind: 'block', id: 'bridge', z0: DECK, z: BRIDGE, colour: 'steel', receives: true, wall: 3.6,
      half: curve([[40.9, 0], [41.6, 0.14], [43, 0.54], [44.4, 0.98], [45.8, 1.28], [47.2, 1.42], [48.4, 1.4], [49.6, 1.18], [50.8, 0.76], [51.8, 0.26], [52.2, 0]]),
    },
    { kind: 'block', circle: [42.05, 0, 0.3], z0: BRIDGE, z: BRIDGE + 1.6, colour: 'upperLight' },
    { kind: 'block', half: curve([[43.8, 0], [44, 0.16], [44.8, 0.28], [46, 0.32], [47, 0.24], [47.3, 0]]), z0: BRIDGE, z: 17.8, colour: 'upper' },
    { kind: 'block', circle: [47.95, 0, 0.42], z0: BRIDGE, z: BRIDGE + 1.2, colour: 'upperLight' },
    { kind: 'block', circle: [49.75, 0.18, 0.27], z0: BRIDGE, z: BRIDGE + 4, colour: 'upperLight' },
    { kind: 'block', circle: [49.7, 0.7, 0.2], z0: BRIDGE, z: BRIDGE + 3.4, colour: 'upperLight' },
    { kind: 'block', circle: [51.15, 0, 0.22], z0: BRIDGE, z: BRIDGE + 3, colour: 'upperLight' },
    periscope(45.6, 31),
    periscope(46.75, 31),
    { kind: 'mast', x: 44.1, y: 0, legs: [], z: 48, platform: 0.12, platformZ: 27 },
    // Forward: the 88 mm on its platform, the hatches, the ventilators' heads, and the forward boom to starboard.
    { kind: 'block', half: [[54.7, 0], ...curve([[54.75, 0.12], [55.6, 0.62], [56.5, 0.8], [57.4, 0.64], [58.3, 0.14], [58.35, 0]])], z0: DECK, z: DECK + 1.6, colour: 'steel', receives: true },
    ...deckGun({ x: 56.6, z: DECK + 1.4, dir: 0, barrelFt: 11.6, planLengthFt: FT, height: 4.8 }),
    block([56.7, 57.4, -1.5, -0.95], DECK + 1.6, 1, 'upperLight'),
    { kind: 'block', circle: [56.65, 1.36, 0.27], z0: DECK + 1.6, z: DECK + 2.8, colour: 'upperLight' },
    ...hatch(59.55, 0, 0.62, DECK + 0.2),
    ...hatch(52.3, -0.4, 0.27, DECK),
    ...hatch(58.45, 0.38, 0.27, DECK),
    ...hatch(63.35, 0.34, 0.3, DECK + 0.2),
    ...[60.65, 61.3].map(x => bollard(x, -1.66, DECK, false)),
    ...[61.6, 62.4].map(x => bollard(x, 1.66, DECK, false)),
    { kind: 'block', circle: [60.6, 1.7, 0.2], z0: DECK, z: DECK + 1.4, colour: 'upperLight' },
    ...hatch(67.55, -0.38, 0.27, DECK + 0.2),
    ...hatch(69.45, 0.1, 0.6, DECK + 0.2),
    block([68, 69.7, 0.75, 1.32], DECK, 0.7, 'deck', true),
    { kind: 'jib', from: [71.2, 1.4], to: [74.5, 1.4], z: DECK + 5, width: 0.18 },
    { kind: 'block', half: curve([[73.9, 0], [74, 0.42], [74.25, 0.52], [74.6, 0.26], [74.95, 0]]), z0: DECK, z: DECK + 1.8, colour: 'steel' },
    ...hatch(80.1, 0.3, 0.27, FOREDECK),
    ...[80.45, 81.1].map(x => bollard(x, 0.92, FOREDECK)),
    { kind: 'block', circle: [82.4, -0.1, 0.29], z0: FOREDECK, z: FOREDECK + 2, colour: 'upperLight' },
    block([82.75, 83.7, -0.52, 0.32], FOREDECK, 0.6, 'deck'),
    ...hatch(84.3, 0, 0.29, FOREDECK),
    block([92, 93.6, -0.14, 0.14], FOREDECK, 1, 'upperLight'),
  ],
}
