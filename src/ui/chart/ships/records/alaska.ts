import type { Part, ShipRecord } from '../record.ts'

/**
 * Alaska and Guam as completed in 1944-45, from the US Navy's recognition drawing of the class of about 1945 on
 * Wikimedia Commons ("Alaska class drawings.jpg", public domain; `art/plans/README.md`): a profile and plan in black
 * line, the turrets and mounts printed solid, at under one pixel to the foot. It is small, so it was enlarged fivefold
 * and every outline and station here is measured off its pixels, which `scripts/tracePlan.ts` fits to the record's
 * hundred units, her length overall of 808 feet: her three triple 12-inch turrets, six twin 5-inch mounts, fourteen
 * 40 mm quadruple mounts in their tubs, the oval tubs of her paired 20 mm guns, the funnel with its grating, the
 * towers and the catapults. Heights are from its profile, at 0.86 pixels to the foot above the waterline it draws,
 * and so are good to two or three feet (4.3 pixels to the foot in the enlarged file, its waterline at row 649).
 *
 * The drawing stays her source (11 December 2026): Commons has the class's booklet of general plans of July 1943
 * (DPLA), but as an inboard and outboard profile only, its deck plans not among the NARA sheets there, and the
 * Bureau of Ships' camouflage sheets (Measure 32, Designs 1D and 7C) draw her plan under the pattern's paint, too
 * faintly to trace. The fittings amidships are her two catapults, and the cranes are the pair beside the funnel.
 */

/** A twin 5-inch mount: its body from x to x and y to y, trained ahead (0) or astern (180), its barrels `length` long. */
function twin(x0: number, x1: number, y0: number, y1: number, dir: 0 | 180, length: number, z: number, mirror: boolean): Part {
  const face = dir === 0 ? x1 : x0
  const middle = (y0 + y1) / 2
  return { kind: 'mount', rect: [x0, x1, y0, y1], dir, barrels: [[face, middle - 0.35], [face, middle + 0.35]], length, z, mirror }
}

/** A quadruple 40 mm mount in its round tub, trained ahead or astern as drawn. */
function quad(x: number, y: number, r: number, deck: number, dir: 0 | 180, mirror = true): Part[] {
  const face = dir === 0 ? x + 0.4 : x - 0.4
  return [
    { kind: 'block', circle: [x, y, r], z0: deck, z: deck + 4, colour: 'steel', receives: true, mirror },
    { kind: 'mount', rect: [x - 0.4, x + 0.4, y - 0.7, y + 0.7], dir, barrels: [[face, y - 0.4], [face, y - 0.13], [face, y + 0.13], [face, y + 0.4]], length: 0.45, z: deck + 6, mirror },
  ]
}

/** An oval tub with a pair of 20 mm guns, at x, y on a deck `deck` feet up. */
function twenty(x: number, y: number, deck: number): Part[] {
  return [
    { kind: 'block', oval: [x - 1.15, x + 1.15, y - 0.55, y + 0.55], z0: deck, z: deck + 3, colour: 'steel', receives: true, mirror: true },
    { kind: 'gun', x: x - 0.5, y, r: 0.15, dir: y > 0 ? 90 : -90, length: 0.3, z: deck + 4, mirror: true },
    { kind: 'gun', x: x + 0.5, y, r: 0.15, dir: y > 0 ? 90 : -90, length: 0.3, z: deck + 4, mirror: true },
  ]
}

