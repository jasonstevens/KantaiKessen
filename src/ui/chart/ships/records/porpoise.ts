import type { ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { casing, deckGun, hatch, lightGun, periscope } from './submarineParts.ts'

/**
 * The Porpoise class, from the booklet of general plans of USS Porpoise (SS-172; US Navy, C. & R. No. 205456, redrawn
 * at the Navy Yard, Philadelphia, and corrected to 9 August 1944; `art/plans/README.md`): sheet 5, her main deck with
 * the bridge drawn on it, and sheet 3, her outboard profile on its waterline, both at an eighth of an inch to the
 * foot. Her hull is the plan's outer line, followed column by column; the casing, the fairwater, the gun's base, the
 * hatches, the raised gratings and the boats' stowage are read off the plan over a grid of hundredths of her length,
 * their heights off the profile. She is as in 1944, with a 20 mm fore and aft of her conning tower and the 3-inch/50
 * moved before the fairwater. The guards of her propellers, under water, the small deck plates and the derricks are
 * left out.
 */
const FT = 301
const DECK = 7.4
const BOW = 10
const PLATFORM = 15.1

export const porpoise: ShipRecord = {
  name: 'Porpoise class',
  asOf: 'Porpoise in 1944',
  planLengthFt: FT,
  hull: [
    [0, 0.55], [0.15, 0.82], [0.4, 0.98], [0.8, 1.05], [1.5, 1.12], [3, 1.26], [4, 1.36], [5, 1.47], [6.5, 1.65], [8, 1.86], [10, 2.15], [12, 2.43],
    [15, 2.75], [18, 3], [21, 3.21], [25, 3.43], [30, 3.65], [35, 3.8], [40, 3.89], [45, 3.92], [50, 3.92], [55, 3.89], [60, 3.79],
    [65, 3.59], [70, 3.33], [73, 3.2], [76, 3.09], [80, 2.93], [84, 2.71], [87, 2.44], [90, 2.08], [93, 1.63], [95, 1.27], [97, 0.88], [99, 0.46], [99.7, 0.32], [99.95, 0.18], [100, 0],
  ],
  hullZ: 3.3,
  parts: [
    ...casing({
      z: DECK,
      bow: { from: 77.5, z: BOW },
      edge: [
        [0.7, 0], [0.8, 0.45], [1.5, 0.8], [3, 1.08], [5, 1.36], [7, 1.62], [9, 1.88], [12, 2.05], [15, 2.32], [20, 2.62], [25, 2.8], [30, 2.92], [35, 3], [45, 3.1], [55, 3.2], [63, 3.25], [70, 3.2],
        [74, 3.1], [77.5, 2.97], [80, 2.85], [84, 2.63], [87, 2.36], [90, 2], [93, 1.55], [95, 1.18], [97, 0.79], [99, 0.36], [99.6, 0],
      ],
      planks: [
        [6.2, 0], [6.3, 0.35], [8, 0.78], [10, 1.12], [12.5, 1.5], [15, 1.78], [18, 2.03], [21, 2.2], [25, 2.34], [30, 2.45], [35, 2.52], [40, 2.62], [45, 2.7], [50, 2.8], [57, 2.95],
        [63, 3.05], [70, 3.1], [74, 3], [77.5, 2.88], [80, 2.76], [84, 2.54], [87, 2.27], [90, 1.92], [93, 1.46], [95, 1.09], [97, 0.7], [98.4, 0.38], [98.5, 0],
      ],
    }),
    ...hatch(14.15, 0, 0.84, DECK),
    ...hatch(29.45, 0, 0.46, DECK),
    ...hatch(51.95, 0, 0.44, DECK),
    ...hatch(80.95, 0, 0.84, BOW),
    { kind: 'block', circle: [18.45, -1.27, 0.55], z0: DECK, z: DECK + 0.8, colour: 'upperLight' },
    { kind: 'block', circle: [79.45, 0.6, 0.55], z0: BOW, z: BOW + 0.8, colour: 'upperLight' },
    { kind: 'block', circle: [11, 0.1, 0.3], z0: DECK, z: DECK + 1.8, colour: 'upperLight' },
    { kind: 'block', circle: [86.4, 0.52, 0.3], z0: BOW, z: BOW + 2, colour: 'upperLight' },
    // The torpedo skids, the engine room's plates and the gratings over the mufflers, raised a little above the deck.
    { kind: 'block', rect: [19.55, 21.4, -0.32, 0.32], z0: DECK, z: DECK + 0.8, colour: 'steel' },
    { kind: 'block', rect: [72.8, 75, -0.4, 0.4], z0: DECK, z: DECK + 0.8, colour: 'steel' },
    { kind: 'block', rect: [22.85, 24.9, -1.15, 1.15], z0: DECK, z: DECK + 0.4, colour: 'steel' },
    { kind: 'block', rect: [33.35, 37.2, -0.97, 1.13], z0: DECK, z: DECK + 0.4, colour: 'steel' },
    { kind: 'block', poly: [[25.75, 1.2], [40.6, 1.45], [40.6, 2.55], [25.75, 2.28]], z0: DECK, z: DECK + 0.8, colour: 'deck', mirror: true },
    // The two boats' stowage forward of the gun, under gratings.
    { kind: 'block', poly: [[69.2, -0.75], ...curve([[73, -0.73], [74.6, -0.88], [76.45, -1.55]]), ...curve([[76.45, -2], [75.2, -2.55], [73.8, -2.78]]), [69.2, -2.78]], z0: DECK, z: DECK + 0.6, colour: 'steel' },
    { kind: 'block', poly: [[68.55, 0.68], ...curve([[72.4, 0.7], [74, 0.88], [75.85, 1.55]]), ...curve([[75.85, 1.95], [74.6, 2.53], [73.2, 2.75]]), [68.55, 2.75]], z0: DECK, z: DECK + 0.6, colour: 'steel' },
    // The doors over the torpedo tubes in the bow's casing.
    { kind: 'block', rect: [78.1, 83.2, 1.38, 2.15], z0: BOW, z: BOW + 0.5, colour: 'steel', mirror: true },
    ...deckGun({ x: 68, z: DECK + 1.2, dir: 0, barrelFt: 9.5, planLengthFt: FT, platform: 0.74 }),
    // The fairwater, pointed aft, its forward platform swelling round the 20 mm; the bridge over the conning tower.
    {
      kind: 'block', id: 'fairwater', z0: DECK, z: PLATFORM, colour: 'steel', receives: true, wall: 1.2,
      half: curve([[52.55, 0], [53.1, 0.38], [54.3, 0.88], [55.6, 1.24], [56.6, 1.36], [58.5, 1.38], [61.8, 1.38], [62.8, 1.48], [63.7, 1.62], [64.6, 1.5], [65.1, 1.05], [65.25, 0.5], [65.28, 0]]),
    },
    { kind: 'block', id: 'tower', half: curve([[58, 0], [58.1, 0.8], [58.5, 1.24], [59.3, 1.32], [61.5, 1.32], [62.2, 1.1], [62.5, 0.6], [62.55, 0]]), z0: PLATFORM, z: 20.4, colour: 'upper', receives: true },
    lightGun(55.2, 0, PLATFORM, 180, FT),
    lightGun(63.7, 0, 13.3, 0, FT),
    { kind: 'block', circle: [61.6, 0, 0.27], z0: 20.4, z: 22, colour: 'upperLight' },
    // The periscope shears, the periscopes and the radars.
    { kind: 'block', capsule: [58.3, 60.7, -0.34, 0.34], z0: 20.4, z: 25.5, colour: 'upperLight' },
    periscope(58.6, 33),
    periscope(59.5, 33),
    periscope(60.4, 27),
    periscope(64.6, 32),
  ],
}
