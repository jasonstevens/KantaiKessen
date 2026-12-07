import type { ShipRecord } from '../record.ts'

/**
 * Chitose and Chiyoda as seaplane carriers, from the shaded plan in ONI 41-42 of April 1943 (`art/plans/README.md`): a flush deck, two twin
 * 5-inch mounts forward, one funnel abaft the bridge, the great gantry amidships and four catapults along the
 * deck edges. Her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length, and her heights off the sheet's side view. A first tracing: her light guns
 * and boats are left out.
 */
export const chitose: ShipRecord = {
  name: 'Chitose class',
  asOf: 'as in the manual of April 1943',
  planLengthFt: 597.5,
  hull: [[0, 0], [0.4, 2.6], [1, 2.9], [2, 3.32], [3.5, 3.77], [5, 4.07], [7, 4.33], [10, 4.65], [14, 5.06], [18, 5.19], [23, 5.35], [28, 5.58], [34, 5.58], [40, 5.58], [48, 5.58], [56, 5.58], [62, 5.47], [67, 5.17], [72, 4.94], [76, 4.75], [80, 4.41], [84, 4.0], [87, 3.58], [90, 3.08], [92.5, 2.6], [95, 2.04], [97, 1.53], [98.5, 1.08], [99.5, 0.73], [100, 0]],
  hullZ: 24,
  parts: [
    // The flush upper deck, and the superstructure deck under the bridge.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 24, z: 27, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'upper', points: [[91, -0.5], [96.5, -0.7]] },
    { kind: 'chain', on: 'upper', points: [[91, 0.5], [96.5, 0.7]] },
    { kind: 'block', half: [[64.5, 0], [64.8, 1.8], [66.5, 2.7], [75, 2.7], [76.8, 1.8], [77.2, 0]], z0: 27, z: 36, colour: 'upper', id: 'house', receives: true },
    // The two twin 5-inch mounts, the after of them a deck higher.
    { kind: 'tub', x: 87.6, y: 0, r: 2.3, z0: 27, z: 31 },
    { kind: 'turret', dir: 0, half: [[86.2, 0], [86.3, 1.0], [86.9, 1.2], [88.2, 1.0], [88.8, 0.6]], barbette: [87.5, 0.8], barrels: [-0.4, 0.4], muzzle: 91.2, z0: 27, barbetteZ: 29, z: 34, barrelZ: 30, barrelWidth: 0.2 },
    { kind: 'tub', x: 82, y: 0, r: 2.6, z0: 27, z: 36 },
    { kind: 'turret', dir: 0, half: [[80.6, 0], [80.7, 1.0], [81.3, 1.2], [82.7, 1.0], [83.3, 0.6]], barbette: [81.9, 0.8], barrels: [-0.4, 0.4], muzzle: 86, z0: 36, barbetteZ: 38, z: 43, barrelZ: 39, barrelWidth: 0.2 },
    // The bridge, the tripod foremast and the funnel.
    { kind: 'block', half: [[68.2, 0], [68.2, 1.6], [69.5, 2.4], [73, 2.4], [74.6, 1.4], [74.6, 0]], z0: 36, z: 56, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [71, 0, 1], z0: 56, z: 64, colour: 'upperLight' },
    { kind: 'mast', x: 67.4, y: 0, legs: [[66.4, -1.1], [66.4, 1.1]], z: 96, platform: 0.4, platformZ: 70 },
    { kind: 'funnel', capsule: [62.6, 64.8, -1.1, 1.1], z: 66, grating: true },
    // The gantry amidships with its mast, and the cranes.
    { kind: 'block', half: [[33, 0], [33.6, 2.6], [35.5, 3.6], [53, 3.6], [53, 0]], z0: 27, z: 50, colour: 'upper', id: 'gantry', receives: true },
    { kind: 'mast', x: 37.2, y: 0, legs: [], z: 88, platform: 0.3, platformZ: 66 },
    { kind: 'jib', from: [33.5, 3.4], to: [23.5, 1], z: 56 },
    { kind: 'jib', from: [0.8, -1.3], to: [6.6, -1.3], z: 50 },
    // The four catapults along the deck edges.
    { kind: 'catapult', x0: 22.5, x1: 33, y: -4.6, width: 0.5, z: 32 },
    { kind: 'catapult', x0: 22.5, x1: 33, y: 4.6, width: 0.5, z: 32 },
    { kind: 'catapult', x0: 57, x1: 68, y: -4.6, width: 0.5, z: 32 },
    { kind: 'catapult', x0: 57, x1: 68, y: 4.6, width: 0.5, z: 32 },
  ],
}
