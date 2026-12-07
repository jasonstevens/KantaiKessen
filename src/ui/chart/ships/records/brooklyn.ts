import type { ShipRecord } from '../record.ts'

/**
 * The Brooklyn class, from the line plan in FM 30-50 of October 1941 (`art/plans/README.md`), on its Philadelphia sheet, which the manual
 * gives for Brooklyn and St. Louis too: fifteen 6-inch guns in five triple turrets, three forward and two aft, two
 * funnels close together, and the hangar and catapults at the square stern. Her dashed outline
 * breaks the tracer's, so her hull is read off the grid like the rest; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length. The sheet's side view is a silhouette with no scale, so her heights are
 * judged from it against her length. A first tracing: her light guns and boats are left out.
 */
export const brooklyn: ShipRecord = {
  name: 'Brooklyn class',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 608,
  hull: [[0, 0], [0.2, 3.5], [5, 4.2], [10, 4.6], [15, 4.9], [22, 5.1], [30, 5.2], [45, 5.2], [60, 5.1], [66, 4.9], [72, 4.5], [78, 3.9], [84, 3.1], [89, 2.3], [93, 1.5], [96.5, 0.8], [99, 0.3], [100, 0]],
  hullZ: 18,
  parts: [
    // The flush upper deck.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 18, z: 21, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'upper', points: [[92, -0.5], [97, -0.7]] },
    { kind: 'chain', on: 'upper', points: [[92, 0.5], [97, 0.7]] },
    // The main battery: three turrets forward, the middle one raised and the third trained aft, and two aft.
    { kind: 'turret', dir: 0, half: [[78.6, 0], [78.7, 1.4], [79.3, 1.6], [81.8, 1.4], [82.4, 0.8]], barbette: [80.5, 1.2], barrels: [-0.8, 0, 0.8], muzzle: 85.2, z0: 21, barbetteZ: 23, z: 30, barrelZ: 26, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[72.4, 0], [72.5, 1.4], [73.1, 1.6], [75.8, 1.4], [76.4, 0.8]], barbette: [74.4, 1.2], barrels: [-0.8, 0, 0.8], muzzle: 79.6, z0: 29, barbetteZ: 31, z: 38, barrelZ: 34, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[67, 0.8], [67.6, 1.4], [70.1, 1.6], [70.7, 1.4], [70.8, 0]], barbette: [68.9, 1.2], barrels: [-0.8, 0, 0.8], muzzle: 64, z0: 21, barbetteZ: 23, z: 30, barrelZ: 26, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[22, 0.8], [22.6, 1.4], [25.3, 1.6], [25.9, 1.4], [26, 0]], barbette: [24.0, 1.2], barrels: [-0.8, 0, 0.8], muzzle: 19.4, z0: 29, barbetteZ: 31, z: 38, barrelZ: 34, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[16, 0.8], [16.6, 1.4], [19.3, 1.6], [19.9, 1.4], [20, 0]], barbette: [18.0, 1.2], barrels: [-0.8, 0, 0.8], muzzle: 13.4, z0: 21, barbetteZ: 23, z: 30, barrelZ: 26, barrelWidth: 0.2 },
    // The catapults and crane at the stern.
    { kind: 'catapult', x0: 3, x1: 12.6, y: -3.3, width: 0.5, z: 26 },
    { kind: 'catapult', x0: 3, x1: 12.6, y: 3.3, width: 0.5, z: 26 },
    { kind: 'jib', from: [0.8, 0], to: [6.5, 0], z: 48 },
    // The after control, the two funnels with the searchlight platform between, and the 5-inch guns.
    { kind: 'block', half: [[27, 0], [27, 1.2], [30, 2.6], [33.5, 2.6], [33.5, 0]], z0: 21, z: 46, colour: 'upper', id: 'aftControl', receives: true },
    { kind: 'mast', x: 31.6, y: 0, legs: [], z: 104, platform: 0.4, platformZ: 70 },
    { kind: 'block', rect: [33.5, 56, -2.3, 2.3], z0: 21, z: 32, colour: 'upper', id: 'house', receives: true },
    { kind: 'block', circle: [46, 0, 1.4], z0: 32, z: 70, colour: 'upper' },
    { kind: 'block', rect: [49, 51.6, -1.4, 1.4], z0: 32, z: 52, colour: 'upper' },
    { kind: 'block', circle: [54.4, 0, 1.4], z0: 32, z: 70, colour: 'upper' },
    { kind: 'gun', x: 44, y: 4.3, r: 0.6, dir: 0, length: 1.6, z: 27, mirror: true },
    { kind: 'gun', x: 49, y: 4.3, r: 0.6, dir: 0, length: 1.6, z: 27, mirror: true },
    { kind: 'gun', x: 54, y: 4.3, r: 0.6, dir: 0, length: 1.6, z: 27, mirror: true },
    { kind: 'gun', x: 59.5, y: 4.3, r: 0.6, dir: 0, length: 1.6, z: 27, mirror: true },
    // The bridge and the foremast.
    { kind: 'block', half: [[56, 0], [56.4, 3.4], [58.5, 4], [61, 3.2], [63.2, 1.2], [63.4, 0]], z0: 21, z: 58, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [59, 0, 1], z0: 58, z: 68, colour: 'upperLight' },
    { kind: 'mast', x: 57.2, y: 0, legs: [], z: 112, platform: 0.4, platformZ: 80 },
  ],
}
