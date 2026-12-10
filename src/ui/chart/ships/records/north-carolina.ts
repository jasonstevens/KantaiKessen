import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * North Carolina and Washington in 1942, from the plan and side view on their sheet in the Recognition Pictorial
 * Manual of Naval Vessels, FM 30-50 of 1943 (`art/plans/README.md`), redone as a full tracing on 11 December 2026: no
 * larger plan of the class (her builder's booklet of general plans) is on Wikimedia Commons or elsewhere in the public
 * domain online. The plan is a line drawing at about 1.8 pixels to the foot, the turrets and the 5-inch mounts' shields
 * printed solid. Every outline and station here is measured off its pixels, ink run by ink run across her at each
 * station and as the regions the ink closes, which `scripts/tracePlan.ts` fits to the record's hundred units, her
 * length of 729 feet: the hull, the superstructure deck's edge where it steps in round the lower 5-inch mounts, the gun
 * houses with the hoods of their rangefinders, each 5-inch mount's shield where its barrels leave it, the tubs of her
 * quadruple light guns, the funnels, the cranes' jibs, the catapults and the breakwater. The drawing makes her beam a
 * little wider than her 108 feet (about 116), and the record follows it. Heights are from the side view, at 2.67
 * pixels to the foot above its waterline, its stations set against the plan's by the funnels and the turrets (the side
 * view is drawn a little shorter forward). What the plan draws that the record leaves out is listed (`leftOut`).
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
    const y = (i / 4) * 4.1
    const x = 79.4 - 2.9 * (y / 4.1) ** 2
    front.push([x, y])
    back.unshift([x - 0.35, y])
  }
  return [...front, ...back]
})()

