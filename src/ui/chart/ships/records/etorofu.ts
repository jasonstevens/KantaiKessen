import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { coveredBoat, mountAbeam } from './fittings.ts'

/**
 * The Etorofu class escort (kaibokan), from the Imperial Navy's own outboard profile and upper plan of the class
 * (`art/plans/README.md`). Her hull is the plan's outline by `scripts/tracePlan.ts`, evened between her two sides;
 * everything on her is read off the plan over a grid of hundredths of her length, as simple shapes, and its height
 * off the profile above it, which is to the same scale. Her linoleum is laid where the plan rules its seams.
 */

/** A 12 cm 3rd year gun in its open-backed shield, wider at the face, as the plan draws it. */
function twelveCm(x: number, dir: 0 | 180, z0: number): Part {
  const s = dir === 0 ? 1 : -1
  const half: Point[] = [[x - s * 0.8, 0], [x - s * 0.8, 1.68], [x + s * 0.45, 1.55], [x + s * 0.7, 1.05], [x + s * 0.7, 0]]
  return { kind: 'turret', dir, half: dir === 0 ? half : half.reverse(), barbette: [x, 0.7], barrels: [0], muzzle: x + s * 5.4, z0, barbetteZ: z0 + 0.6, z: z0 + 6.7, barrelZ: z0 + 5, barrelWidth: 0.34 }
}

