import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Fuso and Yamashiro as of October 1944, from Alexpl's drawing of Fuso on Wikimedia Commons ("Fuso1944.png", its
 * copy without the watermark, CC BY-SA 3.0; `art/plans/README.md`): a plan and side view in shaded colour with every
 * edge drawn in black, at 15.4 pixels to the metre. `scripts/tracePlan.ts` fits the record's hundred units to the
 * plan (level, her centre line row 305.5), and the outlines and stations here are measured off its pixels: the hull
 * to the red of her bulges, the decks to the edges of their planking, the turrets from the first turret's outline
 * set on each by its blast bags, the casemates, mounts and searchlights at their centres. Heights are from its side
 * view, at 4.69 pixels to the foot (the drawing's scale of 213 metres). The pagoda's tiers hide one another from
 * above: their fore and aft reach and heights are the side view's, their breadths stepped in between the plan's
 * widest level and its compass platform. Its decks are the drawing's three finishes: planking (pale tan), linoleum
 * (brown, ruled along her: the quarterdeck and the compass platform) and steel (grey). Small deck fittings and the
 * rigging are left out (`leftOut`).
 */

/** The first turret's gun house, from its blast bags at 0: x aft (-) and forward, y out from her centre line. */
const HOUSE: Point[] = [[-5.01, 0], [-4.97, 1.2], [-4.85, 1.55], [-4.62, 1.7], [-2.12, 2.04], [-0.34, 1.62], [0.5, 0.78], [0.58, 0]]

/** A twin 14-inch turret laid as the first is, its blast bags at `bag`, trained ahead (0) or astern (180). */
function turret(bag: number, dir: 0 | 180, z0: number, barbetteZ: number, z: number, barrelZ: number): Part {
  const s = dir === 0 ? 1 : -1
  const half = HOUSE.map(([dx, y]): Point => [Math.round((bag + s * dx) * 100) / 100, y])
  if (s < 0) half.reverse()
  return { kind: 'turret', dir, half, barbette: [Math.round((bag - s * 1.92) * 100) / 100, 2.25], barrels: [-0.46, 0.46], muzzle: Math.round((bag + s * 4.58) * 100) / 100, z0, barbetteZ, z, barrelZ }
}

/** A triple 25 mm mount as the drawing draws one: a dark body, its three barrels trained `dir`, its middle at x, y. */
function triple(x: number, y: number, dir: 0 | 90 | -90 | 180, z: number): Part {
  const out = dir === 90 || dir === 0 ? 1 : -1
  if (dir === 90 || dir === -90) {
    const edge = y + out * 0.3
    return { kind: 'mount', rect: [x - 0.45, x + 0.45, y - 0.3, y + 0.3], dir, barrels: [[x - 0.18, edge], [x, edge], [x + 0.18, edge]], length: 0.6, z }
  }
  const edge = x + out * 0.3
  return { kind: 'mount', rect: [x - 0.3, x + 0.3, y - 0.45, y + 0.45], dir, barrels: [[edge, y - 0.18], [edge, y], [edge, y + 0.18]], length: 0.6, z }
}

/** The same mount and its twin on the port side. */
function triples(x: number, y: number, dir: 0 | 90 | 180, z: number): Part[] {
  return [triple(x, y, dir, z), triple(x, -y, dir === 90 ? -90 : dir, z)]
}

export const fuso: ShipRecord = {
  name: 'Fuso class',
  asOf: 'October 1944',
  planLengthFt: 696,
  // Her outline at its widest: the red of her bulges, which run from 16 to 78 per cent of her length; at her ends,
  // her side.
  hull: [
    [0, 0], [0.2, 0.57], [0.5, 0.78], [1, 1.09], [1.5, 1.27], [2, 1.48], [3, 1.85], [4, 2.19], [5, 2.49], [6, 2.77], [8, 3.26], [10, 3.78], [12, 4.21], [14, 4.58],
    [16, 4.94], [18, 5.43], [20, 5.83], [22, 6.08], [24, 6.35], [26, 6.57], [28, 6.75], [30, 6.93], [32, 7.09], [34, 7.24], [36, 7.36], [38, 7.42], [40, 7.45],
    [55, 7.45], [58, 7.36], [60, 7.24], [62, 7.12], [64, 6.96], [66, 6.75], [68, 6.5], [70, 6.23], [72, 5.92], [74, 5.46], [76, 5.04], [78, 4.61], [80, 4.36],
    [82, 4.12], [84, 3.9], [86, 3.87], [88, 3.72], [90, 3.38], [92, 2.89], [94, 2.43], [95, 2.16], [96, 1.94], [97, 1.48], [98, 1.06], [99, 0.63], [99.5, 0.38],
    [100, 0],
  ],
  hullZ: 10,
  parts: [
    // The quarterdeck astern, out to her side: linoleum, which the drawing colours brown and rules fore and aft, not
    // planked.
    {
      kind: 'deck',
      id: 'quarterdeck',
      surface: 'linoleum',
      z0: 10,
      z: 12,
      half: [[0.05, 0], [0.3, 0.63], [1, 0.9], [2, 1.45], [4, 2.16], [6, 2.74], [8, 3.23], [10, 3.75], [12, 4.18], [13.4, 4.4], [13.4, 0]],
    },
    // The planked upper deck from there to the forecastle's break, its edge inboard of the bulges.
    {
      kind: 'deck',
      id: 'upper',
      surface: 'planking',
      z0: 10,
      z: 12,
      half: [
        [13.4, 0], [13.4, 4.4], [14, 4.55], [16, 4.91], [18, 5.19], [20, 5.4], [22, 5.62], [24, 5.77], [26, 5.89], [28, 6.05], [30, 6.17], [32, 6.26], [34, 6.35],
        [36, 6.44], [38, 6.54], [38.5, 6.5], [38.5, 0],
      ],
    },
    // The forecastle deck, a deck up: from a break slanting out from the fifth turret's barbette, stepping out at the
    // casemates to the ship's side, and in again forward of the second turret to the narrow bow.
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'planking',
      z0: 12,
      z: 20,
      half: [
        [24.9, 0], [24.9, 2.35], [28, 4.15], [28.3, 4.27], [31.5, 4.27], [31.9, 5.34], [37.3, 5.34], [38.2, 6.26], [56, 6.26], [57.5, 6.0], [63.3, 5.75], [64.2, 5.2],
        [65.2, 5.5], [68.6, 5.4], [69.6, 4.88], [70.4, 4.45], [74, 4.45], [76, 4.03], [78, 3.78], [86, 3.75], [88, 3.44], [90, 3.26], [92, 2.77], [94, 2.31],
        [96, 1.85], [97, 1.45], [98, 1], [99, 0.55], [99.7, 0.14], [100, 0],
      ],
    },
    // The cables from the capstans to the hawse pipes.
    { kind: 'chain', on: 'forecastle', points: [[84.5, -1.55], [95.6, -1.55]] },
    { kind: 'chain', on: 'forecastle', points: [[84.5, 1.55], [95.6, 1.55]] },
    { kind: 'dots', on: 'forecastle', at: [[84.5, -1.47], [84.5, 1.47]], r: 0.35 },
    // Astern: the catapult lying across the starboard quarter on its turntable, and a long boom lying along the port
    // side over the deck's edge.
    { kind: 'block', circle: [6.95, 1.95, 0.6], z0: 12, z: 13.5, colour: 'steel' },
    { kind: 'block', poly: [[3.65, 0.8], [13.1, 3.25], [13.0, 3.86], [3.65, 1.26]], z0: 13, z: 17, colour: 'steel', receives: true },
    { kind: 'jib', from: [5.1, -4.8], to: [15.2, -5.05], z: 13, width: 0.6 },
    { kind: 'block', circle: [2.27, 0, 0.6], z0: 12, z: 14, colour: 'upper' },
    { kind: 'block', circle: [10.37, -2.65, 0.6], z0: 12, z: 15, colour: 'upper' },
    // The six twin 14-inch turrets: two astern trained aft, two amidships either side of the funnel, two forward.
    turret(16.33, 180, 12, 15.4, 24.3, 19),
    turret(22.21, 180, 12, 20.5, 32.1, 28.3),
    turret(36.75, 180, 20, 31.9, 39.5, 36),
    turret(54.22, 0, 20, 23.6, 35.4, 27.9),
    turret(72.4, 0, 20, 35.7, 43.6, 39.6),
    turret(78.62, 0, 20, 22, 33.4, 29.3),
    // The narrow houses across the rear of the turrets amidships.
    { kind: 'block', rect: [40.7, 41.6, -2.25, 2.25], z0: 20, z: 34, colour: 'upper' },
    { kind: 'block', rect: [49.35, 50.2, -2.25, 2.25], z0: 20, z: 34, colour: 'upper' },
    // The 6-inch guns in their casemates, seven a side: four firing aft, three ahead.
    { kind: 'casemate', x: 32.2, y: 4.75, dir: 160, length: 1.7, r: 0.45, z0: 13, z: 19, mirror: true },
    { kind: 'casemate', x: 38.4, y: 5.9, dir: 160, length: 1.9, r: 0.45, z0: 13, z: 19, mirror: true },
    { kind: 'casemate', x: 42.9, y: 6.5, dir: 161, length: 1.8, r: 0.45, z0: 13, z: 19, mirror: true },
    { kind: 'casemate', x: 50.9, y: 6.5, dir: 161, length: 1.7, r: 0.45, z0: 13, z: 19, mirror: true },
    { kind: 'casemate', x: 58.2, y: 6.3, dir: 20, length: 1.6, r: 0.45, z0: 14, z: 20, mirror: true },
    { kind: 'casemate', x: 64.3, y: 5.6, dir: 20, length: 1.8, r: 0.45, z0: 14, z: 20, mirror: true },
    { kind: 'casemate', x: 69.6, y: 4.7, dir: 8, length: 1.3, r: 0.45, z0: 15, z: 20, mirror: true },
    // The after superstructure: a deckhouse with the platform for the after twin 5-inch mounts over it, the tower
    // forward of them with its searchlight tubs, its top platforms, and the mainmast.
    { kind: 'block', rect: [26.5, 29.6, -2.42, 2.42], z0: 12, z: 20, colour: 'upper', receives: true },
    { kind: 'block', rect: [29.4, 32.2, -1.4, 1.4], z0: 20, z: 56, colour: 'upper', receives: true },
    { kind: 'block', rect: [26.6, 29.4, -2.4, 2.4], z0: 41, z: 44, colour: 'steel', receives: true },
    { kind: 'mount', rect: [26.8, 28.7, 1.0, 2.4], dir: 90, barrels: [[27.6, 2.4], [28.0, 2.4]], length: 1.15, z: 47, mirror: true },
    { kind: 'tub', x: 31.0, y: 2.15, r: 0.5, z0: 50, z: 53, mirror: true },
    { kind: 'block', half: [[29.3, 0], [29.6, 1.2], [31.3, 1.2], [32.3, 0.6], [32.3, 0]], z0: 56, z: 71, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 31.0, y: 0.95, r: 0.4, z: 73, mirror: true },
    { kind: 'mast', x: 30.3, y: 0, legs: [], z: 124, platform: 0.4, platformZ: 80 },
    // The funnel: its base, the platforms either side for triple 25 mm mounts, the searchlights on their towers round
    // it, and the funnel itself, its top black.
    { kind: 'block', rect: [42.2, 47.2, -1.72, 1.72], z0: 20, z: 33, colour: 'upper', receives: true },
    { kind: 'block', poly: [[42.2, 1.72], [42.2, 4.25], [43.4, 4.25], [45.7, 2.1], [45.7, 1.72]], z0: 20, z: 30, colour: 'steel', receives: true, mirror: true },
    ...triples(42.95, 3.4, 90, 32),
    { kind: 'funnel', oval: [43.0, 45.85, -1.0, 1.0], z: 78, grating: true, blackTop: true },
    { kind: 'searchlight', x: 42.8, y: 0.85, r: 0.42, z: 61, mirror: true },
    { kind: 'searchlight', x: 46.4, y: 0.85, r: 0.42, z: 61, mirror: true },
    { kind: 'searchlight', x: 47.9, y: 0.85, r: 0.42, z: 53, mirror: true },
    // The house between the funnel and the third turret, with a triple 25 mm mount each side.
    { kind: 'block', rect: [45.9, 47.6, -2.7, 2.7], z0: 20, z: 38, colour: 'upper', receives: true },
    ...triples(46.75, 1.95, 90, 40),
    // The boats swung out on davits either side abreast the funnel.
    { kind: 'block', oval: [45.3, 48.2, 7.5, 8.35], z0: 12, z: 16, colour: 'boat', mirror: true },
    // Triple 25 mm mounts in their shielded tubs on the forecastle deck, three a side.
    ...[[50.8, 4.82], [54.8, 5.12], [57.9, 4.62]].flatMap(([x, y]): Part[] => [
      { kind: 'tub', x: x!, y: y!, r: 0.8, z0: 20, z: 22, mirror: true },
      ...triples(x!, y!, 90, 24),
    ]),
    // Triple 25 mm mounts on the turrets' roofs, as the plan draws them.
    ...triples(25.4, 0.95, 180, 34),
    ...triples(50.9, 0.95, 0, 37),
    // Single 25 mm guns along the decks.
    ...[[21.65, 3.5, 15], [31.6, 3.9, 23], [33.63, 4.5, 23], [35.16, 4.5, 23], [36.69, 4.5, 23], [40.49, 5.65, 23], [42.53, 5.4, 23], [44.64, 5.7, 23], [66.13, 4.5, 23], [69.0, 4.4, 23], [66.58, 2.64, 23], [73.0, 2.4, 23]].map(
      ([x, y, z]): Part => ({ kind: 'gun', x: x!, y: y!, r: 0.18, dir: 90, length: 0.35, z: z!, mirror: true }),
    ),
    // The pagoda: its base on the forecastle deck, a house with a planked roof, the widest level with the forward twin 5-inch mounts on sponsons
    // either side, then its tiers to the compass platform and the rangefinder on top, and the foremast.
    { kind: 'block', id: 'pagodaBase', half: [[58.9, 0], [58.9, 2.4], [60.1, 2.4], [60.1, 4.2], [66.3, 4.2], [67.3, 3.2], [67.3, 0]], z0: 20, z: 31, colour: 'deck', receives: true },
    { kind: 'block', rect: [61.45, 64.1, 2.27, 4.6], z0: 31, z: 44, colour: 'steel', receives: true, mirror: true },
    { kind: 'mount', rect: [61.9, 63.6, 2.5, 4.0], dir: 90, barrels: [[62.5, 4.0], [62.85, 4.0]], length: 1.3, z: 48, mirror: true },
    { kind: 'block', half: [[61.1, 0], [61.1, 2.2], [65.1, 2.2], [65.1, 0]], z0: 31, z: 52, colour: 'upper', receives: true },
    { kind: 'block', half: [[59.7, 0], [59.7, 2.4], [65.1, 2.4], [65.1, 0]], z0: 52, z: 55, colour: 'steel', receives: true },
    { kind: 'block', half: [[59.9, 0], [59.9, 2.0], [64.8, 2.0], [64.8, 0]], z0: 55, z: 65.5, colour: 'upper', receives: true },
    { kind: 'block', half: [[58.6, 0], [58.6, 1.9], [64.4, 1.9], [64.4, 0]], z0: 65.5, z: 69, colour: 'steel', receives: true },
    { kind: 'block', half: [[59.9, 0], [59.9, 1.7], [64.4, 1.7], [64.4, 0]], z0: 69, z: 76, colour: 'upper', receives: true },
    { kind: 'block', half: [[60.6, 0], [60.6, 1.4], [64.0, 1.4], [64.0, 0]], z0: 76, z: 83, colour: 'upper', receives: true },
    { kind: 'block', half: [[59.9, 0], [59.9, 1.5], [64.1, 1.5], [64.1, 0]], z0: 83, z: 95, colour: 'upper', receives: true },
    { kind: 'block', half: [[60.4, 0], [60.4, 1.3], [64.6, 1.3], [64.6, 0]], z0: 95, z: 103, colour: 'upper', receives: true },
    // The compass platform on top, its deck linoleum: the drawing's dark brown between the fittings on its roof.
    { kind: 'deck', id: 'compassPlatform', surface: 'linoleum', half: [[60.46, 0], [60.46, 1.04], [64.44, 1.04], [64.44, 0]], z0: 103, z: 114 },
    { kind: 'block', circle: [63.0, 0, 0.65], z0: 114, z: 120, colour: 'upperLight' },
    { kind: 'mast', x: 61.9, y: 0, legs: [], z: 131, platform: 0.3, platformZ: 120 },
    // Forward of the pagoda, the platform over the second turret's rear with its searchlights and triple 25 mm mounts.
    { kind: 'block', rect: [65.2, 68.6, -2.25, 2.25], z0: 31, z: 53, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 66.8, y: 1.45, r: 0.45, z: 55, mirror: true },
    ...triples(68.1, 0.95, 0, 55),
  ],
  leftOut: [
    { what: "the small fittings on her decks: ventilators, bollards, skylights, lockers and the turrets' roof fittings", at: [0, 100, -7.5, 7.5], source: 'too small to draw at any scale the chart shows her' },
    { what: 'the rigging, flags and aerials', at: [0, 100, -7.5, 7.5], source: 'too fine to draw at any scale the chart shows her' },
  ],
}
