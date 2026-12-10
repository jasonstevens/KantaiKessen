import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Unryu class (Unryu, Amagi, Katsuragi), from Katsuragi's plate in the US Naval Technical Mission to Japan's
 * report S-06-1, "Reports of Damage to Japanese Warships" (Plate II, 15 December 1945; a US government work, public
 * domain; `art/plans/README.md`): a line drawing of her flight deck from above and her starboard side, as the
 * mission surveyed her in 1945 from her Japanese plans, checked against Amagi's plate (Plate VI), which draws the
 * same outline, and ONI 222-J's sheet of June 1945. The plate is marked "not to scale", but its plan and side view
 * are one length and its flight deck's length (710 feet) and breadth (86 feet) are within 3 per cent of her record
 * (711 by 89), so it is fitted to her 745 feet 11 inches overall. Every outline and station here is measured off
 * its pixels, which `scripts/tracePlan.ts` fits to the record's hundred units (its centre line the row midway
 * between the flight deck's edges); heights from its side view, at 4.0 pixels to the foot above the waterline the
 * plate marks at her ends.
 *
 * The plate draws the flight deck and what stands out from it: the sponsons of her twin 12.7 cm mounts (three a
 * side), the tubs and galleries of her light guns, a searchlight, the island, the two funnels turned down over the
 * starboard side, the two lifts, the crane's well and the forecastle forward of the deck. It draws the tubs without
 * their guns: the 12.7 cm mounts are added from her record (`offPlan`), the 25 mm tubs are left empty as drawn.
 * Under the flight deck it draws nothing from above: her hull there is her recorded beam of 72 feet, tapered to the
 * stern and bow the plate draws beyond the deck, and the hangar's sides and the quarterdeck's height are from the
 * side view.
 */

/** A tub or sponson's platform, its top `z` feet up over its support. */
function platform(poly: Point[], z0: number, z: number): Part {
  return { kind: 'block', poly, z0, z, colour: 'steel', receives: true }
}

/** A twin 12.7 cm mount on its sponson, which the plate draws empty: her record's six, trained out over the side. */
function twin127(x: number, y: number): Part {
  const out = Math.sign(y)
  const edge = y + out * 0.5
  return {
    kind: 'mount',
    rect: [x - 0.6, x + 0.6, y - 0.5, y + 0.5],
    dir: out > 0 ? 90 : -90,
    barrels: [[x - 0.22, edge], [x + 0.22, edge]],
    length: 1.3,
    z: 36,
    offPlan: { plan: 'added', source: 'her record: six twin 12.7 cm Type 89 mounts, three a side, in the sponsons the plate draws empty' },
  }
}

/** Galleries along her sides just under the flight deck's edge: from x, to x, how far out (port negative). */
const GALLERIES: [number, number, number][] = [
  [7.95, 11.45, -6.3], [15.84, 20.5, -6.3], [24.06, 26.38, -6.3], [28.05, 28.7, -6.2], [40.0, 41.0, -6.4], [43.0, 44.4, -6.3],
  [47.6, 55.0, -6.25], [56.2, 58.0, -6.5], [66.2, 67.5, -6.35], [67.5, 69.5, -6.4],
  [7.99, 11.44, 6.3], [14.19, 20.34, 6.3], [24.09, 26.41, 6.3], [42.8, 47.4, 6.3],
]

/** The 25 mm tubs to port, drawn as trapezoids narrowing outboard: from x, to x at the deck's edge, how far out. */
const PORT_TUBS: [number, number, number][] = [
  [26.7, 28.1, -6.78], [28.7, 31.1, -7.4], [31.7, 34.0, -7.4], [34.5, 36.6, -7.4], [37.3, 39.3, -6.9], [41.1, 42.8, -6.9],
]

/** The round tubs to starboard, each in an octagonal sponson: the tub's centre x and radius, the sponson from x to x. */
const STARBOARD_TUBS: [number, number, number, number][] = [
  [29.7, 0.72, 28.66, 30.7], [32.57, 0.74, 31.54, 33.59], [38.42, 0.75, 37.38, 39.5], [41.83, 0.85, 40.7, 42.75],
]

