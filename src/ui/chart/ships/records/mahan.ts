import type { ShipRecord } from '../record.ts'

/**
 * The Mahan class, from the line plan in FM 30-50 of October 1941 (`art/plans/README.md`): five single 5-inch guns, two forward and three aft, two
 * funnels and twelve torpedo tubes in three mounts, one on the centre line between the funnels and two abreast
 * abaft them. Her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length. The sheet's side view is a silhouette with no scale, so her heights are
 * judged from it against her length. A first tracing: her light guns and boats are left out.
 */
export const mahan: ShipRecord = {
  name: 'Mahan class',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 341,
  hull: [[0, 0], [0.4, 3.4], [1, 3.47], [2, 3.63], [3.5, 3.85], [5, 4.03], [7, 4.23], [10, 4.51], [14, 4.76], [18, 4.62], [23, 4.73], [28, 4.85], [34, 4.88], [40, 4.89], [48, 4.77], [56, 4.58], [62, 4.43], [67, 4.59], [72, 4.54], [76, 4.45], [80, 4.23], [84, 4.08], [87, 3.72], [90, 3.21], [92.5, 2.77], [95, 2.25], [97, 1.71], [98.5, 1.22], [99.5, 0.84], [100, 0]],
  hullZ: 5,
  parts: [
    // The upper deck from end to end, and the forecastle.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 5, z: 8, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 8, z: 15, hull: { from: 66, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'forecastle', points: [[91.5, -0.5], [96.5, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[91.5, 0.5], [96.5, 0.7]] },
    // The five 5-inch guns.
    { kind: 'turret', dir: 0, half: [[84.0, 0], [84.1, 1.0], [84.7, 1.2], [86.2, 1.0], [86.8, 0.6]], barbette: [85.4, 0.8], barrels: [0], muzzle: 89.8, z0: 15, barbetteZ: 17, z: 22, barrelZ: 18, barrelWidth: 0.2 },
    { kind: 'block', rect: [72, 80, -1.9, 1.9], z0: 15, z: 22, colour: 'upper', id: 'foreHouse', receives: true },
    { kind: 'tub', x: 79.8, y: 0, r: 2.6, z0: 22, z: 25 },
    { kind: 'turret', dir: 0, half: [[77.0, 0], [77.1, 1.0], [77.7, 1.2], [79.2, 1.0], [79.8, 0.6]], barbette: [78.4, 0.8], barrels: [0], muzzle: 82.8, z0: 22, barbetteZ: 24, z: 29, barrelZ: 25, barrelWidth: 0.2 },
    { kind: 'block', half: [[13, 0], [13.4, 1.6], [15, 3], [18, 3.2], [19.6, 2], [33.5, 2], [33.5, 0]], z0: 8, z: 15, colour: 'upper', id: 'afterHouse', receives: true },
    { kind: 'gun', x: 29.6, y: 0, r: 1.1, dir: 0, length: 3.2, z: 21 },
    { kind: 'gun', x: 20, y: 0, r: 1.1, dir: 180, length: 3.2, z: 21 },
    { kind: 'gun', x: 11.6, y: 0, r: 1.1, dir: 180, length: 3.2, z: 14 },
    { kind: 'block', rect: [23, 27.6, -1.4, 1.4], z0: 15, z: 21, colour: 'upper' },
    // The three torpedo tube mounts, the searchlight tower and the two funnels.
    { kind: 'block', rect: [35, 42.5, 1.4, 4.1], z0: 8, z: 12, colour: 'upper', mirror: true },
    { kind: 'block', rect: [52.5, 59.6, -1.7, 1.7], z0: 8, z: 13, colour: 'upper' },
    { kind: 'block', circle: [44.8, 0, 1.6], z0: 8, z: 30, colour: 'upperLight' },
    { kind: 'block', circle: [48.7, 0, 1.3], z0: 8, z: 44, colour: 'upper' },
    { kind: 'block', circle: [61.8, 0, 1.3], z0: 8, z: 44, colour: 'upper' },
    // The bridge and the tripod foremast.
    { kind: 'block', half: [[63.5, 0], [63.5, 1.6], [66, 1.6], [66, 4.3], [69.5, 4.3], [71.6, 2.3], [72, 0]], z0: 15, z: 36, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [68.6, 0, 1.3], z0: 36, z: 46, colour: 'upperLight' },
    { kind: 'mast', x: 65, y: 0, legs: [[64, -1.1], [64, 1.1]], z: 84, platform: 0.4, platformZ: 56 },
  ],
}
