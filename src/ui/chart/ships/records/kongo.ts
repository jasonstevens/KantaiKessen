import type { ShipRecord } from '../record.ts'

/**
 * Kongo, Hiei, Kirishima and Haruna after their second rebuilding, traced from the shaded plan in ONI 41-42 of
 * November 1942 (`art/plans/README.md`), by the method in its "Writing a full tracing". Her hull, gun houses,
 * catapult house and casemate shields are the outlines `scripts/tracePlan.ts` traced from the plan's own pixels;
 * the rest is read edge by edge off the plan at its full size (`scripts/planPatches.ts`), from its starboard side
 * where the port side is crossed by the sheet's printed shadows, and checked against it. Heights are from the
 * sheet's side view against its ruled lines.
 */
export const kongo: ShipRecord = {
  name: 'Kongo class',
  asOf: 'as in the manual of November 1942',
  planLengthFt: 704,
  // Her outline in the plan, which is her bulges at the waterline from where they begin (17) aft of the fourth
  // turret: half her breadth at each station, the mean of the two sides as scripts/tracePlan.ts traced them, her
  // casemate guns drawn out over the side taken off it (`booms`).
  hull: [
    [0, 0], [0.5, 0.44], [1, 0.71], [1.5, 0.95], [2, 1.16], [2.5, 1.39], [3, 1.61], [3.5, 1.78], [4, 1.96], [6, 2.59], [8, 3.12], [10, 3.58], [12, 3.99],
    [14, 4.35], [16, 4.63], [16.8, 4.68], [17, 4.94], [18, 5.08], [20, 5.36], [22, 5.59], [24, 5.82], [26, 6.05], [28, 6.27], [30, 6.48], [32, 6.67],
    [34, 6.86], [36, 7.01], [38, 7.13], [40, 7.23], [42, 7.32], [44, 7.37], [46, 7.45], [48, 7.46], [50, 7.48], [52, 7.47], [54, 7.45], [56, 7.4],
    [58, 7.32], [60, 7.2], [62, 7.06], [64, 6.89], [66, 6.69], [68, 6.42], [70, 6.14], [72, 5.86], [74, 5.53], [76, 5.18], [78, 4.79], [80, 4.38],
    [82, 4.02], [84, 3.68], [86, 3.36], [88, 3.29], [90, 3.24], [92, 2.89], [94, 2.39], [96, 1.76], [96.5, 1.62], [97, 1.44], [97.5, 1.27], [98, 1.07],
    [98.5, 0.87], [99, 0.67], [99.5, 0.44], [100, 0],
  ],
  hullZ: 9,
  parts: [
    // The upper deck, 15 feet up: the quarterdeck, and forward of it the ledge along each side on top of the bulge,
    // outboard of the deck above.
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 9, z: 15, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'hatch', on: 'upper', rect: [4.95, 5.5, -0.7, 0.4] },
    { kind: 'dots', on: 'upper', at: [[8.65, -3.05], [9.6, -3.3], [10, -3.35], [9.65, 3.03], [10.1, 3.13]], r: 0.12 },
    // The deck above, 20 feet up. Aft it is only the house the catapult stands on, rounded at its after end; abaft
    // the third turret it widens out to the casemates either side, then runs on inboard of the bulge to the
    // forward turrets, where it steps in twice and meets the side where the bulge ends. Its edge is the plan's own
    // (the deck's face, `planOutline.ts --edge`): cut back round each casemate's shield, in diagonally beside the
    // gun and out again along its field of fire.
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'planking',
      z0: 15,
      z: 20,
      half: [
        [22.3, 0], [22.5, 0.98], [23, 1.24], [23.5, 1.48], [24, 1.62], [31.1, 1.62], [31.5, 2.6], [32.5, 3.14], [33.45, 3.7], [34, 3.97],
        [34.2, 4.13], [34.95, 4.13], [35.05, 4.55], [35.45, 4.81], [35.9, 5.28], [38.7, 5.38], [38.85, 5.56], [39.5, 5.77], [40.4, 6.73],
        [42.95, 6.77], [44, 6.09], [44.4, 6.06], [44.6, 5.85], [45, 5.85], [45.5, 6.06], [45.9, 6.37], [46.7, 6.85], [49.15, 6.85], [49.6, 6.69],
        [50, 6.42], [50.45, 6.15], [50.85, 5.94], [51.15, 5.84], [51.45, 5.99], [51.8, 6.2], [52.2, 6.37], [52.8, 6.84], [55.9, 6.86], [56.25, 6.54],
        [57, 6.05], [57.3, 5.9], [57.8, 5.7], [58.15, 5.86], [58.6, 6.02], [59.45, 6.6], [59.9, 6.67], [61.2, 6.66], [62.15, 6.8], [62.55, 6.54],
        [62.9, 6.53], [63.6, 5.98], [64.25, 5.59], [64.75, 5.36], [65.05, 5.45], [65.25, 5.7], [66.2, 6.03], [66.55, 6.15], [68.85, 5.91],
        [69.3, 5.76], [69.45, 5.06], [69.75, 4.8], [70.1, 4.65], [70.35, 4.76], [70.55, 5.18], [72.55, 5.21], [72.65, 4.4], [73.35, 4.5],
        [74.8, 4.52], [75.25, 4.36], [75.65, 4.09], [75.8, 3.84], [76.15, 3.6], [77.9, 3.53], [80, 3.45], [82, 3.37], [84, 3.3], [86, 3.32], [88, 3.25], [90, 3.2], [92, 2.85], [94, 2.35], [96, 1.72], [97, 1.4], [98, 1.03],
        [99, 0.63], [99.5, 0.4], [99.9, 0],
      ],
    },
    // The cables from the capstans to the hawse pipes, and the fittings on the centre line between them.
    { kind: 'chain', on: 'forecastle', points: [[83.2, -1.55], [95, -1.55]] },
    { kind: 'chain', on: 'forecastle', points: [[83.2, 1.3], [95, 1.55]] },
    { kind: 'dots', on: 'forecastle', at: [[82.75, -1.55], [82.85, 1.55]], r: 0.25 },
    { kind: 'dots', on: 'forecastle', at: [[84.5, -0.1], [86.9, 0], [90.5, 0]], r: 0.22 },
    // The catapult on the house, trained fore and aft on its turntable, and the crane on its post to starboard,
    // its jib lying aft along the house.
    { kind: 'block', circle: [25.3, 0, 0.6], z0: 20, z: 24, colour: 'steel' },
    { kind: 'catapult', x0: 22.3, x1: 31.2, y: -0.38, width: 0.45, z: 29 },
    { kind: 'block', circle: [30.75, 2.88, 0.25], z0: 20, z: 57, colour: 'upper' },
    { kind: 'jib', from: [30.75, 2.88], to: [24.7, 2.9], z: 60, width: 0.3 },
    // The main battery. Each gun house is the plan's outline of the fourth turret's, the one the plan shows
    // whole, set by where each turret's barrels leave it: the third's rear lies under the after superstructure's
    // shadow and the second's under the bridge. The after pair train aft; the higher of each pair fires over the
    // lower.
    {
      kind: 'turret',
      dir: 180,
      half: [[16.7, 0.35], [17, 0.92], [17.25, 1.5], [17.75, 1.8], [18.25, 1.96], [18.75, 1.95], [19.25, 1.8], [19.75, 1.72], [20.25, 1.6], [21, 1.6], [21.3, 1.5], [21.6, 1.05], [21.8, 0.45]],
      barbette: [19.3, 1.8],
      barrels: [-0.62, 0.62],
      muzzle: 12,
      z0: 15,
      barbetteZ: 21,
      z: 33,
      barrelZ: 26,
    },
    {
      kind: 'turret',
      dir: 180,
      half: [[35.88, 0.35], [36.18, 0.92], [36.43, 1.5], [36.93, 1.8], [37.43, 1.96], [37.93, 1.95], [38.43, 1.8], [38.93, 1.72], [39.43, 1.6], [40.18, 1.6], [40.48, 1.5], [40.78, 1.05], [40.98, 0.45]],
      barbette: [38.5, 1.8],
      barrels: [-0.62, 0.62],
      muzzle: 31.17,
      z0: 20,
      barbetteZ: 29,
      z: 39.5,
      barrelZ: 33,
    },
    {
      kind: 'turret',
      dir: 0,
      half: [[67.05, 0.45], [67.25, 1.05], [67.55, 1.5], [67.85, 1.6], [68.6, 1.6], [69.1, 1.72], [69.6, 1.8], [70.1, 1.95], [70.6, 1.96], [71.1, 1.8], [71.6, 1.5], [71.85, 0.92], [72.15, 0.35]],
      barbette: [69.55, 1.8],
      barrels: [-0.62, 0.62],
      muzzle: 77.2,
      z0: 20,
      barbetteZ: 33,
      z: 45,
      barrelZ: 39,
    },
    {
      kind: 'turret',
      dir: 0,
      half: [[73.45, 0.45], [73.65, 1.05], [73.95, 1.5], [74.25, 1.6], [75, 1.6], [75.5, 1.72], [76, 1.8], [76.5, 1.95], [77, 1.96], [77.5, 1.8], [78, 1.5], [78.25, 0.92], [78.55, 0.35]],
      barbette: [75.95, 1.8],
      barrels: [-0.62, 0.62],
      muzzle: 83.3,
      z0: 20,
      barbetteZ: 23,
      z: 34,
      barrelZ: 28,
    },
    // The A-frames on the fourth, third and second turrets' roofs, standing fore and aft.
    { kind: 'mast', x: 18.45, y: 0, legs: [[17.9, 0], [19.3, 0]], z: 75, platform: 0.15, platformZ: 75 },
    { kind: 'mast', x: 37.9, y: 0, legs: [[37.5, 0], [38.3, 0]], z: 47, platform: 0.12, platformZ: 47 },
    { kind: 'mast', x: 70.5, y: 0, legs: [[70.25, 0], [70.8, 0]], z: 54, platform: 0.12, platformZ: 54 },
    // The 6-inch casemates, seven a side in the side under the deck above, their shields where the tracer found
    // them round at its edge (`planOutline.ts --fittings`), each in the deck's recess. The two aftermost train aft along the edge, the foremost forward, and the four
    // between abeam, their barrels drawn out over the side.
    { kind: 'casemate', x: 34.63, y: 4.56, dir: 188, length: 3.2, r: 0.45, z0: 15, z: 20, mirror: true },
    { kind: 'casemate', x: 38.99, y: 6.02, dir: 190, length: 3.2, r: 0.45, z0: 15, z: 20, mirror: true },
    { kind: 'casemate', x: 44.8, y: 6.28, dir: 90, length: 3.2, r: 0.45, z0: 15, z: 20, mirror: true },
    { kind: 'casemate', x: 51.13, y: 6.28, dir: 90, length: 3.2, r: 0.45, z0: 15, z: 20, mirror: true },
    { kind: 'casemate', x: 57.82, y: 6.14, dir: 90, length: 3.2, r: 0.45, z0: 15, z: 20, mirror: true },
    { kind: 'casemate', x: 64.8, y: 5.79, dir: 90, length: 3.2, r: 0.45, z0: 15, z: 20, mirror: true },
    { kind: 'casemate', x: 70.1, y: 5.09, dir: 5, length: 3.2, r: 0.45, z0: 15, z: 20, mirror: true },
    // The after superstructure: its base, the control tower on it with the director on top, a round platform
    // either side of the tower, and a searchlight on its after end.
    { kind: 'block', id: 'afterBase', rect: [39.4, 43.9, -1.25, 1.25], z0: 20, z: 30, colour: 'upper', receives: true },
    { kind: 'block', id: 'afterTower', half: [[40, 0], [40, 0.6], [40.5, 0.86], [41, 0.85], [43.8, 0.65], [43.8, 0]], z0: 30, z: 62, colour: 'upper', receives: true },
    { kind: 'block', circle: [42.3, 0.1, 0.55], z0: 62, z: 69, colour: 'upperLight' },
    { kind: 'tub', x: 41.48, y: 1.5, r: 0.45, z0: 48, z: 53, mirror: true },
    { kind: 'searchlight', x: 40.9, y: 0.1, r: 0.3, z: 58 },
    // The two funnels, the forward one the larger, as the tracer measured them to the outside of the light rim the
    // plan prints round each mouth; and each one's grating as the plan prints it, its cells as the tracer found
    // them (`planOutline.ts --fittings`): four by four over the after funnel, five by four over the forward one.
    {
      kind: 'funnel',
      capsule: [43.74, 47.02, -1.3, 1.3],
      z: 73,
      grating: {
        columns: [[44.51, 44.75], [44.89, 45.23], [45.29, 45.73], [45.83, 46.25]],
        rows: [[-0.9, -0.48], [-0.36, -0.04], [0.08, 0.41], [0.51, 0.81]],
      },
    },
    {
      kind: 'funnel',
      capsule: [50.79, 54.93, -1.45, 1.45],
      z: 72,
      grating: {
        columns: [[51.64, 52], [52.08, 52.54], [52.66, 53.12], [53.24, 53.75], [53.81, 54.37]],
        rows: [[-1.03, -0.61], [-0.49, -0.03], [0.09, 0.57], [0.67, 1.11]],
      },
    },
    // The mainmast between the funnels: a tripod with its legs aft, the yard across her, and a boat derrick lying
    // out from its foot each side. The platform round its foot, cut diagonally across its after corners, with a
    // light gun house on it each side.
    { kind: 'block', id: 'boatDeck', half: [[46.4, 0], [46.4, 1.6], [49.4, 4.25], [50.9, 4.25], [50.9, 0]], z0: 20, z: 32, colour: 'steel', receives: true },
    { kind: 'block', rect: [48.7, 50.6, 2.6, 4.1], z0: 32, z: 38, colour: 'upper', mirror: true },
    { kind: 'mast', x: 48.05, y: 0.05, legs: [[46.4, -2], [46.4, 2]], z: 133, platform: 0.5, platformZ: 95 },
    { kind: 'jib', from: [47.6, -2.7], to: [47.6, 2.2], z: 106, width: 0.12 },
    { kind: 'jib', from: [47.9, -0.4], to: [45.1, -2.9], z: 48, width: 0.2, light: true },
    { kind: 'jib', from: [47.9, 0.4], to: [45, 3.15], z: 48, width: 0.2, light: true },
    // Round platforms at the forward funnel's after corners, and forward of it the searchlight platform with its
    // four searchlights on their pedestals.
    { kind: 'tub', x: 51.8, y: 1.9, r: 0.5, z0: 30, z: 36, mirror: true },
    { kind: 'block', id: 'searchlightPlatform', rect: [54.7, 57.3, -1, 1], z0: 30, z: 50, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 55, y: 0.95, r: 0.5, z: 64, mirror: true },
    { kind: 'searchlight', x: 56.75, y: 1.2, r: 0.45, z: 59, mirror: true },
    // Abreast the bridge each side, a twin 5-inch mount at the deck's edge and a smaller round platform inboard of
    // it.
    { kind: 'tub', x: 57.75, y: 4.85, r: 0.65, z0: 20, z: 24, mirror: true },
    { kind: 'mount', rect: [57.35, 58.15, 4.45, 5.25], dir: 90, barrels: [[57.55, 5.25], [57.95, 5.25]], length: 1.6, z: 28, mirror: true },
    { kind: 'tub', x: 57.8, y: 3.4, r: 0.4, z0: 20, z: 30, mirror: true },
    // The deck a level up again, 30 feet, that the bridge and the second turret stand on: a face of its own in the
    // plan, its edge drawn between it and the deck below, and its front the house with a row of scuttles in the
    // side view. Its edge is the plan's, from the starboard side: out beside the bridge, then diagonally in to the
    // turret's barbette.
    {
      kind: 'deck',
      id: 'shelter',
      surface: 'planking',
      z0: 20,
      z: 30,
      half: [
        [61.2, 0], [61.2, 3.1], [61.3, 3.76], [62.6, 3.77], [63, 4.08], [63.2, 4.41], [65.7, 4.45], [66.3, 4.18], [67.3, 3.71], [68.2, 3.33],
        [68.9, 2.96], [69.9, 2.4], [70.1, 2.22], [70.7, 2.2], [70.7, 0],
      ],
    },
    // The bridge: its base, cut to a point over the second turret's rear and carrying a searchlight each side,
    // then the pagoda's tiers inboard of one another, each from the plan's outline of its edge, with the tower
    // head and the director on top, the rangefinder across the head, and the yards out aft from it.
    { kind: 'block', id: 'bridgeBase', half: [[58.5, 0], [58.5, 2.75], [66, 2.95], [68.7, 0.6], [68.7, 0]], z0: 30, z: 50, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 66.5, y: 2.4, r: 0.45, z: 56, mirror: true },
    { kind: 'block', id: 'tier62', half: [[59, 0], [59, 2.8], [64.8, 2.7], [65.8, 1.5], [65.8, 0]], z0: 50, z: 62, colour: 'upper', receives: true },
    { kind: 'block', id: 'tier75', half: [[60, 0], [60, 2.55], [63.6, 2.5], [64.2, 1.8], [64.2, 0]], z0: 62, z: 75, colour: 'upper', receives: true },
    { kind: 'block', id: 'tier88', half: [[60.1, 0], [60.1, 1.9], [63.8, 1.9], [63.8, 0]], z0: 75, z: 88, colour: 'upper', receives: true },
    { kind: 'block', id: 'tier100', half: [[60.2, 0], [60.2, 1.3], [63.5, 1.3], [63.5, 0]], z0: 88, z: 100, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [60.75, 0, 0.6], z0: 100, z: 120, colour: 'upperLight' },
    { kind: 'block', circle: [62.6, 0, 0.75], z0: 100, z: 115, colour: 'upperLight' },
    { kind: 'jib', from: [59.3, 0], to: [62.3, 0], z: 119, width: 0.25 },
    { kind: 'jib', from: [60.3, -0.7], to: [58.2, -2.8], z: 100, width: 0.12 },
    { kind: 'jib', from: [60.1, 0.85], to: [58.25, 2.9], z: 100, width: 0.12 },
    { kind: 'mast', x: 60.75, y: 0, legs: [], z: 127, platform: 0.3, platformZ: 121 },
  ],
}
