import type { ShipRecord } from '../record.ts'

/**
 * New Mexico, Mississippi and Idaho as rebuilt in 1931-34, with a tower bridge in place of their cage masts,
 * from the line drawing of the "Idaho class" in FM 30-50 of October 1941 (`art/plans/README.md`). Her hull is
 * the drawing's dashed outline, her bulges; her four triple turrets, superstructure deck, tower, funnel and
 * after tower are read off it over a grid of hundredths of her length. The drawing is a diagram, not a
 * survey: her 5-inch guns stand where it marks them, and her boats, catapults and light guns are left out.
 * Heights are from its side silhouette.
 */
export const newMexico: ShipRecord = {
  name: 'New Mexico class',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 624,
  hull: [[0, 0.6], [2, 1.8], [5, 3], [10, 4.4], [15, 5.5], [20, 6.5], [25, 7.3], [30, 7.9], [36, 8.3], [40, 8.4], [62, 8.4], [68, 8.2], [74, 7.6], [80, 6.6], [85, 5.5], [90, 4], [94, 2.7], [97, 1.4], [99, 0.5], [100, 0]],
  hullZ: 14,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 14, z: 22, hull: { from: 0.5, to: 99.5, inset: 1.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 22, z: 26, hull: { from: 34.5, to: 99.5, inset: 1.1 } },
    // The main battery: four triple 14-inch turrets, the inner pair firing over the outer.
    { kind: 'turret', dir: 180, half: [[20.4, 1.6], [21.4, 2.6], [24.5, 2.6], [26, 1.8], [26, 0]], barbette: [23.4, 2.4], barrels: [-1, 0, 1], muzzle: 15, z0: 22, barbetteZ: 26, z: 36, barrelZ: 31 },
    { kind: 'turret', dir: 180, half: [[28, 1.6], [29, 2.6], [32.4, 2.6], [34, 1.8], [34, 0]], barbette: [31.2, 2.4], barrels: [-1, 0, 1], muzzle: 22.4, z0: 26, barbetteZ: 40, z: 50, barrelZ: 45 },
    { kind: 'turret', dir: 0, half: [[74.4, 0], [74.4, 1.8], [76, 2.6], [79.6, 2.6], [80.6, 1.6]], barbette: [77.4, 2.4], barrels: [-1, 0, 1], muzzle: 86.6, z0: 26, barbetteZ: 30, z: 38, barrelZ: 33 },
    { kind: 'turret', dir: 0, half: [[66.4, 0], [66.4, 1.8], [68, 2.6], [71.4, 2.6], [72.4, 1.6]], barbette: [69.4, 2.4], barrels: [-1, 0, 1], muzzle: 79, z0: 26, barbetteZ: 42, z: 52, barrelZ: 47 },
    // The superstructure deck, with the 5-inch guns where the drawing marks them.
    { kind: 'block', id: 'shelter', half: [[34.6, 0], [34.6, 4.2], [39.2, 4.2], [39.6, 5.6], [44.4, 5.6], [45.2, 6.8], [57.6, 6.8], [57.6, 0]], z0: 26, z: 36, colour: 'deck', receives: true },
    { kind: 'casemate', x: 33.4, y: 3.6, dir: 150, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 39.8, y: 6.6, dir: 90, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 51.8, y: 6.8, dir: 90, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 57.2, y: 6.8, dir: 90, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'gun', x: 41.6, y: 5, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    { kind: 'gun', x: 46.4, y: 6, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    { kind: 'gun', x: 51.2, y: 5.6, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    { kind: 'gun', x: 55.4, y: 5.2, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    // The after tower, the deckhouse, the funnel on its platform, and the tower bridge with the conning tower.
    { kind: 'block', id: 'afterTower', half: [[34.8, 0], [34.8, 1.4], [35.8, 2.2], [37.6, 1.6], [37.6, 0]], z0: 36, z: 80, colour: 'upper', receives: true },
    { kind: 'block', id: 'afterHouse', half: [[37.6, 0], [37.6, 3], [40.4, 3.4], [41.6, 2], [44.6, 1.2], [47.4, 0.5], [47.4, 0]], z0: 36, z: 48, colour: 'upper', receives: true },
    { kind: 'block', id: 'funnelBase', rect: [47.6, 51.2, -2.8, 2.8], z0: 36, z: 46, colour: 'steel', receives: true },
    { kind: 'funnel', capsule: [48.2, 51, -0.95, 0.95], z: 78, grating: true },
    { kind: 'block', id: 'tower1', half: [[56.4, 0], [56.4, 2.4], [59.6, 2.4], [61.6, 1.2], [64.6, 0.6], [64.6, 0]], z0: 36, z: 56, colour: 'upper', receives: true },
    { kind: 'block', id: 'tower2', half: [[56.8, 0], [56.8, 1.9], [59.4, 1.9], [60.6, 0.9], [60.6, 0]], z0: 56, z: 84, colour: 'upper', receives: true },
    { kind: 'block', circle: [58.6, 0, 1], z0: 84, z: 100, colour: 'upperLight' },
    { kind: 'mast', x: 57.2, y: 0, legs: [], z: 125, platform: 0.4, platformZ: 110 },
  ],
}
