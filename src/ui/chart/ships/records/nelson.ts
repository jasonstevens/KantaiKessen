import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Nelson and Rodney as Nelson was in 1931, from Emoscopes' (Andrew Arthur's) drawing of her on Wikimedia Commons
 * (CC BY 2.5; `art/plans/README.md`), a profile, plan and bow view at 1/450 in flat colours with black outlines,
 * about 2.76 pixels to the foot. Every outline and station here is measured off its pixels, which
 * `scripts/tracePlan.ts` fits to the record's hundred units (her centre line halfway between her sides, the drawing
 * being level); heights from its side view, at 5.52 pixels to the foot of the enlarged cut along her 710 feet.
 * It shows her pre-war anti-aircraft fit, the six 4.7-inch high-angle guns and the small guns about her bridge and
 * after superstructure: the eight-barrelled pom-poms, Oerlikons and radar she carried in the war are not in it, and
 * are not added here. What the drawing shows that the record leaves out is listed (`leftOut`).
 */

/** A 6-inch twin turret at the side, as the drawing draws one: its house, and its two barrels trained `dir`. */
function sixInch(x0: number, x1: number, y0: number, y1: number, dir: 0 | 180, barrelY: [number, number], muzzle: number, z: number): Part {
  const face = dir === 0 ? x1 : x0
  return { kind: 'mount', rect: [x0, x1, y0, y1], dir, barrels: [[face, barrelY[0]], [face, barrelY[1]]], length: Math.abs(muzzle - face), z, mirror: true }
}

/** One of her 16-inch triple turrets, all three trained ahead: the drawing draws the three alike, `dx` apart. */
function sixteenInch(dx: number, z0: number, barbetteZ: number, z: number, barrelZ: number, muzzle: number): Part {
  const half: Point[] = [[57.27, 0.6], [57.27, 2.04], [58.39, 2.04], [58.39, 3.19], [59.56, 3.19], [59.56, 2.7], [61.2, 2.7], [63.5, 1.5], [64.15, 1.45], [64.15, 0.6]]
  return {
    kind: 'turret',
    dir: 0,
    half: half.map(([x, y]): Point => [Math.round((x + dx) * 100) / 100, y]),
    barbette: [Math.round((61.6 + dx) * 100) / 100, 3.2],
    barrels: [-1.05, 0.02, 1.1],
    muzzle,
    z0,
    barbetteZ,
    z,
    barrelZ,
    barrelWidth: 0.32,
  }
}

/** A boat in her crutches: from x to x, from y to y. */
function boat(x0: number, x1: number, y0: number, y1: number, z0: number, z: number): Part {
  return { kind: 'block', oval: [x0, x1, y0, y1], z0, z, colour: 'boat' }
}

