import type { Part, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { coveredBoat, coveredBoatAcross, highAngleTwin } from './fittings.ts'

const LENGTH_FT = 520
/** Her one flush upper deck, above the water. */
const UPPER = 25.7

/** Three drums side by side in a rack, from the first's station. */
const drums = (x: number, y: number): Part[] => [
  { kind: 'block', rect: [x - 0.8, x + 3.55, y - 0.65, y + 0.65], z0: UPPER, z: 27, colour: 'steel', receives: true },
  ...[0, 1.38, 2.76].map((d): Part => ({ kind: 'block', circle: [x + d, y, 0.6], z0: 27, z: 31, colour: 'upper' })),
]

/** One of the three cargo winches at the foot of the foremast. */
const winch = (y: number): Part[] => [
  { kind: 'block', rect: [69.3, 71.4, y - 1, y + 1], z0: UPPER, z: 27, colour: 'steel' },
  { kind: 'block', rect: [69.45, 70.3, y - 0.8, y + 0.8], z0: 27, z: 30, colour: 'upper' },
  { kind: 'block', rect: [70.45, 71.1, y - 1.05, y + 1.05], z0: 27, z: 29.6, colour: 'upperLight' },
]

/**
 * The repair ship Akashi, from the Navy Technical Department's general arrangement at 1/400, dated 16 May 1940
 * (`art/plans/README.md`): one flush deck with workshops on it, two funnels, a tower crane amidships and derricks at
 * both masts. The hull is the upper deck plan's outline by `scripts/tracePlan.ts`; what stands on her is read off the
 * plan over a grid of hundredths of her length, as simple shapes, and its height off the inboard profile. The breadth
 * of her upper bridges, which the plan doesn't draw, is off the sheet's section through them.
 *
 * The sheet lists two twin 25 mm mounts and draws them nowhere, so they are left out; it doesn't say how the deck was
 * finished, so it is bare steel.
 */
export const akashi: ShipRecord = {
  name: 'Akashi',
  asOf: 'as in the plan of May 1940',
  planLengthFt: LENGTH_FT,
  hull: [[0, 0], [0.08, 0.72], [0.3, 1.3], [0.6, 1.76], [1, 2.2], [2, 2.88], [3.5, 3.54], [5, 4.05], [7, 4.57], [10, 5.1], [15, 5.58], [20, 5.88], [25, 6.1], [30, 6.27], [35, 6.41], [40, 6.53], [45, 6.61], [50, 6.63], [55, 6.56], [60, 6.46], [65, 6.29], [70, 6], [75, 5.51], [80, 4.88], [85, 4.14], [90, 3.24], [94, 2.41], [97, 1.71], [98, 1.46], [98.6, 1.31], [99.1, 1.15], [99.5, 0.93], [99.8, 0.6], [99.95, 0.3], [100, 0]],
  hullZ: 25,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 25, z: UPPER, hull: { from: 0, to: 100, inset: 0.1 } },

    // The stern: the after capstan with its cable, and the after twin 12.7 cm mount in its bulwark.
    { kind: 'chain', on: 'upper', points: [[6.4, -0.05], [1.8, -0.5]] },
    { kind: 'block', capsule: [0.75, 1.95, -0.82, -0.28], z0: UPPER, z: 26.6, colour: 'upper' },
    { kind: 'block', circle: [6.8, 0, 0.62], z0: UPPER, z: 26.6, colour: 'steel' },
    { kind: 'block', circle: [6.8, 0, 0.36], z0: 26.6, z: 29, colour: 'upperLight' },
    { kind: 'tub', x: 15.8, y: 0, r: 2.08, z0: UPPER, z: 29 },
    ...highAngleTwin(15.8, 180, 26.6, LENGTH_FT),

    // The after house with the after funnel, and the mainmast with its derrick.
    { kind: 'block', half: [[18.15, 0], [18.15, 0.75], [20.2, 1.95], [24.6, 1.95], [25.9, 1.25], [28.75, 1.25], [28.75, 0]], z0: UPPER, z: 33.2, colour: 'upper', receives: true },
    { kind: 'block', rect: [18.9, 21, -0.6, 0.6], z0: 33.2, z: 35, colour: 'upperLight' },
    { kind: 'funnel', circle: [24.7, 0, 1.5], z: 49, blackTop: true },
    { kind: 'mast', x: 27.9, y: 0, legs: [[25.9, 1.05], [25.9, -1.05]], z: 112, platform: 0.45, platformZ: 62 },
    { kind: 'jib', from: [28, 0], to: [35.8, 0], z: 66, width: 0.36 },

    // Her boats between the funnels, some of them stowed at a slant.
    coveredBoatAcross([27.05, -3.25], [33.2, -5.35], 1.5, 27, 32),
    coveredBoatAcross([31.3, -2.62], [38, -3.6], 1.7, 27, 33),
    coveredBoat(31.5, 37.85, -1, 1.65, 27, 33),
    coveredBoat(31.5, 37.7, 1.02, 1.6, 27, 33),
    coveredBoatAcross([30.95, 2.72], [37.5, 4.05], 1.75, 27, 33),
    coveredBoatAcross([25.85, 3.55], [32.5, 5.05], 1.4, 27, 32),
    ...drums(34.95, -5.45),
    ...drums(36.6, 5.35),
    { kind: 'block', rect: [38.45, 39.9, 3.5, 4.45], z0: UPPER, z: 29.5, colour: 'upperLight' },

    // The forward funnel, the smithy to starboard, and the skylights and trunks round them.
    { kind: 'block', rect: [38.85, 41.55, -1.15, 1.15], z0: UPPER, z: 28.5, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [39, 41.4, -1, 1], z: 49.5, blackTop: true },
    { kind: 'block', poly: [...curve([[42.15, 1.85], [42.25, 1.55], [42.55, 1.45]]), ...curve([[51.65, 1.45], [51.95, 1.55], [52.05, 1.85]]), ...curve([[52.05, 5.6], [51.95, 5.9], [51.65, 6]]), ...curve([[42.55, 6], [42.25, 5.9], [42.15, 5.6]])], z0: UPPER, z: 35, colour: 'upper', receives: true },
    ...[44, 46, 48].map((x): Part => ({ kind: 'block', rect: [x - 0.7, x + 0.7, 3.2, 4.25], z0: 35, z: 36.4, colour: 'upperLight' })),
    { kind: 'block', circle: [50.7, 3.55, 0.52], z0: 35, z: 40, colour: 'upperLight' },
    { kind: 'block', rect: [42.1, 43.9, -4.45, -3.1], z0: UPPER, z: 29.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [42.45, 43.55, -4.1, -3.45], z0: 29.5, z: 30.2, colour: 'upperLight' },
    { kind: 'block', rect: [42.1, 43.3, -0.55, 0], z0: UPPER, z: 29, colour: 'upperLight' },
    { kind: 'block', rect: [44.35, 47.5, -1.08, 1.02], z0: UPPER, z: 30, colour: 'upper', receives: true },
    { kind: 'block', rect: [44.7, 47.15, -0.72, 0.66], z0: 30, z: 30.8, colour: 'steel' },

    // The tower crane with its two jibs, the 30-ton lighter to port of it and the 15-metre launch.
    { kind: 'block', rect: [48.2, 51.4, -1, 1], z0: UPPER, z: 37, colour: 'upper', receives: true },
    { kind: 'block', rect: [48.9, 50.9, -0.75, 0.75], z0: 37, z: 53, colour: 'upper', receives: true },
    { kind: 'block', circle: [49.9, 0, 0.45], z0: 53, z: 61, colour: 'upperLight' },
    { kind: 'jib', from: [50.9, 0.45], to: [59.6, 0.12], z: 70, width: 0.2 },
    { kind: 'jib', from: [50.9, -0.45], to: [59.6, -0.12], z: 70, width: 0.2 },
    { kind: 'block', poly: [...curve([[49.4, -3.1], [48.1, -3.45], [47.3, -4.1], [47.1, -4.6], [47.3, -5.1], [48.1, -5.75], [49.4, -6.1]]), ...curve([[55.3, -6.05], [56.4, -5.6], [56.9, -4.6], [56.4, -3.6], [55.3, -3.12]])], z0: 26.4, z: 32, colour: 'boat', receives: true },
    { kind: 'block', rect: [49.6, 54.8, -5.6, -3.6], z0: 32, z: 32.4, colour: 'steel' },
    coveredBoat(52, 62.5, -2.02, 1.85, 27, 34.6),
    { kind: 'block', rect: [53, 55.4, -2.55, -1.5], z0: 34.6, z: 36.6, colour: 'upperLight' },
    { kind: 'block', rect: [57.4, 59.2, -2.4, -1.65], z0: 34.6, z: 37, colour: 'upper' },

    // The stowage to starboard, the after of the fore hatches, and the gear at the foremast's foot.
    { kind: 'block', rect: [52.85, 59.95, 1.7, 5.55], z0: UPPER, z: 27.6, colour: 'steel', receives: true },
    { kind: 'block', rect: [53.1, 59.7, 1.95, 5.3], z0: 27.6, z: 28, colour: 'boat' },
    { kind: 'block', rect: [61.15, 63.2, -0.8, 0.85], z0: UPPER, z: 28.8, colour: 'steel' },
    { kind: 'block', rect: [61.35, 63, -0.6, 0.65], z0: 28.8, z: 29.4, colour: 'boat' },
    { kind: 'block', rect: [64.45, 66.75, -4.08, -2.05], z0: UPPER, z: 28.4, colour: 'upper', receives: true },
    { kind: 'block', rect: [64.8, 66.4, -3.75, -2.4], z0: 28.4, z: 29.2, colour: 'upperLight' },
    coveredBoat(65.1, 70.8, -4.98, 1.6, 27.5, 32),
    coveredBoat(65.1, 70.9, 5, 1.6, 27.5, 32),
    ...winch(-2.55),
    ...winch(0),
    ...winch(2.55),
    { kind: 'jib', from: [72.2, -2.6], to: [64, -0.95], z: 58, width: 0.24, light: true },
    { kind: 'jib', from: [72.2, 0], to: [61.8, 0], z: 69, width: 0.34 },
    { kind: 'jib', from: [72.2, 2.6], to: [64, 0.98], z: 58, width: 0.24, light: true },
    { kind: 'block', circle: [72.35, 2.6, 0.28], z0: UPPER, z: 58, colour: 'upperLight', mirror: true },

    // The bridge in its three steps, the 4.5-metre rangefinder on top, and the foremast with the searchlight.
    { kind: 'block', half: [[72.35, 0], [72.35, 3.15], [77.9, 3.15], [78.7, 2.6], [81.95, 0.72], [81.95, 0]], z0: UPPER, z: 32.6, colour: 'upper', receives: true },
    { kind: 'block', half: [[73.8, 0], [73.8, 2.45], [77.6, 2.45], ...curve([[77.6, 2.45], [78.15, 1.95], [78.42, 1.1], [78.5, 0]])], z0: 32.6, z: 46, colour: 'upper', receives: true },
    { kind: 'block', half: [[73.95, 0], [73.95, 2.6], [77.7, 2.6], ...curve([[77.7, 2.6], [78.35, 2.05], [78.7, 1.15], [78.8, 0]])], z0: 46, z: 54, colour: 'upperLight', wall: 0.14, receives: true },
    { kind: 'block', circle: [76.55, 0, 0.72], z0: 54, z: 64, colour: 'upper', receives: true },
    { kind: 'block', capsule: [76.35, 76.75, -1.42, 1.42], z0: 64, z: 66.4, colour: 'upperLight' },
    { kind: 'block', circle: [76.55, 0, 0.5], z0: 66.4, z: 68, colour: 'upper' },
    { kind: 'mast', x: 72.7, y: 0, legs: [[73.7, 0.9], [73.7, -0.9]], z: 112, platform: 0.2, platformZ: 100 },
    { kind: 'block', capsule: [72.7, 74.7, -0.55, 0.55], z0: 73, z: 74.4, colour: 'steel', receives: true },
    { kind: 'searchlight', x: 73.9, y: 0, r: 0.48, z: 81 },

    // The forward twin 12.7 cm mount, and the capstans with their cables.
    { kind: 'tub', x: 84.5, y: 0, r: 2.12, z0: UPPER, z: 29 },
    ...highAngleTwin(84.5, 0, 26.6, LENGTH_FT),
    { kind: 'block', circle: [88.9, 0.85, 0.4], z0: UPPER, z: 29.4, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [89.95, 90.6, 1.15, 1.65], z0: UPPER, z: 28, colour: 'upper', mirror: true },
    { kind: 'chain', on: 'upper', points: [[89.3, 0.86], [94.4, 0.9]] },
    { kind: 'chain', on: 'upper', points: [[89.3, -0.86], [94.4, -0.9]] },
    { kind: 'block', capsule: [94.35, 96.05, 0.58, 1.28], z0: UPPER, z: 26.8, colour: 'upper', mirror: true },
  ],
}
