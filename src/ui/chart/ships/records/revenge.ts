import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Revenge (Royal Sovereign) class as Revenge was in 1918, from Emoscopes' (Andrew Arthur's) drawing of her on
 * Wikimedia Commons (CC BY 2.5; `art/plans/README.md`), a profile, plan and bow view at 1/450 in flat colours with
 * black outlines, about 2.52 pixels to the foot. Every outline and station here is measured off its pixels, which
 * `scripts/tracePlan.ts` fits to the record's hundred units (her centre line halfway between her sides, the drawing
 * being level); heights from its side view, at 5.06 pixels to the foot of the enlarged cut along her 620 feet 7
 * inches. It shows her at the end of the First World War: her hull, turrets, funnel, bridge and masts are as she
 * fought the Second, but the flying-off platforms on B and X turrets were gone by then, and the high-angle guns,
 * pom-poms and radar she had by 1941 are not in it, and are not added here. What the drawing shows that the record
 * leaves out is listed (`leftOut`).
 */

/** One of her 15-inch twin turrets: the drawing draws the four alike, the after two trained aft. */
function fifteenInch(at: number, dir: 0 | 180, z0: number, barbetteZ: number, z: number, barrelZ: number, muzzle: number): Part {
  // Y turret's outline, from its face aft to its back, as offsets from its barbette's centre.
  const shape: [number, number][] = [[-2.5, 1.3], [-2.0, 2.0], [-1.2, 2.4], [0, 2.48], [2.8, 2.0], [3.6, 1.7], [3.7, 1.0]]
  const half = shape.map(([dx, y]): Point => [Math.round((at + (dir === 180 ? dx : -dx)) * 100) / 100, y])
  return { kind: 'turret', dir, half: dir === 180 ? half : half.reverse(), barbette: [at, 2.48], barrels: [-0.67, 0.67], muzzle, z0, barbetteZ, z, barrelZ }
}

/** A boat in her crutches: from x to x, from y to y. */
function boat(x0: number, x1: number, y0: number, y1: number, z0: number, z: number): Part {
  return { kind: 'block', oval: [x0, x1, y0, y1], z0, z, colour: 'boat', mirror: true }
}

const HULL: Point[] = [[0, 0], [2, 2.01], [4, 3], [6, 3.68], [10, 4.87], [12, 5.38], [16, 6.15], [20, 6.74], [24, 7.13], [28, 7.38], [32, 7.51], [66, 7.45], [68, 7.2], [72, 6.8], [76, 6.3], [80, 5.91], [84, 5.4], [88, 4.75], [90, 4.3], [92, 3.79], [94, 3.2], [96, 2.44], [98, 1.52], [100, 0.11]]

