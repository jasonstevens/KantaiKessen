import type { ShipRecord } from '../record.ts'

/**
 * Portland and Indianapolis, from the line plan in FM 30-50 of October 1941 (`art/plans/README.md`): three triple 8-inch turrets, two
 * forward and one aft, two funnels with the catapults between them, and a long forecastle. The plan's bow is drawn
 * in broken line, which the tracer loses, so her hull is read off the grid like the rest: her guns, funnels and the
 * outlines of her decks and bridge, over a grid of hundredths of her length. The sheet's side view is a silhouette
 * with no scale, so her heights are judged from it against her length. A first tracing: her light guns and boats
 * are left out.
 */
export const portland: ShipRecord = {
  name: 'Portland class',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 610,
  hull: [[0, 0], [0.5, 0.6], [2, 1.3], [5, 2.2], [10, 3.3], [15, 4], [20, 4.5], [25, 4.8], [33, 5], [60, 5], [68, 4.8], [75, 4.4], [82, 3.6], [88, 2.6], [93, 1.6], [97, 0.7], [99.3, 0.2], [100, 0]],
  hullZ: 16,
  parts: [
    // The upper deck from end to end, and the forecastle to abaft the mainmast.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 16, z: 19, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 19, z: 27, hull: { from: 26.6, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'forecastle', points: [[91, -0.5], [96.5, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[91, 0.5], [96.5, 0.7]] },
    // The main battery.
    { kind: 'turret', dir: 0, half: [[76.5, 0], [76.6, 1.6], [77.2, 1.8], [81.0, 1.6], [81.6, 0.9]], barbette: [79.0, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 85.2, z0: 27, barbetteZ: 29, z: 36, barrelZ: 32, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[68.5, 0], [68.6, 1.6], [69.2, 1.8], [73.0, 1.6], [73.6, 0.9]], barbette: [71.0, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 77.6, z0: 35, barbetteZ: 37, z: 44, barrelZ: 40, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[14, 0.9], [14.6, 1.6], [18.5, 1.8], [19.1, 1.6], [19.2, 0]], barbette: [16.6, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 9.6, z0: 19, barbetteZ: 21, z: 28, barrelZ: 24, barrelWidth: 0.2 },
    // The after control, the mainmast, the after funnel on its house and the 5-inch guns.
    { kind: 'block', half: [[19, 0], [19.4, 1.2], [21, 2.2], [23, 2.2], [23, 0]], z0: 19, z: 36, colour: 'upper', id: 'aftControl', receives: true },
    { kind: 'mast', x: 34, y: 0, legs: [], z: 100, platform: 0.4, platformZ: 66 },
    { kind: 'block', rect: [37.5, 46, -2.3, 2.3], z0: 27, z: 40, colour: 'upper', id: 'aftHouse', receives: true },
    { kind: 'funnel', capsule: [39.8, 43.2, -1.1, 1.1], z: 78, grating: true },
    { kind: 'gun', x: 28.5, y: 3.9, r: 0.6, dir: 0, length: 1.6, z: 33, mirror: true },
    { kind: 'gun', x: 33, y: 4.4, r: 0.6, dir: 0, length: 1.6, z: 33, mirror: true },
    { kind: 'gun', x: 38.5, y: 4.4, r: 0.6, dir: 0, length: 1.6, z: 33, mirror: true },
    { kind: 'gun', x: 43, y: 3.8, r: 0.6, dir: 0, length: 1.6, z: 33, mirror: true },
    // The two catapults, and the forward funnel on its house.
    { kind: 'catapult', x0: 46, x1: 58, y: -3.9, width: 0.5, z: 38 },
    { kind: 'catapult', x0: 46, x1: 58, y: 3.9, width: 0.5, z: 38 },
    { kind: 'block', rect: [55, 62, -2.2, 2.2], z0: 27, z: 40, colour: 'upper', id: 'foreHouse', receives: true },
    { kind: 'funnel', capsule: [56.4, 60.2, -1.1, 1.1], z: 78, grating: true },
    // The bridge and the tripod foremast.
    { kind: 'block', half: [[62, 0], [62, 3.3], [64.5, 3.3], [68, 1.6], [68.5, 0]], z0: 27, z: 62, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [64.4, 0, 1.1], z0: 62, z: 72, colour: 'upperLight' },
    { kind: 'mast', x: 63.4, y: 0, legs: [[62.4, -1.1], [62.4, 1.1]], z: 128, platform: 0.4, platformZ: 96 },
  ],
}
