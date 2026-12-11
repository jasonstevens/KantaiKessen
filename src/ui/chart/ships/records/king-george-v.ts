import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The King George V class as in the manual of 1943, from the line plan and side view on ONI 201's "King George V
 * class" sheet as printed for FM 30-50 (`art/plans/README.md`), the plan enlarged fourfold to 2,825 pixels for her
 * 745 feet. A full tracing as far as a line drawing allows (README, "Writing a full tracing"): every outline, gun,
 * mount, funnel and fitting the plan draws is measured off its pixels, at the plan's own stations, and every height
 * off the side view, which was enlarged to the plan's scale so that its columns are the plan's stations (3.81
 * pixels to the foot above the foot of her dark side). The plan is printed a little askew, her centre line running
 * from 0.29 units to port at the stern to 0.12 at the stem, and its port edge is cut off amidships by the page, so
 * every breadth here is taken from the starboard side and the centre line so found, and fittings drawn in pairs are
 * set at the mean of the two. A line drawing has no tones to tell one level from the next: which level an outline
 * belongs to is read from the side view.
 *
 * Checked against photographs (11 December 2026; how, in `art/plans/README.md`'s row): the side views of Howe
 * arriving at Sydney on 18 December 1944 and of Anson firing in 1942, each mapped to her stations by a projective
 * correction along her length pinned at stem and stern, put her funnels, masts, B turret's muzzles, the bridge
 * tower's front and Y turret within half a unit (four feet) of the plan's stations, so none is moved; the
 * 5.25-inch turrets, the pom-poms and the cranes stand out from her centre line, and both photographs are taken
 * from well forward of the beam, so they can't place those better than the plan. What the photographs add is the
 * masts' heights, which the plan's side view cuts off at 93 feet: those are marked `offPlan`. The record shows her
 * 1941-43 fit, with the catapult and hangars, as the plan does and as the class's data (December 1941) has her.
 */

const ANSON_1942 = 'Lt C J Ware, RN, "HMS Anson (79) firing guns in North Sea c1942", Wikimedia Commons, public domain: her port side from forward of the beam, 6,069 pixels'
const DUKE_OF_YORK_1942 = 'Lt C H Parnall, RN, "HMS Duke of York during an Arctic convoy" (IWM A 7894, March 1942), Wikimedia Commons, public domain: her port side, distant'

/** One of her 5.25-inch twin turrets, drawn round from above: its barbette, and its house with two barrels trained `dir`. */
function fivePointTwoFive(x: number, y: number, dir: 0 | 180, muzzle: number): Part[] {
  const face = dir === 0 ? x + 0.9 : x - 0.9
  return [
    { kind: 'tub', x, y, r: 1.15, z0: 24, z: 38, mirror: true },
    { kind: 'mount', rect: [x - 0.9, x + 0.9, y - 0.85, y + 0.85], dir, barrels: [[face, y - 0.36], [face, y + 0.36]], length: Math.round(Math.abs(muzzle - face) * 100) / 100, z: 46, mirror: true },
  ]
}

/** An eight-barrelled pom-pom in its round tub, trained ahead: the tub's centre and radius. */
function pomPom(x: number, y: number, r: number): Part[] {
  return [
    { kind: 'tub', x, y, r, z0: 40, z: 43, mirror: true },
    { kind: 'mount', rect: [x - 0.75, x + 0.45, y - 0.8, y + 0.8], dir: 0, barrels: [[x + 0.45, y - 0.45], [x + 0.45, y - 0.15], [x + 0.45, y + 0.15], [x + 0.45, y + 0.45]], length: 0.45, z: 45, mirror: true },
  ]
}

/** A light gun on the open deck in its round shield, trained `dir`. */
function lightGun(x: number, y: number, r: number, dir: 0 | 180, z0: number, mirror: boolean): Part[] {
  return [
    { kind: 'tub', x, y, r, z0, z: z0 + 2.5, mirror },
    { kind: 'gun', x, y, r: 0.3, dir, length: r + 0.15, z: z0 + 4, mirror },
  ]
}

/** Her 14-inch quadruple turrets, A trained ahead and Y aft, drawn alike: the house's starboard half, trained ahead from `x0`. */
function quadHalf(x0: number, dir: 0 | 180): Point[] {
  const half: Point[] = [[0, 0], [0, 1.7], [0.4, 2.35], [1.2, 2.85], [2.5, 2.95], [5.0, 2.9], [5.7, 2.6], [5.7, 0]]
  return half.map(([dx, y]): Point => [Math.round((dir === 0 ? x0 + dx : x0 - dx) * 100) / 100, y])
}

export const kingGeorgeV: ShipRecord = {
  name: 'King George V class',
  asOf: 'as in the manual of 1943',
  planLengthFt: 745,
  // Her outline in the plan, the edge of her upper deck: half her breadth at each station, from the starboard side.
  hull: [
    [0, 0], [0.3, 0.41], [0.6, 0.69], [1, 0.87], [1.5, 1.26], [2, 1.43], [3, 1.95], [4, 2.41], [5, 2.8], [6, 3.23], [8, 3.87], [10, 4.39], [12, 4.88],
    [14, 5.2], [16, 5.47], [18, 5.76], [20, 5.93], [22, 6.17], [24, 6.31], [26, 6.46], [28, 6.56], [30, 6.65], [32, 6.74], [34, 6.83], [36, 6.86], [38, 6.9],
    [40, 6.99], [46, 7.02], [48, 7.08], [54, 7.08], [56, 6.98], [58, 6.94], [60, 6.84], [62, 6.76], [64, 6.63], [66, 6.53], [68, 6.38], [70, 6.23], [72, 6.06],
    [74, 5.87], [76, 5.6], [78, 5.34], [80, 5.08], [82, 4.8], [84, 4.48], [86, 4.19], [88, 3.72], [90, 3.37], [92, 2.8], [94, 2.23], [96, 1.66], [97, 1.34],
    [98, 0.95], [99, 0.52], [99.5, 0.34], [100, 0],
  ],
  // The foot of her dark side in the side view, about 22 feet up amidships.
  hullZ: 22,
  parts: [
    // Her flush upper deck, of steel, 24 feet up amidships by the side view, rising to 27 at the stern and 30 at the
    // stem.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 22, z: 24.5, hull: { from: 0, to: 100, inset: 0.05 } },
    // The light guns on the quarterdeck, each in its round shield and trained aft: one on the centre line, two pairs,
    // and one more on the centre line forward of them, their shields 3 feet high in the side view.
    ...lightGun(4.15, 0, 0.88, 180, 26, false),
    ...lightGun(6.53, 1.39, 0.88, 180, 25.5, true),
    ...lightGun(8.43, 2.17, 0.88, 180, 25, true),
    ...lightGun(12.4, 0, 0.88, 180, 24.5, false),
    // Y turret, the after 14-inch quadruple turret, trained aft, with its rangefinder's hoods out either side and the
    // round mounting on its roof; its roof 37 feet up and its barrels 32.5.
    { kind: 'turret', dir: 180, half: quadHalf(26.25, 180), barbette: [23.1, 2.6], barrels: [-1.65, -0.52, 0.52, 1.65], muzzle: 15.55, z0: 24, barbetteZ: 26.5, z: 37.3, barrelZ: 32.5, barrelWidth: 0.25 },
    { kind: 'block', rect: [23.8, 24.6, 2.8, 3.1], z0: 32, z: 35.5, colour: 'upper', mirror: true },
    { kind: 'block', circle: [24.6, 0, 0.9], z0: 37.3, z: 39.5, colour: 'upperLight' },
    // The after superstructure, one level over the upper deck to 37 feet, from its pointed after end to the after
    // funnel's platform.
    { kind: 'block', id: 'afterHouse', half: [[26.6, 0], [26.6, 0.6], [27.2, 1.15], [30.3, 3.8], [33.5, 4.05], [38, 4.2], [40.75, 4.2], [40.75, 0]], z0: 24, z: 37, colour: 'steel', receives: true },
    // On it, aft: the six-sided control position at its after end to 44 feet, the two rounded platforms either side
    // of it with a light gun on each, the after tower at the mainmast's foot to 53, and the two directors abreast the
    // mainmast, each with its four arms.
    { kind: 'block', half: [[26.6, 0], [26.6, 0.6], [27.2, 1.15], [28.15, 1.15], [28.15, 0]], z0: 37, z: 44, colour: 'upper', receives: true },
    { kind: 'block', poly: [[27.75, 0.7], [29.7, 0.7], [29.7, 2.6], [28.4, 2.6], [27.75, 1.8]], z0: 37, z: 41, colour: 'steel', mirror: true, receives: true },
    { kind: 'gun', x: 28.7, y: 1.35, r: 0.25, dir: 180, length: 0.5, z: 42.5, mirror: true },
    { kind: 'block', rect: [28.15, 31.1, -0.6, 0.6], z0: 37, z: 53, colour: 'upper', receives: true },
    { kind: 'block', rect: [30.0, 31.1, 1.6, 2.4], z0: 44, z: 50, colour: 'upper', mirror: true },
    { kind: 'block', circle: [30.56, 2.0, 0.6], z0: 44, z: 51, colour: 'upperLight', mirror: true },
    // The mainmast, a tripod, its legs running forward and out to the superstructure's sides. The side view cuts it
    // off at 93 feet: its starfish, where the legs meet the pole, and its pole's top are measured off two photographs
    // of 1942 (`ANSON_1942`, `DUKE_OF_YORK_1942`), at the after funnel's scale: the starfish 99 and 103 feet up, the
    // top 132 and 128.
    { kind: 'mast', x: 30.6, y: 0, legs: [[32.6, -2.06], [32.6, 2.06]], z: 130, platform: 0.5, platformZ: 100, offPlan: { plan: 'differs', source: `${ANSON_1942} and ${DUKE_OF_YORK_1942}: the starfish 100 feet up (99 and 103 measured), the pole's top 130 (132 and 128)`, drawn: 'the mast cut off at 93 feet by the side view\'s frame, its starfish read as 67 feet up', what: 'the mainmast\'s heights' } },
    // The after 5.25-inch turrets, two a side by the after superstructure, trained aft.
    ...fivePointTwoFive(34.5, 5.24, 180, 31.65),
    ...fivePointTwoFive(39.1, 5.44, 180, 36.2),
    // The after funnel, its cap 89 feet up, with its grating of two rows of five cells, and the three-lobed platform
    // round it 66 feet up.
    { kind: 'block', half: [[38.4, 0], [38.4, 1.3], [39.0, 1.9], [40.2, 1.9], [40.75, 1.3], [41.1, 0.8], [41.1, 0]], z0: 37, z: 66.5, colour: 'upper', receives: true },
    {
      kind: 'funnel',
      oval: [37.3, 40.7, -1.3, 1.3],
      z: 89,
      grating: { mouth: [37.6, 40.45, -1.0, 1.0], columns: [[38.44, 38.59], [38.76, 38.87], [39.01, 39.15], [39.33, 39.43], [39.61, 39.86]], rows: [[-0.46, -0.2], [0.15, 0.42]] },
    },
    // The catapult deck between the funnels, open to the upper deck: the fixed catapult across her from side to side,
    // its starboard end out over the side; the rails along the deck from the hangars to it; and the two cranes, their
    // jibs lowered aft, at the after corners of the forward superstructure.
    { kind: 'block', rect: [44.25, 44.99, -6.95, 7.4], z0: 24.5, z: 27, colour: 'upper' },
    ...[2.2, 2.95, -2.2, -2.95].map((y): Part => ({ kind: 'track', on: 'upper', from: 40.9, to: 48.1, y })),
    { kind: 'block', rect: [48.1, 49.6, 4.0, 4.75], z0: 24, z: 52, colour: 'upper', mirror: true },
    { kind: 'jib', from: [48.3, 4.4], to: [40.4, 3.55], z: 49, width: 0.5 },
    { kind: 'jib', from: [48.3, -4.4], to: [40.4, -3.55], z: 49, width: 0.5 },
    // The forward superstructure, from the catapult deck to the bridge, its deck 40 feet up, its edge cut in between
    // the pom-poms' tubs; the four eight-barrelled pom-poms on it, two a side about the forward funnel.
    { kind: 'block', id: 'foreHouse', half: [[48.1, 0], [48.1, 4.15], [50.0, 4.15], [51.55, 3.5], [52.3, 4.2], [54.0, 4.2], [54.65, 3.0], [54.65, 0]], z0: 24, z: 40, colour: 'steel', receives: true },
    ...pomPom(49.9, 2.6, 1.35),
    ...pomPom(53.05, 2.93, 1.3),
    // The forward funnel, as large as the after one, its cap 88 feet up; its grating drawn with radial bars, and the
    // two-lobed platform behind it 64 feet up.
    { kind: 'block', half: [[47.4, 0], [47.4, 0.8], [47.8, 1.7], [48.8, 1.7], [49.3, 1.2], [49.3, 0]], z0: 40, z: 64.5, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [48.35, 51.55, -1.3, 1.3], z: 88, grating: true },
    // The forward 5.25-inch turrets, two a side abreast the forward superstructure, trained ahead.
    ...fivePointTwoFive(49.9, 5.62, 0, 52.85),
    ...fivePointTwoFive(54.9, 5.35, 0, 57.8),
    // The foremast, a tripod abaft the bridge, its legs to the forward superstructure; its heights, cut off by the side
    // view, measured off the same two photographs at the forward funnel's scale: its top (starfish) 123 and 112 feet
    // up, its pole 148 and 144.
    { kind: 'mast', x: 53.45, y: 0, legs: [[51.6, -1.3], [51.6, 1.3]], z: 146, platform: 0.4, platformZ: 115, offPlan: { plan: 'differs', source: `${ANSON_1942} and ${DUKE_OF_YORK_1942}: its top 115 feet up (123 and 112 measured), the pole's top 146 (148 and 144)`, drawn: 'the mast cut off at 93 feet by the side view\'s frame, its top read as 88 feet up', what: 'the foremast\'s heights' } },
    // The bridge, level by level: its broad foot to 37 feet, stepping out at its middle and pointed forward; the
    // level over it to 52; the tower to 75 with the round directors at its after corners, 64 to 71 feet; the round
    // houses on its sides; the tower's front to 72 with the compass platform over it; and the main director on top,
    // its rangefinder across it, 89 feet up.
    { kind: 'block', id: 'bridge1', half: [[54.65, 0], [54.65, 2.45], [56.05, 2.45], [56.05, 3.7], [58.9, 3.7], [62.1, 1.15], [62.1, 0]], z0: 24, z: 37, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[54.65, 0], [54.65, 2.45], [56.05, 2.45], [56.6, 3.05], [58.7, 3.05], [61.6, 1.2], [61.6, 0]], z0: 37, z: 52, colour: 'upper', receives: true },
    { kind: 'block', circle: [58.2, 2.65, 0.5], z0: 52, z: 56, colour: 'upperLight', mirror: true },
    { kind: 'block', half: [[55.0, 0], [55.0, 2.1], [56.2, 2.1], [56.2, 1.9], [60.3, 1.9], [60.3, 0]], z0: 52, z: 75, colour: 'upper', receives: true },
    { kind: 'block', circle: [55.6, 1.6, 0.52], z0: 64, z: 71, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [60.3, 62.1, -0.95, 0.95], z0: 52, z: 72, colour: 'upper', receives: true },
    { kind: 'block', rect: [59.7, 62.3, -1.45, 1.45], z0: 72, z: 76, colour: 'steel', receives: true },
    { kind: 'block', rect: [58.3, 59.8, -0.9, 0.9], z0: 75, z: 87, colour: 'upper', receives: true },
    { kind: 'block', rect: [58.55, 58.95, -1.25, 1.25], z0: 86, z: 89, colour: 'upperLight' },
    // B turret, the 14-inch twin, superfiring over A, its barrels drawn out over A's roof; its roof 48.5 feet up, with
    // its rangefinder's hoods and the round mounting on its roof to 54.
    { kind: 'turret', dir: 0, half: [[62.25, 0], [62.25, 2.0], [62.8, 2.3], [65.5, 2.3], [66.6, 1.7], [67.05, 1.2], [67.05, 0]], barbette: [64.3, 1.9], barrels: [-0.62, 0.62], muzzle: 72.1, z0: 37, barbetteZ: 38, z: 48.5, barrelZ: 44.5, barrelWidth: 0.25 },
    { kind: 'block', rect: [62.5, 63.3, 2.3, 2.55], z0: 44, z: 47, colour: 'upper', mirror: true },
    { kind: 'block', circle: [63.65, 0, 1.05], z0: 48.5, z: 54, colour: 'upperLight' },
    // A turret, the forward 14-inch quadruple turret, trained ahead; its roof 37.5 feet up.
    { kind: 'turret', dir: 0, half: quadHalf(68.0, 0), barbette: [70.9, 2.6], barrels: [-1.62, -0.57, 0.57, 1.62], muzzle: 78.65, z0: 25, barbetteZ: 27, z: 37.5, barrelZ: 33, barrelWidth: 0.25 },
    { kind: 'block', rect: [69.3, 70.3, 2.95, 3.25], z0: 32, z: 35.5, colour: 'upper', mirror: true },
    // On the forecastle: three light guns in their round shields trained ahead, the breakwater, and the capstans.
    ...lightGun(81.05, 0, 0.75, 0, 28, false),
    ...lightGun(82.7, 1.95, 0.75, 0, 28, true),
    { kind: 'block', poly: [[81.5, 4.72], [85.2, 1.18], [85.2, 0], [85.05, 0], [85.05, 1.12], [81.3, 4.72]], z0: 28, z: 31.5, colour: 'steel', mirror: true },
    { kind: 'block', circle: [87.0, 0.95, 0.3], z0: 29, z: 31, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [86.45, 1.85, 0.3], z0: 29, z: 31, colour: 'upperLight' },
    { kind: 'block', circle: [89.05, 0, 0.32], z0: 29.5, z: 31.5, colour: 'upperLight' },
  ],
  leftOut: [
    { what: 'the small fittings about the after turrets and the corners of the catapult deck, too small in the plan to say what they are', at: [39, 41.2, -4.3, 4.3], source: 'too small to draw at any scale the chart shows her' },
    { what: "the pom-poms' and the tower's small details inside the forward superstructure", at: [51, 54.6, -1.5, 1.5], source: 'too small in the plan to read' },
    { what: 'her rigging', at: [30, 54, -0.5, 0.5], source: 'too fine to draw at any scale the chart shows her' },
  ],
}
