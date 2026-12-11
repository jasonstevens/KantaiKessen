import type { ShipRecord } from '../record.ts'

const LINOLEUM =
  "the Imperial Navy's practice for her cruisers' weather decks, as Alexpl's colour drawing of the heavy cruiser Suzuya in 1944 shows it (Wikimedia Commons, CC BY-SA 3.0; `mogami-aircraft-cruiser.ts`): brown linoleum from end to end but for bare steel round the anchor gear and at her stern. The manual's plan doesn't show her decks' finish, and no colour drawing of her class was found"

/**
 * Tone and Chikuma, traced from the shaded plan in ONI 41-42 of April 1943 (`art/plans/README.md`) by the method in
 * its "Writing a full tracing": all four turrets forward, the after third of her given to aircraft. No free drawing
 * of the class as of 1941-42 was found, and the manual's 600 dpi plan is the best there is. Her hull and her decks'
 * edges are the outlines `scripts/tracePlan.ts` traced from the plan's own pixels (its faces, `planOutline.ts
 * --edge` from the starboard side, which the sheet's printed shadows leave clean); her turrets, mounts, funnel,
 * bridge levels, catapults, aircraft and the smaller fittings are read edge by edge off the plan at its full size
 * (`planPatches.ts`), each turret as the plan draws it, and her heights from the sheet's side view against its
 * ruled lines. The manual doesn't show her decks' finish: the forecastle and the shelter deck are brown linoleum, as
 * Alexpl's drawing of the heavy cruiser Suzuya draws hers (marked `offPlan`); the quarterdeck, where her floatplanes
 * were handled on their trolleys, is left steel. A full tracing; her funnel's gratings are printed as spokes, which
 * the tracer doesn't take as a grating, so they are drawn ruled.
 */
