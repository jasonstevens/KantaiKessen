import type { ShipRecord } from '../record.ts'

/**
 * The New Orleans class, from the line plan in FM 30-50 of October 1941 (`art/plans/README.md`): three triple 8-inch turrets, two
 * forward and one aft, two funnels, and the hangar and catapults abaft them. Her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length. The sheet's side view is a silhouette with no scale, so her heights are
 * judged from it against her length. A first tracing: her light guns and boats are left out.
 */
export const newOrleans: ShipRecord = {
  name: 'New Orleans class',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 588,
  hull: [[0, 0], [0.4, 1.24], [1, 2.07], [2, 2.22], [3.5, 2.54], [5, 2.82], [7, 3.16], [10, 3.54], [14, 3.93], [18, 4.23], [23, 4.47], [28, 4.65], [34, 4.86], [40, 5.01], [48, 5.17], [56, 5.1], [62, 5.32], [67, 5.24], [72, 4.92], [76, 4.79], [80, 4.59], [84, 4.29], [87, 3.96], [90, 3.73], [92.5, 3.27], [95, 2.64], [97, 1.95], [98.5, 1.21], [99.5, 0.42], [100, 0]],
  hullZ: 14,
  parts: [
    // The upper deck from end to end, and the forecastle to abaft the hangar.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 14, z: 17, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 17, z: 25, hull: { from: 33, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'forecastle', points: [[91, -0.5], [96.5, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[91, 0.5], [96.5, 0.7]] },
    // The main battery.
    { kind: 'turret', dir: 0, half: [[78, 0], [78.1, 1.6], [78.7, 1.8], [82.4, 1.6], [83, 0.9]], barbette: [80.5, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 87.2, z0: 25, barbetteZ: 27, z: 34, barrelZ: 30, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[71, 0], [71.1, 1.6], [71.7, 1.8], [75.4, 1.6], [76, 0.9]], barbette: [73.5, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 80.2, z0: 33, barbetteZ: 35, z: 42, barrelZ: 38, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[14.5, 0.9], [15.1, 1.6], [18.9, 1.8], [19.5, 1.6], [19.6, 0]], barbette: [17.1, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 10.4, z0: 17, barbetteZ: 19, z: 26, barrelZ: 22, barrelWidth: 0.2 },
    // The after control tower, the cranes, the hangar and the two catapults.
    { kind: 'block', rect: [20.5, 25.2, -1.6, 1.6], z0: 17, z: 42, colour: 'upper', id: 'aftControl', receives: true },
    { kind: 'mast', x: 22.5, y: 0, legs: [], z: 90, platform: 0.4, platformZ: 60 },
    { kind: 'jib', from: [29.5, 4.4], to: [22.5, 1], z: 50 },
    { kind: 'jib', from: [29.5, -4.4], to: [22.5, -1], z: 50 },
    { kind: 'block', rect: [41.5, 46.6, -1.7, 1.7], z0: 25, z: 44, colour: 'upper', id: 'hangar', receives: true },
    { kind: 'catapult', x0: 34, x1: 47.5, y: -4.3, width: 0.5, z: 32 },
    { kind: 'catapult', x0: 34, x1: 47.5, y: 4.3, width: 0.5, z: 32 },
    // The two funnels with the searchlight tower between, and the 5-inch guns.
    { kind: 'funnel', capsule: [47.6, 51.2, -1.1, 1.1], z: 76, grating: true },
    { kind: 'block', rect: [53, 56.6, -1.9, 1.9], z0: 25, z: 52, colour: 'upper' },
    { kind: 'funnel', capsule: [58, 61.8, -1.1, 1.1], z: 76, grating: true },
    { kind: 'gun', x: 48.5, y: 4.8, r: 0.6, dir: 0, length: 1.6, z: 31, mirror: true },
    { kind: 'gun', x: 54, y: 3.6, r: 0.6, dir: 0, length: 1.6, z: 31, mirror: true },
    { kind: 'gun', x: 60, y: 4.6, r: 0.6, dir: 0, length: 1.6, z: 31, mirror: true },
    { kind: 'gun', x: 66.5, y: 4.7, r: 0.6, dir: 0, length: 1.6, z: 31, mirror: true },
    // The bridge and the foremast.
    { kind: 'block', half: [[62.5, 0], [62.5, 3.2], [66, 3.2], [69.5, 1.4], [70, 0]], z0: 25, z: 58, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [66.8, 0, 1], z0: 58, z: 68, colour: 'upperLight' },
    { kind: 'mast', x: 64.5, y: 0, legs: [], z: 118, platform: 0.4, platformZ: 84 },
  ],
}