export const unryu: ShipRecord = {
  name: 'Unryu class',
  asOf: "as the US Naval Technical Mission to Japan drew Katsuragi in 1945",
  planLengthFt: 746,
  // Her hull: the round stern and the fine bow the plate draws beyond the flight deck's ends, and between them her
  // beam of 72 feet, which the deck hides.
  hull: [[0, 0], [0.15, 0.7], [0.5, 1.2], [1.1, 1.6], [3, 2.9], [6, 3.9], [10, 4.5], [16, 4.84], [70, 4.84], [80, 4.4], [88, 3.5], [93, 2.8], [96.2, 2.4], [97, 1.8], [97.8, 1.3], [98.4, 1.05], [99, 0.84], [99.4, 0.5], [99.7, 0.25], [100, 0]],
  hullZ: 17,
  parts: [
    // The quarterdeck, 17 feet up at her stern (the side view), and the forecastle, 28 feet up at her bow.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 14, z: 17, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 17, z: 28.5, hull: { from: 93, to: 100, inset: 0.1 } },
    // Astern, under the flight deck's overhang, the low house the side view draws from her stern to the hangar's
    // after end (17 to 27 feet); then the hangars' sides up to the flight deck.
    { kind: 'block', half: [[1.4, 0], [1.4, 1.7], [3, 2.8], [6, 3.8], [10.6, 4.4], [10.6, 0]], z0: 17, z: 27, colour: 'upper' },
    { kind: 'block', half: [[10.6, 0], [10.6, 4.6], [16, 4.75], [70, 4.75], [80, 4.3], [88, 3.4], [93, 2.7], [96.2, 2.3], [96.2, 0]], z0: 17, z: 36, colour: 'upper' },
    // Forward of the flight deck, the platform over the forecastle, its forward corners cut off.
    platform([[96.17, -2.65], [97.55, -2.65], [97.82, -2.3], [97.82, 1.75], [97.55, 2.08], [96.17, 2.08]], 28.5, 33),
    // Galleries just under the flight deck's edges, at its height.
    ...GALLERIES.map(([x0, x1, y]): Part => platform([[x0, Math.sign(y) * 5.6], [x1, Math.sign(y) * 5.6], [x1, y], [x0, y]], 35, 39)),
    // Triangular outriggers at the flight deck's after corners.
    platform([[4.43, -5.6], [4.43, -8.35], [5.0, -8.35], [5.75, -5.6]], 37, 39.5),
    platform([[4.43, 5.6], [4.43, 8.35], [5.0, 8.35], [5.75, 5.6]], 37, 39.5),
    // The 25 mm tubs: trapezoids along the port side aft, round tubs in octagonal sponsons to starboard, a small round
    // one between them, and the pairs of small sponsons forward. Their tops are 34 feet up (the side view).
    ...PORT_TUBS.map(([x0, x1, y]): Part => platform([[x0, -5.6], [x1, -5.6], [x1 - 0.2, y], [x0 + 0.2, y]], 26, 34)),
    ...STARBOARD_TUBS.flatMap(([x, r, x0, x1]): Part[] => [
      platform([[x0, 5.6], [x1, 5.6], [x1, 7.0], [x1 - 0.4, 7.45], [x0 + 0.4, 7.45], [x0, 7.0]], 26, 33),
      { kind: 'tub', x, y: 6.65, r, z0: 33, z: 34 },
    ]),
    { kind: 'tub', x: 35.27, y: 6.65, r: 0.42, z0: 26, z: 34 },
    platform([[26.6, 5.6], [28.3, 5.6], [28.1, 6.49], [26.8, 6.49]], 26, 34),
    platform([[82.7, -4.6], [85.3, -4.6], [85.3, -5.2], [82.7, -5.2]], 30, 34),
    platform([[85.2, -4.5], [87.1, -4.5], [86.9, -5.15], [85.6, -5.15]], 30, 34),
    platform([[82.85, 4.2], [84.63, 4.2], [84.63, 4.7], [82.85, 4.7]], 30, 34),
    platform([[85.1, 4.2], [87.1, 4.2], [86.8, 4.75], [85.5, 4.75]], 30, 34),
    platform([[73.5, -5.3], [75.0, -5.85], [76.3, -5.1]], 34, 38),
    platform([[73.2, 5.05], [75.0, 5.45], [76.4, 4.8]], 34, 38),
    // To port abreast the funnels, a searchlight on its sponson; abreast the island, a long sponson of two tubs.
    platform([[44.4, -5.6], [44.9, -6.7], [44.7, -7.75], [45.8, -7.75], [46.0, -6.9], [46.4, -6.3], [47.2, -6.3], [47.2, -5.6]], 30, 36),
    { kind: 'searchlight', x: 45.25, y: -7.2, r: 0.5, z: 38 },
    platform([[58.5, -5.6], [58.6, -6.7], [59.2, -7.5], [60.2, -7.5], [60.9, -6.75], [61.7, -6.75], [62.35, -7.5], [63.4, -7.5], [64.0, -8.05], [64.8, -8.05], [65.5, -7.4], [65.9, -7.2], [65.9, -5.6]], 26, 34),
    // To starboard ahead of the funnels a large round tub, and outboard of the island a small one on a bracket.
    platform([[56.2, 7.2], [57.9, 7.2], [58.1, 8.35], [56.9, 8.35]], 24, 30),
    { kind: 'tub', x: 56.8, y: 6.65, r: 0.9, z0: 26, z: 34 },
    { kind: 'tub', x: 62.5, y: 8.1, r: 0.65, z0: 26, z: 34 },
    // The twin 12.7 cm sponsons: an octagon to port and a round one to starboard aft, and octagons a side forward;
    // their tops 32 feet up (the side view's largest sponsons).
    platform([[20.85, -5.6], [20.9, -6.8], [21.4, -7.45], [23.2, -7.45], [23.75, -6.8], [23.75, -5.6]], 22, 32),
    { kind: 'tub', x: 22.35, y: 5.95, r: 1.3, z0: 22, z: 32 },
    platform([[69.5, -5.6], [69.6, -6.8], [70.2, -7.3], [72.6, -7.3], [73.2, -6.8], [73.2, -5.45]], 22, 32),
    platform([[69.8, 4.97], [69.8, 6.0], [70.4, 6.58], [72.8, 6.58], [73.4, 6.0], [73.4, 5.1]], 22, 32),
    platform([[76.7, -5.2], [76.7, -6.1], [77.3, -6.6], [78.6, -6.6], [79.2, -6.1], [79.2, -4.95]], 22, 32),
    platform([[76.6, 4.4], [76.6, 5.6], [77.2, 6.2], [78.7, 6.2], [79.3, 5.6], [79.3, 4.4]], 22, 32),
    twin127(22.3, -6.45),
    twin127(22.35, 6.2),
    twin127(71.35, -6.45),
    twin127(71.6, 5.8),
    twin127(77.95, -5.9),
    twin127(77.95, 5.35),
    // Her two funnels, turned out and down over the starboard side, each leaning aft as it reaches outboard: from
    // the side view their casings stand from 15 to 35 feet.
    { kind: 'block', poly: [[47.35, 5.6], [50.5, 5.6], [49.75, 8.3], [46.85, 8.3]], z0: 15, z: 35, colour: 'steel', receives: true },
    { kind: 'block', poly: [[53.2, 5.6], [56.1, 5.6], [55.6, 8.3], [52.45, 8.3]], z0: 15, z: 35, colour: 'steel', receives: true },
    // The flight deck, 40 feet up: its after corners cut off, tapering forward of the island to its forward end.
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 36,
      z: 40,
      poly: [
        [1.14, -3.39], [3.93, -5.79], [69.0, -5.79], [71.4, -5.57], [73.05, -5.45], [76.4, -5.18], [79.8, -4.93], [83.1, -4.67], [86.5, -4.4], [89.8, -4.13], [93.2, -3.86], [96.17, -3.61],
        [96.17, 3.26], [93.2, 3.46], [89.8, 3.72], [86.5, 4.01], [83.1, 4.32], [79.8, 4.56], [74.7, 4.95], [64.0, 5.76], [3.93, 5.76], [1.14, 3.49],
      ],
    },
    // The after lift, set a little to starboard, and the forward one, its corners cut off in the plate.
    { kind: 'lift', on: 'flight', x: 23.12, y: 0.62, length: 6.1, width: 5.8 },
    { kind: 'lift', on: 'flight', x: 65.24, y: -0.19, length: 6.04, width: 5.87 },
    // The crane's well in the deck's starboard edge aft, where the side view draws the crane raised.
    { kind: 'hatch', on: 'flight', rect: [13.05, 19.97, 5.03, 5.3] },
    // The island, from its plan outline and the side view's levels: its base from abaft the island forward to the
    // annex (to 49 feet), the house over it (59), the bridge (66), its roof house (69) and the director (76), with
    // the mast stepped at its after end.
    { kind: 'block', poly: [[58.1, 5.6], [60.7, 5.6], [60.7, 5.12], [65.6, 5.12], [65.7, 5.75], [68.3, 5.75], [68.3, 7.0], [65.7, 7.0], [65.6, 7.35], [58.1, 7.3]], z0: 40, z: 44, colour: 'upper', receives: true },
    { kind: 'block', id: 'island', poly: [[58.3, 5.75], [60.7, 5.75], [60.9, 5.3], [65.3, 5.12], [65.6, 5.4], [65.7, 7.1], [65.3, 7.35], [61.0, 7.35], [60.7, 7.0], [58.3, 7.0]], z0: 44, z: 49, colour: 'upper', receives: true },
    { kind: 'block', rect: [65.7, 67.5, 5.85, 6.9], z0: 44, z: 47, colour: 'upper', receives: true },
    { kind: 'block', poly: [[60.9, 5.4], [65.6, 5.4], [65.6, 7.2], [61.2, 7.2], [60.9, 6.9]], z0: 49, z: 59, colour: 'upper', receives: true },
    { kind: 'block', rect: [61.9, 65.7, 5.55, 7.05], z0: 59, z: 66, colour: 'upper', receives: true },
    { kind: 'block', rect: [61.9, 63.3, 5.8, 6.9], z0: 66, z: 69, colour: 'upperLight' },
    { kind: 'block', rect: [61.6, 63.3, 5.9, 6.8], z0: 69, z: 76, colour: 'upperLight' },
    { kind: 'mast', x: 58.9, y: 6.4, legs: [], z: 88, platform: 0.3, platformZ: 76 },
    // Two of her folding wireless masts, raised to starboard as the side view draws them.
    { kind: 'mast', x: 27.3, y: 5.9, legs: [], z: 79, platform: 0.15, platformZ: 57 },
    { kind: 'mast', x: 40.3, y: 5.9, legs: [], z: 79, platform: 0.15, platformZ: 57 },
  ],
}
