import type { ShipRecord } from '../record.ts'

/**
 * Iowa as completed in 1943, from the plan and side view on her sheet in the Recognition Pictorial Manual of
 * Naval Vessels, FM 30-50 of 1943 (`art/plans/README.md`). The plan is small, about a pixel and a half to a
 * foot, so her hull, three triple turrets, ten twin 5-inch mounts, tower, two funnels and the larger tubs of
 * her light guns are read off it over a grid of hundredths of her length, and nothing finer is. Heights are
 * from the side view's scale.
 */
export const iowa: ShipRecord = {
  name: 'Iowa class',
  asOf: 'as in the manual of 1943',
  planLengthFt: 887,
  hull: [[0, 0.5], [0.5, 2], [2, 2.6], [5, 3.6], [8, 4.5], [12, 5.3], [17, 6], [24, 6.3], [50, 6.4], [55, 6.2], [60, 6], [64, 5.6], [68, 5], [72, 4.3], [76, 3.5], [80, 2.9], [84, 2.5], [88, 2.1], [92, 1.8], [96, 1.4], [98.5, 1], [99.7, 0.3], [100, 0]],
  hullZ: 18,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 18, z: 22, hull: { from: 0, to: 100, inset: 0.12 } },
    // The main battery: three triple 16-inch turrets, the second firing over the first.
    { kind: 'turret', dir: 180, half: [[22.9, 1.6], [23.8, 2.6], [27, 2.6], [28.4, 1.6], [28.4, 0]], barbette: [26, 2.3], barrels: [-1.2, 0, 1.2], muzzle: 18.3, z0: 22, barbetteZ: 25, z: 33, barrelZ: 29 },
    { kind: 'turret', dir: 0, half: [[68.7, 0], [68.7, 1.6], [70, 2.6], [73.5, 2.6], [74.5, 1.6]], barbette: [71.2, 2.3], barrels: [-1.2, 0, 1.2], muzzle: 79.2, z0: 22, barbetteZ: 26, z: 35, barrelZ: 31 },
    { kind: 'turret', dir: 0, half: [[60.1, 0], [60.1, 1.6], [61.4, 2.7], [65, 2.7], [66, 1.6]], barbette: [62.6, 2.3], barrels: [-1.2, 0, 1.2], muzzle: 70.4, z0: 22, barbetteZ: 35, z: 44, barrelZ: 40 },
    // The superstructure deck, with her twin 5-inch mounts at two levels along its sides.
    { kind: 'block', id: 'shelter', half: [[29, 0], [29, 0.3], [33, 3], [35, 5.6], [53.4, 5.6], [55, 4.6], [57.6, 2.6], [59.5, 0.4], [59.5, 0]], z0: 22, z: 32, colour: 'deck', receives: true },
    { kind: 'mount', rect: [35.7, 37.3, 2.9, 4.4], dir: 90, barrels: [[36.2, 4.4], [36.8, 4.4]], length: 1.3, z: 44, mirror: true },
    { kind: 'mount', rect: [39.2, 40.8, 4.6, 6.1], dir: 90, barrels: [[39.7, 6.1], [40.3, 6.1]], length: 1.3, z: 38, mirror: true },
    { kind: 'mount', rect: [45.2, 46.8, 2.9, 4.4], dir: 90, barrels: [[45.7, 4.4], [46.3, 4.4]], length: 1.3, z: 44, mirror: true },
    { kind: 'mount', rect: [48.4, 50, 4.6, 6.1], dir: 90, barrels: [[48.9, 6.1], [49.5, 6.1]], length: 1.3, z: 38, mirror: true },
    { kind: 'mount', rect: [51.6, 53.2, 2.9, 4.4], dir: 90, barrels: [[52.1, 4.4], [52.7, 4.4]], length: 1.3, z: 44, mirror: true },
    // The larger tubs of her light guns.
    { kind: 'tub', x: 1.2, y: 1.9, r: 0.9, z0: 18, z: 26, mirror: true },
    { kind: 'tub', x: 24.6, y: 3.3, r: 0.5, z0: 22, z: 27, mirror: true },
    { kind: 'tub', x: 29.8, y: 0, r: 0.8, z0: 22, z: 30 },
    { kind: 'tub', x: 33, y: 2.2, r: 0.9, z0: 32, z: 38, mirror: true },
    { kind: 'tub', x: 56.8, y: 4.6, r: 0.9, z0: 22, z: 30, mirror: true },
    // The after director and mainmast, the two funnels, the tower foremast and the conning tower.
    { kind: 'block', id: 'house', rect: [35, 54.6, -2.4, 2.4], z0: 32, z: 48, colour: 'upper', receives: true },
    { kind: 'mast', x: 36.4, y: 0, legs: [], z: 108, platform: 0.3, platformZ: 96 },
    { kind: 'block', circle: [38.6, 0, 1], z0: 48, z: 74, colour: 'upperLight' },
    { kind: 'funnel', capsule: [40.6, 43.6, -1.1, 1.1], z: 86, grating: true },
    { kind: 'funnel', capsule: [47.3, 49.9, -1.1, 1.1], z: 90, grating: true },
    { kind: 'block', id: 'tower', half: [[50.4, 0], [50.4, 1.6], [53.6, 1.6], [54.6, 0.8], [54.6, 0]], z0: 48, z: 100, colour: 'upper', receives: true },
    { kind: 'block', circle: [52.2, 0, 1], z0: 100, z: 116, colour: 'upperLight' },
    { kind: 'mast', x: 51, y: 0, legs: [], z: 132, platform: 0.5, platformZ: 122 },
    { kind: 'block', circle: [57.8, 0, 1.3], z0: 32, z: 56, colour: 'upper', receives: true },
    // The aircraft crane at her stern.
    { kind: 'jib', from: [0.5, 0], to: [5.4, 0], z: 44 },
  ],
}
