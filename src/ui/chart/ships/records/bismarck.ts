import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Bismarck as she left Norway on 21 May 1941, from Anynobody's drawing of her on Wikimedia Commons (CC BY-SA 4.0;
 * `art/plans/README.md`), a rendering of a model of her as she sailed for Rheinübung: a profile and a plan view in
 * shaded flat tones, her planking tan, the steel light grey and the guns dark grey. The plan is enlarged twofold
 * along her, and across her by 1.66 rather than 2: the drawing makes her 43 metres in the beam, against the 36 of
 * her written record and of ONI's plan of Tirpitz of 1942, and is brought to her recorded beam (README). Every
 * outline and station here is measured off the plan's pixels, the turrets', mounts' and fittings' breadths taken as
 * the mean of the two sides, the drawing being lit from to port; heights from its side view, cut at the foot of her
 * boot-topping and enlarged twofold, 3.9 pixels to the foot along her 241.6 metres on the waterline.
 *
 * She is drawn as the record of her class's own date, May 1941, which the what-if (`bismarck-survives`) brings out
 * of her repair unchanged. Her upper deck is drawn at one height, 21 feet: its sheer, rising to about 28 feet at the
 * stem, is left level. The tiny fittings the drawing scatters over her decks (bollards, vents, fairleads) are listed
 * in `leftOut`, as are the paint panels over her identification swastikas.
 */

/** A 15 cm twin turret: its house from x to x and y to y, and its two barrels out of the face trained `dir`. */
function fifteen(x0: number, x1: number, y0: number, y1: number, dir: 0 | 180, barrelY: [number, number], muzzle: number): Part {
  const face = dir === 0 ? x1 : x0
  return { kind: 'mount', rect: [x0, x1, y0, y1], dir, barrels: [[face, barrelY[0]], [face, barrelY[1]]], length: Math.round(Math.abs(muzzle - face) * 100) / 100, z: 31, mirror: true }
}

/** A 10.5 cm twin mounting, as `fifteen`, its house's top `z`. */
function tenFive(x0: number, x1: number, y0: number, y1: number, dir: 0 | 180, barrelY: [number, number], muzzle: number, z: number): Part {
  const face = dir === 0 ? x1 : x0
  return { kind: 'mount', rect: [x0, x1, y0, y1], dir, barrels: [[face, barrelY[0]], [face, barrelY[1]]], length: Math.round(Math.abs(muzzle - face) * 100) / 100, z, mirror: true }
}

/** A 3.7 cm twin mounting at x, y, trained `dir`, on a level whose top is `z`. */
function threeSeven(x: number, y: number, dir: 0 | 180, z: number): Part {
  const face = dir === 0 ? x + 0.3 : x - 0.3
  return { kind: 'mount', rect: [x - 0.3, x + 0.3, y - 0.2, y + 0.2], dir, barrels: [[face, y - 0.09], [face, y + 0.09]], length: 0.45, z: z + 2.5, mirror: true }
}

/** A boat in her crutches: from x to x, from y to y. */
function boat(x0: number, x1: number, y0: number, y1: number, z0: number, z: number): Part {
  return { kind: 'block', oval: [x0, x1, y0, y1], z0, z, colour: 'boat', mirror: true }
}

/** One of her 38 cm twin turrets: the starboard half of its house, read off the plan. */
function thirtyEight(dir: 0 | 180, half: Point[], barbette: [number, number], muzzle: number, barbetteZ: number, z: number, barrelZ: number): Part {
  return { kind: 'turret', dir, half, barbette, barrels: [-0.65, 0.65], muzzle, z0: 21, barbetteZ, z, barrelZ, barrelWidth: 0.22 }
}

