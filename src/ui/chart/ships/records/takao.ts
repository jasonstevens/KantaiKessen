import type { ShipRecord } from '../record.ts'

/**
 * Takao and Atago, from the shaded plan in ONI 41-42 of October 1942, which calls them the Atago class
 * (`art/plans/README.md`): the great bridge, the forward funnel raked back into the after one's line, the
 * aircraft deck abaft the funnels and the mainmast against the fourth turret. Her hull is the plan's own
 * outline by `scripts/tracePlan.ts`; her turrets, funnels, 4.7-inch guns, catapults and the outlines of her
 * decks and bridge are read off the plan over a grid of hundredths of her length, and her heights off the
 * sheet's side view. A first tracing: her torpedo tubes (under the shelter deck), light guns and boats are
 * left out.
 */
export const takao: ShipRecord = {
  name: 'Takao class',
  asOf: 'as in the manual of October 1942',
  planLengthFt: 657,
  hull: [[0, 0], [0.3, 0.6], [1, 1], [3, 1.5], [6, 1.9], [9, 2.3], [13, 2.8], [17, 3.2], [21, 3.6], [25, 3.95], [29, 4.2], [33, 4.5], [36, 5.1], [62.5, 5.1], [64.5, 4.6], [67, 4.3], [72, 3.9], [77, 3.5], [82, 3.05], [87, 2.5], [91, 1.95], [94, 1.4], [97, 0.8], [99, 0.3], [100, 0]],
  hullZ: 13,
  parts: [
    // The upper deck from end to end, the shelter deck over the middle of her from the catapults to the
    // bridge, and the aircraft deck on it abaft the funnels.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 13, z: 17, hull: { from: 0, to: 100, inset: 0.1 } },
    {
      kind: 'deck',
      id: 'shelter',
      surface: 'steel',
      z0: 17,
      z: 28,
      half: [[35.8, 0], [35.8, 5], [62.5, 5], [64, 4.7], [66.9, 2.5], [66.9, 0]],
    },
    { kind: 'block', id: 'aircraftDeck', half: [[38, 0], [38, 3], [42.3, 3], [46, 1.6], [46, 0]], z0: 28, z: 34, colour: 'upper', receives: true },
    { kind: 'chain', on: 'upper', points: [[90.5, -0.7], [95.5, -1]] },
    { kind: 'chain', on: 'upper', points: [[90.5, 0.7], [95.5, 1]] },
    // The main battery: two turrets aft and three forward, the second from each end firing over its
    // neighbour, the third from the bow trained aft.
    { kind: 'turret', dir: 180, half: [[21, 0.75], [21.4, 1.4], [24.5, 1.4], [25, 0.9], [25.1, 0]], barbette: [23.2, 1.2], barrels: [-0.4, 0.4], muzzle: 17.8, z0: 17, barbetteZ: 19, z: 27, barrelZ: 24, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[25.2, 0.75], [25.6, 1.4], [28.6, 1.4], [29.1, 0.9], [29.2, 0]], barbette: [27.3, 1.2], barrels: [-0.4, 0.4], muzzle: 21.8, z0: 17, barbetteZ: 28, z: 36, barrelZ: 33, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[70.2, 0.75], [70.6, 1.4], [73, 1.4], [73.5, 0.9], [73.6, 0]], barbette: [72, 1.2], barrels: [-0.4, 0.4], muzzle: 67.2, z0: 17, barbetteZ: 19, z: 27, barrelZ: 24, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[73.7, 0], [73.8, 0.9], [74.3, 1.4], [76.4, 1.4], [76.8, 0.75]], barbette: [75.2, 1.2], barrels: [-0.4, 0.4], muzzle: 80.2, z0: 17, barbetteZ: 28, z: 36, barrelZ: 33, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[77.2, 0], [77.3, 0.9], [77.8, 1.4], [80, 1.4], [80.4, 0.75]], barbette: [78.8, 1.2], barrels: [-0.4, 0.4], muzzle: 83.8, z0: 17, barbetteZ: 19, z: 27, barrelZ: 24, barrelWidth: 0.2 },
    // The two catapults at her sides, and the mainmast with the aircraft crane's jib lying forward along her.
    { kind: 'catapult', x0: 31, x1: 41, y: -4.6, width: 0.5, z: 32 },
    { kind: 'catapult', x0: 31, x1: 41, y: 4.6, width: 0.5, z: 32 },
    { kind: 'mast', x: 30.2, y: 0, legs: [[28.7, -1.3], [28.7, 1.3]], z: 132, platform: 0.4, platformZ: 100 },
    { kind: 'jib', from: [30.2, 0], to: [39.5, 0], z: 70 },
    // The four single 4.7-inch guns in their tubs, two a side.
    { kind: 'tub', x: 45.7, y: 3.6, r: 1.1, z0: 28, z: 31, mirror: true },
    { kind: 'mount', rect: [45.2, 46.2, 3.1, 4.1], dir: 90, barrels: [[45.7, 4.1]], length: 1.1, z: 37, mirror: true },
    { kind: 'tub', x: 55.2, y: 3.4, r: 1.1, z0: 28, z: 31, mirror: true },
    { kind: 'mount', rect: [54.7, 55.7, 2.9, 3.9], dir: 90, barrels: [[55.2, 3.9]], length: 1.1, z: 37, mirror: true },
    // The two funnels, the after one upright and the forward one two uptakes trunked together and raked aft.
    { kind: 'block', id: 'funnelBase', rect: [46.3, 57, -1.4, 1.4], z0: 28, z: 36, colour: 'steel', receives: true },
    { kind: 'funnel', capsule: [47, 49.3, -0.75, 0.75], z: 61, grating: true },
    { kind: 'funnel', capsule: [51.2, 54.8, -1, 1], z: 66, grating: true, uptakes: 2 },
    { kind: 'searchlight', x: 50.5, y: 3.2, r: 0.55, z: 44, mirror: true },
    { kind: 'searchlight', x: 45.4, y: 1.5, r: 0.55, z: 44, mirror: true },
    // The foremast and the bridge, the largest in any cruiser, with its director.
    { kind: 'mast', x: 57.5, y: 0, legs: [[58.6, -1.2], [58.6, 1.2]], z: 114, platform: 0.4, platformZ: 98 },
    { kind: 'block', id: 'bridge1', half: [[58.5, 0], [58.5, 2.2], [61, 2.6], [65, 2.6], [66.7, 2.2], [66.7, 0]], z0: 28, z: 60, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[59.5, 0], [59.5, 1.9], [64.5, 1.9], [65.8, 1.4], [65.8, 0]], z0: 60, z: 82, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[60, 0], [60, 1.3], [63.3, 1.3], [64.2, 0.8], [64.2, 0]], z0: 82, z: 94, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [61.3, 0, 0.6], z0: 94, z: 102, colour: 'upperLight' },
  ],
}
