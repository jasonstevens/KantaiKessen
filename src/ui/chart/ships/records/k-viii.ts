import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { deckGun, hatch, periscope } from './submarineParts.ts'

/**
 * The Dutch K VIII class submarine, from the builder's plan from above of K X at 1 to 20 (De Schelde, Vlissingen, April
 * 1924; Nationaal Archief 4.MST, 2203; `art/plans/README.md`), read over a grid of hundredths of her length, with the
 * outside view at 1 to 40 (2202) for the heights. Her saddle tanks are awash at her waterline, so her outline is theirs,
 * with the tanks' top edge inside it and her casing, plated and pierced along its edge, inside that. What the plan dots
 * lies under the plating. The hydroplanes and the screws, under water, and the jackstays over her are left out.
 */
const FT = 211.3
const TANK = 2.2
const DECK = 5.2
const BRIDGE = 11.6

const EDGE: Point[] = [
  ...curve([[10.6, 0.1], [12, 0.34], [14.5, 0.7], [18, 1.03], [22, 1.34], [25, 1.54], [28, 1.7], [33, 1.91], [38, 2.02], [42, 2.07], [54, 2.07]]),
  ...curve([[54, 2.07], [54.8, 2.18], [55.7, 2.46], [56.5, 2.68], [57.3, 2.74], [58.1, 2.68], [58.9, 2.44], [59.7, 2.16], [60.4, 2.04]]).slice(1),
  ...curve([[60.4, 2.04], [64, 1.94], [70, 1.72], [77.5, 1.36], [84.3, 1.02], [90, 0.72], [92.4, 0.46], [95.5, 0.28], [98.5, 0.08], [99.4, 0]]).slice(1),
]
const block = (rect: [number, number, number, number], height: number, colour: 'deck' | 'steel' | 'upperLight' = 'steel', mirror = false): Part => ({ kind: 'block', rect, z0: DECK, z: DECK + height, colour, mirror })
const bollards = (x: number, y: number): Part[] => [x - 0.27, x + 0.27].map((at): Part => ({ kind: 'block', circle: [at, y, 0.15], z0: DECK, z: DECK + 1.4, colour: 'upperLight', mirror: true }))

