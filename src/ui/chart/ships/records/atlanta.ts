import type { ShipRecord } from '../record.ts'

/**
 * The Atlanta class, from the small line plan in the 1943 FM 30-50's ONI 54-R sheet (`art/plans/README.md`), enlarged fourfold: sixteen 5-inch guns in eight twin
 * gun houses, three in steps at each end and one on each quarter, two thin funnels and a flush deck. Her hull is the
 * plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length, and her heights off the sheet's figures and side view. A first tracing from
 * a small drawing: her light guns and boats are left out.
 */
export const atlanta: ShipRecord = {
  name: 'Atlanta class',
  asOf: 'as in the manual of 1943',
  planLengthFt: 541,
  hull: [[0, 0], [0.3, 1.8], [1, 2.3], [3, 2.7], [7, 3.2], [12, 3.7], [18, 4.1], [25, 4.5], [33, 4.8], [45, 4.9], [60, 4.8], [67, 4.5], [73, 4], [79, 3.4], [85, 2.6], [90, 1.9], [94, 1.3], [97, 0.8], [99.3, 0.3], [100, 0]],
  hullZ: 13,
  parts: [
    // The flush upper deck.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 13, z: 18, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'upper', points: [[91.5, -0.5], [96.5, -0.7]] },
    { kind: 'chain', on: 'upper', points: [[91.5, 0.5], [96.5, 0.7]] },
    // The eight twin gun houses.
    { kind: 'turret', dir: 0, half: [[80.1, 0], [80.2, 1.1], [80.8, 1.3], [82.1, 1.1], [82.7, 0.7]], barbette: [81.4, 0.9], barrels: [-0.4, 0.4], muzzle: 85.3, z0: 18, barbetteZ: 20, z: 25, barrelZ: 21, barrelWidth: 0.2 },
    { kind: 'block', rect: [72, 79, -2, 2], z0: 18, z: 25, colour: 'upper', id: 'foreStep1', receives: true },
    { kind: 'turret', dir: 0, half: [[75.1, 0], [75.2, 1.1], [75.8, 1.3], [77.1, 1.1], [77.7, 0.7]], barbette: [76.4, 0.9], barrels: [-0.4, 0.4], muzzle: 80.3, z0: 25, barbetteZ: 27, z: 32, barrelZ: 28, barrelWidth: 0.2 },
    { kind: 'block', rect: [66, 74, -2.2, 2.2], z0: 25, z: 32, colour: 'upper', id: 'foreStep2', receives: true },
    { kind: 'turret', dir: 0, half: [[70.1, 0], [70.2, 1.1], [70.8, 1.3], [72.1, 1.1], [72.7, 0.7]], barbette: [71.4, 0.9], barrels: [-0.4, 0.4], muzzle: 75.3, z0: 32, barbetteZ: 34, z: 39, barrelZ: 35, barrelWidth: 0.2 },
    { kind: 'block', rect: [26, 31.5, -2, 2], z0: 18, z: 25, colour: 'upper', id: 'aftStep2a', receives: true },
    { kind: 'block', rect: [21.5, 26, -1.8, 1.8], z0: 18, z: 25, colour: 'upper', id: 'aftStep1', receives: true },
    { kind: 'block', rect: [26.5, 34, -2, 2], z0: 25, z: 32, colour: 'upper', id: 'aftStep2', receives: true },
    { kind: 'turret', dir: 180, half: [[28.1, 0.7], [28.7, 1.1], [30.0, 1.3], [30.6, 1.1], [30.7, 0]], barbette: [29.4, 0.9], barrels: [-0.4, 0.4], muzzle: 25.5, z0: 32, barbetteZ: 34, z: 39, barrelZ: 35, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[23.1, 0.7], [23.7, 1.1], [25.0, 1.3], [25.6, 1.1], [25.7, 0]], barbette: [24.4, 0.9], barrels: [-0.4, 0.4], muzzle: 20.5, z0: 25, barbetteZ: 27, z: 32, barrelZ: 28, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[18.1, 0.7], [18.7, 1.1], [20.0, 1.3], [20.6, 1.1], [20.7, 0]], barbette: [19.4, 0.9], barrels: [-0.4, 0.4], muzzle: 15.5, z0: 18, barbetteZ: 20, z: 25, barrelZ: 21, barrelWidth: 0.2 },
    { kind: 'mount', rect: [34.7, 36.9, 2.6, 4.6], dir: 180, barrels: [[34.7, 3.25], [34.7, 3.95]], length: 2.2, z: 25, mirror: true },
    // The after superstructure, the two funnels and the torpedo tubes.
    { kind: 'block', rect: [31, 47, -1.9, 1.9], z0: 18, z: 34, colour: 'upper', id: 'aftHouse', receives: true },
    { kind: 'block', circle: [33.5, 0, 1.2], z0: 34, z: 46, colour: 'upperLight' },
    { kind: 'mast', x: 42, y: 0, legs: [], z: 100, platform: 0.4, platformZ: 70 },
    { kind: 'block', rect: [37, 41, 2.9, 4.3], z0: 18, z: 22, colour: 'upper', mirror: true },
    { kind: 'funnel', capsule: [44.4, 46.8, -0.9, 0.9], z: 68, grating: true },
    { kind: 'funnel', capsule: [54.8, 57.2, -0.9, 0.9], z: 68, grating: true },
    // The bridge and the foremast.
    { kind: 'block', half: [[53, 0], [53, 2.4], [59, 3.4], [65, 3.4], [67.4, 1.6], [67.8, 0]], z0: 18, z: 40, colour: 'upper', id: 'bridge0', receives: true },
    { kind: 'block', half: [[59.5, 0], [59.5, 2], [65, 2], [66.8, 1], [67, 0]], z0: 40, z: 53, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [63.5, 0, 1.1], z0: 53, z: 62, colour: 'upperLight' },
    { kind: 'mast', x: 58.6, y: 0, legs: [], z: 114, platform: 0.4, platformZ: 80 },
  ],
}
