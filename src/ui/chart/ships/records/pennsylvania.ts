import type { Part, ShipRecord } from '../record.ts'

/**
 * Pennsylvania and Arizona, from the Bureau of Ships' drawing of Pennsylvania prepared about 1943 as the base for
 * her camouflage designs, on Wikimedia Commons ("USS Pennsylvania (BB-38) drawing 1943.PNG", public domain;
 * `art/plans/README.md`): profile, plan and end elevations in fine black line, about two pixels to the foot. It is
 * far fuller and truer than the line diagram of the "Arizona class" in FM 30-50 of October 1941 the record was first
 * read from. Every outline and station here is measured off its pixels, which `scripts/tracePlan.ts` fits to the
 * record's hundred units, her length overall of 608 feet; heights from its profile, at about 3.97 pixels to the
 * foot in the enlarged cut above the waterline it draws.
 *
 * The game's Pennsylvania is as of December 1941 (`src/data/classes/pennsylvania.json`), and Arizona was lost that
 * month as she then was; but no drawing of the ship as she was in 1941 is as good, so the record shows her as
 * rebuilt in 1942-43, and says so: her twelve 5-inch casemate guns and eight open 5-inch AA guns replaced by eight
 * twin 5-inch/38 mounts on a widened superstructure deck, her mainmast cut down to a pole, a tower bridge in place
 * of the old one on her tripod foremast, and tubs for 40 mm and 20 mm guns all over her. The drawing draws the tubs
 * empty, and so does the record.
 */

/** A twin 5-inch mount trained out to port, its body from x to x and y to y, its barrels at x0 and x1 reaching out to y. */
function twin(x0: number, x1: number, y0: number, y1: number, guns: [number, number], reach: number): Part {
  return { kind: 'mount', rect: [x0, x1, y0, y1], dir: -90, barrels: [[guns[0], y0], [guns[1], y0]], length: y0 - reach, z: 44, mirror: true }
}

/** A round tub for light guns: its middle, its radius, the deck it stands on and its top. */
function tub(x: number, y: number, r: number, z0: number, z: number, mirror = true): Part {
  return { kind: 'block', circle: [x, y, r], z0, z, colour: 'steel', receives: true, mirror }
}

