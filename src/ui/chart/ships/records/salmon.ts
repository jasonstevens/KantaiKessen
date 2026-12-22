import type { Part, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { casing, deckGun, hatch, lightGun, periscope } from './submarineParts.ts'

/**
 * The Salmon class, from the booklet of general plans of USS Snapper (SS-185; US Navy, C. & R. No. 300636, 1945;
 * `art/plans/README.md`): sheet 5, her main deck with the bridge deck drawn apart above it, and sheet 3, her outboard
 * profile on its waterline, both at an eighth of an inch to the foot. Her hull is the plan's outer line, followed
 * column by column; the casing, the fairwater, the 4-inch gun, the hatches, the two boat hatches and the guard round
 * her stern planes are read off the plan over a grid of hundredths of her length, their heights off the profile. She is
 * as the class was from 1943, with a 20 mm on an open platform fore and aft of the conning tower and the gun before
 * the fairwater; the class began the war with a 3-inch abaft it. The small deck plates and lifelines are left out.
 */
const FT = 308
const DECK = 7.2
const BOW = 10
const PLATFORM = 15.3

const guard = (from: [number, number], to: [number, number]): Part[] =>
  [1, -1].map((side): Part => ({ kind: 'jib', from: [from[0], side * from[1]], to: [to[0], side * to[1]], z: 4.8, width: 0.11 }))

export const salmon: ShipRecord = {
  name: 'Salmon class',
  asOf: 'Snapper in 1945',
  planLengthFt: FT,
  hull: [
    [0, 0], [0.25, 0.15], [0.5, 0.25], [1, 0.39], [1.5, 0.52], [2, 0.64], [3, 0.83], [4, 1], [5, 1.15], [6, 1.29], [8, 1.53], [10, 1.74], [12, 1.94],
    [15, 2.22], [18, 2.5], [21, 2.76], [25, 3.07], [30, 3.44], [35, 3.76], [40, 4.01], [45, 4.18], [50, 4.24], [55, 4.19], [60, 4.02],
    [65, 3.74], [70, 3.4], [75, 3.02], [78, 2.83], [81, 2.65], [84, 2.42], [87, 2.14], [90, 1.82], [93, 1.44], [95, 1.16], [97, 0.86], [99, 0.5], [99.8, 0.3], [100, 0],
  ],
  hullZ: 3,
  parts: [
    ...guard([1.7, 0.6], [1.7, 1]), ...guard([1.7, 1], [2.75, 2.55]), ...guard([2.75, 2.55], [7, 3.62]), ...guard([7, 3.62], [8.95, 1.65]),
    ...guard([4.65, 1.1], [4.65, 3.02]), ...guard([7, 1.4], [7, 3.62]),
    ...casing({
      z: DECK,
      bow: { from: 77, z: BOW },
      edge: [
        [1.1, 0], [1.3, 0.28], [2, 0.5], [3, 0.7], [5, 1], [7, 1.22], [9.6, 1.42], [15, 1.78], [20, 2.05], [25, 2.35], [30, 2.6], [35, 2.8], [40, 2.95], [45, 3.05],
        [50, 3.15], [55, 3.22], [62, 3.24], [68, 3.18], [73, 3], [78, 2.74], [81, 2.56], [84, 2.33], [87, 2.05], [90, 1.73], [93, 1.35], [95, 1.07], [97, 0.77], [99, 0.4], [99.7, 0],
      ],
      planks: [
        [9.7, 0], [9.75, 0.5], [9.9, 0.66], [12, 1], [15, 1.4], [18, 1.75], [21, 2], [25, 2.25], [30, 2.5], [35, 2.7], [40, 2.85], [45, 2.95],
        [50, 3.05], [55, 3.12], [62, 3.14], [68, 3.08], [73, 2.88], [78, 2.62], [81, 2.44], [84, 2.2], [87, 1.92], [90, 1.6], [90.4, 1.54], [90.5, 0],
      ],
    }),
    // The deck raised a foot over the engines' mufflers.
    { kind: 'block', poly: [[25.4, 1.05], [33, 1.6], [39.5, 1.75], [39.5, 2.8], [30, 2.45], [25.4, 2.25]], z0: DECK, z: DECK + 1.2, colour: 'deck', mirror: true },
    ...hatch(15.05, 0, 0.8, DECK),
    ...hatch(48.05, 0, 0.48, DECK),
    ...hatch(81.2, 0, 0.72, BOW),
    { kind: 'block', circle: [21.2, -1.62, 0.6], z0: DECK, z: DECK + 0.8, colour: 'upperLight' },
    { kind: 'block', circle: [82.75, -1, 0.52], z0: BOW, z: BOW + 0.8, colour: 'upperLight' },
    { kind: 'block', circle: [12.1, 0, 0.36], z0: DECK, z: DECK + 1.8, colour: 'upperLight' },
    { kind: 'block', circle: [87.45, 0, 0.33], z0: BOW, z: BOW + 2, colour: 'upperLight' },
    { kind: 'block', half: curve([[18.2, 0], [18.5, 0.27], [19.2, 0.42], [20, 0.45], [20.05, 0]]), z0: DECK, z: DECK + 0.8, colour: 'steel' },
    { kind: 'block', rect: [72.2, 74.4, -0.38, 0.38], z0: DECK, z: DECK + 0.8, colour: 'steel' },
    // The two boats' hatches forward of the gun, flush with the deck.
    { kind: 'block', poly: [[68.55, 0.65], [74.2, 0.65], [75.75, 1.4], [75.75, 2.5], [73, 2.82], [68.6, 2.72]], z0: DECK, z: DECK + 0.6, colour: 'steel', mirror: true },
    // The windlass and the bow buoyancy tank's covers.
    { kind: 'block', rect: [85.5, 87.1, -1, 1], z0: BOW, z: BOW + 0.7, colour: 'steel' },
    { kind: 'block', rect: [88.6, 90.3, -1, 1], z0: BOW, z: BOW + 0.7, colour: 'steel' },
    // The 4-inch/50 before the fairwater, trained ahead.
    ...deckGun({ x: 68.4, z: DECK + 1, dir: 0, barrelFt: 14, planLengthFt: FT, platform: 0.85 }),
    // The fairwater under its open platforms, and the conning tower.
    {
      kind: 'block', id: 'fairwater', z0: DECK, z: PLATFORM, colour: 'steel', receives: true, wall: 1.2,
      half: curve([[53.4, 0], [53.55, 0.55], [54.1, 1], [55, 1.33], [56.4, 1.47], [58, 1.48], [62.4, 1.46], [63.3, 1.36], [64.2, 1], [64.65, 0.5], [64.78, 0]]),
    },
    { kind: 'block', id: 'tower', half: curve([[57.1, 0], [57.2, 0.75], [57.6, 1.24], [58.6, 1.34], [61.6, 1.34], [62.35, 0.95], [62.6, 0]]), z0: PLATFORM, z: 19.5, colour: 'upper', receives: true },
    lightGun(55.4, 0, PLATFORM, 180, FT),
    lightGun(64, 0, PLATFORM, 0, FT),
    { kind: 'block', circle: [57.3, 0, 0.28], z0: PLATFORM, z: 21.5, colour: 'upperLight' },
    // The periscope shears and the lookouts' platform on them.
    { kind: 'block', half: curve([[57.9, 0], [58.05, 0.6], [58.6, 0.86], [59.9, 0.86], [60.5, 0.55], [60.7, 0]]), z0: 23, z: 23.8, colour: 'steel', receives: true },
    { kind: 'block', capsule: [58.8, 60.7, -0.34, 0.34], z0: 19.5, z: 28, colour: 'upperLight' },
    periscope(57.95, 37),
    periscope(58.6, 37),
    periscope(59.35, 48),
    periscope(60.3, 48),
  ],
}
