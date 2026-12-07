import type { ShipRecord } from '../record.ts'

/**
 * The Kent class of County class cruisers (Kent, Berwick, Cumberland, Suffolk, Cornwall, Australia and
 * Canberra), from the line plan in the 1943 FM 30-50's condensed ONI 201 (`art/plans/README.md`): four twin
 * turrets in pairs near her ends, three thin raked funnels with the middle one the widest, and a high flush
 * hull. The sheet draws the ships as reconstructed, with the hangar abaft the funnels. Her hull is the plan's
 * own outline by `scripts/tracePlan.ts`; her turrets, funnels, 4-inch mounts and the outlines of her decks and
 * bridge are read off the plan over a grid of hundredths of her length, and her heights off the sheet's side
 * view, scaled by the two it gives (79 feet to the top of the funnels, 73½ to the top of the bridge). A first
 * tracing of a small drawing: her torpedo tubes, catapult, cranes, light guns and boats are left out.
 */
export const kent: ShipRecord = {
  name: 'Kent class',
  asOf: 'as in the manual of 1943',
  planLengthFt: 630,
  hull: [[0, 0], [0.5, 0.4], [2, 0.9], [4, 1.5], [7, 2.2], [10, 2.9], [14, 3.7], [18, 4.3], [22, 4.75], [26, 5.05], [30, 5.25], [35, 5.4], [42, 5.5], [64, 5.5], [68, 5.3], [72, 4.9], [76, 4.4], [80, 3.8], [84, 3.1], [88, 2.4], [92, 1.6], [95, 1], [98, 0.4], [100, 0]],
  hullZ: 23,
  parts: [
    // The flush upper deck from end to end, and the deck above it: round the third turret, narrow past the
    // mainmast and the hangar, the full width of her from the funnels to the bridge, and round the second turret.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 23, z: 26, hull: { from: 0, to: 100, inset: 0.1 } },
    {
      kind: 'deck',
      id: 'shelter',
      surface: 'steel',
      z0: 26,
      z: 34,
      half: [[21, 0], [21, 1.5], [22.5, 3.3], [26.5, 3.3], [28, 1.6], [40.5, 1.6], [46.5, 5.3], [67.5, 5.3], [69, 4.4], [76.5, 3.4], [79, 2], [79, 0]],
    },
    // The main battery: two turrets at each end, the inner of each pair firing over the outer.
    { kind: 'turret', dir: 180, half: [[15.4, 0.8], [16.4, 1.5], [18.8, 1.7], [19.4, 1.3], [19.5, 0]], barbette: [17.6, 1.4], barrels: [-0.5, 0.5], muzzle: 12.4, z0: 26, barbetteZ: 28, z: 37, barrelZ: 33, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[23, 0.8], [24, 1.5], [26.4, 1.7], [27, 1.3], [27.1, 0]], barbette: [25.2, 1.4], barrels: [-0.5, 0.5], muzzle: 19.8, z0: 34, barbetteZ: 36, z: 45, barrelZ: 41, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[72.9, 0], [73, 1.3], [73.6, 1.7], [76, 1.5], [77, 0.8]], barbette: [74.8, 1.4], barrels: [-0.5, 0.5], muzzle: 80.6, z0: 34, barbetteZ: 36, z: 46, barrelZ: 42, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[80.5, 0], [80.6, 1.3], [81.2, 1.7], [83.6, 1.5], [84.6, 0.8]], barbette: [82.4, 1.4], barrels: [-0.5, 0.5], muzzle: 88, z0: 26, barbetteZ: 28, z: 38, barrelZ: 34, barrelWidth: 0.2 },
    // The mainmast, the hangar with the after director on it, the anti-aircraft guns in their tubs beside it,
    // and the turntable the catapult turned on.
    { kind: 'mast', x: 28.9, y: 0, legs: [[30.2, -1], [30.2, 1]], z: 128, platform: 0.4, platformZ: 95 },
    { kind: 'block', id: 'hangar', rect: [31.3, 37.5, -1.9, 1.9], z0: 34, z: 48, colour: 'upper', receives: true },
    { kind: 'block', circle: [34.3, 0, 0.8], z0: 48, z: 70, colour: 'upperLight' },
    { kind: 'tub', x: 36.5, y: 3.4, r: 1.7, z0: 26, z: 36, mirror: true },
    { kind: 'mount', rect: [36, 37, 2.9, 3.9], dir: 90, barrels: [[36.3, 3.9], [36.7, 3.9]], length: 0.6, z: 40, mirror: true },
    { kind: 'block', circle: [42, 0, 1.8], z0: 34, z: 37, colour: 'upperLight' },
    // The four twin 4-inch mounts at her sides.
    { kind: 'mount', rect: [48.8, 50.2, 3.8, 5], dir: 90, barrels: [[49.3, 5], [49.8, 5]], length: 0.8, z: 42, mirror: true },
    { kind: 'mount', rect: [59.7, 61.1, 3.4, 4.6], dir: 90, barrels: [[60.2, 4.6], [60.7, 4.6]], length: 0.8, z: 42, mirror: true },
    // The three funnels, raked aft, the middle one the widest.
    { kind: 'funnel', capsule: [46.4, 49.6, -0.9, 0.9], z: 79, grating: true },
    { kind: 'block', rect: [50, 51.6, -0.8, 0.8], z0: 34, z: 42, colour: 'upper' },
    { kind: 'funnel', capsule: [52, 55.8, -1.1, 1.1], z: 79, grating: true },
    { kind: 'block', rect: [57.4, 58.8, -0.8, 0.8], z0: 34, z: 42, colour: 'upper' },
    { kind: 'funnel', capsule: [58.9, 61.5, -0.9, 0.9], z: 79, grating: true },
    // The foremast and the bridge with its director.
    { kind: 'block', rect: [61.6, 64.8, -1.2, 1.2], z0: 34, z: 50, colour: 'upper', receives: true },
    { kind: 'mast', x: 63.2, y: 0, legs: [[62, -1], [62, 1]], z: 130, platform: 0.4, platformZ: 100 },
    { kind: 'block', id: 'bridge1', half: [[64.8, 0], [64.8, 2.2], [69.5, 2.2], [71, 1.2], [71, 0]], z0: 34, z: 56, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[65.2, 0], [65.2, 1.6], [69, 1.6], [70, 0.8], [70, 0]], z0: 56, z: 68, colour: 'upper', receives: true },
    { kind: 'block', circle: [67.8, 0, 0.9], z0: 68, z: 74, colour: 'upperLight' },
  ],
}
