import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './fittings.ts'

/** Her upper deck, above the water. */
const UPPER = 15.4

/** A mine rail down both sides through a few points. */
const rail = (...read: Point[]): Part[] => {
  const points = curve(read, 4)
  return points.slice(1).flatMap((to, i): Part[] => [1, -1].map((s): Part => ({ kind: 'jib', from: [points[i]![0], points[i]![1] * s], to: [to[0], to[1] * s], z: UPPER + 0.5, width: 0.09, light: true, casts: false })))
}

/** A light gun in its round tub on a pedestal, trained out over the side. */
const lightGun = (x: number, y: number, r: number, z: number, length: number, dir: number): Part[] => [
  { kind: 'block', circle: [x, y, r * 0.5], z0: UPPER, z, colour: 'upper', mirror: true },
  { kind: 'tub', x, y, r, z0: z, z: z + 3, mirror: true },
  { kind: 'gun', x, y, r: 0.4, dir, length, z: z + 5.4, mirror: true },
]

/** The arched gantry that crosses her from side to side over the mine rails. */
const arch = (x: number): Part[] => [
  { kind: 'block', rect: [x - 0.18, x + 0.18, -6.6, 6.6], z0: 24, z: 25.4, colour: 'upperLight' },
  ...[3.6, 6.4].map((y): Part => ({ kind: 'block', rect: [x - 0.45, x + 0.45, y - 0.16, y + 0.16], z0: UPPER, z: 24, colour: 'upper', mirror: true })),
]

/**
 * The minelayer Okinoshima, from the shaded plan and side view in ONI 41-42 of June 1943 (`art/plans/README.md`): a
 * cruiser's twin 14 cm mount at each end, a catapult down the middle before the crane mast, and four mine rails run
 * out to a square stern. Her hull is the plan's outline by `scripts/tracePlan.ts`; what stands on her is read off the
 * plan over a grid of hundredths of her length, as simple shapes, and its height off the side view by its scale of
 * feet. The plan is a shaded photograph of a model: it doesn't say how her decks were finished, so they are bare steel.
 */
