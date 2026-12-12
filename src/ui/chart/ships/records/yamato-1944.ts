import type { Part, Point, ShipRecord } from '../record.ts'
import { secondaryHouse } from './yamato.ts'

/**
 * The Yamato class as Musashi was when lost on 24 October 1944, from Alexpl's drawing of her on Wikimedia Commons
 * (CC BY-SA 3.0; `art/plans/README.md`): a plan and side view in shaded flat colours at about 4.7 pixels to the foot,
 * by the same hand and at the same scale as his Yamato of April 1945 (`yamato.ts`), and cut at the same place on her,
 * so the tracer fits both alike. Every outline and station here is read off this drawing's pixels (the round
 * fittings by a circle fitted to each one's drawn rim, the superstructure's edge station by station where the planked
 * deck meets it); heights from its side view, at 4.71 pixels to the foot, where her main deck stands about 23 feet
 * above the water. What it shares with Yamato's record (hull, decks, turrets, funnel, tower, masts) is drawn alike in
 * the two drawings, laid one on the other, and is kept from hers. The fit of 1944: her wing 6.1-inch turrets gone,
 * her six 5-inch mounts as built, the open triple 25 mm mounts on the platforms where Yamato's added 5-inch stood,
 * and fewer mounts on the decks than Yamato's of 1945.
 * What the drawing shows that the record leaves out is listed (`leftOut`).
 */
/** Both sides of a starboard point list, for a part given once for each side. */
const sides = <T>(make: (side: 1 | -1) => T[]): T[] => [...make(1), ...make(-1)]

/**
 * A triple 25 mm mount as the drawing draws one: its body, and its three barrels side by side, trained `dir` (90 to
 * starboard, -90 to port, 0 ahead, 180 astern), its middle at x, y.
 */
function triple(x: number, y: number, dir: 0 | 90 | -90 | 180, z: number): Part {
  const out = dir === 90 || dir === 0 ? 1 : -1
  if (dir === 90 || dir === -90) {
    const edge = y + out * 0.25
    return { kind: 'mount', rect: [x - 0.38, x + 0.38, y - 0.25, y + 0.25], dir, barrels: [[x - 0.14, edge], [x, edge], [x + 0.14, edge]], length: 0.5, z }
  }
  const edge = x + out * 0.25
  return { kind: 'mount', rect: [x - 0.25, x + 0.25, y - 0.38, y + 0.38], dir, barrels: [[edge, y - 0.14], [edge, y], [edge, y + 0.14]], length: 0.5, z }
}

/** A round platform for light guns or a searchlight, its top `z` feet up. */
function tub(x: number, y: number, r: number, z0: number, z: number): Part {
  return { kind: 'block', circle: [x, y, r], z0, z, colour: 'steel', receives: true }
}

/**
 * The shielded triple 25 mm mounts, each on a round tub, trained outboard: at the deck's edge astern, abreast the
 * superstructure's ends, and on its after and forward corners. Port side, mirrored: x, y, the tub's top.
 */
const SHIELDED: [number, number, number][] = [
  [10.84, -5.43, 24], [13.26, -5.69, 24],
  [35.47, -2.76, 33], [36.24, -4.45, 30], [37.42, -5.81, 27], [39.25, -7.04, 24],
  [47.85, -7.04, 24], [49.7, -5.34, 27],
]

/**
 * The open triple 25 mm mounts in round tubs on the main deck: abreast the after 6.1-inch turret (the after one only
 * to starboard) and the forward one. Port side, mirrored.
 */
const OPEN_DECK: Point[] = [[33.48, -4.6], [53.36, -3.83]]

/**
 * The open triple 25 mm mounts on the lobes of the superstructure's first level, where Yamato's added 5-inch mounts
 * stood, each behind an L of splinter mats and ready-use lockers. Port side: x, y of the mount; the mats' outer side,
 * from x, to x, at y, and how far in their ends reach at either end.
 */
