import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Nagato and Mutsu, from Alexpl's drawing of Nagato as of mid-1944 on Wikimedia Commons ("Nagato1944.png", CC BY 3.0;
 * `art/plans/README.md`): a plan, side view and bow view in shaded colour with every edge drawn in black, 1,000 pixels
 * wide at 4.19 pixels to the metre, enlarged fourfold. `scripts/tracePlan.ts` fits the record's hundred units to the
 * plan (level, her centre line row 310 of the enlargement), and the outlines and stations here are measured off its
 * pixels: the hull and the decks' edges, the turrets from the first turret's outline set on each by its blast bags,
 * the casemates by their blast bags, the mounts, tubs, boats and searchlights at their centres. Heights are from its
 * side view, at 5.1 pixels to the foot (the drawing's scale of 225 metres). The pagoda's tiers hide one another from
 * above: their fore and aft reach and heights are the side view's, their breadths stepped in between the plan's
 * widest level and its compass platform. Mutsu, lost in June 1943, never had this rig; the class shares the record.
 */

/** The first turret's gun house, from its blast bags at 0: x aft (-) and forward, y out from her centre line. */
const HOUSE: Point[] = [[-5.46, 0], [-5.4, 1.2], [-5.0, 1.9], [-4.2, 2.4], [-2.0, 2.45], [-0.6, 2.0], [0.3, 1.2], [0.57, 0]]

/** A twin 16-inch turret laid as the first is, its blast bags at `bag`, trained ahead (0) or astern (180). */
function turret(bag: number, dir: 0 | 180, muzzle: number, z0: number, barbetteZ: number, z: number, barrelZ: number): Part {
  const s = dir === 0 ? 1 : -1
  const half = HOUSE.map(([dx, y]): Point => [Math.round((bag + s * dx) * 100) / 100, y])
  if (s < 0) half.reverse()
  return { kind: 'turret', dir, half, barbette: [Math.round((bag - s * 2.7) * 100) / 100, 2.45], barrels: [-0.45, 0.45], muzzle, z0, barbetteZ, z, barrelZ }
}

/** A triple 25 mm mount: a dark body, its three barrels trained out to starboard, its middle at x, y; and to port. */
function triples(x: number, y: number, z: number): Part[] {
  return [1, -1].map((side): Part => {
    const edge = side * (y + 0.3)
    return { kind: 'mount', rect: [x - 0.45, x + 0.45, side * y - 0.3, side * y + 0.3], dir: side * 90, barrels: [[x - 0.18, edge], [x, edge], [x + 0.18, edge]], length: 0.6, z }
  })
}

export const nagato: ShipRecord = {
  name: 'Nagato',
  asOf: 'mid-1944',
  planLengthFt: 731,
  // Her outline at its widest, her bulges amidships.
  hull: [
    [0, 0], [0.1, 0.16], [0.3, 0.48], [0.6, 0.7], [1, 0.8], [1.5, 0.91], [2, 1.13], [3, 1.45], [4, 1.77], [5, 2.09], [6, 2.41], [8, 2.95], [10, 3.59], [12, 4.13],
    [14, 4.56], [16, 4.99], [18, 5.41], [20, 5.74], [22, 6.06], [24, 6.49], [26, 6.7], [28, 6.92], [30, 7.13], [32, 7.34], [34, 7.45], [37, 7.5], [44, 7.56],
    [50, 7.6], [56, 7.45], [58, 7.34], [60, 7.13], [62, 6.92], [64, 6.7], [66, 6.49], [68, 6.27], [70, 6.06], [72, 5.84], [74, 5.52], [76, 5.2], [78, 4.7],
    [80, 4.66], [82, 4.56], [84, 4.34], [86, 4.13], [88, 3.91], [90, 3.48], [92, 3.06], [94, 2.63], [95, 2.31], [96, 1.98], [97, 1.66], [98, 1.34], [99, 0.8],
    [99.5, 0.59], [100, 0],
  ],
  hullZ: 8,
  parts: [
    // The quarterdeck, planked, to the forecastle's break.
    {
      kind: 'deck',
      id: 'upper',
      surface: 'planking',
      z0: 8,
      z: 12.3,
      half: [[0.1, 0], [0.3, 0.38], [1, 0.7], [2, 1.02], [4, 1.66], [6, 2.31], [8, 2.84], [10, 3.48], [12, 3.91], [14, 4.23], [16, 4.56], [18, 4.88], [20, 5.31], [22, 5.52], [24, 5.84], [26, 5.95], [27.3, 6.0], [27.3, 0]],
    },
    // The forecastle deck, a deck up, from its break (cut in at the corners where the ladders come up) to the bow.
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'planking',
      z0: 12.3,
      z: 22.5,
      half: [
        [27.3, 0], [27.3, 4.24], [27.9, 4.9], [27.9, 6.08], [30, 6.16], [32, 6.27], [34, 6.38], [36, 6.49], [38, 6.49], [42, 6.49], [44, 6.59], [48, 6.59], [50, 6.49],
        [52, 6.1], [54, 5.95], [56, 5.6], [58, 5.6], [60, 5.31], [62, 5.31], [64, 4.99], [66, 4.66], [68, 4.4], [70, 4.45], [74, 4.45], [76, 4.56], [80, 4.56],
        [82, 4.45], [84, 4.23], [86, 4.02], [88, 3.81], [90, 3.38], [92, 2.95], [94, 2.52], [96, 1.88], [97, 1.5], [98, 1.1], [99, 0.7], [99.7, 0.27], [100, 0],
      ],
    },
    // The aircraft deck amidships aft, which the drawing colours as bare steel: its rails across her, the turntable and
    // the cranes' posts at its sides.
    { kind: 'block', rect: [29.75, 39.84, -4.85, 4.85], z0: 22.5, z: 22.6, colour: 'steel', receives: true },
    { kind: 'block', rect: [30.0, 30.3, -4.4, 4.4], z0: 22.6, z: 23.2, colour: 'upper' },
    { kind: 'block', rect: [33.9, 34.5, -4.35, 4.35], z0: 22.6, z: 23.6, colour: 'upper' },
    { kind: 'block', circle: [34.4, 0, 0.5], z0: 22.6, z: 23.6, colour: 'upper' },
    { kind: 'block', circle: [31.1, 4.4, 0.35], z0: 22.6, z: 27, colour: 'upper', mirror: true },
    // The cables from the capstans to the hawse pipes.
    { kind: 'chain', on: 'forecastle', points: [[84.1, -0.87], [95.8, -0.87]] },
    { kind: 'chain', on: 'forecastle', points: [[84.1, 0.87], [95.8, 0.87]] },
    { kind: 'dots', on: 'forecastle', at: [[84.1, -0.87], [84.1, 0.87]], r: 0.3 },
    // Astern, three tubs of triple 25 mm mounts.
    { kind: 'tub', x: 3.54, y: 0, r: 0.9, z0: 12.3, z: 15 },
    { kind: 'tub', x: 6.6, y: 1.5, r: 0.9, z0: 12.3, z: 15, mirror: true },
    { kind: 'mount', rect: [3.24, 3.84, -0.45, 0.45], dir: 180, barrels: [[3.24, -0.18], [3.24, 0], [3.24, 0.18]], length: 0.6, z: 17 },
    ...triples(6.6, 1.5, 17),
    // The four twin 16-inch turrets; the inner pair fire over the outer, with rangefinders across their rears.
    turret(17.56, 180, 12.33, 12.3, 14, 28, 21.5),
    turret(24.4, 180, 19.17, 22.5, 30.4, 41.7, 34.9),
    turret(72.43, 0, 77.66, 22.5, 40, 50.7, 44.5),
    turret(79.1, 0, 84.77, 22.5, 25.8, 39.6, 32.4),
    { kind: 'block', rect: [28.8, 30.0, -2.4, 2.4], z0: 30.4, z: 40, colour: 'upper' },
    { kind: 'block', rect: [66.8, 68.1, -2.36, 2.36], z0: 40, z: 49, colour: 'upper' },
    // The secondary guns in their casemates, six a side: two firing aft, four ahead.
    { kind: 'casemate', x: 37.3, y: 5.4, dir: 165, length: 1.6, r: 0.4, z0: 15, z: 21, mirror: true },
    { kind: 'casemate', x: 39.6, y: 6.15, dir: 165, length: 1.4, r: 0.4, z0: 15, z: 21, mirror: true },
    { kind: 'casemate', x: 51.6, y: 6.1, dir: 15, length: 1.3, r: 0.4, z0: 15, z: 21, mirror: true },
    { kind: 'casemate', x: 55.3, y: 5.8, dir: 15, length: 1.3, r: 0.4, z0: 15, z: 21, mirror: true },
    { kind: 'casemate', x: 59.0, y: 5.5, dir: 15, length: 1.3, r: 0.4, z0: 15, z: 21, mirror: true },
    { kind: 'casemate', x: 62.36, y: 5.3, dir: 15, length: 1.3, r: 0.4, z0: 15, z: 21, mirror: true },
    // The mainmast: its house, the round tubs of the after twin 5-inch mounts either side, the platform over it, the
    // director on its after side, and the mast.
    { kind: 'block', rect: [37.2, 41.1, -1.6, 1.6], z0: 22.5, z: 43.7, colour: 'upper', receives: true },
    { kind: 'tub', x: 39.75, y: 2.6, r: 1.25, z0: 22.5, z: 43.7, mirror: true },
    { kind: 'mount', rect: [39.15, 40.35, 2.1, 3.1], dir: 90, barrels: [[39.6, 3.1], [39.95, 3.1]], length: 1.1, z: 47, mirror: true },
    { kind: 'block', rect: [36.9, 40.4, -1.2, 1.2], z0: 50.5, z: 53.5, colour: 'steel', receives: true },
    { kind: 'block', circle: [38.0, 0, 0.7], z0: 53.5, z: 88, colour: 'upperLight' },
    { kind: 'mast', x: 39.6, y: 0, legs: [], z: 183, platform: 0.4, platformZ: 128 },
    // The boats abreast the mainmast and funnel, and the house between with the boat crane's boom lying aft on it.
    { kind: 'block', oval: [41.4, 46.3, -4.2, -3.2], z0: 22.5, z: 27, colour: 'boat' },
    { kind: 'block', oval: [41.4, 46.3, -3.0, -1.8], z0: 22.5, z: 27, colour: 'boat' },
    { kind: 'block', oval: [41.4, 46.3, 1.1, 2.3], z0: 22.5, z: 27, colour: 'boat' },
    { kind: 'block', oval: [41.4, 46.8, 2.5, 3.7], z0: 22.5, z: 27, colour: 'upperLight' },
    { kind: 'block', rect: [43.2, 46.4, -1.0, 0.9], z0: 22.5, z: 30, colour: 'upper', receives: true },
    { kind: 'jib', from: [46.0, 0], to: [40.8, 0], z: 31, width: 0.25 },
    // The funnel on its base, and the searchlight towers either side of it.
    { kind: 'block', rect: [46.3, 52.6, -1.9, 1.9], z0: 22.5, z: 40, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [47.2, 50.7, -1.45, 1.45], z: 91.7, grating: true, blackTop: true },
    { kind: 'block', rect: [48.8, 51.5, 2.6, 5.6], z0: 22.5, z: 58, colour: 'upper', receives: true, mirror: true },
    { kind: 'searchlight', x: 49.6, y: 4.6, r: 0.5, z: 63, mirror: true },
    { kind: 'searchlight', x: 50.9, y: 3.4, r: 0.5, z: 63, mirror: true },
    // The house forward of the funnel.
    { kind: 'block', half: [[53.4, 0], [53.4, 1.0], [55.0, 2.45], [57.1, 2.45], [57.1, 0]], z0: 22.5, z: 40, colour: 'upper', receives: true },
    // The pagoda: its base, the forward twin 5-inch mounts on its wings, its tiers to the compass platform and the
    // rangefinder, and the foremast.
    { kind: 'block', id: 'pagodaBase', half: [[57.0, 0], [57.0, 3.4], [60.8, 4.5], [62.6, 4.0], [66.2, 1.4], [66.2, 0]], z0: 22.5, z: 50.7, colour: 'upper', receives: true },
    { kind: 'block', rect: [57.0, 59.2, 2.5, 5.2], z0: 22.5, z: 44, colour: 'steel', receives: true, mirror: true },
    { kind: 'mount', rect: [57.5, 58.7, 3.6, 4.5], dir: 90, barrels: [[57.9, 4.5], [58.3, 4.5]], length: 1.1, z: 47, mirror: true },
    { kind: 'block', half: [[59.3, 0], [59.3, 2.4], [66.0, 2.0], [66.0, 0]], z0: 50.7, z: 69, colour: 'upper', receives: true },
    { kind: 'block', half: [[59.3, 0], [59.3, 2.1], [65.5, 1.8], [65.5, 0]], z0: 69, z: 79.6, colour: 'upper', receives: true },
    { kind: 'block', half: [[59.5, 0], [59.5, 1.9], [65.0, 1.6], [65.0, 0]], z0: 79.6, z: 90.3, colour: 'upper', receives: true },
    { kind: 'block', half: [[59.6, 0], [59.6, 1.6], [64.5, 1.4], [64.5, 0]], z0: 90.3, z: 102.4, colour: 'upper', receives: true },
    { kind: 'block', half: [[59.7, 0], [59.7, 1.4], [64.2, 1.2], [64.2, 0]], z0: 102.4, z: 120.7, colour: 'upper', receives: true },
    { kind: 'block', half: [[60.0, 0], [60.0, 1.1], [63.9, 1.0], [63.9, 0]], z0: 120.7, z: 139, colour: 'upper', receives: true },
    { kind: 'block', circle: [61.0, 0, 0.85], z0: 139, z: 145, colour: 'upperLight' },
    { kind: 'block', rect: [61.8, 63.4, -0.8, 0.8], z0: 139, z: 149.6, colour: 'upperLight' },
    { kind: 'mast', x: 61.0, y: 0, legs: [], z: 156.5, platform: 0.3, platformZ: 145 },
    // Forward, triple 25 mm mounts in tubs abreast the second turret.
    { kind: 'tub', x: 73.05, y: 3.43, r: 0.85, z0: 22.5, z: 25, mirror: true },
    ...triples(73.05, 3.43, 27),
    // Single 25 mm guns along her decks.
    ...[[10.45, 3.38, 14], [14.34, 3.43, 14], [16.62, 3.97, 14], [19.17, 4.5, 14], [23.3, 5.04, 14], [25.34, 5.31, 14], [28.28, 4.42, 24], [41.6, 6.25, 24], [46.9, 6.25, 24], [55.9, 4.37, 24],
      [62.9, 3.03, 52], [76.86, 3.97, 24], [79.14, 3.83, 24], [81.4, 3.57, 24], [86.5, 3.1, 24], [88.65, 2.76, 24]].map(
      ([x, y, z]): Part => ({ kind: 'gun', x: x!, y: y!, r: 0.18, dir: 90, length: 0.35, z: z!, mirror: true }),
    ),
  ],
  leftOut: [
    { what: 'the small fittings on her decks: ventilators, bollards, skylights and lockers', at: [0, 100, -7.6, 7.6], source: 'too small to draw at any scale the chart shows her' },
    { what: 'the rigging and aerials', at: [0, 100, -7.6, 7.6], source: 'too fine to draw at any scale the chart shows her' },
  ],
}