export const northCarolina: ShipRecord = {
  name: 'North Carolina class',
  asOf: 'as in the manual of 1943, her sheet dated 1942',
  planLengthFt: 729,
  // Her outline as the plan draws it, the mean of her two sides.
  hull: [
    [0, 1.2], [0.3, 2.2], [1, 3], [2, 3.3], [3, 3.45], [5, 4.1], [8, 4.9], [10, 5.4], [12, 5.8], [14, 6.2], [16, 6.55], [18, 6.8],
    [20, 7.1], [22, 7.3], [24, 7.45], [26, 7.6], [28, 7.75], [30, 7.85], [32, 7.9], [36, 8], [44, 8], [48, 7.95], [50, 7.85],
    [54, 7.8], [56, 7.7], [58, 7.6], [60, 7.45], [62, 7.3], [64, 7.1], [66, 6.9], [68, 6.65], [70, 6.35], [72, 6.05], [74, 5.75],
    [76, 5.45], [78, 5.15], [80, 4.9], [82, 4.6], [84, 4.35], [86, 4.05], [88, 3.75], [90, 3.45], [92, 3.1], [94, 2.85], [95, 2.65],
    [96, 2.45], [97, 2.25], [98, 2], [99, 1.6], [99.5, 1.2], [99.8, 0],
  ],
  hullZ: 16,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 16, z: 20, hull: { from: 0, to: 99.8, inset: 0.15 } },
    // The main battery: three triple 16-inch turrets, the second firing over the first, each with the hoods of its
    // rangefinder standing out at the back, as the plan prints them solid; the barrels where they leave each face.
    { kind: 'turret', dir: 180, half: [[20.2, 1.9], [20.6, 2.6], [21.5, 2.9], [25.3, 2.8], [25.5, 3.5], [26.4, 3.5], [26.6, 2.6], [26.6, 0]], barbette: [24, 2.6], barrels: [-1.5, 0, 1.5], muzzle: 15.1, z0: 20, barbetteZ: 23, z: 32, barrelZ: 28 },
    { kind: 'turret', dir: 0, half: [[60.3, 0], [60.3, 2.9], [60.6, 3.45], [61.6, 3.45], [61.8, 2.85], [63, 3.05], [65.4, 2.9], [66.4, 2.4], [66.6, 1.5]], barbette: [63.3, 2.6], barrels: [-1.5, 0, 1.5], muzzle: 71.9, z0: 29, barbetteZ: 31, z: 40, barrelZ: 36 },
    { kind: 'turret', dir: 0, half: [[69.9, 0], [69.9, 2.9], [70.2, 3.45], [71.3, 3.45], [71.5, 2.9], [74, 3], [75.4, 2.75], [76, 2.1], [76.1, 1.3]], barbette: [73, 2.6], barrels: [-1.45, 0, 1.45], muzzle: 81.6, z0: 20, barbetteZ: 23, z: 32, barrelZ: 27 },
    // The breakwater bowed across the forecastle ahead of the first turret.
    { kind: 'block', poly: BREAKWATER, z0: 20, z: 24, colour: 'steel' },
    // On her quarterdeck: the aircraft crane at the stern, and the two catapults angled out from the centre line.
    { kind: 'jib', from: [0.5, 0], to: [6.7, 0], z: 50 },
    { kind: 'block', poly: [[5.1, 2.9], [8, 3.3], [14.4, 4.3], [14.3, 5.6], [12, 5.2], [5.1, 4]], z0: 20, z: 25, colour: 'steel', receives: true },
    { kind: 'block', poly: [[5.2, -3], [8, -3.1], [14.4, -4.3], [14.3, -5.6], [12, -5.2], [5.2, -4.1]], z0: 20, z: 25, colour: 'steel', receives: true },
    // The tubs of her quadruple light guns at the stern, and the smaller tubs abreast the after turret's barrels.
    { kind: 'tub', x: 1.75, y: 2.05, r: 1.05, z0: 20, z: 25, mirror: true },
    { kind: 'tub', x: 16.1, y: 4.4, r: 0.85, z0: 20, z: 24, mirror: true },
    // The superstructure deck (01), from the after turret's barbette to the second's: its edge is cut in round the
    // lower 5-inch mounts, which stand on the main deck at her side.
    {
      kind: 'block',
      id: 'level01',
      half: [[28.6, 0], [28.6, 1.2], [29.8, 3.4], [30.4, 5.4], [35, 5.6], [38.5, 5.6], [38.8, 5.1], [40.7, 5.1], [41.2, 5.8], [45.8, 5.8], [46.3, 5], [48.2, 5], [48.8, 5.6], [59.3, 5.6], [60, 5], [61, 4.4], [62, 3.7], [63.2, 3.1], [63.2, 0]],
      z0: 20,
      z: 29,
      colour: 'steel',
      receives: true,
    },
    // The secondary battery: ten twin 5-inch mounts, the lower two a side on the main deck at her side and the upper
    // three on the superstructure deck's edge; the after two a side trained astern and the rest ahead, as drawn.
    twin(35.1, 37.4, 3.3, 5.75, [4, 5], 1.3, 180, 39),
    twin(38.9, 41.1, 5.75, 7.75, [6.3, 7.3], 1.3, 180, 31),
    twin(42.1, 44.4, 3.35, 5.45, [4, 5], 1.4, 0, 39),
    twin(45.9, 48.1, 5.75, 7.75, [6.3, 7.3], 1.4, 0, 31),
    twin(49.4, 51.6, 3.2, 5.75, [4, 5], 1.55, 0, 39),
    // The after superstructure: its house, the platform of the light guns' tubs over it, the after fire-control tower
    // with its director, and the secondary battery's after director by the mainmast.
    { kind: 'block', id: 'afterHouse', half: [[26.8, 0], [26.8, 1.15], [29.6, 1.15], [31.6, 1.6], [35.6, 1.7], [35.6, 0]], z0: 29, z: 45, colour: 'upper', receives: true },
    { kind: 'block', half: [[26.8, 0], [26.8, 1.15], [29.6, 1.15], [29.8, 3], [31.9, 3], [32.2, 1.2], [32.2, 0]], z0: 45, z: 54, colour: 'steel', receives: true },
    { kind: 'tub', x: 30.7, y: 4.3, r: 1.1, z0: 45, z: 50, mirror: true },
    { kind: 'tub', x: 30.9, y: 1.9, r: 1.1, z0: 54, z: 59, mirror: true },
    { kind: 'block', circle: [27.7, 0, 1], z0: 54, z: 64, colour: 'upper', receives: true },
    { kind: 'block', rect: [27.3, 28.4, -0.6, 0.6], z0: 64, z: 72, colour: 'upperLight' },
    { kind: 'block', circle: [34.15, 0, 1.25], z0: 45, z: 66, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [33.6, 34.7, -0.7, 0.7], z0: 66, z: 74, colour: 'upperLight' },
    { kind: 'mast', x: 35.7, y: 0, legs: [], z: 133, platform: 0.3, platformZ: 118 },
    // The two boat cranes abaft the after funnel, their jibs stowed reaching forward and out to either side.
    { kind: 'jib', from: [33, 1.8], to: [39.9, 3.85], z: 60 },
    { kind: 'jib', from: [33, -1.9], to: [39.9, -3.95], z: 60 },
    // The 02 level down her middle, carrying the funnels and the forward superstructure.
    { kind: 'block', id: 'level02', half: [[35.5, 0], [35.5, 2.4], [41.7, 2.4], [41.8, 3.8], [48.9, 3.8], [49.3, 2.5], [56.5, 2.35], [58.5, 1.5], [59.3, 0.9], [60, 0]], z0: 29, z: 41, colour: 'steel', receives: true },
    // The funnels, the forward the taller, their mouths drawn plain; the house between them, and the rounded
    // searchlight platforms either side of the forward funnel.
    { kind: 'funnel', oval: [36.1, 38.8, -1, 1], z: 83, blackTop: true },
    { kind: 'block', oval: [39.05, 41.3, -0.5, 0.5], z0: 41, z: 47, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [41.6, 44.2, -1.15, 1.15], z: 88, blackTop: true },
    { kind: 'block', capsule: [43.1, 44.1, 1.75, 2.8], z0: 41, z: 52, colour: 'steel', receives: true, mirror: true },
    { kind: 'searchlight', x: 43.6, y: 2.3, r: 0.4, z: 55, mirror: true },
    // The forward superstructure: its house, the two levels of the bridge, the tower with its platform, the main
    // battery's director on top and the foremast, the secondary battery's forward director and the conning tower.
    { kind: 'block', id: 'house03', half: [[46.8, 0], [46.8, 2.35], [56.5, 2.3], [58.2, 1.5], [59.2, 0]], z0: 41, z: 49, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge', half: [[48.5, 0], [48.5, 2.35], [56.5, 2.3], [57.1, 1.6], [57.1, 0]], z0: 49, z: 58, colour: 'steel', receives: true },
    { kind: 'block', id: 'bridgeTop', half: [[48.5, 0], [48.5, 2.2], [53.3, 2.2], [54, 1.5], [54, 0]], z0: 58, z: 64, colour: 'steel', receives: true },
    { kind: 'block', id: 'tower', oval: [49.6, 52.6, -1.4, 1.4], z0: 64, z: 100, colour: 'upper', receives: true },
    { kind: 'block', oval: [49.3, 53.2, -1.9, 1.9], z0: 100, z: 104, colour: 'steel', receives: true },
    { kind: 'block', circle: [51.3, 0, 0.8], z0: 104, z: 116, colour: 'upperLight' },
    { kind: 'block', rect: [51.05, 51.55, -1.5, 1.5], z0: 112, z: 116, colour: 'upperLight' },
    { kind: 'mast', x: 50, y: 0, legs: [], z: 132, platform: 0.4, platformZ: 120 },
    { kind: 'block', circle: [55, 0, 0.75], z0: 64, z: 80, colour: 'upperLight', receives: true },
    { kind: 'block', oval: [55.8, 57.2, -0.75, 0.75], z0: 49, z: 58, colour: 'upper', receives: true },
    // The boats stowed on the main deck abreast the forward superstructure.
    { kind: 'block', capsule: [55.4, 59.4, 5.8, 7.3], z0: 20, z: 26, colour: 'boat', mirror: true },
    // At her bow, the two small round fittings the plan draws either side of the centre line.
    { kind: 'tub', x: 96.9, y: 1.22, r: 0.5, z0: 20, z: 25, mirror: true },
  ],
  leftOut: [
    { what: 'the open, rounded outlines along the main deck by the superstructure, with one side open', at: [30, 35.5, -7.2, 7.2], source: 'not identifiable at the plan\'s size (boats or the splinter shields of light guns)' },
    { what: 'the open, rounded outlines at the main deck\'s edge abreast the second turret', at: [60.5, 66, -7, 7], source: 'not identifiable at the plan\'s size (boats or the splinter shields of light guns)' },
    { what: 'the open, rounded outlines along the forecastle\'s edges', at: [83.2, 91.8, -4.1, 4.1], source: 'not identifiable at the plan\'s size (light guns\' splinter shields, most likely)' },
    { what: 'the bridge\'s small round and rounded rooms inside the forward superstructure\'s outline', at: [49.5, 58.5, -2.4, 2.4], source: 'too small at the plan\'s size to tell which level each stands on' },
  ],
}
