'use strict'
/*
 * The two ships of the study, traced from the plans in source/.
 *
 * Every position is a percentage of the ship's length as her plan draws it: x from the stern (0) to the bow (100),
 * y from the centre line, positive to starboard. Heights (z) are feet above the waterline, read off the same
 * sheet's profile, whose scale is planLengthFt for the length drawn. `fromPlan: false` marks what the plan doesn't
 * show and where it comes from instead.
 */
const SHIPS = {
  enterprise: {
    name: 'USS Enterprise (CV-6)',
    asOf: 'as in the manual of October 1941',
    planLengthFt: 809.5,
    plan: { src: 'source/enterprise-plan.png', width: 3313, height: 448, centreY: 0.35 },
    paint: {
      side: '#4d5257',
      upper: '#5c6268',
      deck: '#44525e',
      flight: '#4a5762',
      steel: '#525a62',
      aircraft: '#8fa0ad',
    },
    // Her waterline. The plan shows the hull only where it stands clear of the flight deck, at the stern and the
    // bow; between them it is hidden, and drawn here at her recorded beam of 83 feet.
    hull: [[0, 0], [0.3, 1.2], [1, 1.9], [1.7, 2.25], [8, 3.5], [18, 4.6], [30, 5.1], [60, 5.1], [72, 4.6], [82, 3.8], [90, 2.95], [95.8, 2.2], [98, 1.25], [99.4, 0.5], [100, 0]],
    hullZ: 55,
    parts: [
      // The four gun galleries, a deck below the flight deck.
      { kind: 'block', id: 'galleryAftPort', poly: [[9.3, -4.25], [9.3, -5.3], [9.8, -5.55], [16, -5.55], [16.9, -4.9], [16.6, -4.25]], z0: 40, z: 45, colour: 'deck', receives: true },
      { kind: 'block', id: 'galleryAftStarboard', poly: [[9.2, 4.45], [16.4, 4.45], [16.9, 5], [16.2, 5.65], [9.6, 5.65], [9.2, 5.4]], z0: 40, z: 45, colour: 'deck', receives: true },
      { kind: 'block', id: 'galleryForwardPort', poly: [[77.7, -4.05], [77.3, -4.8], [78.2, -5.35], [84.9, -5.35], [85.2, -5.1], [85.2, -4.05]], z0: 40, z: 45, colour: 'deck', receives: true },
      { kind: 'block', id: 'galleryForwardStarboard', poly: [[77.4, 4.25], [85.2, 4.25], [85.2, 5.25], [78, 5.25], [77.1, 4.7]], z0: 40, z: 45, colour: 'deck', receives: true },
      { kind: 'gun', x: 11, y: -4.85, dir: 180, length: 1.5, z: 51 },
      { kind: 'gun', x: 13.9, y: -4.85, dir: 180, length: 1.5, z: 51 },
      { kind: 'gun', x: 11, y: 5.05, dir: 180, length: 1.5, z: 51 },
      { kind: 'gun', x: 14.2, y: 5.05, dir: 180, length: 1.5, z: 51 },
      { kind: 'gun', x: 79.9, y: -4.65, dir: 0, length: 1.5, z: 51 },
      { kind: 'gun', x: 82.8, y: -4.65, dir: 0, length: 1.5, z: 51 },
      { kind: 'gun', x: 79.6, y: 4.75, dir: 0, length: 1.5, z: 51 },
      { kind: 'gun', x: 82.7, y: 4.75, dir: 0, length: 1.5, z: 51 },
      {
        kind: 'deck',
        id: 'flight',
        surface: 'flight',
        z0: 52,
        z: 55,
        poly: [
          [1.7, -3.35], [2.2, -3.9], [3.7, -4.25], [16.6, -4.25], [17.5, -5.65], [76.5, -5.65], [77.7, -4.05], [95.8, -3.95],
          [95.8, 4.05], [77.4, 4.25], [76.4, 5.75], [65.8, 5.75], [65.3, 6.95], [41.5, 6.95], [40.8, 5.85], [17.4, 5.75], [16.4, 4.45], [3.8, 4.45], [2.2, 4], [1.7, 3.45],
        ],
      },
      // The lifts are from the sheet of August 1943, the plan of 1941 leaving them out.
      { kind: 'lift', on: 'flight', x: 11.8, y: 0, length: 5.5, width: 5.4 },
      { kind: 'lift', on: 'flight', x: 39.2, y: 0, length: 5.5, width: 5.4 },
      { kind: 'lift', on: 'flight', x: 80, y: 0, length: 5.5, width: 5.4 },
      // Not in either plan: arrester wires, the two flight deck catapults and the deck's painted lines.
      { kind: 'wires', on: 'flight', fromPlan: false, from: 14, to: 33, count: 9, halfWidth: 3.9 },
      { kind: 'track', on: 'flight', fromPlan: false, from: 83, to: 94.5, y: -1.9 },
      { kind: 'track', on: 'flight', fromPlan: false, from: 83, to: 94.5, y: 1.9 },
      { kind: 'stripes', on: 'flight', fromPlan: false, from: 3, to: 94.5, y: [-3.3, 0, 3.3] },
      // The island.
      { kind: 'block', id: 'island', capsule: [45.5, 63, 3.35, 5.65], z: 70, colour: 'upper', receives: true },
      { kind: 'block', rect: [43.2, 44.9, 4.25, 5.65], z: 62, colour: 'upper' },
      { kind: 'jib', from: [44.3, 5], to: [40, 3.85], z: 75 },
      { kind: 'block', capsule: [49.2, 51.5, 5.45, 6.05], z: 59, colour: 'boat' },
      { kind: 'block', circle: [46.2, 4.45, 0.5], z: 78, colour: 'upper' },
      { kind: 'block', id: 'bridge', rect: [55.8, 59.5, 3.25, 5.65], z: 86, colour: 'upper', receives: true },
      { kind: 'block', circle: [62, 4.45, 0.6], z: 78, colour: 'upper' },
      { kind: 'block', circle: [59.5, 4.45, 0.55], z: 92, colour: 'upper' },
      { kind: 'block', circle: [57, 4.45, 0.9], z: 96, colour: 'upperLight' },
      { kind: 'funnel', capsule: [47.2, 54, 3.75, 5.35], z: 105, uptakes: 3 },
      { kind: 'mast', x: 53.9, y: 4.45, legs: [[53.6, 3.3], [53.4, 5.6]], z: 143, platform: 0.55, platformZ: 118 },
      // Not in the plan: a deck park, to see aircraft against the deck.
      { kind: 'aircraft', fromPlan: false, spanM: 12.6, at: [[20, -2.75], [24.4, -2.75], [28.8, -2.75], [33.2, -2.75], [22.2, 2.75], [26.6, 2.75], [31, 2.75], [35.4, 2.75]], z: 62 },
    ],
  },
  nagato: {
    name: 'Nagato',
    asOf: 'as in the manual of October 1942',
    planLengthFt: 700,
    plan: { src: 'source/nagato-plan.jpg', width: 2486, height: 367, centreY: 0 },
    paint: {
      side: '#5f6468',
      upper: '#6d7377',
      deck: '#a8946c',
      steel: '#5d6266',
      bag: '#d6cfba',
    },
    hull: [
      [0, 0], [1, 0.75], [2, 1.25], [4, 2], [7, 3], [11, 4], [16, 5], [22.5, 6], [26, 6.4], [30, 6.8], [35, 7.1], [40, 7.3], [45, 7.4], [50, 7.4], [55, 7.3],
      [60, 7.2], [65, 7], [70, 6.6], [75, 6.05], [79, 5.4], [82, 5.3], [85, 5], [90, 4], [95, 2.6], [98, 1.4], [99.3, 0.6], [100, 0],
    ],
    hullZ: 20,
    parts: [
      { kind: 'deck', id: 'quarterdeck', surface: 'planking', hull: { from: 0.4, to: 33, inset: 0.3 }, z0: 16, z: 20 },
      { kind: 'dots', on: 'quarterdeck', at: [[3, 0], [4.3, 0], [6, 0], [7, 0], [8.3, 0]], r: 0.16 },
      // The forecastle deck, a deck higher, ending in a point round the after turrets.
      { kind: 'deck', id: 'forecastle', surface: 'planking', hull: { from: 32, to: 99.6, inset: 0.3 }, tail: [[27, 3.3], [26.4, 0], [27, -3.3]], z0: 24, z: 28 },
      { kind: 'chain', on: 'forecastle', points: [[85.6, -0.95], [97, -1.25]] },
      { kind: 'chain', on: 'forecastle', points: [[85.6, 0.95], [97, 1.25]] },
      { kind: 'dots', on: 'forecastle', at: [[85.5, -1], [85.5, 1], [87.2, 0], [97, -1.25], [97, 1.25]], r: 0.28 },
      { kind: 'catapult', x0: 29.3, x1: 37.2, y: -0.05, width: 0.55, z: 31 },
      // The shelter deck that carries the secondary guns, simplified from the plan's shading.
      { kind: 'block', id: 'shelter', poly: [[31.5, -1.5], [33, -3], [36, -4.6], [41.5, -5.6], [47, -5.9], [66, -5.6], [68.5, -3.2], [70, -2], [70, 2], [68.5, 3.2], [66, 5.6], [47, 5.9], [41.5, 5.6], [36, 4.6], [33, 3], [31.5, 1.5]], z0: 28, z: 38, colour: 'steel', receives: true },
      // The eighteen casemate guns.
      { kind: 'casemate', x: 38.3, y: 5.4, dir: 176, length: 2.4, z: 34, mirror: true },
      { kind: 'casemate', x: 41.8, y: 6.3, dir: 174, length: 2.6, z: 34, mirror: true },
      { kind: 'casemate', x: 53, y: 6.5, dir: 12, length: 2.7, z: 34, mirror: true },
      { kind: 'casemate', x: 54.7, y: 4.95, dir: 14, length: 2.7, z: 42, mirror: true },
      { kind: 'casemate', x: 57, y: 6.5, dir: 12, length: 2.7, z: 34, mirror: true },
      { kind: 'casemate', x: 58.7, y: 4.95, dir: 14, length: 2.7, z: 42, mirror: true },
      { kind: 'casemate', x: 60.8, y: 6.45, dir: 12, length: 2.7, z: 34, mirror: true },
      { kind: 'casemate', x: 62.6, y: 4.95, dir: 14, length: 2.7, z: 42, mirror: true },
      { kind: 'casemate', x: 64.8, y: 6.4, dir: 12, length: 2.7, z: 34, mirror: true },
      // The four twin anti-aircraft mounts in their tubs.
      { kind: 'tub', x: 40, y: 2.85, r: 1.3, dir: 90, z: 46, mirror: true },
      { kind: 'tub', x: 48.6, y: 6.4, r: 1.25, dir: 90, z: 46, mirror: true },
      // The main battery: the after turrets train aft, the higher of each pair firing over the lower.
      { kind: 'turret', x0: 16.6, x1: 22.6, halfWidth: 2.5, dir: 180, barrels: [-0.75, 0.75], barrelTo: 11.5, z: 42, barbetteZ: 30 },
      { kind: 'turret', x0: 23.8, x1: 29.1, halfWidth: 2.4, dir: 180, barrels: [-0.75, 0.75], barrelTo: 17.5, z: 56, barbetteZ: 46 },
      { kind: 'turret', x0: 74.3, x1: 80, halfWidth: 2.4, dir: 0, barrels: [-0.75, 0.75], barrelTo: 85.3, z: 43, barbetteZ: 33 },
      { kind: 'turret', x0: 68, x1: 73.3, halfWidth: 2.3, dir: 0, barrels: [-0.75, 0.75], barrelTo: 79.6, z: 56, barbetteZ: 46 },
      // The mainmast and its searchlight platforms.
      { kind: 'block', circle: [37.8, 1.35, 0.7], z: 72, colour: 'upperLight', mirror: true },
      { kind: 'block', circle: [37.5, 0, 0.6], z: 72, colour: 'upperLight' },
      { kind: 'block', circle: [40.4, 1.35, 0.6], z: 76, colour: 'upperLight', mirror: true },
      { kind: 'mast', x: 40, y: 0, legs: [[38.6, -1], [38.6, 1]], z: 138, platform: 0.8, platformZ: 82 },
      // The funnel on its casing, with the searchlights before it.
      { kind: 'block', id: 'casing', capsule: [45, 51.6, -2, 2], z: 50, colour: 'upper', receives: true },
      { kind: 'funnel', capsule: [46.8, 50.7, -1.5, 1.5], z: 93, grating: true, blackTop: true },
      { kind: 'block', circle: [51.1, 1.4, 0.65], z: 62, colour: 'upperLight', mirror: true },
      { kind: 'block', circle: [52.7, 1.4, 0.6], z: 60, colour: 'upperLight', mirror: true },
      // The pagoda, tier on tier.
      { kind: 'block', rect: [59.7, 61.3, 3.6, 5], z: 55, colour: 'upper', mirror: true },
      { kind: 'block', id: 'pagoda1', poly: [[59, -1.6], [60, -3.3], [64.5, -3.3], [66.8, -1.8], [67.6, -0.8], [67.6, 0.8], [66.8, 1.8], [64.5, 3.3], [60, 3.3], [59, 1.6]], z0: 38, z: 62, colour: 'upper', receives: true },
      { kind: 'block', id: 'pagoda2', poly: [[60.2, -1.9], [61, -2.6], [64.6, -2.4], [66, -1.2], [66, 1.2], [64.6, 2.4], [61, 2.6], [60.2, 1.9]], z0: 62, z: 90, colour: 'upper', receives: true },
      { kind: 'block', id: 'pagoda3', circle: [62.9, 0, 1.9], z0: 90, z: 116, colour: 'upper', receives: true },
      { kind: 'block', rect: [63.35, 63.85, -2.6, 2.6], z0: 122, z: 126, colour: 'upperLight' },
      { kind: 'block', circle: [63.2, 0, 1.15], z0: 116, z: 138, colour: 'upperLight' },
    ],
  },
}
