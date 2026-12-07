import type { ShipRecord } from '../record.ts'

/**
 * The Northampton class, from the line plan in FM 30-50 of October 1941 (`art/plans/README.md`): three triple 8-inch turrets, two
 * forward and one aft, two funnels with the catapults between them and the hangar round the after one. Her hull is
 * the plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length. The sheet's side view is a silhouette with no scale, so her heights are
 * judged from it against her length. A first tracing: her light guns and boats are left out.
 */
export const northampton: ShipRecord = {
  name: 'Northampton class',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 600,
  hull: [[0, 0], [0.4, 0.9], [1, 1.16], [2, 1.26], [3.5, 1.8], [5, 2.33], [7, 2.84], [10, 3.48], [14, 4.07], [18, 4.44], [23, 4.65], [28, 4.74], [34, 4.8], [40, 4.8], [48, 4.8], [56, 4.8], [62, 4.66], [67, 4.41], [72, 4.23], [76, 4.02], [80, 3.76], [84, 3.42], [87, 3.12], [90, 2.72], [92.5, 2.25], [95, 1.7], [97, 1.22], [98.5, 0.7], [99.5, 0.38], [100, 0]],
  hullZ: 16,
  parts: [
    // The upper deck from end to end, and the forecastle to the foremast.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 16, z: 19, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 19, z: 27, hull: { from: 64, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'forecastle', points: [[91, -0.5], [96.5, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[91, 0.5], [96.5, 0.7]] },
    // The main battery.
    { kind: 'turret', dir: 0, half: [[78, 0], [78.1, 1.6], [78.7, 1.8], [82.2, 1.6], [82.8, 0.9]], barbette: [80.4, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 87, z0: 27, barbetteZ: 29, z: 36, barrelZ: 32, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[70.5, 0], [70.6, 1.6], [71.2, 1.8], [75.0, 1.6], [75.6, 0.9]], barbette: [73.0, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 79.4, z0: 35, barbetteZ: 37, z: 44, barrelZ: 40, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[14.6, 0.9], [15.2, 1.6], [18.9, 1.8], [19.5, 1.6], [19.6, 0]], barbette: [17.1, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 11, z0: 19, barbetteZ: 21, z: 28, barrelZ: 24, barrelWidth: 0.2 },
    // The after control with the tripod mainmast, the hangar round the after funnel, and the two catapults.
    { kind: 'block', rect: [20.2, 26.5, -1.7, 1.7], z0: 19, z: 34, colour: 'upper', id: 'aftHouse', receives: true },
    { kind: 'block', rect: [36.5, 41.5, -1.9, 1.9], z0: 19, z: 42, colour: 'upper', id: 'aftControl', receives: true },
    { kind: 'mast', x: 38.6, y: 0, legs: [[37.4, -1.1], [37.4, 1.1]], z: 100, platform: 0.4, platformZ: 66 },
    { kind: 'block', rect: [41.5, 49.5, -3.2, 3.2], z0: 19, z: 40, colour: 'upper', id: 'hangar', receives: true },
    { kind: 'funnel', capsule: [42.4, 46.2, -1.1, 1.1], z: 72, grating: true },
    { kind: 'catapult', x0: 50, x1: 62.5, y: -4.4, width: 0.5, z: 30 },
    { kind: 'catapult', x0: 50, x1: 62.5, y: 4.4, width: 0.5, z: 30 },
    { kind: 'gun', x: 30, y: 3.6, r: 0.6, dir: 0, length: 1.6, z: 25, mirror: true },
    { kind: 'gun', x: 35, y: 3.3, r: 0.6, dir: 0, length: 1.6, z: 25, mirror: true },
    // The forward funnel on its house, the bridge and the tripod foremast.
    { kind: 'block', rect: [57.5, 64, -2.7, 2.7], z0: 19, z: 36, colour: 'upper', id: 'foreHouse', receives: true },
    { kind: 'funnel', capsule: [59.8, 63.2, -1.1, 1.1], z: 72, grating: true },
    { kind: 'block', half: [[64, 0], [64, 2.4], [66, 2.4], [70.5, 1.2], [70.8, 0]], z0: 27, z: 60, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [67, 0, 1], z0: 60, z: 70, colour: 'upperLight' },
    { kind: 'mast', x: 65.5, y: 0, legs: [[64.4, -1.1], [64.4, 1.1]], z: 126, platform: 0.4, platformZ: 96 },
  ],
}