export const etorofu: ShipRecord = {
  name: 'Etorofu class',
  asOf: 'as designed, 1943',
  planLengthFt: 255,
  hull: [[0, 0], [0.2, 0.9], [0.5, 1.33], [1, 1.76], [1.5, 2.1], [2, 2.38], [3, 2.8], [4, 3.09], [6, 3.52], [8, 3.89], [10, 4.2], [12, 4.46], [15, 4.76], [18, 4.99], [22, 5.21], [26, 5.41], [30, 5.58], [35, 5.75], [40, 5.88], [45, 5.95], [50, 5.93], [55, 5.8], [60, 5.57], [65, 5.33], [70, 5.13], [74, 5.0], [78, 4.84], [82, 4.55], [85.5, 4.17], [88.5, 3.75], [90, 3.49], [92, 3.12], [94, 2.72], [96, 2.25], [97, 1.97], [98, 1.62], [98.6, 1.36], [99.1, 1.07], [99.5, 0.77], [100, 0]],
  hullZ: 7.5,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 7.5, z: 7.7, hull: { from: 0, to: 100, inset: 0.12 } },
    { kind: 'deck', id: 'linoleumAft', surface: 'linoleum', z0: 7.7, z: 7.8, hull: { from: 8.1, to: 36.5, inset: 0.55 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 7.7, z: 15.6, hull: { from: 70.8, to: 100, inset: 0.12 } },
    { kind: 'deck', id: 'linoleumFore', surface: 'linoleum', z0: 15.6, z: 15.7, half: [[73, 0], [73, 4.62], [78, 4.42], [81.4, 4.1], [82.4, 3.2], [82.4, 0]] },

    // Her stern: the thrower, its loading rack and chute, the charge ports along her quarters, the hatches.
    { kind: 'block', rect: [1.95, 4.75, 2.05, 2.5], z0: 7.7, z: 9.6, colour: 'steel', mirror: true },
    { kind: 'block', rect: [5.2, 5.95, -0.9, 1], z0: 7.7, z: 12, colour: 'upper' },
    { kind: 'block', rect: [7.6, 8.55, 0.7, 1.3], z0: 7.7, z: 10.8, colour: 'upper', mirror: true },
    { kind: 'block', circle: [8.05, 0, 0.42], z0: 7.7, z: 12, colour: 'upper' },
    { kind: 'block', rect: [8.65, 9.8, -1.95, 1.95], z0: 7.7, z: 10.2, colour: 'steel' },
    { kind: 'block', circle: [11, -0.3, 0.45], z0: 7.7, z: 11.8, colour: 'upperLight' },
    { kind: 'block', rect: [10.8, 11.65, 0.65, 2.1], z0: 7.8, z: 10, colour: 'steel' },
    { kind: 'block', capsule: [11.9, 13.2, -1.75, -0.95], z0: 7.8, z: 10.5, colour: 'upper' },
    { kind: 'block', rect: [13.3, 14.3, -2.6, -0.85], z0: 7.8, z: 10.2, colour: 'steel' },
    { kind: 'dots', on: 'upper', at: [[2.9, -0.75], [7, 1.25], [15.5, 4.3], [16.45, 4.35], [15.5, -4.3], [16.45, -4.35]], r: 0.32 },

    // The third 12 cm on the upper deck, trained aft.
    twelveCm(17.45, 180, 7.8),

    // The long after deckhouse, the paravanes and floats racked on its after end, and the second 12 cm on its round
    // platform.
    { kind: 'block', id: 'afterHouse', half: [[21.6, 0], [21.6, 1.55], [22.3, 2], [60.8, 2], [60.8, 0]], z0: 7.7, z: 15, colour: 'steel', receives: true },
    { kind: 'block', id: 'gunPlatform', circle: [32.9, 0, 3.6], z0: 13.8, z: 15.1, colour: 'steel', receives: true },
    ...[22.5, 23.35, 24.2, 25.15].flatMap((x): Part[] => [
      { kind: 'block', capsule: [x - 0.33, x + 0.33, 0.12, 1.35], z0: 15, z: 17, colour: 'upper', mirror: true },
    ]),
    { kind: 'block', rect: [25.8, 27.35, -0.75, 0.55], z0: 15, z: 17.6, colour: 'upper' },
    ...[27.55, 28.35, 29.1].map((x): Part => ({ kind: 'block', capsule: [x - 0.26, x + 0.26, -1.75, -0.7], z0: 15, z: 17, colour: 'upper' })),
    twelveCm(32.75, 180, 15.1),
    { kind: 'block', rect: [23.75, 25.55, 2.1, 3.15], z0: 7.8, z: 10.2, colour: 'steel' },
    // The paravanes at the deckhouse's side.
    { kind: 'block', capsule: [26.7, 30.1, 2.4, 2.88], z0: 8.5, z: 11, colour: 'upperLight', mirror: true },
    { kind: 'block', capsule: [36.2, 39.5, 2.4, 2.88], z0: 8.5, z: 11, colour: 'upperLight', mirror: true },

    // The mainmast, a tripod stepped on the platform's fore end, the engine room casing, trunks and skylights.
    { kind: 'mast', x: 35.1, y: 0, legs: [[37, -1], [37, 1]], z: 47.5, platform: 0.2, platformZ: 40 },
    { kind: 'block', poly: [[37.2, 1.95], [37.2, 0.4], [37.7, -0.05], [38.8, -0.15], [38.9, 1.95]], z0: 15, z: 18.6, colour: 'upper' },
    { kind: 'block', rect: [38.9, 39.7, -1.8, -0.9], z0: 15, z: 17, colour: 'steel' },
    { kind: 'block', rect: [39.85, 40.8, -1.8, -0.9], z0: 15, z: 17, colour: 'steel' },
    { kind: 'block', rect: [39.5, 40.25, 1, 1.9], z0: 15, z: 17, colour: 'steel' },
    { kind: 'block', rect: [40.45, 41.4, 0.9, 1.9], z0: 15, z: 17, colour: 'steel' },
    { kind: 'block', capsule: [43.4, 44.2, -0.75, 0.8], z0: 15, z: 18, colour: 'upper' },
    { kind: 'block', rect: [44.3, 46.4, -0.85, 0.95], z0: 15, z: 17.5, colour: 'upper' },
    // The round funnel, raked, in its casing, and the galley's pipe beside it.
    { kind: 'block', oval: [46.4, 50.85, -1.22, 1.27], z0: 15, z: 18, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [46.6, 49.75, -1.12, 1.16], z: 29.5 },
    { kind: 'block', circle: [44, 1.6, 0.32], z0: 15, z: 28, colour: 'upper' },
    { kind: 'block', capsule: [50.45, 51.85, -1.85, -1.1], z0: 15, z: 17.4, colour: 'upperLight' },

    // The searchlight's house and its round platform, and the direction finder's loop on its lattice stand abaft it.
    { kind: 'block', half: [[52.1, 0], [52.1, 1.1], [52.7, 1.55], [55.5, 1.55], [55.5, 0]], z0: 15, z: 21.8, colour: 'upper', receives: true },
    { kind: 'tub', x: 54.05, y: 0, r: 1.42, z0: 21.8, z: 24.3 },
    { kind: 'searchlight', x: 54.1, y: 0, r: 0.75, z: 27.5 },
    { kind: 'block', circle: [52.2, 0, 0.32], z0: 15, z: 32, colour: 'upperLight' },

    // Boats: a six-metre motor launch and a cutter a side.
    coveredBoat(45.6, 53.4, 4.4, 2.55, 11, 17, { mirror: true }),
    coveredBoat(54.1, 62.05, 4.2, 2.65, 11, 16.6, { mirror: true }),
    { kind: 'dots', on: 'upper', at: [[41.4, -3.95], [43.2, -3.95], [40.2, 3.95], [44.75, 3.95], [53.9, -4], [53.9, 4]], r: 0.38 },

    // The foremast, a tripod with its yards, and the derrick for the cutters.
    { kind: 'mast', x: 58.8, y: 0, legs: [[56.9, -1.35], [56.9, 1.35]], z: 61.5, platform: 0.35, platformZ: 38 },
    { kind: 'block', half: [[59, 0], [59, 0.45], [59.9, 0.5], [60.3, 0]], z0: 15, z: 25.5, colour: 'upper' },
    { kind: 'jib', from: [59, -0.3], to: [58.2, -4], z: 26, width: 0.14 },

    // The gun platform under the bridge, out over her sides, a twin 25 mm on each wing.
    { kind: 'block', id: 'bridgeDeck', half: [[60.8, 0], [60.8, 2], [62.2, 3.6], ...curve([[62.4, 4.9], [63.1, 5.6], [64.2, 6.05], [65.2, 5.9], [66.1, 5.3], [66.5, 4.7]]), [66.95, 1.9], [66.95, 0]], z0: 13.8, z: 15.2, colour: 'steel', receives: true },
    { kind: 'block', half: [[60.8, 0], [60.8, 2.4], [70.8, 2.4], [70.8, 0]], z0: 7.7, z: 14.5, colour: 'upper' },
    mountAbeam(64.55, 3.25, 1, 2, 18.6, { deep: 1.45, body: 1.75 }),
    mountAbeam(64.55, -3.25, -1, 2, 18.6, { deep: 1.45, body: 1.75 }),
    // The bridge: its block round in front, the compass bridge over it, the three-metre rangefinder on top.
    { kind: 'block', id: 'bridge1', half: [[60.9, 0], [60.9, 0.9], [62.1, 1.5], [62.8, 2.88], ...curve([[64.4, 2.88], [66.2, 2.25], [67.25, 1.3], [67.65, 0]])], z0: 15.2, z: 26.6, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'block', id: 'bridge2', half: [[60.95, 0], [60.95, 0.85], [62.1, 1.4], [62.9, 2.4], ...curve([[64.4, 2.4], [66.2, 1.9], [67.2, 1.1], [67.6, 0]])], z0: 26.6, z: 29.3, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[61, 0], [61, 0.8], [62.8, 1.75], ...curve([[63.9, 1.45], [64.9, 1], [65.4, 0.5], [65.5, 0]])], z0: 29.3, z: 32.2, colour: 'upperLight', wall: 0.12, receives: true },
    { kind: 'block', rect: [62.7, 63.05, -2.2, 2.2], z0: 34.5, z: 36.6, colour: 'upperLight' },
    { kind: 'block', circle: [62.9, 0, 0.8], z0: 32.2, z: 37.4, colour: 'upper' },
    { kind: 'searchlight', x: 64.45, y: 2.5, r: 0.36, z: 28.5, mirror: true },
    { kind: 'block', rect: [70.7, 71.4, -5.05, -1.3], z0: 15.6, z: 18.4, colour: 'upperLight' },
    { kind: 'block', rect: [70.8, 71.9, 1.4, 2.8], z0: 15.6, z: 18.6, colour: 'upper' },
    { kind: 'block', rect: [71.65, 72.8, -1.6, -0.1], z0: 15.6, z: 19, colour: 'upper' },

    // On the forecastle: reels, shell lockers across her, the first 12 cm behind its curved screen, cables and hawses.
    { kind: 'block', rect: [73.1, 73.9, -2.9, -1.8], z0: 15.6, z: 18, colour: 'steel' },
    { kind: 'block', rect: [74.9, 75.9, -2.4, 2.2], z0: 15.7, z: 18.4, colour: 'upper' },
    twelveCm(80.35, 0, 15.7),
    { kind: 'block', half: [...curve([[83.85, 0], [83.7, 1], [83.2, 2.05], [82.35, 3.1]]), ...curve([[82.55, 3.25], [83.45, 2.15], [84, 1.05], [84.15, 0]])], z0: 15.6, z: 18.2, colour: 'upperLight' },
    { kind: 'block', rect: [84.25, 84.95, -2.6, -1.4], z0: 15.6, z: 17.6, colour: 'steel' },
    { kind: 'block', circle: [85.1, 1.5, 0.45], z0: 15.6, z: 19.4, colour: 'upperLight' },
    { kind: 'block', circle: [88.6, 0, 0.5], z0: 15.6, z: 19.4, colour: 'upper' },
    { kind: 'block', circle: [90.55, 0.9, 0.28], z0: 15.6, z: 17.2, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'forecastle', points: [[88.9, 0.3], [94.8, 1.1]] },
    { kind: 'chain', on: 'forecastle', points: [[88.9, -0.3], [94.8, -1.1]] },
    { kind: 'dots', on: 'forecastle', at: [[82.3, 4.1], [83.3, 4], [82.3, -4.1], [83.3, -4], [92.75, 2.6], [92.75, -2.6]], r: 0.3 },
    { kind: 'dots', on: 'forecastle', at: [[73.5, -0.75], [86, 0.65]], r: 0.4 },
  ],
}
