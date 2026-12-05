import type { ShipRecord } from '../record.ts'

/**
 * Colorado, Maryland and West Virginia as they stood in 1941, cage masts and all, from the line drawing in
 * FM 30-50 of October 1941 (`art/plans/README.md`). Her hull is the drawing's own outline by
 * `scripts/tracePlan.ts`; her turrets, superstructure deck, masts and two funnels are read off it over a grid of
 * hundredths of her length. The drawing is a diagram, not a survey: it marks her 5-inch guns by arrows and
 * shows little else, so her secondary guns stand where it marks them and her boats and light guns are left
 * out. Heights are from its side silhouette, which is to a rougher scale than the plan.
 */
export const colorado: ShipRecord = {
  name: 'Colorado class',
  asOf: 'as in the manual of October 1941, before the rebuilding of 1942-44',
  planLengthFt: 624,
  hull: [[0, 0], [1, 1.3], [2, 2], [5, 3.2], [10, 4.6], [15, 5.6], [20, 6.4], [25, 7], [30, 7.4], [35, 7.7], [40, 7.8], [68, 7.8], [72, 7.5], [76, 7], [80, 6.4], [84, 5.7], [88, 4.7], [92, 3.5], [95, 2.4], [97.5, 1.3], [99.3, 0.4], [100, 0]],
  hullZ: 18,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 18, z: 22, hull: { from: 0, to: 100, inset: 0.15 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 22, z: 26, hull: { from: 34.5, to: 100, inset: 0.15 } },
    // The main battery: four twin 16-inch turrets, the inner pair firing over the outer.
    { kind: 'turret', dir: 180, half: [[23, 1.5], [24, 2.5], [29, 2.6], [29.8, 2], [29.8, 0]], barbette: [26.8, 2.3], barrels: [-1, 1], muzzle: 17, z0: 22, barbetteZ: 26, z: 35, barrelZ: 30 },
    { kind: 'turret', dir: 180, half: [[30.4, 1.5], [31.4, 2.5], [36.2, 2.6], [37, 2], [37, 0]], barbette: [34, 2.3], barrels: [-1, 1], muzzle: 24.2, z0: 26, barbetteZ: 40, z: 50, barrelZ: 45 },
    { kind: 'turret', dir: 0, half: [[74.7, 0], [74.7, 2], [75.5, 2.6], [80.2, 2.5], [81, 1.5]], barbette: [77.6, 2.3], barrels: [-1, 1], muzzle: 87.5, z0: 26, barbetteZ: 30, z: 39, barrelZ: 34 },
    { kind: 'turret', dir: 0, half: [[67.6, 0], [67.6, 2], [68.4, 2.6], [72.6, 2.5], [73.4, 1.5]], barbette: [70.4, 2.3], barrels: [-1, 1], muzzle: 80.2, z0: 26, barbetteZ: 42, z: 52, barrelZ: 47 },
    // The superstructure deck, with the 5-inch guns along its sides where the drawing marks them.
    { kind: 'block', id: 'shelter', half: [[34.6, 0], [34.6, 5], [37.5, 6], [41, 6.2], [44, 7.6], [54, 7.6], [57.5, 6], [59.6, 5.6], [60, 2.6], [60.8, 2], [60.8, 0]], z0: 26, z: 36, colour: 'deck', receives: true },
    { kind: 'casemate', x: 37, y: 5.5, dir: 150, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 40.5, y: 6.2, dir: 120, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 45.5, y: 7.4, dir: 100, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 54.5, y: 7.2, dir: 70, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 58.5, y: 5.8, dir: 45, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'gun', x: 46.5, y: 5.8, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    { kind: 'gun', x: 53, y: 5.8, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    { kind: 'gun', x: 58.6, y: 4.6, r: 0.5, dir: 60, length: 1.3, z: 42, mirror: true },
    // The after structure with its armoured tower and the cage mainmast, the two funnels with the boat cranes
    // beside them, and the cage foremast with the conning tower before it.
    { kind: 'block', id: 'afterHouse', half: [[37.4, 0], [37.4, 2.4], [39.2, 2.4], [40.5, 1.8], [45.2, 3.3], [47.2, 3.3], [47.2, 0]], z0: 36, z: 46, colour: 'upper', receives: true },
    { kind: 'block', circle: [39.9, 0, 1.3], z0: 46, z: 56, colour: 'upperLight' },
    { kind: 'mast', x: 44.6, y: 0, legs: [], z: 137, platform: 1.3, platformZ: 115 },
    { kind: 'funnel', circle: [51.2, 0, 1.1], z: 74, grating: true },
    { kind: 'funnel', circle: [59, 0, 1.1], z: 74, grating: true },
    { kind: 'jib', from: [50.6, -5.1], to: [57.2, -5.1], z: 50 },
    { kind: 'jib', from: [50.6, 5.1], to: [57.2, 5.1], z: 50 },
    { kind: 'block', circle: [64.6, 0, 1.9], z0: 26, z: 56, colour: 'upper', receives: true },
    { kind: 'mast', x: 64.6, y: 0, legs: [], z: 137, platform: 1.3, platformZ: 115 },
    { kind: 'tub', x: 67, y: 2.9, r: 0.6, z0: 26, z: 34, mirror: true },
  ],
}
