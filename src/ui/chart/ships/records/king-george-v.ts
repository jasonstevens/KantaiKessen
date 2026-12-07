import type { ShipRecord } from '../record.ts'

/**
 * The King George V class, from the small line plan in the 1943 FM 30-50's ONI 201 sheet (`art/plans/README.md`), enlarged fourfold: ten 14-inch guns in
 * two quadruple turrets and a twin above the forward one, sixteen 5.25-inch guns in eight twin turrets, two
 * funnels with the catapult deck between them, and a flush deck. Her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length, and her heights off the sheet's figures and side view. A first tracing from
 * a small drawing: her light guns and boats are left out.
 */
export const kingGeorgeV: ShipRecord = {
  name: 'King George V class',
  asOf: 'as in the manual of 1943',
  planLengthFt: 745,
  hull: [[0, 0], [0.4, 1.1], [1, 1.49], [2, 2.06], [3.5, 2.79], [5, 3.41], [7, 4.08], [10, 4.96], [14, 5.81], [18, 6.37], [23, 6.74], [28, 7.06], [34, 7.21], [40, 7.16], [48, 7.09], [56, 7.02], [62, 7.06], [67, 6.83], [72, 6.36], [76, 6.01], [80, 5.45], [84, 4.8], [87, 4.24], [90, 3.69], [92.5, 3.13], [95, 2.46], [97, 1.74], [98.5, 1.17], [99.5, 0.7], [100, 0]],
  hullZ: 19,
  parts: [
    // The flush upper deck.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 19, z: 22, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'upper', points: [[91, -0.5], [97, -0.7]] },
    { kind: 'chain', on: 'upper', points: [[91, 0.5], [97, 0.7]] },
    // The main battery.
    { kind: 'turret', dir: 0, half: [[68, 0], [68.1, 2.6], [68.7, 2.8], [73.2, 2.6], [73.8, 1.4]], barbette: [70.9, 2.4], barrels: [-1.2, -0.4, 0.4, 1.2], muzzle: 78.6, z0: 22, barbetteZ: 24, z: 33, barrelZ: 29, barrelWidth: 0.25 },
    { kind: 'turret', dir: 0, half: [[62, 0], [62.1, 1.8], [62.7, 2], [66.4, 1.8], [67, 1.0]], barbette: [64.5, 1.6], barrels: [-0.6, 0.6], muzzle: 71.6, z0: 32, barbetteZ: 34, z: 42, barrelZ: 38, barrelWidth: 0.25 },
    { kind: 'turret', dir: 180, half: [[20, 1.4], [20.6, 2.6], [25.5, 2.8], [26.1, 2.6], [26.2, 0]], barbette: [23.1, 2.4], barrels: [-1.2, -0.4, 0.4, 1.2], muzzle: 15.4, z0: 22, barbetteZ: 24, z: 33, barrelZ: 29, barrelWidth: 0.25 },
    // The eight 5.25-inch turrets.
    { kind: 'mount', rect: [31.9, 34.1, 4.2, 6.2], dir: 180, barrels: [[31.9, 4.85], [31.9, 5.55]], length: 2.6, z: 37, mirror: true },
    { kind: 'mount', rect: [37.5, 39.7, 4.5, 6.5], dir: 180, barrels: [[37.5, 5.15], [37.5, 5.85]], length: 2.6, z: 29, mirror: true },
    { kind: 'mount', rect: [48.5, 50.7, 4.6, 6.6], dir: 0, barrels: [[50.7, 5.25], [50.7, 5.95]], length: 2.6, z: 29, mirror: true },
    { kind: 'mount', rect: [53.9, 56.1, 4.2, 6.2], dir: 0, barrels: [[56.1, 4.85], [56.1, 5.55]], length: 2.6, z: 37, mirror: true },
    // The after superstructure with the mainmast, the two funnels and the catapult deck between.
    { kind: 'block', half: [[26.8, 0], [27.6, 1.2], [31, 3.6], [40.5, 3.6], [40.5, 0]], z0: 22, z: 40, colour: 'upper', id: 'aftHouse', receives: true },
    { kind: 'mast', x: 29.6, y: 0, legs: [[28.4, -1.1], [28.4, 1.1]], z: 100, platform: 0.4, platformZ: 70 },
    { kind: 'funnel', capsule: [37, 40, -1.3, 1.3], z: 82, grating: true },
    { kind: 'catapult', x0: 41.5, x1: 46.5, y: 0, width: 0.6, z: 30 },
    { kind: 'block', rect: [47, 53, -3.8, 3.8], z0: 22, z: 40, colour: 'upper', id: 'foreHouse', receives: true },
    { kind: 'funnel', capsule: [48.6, 51.6, -1.3, 1.3], z: 82, grating: true },
    // The bridge tower and the tripod foremast.
    { kind: 'block', half: [[53, 0], [53, 3.6], [57, 3.6], [60.5, 2.2], [61.4, 0]], z0: 22, z: 58, colour: 'upper', id: 'bridge0', receives: true },
    { kind: 'block', half: [[54.5, 0], [54.5, 2.6], [58, 2.6], [60, 1.4], [60.4, 0]], z0: 58, z: 84, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [57.2, 0, 1.2], z0: 84, z: 94, colour: 'upperLight' },
    { kind: 'mast', x: 53.6, y: 0, legs: [[52.6, -1.1], [52.6, 1.1]], z: 118, platform: 0.4, platformZ: 100 },
  ],
}
