import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Emerald (E) class's Emerald, from the plan and side view on "Cruisers Emerald and Enterprise", page 100 of
 * FM 30-51, "Identification of British Naval Ships" (War Department, 29 December 1941; public domain;
 * `art/plans/README.md`): a solid black plan with her decks and fittings in white lines, about 1,610 pixels for her
 * 570 feet over all at the scan's 300 dots to the inch, enlarged threefold, and a hatched side view at the plan's
 * scale with no ruled heights, its waterline the foot of her hatched side. Her hull is the tracer's outline of the
 * plan, smoothed where white lines run out to her side. Her guns, funnels, catapult, deckhouses, bridge and the
 * fittings at her sides are read off the plan's pixels over a grid of hundredths of her length, as simple shapes;
 * the side view's parts are drawn about one and a half hundredths of her length forward of the plan's, so its
 * heights are matched to the plan's parts by what they are. A first tracing.
 *
 * The plan draws her seven 6-inch guns (A and B forward, B firing over A; one a side abreast the forward funnel;
 * Q in the catapult's well abaft the after funnel, X over Y aft), her three funnels with their gratings, the
 * catapult trained across her with its aircraft on it in the side view, single 4-inch guns at her sides by the
 * mainmast (the caption: "4-inch AA guns amidships should be shown in pairs", which is not followed, the date of
 * the pairing not being known here) and two round mountings on the centre line aft, taken as the 4-inch guns her data has on the centre line. The four long white fittings
 * at her sides, two a side abreast the catapult and the mainmast, are taken as her four quadruple torpedo mountings
 * (her data), though the plan does not say which they are. Enterprise, whose forward turret and bridge differ, is a
 * class of her own in the data and does not take this record.
 */

/** A 6-inch gun in its open shield, at the shield's middle, its barrel as long as drawn. */
function sixInch(x: number, y: number, dir: 0 | 180, length: number, z: number): Part {
  return { kind: 'gun', x, y, r: 0.85, dir, length, z, mirror: y !== 0 }
}

/** A single 4-inch gun on its round mounting, trained as drawn. */
function fourInch(x: number, y: number, dir: number, z0: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.85, z0, z: z0 + 3, mirror: y !== 0 },
    { kind: 'gun', x, y, r: 0.5, dir, length: 1.1, z: z0 + 7, mirror: y !== 0 },
  ]
}

// Her outline in the plan, the edge of her deck: half her breadth at each station, the mean of her two sides.
const hull: Point[] = [
  [0, 0], [0.5, 0.52], [3.5, 1.52], [6.75, 2.32], [9.5, 2.9], [12.5, 3.33], [16.75, 3.71], [19.25, 3.94], [22, 4.1],
  [24.25, 4.2], [27, 4.27], [30, 4.33], [32, 4.48], [35.75, 4.61], [38.25, 4.75], [41.5, 4.8], [48.5, 4.8],
  [53.25, 4.76], [56.5, 4.68], [60, 4.62], [64.75, 4.6], [67.5, 4.6], [70, 4.56], [73.25, 4.42], [76.5, 4.3],
  [79.75, 4.09], [82.5, 3.88], [85, 3.61], [87.5, 3.18], [91.75, 2.45], [95.25, 1.62], [98, 0.84], [99.75, 0.2],
  [100, 0],
]

