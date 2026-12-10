import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Iowa class as in the Second World War, from the US Navy's plan and profile of the class on Wikimedia Commons
 * ("Iowa classe battleships drawing.jpg", public domain; `art/plans/README.md`): a line drawing in black on white,
 * the turrets, mounts and light guns printed solid, at about two pixels to the foot. It draws her far more fully
 * than the small plan in FM 30-50 of 1943 the record was first read from: her eighteen 40 mm quadruple mounts in their
 * tubs and her 20 mm guns, the fire-control towers and directors, the two catapults and the crane. Every outline and
 * station here is measured off its pixels, which `scripts/tracePlan.ts` fits to the record's hundred units, her
 * length overall of 887 feet; heights from its profile, at 2.07 pixels to the foot above the waterline it draws
 * (4.16 in the enlarged plan file). Her superstructure (redrawn 11 December 2026) is built level by level as the
 * profile rules it: the 01 deck at 31 feet, the 02 at 40 and the 03 at 50, each to its own outline on the plan (the
 * after end's point standing sheer through all three, as the profile draws it), the 04 level before the tower at 65,
 * the bridge to 88 and the fire-control tower and director above it. No larger plan of her was found in the public
 * domain: Commons has no booklet of general plans or camouflage design sheet of BB-61 to BB-64.
 * The drawing makes her beam a little wider than her 108 feet (about 115), and the record follows it.
 * What the drawing shows that the record leaves out is listed (`leftOut`): the lockers and the 20 mm guns' shields.
 */

/** A twin 5-inch mount as the drawing draws it: its body from x to x and y to y, its two barrels `length` long, trained ahead (0) or astern (180). */
function twin(x0: number, x1: number, y0: number, y1: number, dir: 0 | 180, z: number): Part {
  const face = dir === 0 ? x1 : x0
  const middle = (y0 + y1) / 2
  return { kind: 'mount', rect: [x0, x1, y0, y1], dir, barrels: [[face, middle - 0.42], [face, middle + 0.42]], length: 1.0, z, mirror: true }
}

/** A quadruple 40 mm mount in its round tub: the tub's middle and radius, the deck it stands on and the mount's training. */
function quad(x: number, y: number, r: number, deck: number, dir: 0 | 180): Part[] {
  const face = dir === 0 ? x + 0.42 : x - 0.42
  return [
    { kind: 'block', circle: [x, y, r], z0: deck, z: deck + 4, colour: 'steel', receives: true, mirror: true },
    { kind: 'mount', rect: [x - 0.42, x + 0.42, y - 0.85, y + 0.85], dir, barrels: [[face, y - 0.45], [face, y - 0.15], [face, y + 0.15], [face, y + 0.45]], length: 0.5, z: deck + 7, mirror: true },
  ]
}

/** Her 20 mm guns, each where the drawing prints its symbol, with the height of the deck it stands on. */
const TWENTY: [number, number, number][] = [
  [16.49, -2, 26], [16.53, 2.07, 26], [16.65, 0.7, 26], [18.96, -1.99, 26], [18.98, 2.09, 26], [19.74, -2.87, 26], [19.77, 2.82, 26],
  [25.01, 5.21, 26], [26.17, -5.24, 26], [26.19, 5.2, 26], [31.75, -1.87, 34], [31.77, 1.72, 34],
  [42.71, 3.79, 43], [42.93, -5.25, 34], [42.94, 5.11, 34], [43.84, -4.04, 43], [43.86, 3.79, 43], [44.05, 5.06, 34], [44.06, -5.25, 34],
  [45.15, 5.07, 34], [45.2, -5.25, 34], [46.27, 5.06, 34], [46.34, -5.25, 34], [47.43, 5.06, 34], [47.47, -5.26, 34],
  [48.91, 3, 43], [48.92, -3.18, 43], [49.84, -2.74, 43], [53.49, 5.82, 34], [53.58, -5.94, 34], [54.61, 5.77, 34], [54.66, -5.95, 34],
  [63.06, 5.27, 28], [63.14, -5.32, 28], [64.41, -4.49, 28], [65.68, -3.74, 28], [65.75, 3.7, 28], [85.06, -1.53, 31], [85.12, 1.44, 31],
  [98.81, -0.71, 34], [98.93, 0.73, 34],
]

/** A catapult, lying across her quarterdeck at an angle: from its after end to its forward end, on the port side. */
const CATAPULT: Point[] = [[4.05, -2.2], [11.85, -4.2], [11.75, -4.8], [4.0, -2.75]]

export const iowa: ShipRecord = {
  name: 'Iowa class',
  asOf: '1943 to 1945, as the US Navy drawing of the class shows her',
  planLengthFt: 887,
  // Her hull as the drawing draws it, the tubs that stand out over her stern taken off.
  hull: [[0, 0], [0.25, 1], [0.75, 1.9], [1.5, 2.4], [3.25, 3.1], [4.75, 3.63], [7.5, 4.41], [10.25, 5.02], [13, 5.53], [15.75, 5.87], [18, 6.08], [20.75, 6.27], [22.75, 6.35], [29.25, 6.4], [34.5, 6.5], [41.25, 6.52], [51.25, 6.43], [56.25, 6.29], [60, 6.1], [64.75, 5.68], [68, 5.29], [71.25, 4.8], [75.25, 4.07], [78.5, 3.41], [81.5, 2.94], [87.25, 2.29], [90.75, 1.95], [93.75, 1.71], [96.5, 1.44], [98.5, 1.2], [99.25, 1.15], [99.75, 0.86], [100, 0]],
  hullZ: 20,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 20, z: 23, hull: { from: 0, to: 100, inset: 0.12 } },
    // The main battery: three triple 16-inch turrets, each house with its rangefinder's hoods at the back, as the
    // tracer outlines them; the second turret's barrels drawn reaching out over the first's roof.
    { kind: 'turret', dir: 180, half: [[23.0, 1.45], [23.3, 1.9], [25.2, 2.3], [27.4, 2.15], [27.5, 2.86], [28.3, 2.86], [28.45, 2.2], [28.8, 1.3], [29.05, 0]], barbette: [26.2, 2.2], barrels: [-1.2, 0, 1.2], muzzle: 18.44, z0: 23, barbetteZ: 25, z: 36, barrelZ: 31 },
    { kind: 'turret', dir: 0, half: [[60.8, 0], [60.85, 2.0], [61.2, 2.86], [62.05, 2.86], [62.2, 2.15], [64.4, 2.36], [66.25, 1.9], [66.5, 1.45]], barbette: [63.3, 2.2], barrels: [-1.2, 0, 1.2], muzzle: 71.0, z0: 23, barbetteZ: 37, z: 47, barrelZ: 42 },
    { kind: 'turret', dir: 0, half: [[68.75, 0], [68.8, 1.4], [69.25, 2.85], [70.0, 2.85], [70.25, 2.12], [72.75, 2.3], [74.25, 1.91], [74.5, 1.44]], barbette: [71.6, 2.2], barrels: [-1.2, 0, 1.2], muzzle: 79.1, z0: 23, barbetteZ: 28, z: 38, barrelZ: 33 },
    // On her quarterdeck: the two catapults, angled out from the centre line, and the crane at her stern.
    { kind: 'block', poly: CATAPULT, z0: 23, z: 26, colour: 'steel', receives: true },
    { kind: 'block', poly: CATAPULT.map(([x, y]): Point => [x, -y]), z0: 23, z: 26, colour: 'steel', receives: true },
    { kind: 'jib', from: [0.7, 0], to: [5.3, 0], z: 45 },
    // The 20 mm gallery round the back of the third turret.
    { kind: 'block', half: [[16.0, 0], [16.0, 2.95], [16.3, 3.15], [18.8, 3.15], [19.4, 3.45], [20.4, 3.45], [20.8, 2.6], [22.9, 2.6], [22.9, 0]], z0: 23, z: 25.5, colour: 'steel', receives: true },
    // The superstructure deck (01), pointed aft, reaching out nearly to her sides amidships, and forward of the tower
    // carried on at the drawing's outline (5.4 out, closing to 5.0) to the second turret's barbette, where the
    // profile's 30-foot line ends.
    { kind: 'block', id: 'level01', half: [[29.07, 0], [35.7, 4.62], [41.9, 4.62], [41.9, 5.6], [55.3, 5.6], [55.3, 5.37], [61.2, 5.0], [62.2, 4.3], [62.4, 3.0], [62.4, 0]], z0: 23, z: 31, colour: 'steel', receives: true },
    // The 02 level, carrying the upper 5-inch mounts and the lobed tubs of the after 40 mm mounts: pointed aft on the
    // 01 deck's outline (the profile's after end stands sheer to 50 feet), and forward running to the point inside the
    // 01 deck's that the drawing draws before the tower.
    { kind: 'block', id: 'level02', half: [[29.17, 0], [35.6, 4.5], [45.7, 4.5], [45.7, 4.6], [51.5, 4.6], [51.5, 4.12], [55.05, 3.9], [58.4, 1.75], [60.0, 1.05], [60.0, 0]], z0: 31, z: 40, colour: 'steel', receives: true },
    // The 03 level: aft, the pointed end again, carrying the after 40 mm pair, and the house down her middle that the
    // drawing rules 1.3 and then 1.0 out; forward, the deck before the tower, its own point inside the 02 deck's.
    { kind: 'block', id: 'afterEnd', half: [[29.27, 0], [33.0, 2.95], [34.4, 2.95], [34.4, 0]], z0: 40, z: 50, colour: 'steel', receives: true },
    { kind: 'block', id: 'house', half: [[30.5, 0], [30.5, 1.33], [31.5, 1.33], [31.5, 1.0], [57.2, 1.0], [57.2, 0]], z0: 40, z: 50, colour: 'upper', receives: true },
    { kind: 'block', id: 'level03', half: [[53.5, 0], [53.5, 3.0], [55.8, 2.7], [58.4, 1.7], [60.0, 1.0], [60.0, 0]], z0: 40, z: 50, colour: 'steel', receives: true },
    // The 04 level forward, 65 feet up in the profile, carrying the 40 mm directors.
    { kind: 'block', id: 'level04', half: [[54.6, 0], [54.6, 1.6], [58.4, 1.5], [59.8, 0.9], [59.8, 0]], z0: 50, z: 65, colour: 'upper', receives: true },
    // The secondary battery: ten twin 5-inch mounts, the outer five a side on the 01 level and the inner on the 02,
    // the after two pairs trained astern and the forward three ahead, as drawn.
    twin(36.37, 38.2, -4.5, -2.65, 180, 48),
    twin(39.69, 41.58, -6.1, -4.3, 180, 39),
    twin(45.6, 47.3, -4.5, -2.68, 0, 48),
    twin(48.92, 50.62, -6.1, -4.3, 0, 39),
    twin(52.31, 54.0, -4.5, -2.68, 0, 48),
    // Eighteen quadruple 40 mm mounts in round tubs: two at her stern, two on the main deck abreast the after
    // superstructure, eight on its levels by the after funnel, two by the tower and four forward.
    ...quad(1.45, -1.7, 1.0, 23, 180),
    ...quad(31.77, -5.39, 0.95, 23, 180),
    ...quad(33.4, -2.05, 0.9, 50, 180),
    ...quad(39.9, -2.35, 0.9, 40, 180),
    ...quad(41.85, -2.2, 0.9, 40, 180),
    ...quad(43.75, -2.25, 0.9, 40, 180),
    ...quad(53.4, -1.9, 1.0, 50, 0),
    ...quad(57.45, -4.57, 0.95, 31, 0),
    ...quad(81.4, -1.75, 1.0, 28, 0),
    // Her 20 mm guns.
    ...TWENTY.map(([x, y, z]): Part => ({ kind: 'gun', x, y, r: 0.15, dir: y > 0 ? 90 : -90, length: 0.3, z })),
    // The after fire-control tower and its director with the rangefinder across it, the low director at the 01
    // deck's after point, and the mainmast.
    { kind: 'block', rect: [29.6, 30.7, -0.5, 0.5], z0: 31, z: 37, colour: 'upper', receives: true },
    { kind: 'block', half: [[31.4, 0], [31.4, 1.25], [34.9, 1.25], [35.2, 0.9], [35.2, 0]], z0: 40, z: 62, colour: 'upper', receives: true },
    { kind: 'block', oval: [32.6, 34.0, -0.7, 0.7], z0: 62, z: 75, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [32.9, 33.75, -0.6, 0.6], z0: 75, z: 82, colour: 'upperLight' },
    { kind: 'block', rect: [33.2, 33.45, -1.6, 1.6], z0: 78, z: 81, colour: 'upperLight' },
    { kind: 'mast', x: 37.0, y: 0, legs: [], z: 128, platform: 0.3, platformZ: 115 },
    // The two funnels, their caps black, and the searchlights abreast the after one.
    { kind: 'funnel', oval: [37.45, 40.55, -1.4, 1.4], z: 97, blackTop: true },
    { kind: 'searchlight', x: 39.85, y: 1.3, r: 0.3, z: 70, mirror: true },
    { kind: 'funnel', oval: [46.65, 50.45, -1.15, 1.15], z: 98, blackTop: true },
    // The directors a side of the forward funnel.
    { kind: 'block', rect: [48.3, 49.5, 1.5, 2.75], z0: 50, z: 72, colour: 'upperLight', receives: true, mirror: true },
    // The tower: its house, the levels of the bridge, the fire-control tower above them and the main director with
    // its rangefinder at the top, and the foremast.
    { kind: 'block', id: 'tower', half: [[50.3, 0], [50.3, 1.9], [53.7, 1.9], [55.2, 1.0], [55.2, 0]], z0: 50, z: 62, colour: 'upper', receives: true },
    { kind: 'block', oval: [50.6, 53.7, -1.6, 1.6], z0: 62, z: 74, colour: 'upperLight', receives: true },
    { kind: 'block', oval: [50.9, 53.4, -1.4, 1.4], z0: 74, z: 90, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [52.3, 0, 0.9], z0: 90, z: 118, colour: 'upperLight' },
    { kind: 'block', rect: [51.9, 52.8, -0.9, 0.9], z0: 118, z: 128, colour: 'upperLight' },
    { kind: 'block', rect: [52.25, 52.55, -1.6, 1.6], z0: 123, z: 127, colour: 'upperLight' },
    { kind: 'mast', x: 51.0, y: 0, legs: [], z: 158, platform: 0.5, platformZ: 140 },
    // The bridge: its rounded face from 52.4 to 54.5 and the levels behind it, 74 to 88 feet up in the profile.
    { kind: 'block', id: 'bridge', half: [[50.3, 0], [50.3, 1.3], [52.4, 1.5], [53.6, 1.6], [54.3, 1.15], [54.5, 0]], z0: 74, z: 88, colour: 'upper', receives: true },
    // Forward of the tower, the conning tower, 70 feet up, and on the 04 level its house and the 40 mm directors.
    { kind: 'block', oval: [53.97, 54.87, -0.75, 0.75], z0: 50, z: 70, colour: 'upper', receives: true },
    { kind: 'block', rect: [55.3, 56.8, -0.55, 0.55], z0: 65, z: 70, colour: 'upper', receives: true },
    { kind: 'block', circle: [57.45, 0, 0.45], z0: 65, z: 73, colour: 'upperLight' },
    { kind: 'block', circle: [58.75, 0, 0.8], z0: 65, z: 69, colour: 'steel', receives: true },
  ],
  leftOut: [
    { what: 'the ready-use lockers drawn as small boxes and rings round the light guns', at: [15, 66, -6.2, 6.2], source: 'too small to draw at any scale the chart shows her' },
    { what: 'the shields drawn round the 20 mm guns forward of the first turret', at: [84.3, 86, -1.9, 1.9], source: 'too small to draw at any scale the chart shows her' },
  ],
}
