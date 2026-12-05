import type { ShipRecord } from '../record.ts'

/**
 * Nevada and Oklahoma as they stood in 1941, with their tripod masts, from the line drawing of the "Oklahoma
 * class" in FM 30-50 of October 1941 (`art/plans/README.md`). Her hull is the drawing's own outline by
 * `scripts/tracePlan.ts`; her turrets (triples below, twins firing over them), superstructure deck, masts and
 * funnel are read off it over a grid of hundredths of her length. The drawing is a diagram, not a survey: her
 * 5-inch guns stand where it marks them, and her boats, catapults and light guns are left out. Heights are
 * from its side silhouette.
 */
export const nevada: ShipRecord = {
  name: 'Nevada class',
  asOf: 'as in the manual of October 1941, before Nevada was rebuilt in 1942',
  planLengthFt: 583,
  hull: [[0, 0], [1, 1.4], [3, 2.8], [5, 3.6], [8, 4.6], [10, 5.2], [14, 5.4], [16, 6.1], [21, 6.4], [23, 7.1], [30, 7.8], [36, 8.2], [40, 8.3], [66, 8.3], [72, 8], [78, 7.4], [84, 6.3], [88, 5.3], [92, 4], [95, 2.8], [97.5, 1.5], [99, 0.6], [100, 0]],
  hullZ: 18,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 18, z: 22, hull: { from: 0, to: 100, inset: 0.15 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 22, z: 26, hull: { from: 33, to: 100, inset: 0.15 } },
    // The main battery: a triple turret at each end and a twin firing over it.
    { kind: 'turret', dir: 180, half: [[20.8, 1.6], [21.6, 2.8], [23.5, 2.8], [27, 1.8], [27, 0]], barbette: [24, 2.4], barrels: [-1, 0, 1], muzzle: 14.5, z0: 22, barbetteZ: 26, z: 36, barrelZ: 31 },
    { kind: 'turret', dir: 180, half: [[28.4, 1.6], [29.4, 2.6], [31.5, 2.6], [34.4, 1.6], [34.4, 0]], barbette: [31.4, 2.3], barrels: [-0.9, 0.9], muzzle: 21.5, z0: 26, barbetteZ: 40, z: 50, barrelZ: 45 },
    { kind: 'turret', dir: 0, half: [[74, 0], [74, 1.8], [77.5, 2.8], [79.6, 2.8], [80.5, 1.6]], barbette: [77.4, 2.4], barrels: [-1, 0, 1], muzzle: 86.4, z0: 26, barbetteZ: 30, z: 38, barrelZ: 33 },
    { kind: 'turret', dir: 0, half: [[66.4, 0], [66.4, 1.6], [69.5, 2.7], [71.2, 2.7], [72.2, 1.6]], barbette: [69.4, 2.3], barrels: [-0.9, 0.9], muzzle: 79.2, z0: 26, barbetteZ: 42, z: 52, barrelZ: 47 },
    // The superstructure deck, with the 5-inch guns where the drawing marks them: the old ones in their
    // casemates at its corners, the anti-aircraft guns along its edges.
    { kind: 'block', id: 'shelter', half: [[33.2, 0], [33.2, 4], [36, 5.2], [40, 7.3], [58, 7.3], [59, 5], [59, 0]], z0: 26, z: 36, colour: 'deck', receives: true },
    { kind: 'casemate', x: 34.4, y: 4.3, dir: 160, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 39.4, y: 7, dir: 130, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'casemate', x: 57.6, y: 7, dir: 40, length: 2, r: 0.45, z0: 27, z: 35, mirror: true },
    { kind: 'gun', x: 39.5, y: 5.4, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    { kind: 'gun', x: 45.5, y: 6.1, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    { kind: 'gun', x: 50, y: 6.6, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    { kind: 'gun', x: 54, y: 6, r: 0.5, dir: 90, length: 1.3, z: 42, mirror: true },
    // The mainmast on its tripod, the after structure, the funnel, and the foremast with the bridge.
    { kind: 'mast', x: 36.4, y: 0, legs: [[40, -2.6], [40, 2.6]], z: 130, platform: 1.4, platformZ: 110 },
    { kind: 'block', id: 'afterHouse', rect: [37.6, 44, -3, 3], z0: 36, z: 44, colour: 'upper', receives: true },
    { kind: 'block', id: 'funnelBase', half: [[44, 0], [44, 3.8], [47.6, 3.8], [47.6, 2.4], [51, 2.4], [51, 0]], z0: 36, z: 46, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [46.7, 50.7, -1.8, 1.8], z: 76, grating: true },
    { kind: 'block', id: 'bridge', half: [[58.6, 0], [58.6, 2], [61, 1.4], [63.6, 0.8], [63.6, 0]], z0: 36, z: 60, colour: 'upper', receives: true },
    { kind: 'mast', x: 61, y: 0, legs: [[58.2, -2.7], [58.2, 2.7]], z: 130, platform: 1.4, platformZ: 110 },
  ],
}
