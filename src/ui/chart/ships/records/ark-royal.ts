import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Ark Royal as in 1941, from FM 30-51's plan and side view of "Aircraft carrier ARK ROYAL" (War Department,
 * December 1941, page 44, leaf 47 of the Internet Archive's scan; `art/plans/README.md`; public domain, a US
 * government work). The plan, a solid black plan with her fittings in white lines, about 1,410 pixels for her 800 feet
 * over all, is enlarged threefold; her flight deck and sponsons are the tracer's outline of it (`--edge`, the two sides
 * read apart), and the 4.5-inch mounts, pom-poms, machine guns, island and the platforms at her deck's edge are read
 * off it over a grid of hundredths of her length. The side view, a hatched drawing with no ruled heights printed about
 * 12 per cent larger than the plan, is brought to the plan's scale end to end (the point of her after round-down to
 * her bow) and gives the heights, corrected as below. A first tracing: the print is black and white
 * at under two pixels to the foot, so the flight deck shows nothing of its own (no lifts, wires or markings) and the
 * island only its outline and the bridge's forward point.
 *
 * What each mark is, is read from the written record. Wikipedia ("HMS Ark Royal (91)", after Rossiter and Friedman):
 * eight twin 4.5-inch, "four on each side of the hull", just below the flight deck, which the plan draws on the four
 * large sponsons a side, their barrels trained aft on the after two and forward on the forward two; six eight-barrelled
 * pom-poms "on the flight deck, in front of and behind the superstructure island", which are the two round sponsons to
 * port abreast the island and the four round outlines the plan draws on the deck to starboard, two abaft the island
 * and two before it; and eight quadruple 0.5-inch machine guns "on small projecting platforms to the front and rear of
 * the flight deck", which are the three small sponsons a side aft and the step in the deck's edge a side forward. The
 * side view draws wireless masts raised at her side over the platforms at 17 and 91 per cent.
 *
 * Her heights. The side view, scaled by her length, puts her flight deck 49 feet above the waterline, her mast 135 feet
 * and her funnel (before it was heightened) 93 feet: drawn too low for her length. Measured on the near-square broadside
 * photograph IWM A 4074 of 1941 (Wikimedia Commons, "The Royal Navy during the Second World War A4074.jpg"), against
 * her 800 feet end to end (1,501 pixels of the 2,327-pixel scan, 1.88 to the foot), her flight deck stands 58 feet above
 * the waterline amidships (54 aft, 62 forward, as the bow is nearer the camera), the top of her heightened funnel 115
 * feet and her masthead 152. Wikipedia gives 66 feet for the flight deck; the photograph, of her as she floated in
 * service, is followed. So every height read off the side view is multiplied by 58/49 (1.18), and the funnel and
 * masthead are the photograph's own; each corrected height is marked `HEIGHT` where it is set. Her lifts, which the plan does not draw, and the air warning radar her refit is given
 * (`src/data/ships/ark-royal.json`), are added and marked (`offPlan`).
 */

/** The side view's heights are multiplied by this, to the flight deck's 58 feet in the photograph IWM A 4074. */
const HEIGHT = 58 / 49
/** A height read off the side view, corrected (`HEIGHT`), to the nearest foot. */
const h = (feet: number): number => Math.round(feet * HEIGHT)

const FLIGHT_DECK_SOURCE = 'the plan draws no lifts: two of her three (Bishop and Chant, via Wikipedia, "HMS Ark Royal (91)") are seen as light rectangles on the flight deck in the photograph NH 79167 of about 1939 (Wikimedia Commons, "HMS Ark Royal h79167.jpg"), one before the island and one abreast its after end; their stations and sizes are estimated from it. The third is in no photograph found that could place it: NH 85716 and IWM A 4074 show the deck too flat or edge on, and IWM A 3782 and A 3759, taken along the deck from the island, show an outline on the deck abaft it but at no station that can be measured; it is not drawn'
const RADAR_SOURCE = 'her ship record (src/data/ships/ark-royal.json): the Type 281 air warning set judged for her refit of 1942, as the plan of 1941 draws none ("never receiving radar", Boyd); the aerial is drawn at the masthead, its size estimated'

/** A twin 4.5-inch mount on its sponson, its house at x, its barrels trained `dir` (0 forward, 180 aft). */
function fourPointFive(x: number, y: number, dir: 0 | 180): Part {
  const face = dir === 0 ? x + 0.7 : x - 0.7
  return { kind: 'mount', rect: [x - 0.7, x + 0.7, y - 0.75, y + 0.75], dir, barrels: [[face, y - 0.25], [face, y + 0.25]], length: 2.0, z: h(47), mirror: true }
}

/** The sponson a 4.5-inch mount stands on, out over her side: from x to x, its middle at `mid`, out to y. */
function gunSponson(x0: number, x1: number, mid: number, y: number): Part {
  const poly: Point[] = [[x0, 6.4], [x0 + 0.5, 7.7], [mid - 1.0, y], [mid + 1.0, y], [x1 - 0.5, 7.6], [x1, 6.4]]
  return { kind: 'block', poly, z0: h(40), z: h(44), colour: 'steel', receives: true, mirror: true }
}