export const tone: ShipRecord = {
  name: 'Tone class',
  asOf: 'as in the manual of April 1943',
  planLengthFt: 661,
  // Her outline in the plan, from the tracer's hull, without the catapults, the 5-inch sponsons and the aircraft's
  // wings the plan draws out over her side.
  hull: [
    [0, 0], [0.25, 0.64], [0.5, 0.87], [1.5, 1.26], [3, 1.69], [5, 2.3], [7, 2.84], [9, 3.33], [11, 3.73], [13, 4.07], [15, 4.26],
    [17, 4.39], [20, 4.53], [23, 4.69], [26, 4.75], [29, 4.85], [35, 4.9], [43, 4.95], [50, 4.96], [54, 4.93], [57, 4.9], [59, 4.86],
    [62, 4.77], [67, 4.56], [70, 4.39], [73, 4.15], [76, 3.9], [81, 3.41], [85, 3], [88, 2.66], [92, 2.19], [95, 1.72], [97, 1.34],
    [98, 1.13], [99, 0.85], [99.5, 0.55], [100, 0],
  ],
  hullZ: 13,
  parts: [
    // The upper deck, 13 feet up: the quarterdeck aft, where two floatplanes stand, and the forecastle from the
    // bridge to the breakwater, its sheer carrying it up to 17 feet at the stem.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 11, z: 13, hull: { from: 0, to: 100, inset: 0.1 } },
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'linoleum',
      offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM },
      z0: 11,
      z: 13.8,
      half: [[59.6, 0], [59.6, 4.76], [62, 4.67], [67, 4.46], [70, 4.29], [73, 4.05], [76, 3.8], [81, 3.31], [85, 2.9], [88.4, 2.55], [88.95, 0.6], [88.95, 0]],
    },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 11, z: 17, hull: { from: 88.95, to: 100, inset: 0.05 } },
    // The breakwater across the forecastle, its point forward.
    { kind: 'block', poly: [[88.35, -2.2], [88.95, -0.6], [88.95, 0.6], [88.35, 2.4], [88.2, 2.4], [88.8, 0.6], [88.8, -0.6], [88.2, -2.2]], z0: 13.8, z: 16.5, colour: 'steel' },
    // The capstans, the cables forward of them to the hawse pipes, and the fittings between.
    { kind: 'block', circle: [90.1, -0.75, 0.3], z0: 17, z: 18.5, colour: 'steel' },
    { kind: 'block', circle: [90.1, 0.85, 0.3], z0: 17, z: 18.5, colour: 'steel' },
    { kind: 'chain', on: 'bow', points: [[91.2, -0.7], [95.4, -1.05]] },
    { kind: 'chain', on: 'bow', points: [[91.2, 0.7], [95.4, 1.1]] },
    { kind: 'dots', on: 'bow', at: [[92.85, -0.45], [92.9, 0.6], [95.4, -1.05], [95.45, 1.1]], r: 0.17 },
    // Her floatplanes as the plan draws them: two on the quarterdeck, and one on the starboard catapult.
    { kind: 'aircraft', spanM: 11, at: [[8.2, -0.15], [14.9, -2.65]], z: 24 },
    { kind: 'aircraft', spanM: 11, at: [[28.8, 4.6]], z: 40 },
    // The aircraft deck and shelter deck, 22 feet up, from abaft the catapults to the bridge, the lower step at its
    // after end on the centre line 17 feet up; their edge is the plan's, from the starboard side.
    { kind: 'block', id: 'aircraftStep', rect: [17.4, 25, -2.75, 2.75], z0: 13, z: 17, colour: 'steel', receives: true },
    {
      kind: 'deck',
      id: 'shelter',
      surface: 'linoleum',
      offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM },
      z0: 13,
      z: 22,
      half: [[25, 0], [25, 2.75], [21.3, 2.75], [21.3, 4.5], [26, 4.65], [31, 4.55], [36, 4.63], [43, 4.61], [54, 4.57], [59, 4.55], [59.6, 4.5], [59.6, 0]],
    },
    // The two catapults at the aircraft deck's edges, each on its pivot; the plan draws the starboard one's shadow
    // on the deck inboard of it. The aircraft crane's jib lies aft along the centre line from the mainmast, and the
    // derrick lies out to port.
    { kind: 'block', circle: [29.75, -4.7, 0.4], z0: 18, z: 23, colour: 'steel', receives: true },
    { kind: 'block', circle: [29.75, 4.7, 0.4], z0: 18, z: 23, colour: 'steel', receives: true },
    { kind: 'catapult', x0: 25.85, x1: 35.55, y: -4.42, width: 0.6, z: 27 },
    { kind: 'catapult', x0: 25.8, x1: 35.75, y: 4.4, width: 0.6, z: 27 },
    { kind: 'block', circle: [33.55, -3.43, 0.39], z0: 22, z: 26, colour: 'steel' },
    { kind: 'jib', from: [36.3, 0], to: [22.9, 0], z: 32, width: 0.25 },
    { kind: 'jib', from: [36.3, -0.9], to: [31.6, -3.4], z: 40, width: 0.3 },
    { kind: 'mast', x: 36.5, y: 0, legs: [[38.2, -1.3], [38.2, 1.3]], z: 104, platform: 0.4, platformZ: 89.6 },
    // The after superstructure: the house with rounded corners, its upper part and the director on it; the box
    // abaft the funnel with its searchlight.
    { kind: 'block', id: 'afterHouse', half: [[38.6, 0], [38.6, 1.75], [38.9, 2.05], [41.3, 2.05], [41.6, 1.75], [41.6, 0]], z0: 22, z: 35, colour: 'upper', receives: true },
    { kind: 'block', rect: [38.8, 41.3, -1.2, 1.2], z0: 35, z: 41, colour: 'upper', receives: true },
    { kind: 'block', circle: [40.95, -0.05, 0.5], z0: 41, z: 49, colour: 'upperLight' },
    { kind: 'block', id: 'directorHouse', rect: [42.7, 44.7, -0.7, 0.6], z0: 22, z: 47, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 44.2, y: -0.05, r: 0.4, z: 50 },
    // The four twin 5-inch high-angle mounts, each on a round sponson out over her side, trained abeam.
    { kind: 'tub', x: 45.2, y: 4.45, r: 1.55, z0: 17, z: 27, mirror: true },
    { kind: 'mount', rect: [44.4, 46, 3, 4.9], dir: 90, barrels: [[45, 4.9], [45.3, 4.9]], length: 1.1, z: 33, mirror: true },
    { kind: 'tub', x: 51.95, y: 4.5, r: 1.6, z0: 17, z: 27, mirror: true },
    { kind: 'mount', rect: [51.4, 53, 3, 4.9], dir: 90, barrels: [[51.9, 4.9], [52.3, 4.9]], length: 1.1, z: 33, mirror: true },
    // The funnel, its two uptakes trunked into one casing raked aft, on its platform with rounded corners, and the
    // trunk running forward from it; a searchlight a side on a round platform abreast the trunk.
    { kind: 'block', id: 'funnelBase', half: [[47.3, 0], [47.3, 1.8], [47.6, 2], [49.6, 2], [49.9, 1.8], [49.9, 0]], z0: 22, z: 35, colour: 'steel', receives: true },
    { kind: 'block', id: 'trunk', poly: [[49.9, -0.95], [53.6, -0.9], [53.6, 0.9], [49.9, 0.95]], z0: 22, z: 50, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [45.9, 49.9, -1.05, 1], z: 65.5, grating: true, uptakes: 2 },
    { kind: 'tub', x: 50.8, y: 1.85, r: 0.68, z0: 22, z: 49, mirror: true },
    { kind: 'searchlight', x: 50.8, y: 1.85, r: 0.45, z: 52, mirror: true },
    // The foremast, its legs splayed either side.
    { kind: 'mast', x: 55.1, y: 0, legs: [[55.8, -2.4], [55.8, 2.4]], z: 98, platform: 0.4, platformZ: 89.6 },
    // The bridge, level on level, its outlines from the plan and its heights from the side view: its base on the
    // forecastle, rounded forward; the house to 50 feet; the wide railed platform at 52; the level above it to 57;
    // the compass bridge to 66; the house on that, and the director on top. Round tubs either side of the base, and
    // two small houses forward of it.
    { kind: 'block', id: 'bridgeBase', half: [[56.3, 0], [56.3, 1.6], [56.9, 2.15], [61.7, 2.2], [62.3, 1.6], [62.8, 0.8], [62.8, 0]], z0: 13.8, z: 31, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge50', half: [[56.7, 0], [56.7, 1.6], [61.4, 1.6], [62.2, 0.9], [62.4, 0]], z0: 31, z: 50, colour: 'upper', receives: true },
    { kind: 'block', id: 'platform52', half: [[56.3, 0], [56.3, 1.6], [56.9, 2.15], [61.7, 2.2], [62, 1.6], [62.1, 0]], z0: 50, z: 52, colour: 'steel', receives: true },
    { kind: 'block', id: 'bridge57', half: [[56.7, 0], [56.7, 1.6], [59, 1.6], [61.4, 1.2], [61.4, 0]], z0: 52, z: 57, colour: 'upper', receives: true },
    { kind: 'block', id: 'compassBridge', half: [[57.4, 0], [57.4, 1.2], [61.4, 1.2], [61.4, 0]], z0: 57, z: 66, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridgeTop', half: [[57.4, 0], [57.4, 0.9], [59.2, 0.9], [59.2, 0]], z0: 66, z: 71, colour: 'upper', receives: true },
    { kind: 'block', circle: [58.3, 0.05, 0.55], z0: 71, z: 81, colour: 'upperLight' },
    { kind: 'tub', x: 59.6, y: 3.2, r: 0.5, z0: 13.8, z: 31, mirror: true },
    { kind: 'block', rect: [62.6, 64.2, -2.9, -1.7], z0: 13.8, z: 18, colour: 'upper', receives: true },
    { kind: 'block', rect: [62.6, 64.2, 1.3, 2.55], z0: 13.8, z: 18, colour: 'upper', receives: true },
    // The main battery, all forward, each gun house as the plan draws it, with its barrels as long as drawn: the
    // third and fourth turrets trained aft, the fourth (nearest the bridge) with its rangefinder across its back;
    // the first and second trained ahead, the second on its tall barbette firing over the first, its rangefinder
    // across its back.
    { kind: 'turret', dir: 180, half: [[66.1, 0], [66.1, 1], [66.5, 1.35], [69, 1.35], [69, 0]], barbette: [68.9, 1.4], barrels: [-0.4, 0.4], muzzle: 63.2, z0: 13.8, barbetteZ: 16, z: 23.5, barrelZ: 19.6, barrelWidth: 0.2 },
    { kind: 'block', rect: [69, 69.6, -1.9, 1.9], z0: 19, z: 23.5, colour: 'upper' },
    { kind: 'turret', dir: 180, half: [[73.3, 0], [73.3, 1], [73.6, 1.35], [75.7, 1.35], [76, 1], [76, 0]], barbette: [75, 1.35], barrels: [-0.4, 0.4], muzzle: 70.2, z0: 13.8, barbetteZ: 16, z: 23.5, barrelZ: 21, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[77.7, 0], [77.7, 1.35], [79.8, 1.35], [80.15, 1], [80.15, 0]], barbette: [78, 1.4], barrels: [-0.38, 0.38], muzzle: 83.9, z0: 13.8, barbetteZ: 25.9, z: 32.6, barrelZ: 28.8, barrelWidth: 0.2 },
    { kind: 'block', rect: [77.1, 77.7, -2, 2], z0: 27, z: 32.6, colour: 'upper' },
    { kind: 'turret', dir: 0, half: [[80.6, 0], [80.6, 1], [80.95, 1.35], [84, 1.35], [84.2, 1], [84.2, 0]], barbette: [82.3, 1.35], barrels: [-0.38, 0.38], muzzle: 87.75, z0: 13.8, barbetteZ: 16, z: 24, barrelZ: 20.6, barrelWidth: 0.2 },
  ],
}
