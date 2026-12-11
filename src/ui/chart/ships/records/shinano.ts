import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Shinano, from the Imperial Navy's own general arrangement of her: "A.C.C. Shinano, General Arrangement (Top plan,
 * Profile, Sections), scale 1/200, sheet 1/4" (Navy Technical Department; public domain), as the US Naval Technical
 * Mission's captured plans were filmed and the National Diet Library holds them (CPD-1 reel R03, frame 62;
 * `art/plans/README.md`), with sheet 2/4 of the same set (frame 65: the hangar, flying and upper deck plans) and her
 * trials photograph of 11 November 1944 (Hiroshi Arakawa, Ishikawajima; public domain), her starboard side. Shinano
 * as completed, November 1944.
 *
 * The top plan is a line drawing of the flight deck alone: its outline (30 m wide at its after end, 40 m amidships,
 * 22 m at its forward end, 256 m long, as the sheet's own dimensions say), the two lifts, the fifteen arrester wires
 * and three crash barricades, and the island's footprint on its sponson outboard of the starboard edge, with the
 * funnel canted out over the side. Every one of these is measured off its pixels at full size (the levelled frame,
 * 29.7 pixels to the metre), which `scripts/tracePlan.ts` fits to the record's hundred units, the flight deck's length.
 *
 * Her hull is the outline of sheet 2/4's upper deck plan, measured station by station from outside in, laid on the
 * top plan by its ends: it is 7,620 pixels long against the flight deck's 7,601 at the same scale, and the photograph
 * shows her stem's head under the flight deck's forward end and her stern under its after end. Amidships that
 * outline is the upper deck's sponsons (boat stowage and galleys) out to the flight deck's width; her waterline there
 * is her recorded beam of 36.3 m, and the sponsons are the hangar's sides over it. The same sheet's hangar deck plan
 * draws a rocket gun flat a side at her bow, standing out beyond the flight deck's narrowing edge.
 *
 * Heights are from the sheet's inboard profile at the same scale, above the waterline at her draught of 10.3 m over
 * the keel the profile draws: the flight deck 47 feet up (the photograph, at 14.0 pixels to the metre along her
 * flight deck, gives 45 feet, she heeling towards the camera), the forecastle and quarterdeck 34. The profile boxes
 * the island in only roughly, and is drawn about 2.6 per cent longer than the top plan (its stem's head 200 pixels
 * forward of the top plan's forward end; registered here by her ends); the island's stations and heights above the
 * flight deck are therefore checked against the photograph, which agrees with the profile's tiers (+7, +14, +21 and
 * +29 feet) and gives the funnel's top, which the profile doesn't draw, 54 feet over the flight deck, and the mast.
 *
 * No sheet of the set draws her guns: the twelve-centimetre and 25 mm mounts stood on the gallery deck, which none
 * of the eight reels' Shinano frames plans, and the photograph is too dark along her side to place them, so they are
 * not drawn (her class's data records eight twin 12.7 cm and 35 triple 25 mm mounts). The rocket launchers on the
 * two flats are not drawn either: the plan names the flats and draws no launcher.
 */

/** The upper deck's outline (sheet 2/4) a side, stern to bow: the hangar's sides and sponsons over her hull. */
const UPPER: Point[] = [
  [0, 0], [0.26, 1.8], [3.5, 3.2], [6.8, 4.1], [10.1, 4.9], [13.4, 5.4], [16.7, 5.6], [19.9, 5.65], [23.2, 7.5], [39.6, 7.55], [42.9, 7.8], [56, 7.8], [59.3, 7.35], [62.6, 7.13],
  [65.9, 6.88], [69.2, 6.54], [72.4, 6.11], [75.7, 5.58], [79, 4.69], [82.3, 4.2], [85.6, 3.15], [88.9, 2.1], [92.1, 1.5], [95.4, 1.0], [98.7, 0.35], [100, 0],
]

/** The island's tiers, the photograph's stations and the profile's heights: its footprint to the first tier, then up. */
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
  { kind: 'block', poly: [[46.2, 7.67], [58.18, 7.67], [58.44, 8.09], [57.96, 8.81], [55.56, 9.75], [55.04, 10.3], [46.2, 10.3]], z0: 54, z: 61, colour: 'upper', receives: true },
  { kind: 'block', poly: [[46.2, 7.8], [57.6, 7.8], [57.6, 8.7], [55.3, 9.6], [54.9, 10.1], [46.2, 10.1]], z0: 61, z: 68, colour: 'upper', receives: true },
  // The house abaft the funnel and the bridge forward of it, to the photograph's 74 feet, and the navigating bridge
  // at the island's forward end, to 77.
  { kind: 'block', poly: [[46.2, 7.95], [55.2, 7.95], [55.2, 9.7], [46.2, 9.7]], z0: 68, z: 74, colour: 'upperLight' },
  { kind: 'block', rect: [55.2, 57.4, 7.95, 9.4], z0: 68, z: 77, colour: 'upperLight' },
  {
    kind: 'mast',
    x: 53.2,
    y: 8.8,
    legs: [],
    z: 120,
    platform: 0.3,
    platformZ: 88,
    offPlan: { plan: 'added', source: 'her trials photograph of 11 November 1944: the mast over the island, its top 73 feet above the flight deck; the general arrangement draws no mast' },
  },
]

/** Her folding wireless masts, raised along the starboard edge in the photograph. */
function wirelessMast(x: number): Part {
  return {
    kind: 'mast',
    x,
    y: 8.0,
    legs: [],
    z: 82,
    platform: 0.15,
    platformZ: 60,
    offPlan: { plan: 'added', source: 'her trials photograph of 11 November 1944: four wireless masts raised on the starboard edge, 35 feet above the flight deck; the general arrangement draws none' },
  }
}

export const shinano: ShipRecord = {
  name: 'Shinano',
  asOf: 'as completed in November 1944, from her general arrangement',
  planLengthFt: 842,
  // Her hull: the upper deck's outline at her ends, and between them her waterline beam of 36.3 m (7.07 units a side).
  hull: [
    [0, 0], [0.26, 1.8], [3.5, 3.2], [6.8, 4.1], [10.1, 4.9], [13.4, 5.4], [16.7, 5.6], [19.9, 5.65], [26, 7.07], [62.6, 7.07],
    [65.9, 6.88], [69.2, 6.54], [72.4, 6.11], [75.7, 5.58], [79, 4.69], [82.3, 4.2], [85.6, 3.15], [88.9, 2.1], [92.1, 1.5], [95.4, 1.0], [98.7, 0.35], [100, 0],
  ],
  hullZ: 34,
  parts: [
    // The forecastle and quarterdeck beyond the flight deck's overhang, 34 feet up (the profile).
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 31, z: 34, hull: { from: 0, to: 100, inset: 0.1 } },
    // The hangar's sides and the upper deck's sponsons, from the upper deck to the flight deck.
    { kind: 'block', half: [[1.5, 0], ...UPPER.slice(2, -3), [95.4, 0]], z0: 34, z: 44, colour: 'upper' },
    // The rocket gun flats a side at her bow (the hangar deck plan, sheet 2/4).
    { kind: 'block', poly: [[94.3, -3.7], [97.6, -3.7], [97.6, -4.6], [96.8, -5.4], [94.3, -5.4]], z0: 30, z: 34, colour: 'steel', receives: true },
    { kind: 'block', poly: [[94.3, 3.7], [97.6, 3.7], [97.6, 4.6], [96.8, 5.4], [94.3, 5.4]], z0: 30, z: 34, colour: 'steel', receives: true },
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
    // The island on its sponson outboard of the deck's edge.
    ...ISLAND,
    // The funnel, canted out over the side from the island's after half: its casing from the island out to the mouth
    // the plan draws as the cylinder's outboard end, its top 101 feet up (the photograph: 54 feet over the deck).
    { kind: 'block', poly: [[46.08, 8.66], [50.2, 8.66], [50.2, 11.0], [46.08, 11.0]], z0: 54, z: 98, colour: 'steel', receives: true },
    { kind: 'funnel', oval: [46.08, 50.2, 10.49, 11.66], z: 101 },
    wirelessMast(12.9),
    wirelessMast(27.5),
    wirelessMast(69.3),
    wirelessMast(81.9),
  ],
}
