import type { ShipRecord } from '../record.ts'

/**
 * Saratoga as rebuilt at Bremerton from February to May 1942 after she was torpedoed: her 8-inch turrets gone and
 * four twin 5-inch/38 mounts in their places, single 5-inch/38s in her galleries, a bulge on her starboard side, her
 * funnel cut down and a pole mast for her tripod. A first tracing, put together (`art/plans/README.md`, her row):
 * no plan of her after the rebuild is in the public domain online (Commons holds three sheets of her 1944 booklet
 * of general plans, none of them her flight deck), so this is not traced from a plan of her own.
 *
 * - Her hull, flight deck, galleries and lifts, which the rebuild left as they were, are Lexington's record
 *   (`lexington.ts`, from FM 30-50 of October 1941), rescaled from Lexington's 888 feet to Saratoga's 909.5 (her
 *   flight deck was lengthened 16 feet aft in 1941), the bow end of the flight deck kept where it was.
 * - Where her island, funnel, mast, twin mounts and crane stand along her, and every height, are read off the Bureau
 *   of Ships' camouflage drawing of her, Measure 32 Design 11A of 25 January 1944 (Wikimedia Commons, public
 *   domain): its starboard and port side views, ruled in feet from the bow, about 2.085 pixels to a foot, from the
 *   waterline it draws. Its camouflage patches are paint, not structure: only outlines are read from it.
 * - Their breadths are not on that drawing, and are Lexington's where she had the same part, or estimated; each such
 *   part is `offPlan` and says which.
 *
 * Left out: the light guns. Her nine quadruple 1.1-inch mounts and 32 Oerlikons of May 1942 stood in places no
 * drawing found shows, and the 40 mm mounts the 1944 drawing draws were added after mid-1942 (from January 1944);
 * the SK radar on its funnel and the 1944 directors likewise.
 */
const fromLexington = "breadth from Lexington's plan (FM 30-50, October 1941), where she was built the same; stations and height from the camouflage drawing of January 1944"
const estimated = 'the camouflage drawing of January 1944 gives its station and height; its breadth is estimated, no plan of her after 1942 being found'

