import type { ShipRecord } from '../record.ts'

const LINOLEUM =
  "the Imperial Navy's practice for her cruisers' weather decks, as Alexpl's colour drawing of the heavy cruiser Suzuya in 1944 shows it (Wikimedia Commons, CC BY-SA 3.0; `mogami-aircraft-cruiser.ts`): brown linoleum from end to end, bare steel round the anchor gear and over her last few feet aft. The manual's plan doesn't show her decks' finish, and no colour drawing of her class was found"

/**
 * Furutaka and Kako, from the shaded plan in ONI 41-42 of April 1943 (`art/plans/README.md`), as rebuilt with
 * three twin turrets: the aircraft platform and mainmast abaft the catapult, the quadruple torpedo tubes on
 * deck at her sides, a thin after funnel and a broad raked forward one. Her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her turrets, funnels, tubes, 4.7-inch guns, catapult and the outlines of her decks
 * and bridge are read off the plan over a grid of hundredths of her length, and her heights off the sheet's
 * side view. A first tracing: her light guns and boats are left out.
 */
export const furutaka: ShipRecord = {
  name: 'Furutaka class',
  asOf: 'as in the manual of April 1943',
  planLengthFt: 595,
  hull: [[0, 0], [0.3, 0.5], [1, 0.9], [3, 1.4], [6, 1.9], [9, 2.4], [13, 2.9], [18, 3.4], [23, 3.8], [28, 4.15], [33, 4.45], [38, 4.7], [44, 4.85], [57, 4.9], [60, 4.8], [65, 4.5], [70, 4.2], [75, 3.8], [80, 3.3], [85, 2.75], [90, 2.1], [94, 1.45], [97, 0.85], [99, 0.35], [100, 0]],
  hullZ: 12,
  parts: [
    // The upper deck from end to end, and the deck over the middle of her from the catapult to the bridge.
    { kind: 'deck', id: 'upper', surface: 'linoleum', z0: 12, z: 15, hull: { from: 0, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'stern', surface: 'steel', z0: 12, z: 15.05, hull: { from: 0, to: 4.2, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 12, z: 15.05, hull: { from: 91.3, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    {
      kind: 'deck',
      id: 'shelter',
      surface: 'linoleum',
      offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM },
      z0: 15,
      z: 22,
      half: [[30.5, 0], [30.5, 4.3], [38, 4.6], [58, 4.75], [65, 4.4], [69.5, 2], [69.5, 0]],
    },
    { kind: 'chain', on: 'bow', points: [[92.3, -0.45], [96.3, -0.45]] },
    { kind: 'chain', on: 'bow', points: [[92.3, 0.45], [96.3, 0.45]] },
    // The main battery: one turret aft and two forward, the second firing over the first.
    { kind: 'turret', dir: 180, half: [[18.8, 0.75], [19.2, 1.4], [22.2, 1.4], [22.7, 0.9], [22.8, 0]], barbette: [21, 1.2], barrels: [-0.4, 0.4], muzzle: 14.4, z0: 15, barbetteZ: 17, z: 26, barrelZ: 23, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[73.4, 0], [73.5, 0.9], [74, 1.4], [76.9, 1.4], [77.3, 0.75]], barbette: [75.2, 1.2], barrels: [-0.4, 0.4], muzzle: 81, z0: 15, barbetteZ: 30, z: 40, barrelZ: 36, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[77.6, 0], [77.7, 0.9], [78.2, 1.4], [81.1, 1.4], [81.5, 0.75]], barbette: [79.4, 1.2], barrels: [-0.4, 0.4], muzzle: 85.3, z0: 15, barbetteZ: 20, z: 30, barrelZ: 26, barrelWidth: 0.2 },
    // The aircraft platform with the mainmast and crane on it, and the catapult forward of it.
    { kind: 'block', id: 'platform', rect: [23, 30.5, -2, 2], z0: 15, z: 30, colour: 'upper', receives: true },
    { kind: 'mast', x: 25, y: 0, legs: [[23.8, -1], [23.8, 1]], z: 106, platform: 0.4, platformZ: 70 },
    { kind: 'jib', from: [25, 0], to: [30.5, -1.2], z: 88 },
    { kind: 'catapult', x0: 30.8, x1: 40.8, y: 0.2, width: 0.5, z: 36 },
    // The two quadruple torpedo tube mounts on deck, the after control position, and the four single
    // 4.7-inch guns in their tubs, two a side.
    { kind: 'block', rect: [38.2, 42, 2.9, 4.2], z0: 22, z: 27, colour: 'upper', mirror: true },
    { kind: 'block', id: 'afterControl', rect: [41.2, 44.6, -1.2, 1.2], z0: 22, z: 34, colour: 'upper', receives: true },
    { kind: 'block', circle: [43.3, 0, 0.8], z0: 34, z: 42, colour: 'upperLight' },
    { kind: 'tub', x: 46.7, y: 3.5, r: 1.6, z0: 22, z: 25, mirror: true },
    { kind: 'mount', rect: [46.2, 47.2, 3, 4], dir: 90, barrels: [[46.7, 4]], length: 1.1, z: 31, mirror: true },
    { kind: 'tub', x: 57.4, y: 3.5, r: 1.6, z0: 22, z: 25, mirror: true },
    { kind: 'mount', rect: [56.9, 57.9, 3, 4], dir: 90, barrels: [[57.4, 4]], length: 1.1, z: 31, mirror: true },
    // The funnels: a thin one aft with a vent abaft the broad forward one, raked aft, its trunk running to
    // the bridge.
    { kind: 'block', id: 'funnelBase', rect: [44.6, 60, -1.3, 1.3], z0: 22, z: 30, colour: 'steel', receives: true },
    { kind: 'funnel', capsule: [44.8, 46.8, -0.75, 0.75], z: 53, grating: true },
    { kind: 'block', circle: [48.6, 0, 0.6], z0: 30, z: 44, colour: 'upperLight' },
    { kind: 'funnel', capsule: [51.5, 56, -1.3, 1.3], z: 61, grating: true, uptakes: 2 },
    { kind: 'searchlight', x: 58.6, y: 2.5, r: 0.55, z: 40, mirror: true },
    // The foremast and the bridge, a wedge in plan with the tower on it.
    { kind: 'mast', x: 60.8, y: 0, legs: [[61.8, -1], [61.8, 1]], z: 100, platform: 0.4, platformZ: 80 },
    { kind: 'block', id: 'bridge1', half: [[60.3, 0], [60.3, 3.6], [61, 3.6], [68.6, 0.3], [68.6, 0]], z0: 22, z: 40, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[61.2, 0], [61.2, 1.7], [65, 1.7], [67.5, 0.5], [67.5, 0]], z0: 40, z: 60, colour: 'upper', receives: true },
    { kind: 'block', circle: [62.8, 0, 1.1], z0: 60, z: 86, colour: 'upperLight' },
  ],
}
