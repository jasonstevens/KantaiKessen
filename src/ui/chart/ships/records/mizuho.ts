import type { ShipRecord } from '../record.ts'

/**
 * Mizuho, from the shaded plan in ONI 41-42 of April 1943 (`art/plans/README.md`), which takes Nisshin for her sister: a flush deck, two
 * twin 5-inch mounts forward, no funnel (her diesels exhaust up the kingposts), two pairs of kingposts and four
 * catapults along the deck edges. Her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length, and her heights off the sheet's side view. A first tracing: her light guns
 * and boats are left out.
 */
export const mizuho: ShipRecord = {
  name: 'Mizuho class',
  asOf: 'as in the manual of April 1943',
  planLengthFt: 597.5,
  hull: [[0, 0], [0.4, 2.62], [1, 2.96], [2, 3.34], [3.5, 3.79], [5, 4.14], [7, 4.46], [10, 4.82], [14, 5.2], [18, 5.29], [23, 5.35], [28, 5.45], [34, 5.45], [40, 5.45], [48, 5.45], [56, 5.44], [62, 5.44], [67, 5.31], [72, 5.08], [76, 4.85], [80, 4.47], [84, 4.01], [87, 3.58], [90, 3.08], [92.5, 2.59], [95, 2.03], [97, 1.52], [98.5, 1.11], [99.5, 0.8], [100, 0]],
  hullZ: 24,
  parts: [
    // The flush upper deck, and the superstructure deck under the bridge.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 24, z: 27, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'upper', points: [[91, -0.5], [96.5, -0.7]] },
    { kind: 'chain', on: 'upper', points: [[91, 0.5], [96.5, 0.7]] },
    { kind: 'block', half: [[64, 0], [64.3, 2.2], [66.5, 3.4], [75.5, 3.4], [78.5, 2], [79, 0]], z0: 27, z: 36, colour: 'upper', id: 'house', receives: true },
    // The two twin 5-inch mounts, the after of them a deck higher.
    { kind: 'tub', x: 87.6, y: 0, r: 2.3, z0: 27, z: 31 },
    { kind: 'turret', dir: 0, half: [[86.2, 0], [86.3, 1.0], [86.9, 1.2], [88.2, 1.0], [88.8, 0.6]], barbette: [87.5, 0.8], barrels: [-0.4, 0.4], muzzle: 91.2, z0: 27, barbetteZ: 29, z: 34, barrelZ: 30, barrelWidth: 0.2 },
    { kind: 'tub', x: 82, y: 0, r: 2.6, z0: 27, z: 36 },
    { kind: 'turret', dir: 0, half: [[80.6, 0], [80.7, 1.0], [81.3, 1.2], [82.7, 1.0], [83.3, 0.6]], barbette: [81.9, 0.8], barrels: [-0.4, 0.4], muzzle: 86, z0: 36, barbetteZ: 38, z: 43, barrelZ: 39, barrelWidth: 0.2 },
    // The bridge and the tripod foremast.
    { kind: 'block', half: [[68.5, 0], [68.5, 1.6], [70, 2.4], [73.5, 2.4], [75, 1.4], [75, 0]], z0: 36, z: 58, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [71.5, 0, 1], z0: 58, z: 66, colour: 'upperLight' },
    { kind: 'mast', x: 69.6, y: 0, legs: [[68.6, -1.1], [68.6, 1.1]], z: 96, platform: 0.4, platformZ: 72 },
    // The two pairs of kingposts on their houses, the after pair carrying the mainmast, and the cranes.
    { kind: 'block', rect: [31.5, 35.5, -4.7, 4.7], z0: 27, z: 40, colour: 'upper', id: 'postsAft', receives: true },
    { kind: 'block', circle: [33.5, 3.4, 0.9], z0: 40, z: 62, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [46.5, 50, -4.7, 4.7], z0: 27, z: 40, colour: 'upper', id: 'postsFore', receives: true },
    { kind: 'block', circle: [48.2, 3.4, 0.9], z0: 40, z: 62, colour: 'upperLight', mirror: true },
    { kind: 'mast', x: 33.5, y: 0, legs: [], z: 100, platform: 0.3, platformZ: 66 },
    { kind: 'jib', from: [33.5, 3.4], to: [23.5, 1], z: 60 },
    { kind: 'jib', from: [0.8, -1.3], to: [6.6, -1.3], z: 50 },
    // The four catapults along the deck edges.
    { kind: 'catapult', x0: 22, x1: 32, y: -4.6, width: 0.5, z: 32 },
    { kind: 'catapult', x0: 22, x1: 32, y: 4.6, width: 0.5, z: 32 },
    { kind: 'catapult', x0: 36, x1: 46, y: -4.6, width: 0.5, z: 32 },
    { kind: 'catapult', x0: 36, x1: 46, y: 4.6, width: 0.5, z: 32 },
  ],
}
