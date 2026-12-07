import type { ShipRecord } from '../record.ts'

/**
 * Renown as rebuilt, from the small line plan in the 1943 FM 30-50's ONI 201 "Repulse class (1 unit: Renown)" sheet (`art/plans/README.md`), enlarged fourfold: six 15-inch
 * guns in three twin turrets, twenty 4.5-inch guns in ten twin turrets, two funnels, and a long forecastle. The
 * data's Repulse takes this record too, as the manual classes her, though she was never rebuilt and differed
 * above the deck. Her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length, and her heights off the sheet's figures and side view. A first tracing from
 * a small drawing: her light guns and boats are left out.
 */
export const renown: ShipRecord = {
  name: 'Renown',
  asOf: 'as in the manual of 1943',
  planLengthFt: 794,
  hull: [[0, 0], [0.4, 0.43], [1, 0.61], [2, 0.91], [3.5, 1.34], [5, 1.73], [7, 2.17], [10, 2.81], [14, 3.53], [18, 4.08], [23, 4.8], [28, 5.41], [34, 5.88], [40, 6.1], [48, 6.18], [56, 6.02], [62, 5.63], [67, 5.27], [72, 5.03], [76, 4.71], [80, 4.43], [84, 4.09], [87, 3.76], [90, 3.38], [92.5, 2.94], [95, 2.32], [97, 1.66], [98.5, 1.04], [99.5, 0.49], [100, 0]],
  hullZ: 18,
  parts: [
    // The upper deck from end to end, and the forecastle to abaft the mainmast.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 18, z: 21, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 21, z: 28, hull: { from: 24, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'forecastle', points: [[91, -0.5], [97, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[91, 0.5], [97, 0.7]] },
    // The main battery.
    { kind: 'turret', dir: 0, half: [[72, 0], [72.1, 2.1], [72.7, 2.3], [76.6, 2.1], [77.2, 1.1]], barbette: [74.6, 1.9], barrels: [-0.6, 0.6], muzzle: 81.2, z0: 28, barbetteZ: 30, z: 38, barrelZ: 34, barrelWidth: 0.25 },
    { kind: 'turret', dir: 0, half: [[65.4, 0], [65.5, 2.1], [66.1, 2.3], [69.6, 2.1], [70.2, 1.1]], barbette: [67.8, 1.9], barrels: [-0.6, 0.6], muzzle: 74.2, z0: 38, barbetteZ: 40, z: 48, barrelZ: 44, barrelWidth: 0.25 },
    { kind: 'turret', dir: 180, half: [[15.4, 1.1], [16.0, 2.1], [19.9, 2.3], [20.5, 2.1], [20.6, 0]], barbette: [18.0, 1.9], barrels: [-0.6, 0.6], muzzle: 11.4, z0: 21, barbetteZ: 23, z: 31, barrelZ: 27, barrelWidth: 0.25 },
    // The ten 4.5-inch turrets.
    { kind: 'mount', rect: [29.5, 31.7, 3.3, 5.3], dir: 180, barrels: [[29.5, 3.95], [29.5, 4.65]], length: 1.6, z: 37, mirror: true },
    { kind: 'mount', rect: [32.1, 34.3, 3.3, 5.3], dir: 180, barrels: [[32.1, 3.95], [32.1, 4.65]], length: 1.6, z: 37, mirror: true },
    { kind: 'mount', rect: [48.9, 51.1, 3.9, 5.9], dir: 0, barrels: [[51.1, 4.55], [51.1, 5.25]], length: 1.6, z: 37, mirror: true },
    { kind: 'mount', rect: [51.7, 53.9, 3.9, 5.9], dir: 0, barrels: [[53.9, 4.55], [53.9, 5.25]], length: 1.6, z: 37, mirror: true },
    { kind: 'mount', rect: [54.5, 56.7, 3.7, 5.7], dir: 0, barrels: [[56.7, 4.35], [56.7, 5.05]], length: 1.6, z: 37, mirror: true },
    // The after superstructure with the mainmast, the hangars and the two funnels.
    { kind: 'block', half: [[21, 0], [21.4, 0.6], [28, 4.4], [36, 4.4], [36, 0]], z0: 28, z: 38, colour: 'upper', id: 'aftHouse', receives: true },
    { kind: 'mast', x: 23.4, y: 0, legs: [[22.4, -1.1], [22.4, 1.1]], z: 104, platform: 0.4, platformZ: 76 },
    { kind: 'catapult', x0: 37.2, x1: 38.8, y: 0, width: 4.5, z: 34 },
    { kind: 'block', rect: [41.5, 48.6, -4.2, 4.2], z0: 28, z: 46, colour: 'upper', id: 'hangar', receives: true },
    { kind: 'funnel', capsule: [43, 46.2, -1.2, 1.2], z: 85, grating: true },
    { kind: 'funnel', capsule: [49.4, 52.6, -1.2, 1.2], z: 85, grating: true },
    // The bridge tower and the tripod foremast.
    { kind: 'block', half: [[53, 0], [53, 3.2], [58, 3.2], [62, 2.2], [64, 1.2], [64.4, 0]], z0: 28, z: 54, colour: 'upper', id: 'bridge0', receives: true },
    { kind: 'block', half: [[57.6, 0], [57.6, 2.3], [61, 2.3], [63, 1.2], [63.4, 0]], z0: 54, z: 84, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [60, 0, 1.1], z0: 84, z: 94, colour: 'upperLight' },
    { kind: 'mast', x: 56, y: 0, legs: [[55, -1.1], [55, 1.1]], z: 123, platform: 0.4, platformZ: 100 },
  ],
}
