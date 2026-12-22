import type { Part, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { coveredBoat, highAngleTwin, mountAbeam } from './fittings.ts'

const LENGTH_FT = 376.6
/** Her upper deck aft and her forecastle deck, above the water. */
const UPPER = 14.3
const FORECASTLE = 22.5

/**
 * The flying boat tender Akitsushima, from the Navy Technical Department's general arrangement of ship No. 131 at
 * 1/200 (`art/plans/README.md`): a long clear deck aft for a flying boat, the great crane at the square stern, and
 * everything else forward of the funnel. The hull is the plan's outline by `scripts/tracePlan.ts`, evened between her
 * two sides; what stands on her is read off the plan over a grid of hundredths of her length, as simple shapes, and
 * its height off the inboard profile. The plan draws the crane's jib both trained aft over her stern and raised
 * forward, and it is drawn forward.
 *
 * The flying boat on its cradle, which the plan draws to show it fits, is left out, with the boats swung out on their
 * davits. The sheet doesn't say how the decks were finished, so they are bare steel.
 */
export const akitsushima: ShipRecord = {
  name: 'Akitsushima',
  asOf: 'as designed, in the plan of September 1940',
  planLengthFt: LENGTH_FT,
  hull: [[0, 0], [0, 4.5], [0.2, 4.52], [0.6, 4.56], [1.2, 4.63], [2, 4.71], [5, 5.03], [10, 5.54], [15, 5.95], [20, 6.28], [25, 6.54], [30, 6.7], [35, 6.79], [40, 6.86], [45, 6.91], [50, 6.92], [55, 6.89], [60, 6.79], [65, 6.59], [70, 6.24], [75, 5.73], [80, 5.06], [85, 4.27], [90, 3.35], [94, 2.46], [97, 1.72], [98, 1.42], [99, 1.08], [99.5, 0.85], [99.8, 0.58], [99.95, 0.28], [100, 0]],
  hullZ: 13.6,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 13.6, z: UPPER, hull: { from: 0, to: 51.3, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 13.6, z: FORECASTLE, hull: { from: 51, to: 100, inset: 0.1 } },

    // The crane on its house at the stern: the turntable, the tower, and the jib raised forward.
    { kind: 'block', half: [[2.2, 0], [2.2, 2.85], [2.6, 3.05], [8.4, 3.6], [8.85, 3.45], [9.85, 1.55], [9.85, 0]], z0: UPPER, z: 21, colour: 'upper', receives: true },
    { kind: 'block', circle: [4.8, 0, 1.95], z0: 21, z: 37.5, colour: 'upper', receives: true },
    { kind: 'block', capsule: [2.9, 7.4, -1, 1], z0: 36.4, z: 38, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [4.2, 6.1, -0.75, 0.75], z0: 38, z: 62, colour: 'upper' },
    { kind: 'block', rect: [7.45, 8.5, -1.3, 1.3], z0: 21, z: 23.5, colour: 'upperLight' },
    ...[1, -1].map((s): Part => ({ kind: 'jib', from: [5.4, s * 0.92], to: [20, s * 0.34], z: 78, width: 0.3 })),
    ...[7.6, 10, 12.4, 14.8, 17.2, 19.6].map((x): Part => { const y = 0.92 - ((x - 5.4) / 14.6) * 0.58; return { kind: 'jib', from: [x, -y], to: [x, y], z: 77.6, width: 0.2, casts: false } }),

    // The after deck: two launches side by side, the flying boat's cradle, and boats along the sides.
    coveredBoat(10.4, 21.6, 3.12, 2.45, 16, 20.5, { mirror: true }),
    { kind: 'block', capsule: [22.35, 24.1, -4.85, 4.85], z0: UPPER, z: 16.4, colour: 'steel', receives: true },
    { kind: 'block', rect: [22.75, 23.7, -4.2, 4.2], z0: 16.4, z: 17.2, colour: 'upperLight' },
    coveredBoat(34.1, 41.7, 5.9, 1.95, 16, 21),
    { kind: 'block', rect: [35.4, 35.65, 4.9, 6.75], z0: UPPER, z: 21.4, colour: 'upperLight' },
    { kind: 'block', rect: [39.7, 39.95, 4.9, 6.75], z0: UPPER, z: 21.4, colour: 'upperLight' },
    coveredBoat(40.05, 45.3, -5.95, 1.1, 16, 19.5),

    // The funnel on its house, with the wedge-ended store across its after end.
    { kind: 'block', rect: [44.6, 51.2, -2.2, 2.2], z0: UPPER, z: FORECASTLE, colour: 'upper', receives: true },
    { kind: 'block', half: [[43.55, 0], ...curve([[43.55, 1.7], [43.8, 2.5], [44.15, 3.05]]), ...curve([[44.15, 3.05], [44.55, 2.5], [44.8, 1.8]]), [44.8, 0]], z0: UPPER, z: FORECASTLE + 0.4, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [46.05, 50, -1.32, 1.32], z: 42.5, blackTop: true },
    ...[-4.75, 4.75].map((y): Part => ({ kind: 'block', rect: [50.2, 51.1, y - 0.35, y + 0.35], z0: UPPER, z: 19, colour: 'upperLight' })),

    // The after twin 12.7 cm mount on its working circle.
    { kind: 'block', circle: [54.3, 0, 2.95], z0: FORECASTLE, z: FORECASTLE + 0.8, colour: 'steel', receives: true },
    ...highAngleTwin(54.3, 180, FORECASTLE + 0.8, LENGTH_FT),

    // The house abaft the bridge with the 90 cm searchlight, and a cutter each side.
    { kind: 'block', half: [[58.5, 0], [58.5, 1.35], [60.8, 2.65], [67, 2.65], [67, 0]], z0: FORECASTLE, z: 29.4, colour: 'upper', receives: true },
    { kind: 'block', rect: [58.75, 60.6, -0.9, 0.9], z0: 29.4, z: 33, colour: 'upper', receives: true },
    { kind: 'block', circle: [61.7, 0, 0.4], z0: 29.4, z: 34, colour: 'upper' },
    { kind: 'searchlight', x: 61.7, y: 0, r: 0.62, z: 37 },
    coveredBoat(64.55, 72.6, 4.05, 1.9, 23.5, 27, { sharp: true, mirror: true }),

    // The bridge: the wings with the twin 25 mm mounts, the compass platform and the high-angle director.
    { kind: 'block', half: [[66.1, 0], [66.1, 2.65], ...curve([[66.1, 2.68], [67, 3.35], [67.6, 4.6]]), [68.05, 6], [68.25, 6.22], [70.15, 6.17], [70.35, 5.95], [71.25, 3], [71.25, 0]], z0: 27.6, z: 29.4, colour: 'steel', receives: true },
    ...[1, -1].flatMap((s): Part[] => [
      { kind: 'tub', x: 69.2, y: s * 4.35, r: 1.42, z0: 29.4, z: 32.2 },
      mountAbeam(69.2, s * 3.9, s as 1 | -1, 2, 35.4, { length: 0.9, deep: 0.85, body: 1.1, apart: 0.34 }),
    ]),
    { kind: 'block', half: [[66.05, 0], [66.05, 1.95], [66.35, 2.2], [69.7, 2.55], ...curve([[69.7, 2.55], [70.1, 2.95], [70.6, 3.1]]), ...curve([[72.5, 3.1], [72.95, 2.85], [73.2, 2.35]]), [74.5, 2.2], [75.85, 1.55], [75.85, 0]], z0: FORECASTLE, z: 37, colour: 'upper', receives: true },
    ...[70.6, 72.4].map((x): Part => ({ kind: 'block', circle: [x, 2.72, 0.32], z0: 37, z: 40.6, colour: 'upperLight', mirror: true })),
    { kind: 'block', circle: [68.1, 2, 0.45], z0: 37, z: 39.6, colour: 'upperLight', mirror: true },
    { kind: 'block', half: [[68.3, 0], [68.3, 0.85], [69.4, 1.3], [70.4, 1.75], [73.2, 1.85], [74.8, 1.75], [75.6, 1.25], [75.6, 0]], z0: 37, z: 44, colour: 'upper', receives: true },
    { kind: 'block', half: [[72.7, 0], [72.7, 1.7], [73.2, 1.72], [74.75, 1.62], [75.45, 1.15], [75.45, 0]], z0: 44, z: 45, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [71.55, 0, 1.15], z0: 44, z: 54.8, colour: 'upper', receives: true },
    { kind: 'block', capsule: [71.38, 71.72, -2.25, 2.25], z0: 51.8, z: 54, colour: 'upperLight' },
    { kind: 'block', circle: [71.55, 0, 0.55], z0: 54.8, z: 56.4, colour: 'upperLight' },
    { kind: 'mast', x: 66.1, y: 0, legs: [[63.75, -1.6], [63.75, 1.6]], z: 98, platform: 0.3, platformZ: 67 },

    // The forward mount behind its breakwater, the capstans and the forecastle.
    { kind: 'block', rect: [77.95, 78.5, 0.25, 0.85], z0: FORECASTLE, z: 26, colour: 'upperLight' },
    { kind: 'block', circle: [81.6, 0, 2.95], z0: FORECASTLE, z: FORECASTLE + 0.8, colour: 'steel', receives: true },
    ...highAngleTwin(81.6, 0, FORECASTLE + 0.8, LENGTH_FT),
    { kind: 'block', poly: [[85.25, 1.75], [85.5, 1.75], [83.95, 4.4], [83.7, 4.4]], z0: FORECASTLE, z: 26, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [85.27, 85.47, -1.78, 1.78], z0: FORECASTLE, z: 26, colour: 'upperLight' },
    { kind: 'block', circle: [87.7, 0.83, 0.5], z0: FORECASTLE, z: 26, colour: 'upper', mirror: true },
    { kind: 'block', circle: [87.7, 0.83, 0.3], z0: 26, z: 26.8, colour: 'upperLight', mirror: true },
    { kind: 'block', capsule: [86.5, 87.45, 2.2, 2.85], z0: FORECASTLE, z: 24.4, colour: 'upper' },
  ],
}
