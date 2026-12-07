import type { ShipRecord } from '../record.ts'

/**
 * The Farragut class, from the line plan in FM 30-50 of October 1941 (`art/plans/README.md`): five single 5-inch guns, two in gun houses
 * forward and three open, two funnels and two quadruple torpedo tube mounts on the centre line. Her hull is the
 * plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length. The sheet's side view is a silhouette with no scale, so her heights are
 * judged from it against her length. A first tracing: her light guns and boats are left out.
 */
export const farragut: ShipRecord = {
  name: 'Farragut class',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 341,
  hull: [[0, 0], [0.4, 1.4], [1, 1.96], [2, 2.42], [3.5, 2.64], [5, 3.11], [7, 3.23], [10, 3.63], [14, 3.99], [18, 4.18], [23, 4.4], [28, 4.55], [34, 4.56], [40, 4.66], [48, 4.66], [56, 4.55], [62, 4.44], [67, 4.66], [72, 4.55], [76, 4.39], [80, 4.16], [84, 4.05], [87, 3.68], [90, 2.9], [92.5, 2.38], [95, 2.06], [97, 1.55], [98.5, 1.12], [99.5, 0.74], [100, 0]],
  hullZ: 5,
  parts: [
    // The upper deck from end to end, and the forecastle.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 5, z: 8, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 8, z: 15, hull: { from: 64.5, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'forecastle', points: [[91.5, -0.5], [96.5, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[91.5, 0.5], [96.5, 0.7]] },
    // The five 5-inch guns.
    { kind: 'turret', dir: 0, half: [[83.2, 0], [83.3, 1.0], [83.9, 1.2], [85.4, 1.0], [86.0, 0.6]], barbette: [84.6, 0.8], barrels: [0], muzzle: 89.0, z0: 15, barbetteZ: 17, z: 22, barrelZ: 18, barrelWidth: 0.2 },
    { kind: 'block', half: [[71, 0], [71, 2.3], [77, 2.3], [81.6, 0.8], [82, 0]], z0: 15, z: 22, colour: 'upper', id: 'foreHouse', receives: true },
    { kind: 'turret', dir: 0, half: [[76.2, 0], [76.3, 1.0], [76.9, 1.2], [78.4, 1.0], [79.0, 0.6]], barbette: [77.6, 0.8], barrels: [0], muzzle: 82.0, z0: 22, barbetteZ: 24, z: 29, barrelZ: 25, barrelWidth: 0.2 },
    { kind: 'block', half: [[13.5, 0], [14, 1], [18, 3.3], [21, 2.4], [29, 2.4], [29, 0]], z0: 8, z: 15, colour: 'upper', id: 'afterHouse', receives: true },
    { kind: 'gun', x: 21, y: 0, r: 1.1, dir: 180, length: 3.2, z: 21 },
    { kind: 'gun', x: 12, y: 0, r: 1.1, dir: 180, length: 3.2, z: 14 },
    { kind: 'tub', x: 49.4, y: 0, r: 2.3, z0: 8, z: 12 },
    { kind: 'gun', x: 49.6, y: 0, r: 1.1, dir: 180, length: 3.2, z: 14 },
    { kind: 'block', circle: [26, 0, 1.3], z0: 15, z: 24, colour: 'upperLight' },
    // The two torpedo tube mounts and the two funnels.
    { kind: 'block', rect: [29, 35.6, -1.6, 1.6], z0: 8, z: 13, colour: 'upper' },
    { kind: 'block', rect: [39, 45, -1.6, 1.6], z0: 8, z: 13, colour: 'upper' },
    { kind: 'funnel', capsule: [52.4, 56.2, -1.3, 1.3], z: 44, grating: true },
    { kind: 'funnel', capsule: [60.8, 63.8, -1.2, 1.2], z: 44, grating: true },
    // The bridge and the foremast.
    { kind: 'block', half: [[64.5, 0], [64.5, 4.4], [68.5, 4.4], [70.8, 2.4], [71, 0]], z0: 15, z: 36, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [68.4, 0, 1.3], z0: 36, z: 46, colour: 'upperLight' },
    { kind: 'mast', x: 66, y: 0, legs: [], z: 84, platform: 0.4, platformZ: 56 },
    { kind: 'mast', x: 26, y: 0, legs: [], z: 60, platform: 0.3, platformZ: 44 },
  ],
}
