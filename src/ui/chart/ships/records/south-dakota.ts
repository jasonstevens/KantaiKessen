import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * South Dakota in early 1943, from the plan and side view on her sheet in the Recognition Pictorial Manual of Naval
 * Vessels, FM 30-50 of 1943 (`art/plans/README.md`), redone as a full tracing on 11 December 2026: no larger plan of
 * the class (her builder's booklet of general plans) is on Wikimedia Commons or elsewhere in the public domain online.
 * The plan is a line drawing at about 1.8 pixels to the foot, the turrets and the 5-inch mounts' shields printed solid.
 * Every outline and station here is measured off its pixels, ink run by ink run across her at each station and as the
 * regions the ink closes, which `scripts/tracePlan.ts` fits to the record's hundred units, her length of 680 feet:
 * the hull, the superstructure deck reaching nearly to her sides and the 02 level with the sponsons of its upper
 * mounts, the gun houses with the hoods of their rangefinders, her eight twin 5-inch mounts (her sisters carried ten)
 * at their shields, the tubs of her quadruple 40 mm guns (one on the after turret's roof), the funnel, the tower,
 * the catapults, the crane and the breakwater. The drawing makes her beam a little wider than her 108 feet, and the
 * record follows it. Heights are from the side view, at 2.83 pixels to the foot above its waterline. What the plan
 * draws that the record leaves out is listed (`leftOut`).
 */

/** A twin 5-inch mount as the plan draws it: its shield from x to x and y to y, its barrels leaving the face at `barrels`, trained ahead (0) or astern (180). */
function twin(x0: number, x1: number, y0: number, y1: number, barrels: [number, number], length: number, dir: 0 | 180, z: number): Part {
  const face = dir === 0 ? x1 : x0
  return { kind: 'mount', rect: [x0, x1, y0, y1], dir, barrels: barrels.map((y): Point => [face, y]), length, z, mirror: true }
}

/** The breakwater forward of the first turret: a band bowed forward, its apex on the centre line. */
const BREAKWATER: Point[] = (() => {
  const front: Point[] = []
  const back: Point[] = []
  for (let i = -4; i <= 4; i++) {
    const y = (i / 4) * 4
    const x = 79.6 - 1.4 * (y / 4) ** 2
    front.push([x, y])
    back.unshift([x - 0.35, y])
  }
  return [...front, ...back]
})()

export const southDakota: ShipRecord = {
  name: 'South Dakota class',
  asOf: 'as in the manual of 1943',
  planLengthFt: 680,
  // Her outline as the plan draws it, the mean of her two sides.
  hull: [
    [0, 1.5], [0.3, 2.7], [1, 3.6], [2, 3.9], [4, 4.5], [6, 5.4], [8, 6.1], [10, 6.65], [12, 7], [14, 7.3], [16, 7.55], [18, 7.75],
    [20, 7.95], [22, 8.2], [24, 8.2], [26, 8.3], [30, 8.4], [36, 8.4], [40, 8.45], [44, 8.45], [48, 8.45], [52, 8.4], [54, 8.3],
    [56, 8.2], [58, 8], [60, 7.9], [62, 7.6], [64, 7.35], [66, 7.1], [68, 6.8], [70, 6.45], [72, 6.1], [74, 5.75], [76, 5.45],
    [78, 5.25], [80, 4.9], [82, 4.55], [84, 4.25], [86, 4.25], [88, 3.85], [90, 3.4], [92, 3.15], [94, 2.85], [96, 2.4], [97, 2.1],
    [98, 1.75], [99, 1.3], [99.5, 0.9], [99.9, 0],
  ],
  hullZ: 16,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 16, z: 20, hull: { from: 0, to: 99.9, inset: 0.15 } },
    // The main battery: three triple 16-inch turrets, the second firing over the first, each with the hoods of its
    // rangefinder standing out at the back, as the plan prints them solid; the barrels where they leave each face.
    { kind: 'turret', dir: 180, half: [[23.7, 1.6], [24, 2.4], [25.6, 3], [28.6, 3], [28.7, 3.5], [29.7, 3.5], [29.8, 2.6], [30.5, 1.6], [30.5, 0]], barbette: [27.2, 2.7], barrels: [-1.5, 0, 1.5], muzzle: 17.8, z0: 20, barbetteZ: 23, z: 32, barrelZ: 28 },
    { kind: 'turret', dir: 0, half: [[59.3, 0], [59.3, 2.9], [60, 3.4], [61.2, 3.4], [61.3, 2.9], [64, 2.95], [65.8, 2.6], [66.4, 1.8], [66.4, 1.2]], barbette: [62.6, 2.7], barrels: [-1.5, 0, 1.5], muzzle: 72.2, z0: 29, barbetteZ: 33, z: 44, barrelZ: 39 },
    { kind: 'turret', dir: 0, half: [[69.8, 0], [69.8, 2.9], [70.2, 3.3], [71.1, 3.3], [71.2, 2.9], [74, 3], [75.8, 2.6], [76.6, 1.8], [76.6, 1.2]], barbette: [73, 2.7], barrels: [-1.5, 0, 1.5], muzzle: 82.3, z0: 20, barbetteZ: 23, z: 32, barrelZ: 28 },
    // The quadruple 40 mm mount in its tub on the after turret's roof.
    { kind: 'tub', x: 29.3, y: 0.2, r: 1.2, z0: 32, z: 36 },
    // The breakwater bowed across the forecastle ahead of the first turret, with the two small rings on it.
    { kind: 'block', poly: BREAKWATER, z0: 20, z: 24, colour: 'steel' },
    { kind: 'block', circle: [79.1, 1.15, 0.35], z0: 20, z: 25, colour: 'steel', mirror: true },
    // On her quarterdeck: the aircraft crane at the stern, the two catapults angled out from the centre line, and the
    // hatch between them.
    { kind: 'jib', from: [0.7, 0.3], to: [7.5, 0.3], z: 52 },
    { kind: 'block', poly: [[3.3, 3], [13.1, 5.9], [13, 6.8], [3.3, 4]], z0: 20, z: 25, colour: 'steel', receives: true },
    { kind: 'block', poly: [[3.4, -3], [13.2, -5.9], [13.1, -6.8], [3.4, -4.1]], z0: 20, z: 25, colour: 'steel', receives: true },
    { kind: 'hatch', on: 'main', rect: [13.4, 16.6, -1.45, 1.5] },
    // The tubs of her quadruple 40 mm guns on the main deck, at the stern, abreast the after superstructure, forward
    // of it and at the bow, with the small rings of their directors beside them.
    { kind: 'tub', x: 1.45, y: 2.95, r: 1.45, z0: 20, z: 25, mirror: true },
    { kind: 'block', circle: [2.6, 1.15, 0.45], z0: 20, z: 24, colour: 'steel', mirror: true },
    { kind: 'tub', x: 34.35, y: 6.2, r: 1.5, z0: 20, z: 25, mirror: true },
    { kind: 'tub', x: 57.65, y: 6.25, r: 1.5, z0: 20, z: 25, mirror: true },
    { kind: 'tub', x: 86.45, y: 2.75, r: 1.45, z0: 20, z: 26, mirror: true },
    { kind: 'block', circle: [83.95, 3, 0.55], z0: 20, z: 25, colour: 'steel', mirror: true },
    { kind: 'tub', x: 97.25, y: 0, r: 1.25, z0: 24, z: 30 },
    { kind: 'block', circle: [95, 0, 0.45], z0: 24, z: 29, colour: 'steel' },
    // The superstructure deck (01), pointed aft, reaching out nearly to her sides amidships and running in forward
    // to the second turret's barbette.
    { kind: 'block', id: 'level01', half: [[31, 0], [31, 1.5], [40.7, 7.85], [57.6, 7.7], [60, 6.7], [62, 5.3], [63.3, 3.6], [63.3, 0]], z0: 20, z: 29, colour: 'steel', receives: true },
    // The 02 level, with the sponsons of the upper 5-inch mounts at its sides, and the two tubs of quadruple 40 mm
    // guns a side on it, aft and forward.
    {
      kind: 'block',
      id: 'level02',
      half: [[33, 0], [33, 2.5], [35, 4.6], [37.6, 4.6], [37.6, 6], [40.4, 6], [40.6, 4.05], [49.8, 4.05], [49.8, 6], [52.8, 6], [53, 4.05], [54.7, 4.05], [57.9, 1.6], [58.2, 0]],
      z0: 29,
      z: 38,
      colour: 'steel',
      receives: true,
    },
    { kind: 'tub', x: 35.45, y: 3.2, r: 1.4, z0: 38, z: 43, mirror: true },
    { kind: 'tub', x: 52.05, y: 2.4, r: 1.4, z0: 38, z: 43, mirror: true },
    // The secondary battery: eight twin 5-inch mounts, the outer pair a side on the superstructure deck at her side and
    // the inner on the 02 level's sponsons; the after pair trained astern and the forward ahead, as drawn.
    twin(37.8, 40.2, 3.7, 6, [4.3, 5.6], 1.4, 180, 48),
    twin(40.9, 43.2, 5.5, 7.9, [6.25, 7.45], 1.4, 180, 37),
    twin(47.3, 49.7, 5.5, 7.9, [6.25, 7.45], 1.4, 0, 37),
    twin(50, 52.6, 3.6, 6, [4.2, 5.4], 1.5, 0, 48),
    // The after superstructure: its house, the secondary battery's after director on its tower, the round fitting at
    // the 01 deck's after point, and the mainmast.
    { kind: 'block', circle: [31.9, 0, 0.5], z0: 29, z: 34, colour: 'steel' },
    { kind: 'block', id: 'afterHouse', half: [[33.2, 0], [33.2, 1.3], [37.2, 1.5], [40.6, 1.5], [40.6, 0]], z0: 38, z: 46, colour: 'upper', receives: true },
    { kind: 'block', oval: [35.6, 37.2, -1.5, 1.5], z0: 46, z: 62, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [36.4, 0, 0.9], z0: 62, z: 74, colour: 'upperLight' },
    { kind: 'mast', x: 41.8, y: 0, legs: [], z: 112, platform: 0.3, platformZ: 100 },
    // The deckhouse down her middle carrying the funnel, faired into the tower, and the searchlights beside it.
    { kind: 'block', id: 'house03', half: [[40.6, 0], [40.6, 2.45], [55.7, 2.45], [55.7, 0]], z0: 38, z: 55, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [42.9, 46.4, -1.3, 1.3], z: 85, grating: true },
    { kind: 'searchlight', x: 41.3, y: 1.2, r: 0.45, z: 60, mirror: true },
    { kind: 'searchlight', x: 47.6, y: 3.05, r: 0.5, z: 52, mirror: true },
    // The tower: the levels of the bridge, the tower itself with its platform, the main battery's director on top and
    // the foremast; ahead of it the conning tower.
    { kind: 'block', id: 'bridge', half: [[46.6, 0], [46.6, 2.2], [53.6, 2.2], [54.6, 1.5], [54.6, 0]], z0: 55, z: 62, colour: 'steel', receives: true },
    { kind: 'block', id: 'bridgeTop', half: [[47.2, 0], [47.2, 1.9], [52.6, 1.9], [53.4, 1.2], [53.4, 0]], z0: 62, z: 68, colour: 'steel', receives: true },
    { kind: 'block', id: 'tower', oval: [47.6, 51.4, -1.5, 1.5], z0: 68, z: 112, colour: 'upper', receives: true },
    { kind: 'block', oval: [47.4, 51.8, -1.9, 1.9], z0: 112, z: 115, colour: 'steel', receives: true },
    { kind: 'block', circle: [49.5, 0, 0.85], z0: 115, z: 127, colour: 'upperLight' },
    { kind: 'block', rect: [49.25, 49.75, -1.5, 1.5], z0: 123, z: 127, colour: 'upperLight' },
    { kind: 'mast', x: 48.6, y: 0, legs: [], z: 143, platform: 0.5, platformZ: 130 },
    { kind: 'block', circle: [54.7, 0, 0.6], z0: 55, z: 64, colour: 'upper', receives: true },
    // The quadruple 40 mm tub on the 01 deck ahead of the superstructure, behind the second turret.
    { kind: 'tub', x: 58.4, y: 0, r: 1.2, z0: 29, z: 34 },
  ],
  leftOut: [
    { what: 'the bracket-shaped rails either side of the hatch on her quarterdeck', at: [13, 17, -4.8, 4.8], source: 'not identifiable at the plan\'s size (rails or the outlines of deck fittings)' },
    { what: 'the ovals drawn on the catapults', at: [6, 8.5, -6, 6], source: 'not identifiable at the plan\'s size (the catapults\' cradles, most likely)' },
    { what: 'the open, rounded outlines at the main deck\'s edge abaft and abreast the superstructure', at: [14.4, 20.2, -7.3, 7.3], source: 'not identifiable at the plan\'s size (boats or the splinter shields of light guns)' },
    { what: 'the open, rounded outlines at the main deck\'s edge abreast the second turret', at: [61.4, 66.6, -7.4, 7.4], source: 'not identifiable at the plan\'s size (boats or the splinter shields of light guns)' },
    { what: 'the small hooked outlines on the forecastle abaft the bow tubs', at: [87.4, 90.4, -3.4, 3.4], source: 'not identifiable at the plan\'s size (light guns\' splinter shields, most likely)' },
    { what: 'the bridge\'s small round and rounded rooms inside the superstructure\'s outline', at: [40.6, 55.7, -4, 4], source: 'too small at the plan\'s size to tell which level each stands on' },
  ],
}