const LOBE: [number, number, number, number, number, number, number][] = [
  [39.7, -4.82, 38.96, 40.47, -5.43, -4.41, -5.14],
  [41.82, -4.7, 41.08, 42.64, -5.2, -4.98, -4.98],
  [43.45, -4.45, 42.72, 44.27, -5.06, -4.82, -4.82],
  [47.25, -4.58, 46.52, 48.04, -5.0, -4.78, -4.04],
]

/**
 * The 5-inch twin mounts, three a side as she was built, on the superstructure's upper level, each trained out over
 * the side. Port side: x, y of the mount, where its barrels end, its tub's top.
 */
const FIVE_INCH: [number, number, number, number][] = [
  [38.11, -2.75, -4.41, 44], [41.2, -2.78, -4.41, 44], [45.66, -2.82, -4.41, 44],
]

export const yamato1944: ShipRecord = {
  name: 'Yamato class',
  asOf: 'February to November 1944, as Musashi was at her loss on 24 October 1944',
  planLengthFt: 862.9,
  // Her deck's edge as drawn: the pointed stern, the narrower stretch abreast the aircraft deck, her full beam of 127
  // feet amidships, and the long bow.
  hull: [
    [0, 0], [0.25, 0.32], [0.5, 0.88], [0.75, 1.23], [1, 1.47], [1.5, 1.84], [2, 2.06], [3, 2.5], [4, 2.92], [5, 3.36], [6, 3.8], [7, 4.1],
    [8, 4.6], [9, 5.2], [10, 5.66], [11, 6.2], [12, 6.6], [13, 6.75], [20.5, 6.7], [21.5, 7.2], [22, 7.4], [27, 7.42], [27.5, 7.65], [58, 7.65],
    [59, 7.62], [60, 7.55], [62, 7.4], [64, 7.25], [66, 6.98], [68, 6.79], [70, 6.64], [72, 6.4], [74, 6.05], [76, 5.78], [78, 5.39], [80, 5.07],
    [82, 4.73], [84, 4.31], [86, 3.97], [88, 3.65], [90, 3.41], [92, 3.06], [94, 2.82], [96, 2.6], [98, 2.35], [99, 2.03], [99.5, 1.54],
    [99.75, 1.15], [100, 0],
  ],
  hullZ: 23,
  parts: [
    // Her decks: the well at the stern, a deck lower, reaching forward in a point between the catapults; the steel
    // aircraft deck; the planked main deck from abaft the third turret to the forecastle; the steel forecastle.
    {
      kind: 'deck',
      id: 'well',
      surface: 'steel',
      z0: 12,
      z: 17,
      half: [[0, 0], [0.25, 0.32], [0.5, 0.88], [0.75, 1.23], [1, 1.47], [1.5, 1.84], [2, 2.06], [3, 2.5], [4, 2.92], [5, 3.36], [5.4, 3.54], [9.1, 1.98], [9.1, 0]],
    },
    {
      kind: 'deck',
      id: 'aircraft',
      surface: 'steel',
      z0: 17,
      z: 23,
      half: [[9.1, 0], [9.1, 1.98], [5.4, 3.54], [6, 3.8], [7, 4.1], [8, 4.6], [9, 5.2], [10, 5.66], [11, 6.2], [12, 6.6], [13, 6.75], [20.5, 6.7], [21.5, 7.2], [22, 7.4], [23.9, 7.42], [25.45, 4.6], [25.45, 0]],
    },
    {
      kind: 'deck',
      id: 'main',
      surface: 'planking',
      z0: 17,
      z: 23,
      half: [
        [25.45, 0], [25.45, 4.6], [23.9, 7.42], [27, 7.42], [27.5, 7.65], [58, 7.65], [59, 7.62], [60, 7.55], [62, 7.4], [64, 7.25], [66, 6.98], [68, 6.79],
        [70, 6.64], [72, 6.4], [74, 6.05], [76, 5.78], [78, 5.39], [80, 5.07], [82, 4.73], [82.33, 4.6], [83.3, 2.35], [83.3, 0],
      ],
    },
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'steel',
      z0: 17,
      z: 24,
      half: [[83.3, 0], [83.3, 2.35], [82.33, 4.6], [84, 4.31], [86, 3.97], [88, 3.65], [90, 3.41], [92, 3.06], [94, 2.82], [96, 2.6], [98, 2.35], [99, 2.03], [99.5, 1.54], [99.75, 1.15], [100, 0]],
    },

    // At the stern, the aircraft crane: its lattice post on her centre line, to 67 feet, and its jib lowered forward
    // along her centre line over the hatch to the hangar beneath. No guns on the deck astern of it in 1944.
    { kind: 'block', circle: [3.15, 0, 0.45], z0: 17, z: 24, colour: 'upper' },
    { kind: 'mast', x: 3.15, y: 0, legs: [], z: 67, platform: 0.2, platformZ: 30 },
    { kind: 'block', rect: [5.95, 10.3, -1.38, 1.38], z0: 16, z: 18, colour: 'upper', receives: true },
    { kind: 'jib', from: [2.6, 0], to: [10.2, 0], z: 31, width: 0.45 },
    // The two catapults, trained fore and aft on their turntables at the well's sides, which stand out over the side.
    ...sides((side): Part[] => [tub(6.56, 3.79 * side, 0.74, 12, 22)]),
    { kind: 'catapult', x0: 2.1, x1: 8.9, y: 3.7, width: 0.5, z: 25 },
    { kind: 'catapult', x0: 2.1, x1: 8.9, y: -3.7, width: 0.5, z: 25 },
    // The aircraft deck's rails and turntables, along which aircraft were wheeled from the hangar hatch to the
    // catapults and stowed: the rail across her, the rails running aft from the turntable on her centre line, and the
    // long rails along her sides.
    { kind: 'line', on: 'aircraft', points: [[12.05, -4.6], [12.05, 4.6]] },
    ...sides((side): Part[] => [
      { kind: 'line', on: 'aircraft', points: [[16.92, 0], [12.05, 1.85 * side]] },
      { kind: 'line', on: 'aircraft', points: [[12.05, 1.85 * side], [9.1, 1.98 * side]] },
      { kind: 'line', on: 'aircraft', points: [[12.05, 4.25 * side], [23.9, 5.6 * side]] },
      { kind: 'ring', on: 'aircraft', circle: [12.05, 1.85 * side, 0.45] },
      { kind: 'ring', on: 'aircraft', circle: [12.05, 4.25 * side, 0.45] },
      { kind: 'hatch', on: 'aircraft', rect: span(13.8, 15.35, 5.1, 6.33, side) },
      { kind: 'hatch', on: 'aircraft', rect: span(15.95, 19.85, 5.15, 6.25, side) },
    ]),
    { kind: 'ring', on: 'aircraft', circle: [16.92, 0, 0.45] },

    // The three 18.1-inch turrets: the third trained aft over the aircraft deck, the second superfiring over the
    // first. Each gun house is the plan's outer edge of the second's, read edge by edge off the drawing (12
    // December 2026), its sloped side plates included and not only its flat roof: its rear rounded at the corners,
    // its sides spreading forward to their widest two thirds of the way along, and its angled front faces closing
    // to the gun ports; the others set by their rangefinder hoods and fronts. The rangefinder's hoods stand out
    // either side at the rear, and a sighting hood on each side plate forward.
    { kind: 'turret', dir: 180, half: [[22.88, 1.85], [23.3, 2.09], [23.7, 2.31], [24.1, 2.53], [24.55, 2.67], [25.05, 2.67], [27.84, 2.3], [27.85, 2.21], [29.05, 2.21], [29.2, 2.16], [29.3, 2.02], [29.4, 1.62], [29.5, 1.1], [29.55, 0]], hoods: [[24.34, 24.57, 2.34, 2.57]], barbette: [25.25, 2.95], barrels: [-1.17, 0, 1.17], muzzle: 18.1, z0: 23, barbetteZ: 26, barrelZ: 31, z: 38 },
    { kind: 'block', rect: [27.85, 29.0, 2.09, 3.12], z0: 30, z: 36, colour: 'upperLight', mirror: true },
    { kind: 'turret', dir: 0, half: [[56.95, 0], [57, 1.1], [57.1, 1.62], [57.2, 2.02], [57.3, 2.16], [57.45, 2.21], [58.65, 2.21], [58.66, 2.3], [61.45, 2.67], [61.95, 2.67], [62.4, 2.53], [62.8, 2.31], [63.2, 2.09], [63.62, 1.85]], hoods: [[61.93, 62.16, 2.34, 2.57]], barbette: [61.25, 2.95], barrels: [-1.17, 0, 1.17], muzzle: 68.4, z0: 23, barbetteZ: 33, barrelZ: 37, z: 44 },
    { kind: 'block', rect: [57.52, 58.65, 2.09, 3.1], z0: 36, z: 42, colour: 'upperLight', mirror: true },
    { kind: 'turret', dir: 0, half: [[65.47, 0], [65.52, 1.1], [65.62, 1.62], [65.72, 2.02], [65.82, 2.16], [65.97, 2.21], [67.17, 2.21], [67.18, 2.3], [69.97, 2.67], [70.47, 2.67], [70.92, 2.53], [71.32, 2.31], [71.72, 2.09], [72.14, 1.85]], hoods: [[70.45, 70.68, 2.34, 2.57]], barbette: [69.75, 2.95], barrels: [-1.17, 0, 1.17], muzzle: 76.9, z0: 23, barbetteZ: 25, barrelZ: 27, z: 33.6 },
    { kind: 'block', rect: [66.04, 67.17, 2.09, 3.1], z0: 26, z: 32, colour: 'upperLight', mirror: true },

    // The 6.1-inch triple turrets fore and aft of the superstructure, each on a deckhouse standing on the main deck:
    // its gun house running on under the rangefinder across its rear to its rounded end, the rangefinder's hoods at
    // its ends on the house's side.
    { kind: 'block', poly: [[31.18, -1.05], [31.9, -2.3], [33.3, -2.3], [33.3, 2.3], [31.9, 2.3], [31.18, 1.05]], z0: 23, z: 43, colour: 'upper', receives: true },
    { kind: 'turret', dir: 180, half: secondaryHouse(30.4, 180), hoods: [], barbette: [31.95, 1.15], barrels: [-0.56, 0, 0.57], muzzle: 28.36, z0: 43, barbetteZ: 44, barrelZ: 48, z: 53 },
    { kind: 'block', rect: [32.03, 32.85, -1.68, 1.68], z0: 43, z: 55, colour: 'upperLight', receives: true },
    // The rangefinder's hoods, at its ends on the gun house's side of it, standing out beyond the house.
    { kind: 'block', rect: [31.75, 32.07, 1.22, 1.59], z0: 43, z: 51, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [52.97, 54.44, -1.6, 1.6], z0: 23, z: 40, colour: 'upper', receives: true },
    { kind: 'block', rect: [52.56, 54.44, 1.55, 2.45], z0: 23, z: 40, colour: 'upper', receives: true, mirror: true },
    { kind: 'turret', dir: 0, half: secondaryHouse(55.98, 0), hoods: [], barbette: [54.2, 1.15], barrels: [-0.57, 0, 0.57], muzzle: 58.0, z0: 40, barbetteZ: 44, barrelZ: 50, z: 55.6 },
    { kind: 'block', rect: [53.53, 54.22, -1.68, 1.68], z0: 44, z: 57.5, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [54.22, 54.55, 1.22, 1.59], z0: 44, z: 53, colour: 'upperLight', mirror: true },

    // The superstructure: its first level, its edge as drawn station by station where the planked deck meets it,
    // stepping out abaft to the corner tubs and swelling into four lobes a side for the open triple mounts; and above
    // it the level carrying the 5-inch mounts and the funnel, its edge between their tubs.
    {
      kind: 'block',
      half: [
        [33.3, 0], [33.3, 2.3], [34.5, 2.3], [34.5, 3.6], [35.45, 4.0], [36.6, 5.07], [38.4, 5.15], [38.5, 5.45], [38.75, 5.8], [39.0, 5.94],
        [39.7, 6.0], [40.25, 5.94], [40.5, 5.8], [40.75, 5.5], [41.0, 5.58], [41.5, 5.72], [41.88, 5.76], [42.25, 5.72], [42.6, 5.63],
        [43.0, 5.75], [43.4, 5.8], [43.75, 5.75], [44.0, 5.65], [44.25, 5.43], [44.5, 5.06], [44.75, 4.72], [45.5, 4.64], [46.0, 4.79],
        [46.25, 5.31], [46.5, 5.58], [47.0, 5.75], [47.25, 5.8], [47.75, 5.65], [48.0, 5.5], [48.25, 5.23], [48.5, 4.03], [48.75, 3.66],
        [49.5, 3.85], [50.0, 3.66], [50.25, 3.37], [50.5, 2.86], [51.0, 2.78], [51.25, 2.66], [51.5, 2.41], [51.75, 1.85], [52.25, 1.4],
        [52.3, 0],
      ],
      z0: 23,
      z: 33,
      colour: 'steel',
      receives: true,
    },
    {
      kind: 'block',
      half: [[34.4, 0], [34.4, 2.6], [37.0, 2.6], [37.2, 2.74], [47.4, 2.74], [47.6, 2.6], [51.9, 2.0], [52.2, 0]],
      z0: 33,
      z: 43,
      colour: 'steel',
      receives: true,
    },
    // The shielded triple 25 mm mounts on their tubs, trained outboard.
    ...SHIELDED.flatMap(([x, y, z]): Part[] => sides((side) => [tub(x, y * side, 0.82, z - 3, z), triple(x, y * side, side === 1 ? -90 : 90, z + 7)])),
    // The open triple 25 mm mounts in their round tubs on the main deck, one more to starboard than to port.
    ...OPEN_DECK.flatMap(([x, y]): Part[] => sides((side) => [tub(x, y * side, 0.8, 22, 24), triple(x, y * side, side === 1 ? -90 : 90, 26.5)])),
    tub(31.09, 4.59, 0.8, 22, 24),
    triple(31.09, 4.59, 90, 26.5),
    // The open triple 25 mm mounts on the first level's lobes, each behind its L of splinter mats and lockers.
    ...LOBE.flatMap(([x, y, from, to, at, aft, fore]): Part[] =>
      sides((side): Part[] => [
        { kind: 'block', rect: [from, to, Math.min(at * side, (at + 0.12) * side), Math.max(at * side, (at + 0.12) * side)], z0: 33, z: 36, colour: 'deck' },
        { kind: 'block', rect: [from, from + 0.12, Math.min(at * side, aft * side), Math.max(at * side, aft * side)], z0: 33, z: 36, colour: 'deck' },
        { kind: 'block', rect: [to - 0.12, to, Math.min(at * side, fore * side), Math.max(at * side, fore * side)], z0: 33, z: 36, colour: 'deck' },
        triple(x, y * side, side === 1 ? -90 : 90, 38),
      ]),
    ),
    // The 5-inch twin mounts on their tubs.
    ...FIVE_INCH.flatMap(([x, y, tip, z]): Part[] =>
      sides((side): Part[] => [
        tub(x, y * side, 1.2, z - 4, z),
        { kind: 'mount', rect: [x - 0.42, x + 0.42, Math.min((y - 0.5) * side, (y + 0.6) * side), Math.max((y - 0.5) * side, (y + 0.6) * side)], dir: -90 * side, barrels: [[x - 0.15, (y - 0.5) * side], [x + 0.15, (y - 0.5) * side]], length: y - 0.5 - tip, z: z + 8 },
      ]),
    ),

    // Aft of the funnel: the after control station, a round tower to 83 feet, with open triple 25 mm mounts round it
    // on tubs at 60 feet, and the main mast, raked aft, on its two spread legs.
    { kind: 'block', circle: [34.9, 0, 0.8], z0: 43, z: 70, colour: 'upper', receives: true },
    { kind: 'block', circle: [34.9, 0, 0.55], z0: 70, z: 83, colour: 'upperLight', receives: true },
    ...sides((side): Part[] => [tub(33.9, 1.0 * side, 0.85, 43, 60), triple(33.9, 1.0 * side, 180, 62.5), tub(36.8, 1.5 * side, 0.82, 43, 60), triple(36.8, 1.5 * side, side === 1 ? 90 : -90, 62.5)]),
    { kind: 'mast', x: 35.2, y: 0, legs: [[37.85, 0], [33.5, -2.6], [33.5, 2.6]], z: 135, platform: 0.3, platformZ: 120 },
    // Small round fittings either side abaft the funnel, and the searchlights round it, eight of them.
    { kind: 'block', circle: [38.43, 1.48, 0.48], z0: 43, z: 52, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [40.9, 1.32, 0.33], z0: 43, z: 58, colour: 'upperLight', mirror: true },
    { kind: 'searchlight', x: 34.51, y: 2.07, r: 0.42, z: 50, mirror: true },
    { kind: 'searchlight', x: 44.03, y: 1.57, r: 0.42, z: 62, mirror: true },
    { kind: 'searchlight', x: 45.7, y: 2.12, r: 0.42, z: 62, mirror: true },
    { kind: 'searchlight', x: 47.93, y: 3.16, r: 0.42, z: 62, mirror: true },
    // A small searchlight either side on the first level, between the middle and forward 5-inch mounts.
    { kind: 'searchlight', x: 43.09, y: 3.43, r: 0.31, z: 38, mirror: true },
    // The platform between the forward inner 5-inch mounts, carrying two of the searchlights.
    { kind: 'block', rect: [45.3, 46.15, -2.4, 2.4], z0: 52, z: 60, colour: 'steel', receives: true },

    // The funnel, raked aft: its casing sloping down forward from the oval top, which is filled by its grating.
    { kind: 'block', poly: [[39.0, -1.1], [43.0, -1.1], [45.3, -0.5], [45.3, 0.5], [43.0, 1.1], [39.0, 1.1]], z0: 43, z: 88, colour: 'upper', receives: true },
    {
      kind: 'funnel',
      oval: [38.95, 42.65, -1.05, 1.05],
      z: 100,
      grating: {
        mouth: [39.11, 42.48, -0.87, 0.85],
        columns: [[39.77, 40.06], [40.21, 40.36], [40.51, 40.7], [40.82, 41], [41.17, 41.39]],
        rows: [[-0.64, -0.29], [-0.15, 0.17], [0.32, 0.66]],
      },
    },

    // The tower: its base on the superstructure, with its wings carrying four open triple 25 mm mounts at 42 feet,
    // then its tiers as the side view draws them, to the planked bridge, the 15-metre rangefinder across the top, the
    // director over it, and the mast.
    { kind: 'block', half: [[47.5, 0], [47.5, 1.6], [48.2, 2.9], [48.9, 3.0], [50.6, 2.0], [51.5, 1.8], [52.2, 1.2], [52.2, 0]], z0: 43, z: 62, colour: 'upper', receives: true },
    ...sides((side): Part[] => [tub(49.45, 2.94 * side, 0.8, 33, 41.5), triple(49.45, 2.94 * side, side === 1 ? 90 : -90, 44), tub(50.76, 1.99 * side, 0.8, 33, 41.5), triple(50.76, 1.99 * side, 0, 44)]),
    { kind: 'block', half: [[47.4, 0], [47.4, 1.5], [47.9, 1.75], [50.7, 1.75], [51.2, 1.3], [51.2, 0]], z0: 62, z: 72, colour: 'upper', receives: true },
    { kind: 'block', half: [[47.5, 0], [47.5, 1.6], [50.6, 1.6], [51.5, 1.0], [51.5, 0]], z0: 72, z: 87, colour: 'upperLight', receives: true },
    { kind: 'block', half: [[47.7, 0], [47.7, 1.2], [49.9, 1.2], [50.3, 0.8], [50.3, 0]], z0: 87, z: 106, colour: 'upperLight', receives: true },
    { kind: 'block', half: [[48.0, 0], [48.0, 1.6], [49.3, 1.6], [50.2, 1.3], [50.6, 0.7], [50.6, 0]], z0: 104, z: 108, colour: 'deck', receives: true },
    { kind: 'block', half: [[48.0, 0], [48.0, 0.85], [49.0, 0.85], [49.6, 0.5], [49.7, 0]], z0: 108, z: 115, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [48.3, 48.7, -2.97, 2.97], z0: 112, z: 117, colour: 'upperLight' },
    { kind: 'block', circle: [48.75, 0, 0.55], z0: 115, z: 125, colour: 'upperLight' },
    { kind: 'mast', x: 48.75, y: 0, legs: [], z: 140, platform: 0.2, platformZ: 129 },

    // Forward: the breakwater before the first turret, a hatch, and on the forecastle the windlasses, the capstan and
    // the cables running to the hawse pipes.
    { kind: 'block', poly: [[74.4, -4.0], [75.4, -2.4], [75.4, 2.4], [74.4, 4.0], [74.28, 3.93], [75.27, 2.4], [75.27, -2.4], [74.28, -3.93]], z0: 22, z: 26, colour: 'steel' },
    { kind: 'block', rect: [82.45, 83.6, 0.05, 1.55], z0: 22, z: 26, colour: 'upper', receives: true },
    { kind: 'block', circle: [85.2, 1.42, 0.4], z0: 23, z: 26, colour: 'upper', mirror: true },
    { kind: 'block', circle: [88.46, 0.25, 0.32], z0: 23, z: 26, colour: 'upper' },
    ...sides((side): Part[] => [
      { kind: 'chain', on: 'forecastle', points: [[85.6, 1.42 * side], [92.5, 1.42 * side]] },
      { kind: 'chain', on: 'forecastle', points: [[92.5, 1.42 * side], [97.6, 1.85 * side]] },
    ]),
  ],
  leftOut: [
    { what: 'the red-brown walkways painted along the aircraft deck', at: [10.2, 24.5, -4.0, 4.0], source: "the record's paints, which have no red" },
    { what: 'the rigging, wireless aerials and flags', at: [33, 50, -3, 3], source: 'too fine to draw at any scale the chart shows her' },
    { what: 'the Type 13 and Type 22 radar aerials on the tower and the mainmast', at: [47.5, 50, -1.5, 1.5], source: 'too fine to draw at any scale the chart shows her' },
    { what: 'single 25 mm guns, ready-use lockers and small ventilators on the decks', at: [28, 58, -4.5, 4.5], source: 'too small to draw at any scale the chart shows her' },
  ],
}

/** From x, to x, and from y to y, as given (1) or mirrored (-1), as a rectangle. */
function span(x0: number, x1: number, y0: number, y1: number, side: 1 | -1): [number, number, number, number] {
  return side === 1 ? [x0, x1, y0, y1] : [x0, x1, -y1, -y0]
}