export const emerald: ShipRecord = {
  name: 'Emerald (E) class',
  asOf: 'as in the manual of December 1941',
  planLengthFt: 570,
  hull,
  hullZ: 14,
  parts: [
    // The quarterdeck under all, and the forecastle deck from its break by Y gun, where the side view's hull steps
    // up, to the stem.
    { kind: 'deck', id: 'quarterdeck', surface: 'planking', z0: 13, z: 14, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 14, z: 21, half: [[8.6, 0], [8.6, 2.65], ...hull.filter(([x]) => x >= 9.5).map(([x, y]): Point => [x, Math.round((y - 0.1) * 100) / 100])] },
    // Aft: Y gun on the forecastle deck, the after superstructure with a 4-inch gun on it and X gun at its fore
    // end, and the second round mounting before X, all trained aft but that one.
    sixInch(10, 0, 180, 2.7, 26),
    { kind: 'deck', id: 'after-shelter', surface: 'steel', z0: 21, z: 27, half: [[12.3, 0], [12.3, 1.55], [15, 1.6], [15, 2.5], [21.4, 2.5], [21.4, 0]] },
    ...fourInch(14.6, 0, 180, 27),
    sixInch(20.7, 0, 180, 3, 33),
    ...fourInch(23.1, 0, 0, 21),
    // The catapult well: a deck at the catapult's height round Q gun, the catapult on its turntable trained across
    // her to starboard aft, and Q gun trained forward.
    { kind: 'deck', id: 'catapult-deck', surface: 'steel', z0: 21, z: 24, half: [[27.6, 0], [27.8, 1.8], [29.2, 2.9], [31, 3.3], [32.8, 2.8], [34.4, 1.6], [37.1, 1.6], [37.1, 0]] },
    { kind: 'block', circle: [28.6, -0.4, 1.1], z0: 24, z: 26, colour: 'steel' },
    { kind: 'block', poly: [[25.9, 2.2], [31.2, -3.45], [31.7, -3.0], [26.4, 2.65]], z0: 26, z: 29, colour: 'steel' },
    sixInch(31, 0, 0, 4, 30),
    // The after funnel, round with its grating, and the mainmast before it.
    { kind: 'funnel', circle: [35.95, 0, 1.3], z: 57 },
    { kind: 'mast', x: 39.3, y: 0, legs: [], z: 110, platform: 0.25, platformZ: 100 },
    // The four long fittings at her sides, taken as her quadruple torpedo mountings.
    { kind: 'block', rect: [21.6, 26, 3.2, 4.2], z0: 14, z: 18, colour: 'steel', mirror: true },
    { kind: 'block', rect: [37.6, 41.3, 3.4, 4.6], z0: 21, z: 25, colour: 'steel', mirror: true },
    // The round platform on the centre line before the mainmast, with its searchlight or director; the 4-inch
    // guns at her sides abreast it; and the rounded house with its two searchlights.
    { kind: 'block', circle: [42.6, 0, 1.3], z0: 21, z: 30, colour: 'upper' },
    { kind: 'searchlight', x: 42.6, y: 0, r: 0.6, z: 35 },
    ...fourInch(44.1, 3.6, 0, 21),
    { kind: 'block', capsule: [45.4, 50.4, -1.65, 1.65], z0: 21, z: 36, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 46.8, y: 0, r: 0.5, z: 41 },
    { kind: 'searchlight', x: 49, y: 0, r: 0.5, z: 41 },
    // The deckhouse along the centre line from there to the bridge, with the forward pair of funnels on it and the
    // house between them; the 6-inch guns a side abreast its after end, trained forward.
    { kind: 'block', half: [[50.4, 0], [50.4, 1.65], [65.4, 1.65], [66.4, 0.6], [66.4, 0]], z0: 21, z: 29, colour: 'upper', receives: true },
    sixInch(51.1, 3.6, 0, 3.2, 27),
    { kind: 'funnel', oval: [54.8, 58.1, -1.25, 1.25], z: 58 },
    { kind: 'block', rect: [58.9, 60.9, -1.15, 1.15], z0: 29, z: 33, colour: 'upper' },
    { kind: 'funnel', oval: [61.4, 65, -1.3, 1.3], z: 58 },
    // The tripod foremast, and the bridge built up in four levels to the tower and the director's top.
    { kind: 'mast', x: 67.4, y: 0, legs: [[65.5, -1.1], [65.5, 1.1]], z: 145, platform: 0.3, platformZ: 100 },
    { kind: 'block', id: 'bridge1', rect: [67.6, 74.6, -2.45, 2.45], z0: 21, z: 35, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', rect: [68.2, 74.6, -2.45, 2.45], z0: 35, z: 44, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', rect: [68.5, 74, -2.1, 2.1], z0: 44, z: 52, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge4', rect: [69, 72.5, -1.6, 1.6], z0: 52, z: 57, colour: 'upper', receives: true },
    { kind: 'block', rect: [68.4, 70.8, -0.9, 0.9], z0: 57, z: 78, colour: 'upper' },
    { kind: 'block', circle: [69.4, 0, 1.2], z0: 78, z: 90, colour: 'upperLight' },
    // B gun on its raised deck before the bridge, firing over A, and A gun on the forecastle.
    { kind: 'deck', id: 'b-gun-deck', surface: 'steel', z0: 21, z: 28, half: [[72.4, 0], [72.4, 2.55], [75, 2.55], [80.3, 1.85], [80.3, 0]] },
    sixInch(76.3, 0, 0, 3.1, 37),
    sixInch(82.4, 0, 0, 4.4, 30),
  ],
}
