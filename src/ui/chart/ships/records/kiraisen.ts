import type { ShipRecord } from '../record.ts'
import { curve } from './fittings.ts'

/**
 * The Kiraisen minelaying submarines, from ONI 222-J's line plan and side view of the I-121 class of June 1945
 * (`art/plans/README.md`). Her hull is the plan's outline by `scripts/tracePlan.ts`, smoothed across her stern
 * planes' guards, which were under water; her casing, conning tower and gun are read off the plan over a grid of
 * hundredths of her length, with heights from the side view at the plan's scale, and every breadth narrowed a
 * fiftieth to her recorded 7.5 metres.
 */
export const kiraisen: ShipRecord = {
  name: 'Kiraisen type',
  asOf: 'as in the manual of June 1945',
  planLengthFt: 279.5,
  hull: [[0, 0], [0.3, 0.86], [1, 1.28], [2.5, 1.68], [5, 2.16], [8, 2.62], [12, 3.05], [16, 3.4], [22, 3.79], [30, 4.13], [40, 4.36], [50, 4.42], [60, 4.4], [66, 4.31], [70, 4.17], [75, 3.88], [80, 3.44], [85, 2.82], [90, 2.06], [94, 1.38], [97, 0.8], [99, 0.32], [100, 0]],
  hullZ: 2,
  parts: [
    { kind: 'deck', id: 'casing', surface: 'steel', z0: 2, z: 5.6, half: [[2, 0], [3.5, 0.75], [6, 1.35], [10, 2.15], [13, 2.32], [46, 2.32], [47, 2.75], [69, 2.75], [71.5, 2.25], [80, 1.85], [87, 1.42], [93, 0.88], [97.5, 0.35], [99, 0]] },
    { kind: 'block', id: 'gunDeck', half: [[46, 0], [46, 1.15], [57, 1.15], [69, 1.9], [75, 1.85], [78.4, 0]], z0: 5.6, z: 7, colour: 'steel', receives: true },
    { kind: 'block', id: 'tower', half: curve([[48, 0], [48.7, 0.5], [50, 0.92], [51.6, 1.16], [54.2, 1.18], [55.8, 0.98], [56.8, 0.55], [57.1, 0]]), z0: 7, z: 14.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge', half: curve([[49.4, 0], [50, 0.85], [51.6, 1.08], [54, 1.1], [55.6, 0.9], [56.4, 0]]), z0: 14.5, z: 18.4, colour: 'upperLight', wall: 0.12, receives: true },
    { kind: 'block', circle: [49.5, 0, 0.34], z0: 14.5, z: 19.8, colour: 'upperLight' },
    { kind: 'block', circle: [54.7, 0, 0.34], z0: 14.5, z: 19.4, colour: 'upperLight' },
    // The 14 cm gun, well forward of the tower.
    { kind: 'gun', x: 68.6, y: 0, r: 0.72, dir: 0, length: 5.2, z: 10.6 },
    // The mine room's hatches aft, and the others along her.
    { kind: 'block', circle: [20.1, 0, 1.12], z0: 5.6, z: 7, colour: 'steel' },
    { kind: 'dots', on: 'casing', at: [[8, -0.85], [11, 0]], r: 0.85 },
    { kind: 'dots', on: 'casing', at: [[33.2, 0], [26.3, -1.9], [26.3, 1.9]], r: 0.4 },
    { kind: 'block', rect: [40.1, 42, -0.4, 0.4], z0: 5, z: 7.6, colour: 'steel' },
    { kind: 'block', rect: [84, 86, -0.5, 0.5], z0: 5, z: 7.6, colour: 'steel' },
    { kind: 'mast', x: 12.1, y: 0, legs: [[11.6, -0.9], [11.6, 0.9]], z: 10.4, platform: 0.1, platformZ: 10 },
    { kind: 'mast', x: 89.6, y: 0, legs: [], z: 13, platform: 0.1, platformZ: 12.5 },
  ],
}