export const bismarck: ShipRecord = {
  name: 'Bismarck class',
  asOf: 'May 1941',
  planLengthFt: 823.5,
  // Her hull as the plan's outline, brought to her recorded beam.
  hull: [
    [0, 0], [0.25, 0.33], [1.5, 1.25], [2.5, 1.78], [3.25, 2.1], [3.75, 2.26], [5, 2.57], [6.25, 2.78], [7.5, 3.06], [10, 3.5], [12.5, 4], [14.5, 4.35],
    [18.25, 4.93], [20.75, 5.27], [24.5, 5.69], [31.75, 6.22], [36.75, 6.49], [38.5, 6.64], [40.5, 6.75], [43, 6.96], [46.25, 7.12], [48.5, 7.18],
    [51, 7.19], [53.5, 7.12], [56.25, 6.99], [59.75, 6.62], [61, 6.42], [65.75, 5.92], [72, 5.15], [76, 4.58], [79.25, 4.1], [80, 4.02], [84.25, 3.35],
    [86.75, 2.9], [88.5, 2.52], [93.75, 1.63], [95.25, 1.33], [96.5, 1.22], [96.75, 1.05], [97.75, 0.85], [99.5, 0.37], [99.75, 0.27], [100, 0.09],
  ],
  hullZ: 21,
  parts: [
    // Her upper deck, planked from end to end, 21 feet up amidships.
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 18, z: 21, hull: { from: 0, to: 100, inset: 0.05 } },
    // On the quarterdeck: a skylight near the stern and the two ventilators abaft Dora.
    { kind: 'hatch', on: 'upper', rect: [1.9, 2.75, -0.95, -0.55] },
    { kind: 'block', circle: [12.45, 2.88, 0.55], z0: 21, z: 24, colour: 'upperLight', mirror: true },

    // Dora and Caesar, trained aft, Caesar superfiring over Dora with its barrels over Dora's roof; each with its
    // rangefinder's hoods out to either side at the back of the house. Heights from the side view: Dora's roof 30.5
    // feet up, Caesar's barbette 31 and its roof 42.
    thirtyEight(180, [[14.8, 0], [14.8, 1.2], [15.2, 1.6], [19.3, 1.6], [19.3, 1.97], [20.0, 1.97], [20.0, 1.5], [20.4, 1.0], [20.5, 0]], [17.6, 2.25], 10.1, 22, 30.5, 27),
    thirtyEight(180, [[21.0, 0], [21.0, 1.25], [21.45, 1.7], [25.8, 1.7], [25.8, 2.0], [26.5, 2.0], [26.5, 1.55], [26.95, 1.0], [27.1, 0]], [23.8, 2.3], 16.5, 31, 42, 38.5),

    // The superstructure deck, 30 feet up, from Caesar's barbette to Bruno's: planked from its narrow after end, out
    // to 4.15 units abreast the after superstructure and cut in round the after 15 cm turrets on the upper deck beside
    // it, along the light rims the plan draws round them, to the funnel.
    {
      kind: 'deck',
      id: 'superstructure',
      surface: 'planking',
      z0: 21,
      z: 30,
      half: [
        [23.3, 0], [23.3, 1.9], [24.3, 2.95], [26.0, 3.4], [28.0, 3.75], [30.0, 3.95], [36.3, 4.15], [37.0, 3.5], [38.2, 3.05], [39.6, 3.15],
        [40.4, 3.6], [41.0, 4.45], [47.8, 4.5], [48.6, 3.9], [49.6, 3.45], [50.5, 3.35], [50.5, 0],
      ],
    },
    // The same deck forward of the funnel, steel, as the plan draws it grey: cut in round the middle and forward
    // 15 cm turrets, out under the fourth 10.5 cm mountings, and ending round Bruno's barbette.
    {
      kind: 'deck',
      id: 'forwardDeck',
      surface: 'steel',
      z0: 21,
      z: 30,
      half: [
        [50.5, 0], [50.5, 3.35], [51.0, 3.3], [52.4, 3.45], [53.2, 4.2], [56.6, 4.2], [57.0, 3.3], [57.5, 3.05], [61.0, 3.05], [61.9, 2.75],
        [65.6, 2.7], [67.0, 2.35], [69.0, 2.3], [70.7, 2.0], [70.9, 0],
      ],
    },
    // The catapult's steel deck across her between the after superstructure and the funnel.
    { kind: 'deck', id: 'catapultDeck', surface: 'steel', z0: 29, z: 30.2, poly: [[43.2, -3.8], [50.5, -3.8], [50.5, 3.75], [43.2, 3.75]] },

    // The after superstructure: its lowest house, grey, to 38.5 feet, its aft corners cut off; the lighter house on
    // it to 48.5; the after main director's tower to 56, its cupola to 64 and the rangefinder's arms across it.
    { kind: 'block', half: [[28.5, 0], [28.5, 1.05], [29.0, 1.85], [29.9, 2.65], [33.6, 2.65], [34.6, 2.0], [37.2, 2.0], [37.2, 0]], z0: 30, z: 38.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [30.15, 36.6, -1.42, 1.42], z0: 38.5, z: 48.5, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [32.25, 34.0, -0.8, 0.8], z0: 48.5, z: 56, colour: 'upper', receives: true },
    { kind: 'block', circle: [33.15, 0, 0.72], z0: 56, z: 64, colour: 'upperLight' },
    { kind: 'block', rect: [32.95, 33.25, -2.1, 2.1], z0: 60, z: 62.5, colour: 'upper' },
    // The round platforms on the centre line at either end of it, each with its fitting: the aft one on the
    // superstructure deck to 39 feet, the forward one on the lighter house to 56.5; and the rails beside the first.
    { kind: 'tub', x: 28.05, y: 0, r: 0.62, z0: 30, z: 39 },
    { kind: 'block', circle: [28.05, 0, 0.35], z0: 39, z: 46, colour: 'upper' },
    { kind: 'tub', x: 36.0, y: 0, r: 0.6, z0: 48.5, z: 56.5 },
    { kind: 'block', circle: [36.0, 0, 0.35], z0: 56.5, z: 60, colour: 'upper' },
    { kind: 'block', rect: [27.25, 28.5, 0.95, 1.15], z0: 30, z: 31, colour: 'steel', mirror: true },
    // Her 3.7 cm twin mountings drawn on the after house, trained aft.
    threeSeven(30.85, 1.75, 180, 38.5),
    // Under the mainmast: the house the boats stand over, its platform 59 to 61 feet up with the searchlights' house
    // on it, and the mainmast, 115 feet; the boats in two tiers either side, their bows forward.
    { kind: 'block', rect: [36.6, 41.6, -1.9, 1.9], z0: 30, z: 40, colour: 'upper', receives: true },
    boat(36.9, 40.4, 1.24, 1.97, 40, 45),
    boat(37.85, 42.6, 1.97, 2.73, 45, 50),
    { kind: 'block', capsule: [37.1, 42.0, -1.95, 1.95], z0: 59, z: 61, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [38.6, 40.3, -0.6, 0.6], z0: 61, z: 64, colour: 'upper' },
    { kind: 'mast', x: 39.7, y: 0, legs: [], z: 115, platform: 0.2, platformZ: 61 },

    // Her six 15 cm turrets on the upper deck, three a side: the after pair trained aft, the others ahead.
    fifteen(37.03, 39.92, 4.17, 5.88, 180, [4.69, 5.37], 35.08),
    fifteen(49.67, 52.42, 4.43, 6.08, 0, [4.95, 5.65], 54.17),
    { kind: 'block', rect: [50.0, 50.6, 6.08, 6.4], z0: 21, z: 30, colour: 'upper', mirror: true },
    fifteen(57.65, 60.45, 2.89, 4.58, 0, [3.45, 4.15], 62.48),
    // Her eight 10.5 cm twin mountings, four a side: the two after pairs trained aft on the superstructure deck, the
    // third on the forward superstructure's after end, the fourth on its platform abreast the bridge tower.
    tenFive(35.54, 37.48, 2.23, 3.35, 180, [2.55, 3.0], 34.72, 36),
    tenFive(39.7, 41.7, 3.4, 4.38, 180, [3.63, 4.09], 38.85, 36),
    tenFive(49.62, 51.29, 1.63, 2.63, 0, [1.93, 2.37], 52.33, 42),
    tenFive(53.55, 55.3, 3.0, 4.15, 0, [3.38, 3.79], 56.25, 36),

    // The catapult, fixed athwartships across the superstructure deck abaft the funnel.
    { kind: 'block', rect: [43.6, 43.9, -4.05, 5.0], z0: 30, z: 31.5, colour: 'steel' },
    // The funnel's foot and the hangars either side of it to 44 feet; the searchlight platform round it at 60, with a
    // searchlight either side; the funnel, its cap 76 feet up, the mouth black.
    { kind: 'block', rect: [44.4, 51.0, -2.0, 2.0], z0: 30, z: 44, colour: 'upper', receives: true },
    { kind: 'block', half: [[44.4, 0], [44.4, 2.0], [44.8, 2.4], [46.4, 2.4], [46.9, 2.0], [51.0, 2.0], [51.0, 0]], z0: 59, z: 60.5, colour: 'upperLight', receives: true },
    { kind: 'searchlight', x: 45.9, y: 1.75, r: 0.42, z: 62, mirror: true },
    { kind: 'funnel', oval: [45.6, 50.3, -1.25, 1.25], z: 76, blackTop: true },
    // The boats beside the funnel, and those at the cranes' feet; the two cranes, their jibs raised forward.
    boat(44.5, 47.7, 2.75, 3.3, 38, 43),
    boat(45.3, 46.8, 3.75, 5.0, 30, 34),
    { kind: 'jib', from: [46.0, 5.3], to: [49.8, 2.1], z: 73, width: 0.2 },
    { kind: 'jib', from: [46.0, -5.3], to: [49.8, -2.1], z: 73, width: 0.2 },

    // The forward superstructure, level by level as the side view gives them. The first, to 40.5 feet, from the
    // funnel's forward end to its chamfered front over Bruno's barbette; the second to 50.5; the bridge's two houses
    // to 56.5 and 57.
    { kind: 'block', half: [[51.0, 0], [51.0, 1.6], [52.3, 2.85], [61.9, 2.76], [65.0, 1.0], [65.0, 0]], z0: 30, z: 40.5, colour: 'upperLight', receives: true },
    { kind: 'block', half: [[52.8, 0], [52.8, 2.6], [57.2, 2.6], [57.6, 1.95], [62.0, 1.95], [63.35, 0.95], [63.35, 0]], z0: 40.5, z: 50.5, colour: 'upper', receives: true },
    { kind: 'block', half: [[52.7, 0], [52.7, 1.6], [53.3, 2.05], [56.8, 2.05], [56.8, 0]], z0: 50.5, z: 56.5, colour: 'upperLight', receives: true },
    { kind: 'block', half: [[57.2, 0], [57.2, 1.4], [57.9, 1.9], [60.3, 1.9], [61.6, 1.2], [61.6, 0]], z0: 50.5, z: 57, colour: 'upperLight', receives: true },
    // The forward main director: its cupola to 64.5 feet and the rangefinder's arms across it.
    { kind: 'block', circle: [58.94, 0, 0.72], z0: 57, z: 64.5, colour: 'upperLight' },
    { kind: 'block', rect: [58.7, 58.97, -2.0, 2.0], z0: 60, z: 62.5, colour: 'upper' },
    // The two high-angle directors in their domes either side of the tower, 58 to 62 feet up.
    { kind: 'block', circle: [54.35, 2.45, 0.68], z0: 40.5, z: 58, colour: 'upper', mirror: true },
    { kind: 'block', circle: [54.35, 2.45, 0.62], z0: 58, z: 62, colour: 'upperLight', mirror: true },
    // Her 3.7 cm twin mountings drawn on the bridge's levels, trained ahead.
    threeSeven(53.55, 1.25, 0, 50.5),
    threeSeven(55.8, 1.97, 0, 50.5),
    // The armoured conning tower and bridge to 71 feet, the tower over it to 94, its platforms at 84 and 93.5, its
    // top to 99 and the foretop director's cupola to 107 with its rangefinder's arms; the pole mast abaft it, 125.
    { kind: 'block', rect: [52.8, 56.9, -1.75, 1.75], z0: 56.5, z: 71, colour: 'upper', receives: true },
    { kind: 'block', circle: [54.85, 0, 1.0], z0: 71, z: 94, colour: 'upper', receives: true },
    { kind: 'block', oval: [54.6, 57.6, -1.2, 1.2], z0: 80.5, z: 84, colour: 'upperLight' },
    { kind: 'block', oval: [52.4, 56.8, -1.6, 1.6], z0: 90, z: 93.5, colour: 'upperLight', receives: true },
    { kind: 'block', oval: [53.7, 56.15, -1.1, 1.1], z0: 94, z: 99, colour: 'upper', receives: true },
    { kind: 'block', circle: [55.0, 0, 0.78], z0: 99, z: 107, colour: 'upperLight' },
    { kind: 'block', rect: [54.94, 55.2, -1.9, 1.9], z0: 102, z: 104.5, colour: 'upper' },
    { kind: 'mast', x: 51.65, y: 0, legs: [], z: 125, platform: 0.2, platformZ: 110 },
    // The long white fittings stowed on the upper deck either side of the bridge, drawn as booms.
    { kind: 'jib', from: [61.33, 2.85], to: [61.33, 5.75], z: 22, width: 0.4, light: true },
    { kind: 'jib', from: [61.33, -2.85], to: [61.33, -5.75], z: 22, width: 0.4, light: true },

    // Bruno and Anton, trained ahead, Bruno superfiring over Anton with its barrels over Anton's roof; Bruno with its
    // rangefinder's hoods. Bruno's barbette 31 feet up and its roof 41.5; Anton's roof 30.
    thirtyEight(0, [[65.55, 0], [65.65, 1.0], [66.05, 1.55], [66.27, 1.55], [66.27, 1.96], [67.08, 1.96], [67.08, 1.55], [71.2, 1.55], [71.63, 1.1], [71.63, 0]], [68.9, 2.3], 76.2, 31, 41.5, 38.5),
    thirtyEight(0, [[72.3, 0], [72.3, 1.1], [72.75, 1.57], [77.8, 1.57], [78.25, 1.1], [78.25, 0]], [75.3, 1.5], 82.84, 22, 30, 26.5),

    // On the forecastle: the breakwater, the capstans in pairs and the cables from them to the hawse pipes.
    { kind: 'block', poly: [[79.4, -3.6], [81.7, -1.05], [81.7, 1.05], [79.5, 3.45], [79.7, 3.5], [81.9, 1.05], [81.9, -1.05], [79.6, -3.65]], z0: 21, z: 24, colour: 'steel' },
    { kind: 'block', circle: [83.0, 1.42, 0.45], z0: 21, z: 22.5, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [83.75, 1.45, 0.5], z0: 21, z: 22.5, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'upper', points: [[84.2, -1.45], [94.8, -1.35]] },
    { kind: 'chain', on: 'upper', points: [[84.2, 1.5], [94.8, 1.3]] },
  ],
  leftOut: [
    { what: 'the bollards, fairleads, small ventilators, hatches and hawse fittings about her decks, and the small fittings on her superstructure', at: [0, 100, -7.2, 7.2], source: 'too small to draw at any scale the chart shows her' },
    { what: 'the light grey panels painted over her identification swastikas across the quarterdeck and the forecastle', at: [5.2, 10.1, -3.5, 3.5], source: "the record's paints: the drawing's caption says the swastikas were painted over for her sortie" },
    { what: 'the light grey panel on the forecastle', at: [87.8, 92.0, -2.6, 2.6], source: "the record's paints" },
    { what: 'her single and quadruple 2 cm guns', at: [25, 65, -5, 5], source: 'too small to draw at any scale the chart shows her' },
    { what: 'the Arado on the catapult\'s port end, its fuselage athwartships', at: [42.9, 44.6, -6.1, -4.0], source: 'the record\'s aircraft are drawn fore and aft only, and an Arado so drawn there would stand where none was stowed' },
    { what: 'her rigging and wireless aerials, drawn in the side view', at: [30, 55, -1, 1], source: 'too fine to draw at any scale the chart shows her' },
  ],
}