export const saratogaRebuilt: ShipRecord = {
  name: 'USS Saratoga (CV-3)',
  asOf: 'as rebuilt at Bremerton, May 1942',
  planLengthFt: 909.5,
  // Lexington's hull, rescaled: its stern ends 16 feet short of the lengthened flight deck.
  hull: [[2.46, 0], [2.66, 1.95], [3.44, 2.49], [4.41, 3.08], [5.39, 3.66], [6.37, 4.3], [7.34, 4.64], [9.3, 5.08], [11.25, 5.32], [14.18, 5.42], [61.04, 5.42], [80.57, 5.37], [84.48, 4.98], [86.43, 4.74], [88.38, 4.44], [90.33, 4.05], [92.29, 3.47], [94.24, 2.73], [96.19, 1.9], [98.14, 0.98], [99.32, 0.29], [99.71, 0]],
  hullZ: 48.6,
  parts: [
    // Her starboard bulge, 7 feet 2 inches deep, at the waterline.
    {
      kind: 'block',
      id: 'bulge',
      offPlan: { plan: 'added', source: 'her written record: a bulge 7 feet 2 inches deep on her starboard side, added at Bremerton in 1942 (Wikipedia, "USS Saratoga (CV-3)"); its length along her is estimated', what: 'starboard bulge' },
      poly: [[14, 5.42], [20, 6.2], [82, 6.2], [86, 5.2], [86, 4.9], [14, 5.3]],
      z0: 0,
      z: 4,
      colour: 'steel',
    },
    // The four gun galleries, a deck below the flight deck, now with two single 5-inch/38s each.
    { kind: 'block', id: 'galleryAftPort', poly: [[21.79, -5.37], [29.02, -5.37], [27.65, -4.1], [22.48, -4.1], [21.79, -4.64]], z0: 42.6, z: 46.6, colour: 'deck', receives: true },
    { kind: 'block', id: 'galleryAftStarboard', poly: [[21.79, 4.74], [22.28, 4.44], [27.65, 4.44], [28.82, 5.47], [21.79, 5.47]], z0: 42.6, z: 46.6, colour: 'deck', receives: true },
    { kind: 'block', id: 'galleryForwardPort', poly: [[74.32, -5.37], [75.01, -5.76], [83.3, -5.76], [83.89, -5.37], [82.52, -4.2], [76.08, -4.2]], z0: 42.6, z: 46.6, colour: 'deck', receives: true },
    { kind: 'block', id: 'galleryForwardStarboard', poly: [[74.52, 5.47], [76.18, 4.34], [82.52, 4.34], [84.09, 5.47], [83.11, 5.76], [75.3, 5.76]], z0: 42.6, z: 46.6, colour: 'deck', receives: true },
    { kind: 'gun', offPlan: { plan: 'added', source: 'her written record: eight single 5-inch/38s for her twelve 5-inch/25s in 1942, two to a gallery; their places in the galleries estimated' }, x: 23.4, y: -4.98, dir: 180, length: 1.75, z: 54.6 },
    { kind: 'gun', offPlan: { plan: 'added', source: 'her written record: eight single 5-inch/38s for her twelve 5-inch/25s in 1942, two to a gallery; their places in the galleries estimated' }, x: 26.4, y: -4.98, dir: 180, length: 1.75, z: 54.6 },
    { kind: 'gun', offPlan: { plan: 'added', source: 'her written record: eight single 5-inch/38s for her twelve 5-inch/25s in 1942, two to a gallery; their places in the galleries estimated' }, x: 23.4, y: 5.03, dir: 180, length: 1.75, z: 54.6 },
    { kind: 'gun', offPlan: { plan: 'added', source: 'her written record: eight single 5-inch/38s for her twelve 5-inch/25s in 1942, two to a gallery; their places in the galleries estimated' }, x: 26.4, y: 5.03, dir: 180, length: 1.75, z: 54.6 },
    { kind: 'gun', offPlan: { plan: 'added', source: 'her written record: eight single 5-inch/38s for her twelve 5-inch/25s in 1942, two to a gallery; their places in the galleries estimated' }, x: 77.6, y: -5.17, dir: 0, length: 1.75, z: 54.6 },
    { kind: 'gun', offPlan: { plan: 'added', source: 'her written record: eight single 5-inch/38s for her twelve 5-inch/25s in 1942, two to a gallery; their places in the galleries estimated' }, x: 80.6, y: -5.17, dir: 0, length: 1.75, z: 54.6 },
    { kind: 'gun', offPlan: { plan: 'added', source: 'her written record: eight single 5-inch/38s for her twelve 5-inch/25s in 1942, two to a gallery; their places in the galleries estimated' }, x: 77.6, y: 5.22, dir: 0, length: 1.75, z: 54.6 },
    { kind: 'gun', offPlan: { plan: 'added', source: 'her written record: eight single 5-inch/38s for her twelve 5-inch/25s in 1942, two to a gallery; their places in the galleries estimated' }, x: 80.6, y: 5.22, dir: 0, length: 1.75, z: 54.6 },
    // The flight deck, Lexington's lengthened 16 feet aft at her stern's breadth; 55.6 feet above the water in the
    // camouflage drawing. Forward of the forward galleries it is the bow piece below.
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 48.6,
      z: 55.6,
      poly: [
        [0, -4.1], [5.59, -4.1], [5.59, -4.64], [21.99, -4.64], [22.48, -4.1], [27.65, -4.1], [29.02, -5.37], [74.32, -5.37], [76.08, -4.2], [82.52, -4.2], [83.89, -5.37], [86.43, -5.27],
        [86.43, 5.37], [84.09, 5.47], [82.52, 4.34], [76.18, 4.34], [74.52, 5.52], [28.82, 5.52], [27.65, 4.44], [22.28, 4.44], [21.99, 4.74], [5.68, 4.74], [5.68, 4.34], [0, 4.34],
      ],
    },
    // The bow end of the flight deck as widened in 1941, nearly square where Lexington's tapered.
    {
      kind: 'deck',
      id: 'flightBow',
      surface: 'flight',
      offPlan: { plan: 'differs', source: 'her written record: the flight deck widened at the bow in 1941 (Wikipedia, "USS Saratoga (CV-3)"); its outline estimated from photographs of her', drawn: "Lexington's plan draws it tapering to a narrow end", what: 'widened bow of the flight deck' },
      z0: 48.6,
      z: 55.6,
      poly: [[86.43, -5.27], [94, -5.1], [97.5, -4.6], [99.4, -3.6], [100, -2.6], [100, 2.9], [99.4, 3.9], [97.5, 4.9], [94, 5.3], [86.43, 5.37]],
    },
    // Lexington's two lifts.
    { kind: 'lift', on: 'flight', x: 46.45, y: -0.24, length: 3.61, width: 4.39 },
    { kind: 'lift', on: 'flight', x: 63.68, y: -0.29, length: 3.91, width: 4.3 },
    // Not in any plan: arrester wires and the deck's painted lines.
    { kind: 'stripes', on: 'flight', offPlan: { plan: 'added', source: 'the painted lines of US carriers of the time, which plans leave off' }, from: 3, to: 86.4, y: [-3.12, 0, 3.12] },
    { kind: 'stripes', on: 'flightBow', offPlan: { plan: 'added', source: 'the painted lines of US carriers of the time, which plans leave off' }, from: 86.4, to: 98.5, y: [-3.12, 0, 3.12] },
    { kind: 'wires', on: 'flight', offPlan: { plan: 'added', source: 'arrester gear, which recognition plans never draw: its span and number of wires approximate' }, from: 10.27, to: 31.75, count: 8, halfWidth: 4 },
    // Along the starboard side, stern to bow: twin 5-inch/38 mounts No. 8 and No. 6 (6 firing over 8) where the
    // after 8-inch turrets were, the after platform, the funnel, the island and mast, mounts No. 4 and No. 2 (4
    // firing over 2) where the forward turrets were, and the aircraft crane.
    { kind: 'mount', offPlan: { plan: 'added', source: estimated, what: 'twin 5-inch/38 mount No. 8' }, rect: [37.8, 40, 3.7, 5.1], dir: 180, barrels: [[37.8, 4.15], [37.8, 4.65]], length: 1.75, z: 67 },
    { kind: 'block', offPlan: { plan: 'added', source: estimated, what: 'foundation of mount No. 6' }, circle: [41.2, 4.4, 0.75], z0: 55.6, z: 66, colour: 'upper' },
    { kind: 'mount', offPlan: { plan: 'added', source: estimated, what: 'twin 5-inch/38 mount No. 6' }, rect: [40.1, 42.3, 3.7, 5.1], dir: 180, barrels: [[40.1, 4.15], [40.1, 4.65]], length: 1.75, z: 76.7 },
    { kind: 'block', id: 'platformAft', offPlan: { plan: 'added', source: estimated, what: 'house abaft the funnel' }, rect: [43.5, 45.4, 3.3, 5.3], z0: 55.6, z: 85.4, colour: 'upper', receives: true },
    { kind: 'funnel', offPlan: { plan: 'differs', source: fromLexington, drawn: "Lexington's plan draws it 20 feet taller, before it was cut down, and shorter fore and aft", what: 'funnel, cut down in 1942' }, capsule: [45.2, 57.2, 3.51, 5.03], z: 149.6, uptakes: 4 },
    { kind: 'block', id: 'islandLow', offPlan: { plan: 'added', source: fromLexington, what: 'island, its lower levels' }, rect: [57.4, 66.4, 2.6, 5.95], z0: 55.6, z: 85.4, colour: 'upper', receives: true },
    { kind: 'block', id: 'islandFlag', offPlan: { plan: 'added', source: fromLexington, what: 'island, the level abaft the bridge' }, rect: [57.4, 61.2, 3.1, 5.6], z0: 85.4, z: 92.6, colour: 'upperLight', receives: true },
    { kind: 'block', id: 'bridge', offPlan: { plan: 'added', source: fromLexington, what: 'bridge' }, poly: [[61.2, 2.6], [65.2, 2.6], [65.7, 3.2], [65.7, 5.4], [65.2, 5.95], [61.2, 5.95]], z0: 85.4, z: 104.6, colour: 'upper', receives: true },
    { kind: 'block', offPlan: { plan: 'added', source: estimated, what: 'director on the bridge' }, circle: [62.7, 4.3, 0.45], z0: 104.6, z: 116.5, colour: 'upperLight' },
    { kind: 'mast', offPlan: { plan: 'differs', source: estimated, drawn: "Lexington's plan draws her tripod, replaced by this pole mast in 1942" }, x: 60.7, y: 4.3, legs: [], z: 160, platform: 0.4, platformZ: 134 },
    { kind: 'block', offPlan: { plan: 'added', source: estimated, what: 'foundation of mount No. 4' }, circle: [68, 4.4, 0.75], z0: 55.6, z: 66, colour: 'upper' },
    { kind: 'mount', offPlan: { plan: 'added', source: estimated, what: 'twin 5-inch/38 mount No. 4' }, rect: [66.9, 69.1, 3.7, 5.1], dir: 0, barrels: [[69.1, 4.15], [69.1, 4.65]], length: 1.75, z: 76.7 },
    { kind: 'mount', offPlan: { plan: 'added', source: estimated, what: 'twin 5-inch/38 mount No. 2' }, rect: [70.6, 72.8, 3.7, 5.1], dir: 0, barrels: [[72.8, 4.15], [72.8, 4.65]], length: 1.75, z: 64.7 },
    { kind: 'jib', offPlan: { plan: 'added', source: estimated, what: 'aircraft crane' }, from: [75.4, 5.1], to: [78.5, 4.9], z: 74 },
  ],
}
