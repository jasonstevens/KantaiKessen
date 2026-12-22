import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Allen M. Sumner class, from the Bureau of Ships' camouflage design Measure 33a Design 27D for the "DD-692
 * class", port sheet (approved 25 October 1944; US Navy photo 19-N-104907, public domain; `art/plans/README.md`): a
 * line plan of her decks and a side view under the paint's patches, the plan about 1,080 pixels long on the sheet
 * (some 2.9 to the foot), its paper flattened and enlarged fourfold. A first tracing: her hull is the plan's own
 * outline by `scripts/tracePlan.ts`; her houses, bridge, funnels, gun houses, torpedo tubes and gun tubs are read off
 * the plan over a grid of hundredths of her length, as simple shapes, and their heights off the side view by hand.
 * The sheet draws the class as she served in 1944-45: three twin 5-inch/38 gun houses (two forward, one aft), two
 * quintuple torpedo tube mounts on the centre line, two quadruple 40 mm mounts staggered abreast the after
 * deckhouse (the port one aft of the starboard one), two twin 40 mm in their tubs abreast the forward funnel with
 * their directors, the bridge with the Mark 37 director on it, the tripod foremast, and the 20 mm platform on the
 * fantail. The 20 mm guns along her sides, the boats, the depth charge throwers, rails and ladders are not drawn on the
 * plan and are left out. The sheet draws the plan the other way over from the ship (its staggered mounts fall on the
 * wrong sides if it is turned about), as the Navy Yard, Boston's, plan of 1945 for the class's minelayers shows, which
 * names each: the port quadruple mount aft, the starboard one forward; so it is flipped here and not turned. The Gearing class, the same design lengthened 14 feet amidships, is drawn from this record
 * (`gearing.ts`).
 */

/** A twin 5-inch/38 gun house: its starboard half outline (x rising), the middle of its base ring, trained as drawn. */
function twin5(half: Point[], pivot: number, muzzle: number, dir: 0 | 180, z0: number, z: number): Part {
  return { kind: 'turret', dir, half, barbette: [pivot, 1.6], barrels: [-0.95, 0.95], muzzle, z0, barbetteZ: z0 + 1.5, z, barrelZ: z0 + 5, barrelWidth: 0.22 }
}

/** A quadruple 40 mm mount in its round tub, trained as drawn. */
function quad40(x: number, y: number, r: number, deck: number, dir: 0 | 180): Part[] {
  const face = dir === 0 ? x + 0.6 : x - 0.6
  return [
    { kind: 'tub', x, y, r, z0: deck, z: deck + 3 },
    { kind: 'mount', rect: [x - 0.6, x + 0.6, y - 0.95, y + 0.95], dir, barrels: [[face, y - 0.65], [face, y - 0.22], [face, y + 0.22], [face, y + 0.65]], length: 1.4, z: deck + 4.5 },
  ]
}

/** A twin 40 mm mount in its round tub, trained as drawn, drawn on both sides. */
function twin40(x: number, y: number, r: number, deck: number, dir: 0 | 180): Part[] {
  const face = dir === 0 ? x + 0.45 : x - 0.45
  return [
    { kind: 'tub', x, y, r, z0: deck, z: deck + 3, mirror: true },
    { kind: 'mount', rect: [x - 0.45, x + 0.45, y - 0.55, y + 0.55], dir, barrels: [[face, y - 0.25], [face, y + 0.25]], length: 1.4, z: deck + 4.5, mirror: true },
  ]
}

/** The main deck at the side, aft, amidships and forward (her sheer), feet above the waterline. */
const AFT = 10
const MID = 13
const FWD = 17.5
/** The tops of the after and the forward stretches of the deckhouse. */
const AFTER_HOUSE = 18.5
const FORE_HOUSE = 21.5
/** The 01 level abreast the bridge, and the top of the pilot house. */
const LEVEL01 = 25
const PILOT_HOUSE = 34.5

