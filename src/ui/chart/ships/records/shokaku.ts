import type { ShipRecord } from '../record.ts'

/**
 * Shokaku and Zuikaku, from the shaded plan in ONI 41-42 of October 1942 (`art/plans/README.md`), which the sheet
 * itself marks "based on incomplete information": it is what the US Navy knew of them then, not the ships as built.
 * It draws no lifts, one funnel where they had two, and makes them 826 feet long where they were 844. Outlines are
 * from the plan's own pixels by `scripts/tracePlan.ts`, with its faces (`art/plans/README.md`, "Writing a full
 * tracing"): each sponson's shape, the island's tiers, the mast, and the deck's painted line and ring; heights from
 * the sheet's side view against its scale, whose dotted lines fall at 45 to 120 feet by fifteens.
 * Where the record departs from the plan each part says so, with its source (`offPlan`), and what the plan draws
 * that the record leaves out is listed (`leftOut`): the second funnel and the three lifts are added, from a
 * photograph of her starboard side and her written record, and two light-gun tubs the plan draws where the after
 * funnel stood are left out.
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
    { kind: 'block', half: [[8, 0], [8, 5.3], [78, 5.4], [84, 4.7], [89, 4], [89, 0]], z0: 34, z: 46, colour: 'upper' },
    // Aft: a platform a side at the flight deck's edge, rounded outboard, and before each a sponson with two light
    // guns.
    { kind: 'block', poly: [[9.94, 5.6], [9.94, 6.46], [9.85, 6.93], [9.58, 7.32], [9.19, 7.59], [8.72, 7.68], [8.25, 7.59], [7.86, 7.32], [7.59, 6.93], [7.5, 6.46], [7.5, 5.6]], z0: 40, z: 46, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', oval: [12.7, 14.9, 5.8, 7.12], z0: 38, z: 42, colour: 'steel', receives: true, mirror: true },
    { kind: 'gun', x: 13.05, y: 6.6, r: 0.25, dir: 90, length: 0.6, z: 44, mirror: true },
    { kind: 'gun', x: 13.9, y: 6.6, r: 0.25, dir: 90, length: 0.6, z: 44, mirror: true },
    // The 5-inch twin mounts, two pairs a side aft and two forward, each on a sponson rounded at its corners whose
    // top is 35 feet up, over a bowl-shaped support. The plan trains them abeam, their barrels out over the side.
    { kind: 'block', oval: [18.08, 20.85, 5.7, 7.43], z0: 20, z: 35, colour: 'steel', receives: true, mirror: true },
    { kind: 'mount', rect: [18.43, 20.53, 6.15, 7], dir: 90, barrels: [[19.36, 7], [19.6, 7]], length: 0.8, z: 43, mirror: true },
    { kind: 'block', oval: [23.87, 26.64, 5.7, 7.43], z0: 20, z: 35, colour: 'steel', receives: true, mirror: true },
    { kind: 'mount', rect: [24.26, 26.36, 6.15, 7], dir: 90, barrels: [[25.19, 7], [25.43, 7]], length: 0.8, z: 43, mirror: true },
    { kind: 'block', oval: [53.76, 56.52, 5.7, 7.43], z0: 20, z: 35, colour: 'steel', receives: true, mirror: true },
    { kind: 'mount', rect: [54.12, 56.22, 6.15, 7], dir: 90, barrels: [[55.05, 7], [55.29, 7]], length: 0.8, z: 43, mirror: true },
    { kind: 'block', oval: [59.62, 62.27, 5.7, 7.43], z0: 20, z: 35, colour: 'steel', receives: true, mirror: true },
    { kind: 'mount', rect: [59.93, 62.03, 6.15, 7], dir: 90, barrels: [[60.86, 7], [61.1, 7]], length: 0.8, z: 43, mirror: true },
    // The light guns: each in a tub on a half-round sponson bulging from the deck's edge, its top 41 feet up on a
    // conical support; five a side along the middle, and three more to port where the funnels are to starboard, and
    // three a side forward. Each gun's barrel crosses its tub's middle, abeam, so the tracer finds the tub as two
    // round halves either side of it.
    { kind: 'block', circle: [30.07, 6, 0.8], z0: 24, z: 41, colour: 'steel', receives: true, mirror: true },
    { kind: 'gun', x: 30.07, y: 6.35, r: 0.3, dir: 90, length: 0.45, z: 44, mirror: true },
    { kind: 'block', circle: [33.0, 6, 0.8], z0: 24, z: 41, colour: 'steel', receives: true, mirror: true },
    { kind: 'gun', x: 33.0, y: 6.35, r: 0.3, dir: 90, length: 0.45, z: 44, mirror: true },
    { kind: 'block', circle: [35.89, 6, 0.8], z0: 24, z: 41, colour: 'steel', receives: true, mirror: true },
    { kind: 'gun', x: 35.89, y: 6.35, r: 0.3, dir: 90, length: 0.45, z: 44, mirror: true },
    { kind: 'block', circle: [38.79, 6, 0.8], z0: 24, z: 41, colour: 'steel', receives: true, mirror: true },
    { kind: 'gun', x: 38.79, y: 6.35, r: 0.3, dir: 90, length: 0.45, z: 44, mirror: true },
    { kind: 'block', circle: [41.68, 6, 0.8], z0: 24, z: 41, colour: 'steel', receives: true, mirror: true },
    { kind: 'gun', x: 41.68, y: 6.35, r: 0.3, dir: 90, length: 0.45, z: 44, mirror: true },
    { kind: 'block', circle: [44.57, -6, 0.8], z0: 24, z: 41, colour: 'steel', receives: true },
    { kind: 'gun', x: 44.57, y: -6.35, r: 0.3, dir: -90, length: 0.45, z: 44 },
    { kind: 'block', circle: [47.48, -6, 0.8], z0: 24, z: 41, colour: 'steel', receives: true },
    { kind: 'gun', x: 47.48, y: -6.35, r: 0.3, dir: -90, length: 0.45, z: 44 },
    { kind: 'block', circle: [50.3, -6, 0.8], z0: 24, z: 41, colour: 'steel', receives: true },
    { kind: 'gun', x: 50.3, y: -6.35, r: 0.3, dir: -90, length: 0.45, z: 44 },
    { kind: 'block', circle: [69.17, 5.97, 0.62], z0: 24, z: 41, colour: 'steel', receives: true, mirror: true },
    { kind: 'gun', x: 69.17, y: 6.25, r: 0.28, dir: 90, length: 0.5, z: 44, mirror: true },
    { kind: 'block', circle: [71.2, 5.97, 0.62], z0: 24, z: 41, colour: 'steel', receives: true, mirror: true },
    { kind: 'gun', x: 71.2, y: 6.25, r: 0.28, dir: 90, length: 0.5, z: 44, mirror: true },
    { kind: 'block', circle: [77.35, 5.97, 0.62], z0: 24, z: 41, colour: 'steel', receives: true, mirror: true },
    { kind: 'gun', x: 77.35, y: 6.25, r: 0.28, dir: 90, length: 0.5, z: 44, mirror: true },
    // Her two funnels, turned out and down over the starboard side abaft the island, so that from above it is
    // their rounded casings that show and not their mouths. The plan draws only the forward one, whose outline,
    // fuller aft, is the plan's; a photograph of her starboard side shows the after one close abaft it, the same
    // shape, its middle about 5.3 aft (measured against the island, which the photograph and the plan put alike).
    { kind: 'block', offPlan: { plan: 'added', what: 'After funnel', source: 'a photograph of her starboard side at anchor, which shows two funnels where the plan draws one' }, poly: [[44.54, 5.8], [44.54, 6.11], [44.4, 6.79], [44.59, 7.35], [45.1, 7.75], [45.89, 7.82], [46.62, 7.69], [47.07, 7.35], [47.36, 6.79], [47.64, 6.11], [47.64, 5.8]], z0: 30, z: 42, colour: 'steel', receives: true },
    { kind: 'block', poly: [[49.87, 5.8], [49.87, 6.11], [49.73, 6.79], [49.92, 7.35], [50.43, 7.75], [51.22, 7.82], [51.95, 7.69], [52.4, 7.35], [52.69, 6.79], [52.97, 6.11], [52.97, 5.8]], z0: 30, z: 42, colour: 'steel', receives: true },
    // The flight deck, which stops short of the bow.
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 46,
      z: 50,
      poly: [[0, -5.2], [7.5, -5.9], [77.2, -5.9], [77.9, -5.5], [79, -5], [94.3, -4.85], [94.3, 4.95], [79, 5.05], [77.9, 5.6], [77.2, 6.05], [7.5, 6.05], [0, 5.25]],
    },
    // What the plan paints on the deck: three lines along it, one across it abreast the mast, and a ring forward.
    // Not in it: her three lifts and the arrester wires.
    { kind: 'line', on: 'flight', points: [[58.55, -6], [58.55, 6.05]] },
    { kind: 'ring', on: 'flight', circle: [79.46, 0.03, 4.15] },
    { kind: 'stripes', on: 'flight', from: 0.5, to: 94, y: [-2.15, 0.05, 2.15] },
    { kind: 'lift', on: 'flight', offPlan: { plan: 'added', source: 'her written record, three lifts: the plan draws none; their places approximate' }, x: 22, y: 0, length: 5, width: 4.7 },
    { kind: 'lift', on: 'flight', offPlan: { plan: 'added', source: 'her written record, three lifts: the plan draws none; their places approximate' }, x: 47, y: 0, length: 5, width: 4.7 },
    { kind: 'lift', on: 'flight', offPlan: { plan: 'added', source: 'her written record, three lifts: the plan draws none; their places approximate' }, x: 72, y: 0, length: 5, width: 6.2 },
    { kind: 'wires', on: 'flight', offPlan: { plan: 'added', source: 'arrester gear, which recognition plans never draw: its span and number of wires approximate' }, from: 10, to: 40, count: 9, halfWidth: 4.6 },
    // The island, a tier to each step the side view shows, each at the stations the plan draws it: its base on the
    // flight deck, rounded at its corners; the wide platform over its after part, its edge the rounded outline the
    // plan draws round the director; forward of that, the tiers' tops as the light terraces the plan draws stepping
    // down towards the bow, with shaded fronts between; the bridge round the director; and the director on top, the
    // round face the plan draws.
    { kind: 'block', id: 'island', poly: [[60.0, 6.05], [60.0, 4.45], [60.03, 4.32], [60.1, 4.2], [60.22, 4.13], [60.35, 4.1], [67.35, 4.1], [67.48, 4.13], [67.6, 4.2], [67.67, 4.32], [67.7, 4.45], [67.7, 6.05]], z0: 50, z: 54, colour: 'upper', receives: true },
    { kind: 'block', poly: [[60.2, 6.0], [60.2, 4.5], [60.22, 4.39], [60.29, 4.29], [60.39, 4.22], [60.5, 4.2], [67.14, 4.2], [67.25, 4.22], [67.35, 4.29], [67.42, 4.39], [67.44, 4.5], [67.44, 6.0]], z0: 54, z: 57.2, colour: 'upperLight', receives: true },
    { kind: 'block', poly: [[60.3, 5.95], [60.3, 4.55], [60.32, 4.45], [60.37, 4.37], [60.45, 4.32], [60.55, 4.3], [66.75, 4.3], [66.85, 4.32], [66.93, 4.37], [66.98, 4.45], [67.0, 4.55], [67.0, 5.95]], z0: 57.2, z: 61, colour: 'upperLight', receives: true },
    { kind: 'block', poly: [[60.34, 5.9], [60.34, 4.6], [60.36, 4.52], [60.4, 4.46], [60.46, 4.42], [60.54, 4.4], [66.23, 4.4], [66.31, 4.42], [66.37, 4.46], [66.41, 4.52], [66.43, 4.6], [66.43, 5.9]], z0: 61, z: 63.5, colour: 'upperLight', receives: true },
    { kind: 'block', oval: [60.34, 64.98, 4.29, 5.97], z0: 63.5, z: 70, colour: 'upperLight', receives: true },
    { kind: 'block', oval: [62.0, 64.64, 4.53, 5.82], z0: 70, z: 75.6, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [62.73, 5.18, 0.46], z0: 75.6, z: 80.5, colour: 'upperLight' },
    { kind: 'block', circle: [62.73, 5.18, 0.2], z0: 80.5, z: 84, colour: 'upperLight' },
    // The tripod mast abaft it, its top over the end of the line painted across the deck, leaning aft.
    { kind: 'mast', x: 58.72, y: 5.15, legs: [[58.15, 5.15]], z: 95, platform: 0.3, platformZ: 70 },
  ],
  leftOut: [
    { what: 'a light-gun tub at the starboard deck edge', at: [43.77, 45.37, 5.2, 6.8], source: 'a photograph of her starboard side, which shows her after funnel there' },
    { what: 'a light-gun tub at the starboard deck edge', at: [46.68, 48.28, 5.2, 6.8], source: 'a photograph of her starboard side, which shows her after funnel there' },
  ],
}
