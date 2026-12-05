import type { ShipRecord } from '../record.ts'

/**
 * Mogami, Mikuma, Suzuya and Kumano as heavy cruisers with ten 8-inch guns, from the shaded plan in ONI 41-42 of
 * October 1942 (`art/plans/README.md`): before Mogami's rebuilding as an aircraft cruiser in 1943. Her hull is
 * the plan's own outline by `scripts/tracePlan.ts`; her turrets, funnel, 5-inch mounts, catapults and the
 * outlines of her decks and bridge are read off the plan over a grid of hundredths of her length, and her
 * heights off the sheet's side view. A first tracing: her torpedo tubes (under the shelter deck), light guns
 * and boats are left out.
 */
export const mogami: ShipRecord = {
  name: 'Mogami class',
  asOf: 'as in the manual of October 1942, with ten 8-inch guns',
  planLengthFt: 640,
  hull: [[0, 0], [0.3, 0.8], [1, 1.15], [3, 1.5], [6, 2], [10, 2.6], [15, 3.2], [20, 3.7], [25, 4.15], [30, 4.5], [35, 4.65], [55, 4.67], [60, 4.6], [66, 4.6], [70, 4.4], [75, 4], [80, 3.5], [85, 2.9], [90, 2.2], [94, 1.6], [97, 1], [99, 0.5], [99.6, 0.2], [100, 0]],
  hullZ: 14,
  parts: [
    // The upper deck from end to end, and the shelter deck over the middle of her, carrying the aircraft aft.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 14, z: 17, hull: { from: 0, to: 100, inset: 0.1 } },
    {
      kind: 'deck',
      id: 'shelter',
      surface: 'steel',
      z0: 17,
      z: 22,
      half: [[27.6, 0], [27.6, 1.3], [30.5, 4.35], [35, 4.5], [55, 4.52], [60, 4.45], [67, 4.4], [69.6, 2.1], [69.6, 0]],
    },
    { kind: 'chain', on: 'upper', points: [[89.5, -0.6], [96.5, -0.5]] },
    { kind: 'chain', on: 'upper', points: [[89.5, 0.8], [96.5, 0.5]] },
    // The main battery: two turrets aft, the forward of them firing over the after; three forward, the third
    // firing over the second.
    { kind: 'turret', dir: 180, half: [[19.1, 0.75], [19.3, 1.4], [22.2, 1.45], [22.9, 0.9], [23, 0]], barbette: [21.2, 1.25], barrels: [-0.4, 0.4], muzzle: 15, z0: 17, barbetteZ: 19, z: 27, barrelZ: 23, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[24.2, 0.75], [24.4, 1.4], [26.2, 1.45], [26.2, 1.9], [27, 1.9], [27, 1.3], [27.5, 0.8], [27.6, 0]], barbette: [26, 1.25], barrels: [-0.4, 0.4], muzzle: 20.4, z0: 17, barbetteZ: 28, z: 37, barrelZ: 33, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[81.3, 0], [81.4, 0.9], [82, 1.45], [84.5, 1.45], [84.8, 0.75]], barbette: [83, 1.25], barrels: [-0.4, 0.4], muzzle: 88.3, z0: 17, barbetteZ: 19, z: 26, barrelZ: 22, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[73.7, 0], [73.8, 0.9], [74.4, 1.45], [77.2, 1.45], [77.5, 0.75]], barbette: [75.6, 1.25], barrels: [-0.4, 0.4], muzzle: 80.9, z0: 17, barbetteZ: 19, z: 26, barrelZ: 22, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[70.2, 0], [70.3, 1.85], [70.9, 1.85], [70.9, 1.45], [73, 1.45], [73.3, 0.75]], barbette: [71.6, 1.25], barrels: [-0.4, 0.4], muzzle: 77.4, z0: 22, barbetteZ: 29, z: 37, barrelZ: 33, barrelWidth: 0.2 },
    // The two catapults at her sides, the mainmast with the aircraft crane, and the after control position.
    { kind: 'catapult', x0: 33.2, x1: 42.3, y: -4.75, width: 0.5, z: 26 },
    { kind: 'catapult', x0: 33.2, x1: 42.3, y: 4.75, width: 0.5, z: 26 },
    { kind: 'block', id: 'afterHouse', rect: [39, 42.6, -1, 1], z0: 22, z: 34, colour: 'upper', receives: true },
    { kind: 'block', circle: [41.2, 0.2, 0.55], z0: 34, z: 44, colour: 'upperLight' },
    { kind: 'mast', x: 43.3, y: 0, legs: [[44.6, -1.2], [44.6, 1.2]], z: 112, platform: 0.4, platformZ: 78 },
    { kind: 'jib', from: [43.3, 0], to: [35.8, -3.8], z: 58 },
    { kind: 'block', id: 'afterControl', rect: [46, 48.8, -1.4, 1.4], z0: 22, z: 34, colour: 'upper', receives: true },
    { kind: 'block', circle: [47.4, 0, 0.7], z0: 34, z: 42, colour: 'upperLight' },
    // The four twin 5-inch mounts on their round platforms, overhanging her sides.
    { kind: 'tub', x: 47.6, y: 4.3, r: 1.55, z0: 22, z: 26, mirror: true },
    { kind: 'mount', rect: [46.8, 48.4, 3.5, 5.1], dir: 90, barrels: [[47.3, 5.1], [47.9, 5.1]], length: 1.3, z: 34, mirror: true },
    { kind: 'tub', x: 54.2, y: 4.3, r: 1.55, z0: 22, z: 26, mirror: true },
    { kind: 'mount', rect: [53.4, 55, 3.5, 5.1], dir: 90, barrels: [[53.9, 5.1], [54.5, 5.1]], length: 1.3, z: 34, mirror: true },
    // The one large funnel, its two uptakes trunked together and raked aft, with the trunk running forward.
    { kind: 'block', id: 'trunk', poly: [[53.4, -0.95], [57.6, -0.6], [57.6, 0.6], [53.4, 0.95]], z0: 22, z: 44, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [49.6, 53.8, -1.05, 1.05], z: 62, grating: true, uptakes: 2 },
    { kind: 'searchlight', x: 55.6, y: 2.2, r: 0.55, z: 42, mirror: true },
    { kind: 'tub', x: 58.2, y: 2.5, r: 0.5, z0: 22, z: 40, mirror: true },
    { kind: 'tub', x: 61.1, y: 3.6, r: 0.5, z0: 22, z: 34, mirror: true },
    // The foremast and the bridge tower with its director.
    { kind: 'mast', x: 59.3, y: 0, legs: [[61, -2.9], [61, 2.9]], z: 96, platform: 0.4, platformZ: 84 },
    { kind: 'block', id: 'bridge1', half: [[60.8, 0], [60.8, 1.5], [61.6, 2], [64.4, 2], [65.6, 1.2], [65.6, 0]], z0: 22, z: 40, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[61.4, 0], [61.4, 1.8], [64.2, 1.8], [65.1, 1], [65.1, 0]], z0: 40, z: 54, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[61.8, 0], [61.8, 1.4], [64, 1.4], [64.6, 0.8], [64.6, 0]], z0: 54, z: 64, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [63, 0, 0.55], z0: 64, z: 74, colour: 'upperLight' },
  ],
}