/** An eight-barrelled pom-pom at its round outline, trained outboard. */
function pomPom(x: number, y: number, z0: number): Part[] {
  const s = Math.sign(y)
  const edge = y + s * 0.5
  return [
    { kind: 'tub', x, y, r: 0.85, z0, z: z0 + 4 },
    { kind: 'mount', rect: [x - 0.65, x + 0.65, y - 0.5, y + 0.5], dir: s * 90, barrels: [[x - 0.45, edge], [x - 0.15, edge], [x + 0.15, edge], [x + 0.45, edge]], length: 0.5, z: z0 + 6 },
  ]
}

/** A quadruple 0.5-inch machine gun on its small platform at the deck's edge, trained outboard. */
function machineGun(x: number, y: number): Part {
  const edge = y + Math.sign(y) * 0.25
  return { kind: 'mount', rect: [x - 0.3, x + 0.3, y - 0.25, y + 0.25], dir: Math.sign(y) * 90, barrels: [[x - 0.15, edge], [x - 0.05, edge], [x + 0.05, edge], [x + 0.15, edge]], length: 0.45, z: h(50), mirror: true }
}

// The flight deck's half breadth, the mean of her two sides in the plan between the sponsons: the narrow after
// round-down, the deck's edge stepping out at the machine-gun platforms aft, her full width from 16 per cent, and the
// bow's taper from 94.
const FLIGHT: Point[] = [
  [0, 0], [0, 4.85], [0.5, 4.9], [3, 5.1], [4.5, 5.25], [6, 5.4], [7.5, 5.6], [10, 5.85], [15, 5.7], [16, 6.55], [19, 6.65],
  [37, 6.65], [57, 6.7], [62, 6.45], [72, 6.55], [80, 6.5], [87, 6.4], [90, 6.4], [92, 6.2], [94, 6.1], [94.5, 5.6],
  [96.5, 5.25], [98, 4.75], [98.5, 4.4], [99, 3.5], [99.5, 2.2], [100, 0],
]

