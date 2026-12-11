import type { ShipRecord } from '../record.ts'

const LINOLEUM =
  "the Imperial Navy's practice for her cruisers' weather decks, as Alexpl's colour drawing of the heavy cruiser Suzuya in 1944 shows it (Wikimedia Commons, CC BY-SA 3.0; `mogami-aircraft-cruiser.ts`): brown linoleum from end to end, bare steel round the anchor gear and over her last few feet aft. The manual's plan doesn't show her decks' finish, and no colour drawing of her class was found"

/**
 * Aoba and Kinugasa, from the shaded plan in ONI 41-42 of December 1942 (`art/plans/README.md`): three twin
 * turrets, two forward and one aft, two raked funnels, and the catapult on the centre line over the after
 * turret. Her hull is the plan's own outline by `scripts/tracePlan.ts`; her turrets, funnels, 4.7-inch guns,
 * catapult and the outlines of her decks and bridge are read off the plan over a grid of hundredths of her
 * length, and her heights off the sheet's side view. A first tracing: her torpedo tubes, light guns and boats
 * are left out.
 */
export const aoba: ShipRecord = {
  name: 'Aoba class',
  asOf: 'as in the manual of December 1942',
  planLengthFt: 598,
  hull: [[0, 0], [0.3, 0.5], [1, 1], [3, 1.6], [6, 2.2], [9, 2.7], [13, 3.1], [18, 3.6], [23, 4], [28, 4.3], [33, 4.55], [38, 4.7], [44, 4.75], [60, 4.75], [65, 4.5], [70, 4.2], [75, 3.8], [80, 3.3], [85, 2.7], [90, 2], [94, 1.35], [97, 0.75], [99, 0.3], [100, 0]],
  hullZ: 13,
  parts: [
    // The upper deck from end to end, and the deck over the middle of her from the after house to the bridge.
    { kind: 'deck', id: 'upper', surface: 'linoleum', z0: 13, z: 16, hull: { from: 0, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'stern', surface: 'steel', z0: 13, z: 16.05, hull: { from: 0, to: 4.2, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 13, z: 16.05, hull: { from: 91.5, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    {
      kind: 'deck',
      id: 'shelter',
      surface: 'linoleum',
      offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM },
      z0: 16,
      z: 24,
      half: [[31, 0], [31, 4.3], [38, 4.55], [60, 4.6], [66, 4.3], [70, 2], [70, 0]],
    },
    { kind: 'chain', on: 'bow', points: [[92.5, -0.6], [96.5, -0.6]] },
    { kind: 'chain', on: 'bow', points: [[92.5, 0.6], [96.5, 0.6]] },
    // The main battery: one turret aft and two forward, the second firing over the first.
    { kind: 'turret', dir: 180, half: [[18.9, 0.75], [19.3, 1.4], [22.5, 1.4], [23, 0.9], [23.1, 0]], barbette: [21.2, 1.2], barrels: [-0.4, 0.4], muzzle: 15.2, z0: 16, barbetteZ: 18, z: 26, barrelZ: 23, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[73.7, 0], [73.8, 0.9], [74.3, 1.4], [77, 1.4], [77.4, 0.75]], barbette: [75.4, 1.2], barrels: [-0.4, 0.4], muzzle: 81, z0: 16, barbetteZ: 28, z: 36, barrelZ: 33, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[78, 0], [78.1, 0.9], [78.6, 1.4], [81.2, 1.4], [81.6, 0.75]], barbette: [79.6, 1.2], barrels: [-0.4, 0.4], muzzle: 85.2, z0: 16, barbetteZ: 18, z: 26, barrelZ: 23, barrelWidth: 0.2 },
    // The catapult on its pedestal over the after turret, the after house, and the mainmast with its crane.
    { kind: 'block', circle: [26, 0, 1.2], z0: 16, z: 30, colour: 'upper' },
    { kind: 'catapult', x0: 21, x1: 31, y: 0, width: 0.5, z: 34 },
    { kind: 'block', id: 'afterHouse', rect: [31, 36.2, -1.7, 1.7], z0: 24, z: 32, colour: 'upper', receives: true },
    { kind: 'block', rect: [36.2, 39.5, -1.5, 1.5], z0: 24, z: 30, colour: 'upper', receives: true },
    { kind: 'block', circle: [33.8, 0, 0.9], z0: 32, z: 40, colour: 'upperLight' },
    { kind: 'mast', x: 38, y: 0, legs: [[39.2, -1], [39.2, 1]], z: 108, platform: 0.4, platformZ: 82 },
    { kind: 'jib', from: [38, 0], to: [32.5, -1.5], z: 80 },
    { kind: 'searchlight', x: 37.5, y: 2, r: 0.55, z: 38, mirror: true },
    // The four single 4.7-inch guns in their tubs, two a side.
    { kind: 'tub', x: 45.2, y: 3.5, r: 1.2, z0: 24, z: 27, mirror: true },
    { kind: 'mount', rect: [44.7, 45.7, 3, 4], dir: 90, barrels: [[45.2, 4]], length: 1.1, z: 33, mirror: true },
    { kind: 'tub', x: 52.7, y: 3.3, r: 1.2, z0: 24, z: 27, mirror: true },
    { kind: 'mount', rect: [52.2, 53.2, 2.8, 3.8], dir: 90, barrels: [[52.7, 3.8]], length: 1.1, z: 33, mirror: true },
    // The two funnels, both raked aft, the forward one two uptakes trunked together.
    { kind: 'block', id: 'funnelBase', rect: [43.5, 59.5, -1.3, 1.3], z0: 24, z: 31, colour: 'steel', receives: true },
    { kind: 'funnel', capsule: [44.3, 47.8, -0.9, 0.9], z: 55, grating: true },
    { kind: 'funnel', capsule: [52.2, 56, -1, 1], z: 57, grating: true, uptakes: 2 },
    // The foremast and the bridge, its wings spread abaft the tower.
    { kind: 'mast', x: 59.6, y: 0, legs: [[60.6, -1], [60.6, 1]], z: 117, platform: 0.4, platformZ: 90 },
    { kind: 'block', id: 'bridge1', half: [[60, 0], [60, 3], [63, 3], [64.5, 2.3], [68, 2.2], [69.6, 0.6], [69.6, 0]], z0: 24, z: 45, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[60.5, 0], [60.5, 1.6], [66.5, 1.6], [68, 0.8], [68, 0]], z0: 45, z: 65, colour: 'upper', receives: true },
    { kind: 'block', circle: [62.3, 0, 1.1], z0: 65, z: 80, colour: 'upperLight' },
  ],
}
