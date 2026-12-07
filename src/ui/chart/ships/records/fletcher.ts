import type { ShipRecord } from '../record.ts'

/**
 * The Fletcher class, from the small line plan in the 1943 FM 30-50's ONI 54-R sheet (`art/plans/README.md`), enlarged fourfold: five single 5-inch gun houses, two
 * forward and three aft, two funnels, two quintuple torpedo tube mounts and a flush deck. The drawing is under 500
 * pixels long and its stern is crowded with depth charge gear, so her hull is read off the grid like the rest: her
 * guns, funnels and the outlines of her decks and bridge, over a grid of hundredths of her length, and her
 * heights off the sheet's figures and side view. A first tracing: her light guns and boats are left out.
 */
export const fletcher: ShipRecord = {
  name: 'Fletcher class',
  asOf: 'as in the manual of 1943',
  planLengthFt: 376,
  hull: [[0, 0], [0.3, 2.4], [3, 3.3], [6, 4], [10, 4.4], [15, 4.7], [25, 5], [45, 5.2], [60, 5.1], [68, 4.7], [75, 4], [82, 3.1], [88, 2.2], [93, 1.4], [97, 0.7], [99.3, 0.25], [100, 0]],
  hullZ: 8,
  parts: [
    // The flush upper deck.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 8, z: 11, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'upper', points: [[92, -0.5], [97, -0.7]] },
    { kind: 'chain', on: 'upper', points: [[92, 0.5], [97, 0.7]] },
    // The five gun houses.
    { kind: 'turret', dir: 0, half: [[81.0, 0], [81.1, 1.0], [81.7, 1.2], [83.2, 1.0], [83.8, 0.6]], barbette: [82.4, 0.8], barrels: [0], muzzle: 86.8, z0: 11, barbetteZ: 13, z: 18, barrelZ: 14, barrelWidth: 0.2 },
    { kind: 'block', half: [[61.5, 0], [61.5, 2.6], [72, 2.6], [77, 1.6], [79.4, 1], [79.4, 0]], z0: 11, z: 19, colour: 'upper', id: 'foreHouse', receives: true },
    { kind: 'turret', dir: 0, half: [[75.0, 0], [75.1, 1.0], [75.7, 1.2], [77.2, 1.0], [77.8, 0.6]], barbette: [76.4, 0.8], barrels: [0], muzzle: 80.8, z0: 19, barbetteZ: 21, z: 26, barrelZ: 22, barrelWidth: 0.2 },
    { kind: 'block', half: [[19, 0], [19.4, 1.4], [21.5, 2.6], [32, 2.6], [34.4, 1.6], [34.6, 0]], z0: 11, z: 19, colour: 'upper', id: 'afterHouse', receives: true },
    { kind: 'turret', dir: 180, half: [[31.0, 0.6], [31.6, 1.0], [33.1, 1.2], [33.7, 1.0], [33.8, 0]], barbette: [32.4, 0.8], barrels: [0], muzzle: 28.0, z0: 19, barbetteZ: 21, z: 26, barrelZ: 22, barrelWidth: 0.2 },
    { kind: 'block', circle: [27.2, 0, 1.3], z0: 19, z: 27, colour: 'upperLight' },
    { kind: 'turret', dir: 180, half: [[21.6, 0.6], [22.2, 1.0], [23.7, 1.2], [24.3, 1.0], [24.4, 0]], barbette: [23.0, 0.8], barrels: [0], muzzle: 18.6, z0: 19, barbetteZ: 21, z: 26, barrelZ: 22, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[15.0, 0.6], [15.6, 1.0], [17.1, 1.2], [17.7, 1.0], [17.8, 0]], barbette: [16.4, 0.8], barrels: [0], muzzle: 12.0, z0: 11, barbetteZ: 13, z: 18, barrelZ: 14, barrelWidth: 0.2 },
    // The two torpedo tube mounts and the two funnels.
    { kind: 'block', rect: [37.5, 44.5, -1.4, 1.4], z0: 11, z: 16, colour: 'upper' },
    { kind: 'block', rect: [49, 55.6, -1.4, 1.4], z0: 11, z: 16, colour: 'upper' },
    { kind: 'block', circle: [46.6, 0, 1.2], z0: 11, z: 47, colour: 'upper' },
    { kind: 'block', circle: [58.2, 0, 1.3], z0: 11, z: 47, colour: 'upper' },
    // The bridge and the foremast.
    { kind: 'block', half: [[63, 0], [63.4, 1.8], [65, 2.5], [70, 2.5], [72.6, 1.4], [73, 0]], z0: 19, z: 41, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [67.6, 0, 1.3], z0: 41, z: 50, colour: 'upperLight' },
    { kind: 'mast', x: 62.4, y: 0, legs: [], z: 83, platform: 0.4, platformZ: 58 },
  ],
}
