import type { ShipRecord } from '../record.ts'

/**
 * North Carolina and Washington in 1942, from the plan and side view on their sheet in the Recognition
 * Pictorial Manual of Naval Vessels, FM 30-50 of 1943 (`art/plans/README.md`). The plan is small, about two
 * pixels to a foot, so her hull, three triple turrets, ten twin 5-inch mounts, tower, two funnels and the tubs
 * of her light guns are read off it over a grid of hundredths of her length, and nothing finer is. Heights are
 * from the side view's scale.
 */
export const northCarolina: ShipRecord = {
  name: 'North Carolina class',
  asOf: 'as in the manual of 1943, her sheet dated 1942',
  planLengthFt: 729,
  hull: [[0, 1], [0.5, 3], [2, 3.5], [5, 4.3], [8, 5.2], [12, 6.2], [16, 6.9], [20, 7.4], [26, 7.8], [34, 8], [50, 8.1], [55, 7.9], [60, 7.4], [66, 6.6], [72, 5.7], [78, 4.7], [84, 3.7], [90, 2.9], [93, 2.3], [96, 1.6], [98.5, 0.8], [99.7, 0]],
  hullZ: 16,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 16, z: 20, hull: { from: 0, to: 99.7, inset: 0.15 } },
    // The main battery: three triple 16-inch turrets, the second firing over the first.
    { kind: 'turret', dir: 180, half: [[20.2, 1.8], [21.2, 2.9], [25, 2.9], [26.6, 1.8], [26.6, 0]], barbette: [24, 2.6], barrels: [-1.4, 0, 1.4], muzzle: 15.3, z0: 20, barbetteZ: 23, z: 31, barrelZ: 27 },
    { kind: 'turret', dir: 0, half: [[70, 0], [70, 1.8], [71.4, 2.9], [75.2, 2.9], [76.2, 1.8]], barbette: [72.8, 2.6], barrels: [-1.4, 0, 1.4], muzzle: 81.6, z0: 20, barbetteZ: 24, z: 33, barrelZ: 29 },
    { kind: 'turret', dir: 0, half: [[60.1, 0], [60.1, 1.8], [61.5, 3], [65.8, 3], [66.9, 1.8]], barbette: [63.2, 2.6], barrels: [-1.4, 0, 1.4], muzzle: 71.6, z0: 20, barbetteZ: 33, z: 42, barrelZ: 38 },
    // The superstructure deck, with her twin 5-inch mounts at two levels along its sides.
    { kind: 'block', id: 'shelter', half: [[28, 0], [28, 0.4], [31, 3], [33.6, 6.4], [52.4, 6.4], [53.6, 5.6], [55.6, 4.2], [58, 2], [58.8, 0.4], [58.8, 0]], z0: 20, z: 30, colour: 'deck', receives: true },
    { kind: 'mount', rect: [35.1, 36.9, 3.5, 5.1], dir: 90, barrels: [[35.7, 5.1], [36.3, 5.1]], length: 1.4, z: 42, mirror: true },
    { kind: 'mount', rect: [39, 40.8, 6.2, 7.8], dir: 90, barrels: [[39.6, 7.8], [40.2, 7.8]], length: 1.4, z: 36, mirror: true },
    { kind: 'mount', rect: [42.1, 43.9, 3.6, 5.2], dir: 90, barrels: [[42.7, 5.2], [43.3, 5.2]], length: 1.4, z: 42, mirror: true },
    { kind: 'mount', rect: [45.8, 47.6, 6.2, 7.8], dir: 90, barrels: [[46.4, 7.8], [47, 7.8]], length: 1.4, z: 36, mirror: true },
    { kind: 'mount', rect: [49.6, 51.4, 3.8, 5.4], dir: 90, barrels: [[50.2, 5.4], [50.8, 5.4]], length: 1.4, z: 42, mirror: true },
    // The tubs of her light guns.
    { kind: 'tub', x: 1.5, y: 2.3, r: 1.1, z0: 16, z: 24, mirror: true },
    { kind: 'tub', x: 15.8, y: 4.2, r: 0.7, z0: 20, z: 25, mirror: true },
    { kind: 'tub', x: 30.6, y: 4.3, r: 1.1, z0: 20, z: 28, mirror: true },
    { kind: 'tub', x: 30.6, y: 1.6, r: 1, z0: 30, z: 36, mirror: true },
    { kind: 'tub', x: 54.9, y: 4.9, r: 1.1, z0: 30, z: 36, mirror: true },
    { kind: 'tub', x: 96.6, y: 1.3, r: 0.6, z0: 20, z: 26, mirror: true },
    // The after director tower and mainmast, the two funnels, the tower foremast and the conning tower.
    { kind: 'block', id: 'house', rect: [33, 53, -2.8, 2.8], z0: 30, z: 46, colour: 'upper', receives: true },
    { kind: 'block', circle: [34.4, 0, 1.2], z0: 46, z: 70, colour: 'upperLight' },
    { kind: 'mast', x: 33.4, y: 0, legs: [], z: 105, platform: 0.3, platformZ: 92 },
    { kind: 'funnel', capsule: [36.6, 39, -1.1, 1.1], z: 76, grating: true },
    { kind: 'funnel', capsule: [41.4, 43.8, -1.1, 1.1], z: 76, grating: true },
    { kind: 'block', id: 'tower', half: [[46.6, 0], [46.6, 1.7], [50.4, 1.7], [51.8, 0.8], [51.8, 0]], z0: 46, z: 92, colour: 'upper', receives: true },
    { kind: 'block', circle: [48.6, 0, 1.1], z0: 92, z: 110, colour: 'upperLight' },
    { kind: 'mast', x: 47.4, y: 0, legs: [], z: 118, platform: 0.5, platformZ: 112 },
    { kind: 'block', circle: [55, 0, 1.6], z0: 30, z: 52, colour: 'upper', receives: true },
    // The aircraft crane at her stern.
    { kind: 'jib', from: [0.6, 0], to: [6.4, 0], z: 44 },
  ],
}
