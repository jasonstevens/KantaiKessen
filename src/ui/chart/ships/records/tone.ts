import type { ShipRecord } from '../record.ts'

/**
 * Tone and Chikuma, from the shaded plan in ONI 41-42 of April 1943 (`art/plans/README.md`): all four turrets
 * forward, the after third of her given to aircraft. Her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her turrets, funnel, 5-inch mounts, catapults and the outlines of her decks and
 * bridge are read off the plan over a grid of hundredths of her length, and her heights off the sheet's side
 * view. A first tracing: her torpedo tubes (under the shelter deck), light guns, boats and the rails of the
 * aircraft deck are left out.
 */
export const tone: ShipRecord = {
  name: 'Tone class',
  asOf: 'as in the manual of April 1943',
  planLengthFt: 658,
  hull: [[0, 0], [0.5, 0.7], [2, 1.3], [4, 1.9], [6, 2.4], [8, 2.8], [10, 3.2], [13, 3.7], [16, 4.1], [20, 4.5], [25, 4.75], [30, 4.85], [50, 4.9], [60, 4.85], [66, 4.65], [70, 4.4], [75, 4], [80, 3.5], [85, 2.9], [90, 2.2], [94, 1.5], [97, 0.9], [99, 0.45], [100, 0]],
  hullZ: 11,
  parts: [
    // The upper deck from end to end, low aft where the aircraft stand, and the shelter deck over the middle
    // of her from the aircraft platform to the bridge.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 11, z: 14, hull: { from: 0, to: 100, inset: 0.1 } },
    {
      kind: 'deck',
      id: 'shelter',
      surface: 'steel',
      z0: 14,
      z: 22,
      half: [[22, 0], [22, 4.5], [30, 4.7], [50, 4.75], [60, 4.7], [62.5, 4.55], [64.5, 2], [64.5, 0]],
    },
    { kind: 'chain', on: 'upper', points: [[90.5, -0.75], [95.3, -1.1]] },
    { kind: 'chain', on: 'upper', points: [[90.5, 0.7], [95.3, 1.1]] },
    // The main battery, all forward: the first two trained ahead, the second firing over the first; the
    // third and fourth trained aft.
    { kind: 'turret', dir: 0, half: [[81, 0], [81.1, 0.85], [81.6, 1.3], [84, 1.3], [84.3, 0.7]], barbette: [82.6, 1.15], barrels: [-0.4, 0.4], muzzle: 87.8, z0: 14, barbetteZ: 15, z: 21, barrelZ: 18, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[77, 0], [77.1, 1.95], [77.6, 1.95], [77.6, 1.3], [80, 1.3], [80.3, 0.7]], barbette: [78.6, 1.15], barrels: [-0.4, 0.4], muzzle: 83.8, z0: 14, barbetteZ: 22, z: 29, barrelZ: 26, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[73.2, 0.7], [73.5, 1.3], [76, 1.3], [76.5, 0.85], [76.6, 0]], barbette: [75, 1.15], barrels: [-0.4, 0.4], muzzle: 70.2, z0: 14, barbetteZ: 15, z: 21, barrelZ: 18, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[66.3, 0.7], [66.6, 1.3], [69, 1.3], [69, 1.95], [69.5, 1.95], [69.6, 0]], barbette: [68, 1.15], barrels: [-0.4, 0.4], muzzle: 63.2, z0: 14, barbetteZ: 15, z: 21, barrelZ: 18, barrelWidth: 0.2 },
    // The two catapults at her sides, the mainmast, the after house and the anti-aircraft director.
    { kind: 'catapult', x0: 27, x1: 35, y: -4.4, width: 0.5, z: 26 },
    { kind: 'catapult', x0: 27, x1: 35, y: 4.4, width: 0.5, z: 26 },
    { kind: 'mast', x: 36.4, y: 0, legs: [[37.6, -1.3], [37.6, 1.3]], z: 100, platform: 0.4, platformZ: 55 },
    { kind: 'jib', from: [36.4, 0], to: [32.6, -3.6], z: 50 },
    { kind: 'block', id: 'afterHouse', rect: [38.6, 41.6, -1.9, 1.9], z0: 22, z: 32, colour: 'upper', receives: true },
    { kind: 'block', circle: [40.8, 0, 0.5], z0: 32, z: 44, colour: 'upperLight' },
    { kind: 'block', rect: [42.7, 44.7, -0.6, 0.6], z0: 22, z: 36, colour: 'upper' },
    // The four twin 5-inch mounts on their round platforms, overhanging her sides.
    { kind: 'tub', x: 45, y: 4.4, r: 1.6, z0: 22, z: 25, mirror: true },
    { kind: 'mount', rect: [44.4, 45.9, 3.4, 4.9], dir: 90, barrels: [[44.85, 4.9], [45.35, 4.9]], length: 1.1, z: 32, mirror: true },
    { kind: 'tub', x: 51.8, y: 4.4, r: 1.6, z0: 22, z: 25, mirror: true },
    { kind: 'mount', rect: [51.1, 52.6, 3.4, 4.9], dir: 90, barrels: [[51.6, 4.9], [52.1, 4.9]], length: 1.1, z: 32, mirror: true },
    // The one funnel, its two uptakes trunked together and raked aft, the trunk running forward to the bridge.
    { kind: 'block', id: 'funnelBase', rect: [46.9, 49.9, -2.1, 2.1], z0: 22, z: 28, colour: 'steel', receives: true },
    { kind: 'block', id: 'trunk', poly: [[49.8, -0.8], [55, -0.5], [55, 0.5], [49.8, 0.8]], z0: 22, z: 46, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [45.9, 50, -0.85, 0.85], z: 62, grating: true, uptakes: 2 },
    { kind: 'searchlight', x: 50.9, y: 1.95, r: 0.65, z: 42, mirror: true },
    // The foremast and the bridge tower with its director.
    { kind: 'mast', x: 55.6, y: 0, legs: [[57.7, -2.2], [57.7, 2.2]], z: 100, platform: 0.4, platformZ: 88 },
    { kind: 'block', id: 'bridge1', half: [[56.5, 0], [56.5, 1.4], [57.3, 2.1], [61.4, 2.1], [62.6, 1.1], [62.6, 0]], z0: 22, z: 44, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[57.3, 0], [57.3, 1.6], [61.2, 1.6], [62.1, 0.9], [62.1, 0]], z0: 44, z: 58, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[57.6, 0], [57.6, 1.1], [60.6, 1.1], [61.2, 0.6], [61.2, 0]], z0: 58, z: 70, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [58.4, 0, 0.55], z0: 70, z: 84, colour: 'upperLight' },
    { kind: 'tub', x: 63.4, y: 2.3, r: 0.6, z0: 22, z: 30, mirror: true },
  ],
}