export const revenge: ShipRecord = {
  name: 'Revenge (Royal Sovereign) class',
  asOf: '1918',
  planLengthFt: 620.6,
  // Her hull as the drawing's outline, without the boats and booms drawn out over her side amidships.
  hull: HULL,
  hullZ: 18.5,
  parts: [
    // Her upper deck aft, 18.5 feet up, and the forecastle deck from abreast the mainmast to the stem, 28.4 feet
    // up and rising to 31 at the bow: both planked. The forecastle's after end is set in from her side, stepping
    // out to it abreast the mainmast.
    { kind: 'deck', id: 'quarterdeck', surface: 'planking', z0: 16, z: 18.5, hull: { from: 0, to: 40, inset: 0.05 } },
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'planking',
      z0: 18.5,
      z: 28.4,
      half: [[32.75, 0], [32.75, 5.75], [35.9, 5.75], [36.8, 6.47], [39.3, 6.47], [39.9, 7.35], ...HULL.filter(([x]) => x > 40).map(([x, y]): Point => [x, Math.max(0, y - 0.04)])],
    },
    // The steel rim round her stern.
    { kind: 'block', poly: [[0, 0], [2, 2.01], [4, 3], [6.6, 3.82], [6.6, 3.55], [4, 2.7], [2, 1.7], [0.6, 0], [2, -1.7], [4, -2.7], [6.6, -3.55], [6.6, -3.82], [4, -3], [2, -2.01]], z0: 16, z: 18.8, colour: 'steel' },
    // Her four 15-inch twin turrets: Y on the upper deck and X superfiring over it, trained aft; B superfiring
    // over A forward. Their roofs 30, 40, 50 and 40.7 feet up, from the side view.
    fifteenInch(21.2, 180, 18.5, 24.5, 30, 27, 14.5),
    fifteenInch(28.7, 180, 18.5, 34.5, 40, 37, 22.2),
    fifteenInch(69.3, 0, 28.4, 42.3, 50, 46, 75.8),
    fifteenInch(76.9, 0, 28.4, 36, 40.7, 35.7, 83.65),
    // The superstructure deck over the forecastle, 37.5 feet up, from its pointed after end round the mainmast to
    // the bridge, stepping in abreast the funnel.
    {
      kind: 'block',
      id: 'superstructure',
      half: [[33.15, 0], [33.15, 1.44], [42.8, 6.7], [51.8, 6.7], [52.2, 4.07], [56.0, 4.07], [56.2, 5.43], [59.0, 5.2], [66.0, 2.6], [66.0, 0]],
      z0: 28.4,
      z: 37.5,
      colour: 'steel',
      receives: true,
    },
    // Her after searchlight platform on its centre line, and the skylight abaft the funnel.
    { kind: 'block', circle: [34.3, 0, 0.75], z0: 37.5, z: 41, colour: 'upper', receives: true },
    { kind: 'block', rect: [44.1, 46.2, -0.75, 0.75], z0: 37.5, z: 40, colour: 'upper', receives: true },
    // The mainmast, a tripod, its spotting top 113 feet up and its topmast to 150; the boat derrick on the centre
    // line forward of it.
    { kind: 'mast', x: 38.4, y: 0, legs: [[37.4, -0.5], [37.4, 0.5]], z: 150, platform: 1.0, platformZ: 113 },
    { kind: 'jib', from: [38.6, 0], to: [49.0, 0], z: 52, width: 0.2 },
    // Her boats on the superstructure deck.
    boat(38.9, 46.1, 2.2, 3.5, 37.5, 42),
    boat(41.2, 45.9, 0.9, 1.9, 37.5, 41.5),
    // Two of her 3-inch high-angle guns on the superstructure deck, trained ahead.
    { kind: 'gun', x: 43.4, y: 5.37, r: 0.35, dir: 0, length: 1.4, z: 40, mirror: true },
    // The funnel, its cap 85 feet up, with the casing at its after side; a searchlight a side on its tower forward
    // of it.
    { kind: 'block', rect: [49.1, 50.9, -0.85, 0.85], z0: 37.5, z: 60, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [50.8, 54.7, -1.28, 1.28], z: 85, grating: true },
    { kind: 'tub', x: 50.9, y: 2.0, r: 1.03, z0: 37.5, z: 49, mirror: true },
    { kind: 'searchlight', x: 50.9, y: 2.0, r: 0.45, z: 50, mirror: true },
    // Small guns forward of the funnel.
    { kind: 'gun', x: 52.6, y: 2.9, r: 0.2, dir: 0, length: 0.8, z: 41, mirror: true },
    { kind: 'gun', x: 54.4, y: 3.3, r: 0.2, dir: 0, length: 0.8, z: 41, mirror: true },
    // The two 6-inch guns on the forecastle deck abreast the bridge, behind their shields.
    { kind: 'mount', rect: [53.3, 54.6, -6.87, -5.5], dir: 0, barrels: [[54.6, -6.2]], length: 1.4, z: 34, mirror: true },
    // The bridge: its broad foot on the superstructure deck to 44.5 feet, the chart house to 53.4 and the compass
    // platform to 59.3; the foremast, a tripod, rising through it to its spotting top at 128 and its topmast at
    // 150, with the searchlight platform abaft it at 88; and the conning tower forward.
    { kind: 'block', half: [[55.9, 0], [55.9, 3.7], [57.2, 3.9], [64.0, 2.8], [65.2, 1.9], [65.4, 0]], z0: 37.5, z: 44.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [56.8, 60.5, -2.4, 2.4], z0: 44.5, z: 53.4, colour: 'upper', receives: true },
    { kind: 'block', rect: [57.0, 59.8, -1.4, 1.4], z0: 53.4, z: 59.3, colour: 'upperLight', receives: true },
    { kind: 'block', half: [[61.4, 0], [61.4, 1.6], [62.4, 1.9], [64.0, 1.9], [64.8, 1.2], [64.8, 0]], z0: 37.5, z: 47.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [59.4, 61.0, -0.8, 0.8], z0: 80, z: 88, colour: 'upperLight', receives: true },
    { kind: 'mast', x: 57.4, y: 0, legs: [[56.4, -0.6], [56.4, 0.6]], z: 150, platform: 1.1, platformZ: 128 },
    // The 6-inch guns of her upper-deck battery, in their casemates under the forecastle's edge: the forward
    // pair trained ahead along her side, and the after two a side trained aft, as the drawing draws their barrels.
    { kind: 'casemate', x: 61.4, y: 7.35, dir: 0, length: 3.6, z0: 21, z: 25, mirror: true },
    { kind: 'casemate', x: 65.4, y: 7.28, dir: 0, length: 0.9, z0: 21, z: 25, mirror: true },
    { kind: 'casemate', x: 36.05, y: 5.94, dir: 180, length: 0.9, z0: 21, z: 25, mirror: true },
    { kind: 'casemate', x: 39.5, y: 6.97, dir: 180, length: 1.0, z0: 21, z: 25, mirror: true },
    // Her boats in their crutches on the forecastle deck amidships.
    boat(47.3, 51.9, 7.0, 7.95, 28.4, 32),
    // The forecastle's breakwater, and the cable gear forward with its capstans.
    { kind: 'block', poly: [[80.0, -5.2], [83.8, -2.48], [83.8, 2.48], [80.0, 5.2], [79.8, 5.0], [83.5, 2.35], [83.5, -2.35], [79.8, -5.0]], z0: 28.4, z: 31.5, colour: 'steel' },
    { kind: 'block', circle: [85.05, -1.4, 0.45], z0: 29.4, z: 31, colour: 'upperLight' },
    { kind: 'block', circle: [85.05, 1.4, 0.45], z0: 29.4, z: 31, colour: 'upperLight' },
    { kind: 'block', circle: [84.5, 3.0, 0.5], z0: 29.4, z: 31, colour: 'upperLight' },
    { kind: 'block', circle: [88.4, 0, 0.6], z0: 29.4, z: 31, colour: 'upper' },
  ],
  leftOut: [
    { what: 'the flying-off platforms for aircraft on the roofs of B and X turrets, over their barrels', at: [22.2, 75.8, -1.6, 1.6], source: 'removed after the First World War (her written record), before the war the game plays' },
    { what: 'the round ventilators, bollards, fairleads, hatches, ladders, cables and booms about her decks and sides, and the small fittings on her superstructure', at: [0, 100, -8, 8], source: 'too small to draw at any scale the chart shows her' },
  ],
}