export const okinoshima: ShipRecord = {
  name: 'Okinoshima',
  asOf: 'as in the manual of June 1943',
  planLengthFt: 405,
  hull: [[0, 0], [0, 3.52], [0.2, 3.54], [0.7, 3.59], [1.5, 3.69], [3, 3.88], [5, 4.14], [8, 4.52], [12, 5], [16, 5.37], [20, 5.67], [25, 5.97], [30, 6.2], [35, 6.36], [40, 6.46], [45, 6.52], [50, 6.5], [55, 6.4], [60, 6.27], [65, 6.08], [70, 5.78], [75, 5.31], [80, 4.68], [84, 4.08], [88, 3.45], [91, 2.95], [94, 2.4], [96, 1.99], [97, 1.74], [98, 1.38], [99, 0.84], [99.5, 0.48], [99.85, 0.17], [100, 0]],
  hullZ: 15,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 15, z: UPPER, hull: { from: 0, to: 100, inset: 0.1 } },
    ...rail([0.3, 3.1], [1, 2.75], [2, 2.65], [4, 2.8], [12, 3.95], [20, 4.72], [27, 4.95], [35, 5], [53.6, 5]),
    ...rail([1, 3.3], [2, 3.15], [4, 3.3], [12, 4.42], [20, 5.2], [27, 5.42], [35, 5.48], [53.6, 5.48]),

    // The stern gear, and the after twin 14 cm mount.
    { kind: 'block', rect: [0.02, 0.32, -0.85, 0.85], z0: UPPER, z: 18, colour: 'upper' },
    { kind: 'block', rect: [2.3, 2.85, -0.45, 0.4], z0: UPPER, z: 17, colour: 'upperLight' },
    ...[7.05, 8.85].map((x): Part => ({ kind: 'block', rect: [x, x + 0.75, -1.2, 1.15], z0: UPPER, z: 19.6, colour: 'upper' })),
    { kind: 'turret', dir: 180, half: [[14.3, 0], [14.35, 1.12], [14.85, 1.45], [16.6, 1.45], [16.95, 1.25], [16.95, 0]], barbette: [15.7, 1.05], barrels: [-0.45, 0.45], muzzle: 11, z0: UPPER, barbetteZ: 16.4, z: 24, barrelZ: 20.8, barrelWidth: 0.22 },

    // The after house, its rangefinder tower, and the crane's great tripod mast with its jib topped up.
    { kind: 'block', half: [[19.4, 0], [19.4, 0.75], [20.1, 0.75], [23, 3], [23, 3.25], [24.5, 4], [26.1, 4.05], [26.9, 3.35], [27.4, 2.2], [27.65, 0]], z0: UPPER, z: 23, colour: 'upper', receives: true },
    { kind: 'block', circle: [18.9, 0, 0.6], z0: UPPER, z: 27.6, colour: 'upper' },
    { kind: 'tub', x: 18.65, y: 0, r: 1.05, z0: 27.6, z: 30.2 },
    { kind: 'block', rect: [18.35, 18.95, -0.45, 0.45], z0: 28, z: 34.5, colour: 'upperLight' },
    { kind: 'block', rect: [23.05, 24.5, 1.65, 3.2], z0: 23, z: 29.6, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [24.6, 26.3, -1.7, 1.7], z0: 23, z: 29.6, colour: 'upper', receives: true },
    { kind: 'mast', x: 23.75, y: 0, legs: [[22.1, -2.4], [22.1, 2.4], [25, 0]], z: 108, platform: 0.9, platformZ: 83 },
    { kind: 'jib', from: [25.2, 0], to: [27.2, 0], z: 93, width: 0.34, light: true },
    { kind: 'block', circle: [30.9, -3.25, 0.5], z0: UPPER, z: 18, colour: 'upperLight' },
    { kind: 'block', poly: [[16.2, -3.6], [18.6, -2.45], [18.35, -2.05], [16, -3.2]], z0: UPPER, z: 18.6, colour: 'boat', mirror: true },
    { kind: 'block', poly: [[21.3, 3.1], [22.5, 3.7], [22.35, 4], [21.15, 3.4]], z0: UPPER, z: 18, colour: 'upperLight' },

    // The catapult on its pedestal, and the first of the two arches over the mine rails.
    { kind: 'block', circle: [33.2, 0, 1.25], z0: UPPER, z: 24, colour: 'upper', receives: true },
    { kind: 'catapult', x0: 27.2, x1: 42.5, y: 0, width: 1.2, z: 28 },
    ...arch(43.2),

    // The funnel on its house, four light guns in tubs round it, and the wireless house abaft the bridge.
    { kind: 'block', half: [[43.7, 0], [43.7, 3.2], [44.4, 3.75], [49.2, 3.75], [52.3, 1.4], [52.3, 0]], z0: UPPER, z: 23, colour: 'upper', receives: true },
    { kind: 'block', rect: [45.3, 47.4, -1.6, 1.6], z0: 23, z: 26.6, colour: 'upper', receives: true },
    { kind: 'block', rect: [45, 46.7, 2.75, 3.4], z0: 23, z: 24.6, colour: 'upperLight' },
    { kind: 'funnel', circle: [47.7, 0.1, 1.15], z: 45.5, blackTop: true, grating: true },
    ...lightGun(50, 3.15, 1.2, 29.4, 1.3, 125),
    { kind: 'block', half: [[51.95, 0], [51.95, 1.7], [52.15, 2.7], [52.6, 3], [53, 2.6], [53.05, 0]], z0: UPPER, z: 32, colour: 'upper', receives: true },
    { kind: 'block', rect: [52.1, 52.9, -1.2, 1.1], z0: 32, z: 35.6, colour: 'upperLight' },
    ...arch(51.5),

    // The 8 cm high-angle guns abreast, on the bridge structure's lowest deck.
    { kind: 'block', half: [[54, 0], [54, 2.5], [56.4, 3.7], [59.2, 4.5], [64.2, 4.5], ...curve([[64.2, 4.62], [65, 4.85], [66, 4.62]]), [69.8, 4.4], [70.4, 4.15], [74.6, 2], [75.1, 1.3], [75.1, 0]], z0: UPPER, z: 23.2, colour: 'steel', receives: true },
    ...[1, -1].flatMap((s): Part[] => [
      { kind: 'tub', x: 54.8, y: s * 4.3, r: 1.52, z0: 23.2, z: 26 },
      { kind: 'gun', x: 54.8, y: s * 4.3, r: 0.62, dir: 0, length: 2, z: 28.4 },
    ]),
    { kind: 'block', circle: [54.55, 0.1, 0.4], z0: 23.2, z: 27, colour: 'upperLight' },
    { kind: 'block', poly: [[74.5, 0.6], [74.85, 0.5], [74.9, 1.4], [74.6, 1.55]], z0: 23.2, z: 26, colour: 'upperLight', mirror: true },

    // The bridge: its deckhouse, the tower with three round lookout platforms, the wheelhouse and the two directors.
    { kind: 'block', half: [[59.8, 0], [59.8, 2.6], [70, 2.6], [71.9, 1.8], [72.8, 0.9], [72.8, 0]], z0: 23.2, z: 31, colour: 'upper', receives: true },
    { kind: 'block', half: [[60.2, 0], [60.2, 1.9], [63.8, 1.9], [63.8, 0]], z0: 31, z: 34.4, colour: 'upperLight', receives: true },
    { kind: 'block', half: [[63.1, 0], [63.1, 1.6], [68, 2.05], [70.7, 1.3], [70.7, 0]], z0: 31, z: 38.5, colour: 'upper', receives: true },
    ...[2.55, -2.55].map((y): Part => ({ kind: 'block', circle: [67.95, y, 0.45], z0: 31, z: 38, colour: 'upperLight' })),
    { kind: 'block', capsule: [64.65, 65.45, -3.2, 3.2], z0: 30.4, z: 33, colour: 'upper', receives: true },
    { kind: 'tub', x: 63.75, y: 0, r: 1.05, z0: 38.5, z: 41.6 },
    { kind: 'tub', x: 66.55, y: -1.2, r: 1.22, z0: 38.5, z: 41 },
    { kind: 'tub', x: 66.55, y: 1.2, r: 1.22, z0: 38.5, z: 41 },
    { kind: 'block', half: [[67.6, 0], [67.6, 1.3], [70.75, 1.25], [70.75, 0]], z0: 38.5, z: 42.8, colour: 'upperLight', wall: 0.16, receives: true },
    { kind: 'block', circle: [65.05, 0, 0.78], z0: 38.5, z: 52.4, colour: 'upper' },
    { kind: 'block', circle: [65.05, 0, 0.45], z0: 52.4, z: 53.6, colour: 'upperLight' },
    { kind: 'block', circle: [68.1, 0, 0.78], z0: 38.5, z: 50, colour: 'upper' },
    { kind: 'block', circle: [68.1, 0, 0.45], z0: 50, z: 51.2, colour: 'upperLight' },
    { kind: 'mast', x: 60.3, y: 0, legs: [[59.8, -1.6], [59.8, 1.6], [61.9, 0]], z: 91, platform: 0.25, platformZ: 80 },

    // The forward twin 14 cm mount, the capstans and cables, and the bollards along the forecastle's sides.
    { kind: 'turret', dir: 0, half: [[76.95, 0], [76.95, 1.4], [78.9, 1.4], [79.5, 1.05], [79.55, 0]], barbette: [78.2, 1.05], barrels: [-0.45, 0.45], muzzle: 82.9, z0: UPPER, barbetteZ: 16.4, z: 24.4, barrelZ: 21, barrelWidth: 0.22 },
    { kind: 'block', circle: [85.55, 0.8, 0.38], z0: UPPER, z: 19, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'upper', points: [[85.95, 0.55], [91.6, 1.05]] },
    { kind: 'chain', on: 'upper', points: [[85.95, -0.55], [91.6, -1.05]] },
    { kind: 'block', capsule: [91.55, 92.75, 0.78, 1.28], z0: UPPER, z: 16.6, colour: 'upper', mirror: true },
    { kind: 'block', circle: [88.25, 0, 0.2], z0: UPPER, z: 17.6, colour: 'upperLight' },
    ...([[6.1, 3.75], [12.4, 4.6], [80.4, 4.2], [84.4, 3.6], [87, 3.15], [91.2, 2.55]] as const).flatMap(([x, y]): Part[] => [x - 0.35, x + 0.35].map((at): Part => ({ kind: 'block', circle: [at, y, 0.17], z0: UPPER, z: 17.6, colour: 'upperLight', mirror: true }))),
  ],
}
