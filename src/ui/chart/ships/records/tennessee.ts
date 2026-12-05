import type { ShipRecord } from '../record.ts'

/**
 * Tennessee and California as they stood in 1941, cage masts and all, from the line drawing of the
 * "California class" in FM 30-50 of October 1941 (`art/plans/README.md`). Her hull is the drawing's own
 * outline by `scripts/tracePlan.ts`; her four triple turrets, superstructure deck, masts and two funnels are
 * read off it over a grid of hundredths of her length. The drawing is a diagram, not a survey: her 5-inch
 * guns stand where it marks them, and her boats, catapults and light guns are left out. Heights are from its
 * side silhouette.
 */
export const tennessee: ShipRecord = {
  name: 'Tennessee class',
  asOf: 'as in the manual of October 1941, before the rebuilding of 1942-44',
  planLengthFt: 624,
  hull: [[0, 0], [1, 1.4], [3, 2.6], [6, 3.7], [10, 4.7], [15, 5.7], [18, 6.2], [25, 6.9], [30, 7.3], [36, 7.6], [44, 7.7], [66, 7.7], [72, 7.4], [78, 6.8], [84, 5.8], [88, 4.9], [92, 3.7], [95, 2.6], [97.5, 1.4], [99.3, 0.5], [100, 0]],
  hullZ: 18,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 18, z: 22, hull: { from: 0, to: 100, inset: 0.15 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 22, z: 26, hull: { from: 33, to: 100, inset: 0.15 } },
    // The main battery: four triple 14-inch turrets, the inner pair firing over the outer.
    { kind: 'turret', dir: 180, half: [[23.5, 1.5], [24.5, 2.5], [28.6, 2.6], [29.6, 2], [29.6, 0]], barbette: [27, 2.3], barrels: [-1.1, 0, 1.1], muzzle: 17.6, z0: 22, barbetteZ: 26, z: 35, barrelZ: 30 },
    { kind: 'turret', dir: 180, half: [[31.2, 1.5], [32.2, 2.5], [36.2, 2.6], [37.2, 2], [37.2, 0]], barbette: [34.6, 2.3], barrels: [-1.1, 0, 1.1], muzzle: 25, z0: 26, barbetteZ: 40, z: 50, barrelZ: 45 },
    { kind: 'turret', dir: 0, half: [[74.6, 0], [74.6, 2], [75.6, 2.6], [80, 2.5], [81, 1.5]], barbette: [77.4, 2.3], barrels: [-1.1, 0, 1.1], muzzle: 87.2, z0: 26, barbetteZ: 30, z: 39, barrelZ: 34 },
    { kind: 'turret', dir: 0, half: [[67.4, 0], [67.4, 2], [68.4, 2.6], [72.6, 2.5], [73.6, 1.5]], barbette: [70.2, 2.3], barrels: [-1.1, 0, 1.1], muzzle: 80, z0: 26, barbetteZ: 42, z: 52, barrelZ: 47 },
    // The superstructure deck, with the 5-inch guns along its sides where the drawing marks them.
    { kind: 'block', id: 'shelter', half: [[33, 0], [33, 4], [36.6, 4.2], [37.4, 5], [41.6, 5.8], [43.4, 6], [46, 7.5], [56, 7.5], [57, 5.6], [59.6, 5.6], [60, 3.2], [60.8, 2.4], [60.8, 0]], z0: 26, z: 36, colour: 'deck', receives: true },
    { kind: 'casemate', x: 34.4, y: 4, dir: 170, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 36.6, y: 4.8, dir: 150, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 41.6, y: 6, dir: 120, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 46.4, y: 7.4, dir: 100, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 55.4, y: 7.2, dir: 70, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'gun', x: 40, y: 4.8, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    { kind: 'gun', x: 49.8, y: 6.8, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    { kind: 'gun', x: 54.6, y: 6, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    { kind: 'gun', x: 58.8, y: 4.8, r: 0.5, dir: 60, length: 1.3, z: 42, mirror: true },
    // The after structure with its armoured tower and the cage mainmast, the two funnels with the boat cranes
    // beside them, and the cage foremast with the conning tower before it.
    { kind: 'block', id: 'afterHouse', half: [[37.2, 0], [37.2, 2.2], [40, 2.2], [41, 1.6], [45, 3.2], [46.6, 3.2], [46.6, 0]], z0: 36, z: 46, colour: 'upper', receives: true },
    { kind: 'block', circle: [38.8, 0, 1.3], z0: 46, z: 56, colour: 'upperLight' },
    { kind: 'mast', x: 44.6, y: 0, legs: [], z: 137, platform: 1.3, platformZ: 115 },
    { kind: 'funnel', circle: [51, 0, 1], z: 74, grating: true },
    { kind: 'funnel', circle: [59, 0, 1], z: 74, grating: true },
    { kind: 'jib', from: [51, -5.2], to: [57, -5.2], z: 50 },
    { kind: 'jib', from: [51, 5.2], to: [57, 5.2], z: 50 },
    { kind: 'block', circle: [64, 0, 1.8], z0: 26, z: 56, colour: 'upper', receives: true },
    { kind: 'mast', x: 64, y: 0, legs: [], z: 137, platform: 1.3, platformZ: 115 },
    { kind: 'tub', x: 66, y: 2.8, r: 0.6, z0: 26, z: 34, mirror: true },
  ],
}
