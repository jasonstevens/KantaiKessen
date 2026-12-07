import type { ShipRecord } from '../record.ts'

/**
 * The Benson class, from the line plan in FM 30-50 of October 1941 (`art/plans/README.md`), its later units, a rough sketch at about half the
 * size of the manual's other plans: five single 5-inch guns, two funnels and two quintuple torpedo tube mounts on
 * the centre line. Her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length. The sheet's side view is a silhouette with no scale, so her heights are
 * judged from it against her length. A first tracing: her light guns and boats are left out.
 */
export const benson: ShipRecord = {
  name: 'Benson class',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 348,
  hull: [[0, 0], [0.4, 2.18], [1, 2.26], [2, 2.53], [3.5, 2.78], [5, 3.09], [7, 3.39], [10, 3.79], [14, 4.34], [18, 4.76], [23, 5.09], [28, 5.19], [34, 5.42], [40, 5.64], [48, 5.8], [56, 5.9], [62, 5.94], [67, 5.78], [72, 5.57], [76, 5.21], [80, 4.72], [84, 4.19], [87, 3.61], [90, 2.93], [92.5, 2.3], [95, 1.71], [97, 1.13], [98.5, 0.72], [99.5, 0.37], [100, 0]],
  hullZ: 5,
  parts: [
    // The upper deck from end to end, and the forecastle.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 5, z: 8, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 8, z: 15, hull: { from: 62.5, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'forecastle', points: [[91.5, -0.5], [96.5, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[91.5, 0.5], [96.5, 0.7]] },
    // The five 5-inch guns.
    { kind: 'turret', dir: 0, half: [[75.6, 0], [75.7, 1.0], [76.3, 1.2], [77.8, 1.0], [78.4, 0.6]], barbette: [77.0, 0.8], barrels: [0], muzzle: 81.4, z0: 15, barbetteZ: 17, z: 22, barrelZ: 18, barrelWidth: 0.2 },
    { kind: 'block', rect: [67, 73, -2.5, 2.5], z0: 15, z: 22, colour: 'upper', id: 'foreHouse', receives: true },
    { kind: 'turret', dir: 0, half: [[69.6, 0], [69.7, 1.0], [70.3, 1.2], [71.8, 1.0], [72.4, 0.6]], barbette: [71.0, 0.8], barrels: [0], muzzle: 75.4, z0: 22, barbetteZ: 24, z: 29, barrelZ: 25, barrelWidth: 0.2 },
    { kind: 'block', half: [[19, 0], [19, 0.9], [23, 2.2], [26, 2.7], [28, 2.7], [28, 0]], z0: 8, z: 15, colour: 'upper', id: 'afterHouse', receives: true },
    { kind: 'block', rect: [28, 62.5, -2.9, 2.9], z0: 8, z: 15, colour: 'upper', id: 'house', receives: true },
    { kind: 'turret', dir: 180, half: [[14.8, 0.6], [15.4, 1.0], [16.9, 1.2], [17.5, 1.0], [17.6, 0]], barbette: [16.2, 0.8], barrels: [0], muzzle: 11.8, z0: 8, barbetteZ: 10, z: 15, barrelZ: 11, barrelWidth: 0.2 },
    { kind: 'gun', x: 21.4, y: 0, r: 1.1, dir: 180, length: 3.2, z: 21 },
    { kind: 'gun', x: 32.6, y: 0, r: 1.1, dir: 180, length: 3.2, z: 21 },
    { kind: 'block', rect: [23.4, 27, -1.3, 1.3], z0: 15, z: 24, colour: 'upper' },
    // The two torpedo tube mounts and the two funnels.
    { kind: 'block', rect: [36.5, 43.5, -1.6, 1.6], z0: 15, z: 19, colour: 'upper' },
    { kind: 'block', rect: [49.5, 56.5, -1.6, 1.6], z0: 15, z: 19, colour: 'upper' },
    { kind: 'funnel', capsule: [44.4, 48.2, -1.3, 1.3], z: 46, grating: true },
    { kind: 'funnel', capsule: [57, 61, -1.3, 1.3], z: 46, grating: true },
    // The bridge and the foremast.
    { kind: 'block', half: [[62.5, 0], [62.5, 5], [64.5, 5], [66, 3.2], [67.6, 2.6], [67.6, 0]], z0: 15, z: 36, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [64.2, 0, 1.5], z0: 36, z: 47, colour: 'upperLight' },
    { kind: 'mast', x: 62, y: 0, legs: [], z: 82, platform: 0.4, platformZ: 56 },
  ],
}
