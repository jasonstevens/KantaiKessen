import type { ShipRecord } from '../record.ts'

/**
 * Pennsylvania and Arizona as they stood in 1941, with their tripod masts, from the line drawing of the
 * "Arizona class" in FM 30-50 of October 1941 (`art/plans/README.md`). Her hull is the drawing's dashed
 * outline, her bulges; her four triple turrets, superstructure deck, masts and funnel are read off it over a
 * grid of hundredths of her length. The drawing is a diagram, not a survey: her 5-inch guns stand where it
 * marks them, and her boats, catapults and light guns are left out. Heights are from its side silhouette.
 */
export const pennsylvania: ShipRecord = {
  name: 'Pennsylvania class',
  asOf: 'as in the manual of October 1941, before Pennsylvania was rebuilt in 1942-43',
  planLengthFt: 608,
  hull: [[0, 0], [1, 1.5], [3, 2.7], [6, 3.4], [10, 4.3], [15, 5.3], [20, 6.3], [25, 7.2], [30, 7.9], [36, 8.4], [42, 8.5], [62, 8.5], [68, 8.3], [74, 7.7], [80, 6.8], [85, 5.7], [90, 4.3], [94, 3], [97, 1.6], [99, 0.6], [100, 0]],
  hullZ: 14,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 14, z: 22, hull: { from: 0.5, to: 99.5, inset: 1 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 22, z: 26, hull: { from: 33.5, to: 99.5, inset: 1 } },
    // The main battery: four triple 14-inch turrets, the inner pair firing over the outer.
    { kind: 'turret', dir: 180, half: [[20.4, 1.6], [21.4, 2.7], [24.5, 2.7], [26, 1.8], [26, 0]], barbette: [23.4, 2.5], barrels: [-1, 0, 1], muzzle: 15, z0: 22, barbetteZ: 26, z: 36, barrelZ: 31 },
    { kind: 'turret', dir: 180, half: [[28.4, 1.6], [29.4, 2.7], [32.5, 2.7], [34, 1.8], [34, 0]], barbette: [31.4, 2.5], barrels: [-1, 0, 1], muzzle: 22.4, z0: 26, barbetteZ: 40, z: 50, barrelZ: 45 },
    { kind: 'turret', dir: 0, half: [[74.6, 0], [74.6, 1.8], [76.2, 2.7], [79.6, 2.7], [80.6, 1.6]], barbette: [77.6, 2.5], barrels: [-1, 0, 1], muzzle: 86.6, z0: 26, barbetteZ: 30, z: 38, barrelZ: 33 },
    { kind: 'turret', dir: 0, half: [[66.8, 0], [66.8, 1.8], [68.4, 2.7], [71.8, 2.7], [72.8, 1.6]], barbette: [69.8, 2.5], barrels: [-1, 0, 1], muzzle: 79.2, z0: 26, barbetteZ: 42, z: 52, barrelZ: 47 },
    // The superstructure deck, with the 5-inch guns where the drawing marks them.
    { kind: 'block', id: 'shelter', half: [[33.6, 0], [33.6, 4.5], [37, 4.6], [37.6, 6], [42.2, 6], [42.8, 7.3], [50, 7.3], [50.4, 6.6], [55, 6.6], [55.6, 5], [58.3, 5], [58.3, 0]], z0: 26, z: 36, colour: 'deck', receives: true },
    { kind: 'casemate', x: 32.6, y: 3.3, dir: 150, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 37, y: 6.4, dir: 130, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 42.4, y: 7.4, dir: 120, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 50.4, y: 7.3, dir: 60, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 55.6, y: 6.2, dir: 50, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'gun', x: 37, y: 4, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    { kind: 'gun', x: 41.4, y: 5, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    { kind: 'gun', x: 47.2, y: 6, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    { kind: 'gun', x: 52, y: 5.2, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    // The mainmast on its tripod, the after house, the funnel on its platform, and the foremast with the bridge.
    { kind: 'block', id: 'afterHouse', half: [[34.4, 0], [34.4, 2.2], [37.4, 3], [40.4, 2.6], [42.4, 3.6], [43.2, 3.4], [43.2, 0]], z0: 36, z: 46, colour: 'upper', receives: true },
    { kind: 'mast', x: 36, y: 0, legs: [[39.6, -2.4], [39.6, 2.4]], z: 130, platform: 1.5, platformZ: 110 },
    { kind: 'block', id: 'funnelBase', rect: [44.2, 47.6, -3.2, 3.2], z0: 36, z: 46, colour: 'steel', receives: true },
    { kind: 'funnel', capsule: [44.8, 47.8, -1, 1], z: 78, grating: true },
    { kind: 'block', id: 'bridge', half: [[59.6, 0], [59.6, 1.9], [63.4, 1.2], [63.4, 0]], z0: 26, z: 60, colour: 'upper', receives: true },
    { kind: 'mast', x: 62.6, y: 0, legs: [[59.4, -2.7], [59.4, 2.7]], z: 130, platform: 1.5, platformZ: 110 },
  ],
}
