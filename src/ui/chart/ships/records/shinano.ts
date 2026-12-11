import type { Part, ShipRecord } from '../record.ts'

/**
 * Shinano, from the Imperial Navy's own general arrangement of her: "A.C.C. Shinano, General Arrangement (Top plan,
 * Profile, Sections), scale 1/200, sheet 1/4" (Navy Technical Department; public domain), as the US Naval Technical
 * Mission's captured plans were filmed and the National Diet Library holds them (CPD-1 reel R03, frame 62;
 * `art/plans/README.md`). Shinano as completed, November 1944.
 *
 * The sheet's top plan is a line drawing of the flight deck alone: its outline (30 m wide at its after end, 40 m
 * amidships, 22 m at its forward end, 256 m long, as the sheet's own dimensions say), the two lifts, the fifteen
 * arrester wires and three crash barricades, and the island's footprint on its sponson outboard of the starboard
 * edge, with the funnel canted out over the side. Every one of these is measured off its pixels at full size (the
 * levelled frame, 29.7 pixels to the metre), which `scripts/tracePlan.ts` fits to the record's hundred units, the
 * flight deck's length. Heights are from the sheet's inboard profile at the same scale, above the waterline at her
 * draught of 10.3 m over the keel the profile draws: the flight deck 47 feet up, the forecastle and quarterdeck 34,
 * and the island's tiers at 54, 61, 68 and 76 feet as the profile boxes them.
 *
 * The plan draws nothing under the flight deck and no guns: her hull below it is her recorded beam of 36.3 m with
 * her ends as the profile draws them beyond the flight deck (her length overall, 266 m), and the hangar's sides are
 * the hull's. The island is its footprint built up in the profile's tiers, read only roughly against the plan (the
 * profile draws it as a few boxes). Her twelve-centimetre and 25 mm mounts, on the sponsons the other sheets'
 * deck plans draw (frames 63-73), are not drawn.
 */

/** The island's tiers: its footprint to the first tier, the bridge block over its forward half, its top. */
const ISLAND: Part[] = [
  {
    kind: 'block',
    id: 'island',
    poly: [[40.99, 7.67], [40.99, 9.44], [44.77, 9.98], [44.81, 10.49], [55.04, 10.49], [55.56, 9.75], [57.96, 8.81], [58.44, 8.09], [58.18, 7.67]],
    z0: 40,
    z: 54,
    colour: 'upper',
    receives: true,
  },
  { kind: 'block', poly: [[50.2, 7.67], [55.3, 7.67], [55.56, 8.1], [55.56, 9.75], [55.04, 10.49], [50.2, 10.49]], z0: 54, z: 61, colour: 'upper', receives: true },
  { kind: 'block', poly: [[50.2, 7.8], [55.0, 7.8], [55.3, 8.2], [55.3, 9.7], [54.9, 10.3], [50.2, 10.3]], z0: 61, z: 68, colour: 'upper', receives: true },
  { kind: 'block', rect: [50.2, 54.5, 8.0, 10.0], z0: 68, z: 76, colour: 'upperLight' },
]

export const shinano: ShipRecord = {
  name: 'Shinano',
  asOf: 'as completed in November 1944, from her general arrangement',
  planLengthFt: 842,
  // Her hull: her beam of 36.3 m (7.07 units a side), her stern 1 m abaft the flight deck and her bow 9 m forward of
  // it as the profile draws them, rounded as a Yamato's.
  hull: [[-0.4, 0], [-0.3, 2.4], [0.5, 4.2], [3, 5.6], [8, 6.6], [15, 7.0], [25, 7.07], [62, 7.07], [70, 6.9], [80, 5.9], [88, 4.4], [94, 3.0], [98, 1.9], [101, 1.0], [103.3, 0]],
  hullZ: 34,
  parts: [
    // The forecastle and quarterdeck beyond the flight deck's ends, 34 feet up (the profile).
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 31, z: 34, hull: { from: -0.4, to: 103.3, inset: 0.1 } },
    // The hangar's sides, from the upper deck to the flight deck.
    { kind: 'block', half: [[0.5, 0], [0.5, 4.2], [3, 5.6], [8, 6.6], [15, 7.0], [25, 7.07], [62, 7.07], [70, 6.9], [80, 5.9], [88, 4.4], [94, 3.0], [99.5, 2.0], [99.5, 0]], z0: 34, z: 44, colour: 'upper' },
    // The flight deck, 47 feet up: its outline as the plan draws it, station by station, cut in to the island's
    // inboard side.
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 44,
      z: 47,
      poly: [
        [0.11, 5.63], [7.78, 6.45], [15.65, 7.3], [19.59, 7.74], [21.56, 7.93], [23.53, 7.97], [39.28, 7.9], [40.99, 7.9], [40.99, 7.67], [58.18, 7.67], [58.97, 7.92], [66.85, 7.99], [72.75, 7.43], [80.63, 6.51], [88.5, 5.57], [92.44, 5.13], [99.89, 4.29],
        [99.89, -4.35], [92.44, -5.12], [88.5, -5.5], [80.63, -6.31], [72.75, -7.15], [66.85, -7.78], [64.88, -7.84], [55.03, -7.9], [46.37, -7.85], [33.24, -7.75], [23.53, -7.69], [21.56, -7.64], [15.65, -7.25], [7.78, -6.66], [0.11, -6.1],
      ],
    },
    // The two lifts, octagons as the plan draws them: 13 by 13 m aft, 15 by 14 m forward.
    { kind: 'lift', on: 'flight', x: 8.8, y: -0.02, length: 5.07, width: 5.14, poly: [[6.27, -1.6], [7.2, -2.59], [10.5, -2.59], [11.34, -1.7], [11.34, 1.6], [10.5, 2.55], [7.2, 2.55], [6.27, 1.5]] },
    { kind: 'lift', on: 'flight', x: 78.2, y: 0, length: 5.8, width: 5.52, poly: [[75.3, -2.0], [76.0, -2.76], [80.4, -2.76], [81.1, -2.0], [81.1, 2.0], [80.4, 2.76], [76.0, 2.76], [75.3, 2.0]] },
    // The three crash barricades, two amidships and one ahead of the forward lift.
    { kind: 'line', on: 'flight', points: [[56.23, -6.4], [56.23, 6.4]] },
    { kind: 'line', on: 'flight', points: [[59.2, -6.4], [59.2, 6.4]] },
    { kind: 'line', on: 'flight', points: [[86.6, -4.9], [86.6, 4.9]] },
    // The fifteen arrester wires at the plan's stations: No. 15 to No. 4 abaft the island, No. 3 to No. 1 forward.
    { kind: 'wires', on: 'flight', from: 11.47, to: 74.59, count: 15, halfWidth: 6.3, at: [11.47, 14.43, 17.63, 20.58, 23.6, 26.97, 31.19, 34.55, 37.87, 41.62, 44.9, 48.65, 64.65, 69.72, 74.59] },
    // The island on its sponson outboard of the deck's edge, in the profile's tiers.
    ...ISLAND,
    // The funnel, canted out over the side from the island's after half: its casing from the island out to the
    // mouth the plan draws as the cylinder's outboard end.
    { kind: 'block', poly: [[46.08, 8.66], [50.2, 8.66], [50.2, 11.0], [46.08, 11.0]], z0: 54, z: 68, colour: 'steel', receives: true },
    { kind: 'funnel', oval: [46.08, 50.2, 10.49, 11.66], z: 70 },
  ],
}
