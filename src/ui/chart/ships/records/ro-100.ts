import type { ShipRecord } from '../record.ts'
import { curve } from './fittings.ts'

/**
 * The RO-100 class small submarines (Ko type), from ONI 222-J's line plan and side view of June 1945
 * (`art/plans/README.md`). Her hull is the plan's outline by `scripts/tracePlan.ts`; her casing, conning tower and
 * twin 25 mm are read off the plan over a grid of hundredths of her length, with heights from the side view at the
 * plan's scale. The plan draws her 10.7 hundredths of her length across against her recorded 6 metres in 60.9, so
 * every breadth is narrowed by that much (0.92), the plan's places along her kept.
 */
export const ro100: ShipRecord = {
  name: 'RO-100 class',
  asOf: 'as in the manual of June 1945',
  planLengthFt: 199.8,
  hull: [[0, 0], [0.3, 0.74], [1, 1.12], [2, 1.42], [5, 1.96], [10, 2.62], [15, 3.21], [20, 3.68], [25, 4.08], [30, 4.4], [35, 4.65], [40, 4.82], [45, 4.91], [50, 4.93], [55, 4.91], [60, 4.83], [65, 4.67], [70, 4.42], [75, 4.03], [80, 3.45], [85, 2.72], [90, 1.92], [93, 1.48], [96, 1.03], [98, 0.72], [99, 0.55], [99.6, 0.36], [100, 0]],
  hullZ: 2,
  parts: [
    { kind: 'deck', id: 'casing', surface: 'steel', z0: 2, z: 5, half: curve([[4.8, 0], [7, 0.62], [10, 1.1], [15, 1.62], [21, 2.02], [30, 2.42], [40, 2.65], [50, 2.76], [60, 2.72], [70, 2.55], [80, 2.24], [86, 1.95], [91, 1.55], [95, 1.05], [98, 0.6], [99.6, 0]]) },
    // The conning tower, drawn out to a point aft, the bridge at its fore end, the gun's platform forward of it.
    { kind: 'block', id: 'gunPlatform', half: [[52, 0], ...curve([[52, 1.76], [57.6, 1.76], [58.8, 1.5], [59.7, 0.9], [60, 0]])], z0: 5, z: 8, colour: 'upper', receives: true },
    { kind: 'block', id: 'tower', half: curve([[43.4, 0], [43.9, 0.62], [45, 1.1], [46.5, 1.42], [48.5, 1.66], [51, 1.74], [52.6, 1.74], [53.8, 1.25], [54.4, 0.62], [54.6, 0]]), z0: 5, z: 13.8, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'block', id: 'bridge', half: [[52, 0], ...curve([[52, 1.72], [52.6, 1.72], [53.8, 1.25], [54.4, 0.62], [54.6, 0]])], z0: 13.8, z: 17.6, colour: 'upperLight', wall: 0.14, receives: true },
    { kind: 'block', circle: [48.4, 0, 0.36], z0: 13.8, z: 18, colour: 'upperLight' },
    { kind: 'block', circle: [49.4, 0, 0.36], z0: 13.8, z: 18, colour: 'upperLight' },
    { kind: 'block', circle: [50.7, 0, 0.3], z0: 13.8, z: 21, colour: 'upperLight' },
    { kind: 'mount', rect: [57.4, 58.7, -0.5, 0.5], dir: 0, barrels: [[58.7, -0.22], [58.7, 0.22]], length: 2.3, z: 10.4 },
    // Her hatches, the wireless aerial's post aft and the bollards.
    { kind: 'dots', on: 'casing', at: [[20.7, 0], [65.1, 0.4]], r: 0.7 },
    { kind: 'dots', on: 'casing', at: [[74, 0]], r: 0.4 },
    { kind: 'dots', on: 'casing', at: [[79, 2], [85.7, 1.7], [79, -2], [85.7, -1.7]], r: 0.25 },
    { kind: 'mast', x: 14.6, y: 0, legs: [], z: 9.8, platform: 0.1, platformZ: 9 },
  ],
}
