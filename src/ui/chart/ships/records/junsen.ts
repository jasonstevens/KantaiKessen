import type { ShipRecord } from '../record.ts'
import { curve } from './fittings.ts'

/**
 * The Junsen cruiser submarines, from ONI 222-J's small line plan and side view of the I-1 class, in its war loss
 * section of June 1945 (`art/plans/README.md`). Her hull is the plan's outline by `scripts/tracePlan.ts`; her
 * casing, conning tower and gun are read off the plan over a grid of hundredths of her length, with heights from the
 * side view at the plan's scale. The plan draws the boats after 1942, one gun forward; the after 14 cm they went to
 * war with is added. The class's data stands for every Junsen type, so I-5 to I-8, which carried a floatplane, are
 * drawn as I-1 too.
 */
export const junsen: ShipRecord = {
  name: 'Junsen type',
  asOf: 'the I-1 class, as they went to war',
  planLengthFt: 319.9,
  hull: [[0, 0.95], [1, 1.16], [3, 1.52], [6, 1.98], [10, 2.5], [15, 3.03], [20, 3.5], [25, 3.92], [30, 4.25], [35, 4.5], [40, 4.65], [45, 4.7], [50, 4.68], [55, 4.5], [60, 4.15], [65, 3.7], [70, 3.18], [75, 2.7], [80, 2.24], [85, 1.8], [90, 1.32], [94, 0.84], [97, 0.45], [99, 0.16], [100, 0]],
  hullZ: 3,
  parts: [
    { kind: 'deck', id: 'casing', surface: 'steel', z0: 3, z: 7, half: [[2, 0], [3.2, 0.6], [5.5, 1.15], [9, 1.75], [14, 2.05], [32, 2.2], [35.2, 3.12], [60.8, 3.12], [62, 2.5], [70, 2.42], [76, 2.2], [82, 1.85], [88, 1.35], [94, 0.7], [98.5, 0.15], [99, 0]] },
    // The gun deck, a step higher, narrowing to a point forward.
    { kind: 'block', id: 'gunDeck', half: [[31.8, 0], [31.8, 1.95], [32.8, 2.15], [35.4, 3], [60.8, 3], [64.5, 0]], z0: 7, z: 8.6, colour: 'steel', receives: true },
    { kind: 'block', id: 'tower', half: curve([[43.8, 0], [44.3, 0.7], [45.2, 1.05], [47, 1.25], [50, 1.25], [51.3, 0.9], [52.1, 0.45], [52.4, 0]]), z0: 8.6, z: 17, colour: 'upper', wall: 0.12, receives: true },
    { kind: 'block', id: 'bridge', half: [[48.9, 0], ...curve([[48.9, 1.22], [50, 1.22], [51.3, 0.88], [52.1, 0.45], [52.4, 0]])], z0: 17, z: 20.6, colour: 'upperLight', wall: 0.12, receives: true },
    { kind: 'block', circle: [44.9, 0, 0.42], z0: 17, z: 22, colour: 'upperLight' },
    { kind: 'block', circle: [46.3, 0, 0.42], z0: 17, z: 22, colour: 'upperLight' },
    { kind: 'gun', x: 57, y: 0, r: 0.62, dir: 0, length: 4.9, z: 12.8 },
    { kind: 'gun', x: 38.6, y: 0, r: 0.62, dir: 180, length: 4.9, z: 12.8, offPlan: { plan: 'added', what: 'after 14 cm gun', source: 'Wikipedia, "Japanese submarine I-1": she fired "her deck guns" at Hilo on 30 December 1941, and her sister I-2 had her after 14 cm gun taken off at Yokosuka in late August 1942 to carry a landing craft; its station estimated, the mirror of the forward gun from the tower' } },
    { kind: 'block', rect: [65.1, 68.4, -0.7, 0.7], z0: 5, z: 7.6, colour: 'steel' },
    { kind: 'block', rect: [69.8, 72.4, -0.7, 0.7], z0: 5, z: 7.6, colour: 'steel' },
    { kind: 'dots', on: 'casing', at: [[18.6, 0], [73.4, 0]], r: 0.6 },
    { kind: 'dots', on: 'casing', at: [[82.4, 0], [92.7, 0]], r: 0.35 },
    { kind: 'mast', x: 14, y: 0, legs: [[14, -0.9], [14, 0.9]], z: 14.5, platform: 0.1, platformZ: 14 },
    { kind: 'mast', x: 75.3, y: 0, legs: [], z: 27, platform: 0.15, platformZ: 14 },
  ],
}
