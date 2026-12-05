import type { ShipRecord } from '../record.ts'

/**
 * South Dakota in early 1943, from the plan and side view on her sheet in the Recognition Pictorial Manual of
 * Naval Vessels, FM 30-50 of 1943 (`art/plans/README.md`). The plan is small, about two pixels to a foot, so
 * her hull, three triple turrets, eight twin 5-inch mounts (her sisters carried ten), tower, funnel and the
 * tubs of her quadruple 40 mm guns are read off it over a grid of hundredths of her length, and nothing finer
 * is. Heights are from the side view's scale.
 */
export const southDakota: ShipRecord = {
  name: 'South Dakota class',
  asOf: 'as in the manual of 1943',
  planLengthFt: 680,
  hull: [[0, 2], [0.6, 3.6], [3, 4.2], [5, 5.2], [8, 6.2], [12, 7.1], [16, 7.7], [20, 8], [26, 8.2], [50, 8.3], [56, 7.8], [62, 7], [68, 6], [74, 5.2], [80, 4.6], [84, 4.2], [88, 3.4], [92, 2.6], [96, 1.6], [98.5, 0.8], [99.7, 0]],
  hullZ: 16,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 16, z: 20, hull: { from: 0, to: 99.7, inset: 0.15 } },
    // The main battery: three triple 16-inch turrets, the second firing over the first.
    { kind: 'turret', dir: 180, half: [[23.5, 1.8], [24.5, 3], [28, 3], [29.8, 1.8], [29.8, 0]], barbette: [27, 2.7], barrels: [-1.3, 0, 1.3], muzzle: 17.8, z0: 20, barbetteZ: 23, z: 31, barrelZ: 27 },
    { kind: 'turret', dir: 0, half: [[70, 0], [70, 1.8], [71.5, 2.9], [75.5, 2.9], [76.7, 1.8]], barbette: [73, 2.7], barrels: [-1.3, 0, 1.3], muzzle: 82.4, z0: 20, barbetteZ: 24, z: 33, barrelZ: 29 },
    { kind: 'turret', dir: 0, half: [[59.6, 0], [59.6, 1.8], [61, 3], [65.2, 3], [66.5, 1.8]], barbette: [62.6, 2.7], barrels: [-1.3, 0, 1.3], muzzle: 72.2, z0: 20, barbetteZ: 33, z: 42, barrelZ: 38 },
    // The superstructure deck, with her twin 5-inch mounts at two levels along its sides.
    { kind: 'block', id: 'shelter', half: [[31, 0], [31, 0.3], [34.8, 3.8], [35.5, 5.5], [38, 5.5], [38.5, 7.6], [52.5, 7.6], [53, 5.8], [55, 5.5], [58, 2], [59, 0.3], [59, 0]], z0: 20, z: 30, colour: 'deck', receives: true },
    { kind: 'mount', rect: [38.6, 40.4, 4, 5.6], dir: 90, barrels: [[39.2, 5.6], [39.8, 5.6]], length: 1.4, z: 42, mirror: true },
    { kind: 'mount', rect: [41.6, 43.4, 6.2, 7.8], dir: 90, barrels: [[42.2, 7.8], [42.8, 7.8]], length: 1.4, z: 36, mirror: true },
    { kind: 'mount', rect: [48.1, 49.9, 6.2, 7.8], dir: 90, barrels: [[48.7, 7.8], [49.3, 7.8]], length: 1.4, z: 36, mirror: true },
    { kind: 'mount', rect: [50.6, 52.4, 4.4, 6], dir: 90, barrels: [[51.2, 6], [51.8, 6]], length: 1.4, z: 42, mirror: true },
    // The tubs of the quadruple 40 mm guns, and of the light guns at her bow and stern.
    { kind: 'tub', x: 1.7, y: 3, r: 1.2, z0: 16, z: 24, mirror: true },
    { kind: 'tub', x: 34.4, y: 6.6, r: 1.2, z0: 20, z: 28, mirror: true },
    { kind: 'tub', x: 35.6, y: 3.4, r: 1.1, z0: 30, z: 36, mirror: true },
    { kind: 'tub', x: 57.6, y: 6.3, r: 1.2, z0: 20, z: 28, mirror: true },
    { kind: 'tub', x: 86.3, y: 3.2, r: 1.1, z0: 20, z: 27, mirror: true },
    { kind: 'tub', x: 97, y: 0, r: 1, z0: 20, z: 29 },
    // The after director tower, the deckhouse with the funnel faired into the tower bridge, and the conning tower.
    { kind: 'block', id: 'afterHouse', half: [[33.4, 0], [33.4, 1.6], [36.6, 2.4], [39.6, 2.4], [39.6, 0]], z0: 30, z: 46, colour: 'upper', receives: true },
    { kind: 'block', circle: [37.8, 0, 1.2], z0: 46, z: 71, colour: 'upperLight' },
    { kind: 'block', id: 'house', rect: [39.6, 53.2, -3, 3], z0: 30, z: 48, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [43.4, 47.2, -1.3, 1.3], z: 78, grating: true },
    { kind: 'block', id: 'tower', half: [[47.4, 0], [47.4, 1.8], [50.6, 1.8], [52, 0.9], [52, 0]], z0: 48, z: 96, colour: 'upper', receives: true },
    { kind: 'block', circle: [49.4, 0, 1.1], z0: 96, z: 122, colour: 'upperLight' },
    { kind: 'mast', x: 48.2, y: 0, legs: [], z: 143, platform: 0.5, platformZ: 128 },
    { kind: 'mast', x: 41.6, y: 0, legs: [], z: 112, platform: 0.3, platformZ: 100 },
    { kind: 'block', circle: [55.6, 0, 1.6], z0: 30, z: 52, colour: 'upper', receives: true },
    // The aircraft crane at her stern.
    { kind: 'jib', from: [0.6, 0], to: [6.6, 0], z: 44 },
  ],
}
