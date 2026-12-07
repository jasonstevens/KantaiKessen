import type { ShipRecord } from '../record.ts'

/**
 * The Leander class, from the small line plan in the 1943 FM 30-50's ONI 201 sheet (`art/plans/README.md`), enlarged fourfold: eight 6-inch guns in four twin
 * turrets, one broad trunked funnel, the catapult abaft it and a long forecastle. Her hull is the plan's
 * own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length, and her heights off the sheet's figures and side view. A first tracing from
 * a small drawing: her light guns and boats are left out.
 */
export const leander: ShipRecord = {
  name: 'Leander class',
  asOf: 'as in the manual of 1943',
  planLengthFt: 554.5,
  hull: [[0, 0], [0.4, 0.64], [1, 0.86], [2, 1.18], [3.5, 1.68], [5, 2.07], [7, 2.53], [10, 3.15], [14, 3.79], [18, 4.21], [23, 4.59], [28, 4.73], [34, 4.9], [40, 4.9], [48, 4.9], [56, 4.86], [62, 4.77], [67, 4.68], [72, 4.54], [76, 4.36], [80, 4.17], [84, 3.91], [87, 3.62], [90, 3.34], [92.5, 2.94], [95, 2.36], [97, 2.03], [98.5, 1.33], [99.5, 0.76], [100, 0]],
  hullZ: 12,
  parts: [
    // The upper deck from end to end, and the forecastle to abaft the funnel.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 12, z: 15, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 15, z: 24, hull: { from: 40, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'forecastle', points: [[91, -0.5], [97, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[91, 0.5], [97, 0.7]] },
    // The main battery.
    { kind: 'turret', dir: 0, half: [[78, 0], [78.1, 1.6], [78.7, 1.8], [82.0, 1.6], [82.6, 0.9]], barbette: [80.3, 1.4], barrels: [-0.6, 0.6], muzzle: 85.6, z0: 24, barbetteZ: 26, z: 33, barrelZ: 29, barrelWidth: 0.2 },
    { kind: 'block', rect: [69.5, 77.5, -2.4, 2.4], z0: 24, z: 32, colour: 'upper', id: 'foreStep', receives: true },
    { kind: 'turret', dir: 0, half: [[72.4, 0], [72.5, 1.6], [73.1, 1.8], [76.4, 1.6], [77, 0.9]], barbette: [74.7, 1.4], barrels: [-0.6, 0.6], muzzle: 80.2, z0: 32, barbetteZ: 34, z: 41, barrelZ: 37, barrelWidth: 0.2 },
    { kind: 'block', half: [[19.5, 0], [19.8, 1.6], [22, 2.6], [28, 2.6], [28, 0]], z0: 15, z: 23, colour: 'upper', id: 'aftStep', receives: true },
    { kind: 'turret', dir: 180, half: [[21, 0.9], [21.6, 1.6], [24.5, 1.8], [25.1, 1.6], [25.2, 0]], barbette: [23.1, 1.4], barrels: [-0.6, 0.6], muzzle: 18.2, z0: 23, barbetteZ: 25, z: 32, barrelZ: 28, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[15, 0.9], [15.6, 1.6], [18.5, 1.8], [19.1, 1.6], [19.2, 0]], barbette: [17.1, 1.4], barrels: [-0.6, 0.6], muzzle: 12.4, z0: 15, barbetteZ: 17, z: 24, barrelZ: 20, barrelWidth: 0.2 },
    // The after control with the mainmast, the catapult and the 4-inch guns.
    { kind: 'block', half: [[26, 0], [26.4, 2], [28, 3], [33, 3], [35.5, 1.6], [35.5, 0]], z0: 15, z: 34, colour: 'upper', id: 'aftControl', receives: true },
    { kind: 'mast', x: 31, y: 0, legs: [[30, -1.1], [30, 1.1]], z: 100, platform: 0.4, platformZ: 66 },
    { kind: 'catapult', x0: 36, x1: 46.5, y: 0, width: 0.5, z: 30 },
    { kind: 'mount', rect: [40.9, 43.1, 3.3, 5.3], dir: 180, barrels: [[40.9, 3.95], [40.9, 4.65]], length: 1.4, z: 31, mirror: true },
    { kind: 'mount', rect: [49.3, 51.5, 3.3, 5.3], dir: 0, barrels: [[51.5, 3.95], [51.5, 4.65]], length: 1.4, z: 31, mirror: true },
    { kind: 'mount', rect: [59.3, 61.5, 3.3, 5.3], dir: 0, barrels: [[61.5, 3.95], [61.5, 4.65]], length: 1.4, z: 31, mirror: true },
    // The funnel, the bridge and the tripod foremast.
    { kind: 'funnel', capsule: [49.4, 54.6, -1.2, 1.2], z: 63, grating: true },
    { kind: 'block', rect: [56.5, 62, -1.6, 1.6], z0: 24, z: 36, colour: 'upper', id: 'foreHouse', receives: true },
    { kind: 'block', half: [[62, 0], [62, 2.9], [68, 2.9], [70.6, 1.6], [71, 0]], z0: 24, z: 52, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [65.4, 0, 1.2], z0: 52, z: 70, colour: 'upperLight' },
    { kind: 'mast', x: 61.4, y: 0, legs: [[60.4, -1.1], [60.4, 1.1]], z: 104, platform: 0.4, platformZ: 76 },
  ],
}