export const nelson: ShipRecord = {
  name: 'Nelson class',
  asOf: '1931',
  planLengthFt: 710.25,
  // Her hull as the drawing's outline, flush-decked from stern to stem.
  hull: [[0, 0.09], [2, 1.63], [4, 2.58], [6, 3.32], [8, 4], [12, 5.04], [14, 5.46], [18, 6.2], [22, 6.81], [26, 7.27], [28, 7.42], [34, 7.57], [52, 7.57], [56, 7.52], [58, 7.43], [60, 7.32], [68, 6.7], [70, 6.5], [76, 5.79], [80, 5.19], [82, 4.87], [86, 4.15], [90, 3.29], [92, 2.78], [94, 2.25], [96, 1.65], [98, 0.96], [100, 0.07]],
  hullZ: 28.5,
  parts: [
    // Her upper deck, planked from end to end, 28 feet up aft and rising to 29.5 at the stem.
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 26, z: 28.5, hull: { from: 0, to: 100, inset: 0.05 } },
    // The steel rim round her stern.
    { kind: 'block', half: [[0.05, 0], [0.05, 0.65], [0.6, 1.25], [2.2, 1.62], [2.2, 1.43], [0.85, 0.62], [0.75, 0]], z0: 26, z: 28.8, colour: 'steel' },
    // Her three 16-inch triple turrets, all forward of the bridge: X on the upper deck, B superfiring over it and
    // A, its barbette raised a little, forward again; each with its rangefinder's hoods out to either side at the
    // back of the house. Heights from the side view: X's roof 40.7 feet up, B's 49.5, A's 41.2.
    sixteenInch(-10.46, 28.5, 31, 40.7, 35.3, 57.45),
    sixteenInch(0, 28.5, 39.7, 49.5, 44, 68.69),
    sixteenInch(9.23, 28.5, 31.5, 41.2, 35.5, 77.92),
    // The superstructure deck, one level over the upper deck from the after superstructure to the bridge: narrow
    // aft, stepping out past the 6-inch turrets, and running forward into the foot of the bridge.
    {
      kind: 'block',
      id: 'shelter',
      half: [[10.86, 0], [10.86, 2.68], [17.0, 2.68], [20.7, 3.79], [25.0, 3.79], [26.34, 4.49], [37.24, 4.49], [39.67, 3.34], [40.0, 3.22], [45.71, 1.29], [46.66, 0]],
      z0: 28.5,
      z: 35.2,
      colour: 'steel',
      receives: true,
    },
    // Her six 6-inch twin turrets, three a side about the after superstructure: the aftermost trained aft on the
    // upper deck, the second superfiring forward over the third.
    sixInch(15.6, 17.95, 3.44, 5.53, 180, [4.05, 4.92], 13.11, 40.6),
    sixInch(18.46, 20.81, 4.21, 6.3, 0, [4.82, 5.69], 23.3, 48),
    sixInch(22.28, 24.63, 4.67, 6.76, 0, [5.28, 6.15], 27.13, 42),
    // The after superstructure's tower on its centre line, its control position 55 feet up.
    { kind: 'block', rect: [12.09, 13.31, -0.94, 0.94], z0: 35.2, z: 54.7, colour: 'upper', receives: true },
    { kind: 'block', rect: [11.42, 14.38, -1.5, 1.5], z0: 35.2, z: 39, colour: 'upper', receives: true },
    // Small guns on the after superstructure, trained aft.
    ...([[11.6, 1.62], [13.6, 2.13]] as const).map(([x, y]): Part => ({ kind: 'gun', x, y, r: 0.14, dir: 180, length: 0.55, z: 37, mirror: true })),
    // Two of her six 4.7-inch high-angle guns on the quarterdeck, in their open-backed shields, trained aft.
    { kind: 'mount', rect: [8.38, 10.36, -2.6, -1.2], dir: 180, barrels: [[8.38, -1.9]], length: 1.08, z: 34, mirror: true },
    // The mainmast, a tripod just forward of the after superstructure's tower, its spotting top 103 feet up and
    // its pole to 190; the boat derrick along the centre line, and the boom across the deck at its foot.
    { kind: 'mast', x: 17.5, y: 0, legs: [[16.5, -0.25], [16.5, 0.25]], z: 190, platform: 1.2, platformZ: 103 },
    { kind: 'jib', from: [18.2, 0], to: [26.2, 0], z: 50, width: 0.18 },
    { kind: 'jib', from: [17.6, -2.68], to: [17.6, 2.68], z: 41, width: 0.12 },
    { kind: 'block', rect: [18.15, 19.07, -1.1, 1.1], z0: 35.2, z: 41, colour: 'upper', receives: true },
    // Her boats on the superstructure deck, abaft the funnel.
    boat(19.4, 25.2, -3.47, -2.51, 35.2, 40),
    boat(18.65, 25.2, -2.19, -0.92, 35.2, 40),
    boat(18.9, 25.2, -0.6, 0.8, 35.2, 40),
    boat(19.2, 22.5, 0.93, 1.7, 35.2, 40),
    boat(19.4, 25.2, 2.08, 2.97, 35.2, 40),
    // The funnel and the round houses at its foot (the high-angle directors' towers), its cap 85 feet up.
    { kind: 'block', rect: [25.8, 29.98, -1.86, 1.86], z0: 35.2, z: 52, colour: 'upper', receives: true },
    { kind: 'block', circle: [26.95, 1.42, 0.62], z0: 35.2, z: 48, colour: 'upper', mirror: true },
    { kind: 'funnel', oval: [26.4, 29.08, -0.97, 0.97], z: 85, grating: true },
    // A deckhouse on the superstructure deck between the funnel and the bridge, its top 42 feet up and a second
    // level over its middle to 46, the four other 4.7-inch guns about it, trained ahead.
    { kind: 'block', rect: [30.14, 37.84, -3.14, 3.14], z0: 35.2, z: 42, colour: 'upper', receives: true },
    { kind: 'block', rect: [31.6, 37.84, -2.0, 2.0], z0: 42, z: 46, colour: 'upper', receives: true },
    { kind: 'mount', rect: [27.55, 29.46, -4.04, -2.64], dir: 0, barrels: [[29.46, -3.38]], length: 1.1, z: 41, mirror: true },
    { kind: 'mount', rect: [33.67, 35.59, -4.04, -2.64], dir: 0, barrels: [[35.59, -3.38]], length: 1.08, z: 41, mirror: true },
    // The bridge tower, level by level as the side view gives them: its broad foot to 44.5 feet, the tower to 92,
    // the admiral's and compass platforms over it to 100, and the director on top at 115; the lower level forward
    // of it with its round house to 62; and the tall pole tower at its after end, with its yard platform at 123.
    { kind: 'block', half: [[36.0, 0], [36.0, 3.14], [41.46, 2.6], [45.71, 1.29], [46.4, 0]], z0: 35.2, z: 44.5, colour: 'upper', receives: true },
    { kind: 'block', half: [[36.4, 0], [36.4, 2.37], [38.19, 2.37], [38.19, 3.14], [41.71, 3.14], [41.71, 0]], z0: 44.5, z: 54, colour: 'upper', receives: true },
    { kind: 'block', half: [[42.38, 0], [42.38, 0.75], [43.0, 1.25], [45.15, 1.25], [45.74, 0.75], [45.74, 0]], z0: 44.5, z: 46, colour: 'upper', receives: true },
    { kind: 'block', circle: [43.65, 0, 0.84], z0: 46, z: 56, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [43.5, 0, 0.55], z0: 56, z: 62, colour: 'upperLight' },
    { kind: 'block', rect: [36.4, 42.4, -2.37, 2.37], z0: 54, z: 92.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [37.4, 41.0, -1.66, 1.66], z0: 92.5, z: 100, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [38.7, 40.8, -0.94, 0.94], z0: 100, z: 115, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [35.9, 37.4, -1.0, 1.0], z0: 54, z: 120.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [35.9, 37.84, -1.0, 1.0], z0: 120.5, z: 123.3, colour: 'upperLight' },
    // Small guns on the bridge's lower levels.
    ...([[33.67, 1.62, 0, 46], [35.46, 2.0, 0, 46], [39.54, 2.7, 0, 50], [41.13, 2.19, 0, 50]] as const).map(([x, y, dir, z]): Part => ({ kind: 'gun', x, y, r: 0.14, dir, length: 0.6, z, mirror: true })),
    // On the upper deck: her boats, to starboard abreast the bridge and to port forward of it, and the crane to
    // port, its jib lowered along the deck.
    boat(29.5, 33.2, 6.25, 7.1, 28.5, 32),
    boat(29.5, 33.2, -7.1, -6.25, 28.5, 32),
    boat(34.5, 37.5, 6.25, 7.1, 28.5, 32),
    boat(38.7, 42.2, 6.25, 7.1, 28.5, 32),
    { kind: 'block', poly: [[44.6, -4.45], [45.0, -4.6], [47.2, -2.7], [46.9, -2.4]], z0: 28.5, z: 32, colour: 'boat' },
    { kind: 'block', poly: [[44.1, -3.4], [44.5, -3.6], [46.4, -1.75], [46.0, -1.55]], z0: 28.5, z: 32, colour: 'boat' },
    { kind: 'block', rect: [36.0, 37.2, -7.32, -6.0], z0: 28.5, z: 36, colour: 'upper', receives: true },
    { kind: 'jib', from: [37.2, -6.85], to: [46.4, -6.75], z: 33, width: 0.32 },
    // Forward of A turret: two boats either side of a spar on the centre line, the two angled houses and the
    // breakwater across the forecastle, and the cable gear on its steel plates forward, with its capstans.
    boat(78.38, 81.34, 0.74, 1.45, 28.5, 31),
    boat(78.38, 81.34, -1.45, -0.74, 28.5, 31),
    { kind: 'jib', from: [78.33, 0], to: [83.43, 0], z: 30, width: 0.18 },
    { kind: 'block', poly: [[82.48, -2.0], [83.42, -2.98], [84.76, -1.75], [83.86, -0.73]], z0: 28.5, z: 33.5, colour: 'upper', receives: true },
    { kind: 'block', poly: [[82.48, 2.0], [83.86, 0.73], [84.76, 1.75], [83.42, 2.98]], z0: 28.5, z: 33.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [85.42, 85.72, -1.2, 1.2], z0: 28.5, z: 33.5, colour: 'steel' },
    { kind: 'block', poly: [[86.3, -1.5], [87.5, -1.7], [88.2, -1.1], [91.0, -1.15], [93.5, -1.1], [93.5, 1.15], [91.5, 1.9], [88.0, 2.3], [86.2, 1.95]], z0: 28.5, z: 29.6, colour: 'steel', receives: true },
    { kind: 'block', circle: [86.8, -1.07, 0.38], z0: 29.6, z: 31, colour: 'upperLight' },
    { kind: 'block', circle: [86.8, 0.08, 0.38], z0: 29.6, z: 31, colour: 'upperLight' },
    { kind: 'block', circle: [86.39, 1.38, 0.45], z0: 29.6, z: 31, colour: 'upperLight' },
    { kind: 'block', circle: [89.54, 0.01, 0.5], z0: 29.6, z: 31, colour: 'upper' },
  ],
  leftOut: [
    { what: 'the round ventilators, bollards, fairleads, skylights and hatches about her decks, and the small fittings on the superstructure deck', at: [0, 100, -7.6, 7.6], source: 'too small to draw at any scale the chart shows her' },
    { what: 'the four paravanes stowed abaft A turret', at: [74.9, 77.4, -1.6, 1.6], source: 'too small to draw at any scale the chart shows her' },
    { what: 'her rigging and wireless aerials, drawn in the side view', at: [8, 48, -1, 1], source: 'too fine to draw at any scale the chart shows her' },
    { what: "the letters 'NE' painted on X turret's roof, and the stripes on the turrets' roofs", at: [46, 64, -1.5, 1.5], source: "the record's paints" },
  ],
}
