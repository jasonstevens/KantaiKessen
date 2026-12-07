import type { ShipRecord } from '../record.ts'

/**
 * The Cleveland class, from the small line plan in the 1943 FM 30-50's ONI 54-R sheet (`art/plans/README.md`), enlarged fourfold: twelve 6-inch guns in four triple
 * turrets, six twin 5-inch gun houses, two funnels, and two catapults and a crane at the stern. Her hull is the
 * plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length, and her heights off the sheet's figures and side view. A first tracing from
 * a small drawing: her light guns and boats are left out.
 */
export const cleveland: ShipRecord = {
  name: 'Cleveland class',
  asOf: 'as in the manual of 1943',
  planLengthFt: 608,
  hull: [[0, 0], [0.4, 1.49], [1, 2.36], [2, 3.12], [3.5, 3.71], [5, 4.07], [7, 4.36], [10, 4.65], [14, 4.91], [18, 4.89], [23, 5.18], [28, 5.27], [34, 5.48], [40, 5.44], [48, 5.37], [56, 5.21], [62, 4.96], [67, 4.69], [72, 4.4], [76, 4.14], [80, 3.78], [84, 3.34], [87, 2.96], [90, 2.62], [92.5, 2.28], [95, 1.86], [97, 1.5], [98.5, 1.18], [99.5, 0.79], [100, 0]],
  hullZ: 20,
  parts: [
    // The flush upper deck.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 20, z: 23, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'upper', points: [[92, -0.5], [97, -0.7]] },
    { kind: 'chain', on: 'upper', points: [[92, 0.5], [97, 0.7]] },
    // The main battery.
    { kind: 'turret', dir: 0, half: [[79, 0], [79.1, 1.6], [79.7, 1.8], [82.4, 1.6], [83, 0.9]], barbette: [81.0, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 86.6, z0: 23, barbetteZ: 25, z: 32, barrelZ: 28, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[72, 0], [72.1, 1.6], [72.7, 1.8], [75.4, 1.6], [76, 0.9]], barbette: [74.0, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 79.4, z0: 31, barbetteZ: 33, z: 40, barrelZ: 36, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[24, 0.9], [24.6, 1.6], [27.9, 1.8], [28.5, 1.6], [28.6, 0]], barbette: [26.3, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 21.4, z0: 31, barbetteZ: 33, z: 40, barrelZ: 36, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[18.4, 0.9], [19.0, 1.6], [21.5, 1.8], [22.1, 1.6], [22.2, 0]], barbette: [20.3, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 15.8, z0: 23, barbetteZ: 25, z: 32, barrelZ: 28, barrelWidth: 0.2 },
    // The catapults and crane at the stern.
    { kind: 'catapult', x0: 5, x1: 16.4, y: -3.6, width: 0.5, z: 28 },
    { kind: 'catapult', x0: 5, x1: 16.4, y: 3.6, width: 0.5, z: 28 },
    { kind: 'jib', from: [0.8, 0], to: [6.5, 0], z: 50 },
    // The superstructure, the twin 5-inch gun houses and the two funnels.
    { kind: 'block', half: [[31, 0], [31, 2], [36, 3.4], [62, 3.4], [66, 2], [70, 0.8], [70, 0]], z0: 23, z: 34, colour: 'upper', id: 'house', receives: true },
    { kind: 'turret', dir: 180, half: [[31.9, 0.7], [32.5, 1.1], [33.8, 1.3], [34.4, 1.1], [34.5, 0]], barbette: [33.2, 0.9], barrels: [-0.4, 0.4], muzzle: 29.3, z0: 34, barbetteZ: 36, z: 41, barrelZ: 37, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[65.9, 0], [66.0, 1.1], [66.6, 1.3], [67.9, 1.1], [68.5, 0.7]], barbette: [67.2, 0.9], barrels: [-0.4, 0.4], muzzle: 71.1, z0: 34, barbetteZ: 36, z: 41, barrelZ: 37, barrelWidth: 0.2 },
    { kind: 'mount', rect: [39.9, 42.1, 3.2, 5.2], dir: 180, barrels: [[39.9, 3.85], [39.9, 4.55]], length: 2.2, z: 33, mirror: true },
    { kind: 'mount', rect: [58.7, 60.9, 3.2, 5.2], dir: 0, barrels: [[60.9, 3.85], [60.9, 4.55]], length: 2.2, z: 33, mirror: true },
    { kind: 'block', rect: [36, 43, -1.9, 1.9], z0: 34, z: 52, colour: 'upper', id: 'aftControl', receives: true },
    { kind: 'block', circle: [38.5, 0, 1.1], z0: 52, z: 62, colour: 'upperLight' },
    { kind: 'mast', x: 42.6, y: 0, legs: [], z: 108, platform: 0.4, platformZ: 80 },
    { kind: 'funnel', capsule: [44.4, 47.2, -1, 1], z: 72, grating: true },
    { kind: 'funnel', capsule: [50, 52.8, -1, 1], z: 72, grating: true },
    // The bridge and the foremast.
    { kind: 'block', half: [[54, 0], [54, 2.6], [58, 2.8], [62, 1.8], [64, 0.8], [64, 0]], z0: 34, z: 58, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [59.5, 0, 1.1], z0: 58, z: 68, colour: 'upperLight' },
    { kind: 'mast', x: 55.4, y: 0, legs: [], z: 113, platform: 0.4, platformZ: 84 },
  ],
}
