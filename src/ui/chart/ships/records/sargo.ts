import type { ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { casing, deckGun, hatch, lightGun, periscope } from './submarineParts.ts'

/**
 * The Sargo class, from the booklet of general plans of USS Spearfish (SS-190; US Navy, C. & R. No. 249390, as
 * corrected in 1944; `art/plans/README.md`): sheet 3, her main deck with the bridge deck and lookout platforms drawn
 * over it, and sheet 4, her outboard profile on its waterline, both at an eighth of an inch to the foot. Her hull is
 * the plan's outer line, followed column by column; the casing, the walking deck, the conning tower fairwater, the
 * guns, hatches and capstans are read off the plan over a grid of hundredths of her length and laid back over it,
 * their heights off the profile. She is as the class was from 1943: the fairwater cut down to an open platform fore
 * and aft of the conning tower with a 20 mm on each, and her 5-inch/25 abaft it. Her bow planes, drawn rigged out,
 * were housed on the surface and are left out, with the small deck plates, cleats and lifelines.
 */
const FT = 310.5
/** The walking deck aft and at the bow, and the conning tower's platforms, feet above the waterline. */
const DECK = 6
const BOW = 9
const PLATFORM = 13.3

export const sargo: ShipRecord = {
  name: 'Sargo class',
  asOf: 'Spearfish in 1944',
  planLengthFt: FT,
  hull: [
    [0, 0.05], [0.25, 0.32], [0.5, 0.43], [1, 0.58], [1.5, 0.73], [2, 0.87], [3, 1.06], [4, 1.19], [5, 1.3], [6, 1.42], [8, 1.64], [10, 1.85], [12, 2.05],
    [15, 2.36], [18, 2.68], [21, 2.98], [25, 3.35], [30, 3.72], [35, 4], [40, 4.21], [45, 4.33], [50, 4.36], [55, 4.3], [60, 4.15],
    [65, 3.88], [70, 3.5], [75, 3], [78, 2.72], [81, 2.46], [84, 2.24], [87, 1.98], [90, 1.66], [93, 1.29], [95, 1.02], [97, 0.74], [99, 0.43], [99.8, 0.27], [100, 0],
  ],
  hullZ: 3,
  parts: [
    ...casing({
      z: DECK,
      bow: { from: 76, z: BOW },
      edge: [
        [1.3, 0], [1.5, 0.32], [2, 0.6], [3, 0.88], [4, 1.05], [6, 1.33], [10, 1.68], [15, 1.98], [20, 2.27], [25, 2.5], [30, 2.68], [35, 2.8], [40, 2.92], [45, 3], [50, 3.07], [55, 3.12],
        [60, 3.1], [65, 3.05], [70, 2.93], [73, 2.75], [76, 2.45], [80, 2.18], [84, 1.86], [87, 1.56], [90, 1.33], [93, 0.99], [95, 0.73], [97, 0.44], [98.6, 0.2], [99.6, 0.12], [99.8, 0],
      ],
      planks: [
        [9.5, 0], [9.6, 0.45], [12, 0.8], [15, 1.15], [18, 1.42], [22, 1.72], [28, 2.02], [34, 2.22], [40, 2.4], [44.3, 2.52], [45.5, 2.88], [47.4, 2.9], [49, 2.52],
        [55, 2.62], [62, 2.65], [66, 2.55], [68.2, 2.85], [71, 2.8], [73.5, 2.6], [76, 2.35], [80, 2.06], [84, 1.75], [87, 1.46], [90, 1.22], [93, 0.88], [95, 0.63], [97, 0.35], [98.4, 0],
      ],
    }),
    // Her hatches, the marker buoys' wells and the capstans.
    ...hatch(14.3, 0, 0.55, DECK),
    ...hatch(37.2, 0, 0.45, DECK),
    ...hatch(51.4, 0, 0.42, DECK),
    ...hatch(81.8, 0, 0.6, BOW),
    { kind: 'block', circle: [18.5, -1.25, 0.55], z0: DECK, z: DECK + 0.8, colour: 'upperLight' },
    { kind: 'block', circle: [79.6, -1.2, 0.55], z0: BOW, z: BOW + 0.8, colour: 'upperLight' },
    { kind: 'block', circle: [12.55, 0, 0.32], z0: DECK, z: DECK + 1.8, colour: 'upperLight' },
    { kind: 'block', circle: [87.05, 0.42, 0.33], z0: BOW, z: BOW + 2, colour: 'upperLight' },
    // The torpedo loading hatches' skids, and the covers over the engines' exhausts.
    { kind: 'block', half: [[17.2, 0], [18, 0.4], [20.4, 0.45], [20.4, 0]], z0: DECK, z: DECK + 0.8, colour: 'steel' },
    { kind: 'block', rect: [73.4, 75.6, -0.4, 0.4], z0: DECK, z: DECK + 0.8, colour: 'steel' },
    { kind: 'block', poly: [[22.1, 0.65], [27.4, 1.25], [27.4, 1.95], [22.1, 1.7]], z0: DECK, z: DECK + 0.9, colour: 'steel', mirror: true },
    { kind: 'block', poly: [[33.7, 1.65], [38.5, 1.1], [39.2, 1.1], [39.2, 2.3], [33.7, 2.15]], z0: DECK, z: DECK + 0.9, colour: 'steel', mirror: true },
    // The 5-inch/25 abaft the fairwater, its muzzle aft.
    ...deckGun({ x: 46.5, z: DECK, dir: 180, barrelFt: 8.6, planLengthFt: FT, platform: 1.3 }),
    // The fairwater: the after platform with its 20 mm, tapering aft; the conning tower; the forward platform.
    {
      kind: 'block', id: 'fairwater', z0: DECK, z: PLATFORM, colour: 'steel', receives: true, wall: 1.2,
      half: curve([[51.85, 0], [52.2, 0.36], [53, 0.72], [53.6, 1.12], [54.2, 1.42], [54.9, 1.5], [55.8, 1.38], [57, 1.35], [62.3, 1.36], [63.1, 1.5], [63.8, 1.65], [64.5, 1.54], [65.1, 1.18], [65.5, 0.62], [65.62, 0]]),
    },
    { kind: 'block', id: 'tower', half: curve([[57, 0], [57.12, 0.9], [57.6, 1.24], [59, 1.3], [61.6, 1.3], [62.35, 1], [62.7, 0]]), z0: PLATFORM, z: 19, colour: 'upper', receives: true },
    lightGun(54.6, 0, PLATFORM, 180, FT),
    lightGun(64.2, 0, PLATFORM, 0, FT),
    { kind: 'block', circle: [56.35, 0, 0.3], z0: PLATFORM, z: 18.5, colour: 'upperLight' },
    // The periscope shears with the lookouts' platform on them, the periscopes and the radars.
    { kind: 'block', half: curve([[57.7, 0], [57.9, 0.62], [58.5, 0.92], [59.8, 0.92], [60.5, 0.62], [60.75, 0]]), z0: 24, z: 24.8, colour: 'steel', receives: true },
    { kind: 'block', capsule: [58, 60.4, -0.36, 0.36], z0: 19, z: 31, colour: 'upperLight' },
    periscope(58.2, 36),
    periscope(59.25, 39),
    periscope(60.2, 39),
  ],
}