export const kViii: ShipRecord = {
  name: 'K VIII class',
  asOf: 'K X as completed, 1924',
  planLengthFt: FT,
  hull: curve([
    [0, 0.05], [1, 0.27], [2, 0.44], [3, 0.55], [4, 0.6], [5, 0.7], [7, 0.96], [9, 1.24], [12, 1.62], [15, 1.96], [18, 2.29], [21, 2.62], [25, 3.1], [30, 3.6], [35, 3.95], [40, 4.18], [45, 4.32], [50, 4.36],
    [55, 4.29], [60, 4.12], [65, 3.86], [70, 3.52], [75, 3.08], [80, 2.58], [85, 2.03], [90, 1.36], [93, 0.95], [96, 0.52], [98.5, 0.19], [100, 0],
  ], 3),
  hullZ: 1.5,
  parts: [
    {
      kind: 'deck', id: 'tanks', surface: 'steel', z0: 1, z: TANK,
      half: [[9.8, 0], ...curve([[9.85, 0.05], [11, 0.5], [13, 1.12], [15, 1.58], [19.2, 2.2], [25, 2.74], [30, 3.1], [35, 3.46], [42.2, 3.76], [50, 3.86], [57, 3.74], [63.8, 3.42], [71, 2.94], [78, 2.36], [86.5, 1.62]]), [86.5, 0]],
    },
    { kind: 'deck', id: 'casing', surface: 'steel', z0: 2, z: DECK, half: [[9.9, 0], ...EDGE] },
    // Aft: the towing gear, the telephone buoy, the bitts, the exhaust valves, the boom to port and the engine room hatch.
    block([12, 13.2, -0.1, 0.1], 1.2, 'upperLight'),
    { kind: 'block', circle: [13.8, 0.03, 0.46], z0: DECK, z: DECK + 1.4, colour: 'steel' },
    { kind: 'block', circle: [18.75, -0.62, 0.24], z0: DECK, z: DECK + 1.8, colour: 'upperLight' },
    { kind: 'block', circle: [21.35, 0.06, 0.62], z0: DECK, z: DECK + 1, colour: 'upperLight' },
    { kind: 'block', circle: [21.35, 0.06, 0.24], z0: DECK + 1, z: DECK + 1.5, colour: 'steel' },
    ...bollards(22.85, 1.08),
    block([24.4, 28, -0.42, 0.72], 0.5, 'deck'),
    { kind: 'block', circle: [28.1, -1.2, 0.2], z0: DECK, z: DECK + 1.6, colour: 'upperLight' },
    ...[-0.5, 0.62].map((y): Part => ({ kind: 'block', circle: [28.95, y, 0.38], z0: DECK, z: DECK + 1.1, colour: 'upperLight' })),
    block([30.7, 37.7, 0.72, 1.66], 0.5, 'deck'),
    { kind: 'block', rect: [39.45, 40.7, -2.75, -2.05], z0: DECK - 0.8, z: DECK, colour: 'deck' },
    { kind: 'jib', from: [40.05, -1.62], to: [37.3, -1.62], z: DECK + 5, width: 0.18 },
    ...hatch(40.05, 0, 0.7, DECK + 0.2),
    block([40.2, 42.05, 1.3, 1.92], 0.5, 'deck'),
    block([43.5, 44.4, 1.3, 1.92], 0.5, 'deck', true),
    // The bridge: a long fairwater pointed at both ends, screened round, with the periscopes' casing in it.
    {
      kind: 'block', id: 'bridge', z0: DECK, z: BRIDGE, colour: 'steel', receives: true, wall: 3.6,
      half: curve([[42.2, 0], [43, 0.2], [44.4, 0.62], [46, 1.1], [47.6, 1.42], [49.2, 1.5], [50.6, 1.34], [51.8, 0.98], [52.8, 0.44], [53.35, 0]]),
    },
    { kind: 'block', circle: [44, 0, 0.27], z0: BRIDGE, z: BRIDGE + 1.6, colour: 'upperLight' },
    { kind: 'block', half: curve([[44.9, 0], [45.1, 0.18], [46, 0.32], [47.4, 0.36], [48.4, 0.24], [48.7, 0]]), z0: BRIDGE, z: 17.2, colour: 'upper' },
    { kind: 'block', circle: [49.4, 0, 0.44], z0: BRIDGE, z: BRIDGE + 1.2, colour: 'upperLight' },
    { kind: 'block', circle: [50.75, 0.22, 0.24], z0: BRIDGE, z: BRIDGE + 4, colour: 'upperLight' },
    { kind: 'block', circle: [51.3, 0.42, 0.24], z0: BRIDGE, z: BRIDGE + 3.2, colour: 'upperLight' },
    { kind: 'block', circle: [52.25, 0, 0.24], z0: BRIDGE, z: BRIDGE + 2, colour: 'upperLight' },
    periscope(46.95, 31),
    periscope(48.1, 31),
    { kind: 'mast', x: 45.5, y: 0, legs: [], z: 38, platform: 0.14, platformZ: 27 },
    // Forward: the 88 mm on its platform, the hatches, the bitts and the anchor gear.
    { kind: 'block', half: [[55, 0], ...curve([[55.05, 0.1], [56, 0.66], [57, 0.88], [57.9, 0.68], [58.8, 0.14], [58.85, 0]])], z0: DECK, z: DECK + 1.6, colour: 'steel', receives: true },
    ...deckGun({ x: 57, z: DECK + 1.4, dir: 0, barrelFt: 11.6, planLengthFt: FT, height: 4.8 }),
    { kind: 'block', rect: [56.7, 57.9, -1.62, -1], z0: DECK + 1.6, z: DECK + 2.4, colour: 'upperLight' },
    block([55.5, 56.4, 1.3, 1.92], 0.5, 'deck'),
    ...hatch(61.6, 0, 0.66, DECK + 0.2),
    { kind: 'block', circle: [60.6, -1.06, 0.17], z0: DECK, z: DECK + 1.6, colour: 'upperLight' },
    ...bollards(63.35, 1.62),
    ...hatch(65, 0, 0.36, DECK + 0.2),
    { kind: 'block', circle: [69.2, 0.36, 0.22], z0: DECK, z: DECK + 1, colour: 'upperLight' },
    { kind: 'block', rect: [73.1, 74.35, -0.36, 0.5], z0: DECK, z: DECK + 1.2, colour: 'upperLight' },
    { kind: 'block', rect: [73.95, 75.2, -2.1, -1.42], z0: DECK - 0.8, z: DECK, colour: 'deck' },
    { kind: 'block', circle: [74.55, -0.86, 0.2], z0: DECK, z: DECK + 1.6, colour: 'upperLight' },
    { kind: 'block', half: curve([[76, 0], [76.1, 0.5], [76.4, 0.56], [76.55, 0.3], [76.6, 0]]), z0: DECK, z: DECK + 1.4, colour: 'steel' },
    { kind: 'block', circle: [77.85, 0.05, 0.42], z0: DECK, z: DECK + 2, colour: 'steel' },
    { kind: 'block', circle: [79.8, 0.05, 0.2], z0: DECK, z: DECK + 1, colour: 'upperLight' },
    ...bollards(83.85, 0.7),
    { kind: 'block', circle: [85.35, -0.42, 0.24], z0: DECK, z: DECK + 2, colour: 'upperLight' },
    block([90.8, 92.3, -0.2, 0.2], 1.2, 'steel'),
    ...hatch(95.3, 0, 0.2, DECK),
    ...hatch(96.35, 0, 0.26, DECK),
  ],
}
