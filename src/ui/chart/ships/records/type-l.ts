import type { ShipRecord } from '../record.ts'
import { curve } from './fittings.ts'

/**
 * The type L submarines, from ONI 222-J's line plan and side view of the RO-60 class of June 1945, the last and most
 * numerous of them (`art/plans/README.md`). Her hull is the plan's outline by `scripts/tracePlan.ts`; her casing,
 * conning tower and gun are read off the plan over a grid of hundredths of her length, with heights from the side
 * view at the plan's scale. The plan draws her a little broad (9.9 hundredths against her recorded 7.4 metres in
 * 78.4), and every breadth is narrowed by that much (0.957). The three older boats, RO-57 to RO-59, which the manual
 * draws with a taller tower and their gun on it, are drawn as the others.
 */
export const typeL: ShipRecord = {
  name: 'Type L',
  asOf: 'the RO-60 class, as in the manual of June 1945',
  planLengthFt: 257.2,
  hull: [[0, 0], [0.2, 0.92], [0.6, 1.38], [1.5, 1.63], [5, 2.06], [10, 2.55], [15, 2.87], [20, 3.07], [25, 3.25], [30, 3.55], [35, 3.95], [40, 4.36], [45, 4.65], [50, 4.72], [55, 4.65], [60, 4.45], [65, 4.12], [70, 3.68], [75, 3.18], [79, 2.76], [83, 2.44], [87, 2.24], [90, 2.05], [93, 1.77], [96, 1.31], [98, 0.86], [99, 0.56], [99.6, 0.35], [100, 0]],
  hullZ: 2,
  parts: [
    { kind: 'deck', id: 'casing', surface: 'steel', z0: 2, z: 5.6, half: [[4, 0], [6, 0.6], [10, 1.4], [14, 1.85], [20, 2.15], [30, 2.26], [60, 2.26], [72, 2.2], [82, 2.12], [88, 1.98], [92, 1.72], [96, 1.12], [98.5, 0.5], [99.6, 0]] },
    // The raised casing under the tower and abaft it, and the gun's platform forward.
    { kind: 'block', id: 'raised', half: [...curve([[29, 0], [29.2, 0.95], [29.8, 1.75], [30.8, 2.2]]), [41.3, 2.25], [42, 2.6], [43, 2.78], ...curve([[58, 2.78], [59.3, 2.35], [60.2, 1.35], [60.5, 0]])], z0: 5.6, z: 7.6, colour: 'steel', receives: true },
    { kind: 'block', half: [[52.5, 0], [52.5, 1.2], [54.5, 2.4], ...curve([[58, 2.4], [59.3, 1.9], [60, 0.95], [60.2, 0]])], z0: 7.6, z: 9.4, colour: 'steel', receives: true },
    { kind: 'block', id: 'tower', half: [...curve([[40.5, 0], [41.3, 0.7], [42.3, 1.2], [43.6, 1.5]]), ...curve([[50.8, 1.56], [51.9, 1.35], [52.7, 0.75], [52.95, 0]])], z0: 7.6, z: 18, colour: 'upper', wall: 0.12, receives: true },
    { kind: 'block', id: 'bridge', half: [[51, 0], ...curve([[51, 1.52], [51.9, 1.35], [52.7, 0.75], [52.95, 0]])], z0: 18, z: 21, colour: 'upperLight', wall: 0.12, receives: true },
    { kind: 'block', half: [[52.9, 0], [52.9, 0.9], [54.4, 0.5], [55.8, 0]], z0: 9.4, z: 12, colour: 'upper' },
    { kind: 'block', circle: [44.5, 0, 0.34], z0: 18, z: 21.4, colour: 'upperLight' },
    { kind: 'block', circle: [46.3, 0, 0.45], z0: 18, z: 21.4, colour: 'upperLight' },
    { kind: 'block', circle: [47.9, 0, 0.42], z0: 18, z: 24, colour: 'upperLight' },
    // The 8 cm gun on its platform.
    { kind: 'gun', x: 57.6, y: 0, r: 0.55, dir: 0, length: 2.6, z: 14 },
    { kind: 'block', rect: [68.2, 70.2, -0.55, 0.55], z0: 5, z: 7.6, colour: 'steel' },
    { kind: 'dots', on: 'casing', at: [[14.9, -0.05], [82.4, 0]], r: 0.45 },
    { kind: 'dots', on: 'casing', at: [[22.7, 1.85], [22.7, -1.85]], r: 0.3 },
    { kind: 'mast', x: 17.8, y: 0, legs: [], z: 9.8, platform: 0.1, platformZ: 9 },
    { kind: 'mast', x: 81.7, y: 0, legs: [], z: 13, platform: 0.1, platformZ: 12 },
  ],
}