export const alaska: ShipRecord = {
  name: 'Alaska class',
  asOf: '1944 to 1945, as the US Navy recognition drawing of about 1945 shows her',
  planLengthFt: 808,
  // Her hull as the tracer outlines it.
  hull: [[0, 0], [0.25, 1.82], [0.5, 2.24], [1, 2.65], [1.5, 2.8], [3, 2.98], [4.5, 3.3], [6, 3.52], [8, 3.91], [10, 4.15], [11.5, 4.42], [13.5, 4.63], [15, 4.78], [16.25, 4.92], [18, 5.13], [20.5, 5.22], [23, 5.35], [25, 5.49], [27.5, 5.58], [30.75, 5.71], [33, 5.74], [43.75, 5.71], [49.25, 5.71], [54.25, 5.64], [56.25, 5.51], [58, 5.49], [60, 5.32], [61.5, 5.28], [63.25, 5.21], [65.75, 5.05], [68.5, 4.84], [70.75, 4.63], [72.75, 4.42], [74, 4.29], [76, 4.07], [78.25, 3.91], [80, 3.7], [81.75, 3.47], [84.25, 3.18], [85.75, 2.91], [87.25, 2.78], [89.5, 2.55], [91, 2.35], [93, 2.04], [94.5, 1.77], [96, 1.41], [97.75, 0.99], [99, 0.57], [99.75, 0.26], [100, 0]],
  hullZ: 22,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 22, z: 25, hull: { from: 0, to: 100, inset: 0.1 } },
    // The main battery: three triple 12-inch turrets, each house with its rangefinder's hoods at the back; the
    // second turret's barrels drawn reaching out over the first's roof.
    { kind: 'turret', dir: 180, half: [[22.9, 1.2], [23.5, 1.75], [26.4, 1.75], [26.4, 2.65], [27.4, 2.65], [27.5, 1.6], [27.7, 0]], barbette: [25.6, 1.8], barrels: [-0.91, 0, 0.91], muzzle: 18.9, z0: 25, barbetteZ: 26, z: 33, barrelZ: 29 },
    { kind: 'turret', dir: 0, half: [[64.3, 0], [64.5, 1.6], [64.9, 2.65], [66.3, 2.65], [66.4, 1.75], [68.6, 1.75], [69.2, 1.2]], barbette: [66.8, 1.8], barrels: [-0.91, 0, 0.91], muzzle: 73.0, z0: 25, barbetteZ: 33, z: 40, barrelZ: 36 },
    { kind: 'turret', dir: 0, half: [[70.6, 0], [70.7, 1.6], [70.8, 2.65], [71.8, 2.65], [71.9, 1.75], [75.3, 1.75], [75.9, 1.2]], barbette: [73.2, 1.8], barrels: [-0.91, 0, 0.91], muzzle: 79.1, z0: 25, barbetteZ: 26, z: 33, barrelZ: 29 },
    // The superstructure deck (01) under her towers and the 5-inch mounts, from abaft the after tower to the
    // forward 5-inch mount, and the houses on it.
    { kind: 'block', id: 'level01', half: [[30.9, 0], [30.9, 3.2], [32.0, 4.4], [44.8, 4.4], [44.8, 3.9], [54.5, 3.9], [56.0, 3.8], [63.4, 3.8], [64.2, 2.5], [64.2, 0]], z0: 25, z: 33, colour: 'steel', receives: true },
    { kind: 'block', id: 'afterHouse', half: [[31.2, 0], [31.2, 1.2], [37.8, 1.2], [37.8, 0]], z0: 33, z: 45, colour: 'upper', receives: true },
    { kind: 'block', id: 'forwardHouse', half: [[50.0, 0], [50.0, 2.4], [58.5, 2.4], [60.5, 1.5], [60.5, 0]], z0: 33, z: 47, colour: 'upper', receives: true },
    // Her six twin 5-inch mounts: one on the centre line fore and aft, firing over the turrets, and two a side,
    // the after ones trained astern and the forward ones ahead, as drawn.
    twin(28.3, 30.3, -1.05, 1.05, 180, 0.7, 41, false),
    twin(60.7, 63.0, -0.9, 1.2, 0, 1.2, 51, false),
    twin(37.1, 39.7, -5.6, -3.6, 180, 0.7, 40, true),
    twin(55.3, 57.4, -5.4, -3.4, 0, 0.6, 40, true),
    // Fourteen quadruple 40 mm mounts in their tubs: two at her stern, two on the quarterdeck, four round the
    // after tower, five round the forward one and one in her bow.
    ...quad(1.35, -1.55, 1.05, 25, 180),
    ...quad(10.0, -2.45, 1.1, 25, 180),
    ...quad(32.9, -3.1, 1.1, 33, 180),
    ...quad(35.7, -2.65, 1.1, 45, 180),
    ...quad(54.6, -2.65, 1.1, 47, 0),
    ...quad(59.6, -1.95, 1.1, 33, 0),
    ...quad(59.2, 0, 1.0, 47, 0, false),
    ...quad(96.2, -0.5, 1.05, 30, 0, false),
    // The oval tubs of her paired 20 mm guns along her sides.
    ...twenty(17.85, -3.95, 25),
    ...twenty(30.6, -4.5, 25),
    ...twenty(35.1, -5.0, 33),
    ...twenty(41.1, -5.2, 33),
    ...twenty(43.4, -5.2, 33),
    ...twenty(59.7, -4.65, 25),
    ...twenty(67.75, -4.05, 25),
    ...twenty(85.3, -2.2, 28),
    // The after tower, its director and the pole mainmast.
    { kind: 'block', oval: [34.2, 37.2, -1.0, 1.0], z0: 45, z: 60, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [35.0, 36.4, -0.6, 0.6], z0: 60, z: 67, colour: 'upperLight' },
    { kind: 'mast', x: 38.5, y: 0, legs: [], z: 80, platform: 0.3, platformZ: 72 },
    // The funnel, its grating across its mouth.
    { kind: 'funnel', capsule: [41.1, 43.8, -0.85, 0.85], z: 92, grating: true, blackTop: true },
    // The catapults a side amidships, from 45.6 to 54.3, each on its turntable a third of the way along: catapults,
    // not cranes, as the profile shows them, long and low at the deck's height (a crane stands tall), and as
    // photographs of her show them (Commons, "Forward superstructure and aircraft catapult of USS Alaska (CB-1) circa
    // 1945"), and as the Bureau of Ships' camouflage sheet for the class (Measure 32, Design 7C) draws them.
    { kind: 'catapult', x0: 45.6, x1: 54.3, y: -4.75, width: 0.35, z: 27 },
    { kind: 'catapult', x0: 45.6, x1: 54.3, y: 4.75, width: 0.35, z: 27 },
    { kind: 'tub', x: 48.8, y: 4.75, r: 0.7, z0: 25, z: 28, mirror: true },
    // The aircraft cranes, one a side of the funnel: each kingpost a lattice standing to 87 feet in the profile, its
    // boom stowed reaching aft and outboard, drawn on the plan as the chained line from 41.0 to 36.5 and raised at its
    // head to about 59 feet.
    { kind: 'block', circle: [41.0, 2.45, 0.3], z0: 33, z: 87, colour: 'upper', mirror: true },
    { kind: 'jib', from: [41.0, 2.45], to: [36.5, 3.75], z: 59, width: 0.2 },
    { kind: 'jib', from: [41.0, -2.45], to: [36.5, -3.75], z: 59, width: 0.2 },
    // The forward tower: its levels to the bridge, the director tower and the main director at the top, the
    // foremast.
    { kind: 'block', half: [[50.9, 0], [50.9, 1.4], [53.7, 1.4], [53.7, 0]], z0: 47, z: 62, colour: 'upperLight', receives: true },
    { kind: 'block', half: [[51.2, 0], [51.2, 1.2], [53.4, 1.2], [53.4, 0]], z0: 62, z: 70, colour: 'upperLight', receives: true },
    { kind: 'block', oval: [51.5, 53.2, -0.9, 0.9], z0: 70, z: 98, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [51.7, 53.0, -0.7, 0.7], z0: 98, z: 106, colour: 'upperLight' },
    { kind: 'mast', x: 49.6, y: 0, legs: [], z: 142, platform: 0.6, platformZ: 128 },
  ],
}
