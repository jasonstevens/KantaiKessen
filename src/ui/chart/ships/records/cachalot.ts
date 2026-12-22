import type { ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { casing, deckGun, hatch, lightGun, periscope } from './submarineParts.ts'

/**
 * The Cachalot class, from "Submarine Cachalot, Outboard Profile and Weather Deck" (SS-170; Navy Yard, Portsmouth,
 * N.H., C. & R. No. 201631, revised to 1943; `art/plans/README.md`), a finished drawing at an eighth of an inch to the
 * foot with her deck's planks drawn on it. Her hull is the plan's outer line, followed column by column; the casing,
 * the wooden deck, the fairwater, the gun, the hatches and the gratings over her mufflers are read off the plan over a
 * grid of hundredths of her length, their heights off the profile above it. The guards of her propellers, under water,
 * the derrick and the small fittings are left out.
 */
const FT = 271.9
const DECK = 6.8
const BOW = 9.4
const PLATFORM = 14.4

export const cachalot: ShipRecord = {
  name: 'Cachalot class',
  asOf: 'Cachalot in 1943',
  planLengthFt: FT,
  hull: [
    [0, 0.56], [0.1, 0.7], [0.5, 0.85], [1, 0.98], [1.5, 1.07], [2, 1.15], [3, 1.3], [4.5, 1.5], [6, 1.7], [8, 1.93], [10, 2.12], [12, 2.31], [15, 2.59], [18, 2.87], [21, 3.13], [25, 3.45], [30, 3.8],
    [35, 4.07], [40, 4.25], [45, 4.35], [50, 4.36], [55, 4.29], [60, 4.14], [65, 3.89], [70, 3.55], [75, 3.17], [78, 2.92], [81, 2.67], [84, 2.42], [86, 2.24], [88, 2.06], [90, 1.86],
    [92, 1.63], [94, 1.36], [96, 1], [98, 0.6], [99.3, 0.3], [99.9, 0.18], [100, 0],
  ],
  hullZ: 3,
  parts: [
    ...casing({
      z: DECK,
      bow: { from: 77, z: BOW },
      edge: [
        [0.9, 0], [1, 0.6], [2, 0.95], [4, 1.28], [6, 1.5], [10, 1.96], [15, 2.38], [20, 2.68], [25, 2.9], [30, 3.08], [35, 3.25], [40, 3.42], [47, 3.56], [55, 3.68], [62, 3.66], [66, 3.56], [70, 3.36], [74, 3.1], [77, 2.87],
        [81, 2.57], [84, 2.33], [86, 2.15], [88, 1.96], [90, 1.75], [92, 1.52], [94, 1.24], [96, 0.88], [98, 0.48], [99.3, 0.16], [99.4, 0],
      ],
      planks: [
        [5.6, 0], [5.65, 0.42], [8, 0.78], [11, 1.24], [14, 1.68], [17, 2.05], [20, 2.33], [24, 2.6], [28, 2.76], [34, 2.9], [40, 3], [46, 3.12], [54, 3.3], [61, 3.4], [66, 3.3], [70, 3.2], [74, 3], [77, 2.79],
        [81, 2.5], [84, 2.26], [87.4, 1.94], [87.4, 0],
      ],
    }),
    ...hatch(12.95, 0, 0.92, DECK),
    ...hatch(79.05, 0, 0.92, BOW),
    ...[[3, -0.3, 0.27], [4.55, 0, 0.35]].map(([x, y, r]) => ({ kind: 'block' as const, circle: [x!, y!, r!] as [number, number, number], z0: DECK, z: DECK + 0.5, colour: 'steel' as const })),
    { kind: 'block', circle: [22.3, -1.52, 0.62], z0: DECK, z: DECK + 0.8, colour: 'upperLight' },
    { kind: 'block', circle: [77.4, 1.08, 0.62], z0: BOW, z: BOW + 0.8, colour: 'upperLight' },
    { kind: 'block', circle: [75.7, -1.92, 0.5], z0: DECK, z: DECK + 0.8, colour: 'upperLight' },
    { kind: 'block', circle: [9.5, 0, 0.32], z0: DECK, z: DECK + 1.6, colour: 'upperLight' },
    { kind: 'block', circle: [83.5, 0.3, 0.32], z0: BOW, z: BOW + 1.6, colour: 'upperLight' },
    { kind: 'block', half: curve([[15.6, 0], [16.2, 0.2], [16.9, 0.33], [17.4, 0.3], [17.45, 0]]), z0: DECK, z: DECK + 0.9, colour: 'steel' },
    { kind: 'block', capsule: [72.65, 73.95, 0.6, 1], z0: DECK, z: DECK + 0.6, colour: 'upperLight' },
    { kind: 'block', rect: [74.05, 75.9, 1.8, 2.78], z0: DECK, z: DECK + 0.7, colour: 'steel' },
    { kind: 'block', rect: [76.6, 78, -1.1, -0.2], z0: DECK, z: BOW + 0.7, colour: 'steel' },
    { kind: 'block', rect: [85.7, 86.85, -0.1, 0.95], z0: BOW, z: BOW + 0.7, colour: 'steel' },
    { kind: 'block', rect: [97.15, 97.75, -0.6, -0.08], z0: BOW, z: BOW + 0.5, colour: 'steel' },
    // The perforated gratings over her mufflers.
    { kind: 'block', poly: [[22.8, 1.28], [31.55, 1.28], [31.55, 2.72], [22.8, 2.45]], z0: DECK, z: DECK + 0.8, colour: 'upperLight', mirror: true },
    // The 3-inch gun, abaft the fairwater and trained aft.
    ...deckGun({ x: 42.1, z: DECK, dir: 180, barrelFt: 9.2, planLengthFt: FT, height: 6 }),
    // The fairwater, pointed aft and round forward, and the bridge.
    {
      kind: 'block', id: 'fairwater', z0: DECK, z: PLATFORM, colour: 'steel', receives: true, wall: 1.2,
      half: curve([[49.3, 0], [50.2, 0.42], [51.6, 0.88], [53.2, 1.24], [54.6, 1.32], [59.8, 1.32], [60.8, 1.12], [61.5, 0.6], [61.72, 0]]),
    },
    { kind: 'block', id: 'bridge', half: curve([[54.9, 0], [55, 0.75], [55.3, 1.18], [56, 1.27], [59.7, 1.27], [60.7, 1.06], [61.4, 0.55], [61.6, 0]]), z0: PLATFORM, z: 19, colour: 'upper', receives: true, wall: 1.5 },
    { kind: 'block', circle: [53.4, 0, 0.26], z0: PLATFORM, z: 18, colour: 'upperLight' },
    lightGun(52.3, 0, PLATFORM, 180, FT, 4.5),
    { kind: 'block', rect: [56.65, 57.3, -0.95, 0.95], z0: 19, z: 21, colour: 'upperLight' },
    { kind: 'block', capsule: [55, 58.9, -0.32, 0.32], z0: 19, z: 25.2, colour: 'upperLight' },
    { kind: 'block', circle: [58.75, 0, 0.3], z0: 19, z: 28, colour: 'upperLight' },
    periscope(55.35, 34),
    periscope(56.6, 34),
    periscope(57.65, 34),
  ],
}