export const pennsylvania: ShipRecord = {
  name: 'Pennsylvania class',
  asOf: 'about 1943, as rebuilt in 1942-43 (the drawing), not as in 1941',
  planLengthFt: 608,
  // Her hull as the drawing outlines it, the tubs and gun barrels drawn out over her side taken off.
  hull: [[0, 0], [0.25, 0.92], [1.0, 1.5], [2.0, 1.7], [3.25, 1.86], [4.75, 2.64], [6, 3.24], [8, 4.06], [10, 4.76], [12.5, 5.43], [14.25, 5.83], [16, 6.2], [18.75, 6.63], [21, 6.96], [23, 7.15], [25, 7.34], [28.5, 7.62], [32, 7.78], [36.5, 7.89], [39.75, 7.9], [43.75, 8.33], [50, 8.36], [61, 8.4], [62, 7.79], [66.25, 7.68], [69.75, 7.44], [72, 7.27], [74.5, 7.07], [77.25, 6.71], [79, 6.42], [81, 6.09], [83, 5.72], [85, 5.31], [86.5, 4.92], [88, 4.47], [90.5, 3.67], [91, 3.55], [95.25, 3.55], [96.25, 3.1], [99.25, 1.45], [99.75, 0.94], [100, 0]],
  hullZ: 18,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 18, z: 21, hull: { from: 0, to: 100, inset: 0.1 } },
    // The forecastle deck, from just abaft the mainmast to her bow, as the profile steps up to it.
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 21, z: 27, hull: { from: 36.8, to: 100, inset: 0.15 } },
    // The platform across her stern.
    { kind: 'block', half: [[0, 0], [0.3, 1.3], [1.0, 2.0], [1.7, 2.3], [2.3, 2.0], [2.6, 1.4], [2.6, 0]], z0: 18, z: 21.5, colour: 'steel', receives: true },
    // The aircraft crane on her quarterdeck, its base ring and its jib laid aft.
    { kind: 'block', circle: [9.8, 0, 0.85], z0: 21, z: 30, colour: 'upper', receives: true },
    { kind: 'jib', from: [9.8, 0], to: [1.5, 0], z: 50 },
    // The main battery: four triple 14-inch turrets, the inner pair firing over the outer, each house's face rounded
    // as drawn; the superfiring turrets' barrels drawn reaching out over the roofs of the turrets before them.
    { kind: 'turret', dir: 180, half: [[19.3, 1.2], [20.0, 2.3], [21.0, 2.75], [22.3, 2.75], [23.2, 2.0], [26.0, 1.85], [26.0, 0]], barbette: [23.0, 2.4], barrels: [-0.75, 0, 0.75], muzzle: 14.2, z0: 21, barbetteZ: 23, z: 31, barrelZ: 27 },
    { kind: 'turret', dir: 180, half: [[27.1, 1.3], [27.6, 2.2], [28.6, 2.75], [32.5, 2.75], [33.6, 2.0], [33.9, 0]], barbette: [31.0, 2.4], barrels: [-0.75, 0, 0.75], muzzle: 21.7, z0: 21, barbetteZ: 33, z: 42, barrelZ: 37 },
    { kind: 'turret', dir: 0, half: [[66.7, 0], [66.8, 1.4], [67.6, 2.3], [68.6, 2.55], [71.0, 2.55], [72.0, 1.65]], barbette: [69.4, 2.4], barrels: [-0.75, 0, 0.75], muzzle: 77.1, z0: 27, barbetteZ: 42, z: 52, barrelZ: 47 },
    { kind: 'turret', dir: 0, half: [[73.0, 0], [73.0, 1.6], [74.0, 2.0], [76.0, 2.55], [78.5, 2.55], [79.6, 1.65]], barbette: [76.0, 2.4], barrels: [-0.75, 0, 0.75], muzzle: 84.7, z0: 27, barbetteZ: 29, z: 38, barrelZ: 33 },
    // Three small tubs on the third turret's roof.
    tub(30.6, 0, 0.85, 42, 45, false),
    tub(32.0, 1.65, 0.9, 42, 45),
    // The superstructure deck, carried out to her sides between the mainmast and the bridge, and the deckhouse
    // down its middle.
    { kind: 'block', id: 'superstructure', half: [[39.9, 0], [39.9, 4.4], [43.2, 4.4], [43.2, 8.0], [61.8, 8.0], [62.5, 7.2], [62.5, 4.5], [65.5, 3.0], [65.5, 0]], z0: 27, z: 35, colour: 'steel', receives: true },
    { kind: 'block', id: 'house', half: [[43.5, 0], [43.5, 3.4], [57.3, 3.4], [57.3, 0]], z0: 35, z: 43, colour: 'upper', receives: true },
    // The eight twin 5-inch/38 mounts, four a side on the superstructure deck, trained out abeam as drawn.
    twin(44.2, 46.7, -6.2, -3.45, [44.8, 46.0], -7.6),
    twin(49.5, 52.0, -7.6, -5.0, [50.1, 51.3], -8.9),
    twin(54.65, 57.2, -7.6, -4.9, [55.3, 56.5], -8.9),
    twin(60.0, 62.5, -7.6, -4.6, [60.9, 61.9], -8.9),
    // The tubs for her ten quadruple 40 mm mounts: by the third turret, abreast the after superstructure, at the
    // superstructure deck's after corners, and four forward round the second turret.
    tub(31.2, -5.0, 1.35, 21, 26),
    tub(38.2, -4.3, 1.45, 27, 32),
    tub(41.3, -7.25, 1.45, 27, 32),
    tub(65.5, -3.85, 1.3, 35, 40),
    tub(69.5, -5.0, 1.7, 27, 32),
    // The smaller tubs of her 20 mm guns and directors.
    tub(34.3, -3.8, 0.6, 21, 25),
    tub(42.75, -5.0, 0.75, 35, 38),
    tub(42.4, -3.3, 0.55, 35, 38),
    tub(48.2, -5.6, 0.8, 35, 38),
    tub(53.3, -6.7, 0.8, 35, 38),
    tub(16.0, -1.25, 0.3, 21, 24, false),
    tub(17.2, 1.56, 0.3, 21, 24, false),
    // Two lens-shaped platforms abaft the after superstructure.
    { kind: 'block', oval: [34.3, 37.0, -2.8, -1.6], z0: 27, z: 31, colour: 'steel', receives: true, mirror: true },
    // The after superstructure, its director and the two tubs on it, and the mainmast cut down to a pole.
    { kind: 'block', half: [[36.5, 0], [36.5, 1.8], [37.3, 2.1], [40.6, 2.1], [42.0, 1.0], [42.0, 0]], z0: 27, z: 50, colour: 'upper', receives: true },
    tub(37.8, -1.2, 0.75, 50, 53, false),
    tub(38.4, 1.0, 0.75, 50, 53, false),
    { kind: 'block', oval: [38.6, 41.0, -0.9, 0.9], z0: 50, z: 66, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [39.0, 40.6, -0.6, 0.6], z0: 66, z: 75, colour: 'upperLight' },
    { kind: 'mast', x: 42.4, y: 0, legs: [], z: 104, platform: 1.0, platformZ: 98 },
    // Her single funnel.
    { kind: 'funnel', oval: [52.0, 54.9, -1.45, 1.45], z: 81 },
    // The bridge, built up in levels round the tripod foremast to the main battery's director at the top.
    { kind: 'block', id: 'bridge', half: [[53.3, 0], [53.3, 4.0], [55.0, 5.3], [57.3, 5.3], [57.3, 4.0], [60.5, 3.0], [61.5, 1.5], [61.5, 0]], z0: 35, z: 47, colour: 'upper', receives: true },
    { kind: 'block', half: [[55.5, 0], [55.5, 3.0], [60.5, 2.0], [60.5, 0]], z0: 47, z: 57, colour: 'upperLight', receives: true },
    { kind: 'block', half: [[56.0, 0], [56.0, 3.6], [60.5, 2.4], [61.5, 1.2], [61.5, 0]], z0: 57, z: 66, colour: 'upperLight', receives: true },
    { kind: 'block', oval: [57.2, 60.5, -1.6, 1.6], z0: 66, z: 88, colour: 'upperLight', receives: true },
    { kind: 'block', oval: [57.6, 60.0, -1.2, 1.2], z0: 88, z: 105, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [57.8, 59.6, -0.9, 0.9], z0: 105, z: 114, colour: 'upperLight' },
    { kind: 'block', rect: [58.0, 59.4, -0.7, 0.7], z0: 114, z: 123, colour: 'upperLight' },
    { kind: 'mast', x: 58.7, y: 0, legs: [[61.0, -1.6], [61.0, 1.6]], z: 133, platform: 0.5, platformZ: 123 },
  ],
  leftOut: [
    { what: 'the small wedge-shaped fittings along her sides aft', at: [7, 17, -6.5, 6.5], source: 'too small to draw at any scale the chart shows her' },
    { what: 'the line of the knuckle forward of the first turret', at: [80, 97, -5.5, 5.5], source: 'a line on her side, not a deck or fitting' },
    { what: 'the lockers drawn by the 40 mm tubs forward', at: [63.5, 67.5, -6.6, 6.6], source: 'too small to draw at any scale the chart shows her' },
  ],
}
