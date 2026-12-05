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
    plan: { src: '../../art/plans/nagato-oni-41-42.jpg', traced: 'nagato' },
    paint: {
      side: '#5f6468',
      upper: '#6d7377',
      deck: '#a8946c',
      steel: '#5d6266',
      bag: '#d6cfba',
    },
    // Her outline in the plan, which is her bulges at the waterline: half her breadth at each station, the mean of
    // the two sides as scripts/tracePlan.ts traced them.
    hull: [
      [0, 0], [0.2, 0.45], [0.5, 0.66], [1, 0.93], [1.5, 1.16], [2, 1.37], [2.5, 1.56], [3, 1.76], [3.5, 1.95], [4, 2.12], [6, 2.75], [8, 3.39], [10, 3.92], [12, 4.35],
      [14, 4.73], [16, 5.07], [18, 5.4], [20, 5.69], [22, 6.01], [24, 6.3], [26, 6.53], [28, 6.75], [30, 6.94], [32, 7.09], [34, 7.19], [36, 7.25], [38, 7.31],
      [40, 7.36], [42, 7.39], [44, 7.45], [46, 7.46], [48, 7.46], [50, 7.49], [52, 7.49], [54, 7.46], [56, 7.44], [58, 7.39], [60, 7.32], [62, 7.26], [64, 7.19],
      [66, 7.05], [68, 6.91], [70, 6.79], [72, 6.58], [74, 6.33], [76, 6.02], [78, 5.59], [80, 5.45], [82, 5.43], [84, 5.23], [86, 4.84], [88, 4.42], [90, 3.95],
      [92, 3.43], [94, 2.87], [96, 2.21], [96.5, 2.07], [97, 1.88], [97.5, 1.69], [98, 1.49], [98.5, 1.28], [99, 1.05], [99.5, 0.78], [100, 0],
    ],
    // The top of the bulges.
    hullZ: 9,
    parts: [
      // The upper deck: the quarterdeck aft, and forward of the break a ledge along each side inboard of the bulge,
      // on which the lower casemates' guns lie. Its edge leaves the outline where the bulge begins (37.5) and
      // rejoins it where the bulge ends (78.5).
      {
        kind: 'deck',
        id: 'upper',
        surface: 'planking',
        z0: 9,
        z: 14,
        half: [
          [0.15, 0], [0.5, 0.6], [1, 0.88], [2, 1.32], [3, 1.71], [4, 2.07], [6, 2.7], [8, 3.34], [10, 3.87], [12, 4.3], [14, 4.68], [16, 5.02], [18, 5.35], [20, 5.64],
          [22, 5.96], [24, 6.25], [26, 6.48], [28, 6.7], [30, 6.89], [32, 7.04], [34, 7.14], [36, 7.2], [37.5, 7.24], [37.75, 6.97], [44, 6.97], [50, 6.98], [57, 7],
          [61, 6.92], [64.8, 6.8], [68, 6.6], [70, 6.5], [72, 6.27], [74, 6.1], [76, 5.92], [78.5, 5.5], [80, 5.4], [82, 5.38], [84, 5.18], [86, 4.79], [88, 4.37],
          [90, 3.9], [92, 3.38], [94, 2.82], [96, 2.16], [97, 1.83], [98, 1.44], [99, 1], [99.6, 0.6], [99.9, 0],
        ],
      },
      { kind: 'hatch', on: 'upper', rect: [3, 3.4, -0.35, 0.65] },
      { kind: 'hatch', on: 'upper', rect: [5.95, 6.35, -0.05, 0.35] },
      { kind: 'dots', on: 'upper', light: true, at: [[4.3, 0.15], [7.15, 0.1], [8.4, 0.1], [14.13, -0.28]], r: 0.14 },
      { kind: 'dots', on: 'upper', light: true, at: [[4.3, -1.8], [4.6, -1.85], [4.25, 2.15], [4.55, 2.25], [7.3, -2.7], [7.55, 3.15], [10.2, -3.5], [10.6, -3.65], [10.1, 3.85], [10.6, 3.95]], r: 0.11 },
      // The ledge abreast the two aftermost casemates each side, which the plan prints in the tone of the steel decks,
      // and the low screen across its after end at the break.
      { kind: 'block', poly: [[37.6, 5.5], [38.2, 5.75], [38.65, 5.8], [39, 5.88], [41.1, 5.88], [41.8, 6.28], [42.15, 6.55], [42.5, 6.88], [42.6, 6.97], [37.75, 6.97], [37.6, 7]], z0: 14, z: 14.3, colour: 'steel', receives: true, mirror: true },
      { kind: 'block', rect: [37.1, 37.6, 5.55, 7], z0: 14, z: 16.5, colour: 'upperLight', mirror: true },
      // A deck up. Aft of the break it is only the deckhouse the catapult stands on, which runs back to a point
      // either side of the third turret's barbette; it is steel as far forward as the second casemate.
      {
        kind: 'deck',
        id: 'deckhouse',
        surface: 'steel',
        z0: 14,
        z: 21,
        half: [[25.8, 0], [25.8, 2.5], [26.05, 3], [27.1, 4], [27.55, 4], [29.2, 4.95], [38.05, 5], [38.36, 5.42], [38.65, 5.8], [39, 5.88], [41.1, 5.88], [41.5, 6.1], [41.5, 0]],
      },
      // The forecastle deck. Its edge is cut back in a recess round each of the lower casemates: in beside the gun's
      // shield, then out again to the ship's side along the gun's field of fire. Forward of the last it stands
      // inboard of the side until the bulge ends.
      {
        kind: 'deck',
        id: 'forecastle',
        surface: 'planking',
        z0: 14,
        z: 21,
        half: [
          [41.5, 0], [41.5, 6.1], [41.8, 6.28], [42.15, 6.55], [42.5, 6.88], [52.35, 6.93], [52.6, 6.75], [53.05, 6.45], [53.35, 6.1], [55.5, 6.68], [56.35, 6.95],
          [56.6, 6.8], [57.06, 6.42], [57.35, 6.1], [59.5, 6.63], [60.2, 6.82], [60.45, 6.68], [60.88, 6.3], [61.15, 5.98], [63.3, 6.52], [64.1, 6.68], [64.4, 6.52],
          [64.8, 6.12], [65.05, 5.78], [67, 6.15], [68, 6.28], [69.5, 6.42], [70.1, 6.22], [70.9, 5.78], [71.5, 5.67], [76, 5.62], [78.5, 5.5], [80, 5.4], [82, 5.38],
          [84, 5.18], [86, 4.79], [88, 4.37], [90, 3.9], [92, 3.38], [94, 2.82], [96, 2.16], [97, 1.83], [98, 1.44], [99, 1], [99.6, 0.6], [99.9, 0],
        ],
      },
      { kind: 'chain', on: 'forecastle', points: [[85, -0.95], [96.6, -1.1]] },
      { kind: 'chain', on: 'forecastle', points: [[85, 1.2], [96.65, 1.45]] },
      { kind: 'dots', on: 'forecastle', at: [[96.6, -1.1], [96.7, 1.45]], r: 0.22 },
      { kind: 'dots', on: 'forecastle', light: true, at: [[84, -1], [84.05, 1.4], [86.8, 0.1]], r: 0.29 },
      { kind: 'dots', on: 'forecastle', light: true, at: [[82.6, -4.95], [82.9, -5], [88.5, -3.8], [88.8, -3.85], [89.2, -1.35], [89.6, -1.3], [89.4, 1.65], [89.75, 1.7], [88.6, 4], [88.95, 4.05], [82.7, 5], [83.05, 4.95]], r: 0.11 },
      // The lower casemates, six a side, on the upper deck: their centres are the plan's own, from the trace. The
      // two aftermost fire aft, the first through the break.
      { kind: 'casemate', x: 38.35, y: 5.42, dir: 180, length: 2.65, z0: 14, z: 21, mirror: true },
      { kind: 'casemate', x: 41.8, y: 6.28, dir: 180, length: 2.55, z0: 14, z: 21, mirror: true },
      { kind: 'casemate', x: 53.05, y: 6.45, dir: 14, length: 2.35, z0: 14, z: 21, mirror: true },
      { kind: 'casemate', x: 57.06, y: 6.42, dir: 12, length: 2.4, z0: 14, z: 21, mirror: true },
      { kind: 'casemate', x: 60.88, y: 6.3, dir: 11, length: 2.15, z0: 14, z: 21, mirror: true },
      { kind: 'casemate', x: 64.8, y: 6.12, dir: 8, length: 2.55, z0: 14, z: 21, mirror: true },
      // The two light anti-aircraft mounts in their tubs at the deck's edge.
      { kind: 'tub', x: 48.75, y: 6.15, r: 1, z0: 21, z: 24.5, mirror: true },
      { kind: 'mount', rect: [48.3, 48.95, 5.85, 6.9], dir: 90, barrels: [[48.5, 6.9], [48.75, 6.9]], length: 0.6, z: 28, mirror: true },
      // The shelter deck, a deck up again, recessed the same way round the three upper casemates each side. It
      // begins round the mainmast and ends in a curve round the second turret's barbette.
      {
        kind: 'deck',
        id: 'shelter',
        surface: 'steel',
        z0: 21,
        z: 28,
        half: [
          [38.7, 0], [38.75, 1.6], [38.95, 2.4], [39, 3.2], [39.45, 3.75], [40.27, 4.04], [41, 3.85], [41.4, 3.6], [41.4, 4.55], [53, 4.52], [53, 5.25], [54.05, 5.25],
          [54.45, 5.05], [54.82, 4.77], [55.05, 4.38], [56.6, 4.8], [58.2, 5.1], [58.45, 5], [58.82, 4.74], [59.05, 4.35], [62.3, 4.95], [62.7, 4.6], [62.95, 4.25],
          [68.4, 4.25], [69, 4], [69.6, 3.8], [70.15, 3.65], [71, 3.05], [72, 2.75], [72.9, 2.35], [73.1, 1.8], [73.15, 0],
        ],
      },
      { kind: 'casemate', x: 54.8, y: 4.78, dir: 12, length: 2.3, z0: 21, z: 28, mirror: true },
      { kind: 'casemate', x: 58.82, y: 4.74, dir: 12, length: 2.2, z0: 21, z: 28, mirror: true },
      { kind: 'casemate', x: 62.7, y: 4.6, dir: -1, length: 2.5, z0: 21, z: 28, mirror: true },
      // The catapult on the deckhouse, on its turntable.
      { kind: 'block', circle: [31.45, 0.05, 0.55], z0: 21, z: 27, colour: 'upper' },
      { kind: 'catapult', x0: 29.3, x1: 37.25, y: 0, width: 0.9, z: 31.5 },
      // The main battery, each gun house from the plan's own outline of it. The after turrets train aft; the higher
      // of each pair fires over the lower.
      { kind: 'turret', dir: 180, half: [[16.8, 1.3], [17.2, 1.8], [17.75, 2.05], [18.25, 2.36], [19.25, 2.47], [20.25, 2.56], [20.75, 2.55], [21.25, 2.39], [22.25, 2.08], [22.6, 1.6], [22.75, 0.9]], barbette: [19.9, 2.25], barrels: [-0.73, 0.73], muzzle: 11.7, z0: 14, barbetteZ: 17, barrelZ: 21.5, z: 26 },
      { kind: 'turret', dir: 180, half: [[23.45, 1.3], [23.75, 1.75], [24.25, 2], [24.75, 2.35], [25.25, 2.45], [25.75, 2.51], [26.25, 2.56], [26.75, 2.58], [27.25, 2.52], [27.75, 2.35], [28.25, 2.17], [28.75, 2.05], [29.1, 1.6], [29.25, 0.9]], barbette: [26.5, 2.25], barrels: [-0.73, 0.73], muzzle: 18.2, z0: 14, barbetteZ: 28, barrelZ: 33, z: 39 },
      { kind: 'turret', dir: 0, half: [[67.85, 0.9], [67.95, 1.7], [68.25, 2.01], [68.75, 2.2], [69.25, 2.36], [69.75, 2.46], [70.25, 2.46], [71.25, 2.38], [71.75, 2.32], [72.25, 2.23], [72.75, 2.05], [73.1, 1.6], [73.45, 1.3]], barbette: [70.5, 2.25], barrels: [-0.73, 0.73], muzzle: 78.3, z0: 21, barbetteZ: 35, barrelZ: 40.5, z: 44.5 },
      { kind: 'turret', dir: 0, half: [[74.3, 0.9], [74.45, 1.7], [74.75, 2.08], [75.25, 2.25], [75.75, 2.38], [76.25, 2.5], [77.25, 2.56], [78.25, 2.56], [78.75, 2.45], [79.25, 2.12], [79.75, 1.55], [80, 1.3]], barbette: [77.2, 2.25], barrels: [-0.73, 0.73], muzzle: 84.95, z0: 21, barbetteZ: 24, barrelZ: 30, z: 33 },
      // The mainmast: its tower, the three round platforms on the tower's after side, the two posts abreast it, the
      // tripod, the yard the plan draws right across her, and the boat derrick's boom lying forward to starboard.
      { kind: 'block', poly: [[38.4, -0.9], [39.2, -1.25], [40.1, -0.9], [40.1, 0.9], [39.2, 1.25], [38.4, 0.9]], z0: 28, z: 47, colour: 'upper', receives: true },
      { kind: 'block', circle: [37.97, 1.47, 0.72], z0: 60, z: 64, colour: 'upperLight', mirror: true },
      { kind: 'block', circle: [37.97, 0.05, 0.47], z0: 64, z: 80, colour: 'upperLight' },
      { kind: 'block', circle: [40.45, 1.4, 0.42], z0: 28, z: 58, colour: 'upperLight', mirror: true },
      { kind: 'mast', x: 39.9, y: 0.05, legs: [[38.45, -0.85], [38.45, 0.95]], z: 137, platform: 0.4, platformZ: 100 },
      { kind: 'jib', from: [40.07, -6.1], to: [40.07, 6.2], z: 104, width: 0.12, light: true, casts: false },
      { kind: 'jib', from: [40.4, 0.15], to: [49.3, 1.75], z: 60, width: 0.22, light: true },
      // The after pair of twin five-inch mounts, each in its tub, guns trained outboard as the plan has them.
      { kind: 'tub', x: 40.27, y: 2.72, r: 1.32, z0: 28, z: 31.5, mirror: true },
      { kind: 'mount', rect: [39.35, 41.05, 1.95, 3.45], dir: 90, barrels: [[39.65, 3.45], [40.05, 3.45]], length: 1, z: 37, mirror: true },
      // The funnel, the casing abaft it, and the searchlight towers round its fore side on their base: three
      // searchlights a side, and the rangefinder ahead of them.
      { kind: 'block', half: [[44.6, 0], [45.3, 0.85], [47.6, 1.15], [47.6, 0]], z0: 28, z: 40, colour: 'upper', receives: true },
      { kind: 'block', circle: [45.3, 0.1, 0.25], z0: 40, z: 46, colour: 'upperLight' },
      { kind: 'block', id: 'lights', half: [[49.3, 0], [49.3, 1.9], [49.6, 2.5], [52.9, 2.5], [53.3, 2.05], [53.8, 1.5], [54.5, 0.7], [54.65, 0.2], [54.65, 0]], z0: 28, z: 45, colour: 'upper', receives: true },
      { kind: 'funnel', capsule: [47.5, 50.7, -1.3, 1.3], z: 88, grating: true, blackTop: true },
      { kind: 'searchlight', x: 49.95, y: 1.9, r: 0.7, z: 56, mirror: true },
      { kind: 'searchlight', x: 52.45, y: 1.7, r: 0.78, z: 56, mirror: true },
      { kind: 'searchlight', x: 50.85, y: 1.4, r: 0.72, z: 61, mirror: true },
      { kind: 'block', circle: [53.57, 0.05, 0.25], z0: 45, z: 52, colour: 'upperLight' },
      { kind: 'block', rect: [52.85, 54.3, -0.03, 0.13], z0: 49, z: 51, colour: 'upperLight' },
      // The screened platform each side abaft the searchlights, with its two light mounts.
      { kind: 'block', poly: [[49.9, 2.55], [52.2, 2.45], [52.95, 3.8], [52.9, 4.2], [51.3, 4.95], [50.94, 5.2], [50.5, 5], [50.15, 4]], z0: 28, z: 35, colour: 'upperLight', wall: 3, receives: true, mirror: true },
      { kind: 'gun', x: 51.08, y: 3.83, r: 0.33, dir: 0, length: 0.9, z: 41, mirror: true },
      { kind: 'block', circle: [50.94, 4.83, 0.33], z0: 35, z: 40, colour: 'upperLight', mirror: true },
      // The low house between the searchlights and the bridge.
      { kind: 'block', rect: [53.25, 57.5, -2.05, 2.05], z0: 28, z: 32, colour: 'upper', receives: true },
      // The base of the forward superstructure: square across its after face, running out to a corner each side
      // where the forward five-inch mounts stand, then in to the second turret.
      { kind: 'block', id: 'bridgeBase', half: [[57.5, 0], [57.5, 3.9], [58.3, 4.25], [59.05, 4.35], [60.45, 5.4], [63.1, 3.4], [64.6, 2.5], [65.55, 2.3], [67.8, 1.2], [67.85, 0]], z0: 28, z: 43, colour: 'upper', receives: true },
      { kind: 'block', rect: [57.55, 58.25, -0.45, 0.5], z0: 43, z: 46, colour: 'upperLight' },
      { kind: 'mount', rect: [59.55, 61.35, 3.15, 4.75], dir: 90, barrels: [[59.75, 4.75], [60.15, 4.75]], length: 0.75, z: 50, mirror: true },
      // The pagoda. The plan shows only stretches of each tier's edge under the tiers above (the after face and
      // the slanting sides of the lowest, arcs of the next two round the top); the rest of each outline is filled
      // in between those stretches, and its fore and aft reach and height are the side view's.
      { kind: 'block', id: 'pagoda1', half: [[58.9, 0], [58.9, 1.4], [60.6, 2.2], [62.2, 2.9], [63.9, 2.45], [65.3, 2.1], [67, 1.2], [67.6, 0.6], [67.6, 0]], z0: 43, z: 60, colour: 'upper', receives: true },
      { kind: 'block', id: 'pagoda2', half: [[60.55, 0], [60.7, 0.9], [61.2, 1.65], [62, 2.2], [62.9, 2.35], [63.8, 2.2], [64.6, 1.65], [65.3, 1.2], [67.2, 0.75], [67.2, 0]], z0: 60, z: 75, colour: 'upper', receives: true },
      { kind: 'tub', x: 65.35, y: 0.05, r: 0.65, z0: 75, z: 78 },
      { kind: 'block', id: 'pagoda3', half: [[60.7, 0], [60.9, 0.8], [61.5, 1.45], [62.6, 1.65], [63.7, 1.45], [64.6, 0.9], [65.3, 0.6], [65.3, 0]], z0: 75, z: 92, colour: 'upper', receives: true },
      { kind: 'block', id: 'pagoda4', half: [[60.6, 0], [60.6, 0.55], [61.6, 1.2], [63, 1.3], [64.4, 1.1], [65.5, 0.5], [65.5, 0]], z0: 92, z: 108, colour: 'upper', receives: true },
      { kind: 'block', id: 'pagoda5', half: [[61.3, 0], [61.4, 0.6], [62.2, 1], [63.6, 1], [64.6, 0.6], [64.8, 0]], z0: 108, z: 125, colour: 'upper', receives: true },
      { kind: 'block', rect: [63.2, 63.5, -1.4, 1.4], z0: 125, z: 128, colour: 'upperLight' },
      { kind: 'block', circle: [62.9, 0, 0.75], z0: 125, z: 135, colour: 'upperLight' },
    ],
  },
  // From a line drawing (FM 30-50's printing of ONI 201), which shows less than Nagato's shaded plan: no casemate
  // guns, no boats, and no tones to tell one level from the next. Outlines are the plan's lines; which level each
  // belongs to, and every height, is read from the sheet's side view against its scale.
  warspite: {
    name: 'Warspite',
    asOf: 'as in the manual of 1943, after her rebuilding of 1934 to 1937',
    planLengthFt: 639,
    plan: { src: '../../art/plans/warspite-fm-30-50.jpg', traced: 'warspite' },
    paint: {
      side: '#646a70',
      upper: '#767d83',
      deck: '#b09a72',
      steel: '#62676c',
      bag: '#d6cfba',
    },
    // Her outline in the plan, the bulges at the waterline: half her breadth at each station, the mean of the two
    // sides as scripts/tracePlan.ts traced them (by eye from 56 to 66, where a boom drawn over the side spoils it).
    hull: [
      [0, 0], [0.3, 0.55], [1, 0.79], [1.5, 1.07], [2, 1.34], [2.5, 1.5], [3, 1.63], [4, 2.13], [6, 3.05], [8, 3.81], [10, 4.38], [12, 4.99], [14, 5.55], [16, 5.99],
      [18, 6.31], [20, 6.54], [22, 6.75], [24, 6.92], [26, 7.06], [28, 7.22], [30, 7.39], [32, 7.44], [34, 7.56], [36, 7.64], [38, 7.7], [40, 7.75], [42, 7.81],
      [44, 7.83], [46, 7.84], [48, 7.85], [50, 7.83], [52, 7.75], [54, 7.67], [56, 7.6], [58, 7.5], [60, 7.4], [62, 7.25], [64, 7.1], [66, 6.9], [68, 6.76], [70, 6.54],
      [72, 6.3], [74, 6.01], [76, 5.72], [78, 5.34], [80, 5.05], [81, 4.88], [82, 4.76], [83, 4.79], [84, 4.76], [85, 4.79], [86, 4.62], [88, 4.28], [90, 3.86],
      [92, 3.42], [94, 2.77], [96, 2.09], [97, 1.66], [98, 1.19], [98.5, 0.96], [99, 0.71], [99.5, 0.45], [100, 0],
    ],
    // The top of the bulges.
    hullZ: 6,
    parts: [
      // The upper deck: the quarterdeck aft, and from 13 forward the plan's second line inboard of the bulge.
      {
        kind: 'deck',
        id: 'upper',
        surface: 'planking',
        z0: 6,
        z: 17,
        half: [
          [0.2, 0], [1, 0.74], [2, 1.29], [3, 1.58], [4, 2.08], [6, 3], [8, 3.76], [10, 4.33], [12, 4.94], [13, 5.15], [15, 5.5], [20, 6.2], [25, 6.62], [30, 6.72],
          [44, 6.72], [45.5, 7.45], [48, 7.6], [51.4, 7.35], [51.8, 6.95], [57, 6.8], [60, 6.55], [62, 6.35], [65, 6.15], [70, 5.85], [75, 5.5], [78, 5.2], [80, 4.9],
          [81, 4.7], [82, 4.71], [84, 4.71], [85, 4.74], [86, 4.57], [88, 4.23], [90, 3.81], [92, 3.37], [94, 2.72], [96, 2.04], [97, 1.61], [98, 1.14], [99, 0.66],
          [99.6, 0.3], [99.9, 0],
        ],
      },
      // The gun on the quarterdeck right aft.
      { kind: 'tub', x: 4.8, y: 0, r: 0.75, z0: 17, z: 19.5 },
      { kind: 'gun', x: 4.8, y: 0, r: 0.3, dir: 180, length: 0.8, z: 24 },
      // The forecastle deck. It ends aft in a point either side of the third turret's barbette; from 62 forward its
      // edge is cut back from the ship's side along the six-inch battery, which the sheet calls recesses and the
      // plan draws without its guns.
      {
        kind: 'deck',
        id: 'forecastle',
        surface: 'planking',
        z0: 17,
        z: 24,
        half: [
          [24.6, 0], [24.6, 1.6], [26, 2.6], [33.3, 6.72], [44, 6.72], [45.5, 7.45], [48, 7.6], [51.4, 7.35], [51.8, 6.95], [57, 6.8], [60, 6.55], [61.8, 6.35],
          [62.6, 6], [64.5, 5.9], [65.6, 5.6], [66.6, 5.1], [67.2, 4.78], [80, 4.65], [81, 4.62], [82, 4.71], [84, 4.71], [85, 4.74], [86, 4.57], [88, 4.23],
          [90, 3.81], [92, 3.37], [94, 2.72], [96, 2.04], [97, 1.61], [98, 1.14], [99, 0.66], [99.6, 0.3], [99.9, 0],
        ],
      },
      // The breakwater, and the capstans and cable holders as the plan dots them.
      { kind: 'block', poly: [[80.6, 4.4], [83.8, 1.2], [84, 0.9], [84, 0], [83.8, 0], [83.75, 0.85], [83.6, 1.1], [80.45, 4.25]], z0: 24, z: 26.5, colour: 'upperLight', mirror: true },
      { kind: 'dots', on: 'forecastle', at: [[86.5, 1.7], [87.4, -1.05], [87.4, 0.85], [89.75, 0]], r: 0.36 },
      // The four light mounts in their tubs abreast the third turret, on the quarterdeck.
      { kind: 'tub', x: 27.8, y: 4.5, r: 0.8, z0: 17, z: 27, mirror: true },
      { kind: 'gun', x: 27.8, y: 4.5, r: 0.3, dir: 180, length: 0.7, z: 31, mirror: true },
      { kind: 'tub', x: 29.5, y: 3.75, r: 0.8, z0: 17, z: 27, mirror: true },
      { kind: 'gun', x: 29.5, y: 3.75, r: 0.3, dir: 180, length: 0.7, z: 31, mirror: true },
      // The main battery, each gun house from the plan's own outline of it, which it prints solid.
      { kind: 'turret', dir: 180, half: [[16.6, 1], [16.75, 1.39], [17, 1.74], [17.25, 1.99], [17.5, 2.18], [18, 2.39], [18.5, 2.57], [19, 2.57], [19.5, 2.45], [20, 2.27], [20.5, 2.16], [21, 2.11], [21.5, 2.06], [22, 1.86], [22.2, 1.1]], barbette: [19.8, 2.2], barrels: [-0.64, 0.64], muzzle: 11.4, z0: 17, barbetteZ: 21, z: 28, barrelZ: 25 },
      { kind: 'turret', dir: 180, half: [[24.1, 1], [24.25, 1.43], [24.5, 1.74], [24.75, 2], [25, 2.21], [25.5, 2.46], [26, 2.56], [26.5, 2.65], [27, 2.55], [27.5, 2.45], [28, 2.3], [28.5, 2.2], [29, 2.15], [29.5, 2], [29.75, 1.68], [30, 0.9]], barbette: [27.2, 2.25], barrels: [-0.64, 0.64], muzzle: 18.9, z0: 24, barbetteZ: 31, z: 38, barrelZ: 35 },
      { kind: 'turret', dir: 0, half: [[66.5, 1.3], [66.75, 1.82], [67, 1.94], [67.75, 2.1], [68.5, 2.2], [69.25, 2.33], [69.75, 2.5], [70.25, 2.47], [70.75, 2.38], [71.25, 2.18], [71.75, 1.79], [72, 1.54], [72.25, 1]], barbette: [69.3, 2.25], barrels: [-0.64, 0.64], muzzle: 77.7, z0: 24, barbetteZ: 40, z: 47, barrelZ: 43 },
      { kind: 'turret', dir: 0, half: [[74.1, 0.9], [74.25, 1.74], [74.5, 1.97], [75, 2.06], [75.5, 2.12], [76, 2.17], [76.5, 2.27], [77, 2.41], [77.5, 2.5], [78, 2.48], [78.5, 2.37], [79, 2.15], [79.5, 1.73], [79.75, 1.39], [80, 0.95]], barbette: [77, 2.25], barrels: [-0.64, 0.64], muzzle: 85.1, z0: 24, barbetteZ: 29, z: 36, barrelZ: 32 },
      // The light mounts on the roofs of the two higher turrets.
      { kind: 'tub', x: 27.12, y: 1.1, r: 0.92, z0: 38, z: 40.5, mirror: true },
      { kind: 'gun', x: 27.12, y: 1.1, r: 0.3, dir: 180, length: 0.7, z: 44, mirror: true },
      { kind: 'tub', x: 69.2, y: 1.1, r: 0.9, z0: 47, z: 49.5, mirror: true },
      { kind: 'gun', x: 69.2, y: 1.1, r: 0.3, dir: 0, length: 0.7, z: 53, mirror: true },
      // The after superstructure: a house widening forward to the mainmast, the director on its after end.
      { kind: 'block', half: [[30.5, 0], [30.5, 0.6], [30.9, 0.9], [31.9, 0.9], [32.1, 1.3], [35.2, 2.6], [35.2, 0]], z0: 24, z: 52, colour: 'upper', receives: true },
      { kind: 'block', circle: [31.15, 0, 0.7], z0: 52, z: 56, colour: 'upperLight' },
      { kind: 'block', rect: [34.1, 35, -0.6, 0.6], z0: 52, z: 57, colour: 'upperLight' },
      { kind: 'mast', x: 34.9, y: 0, legs: [], z: 133, platform: 0.3, platformZ: 76 },
      { kind: 'jib', from: [34.9, -1.4], to: [34.9, 1.4], z: 92, width: 0.1, light: true, casts: false },
      // The catapult, right across her on the deck abaft the hangars.
      { kind: 'block', rect: [38.95, 39.6, -7.1, 7.1], z0: 24, z: 26.5, colour: 'upperLight' },
      // The deck the anti-aircraft guns stand on, either side of the funnel, its edge running out round each of the
      // twin four-inch mounts; and on it the hangars, a door each side of the centre line facing aft.
      {
        kind: 'block',
        id: 'gunDeck',
        half: [
          [42, 0], [42, 2.45], [43.3, 3.05], [43.3, 4.8], [44.2, 6.05], [46.9, 6.15], [47.3, 6.45], [48.3, 6.65], [49.6, 6.55], [50.2, 6], [50.7, 5.4], [51.2, 5.6],
          [51.4, 5.9], [51.8, 6.1], [53.8, 5.95], [54.8, 5.5], [54.9, 4.95], [56.2, 5], [56.2, 3.45], [55.3, 3.4], [55.3, 0],
        ],
        z0: 24,
        z: 36,
        colour: 'upper',
        receives: true,
      },
      { kind: 'block', id: 'hangar', half: [[42, 0], [42, 2.45], [43.3, 3.05], [46.65, 3.05], [46.65, 0]], z0: 36, z: 50, colour: 'upper', receives: true },
      { kind: 'tub', x: 48.5, y: 4.85, r: 1.25, z0: 36, z: 39, mirror: true },
      { kind: 'mount', rect: [47.6, 49.4, 4.3, 5.45], dir: 90, barrels: [[48.2, 5.45], [48.8, 5.45]], length: 1, z: 44, mirror: true },
      { kind: 'tub', x: 52.8, y: 4.2, r: 1.2, z0: 36, z: 39, mirror: true },
      { kind: 'mount', rect: [51.9, 53.7, 3.7, 4.75], dir: 90, barrels: [[52.5, 4.75], [53.1, 4.75]], length: 1, z: 44, mirror: true },
      // The aircraft cranes, one each side: the post, and the jib lying aft over the catapult.
      { kind: 'block', circle: [44.5, 4.55, 0.6], z0: 36, z: 50, colour: 'upperLight', mirror: true },
      { kind: 'jib', from: [45.3, -4.5], to: [34.8, -3.85], z: 52, width: 0.4, light: true },
      { kind: 'jib', from: [45.3, 4.5], to: [34.8, 3.85], z: 52, width: 0.4, light: true },
      // The funnel on its casing, and the searchlight platform round its fore side.
      { kind: 'block', half: [[49.6, 0], [49.6, 1.6], [55.3, 1.6], [55.3, 0]], z0: 36, z: 46, colour: 'upper', receives: true },
      { kind: 'block', half: [[53.2, 0], [53.2, 1.45], [53.6, 1.55], [53.7, 2], [54.3, 2.4], [55, 2.35], [55.3, 1.9], [55.3, 0]], z0: 46, z: 58, colour: 'upperLight', receives: true },
      { kind: 'funnel', capsule: [50.35, 54.9, -1.12, 1.12], z: 82, grating: true, blackTop: true },
      // The deck round the bridge, running forward to a point at the second turret, with a light mount in a tub at
      // its after corner and another half way along.
      { kind: 'block', id: 'bridgeDeck', half: [[55.35, 0], [55.35, 3.4], [58.6, 3.5], [58.6, 4.9], [69.8, 2.55], [70, 0]], z0: 24, z: 32, colour: 'upper', receives: true },
      { kind: 'tub', x: 60.2, y: 3.6, r: 0.8, z0: 32, z: 35, mirror: true },
      { kind: 'gun', x: 60.2, y: 3.6, r: 0.3, dir: 0, length: 0.7, z: 39, mirror: true },
      { kind: 'tub', x: 65.05, y: 2.7, r: 0.75, z0: 32, z: 35, mirror: true },
      { kind: 'gun', x: 65.05, y: 2.7, r: 0.3, dir: 0, length: 0.7, z: 39, mirror: true },
      { kind: 'tub', x: 70.8, y: 3.6, r: 0.7, z0: 24, z: 27, mirror: true },
      { kind: 'gun', x: 70.8, y: 3.6, r: 0.3, dir: 0, length: 0.7, z: 31, mirror: true },
      // The tower bridge, tier on tier. The plan draws each tier's edge only where the one above leaves it showing;
      // how far each reaches fore and aft, and how high, is the side view's.
      { kind: 'block', id: 'tier1', half: [[55.4, 0], [55.4, 3.35], [58.6, 3.45], [61.5, 3.45], [66.4, 1.3], [66.4, 0]], z0: 32, z: 45, colour: 'upper', receives: true },
      { kind: 'block', circle: [58.9, 2.8, 0.5], z0: 45, z: 52, colour: 'upperLight', mirror: true },
      { kind: 'block', id: 'tower', half: [[57.1, 0], [57.1, 2.45], [59.3, 2.45], [60.8, 1.9], [63.5, 1.3], [66.3, 1.25], [66.3, 0]], z0: 45, z: 62, colour: 'upper', receives: true },
      { kind: 'block', rect: [55.3, 57.1, -1.2, 1.2], z0: 59, z: 62, colour: 'upperLight' },
      { kind: 'block', id: 'towerTop', half: [[59.4, 0], [59.4, 1.9], [60.8, 1.35], [61.3, 1.9], [62.2, 2.2], [63, 1.9], [63.5, 1.3], [66.3, 1.25], [66.3, 0]], z0: 62, z: 77, colour: 'upper', receives: true },
      { kind: 'block', id: 'bridge', half: [[59.6, 0], [59.6, 1.5], [60.8, 1.35], [63.5, 1.3], [64.5, 1], [64.5, 0]], z0: 77, z: 85, colour: 'upperLight', receives: true },
      { kind: 'block', rect: [60, 62, -0.75, 0.75], z0: 85, z: 88, colour: 'upper' },
      { kind: 'block', circle: [60.7, 0, 0.55], z0: 88, z: 97, colour: 'upperLight' },
      // The pole foremast abaft the tower with its struts, the platform at its head and the director on that.
      { kind: 'mast', x: 58.3, y: 0, legs: [[56.4, -0.6], [56.4, 0.6]], z: 148, platform: 0.95, platformZ: 108 },
      { kind: 'block', circle: [58.3, 0, 0.5], z0: 108, z: 121, colour: 'upperLight' },
    ],
  },
}