export const allenMSumner: ShipRecord = {
  name: 'Allen M. Sumner class',
  asOf: 'as in the camouflage design of October 1944',
  planLengthFt: 376.5,
  // The main deck's edge, the starboard side, from the tracer's outline (the half, its two sides' mean), the breaks
  // where its line runs faint (stations 22.75, 51.75 and 88.75) and the tubs drawn out to the edge taken off.
  hull: [
    [0, 0], [0.1, 2.6], [0.5, 3.04], [1.5, 3.31], [2.25, 3.68], [3.25, 3.97], [5, 4.16], [7.5, 4.43], [10, 4.61],
    [12.5, 4.72], [14.75, 4.9], [17.25, 5], [20.75, 5.11], [23, 5.21], [25.75, 5.32], [30, 5.42], [35, 5.44],
    [43.25, 5.42], [51.25, 5.31], [55.5, 5.18], [61.25, 5.18], [64.5, 5.14], [68, 5.03], [71.5, 4.9], [74.75, 4.69],
    [77.5, 4.43], [80, 4.17], [82.75, 3.88], [85.5, 3.61], [88.25, 3.27], [90.5, 2.93], [92, 2.74], [95.25, 2.05],
    [97.25, 1.46], [98.75, 0.83], [99.75, 0.21], [100, 0],
  ],
  hullZ: AFT,
  parts: [
    // The flush main deck, steel throughout, rising with her sheer.
    { kind: 'deck', id: 'quarterdeck', surface: 'steel', z0: 9, z: AFT, hull: { from: 0.1, to: 30, inset: 0.1 } },
    { kind: 'deck', id: 'main', surface: 'steel', z0: 9, z: MID, hull: { from: 29.9, to: 74, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 9, z: FWD, hull: { from: 73.9, to: 99.9, inset: 0.1 } },
    // The depth charge racks over the stern, P and S.
    { kind: 'block', rect: [0.2, 5.3, 2.46, 2.98], z0: AFT, z: AFT + 2.5, colour: 'steel', mirror: true },
    // The heart-shaped 20 mm platform on the fantail, its pair of guns trained outboard.
    { kind: 'block', half: [[4.0, 0], [4.6, 1.0], [6.5, 2.9], [7.4, 3.2], [8.5, 2.8], [8.9, 1.8], [8.9, 0]], z0: AFT, z: AFT + 3, colour: 'steel', id: 'stern20', receives: true },
    { kind: 'gun', x: 7.5, y: 1.7, r: 0.12, dir: 90, length: 0.75, z: AFT + 4.5, mirror: true },
    // The third 5-inch gun house, on the quarterdeck, facing aft, its round back forward.
    twin5([[13.0, 0], [13.0, 2.0], [16.1, 2.0], [16.6, 1.6], [17.0, 1.0], [17.2, 0]], 15.0, 10.8, 180, AFT, 19.5),
    // The deckhouse, pointed aft, its after stretch low and its forward stretch higher with her sheer, running forward
    // to the bridge and tapering round the second gun house.
    { kind: 'block', half: [[18.4, 0], [18.4, 0.7], [20.2, 2.4], [22, 2.65], [47, 2.65], [47, 0]], z0: AFT, z: AFTER_HOUSE, colour: 'upper', id: 'afterHouse', receives: true },
    { kind: 'block', half: [[47, 0], [47, 2.65], [76.7, 2.65], [79.2, 1.0], [79.2, 0]], z0: MID, z: FORE_HOUSE, colour: 'upper', id: 'foreHouse', receives: true },
    // The after quintuple torpedo tube mount, its tubes trained aft, and its trainer's cupola.
    { kind: 'block', rect: [20.0, 26.0, -1.4, 1.4], z0: AFTER_HOUSE, z: AFTER_HOUSE + 2.5, colour: 'steel', id: 'tubes2' },
    { kind: 'tub', x: 21.8, y: 0, r: 0.85, z0: AFTER_HOUSE + 2.5, z: AFTER_HOUSE + 5 },
    // The platform drawn out over the starboard side abreast the after tubes.
    { kind: 'block', poly: [[28.3, 2.65], [30.2, 3.9], [31.2, 4.15], [32.3, 3.9], [33.2, 2.65]], z0: MID, z: AFTER_HOUSE, colour: 'upper' },
    // The two quadruple 40 mm mounts in their tubs, staggered: the port one aft, the starboard one forward.
    ...quad40(31.5, -2.9, 2.4, 19, 180),
    ...quad40(38.9, 3.0, 2.4, 19, 0),
    // The 40 mm director's tub between them, and the house drawn out to port abreast it.
    { kind: 'tub', x: 34.9, y: -1.7, r: 0.7, z0: AFTER_HOUSE, z: 24 },
    { kind: 'block', rect: [35.3, 37.8, -3.6, -2.65], z0: MID, z: AFTER_HOUSE, colour: 'upper' },
    // The after funnel, and the platform abreast it to port.
    { kind: 'block', poly: [[42.7, -0.3], [42.7, -2.6], [43.5, -3.4], [48.3, -3.45], [48.5, -2.9], [48.8, -2.9], [48.8, -1.05], [46, -1.05], [46, -0.3]], z0: AFTER_HOUSE, z: 24, colour: 'steel' },
    { kind: 'funnel', oval: [43.0, 46.2, -1.25, 1.25], z: 43.5, grating: true, blackTop: true },
    // The forward quintuple torpedo tube mount between the funnels, trained aft.
    { kind: 'block', rect: [47.3, 54.5, -1.3, 1.3], z0: FORE_HOUSE, z: FORE_HOUSE + 2.5, colour: 'steel', id: 'tubes1' },
    { kind: 'tub', x: 52.6, y: 0, r: 0.85, z0: FORE_HOUSE + 2.5, z: FORE_HOUSE + 5 },
    // The twin 40 mm directors' tubs and the twin 40 mm mounts' tubs abreast the forward funnel.
    { kind: 'tub', x: 55.3, y: 2.1, r: 1.3, z0: FORE_HOUSE, z: 27, mirror: true },
    ...twin40(58.8, 3.6, 2.05, FORE_HOUSE + 1.5, 0),
    { kind: 'funnel', oval: [55.5, 58.5, -1.25, 1.25], z: 43, grating: true, blackTop: true },
    // The 01 level abreast the bridge, out to her sides.
    {
      kind: 'deck', id: 'level01', surface: 'steel', z0: FORE_HOUSE, z: LEVEL01,
      half: [[63.9, 0], [63.9, 5.0], [69.3, 4.85], [69.5, 4.6], [70.8, 4.3], [71.7, 3.4], [71.9, 2.65], [71.9, 0]],
    },
    // The bridge: the navigating bridge's house, the pilot house, and on it the Mark 37 director with its radar.
    { kind: 'block', half: [[61.0, 0], [61.0, 2.6], [63.9, 2.6], [63.9, 0]], z0: FORE_HOUSE, z: LEVEL01 + 2, colour: 'upper' },
    { kind: 'block', half: [[63.9, 0], [63.9, 3.1], [67.6, 3.1], [71.4, 1.0], [71.4, 0]], z0: LEVEL01, z: PILOT_HOUSE, colour: 'upper', id: 'pilotHouse', receives: true },
    { kind: 'block', circle: [65.4, 0, 1.3], z0: PILOT_HOUSE, z: 42, colour: 'upper' },
    { kind: 'block', rect: [64.9, 65.9, -1.4, 1.4], z0: 42, z: 50, colour: 'upperLight' },
    // The tripod foremast, with the SC radar's platform.
    { kind: 'mast', x: 61.0, y: 0, legs: [[62.3, -1.0], [62.3, 1.0]], z: 88, platform: 0.7, platformZ: 60 },
    // The second 5-inch gun house, on the forward end of the deckhouse, superfiring, facing ahead.
    twin5([[73.2, 0], [73.4, 1.0], [73.8, 1.6], [74.3, 2.0], [77.3, 2.0], [77.3, 0]], 75.5, 79.5, 0, FORE_HOUSE, 32.5),
    // The first 5-inch gun house, on the forecastle, facing ahead.
    twin5([[81.3, 0], [81.5, 1.0], [81.9, 1.6], [82.6, 2.0], [85.4, 2.0], [85.4, 0]], 83.6, 87.6, 0, FWD, 26.5),
  ],
  leftOut: [
    {
      what: 'the small fittings drawn on the plan round the bridge (the wings\' rounded ends forward of the mast) and between the quadruple 40 mm mounts',
      at: [35, 64, -3, 3],
      source: 'too small to draw at the chart\'s size; the plan draws them',
    },
  ],
}
