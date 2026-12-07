import type { ShipRecord } from '../record.ts'

/**
 * Myoko, Nachi, Haguro and Ashigara, from the shaded plan in ONI 41-42 of October 1942, which calls them the
 * Nachi class (`art/plans/README.md`): five twin turrets, three forward with the second firing over the others,
 * two raked funnels and the aircraft deck between the mainmast and the after turrets. Her hull is the plan's
 * own outline by `scripts/tracePlan.ts`; her turrets, funnels, 5-inch mounts, catapults and the outlines of her
 * decks and bridge are read off the plan over a grid of hundredths of her length, and her heights off the
 * sheet's side view. A first tracing: her torpedo tubes (under the aircraft deck), light guns and boats are
 * left out.
 */
export const myoko: ShipRecord = {
  name: 'Myoko class',
  asOf: 'as in the manual of October 1942',
  planLengthFt: 656,
  hull: [[0, 0], [0.3, 0.6], [1, 1], [3, 1.5], [6, 2], [9, 2.3], [13, 2.9], [17, 3.3], [21, 3.7], [25, 4.05], [29, 4.35], [33, 4.7], [37, 4.9], [57, 4.9], [60, 4.75], [65, 4.4], [70, 4.15], [75, 3.8], [80, 3.4], [85, 2.9], [90, 2.2], [93, 1.75], [96, 1.1], [98, 0.6], [99.5, 0.2], [100, 0]],
  hullZ: 14,
  parts: [
    // The upper deck from end to end, and the deck over the middle of her from the aircraft deck to the bridge.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 14, z: 18, hull: { from: 0, to: 100, inset: 0.1 } },
    {
      kind: 'deck',
      id: 'shelter',
      surface: 'steel',
      z0: 18,
      z: 26,
      half: [[29, 0], [29, 4.2], [33, 4.6], [37, 4.8], [57, 4.8], [60, 4.6], [64, 4.2], [66.8, 2], [66.8, 0]],
    },
    { kind: 'chain', on: 'upper', points: [[90, -0.8], [95.5, -1.1]] },
    { kind: 'chain', on: 'upper', points: [[90, 0.8], [95.5, 1.1]] },
    // The main battery: two turrets aft and three forward, the second from each end firing over its
    // neighbour, the third from the bow trained aft.
    { kind: 'turret', dir: 180, half: [[20.3, 0.75], [20.7, 1.4], [23.9, 1.4], [24.4, 0.9], [24.5, 0]], barbette: [22.6, 1.2], barrels: [-0.4, 0.4], muzzle: 16.8, z0: 18, barbetteZ: 20, z: 27, barrelZ: 24, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[24.8, 0.75], [25.2, 1.4], [28, 1.4], [28.5, 0.9], [28.6, 0]], barbette: [26.8, 1.2], barrels: [-0.4, 0.4], muzzle: 21.3, z0: 18, barbetteZ: 28, z: 35, barrelZ: 32, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[69.4, 0.75], [69.8, 1.4], [72.5, 1.4], [73, 0.9], [73.1, 0]], barbette: [71.3, 1.2], barrels: [-0.4, 0.4], muzzle: 66.9, z0: 18, barbetteZ: 20, z: 27, barrelZ: 24, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[73.2, 0], [73.3, 0.9], [73.8, 1.4], [76.4, 1.4], [76.8, 0.75]], barbette: [75, 1.2], barrels: [-0.4, 0.4], muzzle: 80.4, z0: 18, barbetteZ: 28, z: 35, barrelZ: 32, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[77, 0], [77.1, 0.9], [77.6, 1.4], [80.3, 1.4], [80.7, 0.75]], barbette: [78.8, 1.2], barrels: [-0.4, 0.4], muzzle: 84.2, z0: 18, barbetteZ: 20, z: 27, barrelZ: 24, barrelWidth: 0.2 },
    // The two catapults at her sides, the after control station, and the mainmast with its aircraft crane.
    { kind: 'catapult', x0: 32.2, x1: 41.5, y: -4.5, width: 0.5, z: 30 },
    { kind: 'catapult', x0: 32.2, x1: 41.5, y: 4.5, width: 0.5, z: 30 },
    { kind: 'block', id: 'afterHouse', half: [[38, 0], [38, 0.9], [38.8, 1.3], [42, 1.3], [42.8, 0.9], [42.8, 0]], z0: 26, z: 40, colour: 'upper', receives: true },
    { kind: 'mast', x: 42.4, y: 0, legs: [[40.9, -0.9], [40.9, 0.9]], z: 128, platform: 0.4, platformZ: 95 },
    { kind: 'jib', from: [42.4, 0], to: [33, -2.7], z: 80 },
    // The four twin 5-inch mounts on their round platforms, overhanging her sides.
    { kind: 'tub', x: 45, y: 4.5, r: 1.5, z0: 26, z: 29, mirror: true },
    { kind: 'mount', rect: [44.3, 45.8, 3.6, 5.1], dir: 90, barrels: [[44.8, 5.1], [45.3, 5.1]], length: 1.1, z: 36, mirror: true },
    { kind: 'tub', x: 57, y: 4.5, r: 1.5, z0: 26, z: 29, mirror: true },
    { kind: 'mount', rect: [56.3, 57.8, 3.6, 5.1], dir: 90, barrels: [[56.8, 5.1], [57.3, 5.1]], length: 1.1, z: 36, mirror: true },
    // The two funnels, the after one upright and the forward one two uptakes trunked together and raked aft,
    // with the searchlights between them.
    { kind: 'block', id: 'funnelBase', rect: [44, 56, -1.5, 1.5], z0: 26, z: 34, colour: 'steel', receives: true },
    { kind: 'funnel', capsule: [44.6, 47.4, -0.75, 0.75], z: 68, grating: true },
    { kind: 'funnel', capsule: [51.6, 55.6, -0.85, 0.85], z: 78, grating: true, uptakes: 2 },
    { kind: 'searchlight', x: 49.5, y: 1.9, r: 0.55, z: 50, mirror: true },
    // The foremast and the bridge tower with its director.
    { kind: 'mast', x: 58.4, y: 0, legs: [[59.6, -1.2], [59.6, 1.2]], z: 122, platform: 0.4, platformZ: 100 },
    { kind: 'block', id: 'bridge1', half: [[59.2, 0], [59.2, 1.8], [60.5, 2.4], [64, 2.4], [66.6, 1], [66.6, 0]], z0: 26, z: 55, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[60, 0], [60, 1.6], [63.6, 1.6], [65.6, 0.8], [65.6, 0]], z0: 55, z: 80, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[60.3, 0], [60.3, 1.1], [63, 1.1], [64, 0.5], [64, 0]], z0: 80, z: 95, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [61.5, 0, 0.55], z0: 95, z: 104, colour: 'upperLight' },
  ],
}
