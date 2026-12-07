import type { ShipRecord } from '../record.ts'

/**
 * The Porter class, from the line plan in FM 30-50 of October 1941 (`art/plans/README.md`): eight 5-inch guns in four twin gun houses, two funnels
 * and two quadruple torpedo tube mounts on the centre line. Her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length. The sheet's side view is a silhouette with no scale, so her heights are
 * judged from it against her length. A first tracing: her light guns and boats are left out.
 */
export const porter: ShipRecord = {
  name: 'Porter class',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 381,
  hull: [[0, 0], [0.4, 1.25], [1, 1.83], [2, 2.23], [3.5, 2.52], [5, 2.79], [7, 3.09], [10, 3.51], [14, 3.96], [18, 4.25], [23, 4.46], [28, 4.6], [34, 4.69], [40, 4.76], [48, 4.76], [56, 4.65], [62, 4.54], [67, 4.72], [72, 4.74], [76, 4.65], [80, 4.51], [84, 4.16], [87, 3.77], [90, 3.3], [92.5, 2.82], [95, 2.17], [97, 1.5], [98.5, 0.86], [99.5, 0.41], [100, 0]],
  hullZ: 5,
  parts: [
    // The upper deck from end to end, and the forecastle.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 5, z: 8, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 8, z: 15, hull: { from: 65, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'forecastle', points: [[91.5, -0.5], [96.5, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[91.5, 0.5], [96.5, 0.7]] },
    // The four twin gun houses, the inner of each pair a deck higher.
    { kind: 'turret', dir: 0, half: [[83, 0], [83.1, 1.2], [83.7, 1.4], [85.6, 1.2], [86.2, 0.7]], barbette: [84.6, 1.0], barrels: [-0.5, 0.5], muzzle: 90, z0: 15, barbetteZ: 17, z: 22, barrelZ: 18, barrelWidth: 0.2 },
    { kind: 'block', rect: [65, 81, -2, 2], z0: 15, z: 23, colour: 'upper', id: 'foreHouse', receives: true },
    { kind: 'turret', dir: 0, half: [[77, 0], [77.1, 1.2], [77.7, 1.4], [79.8, 1.2], [80.4, 0.7]], barbette: [78.7, 1.0], barrels: [-0.5, 0.5], muzzle: 83.4, z0: 23, barbetteZ: 25, z: 30, barrelZ: 26, barrelWidth: 0.2 },
    { kind: 'block', half: [[18, 0], [18, 1.2], [20.5, 2.2], [31, 2.2], [31, 4.3], [37, 4.3], [37, 0]], z0: 8, z: 16, colour: 'upper', id: 'afterHouse', receives: true },
    { kind: 'turret', dir: 180, half: [[17, 0.7], [17.6, 1.2], [19.9, 1.4], [20.5, 1.2], [20.6, 0]], barbette: [18.8, 1.0], barrels: [-0.5, 0.5], muzzle: 13.8, z0: 16, barbetteZ: 18, z: 23, barrelZ: 19, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[11.4, 0.7], [12.0, 1.2], [14.3, 1.4], [14.9, 1.2], [15, 0]], barbette: [13.2, 1.0], barrels: [-0.5, 0.5], muzzle: 7.6, z0: 8, barbetteZ: 10, z: 15, barrelZ: 11, barrelWidth: 0.2 },
    { kind: 'block', circle: [29.2, 0, 1.5], z0: 16, z: 28, colour: 'upperLight' },
    { kind: 'mast', x: 34, y: 0, legs: [[32.8, -1.1], [32.8, 1.1]], z: 74, platform: 0.4, platformZ: 52 },
    // The two torpedo tube mounts and the two funnels.
    { kind: 'block', rect: [39.5, 46, -1.7, 1.7], z0: 8, z: 13, colour: 'upper' },
    { kind: 'block', rect: [52, 59, -1.7, 1.7], z0: 8, z: 13, colour: 'upper' },
    { kind: 'block', circle: [48.7, 0, 1.3], z0: 8, z: 46, colour: 'upper' },
    { kind: 'block', circle: [61, 0, 1.3], z0: 8, z: 46, colour: 'upper' },
    // The bridge and the tripod foremast.
    { kind: 'block', half: [[63, 0], [63, 4.4], [66, 4.4], [70, 1.6], [70.4, 0]], z0: 23, z: 42, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [68, 0, 1.4], z0: 42, z: 52, colour: 'upperLight' },
    { kind: 'mast', x: 64.4, y: 0, legs: [[63.2, -1.1], [63.2, 1.1]], z: 88, platform: 0.4, platformZ: 60 },
  ],
}
