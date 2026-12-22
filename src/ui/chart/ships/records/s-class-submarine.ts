import type { ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { casing, deckGun, hatch, periscope } from './submarineParts.ts'

/**
 * The US Navy's S class submarine, from the booklet of general plans of USS S-21 (SS-126; US Navy, C. & R. No.
 * 120636, 1941; `art/plans/README.md`): sheet 4, her superstructure deck, and sheet 2, her outboard profile on its
 * waterline, both at a quarter of an inch to the foot. S-21 was of the Electric Boat Company's
 * design, as S-30, S-35 and S-36 were, and as S-42, S-44 and S-47 were in the modified form of it (Wikipedia, "United
 * States S-class submarine"). The sheet draws her hull in broken line, too faint to follow
 * by its pixels, so it is read off by hand and drawn as a smooth curve; the casing, swelling round the gun, the
 * fairwater, the gun's foundation and the hatches are read off over a grid of hundredths of her length, their heights
 * off the profile. The stern planes and propellers, under water, and the bow planes are left out.
 */
const FT = 219.25
const DECK = 7
const BRIDGE = 13.6

export const sClassSubmarine: ShipRecord = {
  name: 'S class submarine (US Navy)',
  asOf: 'S-21 in 1941',
  planLengthFt: FT,
  hull: curve([
    [0, 0.12], [1, 0.16], [2.6, 0.22], [3.1, 0.7], [3.5, 1.55], [4.2, 1.8], [6, 1.93], [10, 2.12], [15, 2.42], [20, 2.8], [27, 3.45], [35, 4.18], [42, 4.62], [48, 4.82], [52, 4.85],
    [58, 4.76], [65, 4.42], [70, 4.02], [76, 3.42], [82, 2.8], [87.7, 2.18], [94, 1.38], [97.6, 0.6], [99.4, 0.18], [100, 0],
  ], 3),
  hullZ: 1.6,
  parts: [
    // The spine over her after body and the plate above her motors, low on the water.
    { kind: 'block', half: [[3.5, 0], [5, 0.42], [9, 0.72], [14.6, 1.12], [15.8, 0.9], [20.8, 0.6], [20.8, 0]], z0: 1.4, z: 2.6, colour: 'steel' },
    { kind: 'block', rect: [17.65, 20.8, -1.28, 1.28], z0: 1.4, z: 2.8, colour: 'steel' },
    ...hatch(15.15, 0, 1.15, 2.4),
    // The casing from abaft her engines to her stem, wide round the gun, and its wooden deck.
    ...casing({
      z: DECK,
      edge: [
        ...curve([[20.95, 0], [21.2, 0.62], [22, 1.15], [23.6, 1.55], [25, 1.7], [30, 1.78], [37, 1.84], [48, 1.87], [55, 2.02], [58.5, 2.18], [60.2, 2.38], [62, 2.78], [64, 3.2], [65.5, 3.34], [67.2, 3.2], [69, 2.86], [71, 2.36], [73, 2.02], [77, 1.72], [80, 1.6]], 3),
        [85.3, 1.4], [90.2, 1.16], [94, 0.78], [97, 0.36], [99, 0.14], [99.7, 0],
      ],
      planks: [
        [26.9, 0], [26.9, 0.55], [30, 0.86], [35, 1.24], [40, 1.5], [45, 1.66], [50, 1.77],
        ...curve([[55, 1.9], [58.5, 2.06], [60.2, 2.26], [62, 2.66], [64, 3.07], [65.5, 3.2], [67.2, 3.02], [69, 2.6], [70.2, 2.1], [72, 1.62], [75, 1.48], [80, 1.12]], 3), [80, 0],
      ],
    }),
    { kind: 'block', circle: [21.95, 0, 0.75], z0: DECK, z: DECK + 0.9, colour: 'upperLight' },
    { kind: 'block', circle: [76.6, 1.02, 0.75], z0: DECK, z: DECK + 0.9, colour: 'upperLight' },
    ...hatch(36.7, 0, 0.6, DECK),
    ...hatch(78.1, 0, 1.2, DECK),
    { kind: 'block', rect: [50.75, 51.85, -0.6, 0.6], z0: DECK, z: DECK + 0.9, colour: 'steel' },
    { kind: 'block', rect: [72.15, 74.8, -0.48, 0.48], z0: DECK, z: DECK + 0.8, colour: 'steel' },
    { kind: 'block', rect: [28.1, 28.9, -0.48, 0.48], z0: DECK, z: DECK + 0.6, colour: 'steel' },
    { kind: 'block', rect: [38, 40.9, -0.05, 0.5], z0: DECK, z: DECK + 1.6, colour: 'steel' },
    { kind: 'block', rect: [42.8, 45.55, 0.22, 0.9], z0: DECK, z: DECK + 1.6, colour: 'steel' },
    { kind: 'block', rect: [82.1, 82.85, 0.2, 0.95], z0: DECK, z: DECK + 0.6, colour: 'steel' },
    { kind: 'block', circle: [84.6, 0, 0.36], z0: DECK, z: DECK + 3, colour: 'upperLight' },
    // Ready ammunition lockers either side, and the 4-inch gun on its eight-sided foundation.
    { kind: 'block', rect: [62.85, 64.25, 1.85, 2.65], z0: DECK, z: DECK + 1.8, colour: 'steel', mirror: true },
    ...deckGun({ x: 65.55, z: DECK, dir: 0, barrelFt: 11, planLengthFt: FT, platform: 1 }),
    // The fairwater, a long tear drawn out aft, and the bridge over the conning tower with its periscopes' housing.
    {
      kind: 'block', id: 'fairwater', z0: DECK, z: BRIDGE, colour: 'steel', receives: true, wall: 1.2,
      half: [...curve([[47.5, 0], [48, 0.12], [51, 0.46], [53, 0.72], [55, 1.06], [57, 1.42], [58.8, 1.52], [60, 1.25], [61, 0.62], [61.55, 0]])],
    },
    { kind: 'block', id: 'bridge', z0: BRIDGE, z: 17.7, colour: 'upper', receives: true, wall: 3, half: curve([[52.8, 0], [53, 0.42], [54.5, 0.8], [56.5, 1.18], [58.4, 1.36], [59.6, 1.1], [60.25, 0.55], [60.45, 0]]) },
    { kind: 'block', half: curve([[53.2, 0], [53.4, 0.28], [54.5, 0.44], [55.5, 0.35], [55.75, 0]]), z0: 17.7, z: 20, colour: 'upperLight' },
    { kind: 'block', circle: [58.1, 0, 0.45], z0: 16, z: 17.8, colour: 'upperLight' },
    { kind: 'block', circle: [52.8, 0, 0.42], z0: BRIDGE, z: 18.6, colour: 'upperLight' },
    { kind: 'block', circle: [59.4, 0, 0.25], z0: 17, z: 18.6, colour: 'upperLight' },
    periscope(54.4, 24.7),
    periscope(55.35, 24.7),
  ],
}
