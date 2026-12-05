import type { ShipRecord } from '../record.ts'

/**
 * Shokaku and Zuikaku, from the shaded plan in ONI 41-42 of October 1942 (`art/plans/README.md`), which the sheet
 * itself marks "based on incomplete information": it is what the US Navy knew of them then, not the ships as built.
 * It draws no lifts, one funnel where they had two, and makes them 826 feet long where they were 844. Outlines are
 * from the plan's own pixels by `scripts/tracePlan.ts`; heights from the sheet's side view against its scale.
 * `fromPlan: false` marks what is added from the written record: the three lifts and the second funnel, their
 * places approximate, and the arrester wires.
 */
export const shokaku: ShipRecord = {
  name: 'Shokaku class',
  asOf: 'as the manual of October 1942 drew her',
  planLengthFt: 826,
  // Her hull under the flight deck, which the plan shows only at the bow: the rest is her stated beam of 93 feet.
  hull: [[0, 0], [0.5, 2.5], [2, 4], [5, 5], [10, 5.5], [20, 5.63], [70, 5.63], [80, 5.2], [84, 4.9], [88, 4.4], [91, 3.9], [94.3, 3.35], [96, 2.8], [97, 2.4], [98, 1.85], [99, 1.1], [99.7, 0.4], [100, 0]],
  hullZ: 30,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 30, z: 34, hull: { from: 0.5, to: 100, inset: 0.1 } },
    // The hangars' sides, under the flight deck.
    { kind: 'block', half: [[8, 0], [8, 5.3], [78, 5.4], [84, 4.7], [89, 4], [89, 0]], z0: 34, z: 44, colour: 'upper' },
    // Aft: a round platform a side at the flight deck's edge, and a gun sponson before each.
    { kind: 'block', circle: [8.7, -6.5, 1.2], z0: 40, z: 46, colour: 'deck', receives: true },
    { kind: 'block', circle: [8.6, 6.8, 1.2], z0: 40, z: 46, colour: 'deck', receives: true },
    { kind: 'block', rect: [12.6, 14.9, -7, -5.9], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'block', rect: [12.6, 14.9, 6, 7.1], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 13.75, y: -6.5, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'gun', x: 13.75, y: 6.6, r: 0.28, dir: 180, length: 0.7, z: 45 },
    // The 5-inch twin mounts, four a side, each on a round sponson below the flight deck's edge.
    { kind: 'block', circle: [19.5, -6.7, 1.35], z0: 28, z: 34, colour: 'steel', receives: true },
    { kind: 'mount', rect: [18.9, 20.1, -7.25, -6.15], dir: 180, barrels: [[18.9, -6.95], [18.9, -6.45]], length: 1.1, z: 46 },
    { kind: 'block', circle: [19.5, 6.95, 1.35], z0: 28, z: 34, colour: 'steel', receives: true },
    { kind: 'mount', rect: [18.9, 20.1, 6.4, 7.5], dir: 180, barrels: [[18.9, 6.7], [18.9, 7.2]], length: 1.1, z: 46 },
    { kind: 'block', circle: [25.2, -6.7, 1.35], z0: 28, z: 34, colour: 'steel', receives: true },
    { kind: 'mount', rect: [24.6, 25.8, -7.25, -6.15], dir: 180, barrels: [[24.6, -6.95], [24.6, -6.45]], length: 1.1, z: 46 },
    { kind: 'block', circle: [25.2, 6.95, 1.35], z0: 28, z: 34, colour: 'steel', receives: true },
    { kind: 'mount', rect: [24.6, 25.8, 6.4, 7.5], dir: 180, barrels: [[24.6, 6.7], [24.6, 7.2]], length: 1.1, z: 46 },
    { kind: 'block', circle: [55.1, -6.7, 1.35], z0: 28, z: 34, colour: 'steel', receives: true },
    { kind: 'mount', rect: [54.5, 55.7, -7.25, -6.15], dir: 0, barrels: [[55.7, -6.95], [55.7, -6.45]], length: 1.1, z: 46 },
    { kind: 'block', circle: [55.1, 6.95, 1.35], z0: 28, z: 34, colour: 'steel', receives: true },
    { kind: 'mount', rect: [54.5, 55.7, 6.4, 7.5], dir: 0, barrels: [[55.7, 6.7], [55.7, 7.2]], length: 1.1, z: 46 },
    { kind: 'block', circle: [60.9, -6.7, 1.35], z0: 28, z: 34, colour: 'steel', receives: true },
    { kind: 'mount', rect: [60.3, 61.5, -7.25, -6.15], dir: 0, barrels: [[61.5, -6.95], [61.5, -6.45]], length: 1.1, z: 46 },
    { kind: 'block', circle: [60.9, 6.95, 1.35], z0: 28, z: 34, colour: 'steel', receives: true },
    { kind: 'mount', rect: [60.3, 61.5, 6.4, 7.5], dir: 0, barrels: [[61.5, 6.7], [61.5, 7.2]], length: 1.1, z: 46 },
    // The light guns' sponsons: eight to port and seven to starboard along the middle, and two more a side forward.
    { kind: 'block', circle: [29.9, -6.2, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 29.9, y: -6.45, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'block', circle: [32.9, -6.2, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 32.9, y: -6.45, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'block', circle: [35.8, -6.2, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 35.8, y: -6.45, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'block', circle: [38.8, -6.2, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 38.8, y: -6.45, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'block', circle: [41.6, -6.2, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 41.6, y: -6.45, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'block', circle: [44.6, -6.2, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 44.6, y: -6.45, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'block', circle: [47.4, -6.2, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 47.4, y: -6.45, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'block', circle: [50.3, -6.2, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 50.3, y: -6.45, r: 0.28, dir: 0, length: 0.7, z: 45 },
    { kind: 'block', circle: [30.3, 6.35, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 30.3, y: 6.6, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'block', circle: [33.0, 6.35, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 33.0, y: 6.6, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'block', circle: [35.8, 6.35, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 35.8, y: 6.6, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'block', circle: [38.8, 6.35, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 38.8, y: 6.6, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'block', circle: [41.7, 6.35, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 41.7, y: 6.6, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'block', circle: [44.6, 6.35, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 44.6, y: 6.6, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'block', circle: [47.4, 6.35, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 47.4, y: 6.6, r: 0.28, dir: 180, length: 0.7, z: 45 },
    { kind: 'block', circle: [69.2, -6.2, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 69.2, y: -6.45, r: 0.28, dir: 0, length: 0.7, z: 45 },
    { kind: 'block', circle: [71.2, -6.2, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 71.2, y: -6.45, r: 0.28, dir: 0, length: 0.7, z: 45 },
    { kind: 'block', circle: [69.2, 6.35, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 69.2, y: 6.6, r: 0.28, dir: 0, length: 0.7, z: 45 },
    { kind: 'block', circle: [71.2, 6.35, 0.85], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'gun', x: 71.2, y: 6.6, r: 0.28, dir: 0, length: 0.7, z: 45 },
    // The walkways outside the deck's edge forward.
    { kind: 'block', rect: [62, 68.5, -6.5, -5.9], z0: 40, z: 43, colour: 'steel' },
    { kind: 'block', rect: [72, 77.3, -6.2, -5.7], z0: 40, z: 43, colour: 'steel' },
    { kind: 'block', rect: [62, 68.3, 6, 6.6], z0: 40, z: 43, colour: 'steel' },
    { kind: 'block', rect: [72, 77.3, 5.95, 6.4], z0: 40, z: 43, colour: 'steel' },
    // The funnel the plan draws, turned out and down over the starboard side abaft the island; and the second she
    // had, which it doesn't.
    { kind: 'funnel', capsule: [49.6, 52.8, 6.2, 7.9], z: 42 },
    { kind: 'funnel', fromPlan: false, capsule: [45.8, 49, 6.2, 7.9], z: 42 },
    // The flight deck, which stops short of the bow.
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 44,
      z: 48,
      poly: [[0, -5.2], [7.5, -5.9], [77.2, -5.9], [77.9, -5.5], [79, -5], [94.3, -4.85], [94.3, 4.95], [79, 5.05], [77.9, 5.6], [77.2, 6.05], [7.5, 6.05], [0, 5.25]],
    },
    // The deck's three painted lines are the plan's. Not in it: her three lifts and the arrester wires.
    { kind: 'stripes', on: 'flight', from: 0.5, to: 94, y: [-2.15, 0.05, 2.15] },
    { kind: 'lift', on: 'flight', fromPlan: false, x: 22, y: 0, length: 5, width: 4.7 },
    { kind: 'lift', on: 'flight', fromPlan: false, x: 47, y: 0, length: 5, width: 4.7 },
    { kind: 'lift', on: 'flight', fromPlan: false, x: 72, y: 0, length: 5, width: 6.2 },
    { kind: 'wires', on: 'flight', fromPlan: false, from: 10, to: 40, count: 9, halfWidth: 4.6 },
    // The island, in tiers, with the director on it; the derrick abaft it and the mast.
    { kind: 'block', id: 'island', rect: [60.1, 67.8, 4.25, 5.95], z0: 48, z: 55, colour: 'upper', receives: true },
    { kind: 'block', rect: [61, 67, 4.45, 5.8], z0: 55, z: 62, colour: 'upper', receives: true },
    { kind: 'block', rect: [63.6, 66, 4.55, 5.7], z0: 62, z: 70, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [63.8, 65, 4.7, 5.6], z0: 70, z: 79, colour: 'upperLight' },
    { kind: 'block', circle: [63.1, 5.15, 0.5], z0: 62, z: 74, colour: 'upperLight' },
    { kind: 'jib', from: [59.6, 5.9], to: [58.3, 5], z: 54 },
    { kind: 'mast', x: 59.6, y: 5.3, legs: [], z: 95, platform: 0.3, platformZ: 75 },
  ],
}
