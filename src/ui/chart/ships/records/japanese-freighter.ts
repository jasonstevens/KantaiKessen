import type { ShipRecord } from '../record.ts'
import { derricks, cargoHatch, mast, vents, winches, windlass } from './cargo.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

/**
 * The Japanese freighters, drawn as the six ships of the Bordeaux Maru class (Bordeaux, Montreal, Nanman, Norfolk,
 * Venice and Wales Maru, 1921-23), a three-island ship of the First World War's kind, from ONI 208-J's plan and side
 * view of them (`art/plans/README.md`). Her hull is the plan's outline by `scripts/tracePlan.ts`, run smooth past the
 * forecastle's break. Her houses, funnel, masts and king posts are read off the plan over a grid of hundredths of her
 * length; her hatches and boats off the side view, their breadths and the winches off the photograph of Wales Maru
 * from overhead on the same page, taken from off her side. Heights are the side view's, at the plan's scale. No gun is
 * drawn: neither shows one.
 */
export const japaneseFreighter: ShipRecord = {
  name: 'Japanese freighter',
  asOf: 'the Bordeaux Maru class, as in the manual of 1945',
  planLengthFt: 424,
  hull: [[0, 0], [0.15, 0.85], [0.5, 1.75], [1, 2.55], [2, 3.68], [3, 4.4], [4, 4.92], [5, 5.3], [6.5, 5.65], [8, 5.85], [10, 6.05], [13, 6.2], [20, 6.3], [40, 6.35], [60, 6.35], [78, 6.33], [83, 6.24], [87, 6.08], [90, 5.86], [92, 5.6], [94, 5.24], [95.5, 4.62], [97, 3.6], [98.2, 2.5], [99.1, 1.4], [100, 0]],
  hullZ: 12,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 10, z: 14, hull: { from: 0, to: 92.4, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 12, z: 23, hull: { from: 91.4, to: 100, inset: 0.1 } },
    // Her six hatches: the small one between the houses is for her bunkers.
    ...cargoHatch(11.8, 19.3, 2.2, 14),
    ...cargoHatch(24.2, 30.9, 2.2, 14),
    ...cargoHatch(32.7, 38.5, 2.2, 14),
    ...cargoHatch(57, 61.3, 1.9, 15.5),
    ...cargoHatch(70.7, 77.6, 2.2, 14),
    ...cargoHatch(83.8, 89.2, 2.2, 14),
    // The poop house, its boat deck cut back round the stern, the steering house and boats on it.
    { kind: 'block', id: 'poopHouse', half: [[1.6, 0], ...curve([[1.6, 0.55], [1.85, 1.2], [2.35, 1.75], [3, 2.05], [3.7, 2.1]]), ...curve([[3.7, 4.45], [5, 5], [6.5, 5.42], [8, 5.68], [10.1, 5.88]]), [10.1, 0]], z0: 14, z: 23, colour: 'upper', receives: true },
    { kind: 'block', rect: [7.4, 10.1, -1.7, 1.7], z0: 23, z: 30, colour: 'upperLight' },
    { kind: 'block', rect: [3.7, 5.9, -0.9, 0.9], z0: 23, z: 26, colour: 'upperLight' },
    coveredBoat(4.7, 9.4, 4.1, 1.55, 23, 27.5, { sharp: true, mirror: true }),
    // The engine house amidships, her funnel at its fore end and the boats along it.
    { kind: 'block', id: 'engineHouse', half: [[39.7, 0], [39.7, 6.15], [52.8, 6.15], [52.8, 2.2], [55.6, 2.2], [55.6, 0]], z0: 14, z: 21, colour: 'upper', receives: true },
    { kind: 'block', id: 'casing', rect: [42.2, 53.8, -1.9, 1.9], z0: 21, z: 25, colour: 'upper', receives: true },
    { kind: 'funnel', circle: [51.6, 0, 1.38], z: 60, blackTop: true },
    { kind: 'block', rect: [43.2, 47.2, -0.9, 0.9], z0: 25, z: 28, colour: 'upperLight' },
    coveredBoat(45.3, 49.9, 4.9, 1.7, 21, 26, { sharp: true, mirror: true }),
    coveredBoat(40.5, 44.1, 4.95, 1.4, 21, 25.4, { sharp: true, mirror: true }),
    ...vents([[43.4, 2.6], [48.2, 2.6], [53.7, 1.5]], 21, 18),
    // The bridge, a tall block across the ship by itself, open wings before the wheelhouse.
    { kind: 'block', id: 'bridgeHouse', rect: [63, 69.4, -6.15, 6.15], z0: 14, z: 21, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridgeMid', rect: [63, 69.4, -3.5, 3.5], z0: 21, z: 35, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge', half: [[68.1, 0], [68.1, 6.3], [69.4, 6.3], [69.4, 0]], z0: 21, z: 39, colour: 'upper', wall: 0.16, receives: true },
    { kind: 'block', rect: [64.5, 69.2, -1.5, 1.5], z0: 35, z: 44, colour: 'upperLight', receives: true },
    // Masts, king posts, winches and ventilators.
    mast(22.4, 93, 66),
    mast(80.6, 95, 70),
    { kind: 'block', circle: [39.2, 3.7, 0.3], z0: 14, z: 41, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [54.8, 3.7, 0.3], z0: 14, z: 41, colour: 'upperLight', mirror: true },
    ...winches(20.9, [1.2], 14),
    ...winches(23.3, [1.2, 2.6], 14),
    ...winches(56.1, [2.9], 14),
    ...winches(79.1, [1.2, 2.6], 14),
    ...winches(82.1, [1.2], 14),
    ...vents([[23.4, 3.9], [31.9, 3.5], [10.9, 3.4], [80, 3.9], [70.1, 4.2], [62.3, 4.4]], 14, 9),
    ...derricks(22, 12.4, 0.6, 1.5, 22),
    ...derricks(22.8, 30.9, 0.6, 1.5, 20),
    ...derricks(38.9, 33.3, 3.4, 1.4, 19),
    ...derricks(55.1, 60.7, 3.4, 1.3, 22),
    ...derricks(80.2, 70.9, 0.6, 1.5, 23),
    ...derricks(81, 89.8, 0.6, 1.4, 25),
    ...windlass(95.2, 'forecastle', 23, [98, 1.5]),
    { kind: 'dots', on: 'forecastle', at: [[93.6, 3.9], [93.6, -3.9], [97, 2.5], [97, -2.5]], r: 0.22 },
    { kind: 'dots', on: 'upper', at: [[21, 5.5], [21, -5.5], [35.6, 5.6], [35.6, -5.6], [59, 5.6], [59, -5.6], [74, 5.6], [74, -5.6]], r: 0.2 },
  ],
}