export const arkRoyal: ShipRecord = {
  name: 'Ark Royal',
  asOf: 'as in 1941, from FM 30-51 (drawn before her funnel was heightened)',
  planLengthFt: 800,
  // Her hull at the waterline, 730 feet of her 800 (the side view's waterline), under the overhangs of her flight deck
  // at both ends; her beam of 94¾ feet (FM 30-51's page; Wikipedia).
  hull: [[7, 0], [7.3, 2.5], [9, 4.2], [14, 5.4], [22, 5.92], [70, 5.92], [80, 5.5], [88, 4.4], [94, 2.6], [97, 1.0], [98.2, 0]],
  hullZ: h(26),
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: h(22), z: h(26), hull: { from: 7, to: 98.2, inset: 0.1 } },
    // The hangars' sides, plated up to the flight deck, and the galleries along her sides amidships under its edge,
    // where the plan draws her boats as white outlines (37.5 to 53.5 per cent, out to 7.5 a side).
    { kind: 'block', half: [[5, 0], [5, 4.8], [10, 5.6], [16, 6.4], [90, 6.3], [94, 5.9], [97, 4.6], [98.5, 3.2], [98.5, 0]], z0: h(26), z: h(46), colour: 'upper' },
    { kind: 'block', rect: [37.5, 53.5, 6.4, 7.5], z0: h(38), z: h(44), colour: 'steel', receives: true, mirror: true },
    // The sponsons of the eight twin 4.5-inch mounts, four a side, just under the flight deck, and the mounts on
    // them: the after two a side trained aft, the forward two forward, as the plan draws their barrels.
    gunSponson(19.5, 24, 21.75, 8.35),
    gunSponson(28.5, 33, 30.9, 8.45),
    gunSponson(73.5, 77.5, 75.3, 8.15),
    gunSponson(82.5, 86.5, 84.3, 8.15),
    fourPointFive(22.4, 7.45, 180),
    fourPointFive(31.4, 7.5, 180),
    fourPointFive(74.8, 7.3, 0),
    fourPointFive(83.8, 7.3, 0),
    // The small platforms at the deck's edge aft (8 to 14 per cent) and forward (92 to 94), with the quadruple
    // 0.5-inch machine guns the plan marks on them as white dots: three a side aft and one a side forward.
    { kind: 'block', poly: [[8, 5.6], [8.1, 6.8], [9.4, 6.8], [9.6, 5.8]], z0: h(44), z: h(48), colour: 'steel', receives: true, mirror: true },
    { kind: 'block', poly: [[10.8, 5.8], [11, 6.82], [13.8, 6.82], [14.3, 5.75]], z0: h(44), z: h(48), colour: 'steel', receives: true, mirror: true },
    machineGun(8.75, 6.3),
    machineGun(11.4, 6.35),
    machineGun(12.8, 6.35),
    { kind: 'block', rect: [92, 94.2, 5.6, 6.3], z0: h(44), z: h(48), colour: 'steel', receives: true, mirror: true },
    machineGun(93.1, 5.95),
    // The platforms for the wireless masts at her side, aft and forward, and the masts raised on them (85 feet in
    // the side view, before correction); a small platform to port at 66.5 per cent with nothing the plan draws on it.
    { kind: 'block', poly: [[16, 6.4], [16.5, 7.0], [18, 7.0], [18.6, 6.6]], z0: h(44), z: h(48), colour: 'steel', receives: true, mirror: true },
    { kind: 'block', poly: [[90, 6.3], [90.4, 7.05], [91.1, 7.05], [91.5, 6.4]], z0: h(44), z: h(48), colour: 'steel', receives: true, mirror: true },
    ...[17.3, 90.75].flatMap((x): Part[] => [
      { kind: 'mast', x, y: -6.75, legs: [], z: h(85), platform: 0.15, platformZ: h(80) },
      { kind: 'mast', x, y: 6.75, legs: [], z: h(85), platform: 0.15, platformZ: h(80) },
    ]),
    { kind: 'block', poly: [[65.8, -6.4], [66, -7.8], [67, -7.8], [67.4, -6.5]], z0: h(44), z: h(48), colour: 'steel', receives: true },
    // The two round sponsons to port abreast the island, each with an eight-barrelled pom-pom.
    { kind: 'block', poly: [[52.6, -6.6], [53.5, -7.95], [54.3, -8.22], [55.2, -8.22], [56, -7.8], [56.8, -6.7]], z0: h(44), z: h(48), colour: 'steel', receives: true },
    { kind: 'block', poly: [[57.5, -6.7], [58.5, -7.85], [59.4, -8.2], [60.1, -8.2], [60.8, -7.6], [61.6, -6.6]], z0: h(44), z: h(48), colour: 'steel', receives: true },
    ...pomPom(54.7, -7.25, h(47)),
    ...pomPom(59.7, -7.25, h(47)),
    // Starboard, the round sponson under the island's forward end, nothing the plan draws on it, and a small one
    // abaft it.
    { kind: 'block', poly: [[59.2, 6.5], [59.6, 7.9], [60.4, 8.03], [61.1, 7.6], [61.6, 6.9]], z0: h(44), z: h(48), colour: 'steel', receives: true },
    { kind: 'block', rect: [55, 56, 6.5, 7.0], z0: h(44), z: h(48), colour: 'steel', receives: true },
    // The flight deck, unarmoured (0.75-inch Ducol, Friedman), at 49 feet in the side view, 58 corrected.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: h(46), z: h(49), half: FLIGHT },
    { kind: 'lift', on: 'flight', x: 69.6, y: 0, length: 5.6, width: 3.1, offPlan: { plan: 'added', source: FLIGHT_DECK_SOURCE } },
    { kind: 'lift', on: 'flight', x: 51.4, y: 0, length: 5.6, width: 2.75, offPlan: { plan: 'added', source: FLIGHT_DECK_SOURCE } },
    // The four pom-poms the plan draws on the flight deck to starboard as round outlines, two abaft the island (the
    // second raised on the island's after end, 57 to 64 feet in the side view before correction) and two before it.
    ...pomPom(49.6, 5.25, h(49)),
    ...pomPom(53.9, 5.3, h(57)),
    ...pomPom(66.8, 5.2, h(49)),
    ...pomPom(72.0, 5.3, h(49)),
    // The island to starboard: its base on the deck's edge (55.2 to 63.2 per cent, inboard to 4.3), the bridge's
    // levels over its forward part with the forward point the plan draws, the funnel abaft them, and the mast. The
    // funnel's top (heightened after the sheet was drawn, its caption says) and the masthead are the photograph IWM
    // A 4074's, 115 and 152 feet; the sheet draws them at 93 and 135 (110 and 160 corrected).
    { kind: 'block', id: 'island', poly: [[55.2, 6.4], [55.2, 4.6], [55.8, 4.3], [60.2, 4.3], [61.8, 5.0], [63.2, 5.6], [63.2, 6.5]], z0: h(49), z: h(66), colour: 'upper', receives: true },
    { kind: 'block', poly: [[58.6, 6.9], [58.6, 4.4], [60.2, 4.4], [61.8, 5.0], [63.6, 5.7], [63.6, 7.0]], z0: h(66), z: h(75), colour: 'upperLight', receives: true },
    { kind: 'block', poly: [[59.0, 6.5], [59.0, 4.6], [60.2, 4.6], [61.4, 5.1], [62.6, 5.6], [62.6, 6.5]], z0: h(75), z: h(82), colour: 'upperLight', receives: true },
    { kind: 'funnel', oval: [55.8, 58.6, 4.6, 6.1], z: 115 },
    { kind: 'mast', x: 60.6, y: 5.4, legs: [[59.9, 5.0], [59.9, 5.8]], z: 152, platform: 0.35, platformZ: h(110) },
    { kind: 'jib', from: [60.6, 4.3], to: [60.6, 6.5], z: 148, width: 0.35, offPlan: { plan: 'added', source: RADAR_SOURCE, what: 'the radar aerial' } },
  ],
}
