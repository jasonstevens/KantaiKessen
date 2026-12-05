import type { ShipRecord } from '../record.ts'

/**
 * Kongo, Hiei, Kirishima and Haruna after their second rebuilding, from the shaded plan in ONI 41-42 of November
 * 1942 (`art/plans/README.md`). Her hull is the plan's own outline by `scripts/tracePlan.ts`; her turrets,
 * funnels, casemates and the outlines of her decks and bridge are read off the plan over a grid of hundredths of
 * her length, and her heights off the sheet's side view. A first tracing, coarser than Nagato's: the pagoda's
 * tiers are simplified, and her light guns, boats and booms are left out.
 */
export const kongo: ShipRecord = {
  name: 'Kongo class',
  asOf: 'as in the manual of November 1942',
  planLengthFt: 704,
  hull: [[0, 0], [1, 0.6], [2, 1.1], [4, 1.9], [6, 2.6], [8, 3.2], [10, 3.7], [13, 4.3], [16, 4.85], [20, 5.4], [25, 6], [30, 6.5], [34, 6.8], [40, 6.95], [50, 7], [60, 6.95], [66, 6.7], [70, 6.2], [74, 5.5], [78, 4.6], [82, 3.8], [84, 3.5], [86, 3.3], [90, 3.3], [92, 2.9], [94, 2.3], [96, 1.6], [98, 0.8], [99.5, 0.2], [100, 0]],
  hullZ: 10,
  parts: [
    // The upper deck, open at the stern; and the deck above it, which runs from the bow to a point abaft the
    // third turret and on aft as a tongue carrying the aircraft.
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 10, z: 15, hull: { from: 0, to: 100, inset: 0.12 } },
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'planking',
      z0: 15,
      z: 22,
      half: [[21.5, 0], [21.5, 1.8], [31, 1.8], [31.6, 2.6], [35.5, 6.5], [40, 6.8], [50, 6.85], [60, 6.8], [66, 6.55], [70, 6.05], [74, 5.35], [78, 4.45], [82, 3.65], [84, 3.35], [86, 3.15], [90, 3.15], [92, 2.75], [94, 2.15], [96, 1.45], [98, 0.65], [99.5, 0.1], [99.9, 0]],
    },
    { kind: 'chain', on: 'forecastle', points: [[83, -1.45], [94.8, -1.5]] },
    { kind: 'chain', on: 'forecastle', points: [[83, 1.6], [94.8, 1.6]] },
    // The aircraft platform with its catapult, and the crane.
    { kind: 'block', id: 'aircraftDeck', poly: [[22.3, -0.9], [31.2, -0.9], [31.2, 1.2], [30.2, 1.8], [23.5, 1.8], [22.3, 1.2]], z0: 22, z: 25, colour: 'steel', receives: true },
    { kind: 'catapult', x0: 22.4, x1: 31.2, y: 0, width: 0.5, z: 28 },
    { kind: 'jib', from: [30.5, 2.9], to: [27.7, 0.3], z: 58 },
    // The main battery: two turrets aft, the third on the deck above the fourth; two forward, the second firing
    // over the first.
    { kind: 'turret', dir: 180, half: [[16.6, 1], [17, 1.5], [18, 1.9], [19.5, 2], [20.8, 1.6], [21.5, 0.8], [21.7, 0]], barbette: [19.2, 1.8], barrels: [-0.65, 0.65], muzzle: 11.7, z0: 15, barbetteZ: 20, z: 30, barrelZ: 25 },
    { kind: 'turret', dir: 180, half: [[35.9, 1], [36.3, 1.5], [37.2, 1.9], [38.5, 2], [39.6, 1.6], [40.2, 0.8], [40.4, 0]], barbette: [38.2, 1.8], barrels: [-0.65, 0.65], muzzle: 30.3, z0: 22, barbetteZ: 28, z: 38, barrelZ: 33 },
    { kind: 'turret', dir: 0, half: [[73.9, 0], [74.1, 0.8], [74.8, 1.6], [76, 2], [77.4, 1.9], [78.3, 1.5], [78.7, 1]], barbette: [76.4, 1.8], barrels: [-0.65, 0.65], muzzle: 83, z0: 22, barbetteZ: 24, z: 33, barrelZ: 28 },
    { kind: 'turret', dir: 0, half: [[67.2, 0], [67.4, 0.8], [68.1, 1.6], [69.2, 2], [70.7, 1.9], [71.6, 1.5], [72, 1]], barbette: [69.8, 1.8], barrels: [-0.65, 0.65], muzzle: 77.2, z0: 22, barbetteZ: 34, z: 46, barrelZ: 40 },
    // The shelter deck amidships, with the 6-inch guns in their casemates along its sides and one a side before
    // and abaft it.
    { kind: 'block', id: 'shelter', half: [[40.6, 0], [40.6, 2.4], [42, 5.6], [44, 6.4], [57, 6.4], [60, 6.2], [64, 5.6], [66.5, 3.8], [67, 2.4], [67, 0]], z0: 22, z: 30, colour: 'deck', receives: true },
    { kind: 'casemate', x: 35.2, y: 4.5, dir: 110, length: 1.6, r: 0.45, z0: 15, z: 22, mirror: true },
    { kind: 'casemate', x: 45, y: 6.15, dir: 100, length: 1.6, r: 0.45, z0: 23, z: 30, mirror: true },
    { kind: 'casemate', x: 51.2, y: 6.15, dir: 90, length: 1.6, r: 0.45, z0: 23, z: 30, mirror: true },
    { kind: 'casemate', x: 57.9, y: 6.15, dir: 80, length: 1.6, r: 0.45, z0: 23, z: 30, mirror: true },
    { kind: 'casemate', x: 64.3, y: 5.5, dir: 70, length: 1.6, r: 0.45, z0: 23, z: 30, mirror: true },
    { kind: 'casemate', x: 39.3, y: 6, dir: 110, length: 1.6, r: 0.45, z0: 15, z: 22, mirror: true },
    { kind: 'casemate', x: 70, y: 5.2, dir: 60, length: 1.6, r: 0.45, z0: 15, z: 22, mirror: true },
    // The after superstructure with its director, the two funnels with the mainmast between them, and the
    // platforms and searchlights round the forward funnel.
    { kind: 'block', id: 'afterTower', poly: [[39.9, -0.9], [43.7, -0.9], [43.7, 1.1], [39.9, 1.1]], z0: 30, z: 55, colour: 'upper', receives: true },
    { kind: 'tub', x: 41.4, y: 1.5, r: 0.45, z0: 40, z: 45, mirror: true },
    { kind: 'block', circle: [42, 0.1, 0.5], z0: 55, z: 67, colour: 'upperLight' },
    { kind: 'block', id: 'boatDeck', poly: [[44.5, -2.4], [47.5, -4], [50.5, -4], [51, -2.5], [51, 3.6], [48, 3.6], [45.5, 2.2]], z0: 30, z: 34, colour: 'steel', receives: true },
    { kind: 'funnel', capsule: [44.1, 47.3, -1, 1], z: 70, grating: true },
    { kind: 'block', circle: [47.8, 0, 0.9], z0: 34, z: 42, colour: 'upper' },
    { kind: 'mast', x: 47.7, y: 0, legs: [[46.2, -1.6], [46.2, 1.6]], z: 130, platform: 0.5, platformZ: 85 },
    { kind: 'block', id: 'funnelPlatform', rect: [51, 54.6, -1.8, 1.8], z0: 30, z: 40, colour: 'steel', receives: true },
    { kind: 'funnel', capsule: [51.2, 54.5, -1.1, 1.1], z: 71, grating: true },
    { kind: 'tub', x: 46.9, y: 2.2, r: 0.6, z0: 34, z: 38, mirror: true },
    { kind: 'gun', x: 46.9, y: 2.2, r: 0.3, dir: 150, length: 1, z: 42, mirror: true },
    { kind: 'tub', x: 52.4, y: 2.4, r: 0.6, z0: 30, z: 36, mirror: true },
    { kind: 'gun', x: 52.4, y: 2.4, r: 0.3, dir: 30, length: 1, z: 40, mirror: true },
    { kind: 'searchlight', x: 55.3, y: 1.1, r: 0.5, z: 52, mirror: true },
    { kind: 'searchlight', x: 56.5, y: 1.7, r: 0.45, z: 48, mirror: true },
    // The bridge tower, tier on tier, with its director and rangefinder at the top.
    { kind: 'block', id: 'tower1', half: [[57.6, 0], [57.6, 1.7], [59, 2.9], [62.5, 2.9], [64.9, 1.6], [67, 0.9], [67, 0]], z0: 30, z: 45, colour: 'upper', receives: true },
    { kind: 'block', id: 'tower2', half: [[58.5, 0], [58.5, 1.5], [59.5, 2.6], [62.3, 2.6], [64.6, 1.2], [64.6, 0]], z0: 45, z: 60, colour: 'upper', receives: true },
    { kind: 'block', id: 'tower3', half: [[59.4, 0], [59.4, 1.2], [60.3, 2.1], [62.6, 2], [64.2, 0.9], [64.2, 0]], z0: 60, z: 72, colour: 'upper', receives: true },
    { kind: 'block', id: 'tower4', half: [[60, 0], [60, 1], [63.8, 1], [64.4, 0.5], [64.4, 0]], z0: 72, z: 85, colour: 'upperLight', receives: true },
    { kind: 'block', id: 'tower5', half: [[60.4, 0], [60.4, 0.9], [63.3, 0.9], [63.3, 0]], z0: 85, z: 100, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [62.8, 0, 0.75], z0: 100, z: 113, colour: 'upperLight' },
    { kind: 'mast', x: 60.9, y: 0, legs: [], z: 135, platform: 0.45, platformZ: 122 },
  ],
}
