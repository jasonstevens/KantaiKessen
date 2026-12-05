import type { ShipRecord } from '../record.ts'

/**
 * Ise and Hyuga as battleships, before their after turrets gave way to a flight deck in 1943, from the shaded
 * plan and side view on their sheet in ONI 41-42 of October 1942 (`art/plans/README.md`). Her hull is the
 * plan's own outline by `scripts/tracePlan.ts`; her six twin turrets, the casemate guns along her sides,
 * pagoda, funnel and after tower are read off it over a grid of hundredths of her length. Her catapult, boats,
 * light guns and rigging are left out, and only the pair of 5-inch mounts the plan shows clearly is drawn.
 * Heights are from the side view's scale.
 */
export const ise: ShipRecord = {
  name: 'Ise class',
  asOf: "as on the Office of Naval Intelligence's sheet of October 1942",
  planLengthFt: 683,
  hull: [[0, 0], [2, 1], [5, 2], [9, 3.3], [11, 4], [15, 4.9], [20, 5.6], [25, 6.2], [30, 6.6], [35, 7], [42, 7.3], [50, 7.5], [55, 7.5], [60, 7.4], [66, 7], [72, 6.3], [78, 5.2], [83, 3.9], [86, 3.6], [90, 3.3], [94, 2.6], [97, 1.6], [99, 0.6], [100, 0]],
  hullZ: 16,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 16, z: 19, hull: { from: 0, to: 100, inset: 0.15 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 19, z: 26, hull: { from: 11, to: 100, inset: 0.15 } },
    { kind: 'chain', on: 'forecastle', points: [[86.5, -1.4], [96.5, -0.6]] },
    { kind: 'chain', on: 'forecastle', points: [[86.5, 1.4], [96.5, 0.6]] },
    { kind: 'jib', from: [6.5, -1.6], to: [12.2, -1], z: 44 },
    // The main battery: six twin 14-inch turrets in three pairs, the inner of each pair firing over the outer.
    { kind: 'turret', dir: 180, half: [[13.9, 1.3], [14.8, 2.2], [17.8, 2.2], [19.2, 1.3], [19.2, 0]], barbette: [17, 2], barrels: [-0.6, 0.6], muzzle: 9, z0: 26, barbetteZ: 28, z: 37, barrelZ: 33 },
    { kind: 'turret', dir: 180, half: [[20.3, 1.3], [21.2, 2.2], [23.2, 2.2], [24.3, 1.3], [24.3, 0]], barbette: [22.6, 2], barrels: [-0.6, 0.6], muzzle: 15.3, z0: 26, barbetteZ: 38, z: 47, barrelZ: 43 },
    { kind: 'turret', dir: 180, half: [[35.2, 1.3], [36.1, 2.2], [38, 2.2], [39.1, 1.3], [39.1, 0]], barbette: [37.4, 2], barrels: [-0.6, 0.6], muzzle: 30.1, z0: 26, barbetteZ: 30, z: 39, barrelZ: 35 },
    { kind: 'turret', dir: 180, half: [[41.6, 1.3], [42.5, 2.2], [44.4, 2.2], [45.4, 1.3], [45.4, 0]], barbette: [43.8, 2], barrels: [-0.6, 0.6], muzzle: 36.6, z0: 26, barbetteZ: 40, z: 49, barrelZ: 45 },
    { kind: 'turret', dir: 0, half: [[74.3, 0], [74.3, 1.3], [75.6, 2.2], [78.6, 2.2], [79.5, 1.3]], barbette: [76.2, 2], barrels: [-0.6, 0.6], muzzle: 84.2, z0: 26, barbetteZ: 29, z: 38, barrelZ: 34 },
    { kind: 'turret', dir: 0, half: [[68.3, 0], [68.3, 1.3], [69.6, 2.2], [72.3, 2.2], [73.2, 1.3]], barbette: [70.2, 2], barrels: [-0.6, 0.6], muzzle: 78.4, z0: 26, barbetteZ: 39, z: 48, barrelZ: 44 },
    // The 5.5-inch guns in their casemates along the forecastle deck's sides.
    { kind: 'casemate', x: 38, y: 6.6, dir: 120, length: 2, r: 0.45, z0: 20, z: 25, mirror: true },
    { kind: 'casemate', x: 46, y: 6.9, dir: 120, length: 2, r: 0.45, z0: 20, z: 25, mirror: true },
    { kind: 'casemate', x: 51.5, y: 7, dir: 60, length: 2, r: 0.45, z0: 20, z: 25, mirror: true },
    { kind: 'casemate', x: 56, y: 7, dir: 60, length: 2, r: 0.45, z0: 20, z: 25, mirror: true },
    { kind: 'casemate', x: 61, y: 6.8, dir: 60, length: 2, r: 0.45, z0: 20, z: 25, mirror: true },
    { kind: 'casemate', x: 65, y: 6.6, dir: 60, length: 2, r: 0.45, z0: 20, z: 25, mirror: true },
    { kind: 'casemate', x: 69.5, y: 6.1, dir: 60, length: 2, r: 0.45, z0: 20, z: 25, mirror: true },
    { kind: 'casemate', x: 74, y: 5.4, dir: 60, length: 2, r: 0.45, z0: 20, z: 25, mirror: true },
    // The after tower with the mainmast, the funnel, and the pagoda with a 5-inch mount on a platform
    // either side of it.
    { kind: 'block', id: 'afterTower', half: [[24.3, 0], [24.3, 1.8], [25.6, 3], [28.6, 3], [30, 1.8], [30, 0]], z0: 26, z: 50, colour: 'upper', receives: true },
    { kind: 'block', circle: [26.4, 0, 1.2], z0: 50, z: 74, colour: 'upperLight' },
    { kind: 'mast', x: 27.2, y: 0, legs: [[29.4, -2.2], [29.4, 2.2]], z: 135, platform: 0.4, platformZ: 96 },
    { kind: 'block', id: 'funnelBase', rect: [46.4, 53, -1.9, 1.9], z0: 26, z: 44, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [48.2, 51.2, -1, 1], z: 82, grating: true },
    { kind: 'block', id: 'pagoda1', half: [[58.6, 0], [58.6, 1.6], [60, 2.6], [65, 2.6], [68, 1], [68, 0]], z0: 26, z: 58, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda2', half: [[60.4, 0], [60.4, 1.6], [64.4, 1.6], [65.6, 0.8], [65.6, 0]], z0: 58, z: 104, colour: 'upper', receives: true },
    { kind: 'block', circle: [62.6, 0, 1.2], z0: 104, z: 128, colour: 'upperLight' },
    { kind: 'mast', x: 62, y: 0, legs: [], z: 138, platform: 0.4, platformZ: 131 },
    { kind: 'tub', x: 58.8, y: 5.4, r: 1.3, z0: 26, z: 36, mirror: true },
    { kind: 'mount', rect: [58, 59.6, 4.7, 6.1], dir: 90, barrels: [[58.5, 6.1], [59.1, 6.1]], length: 1.3, z: 44, mirror: true },
  ],
}
