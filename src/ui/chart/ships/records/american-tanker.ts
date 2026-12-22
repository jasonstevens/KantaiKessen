import type { Part, ShipRecord } from '../record.ts'
import { mooringBitts, catwalk, cargoHatch, mast, skylight, vents } from './cargo.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

/** The upper deck, the poop, the boat deck and the forecastle, in feet above the waterline. */
const [DECK, POOP, BOATS, FORECASTLE] = [11, 17.5, 25.5, 21.5]

/** A pair of oil-tight hatches either side of the flying bridge, each a round lid on a square coaming. */
const tankPair = (x: number, y: number, side = 0.74): Part[] => [
  { kind: 'block', rect: [x - side, x + side, y - side, y + side], z0: DECK, z: DECK + 2, colour: 'steel', mirror: true },
  { kind: 'block', rect: [x - side * 0.6, x + side * 0.6, y - side * 0.6, y + side * 0.6], z0: DECK + 2, z: DECK + 3, colour: 'upperLight', mirror: true },
]

/** A 20 mm on its pedestal and the same to port; the platform it stands on carries the splinter wall. */
const light = (x: number, y: number, z: number, dir: number): Part => ({ kind: 'gun', x, y, r: 0.25, dir, length: 1.2, z, mirror: true })

/** A winch at a mast, its shaft carried out to a warping head at either side. */
const mastWinch = (x: number): Part[] => [
  { kind: 'block', rect: [x - 0.5, x + 0.5, -0.6, 0.6], z0: DECK, z: DECK + 4, colour: 'upper' },
  { kind: 'block', rect: [x - 0.1, x + 0.1, -2.2, 2.2], z0: DECK + 2, z: DECK + 2.8, colour: 'upperLight' },
  { kind: 'block', rect: [x - 0.28, x + 0.28, 1.9, 2.4], z0: DECK, z: DECK + 3.4, colour: 'upper', mirror: true },
]

/**
 * The American tanker of the First World War's building, from the US Navy's booklet of general plans of USS Kaweah
 * (AO-15; `art/plans/README.md`), a tanker of the Emergency Fleet Corporation's design 1128, launched by William Cramp &
 * Sons in 1919: 446 feet long and 58 broad, machinery aft and bridge amidships. The sheet gives the poop, upper and forecastle decks together
 * and the boat deck, the bridges and the gun platforms apart, laid at their stations for the plan her picture is
 * traced from; heights are its side view's, 8.39 pixels to the foot, from the line her hull is cut off at.
 *
 * She carries her Navy arms as the sheet draws them: a 5-inch at each end, four 3-inch, and 20 mm on the casing, the
 * pilot house and the forecastle's break. A tanker in the merchant service had fewer. Left out: the paravanes, hose
 * and wire reels, the stanchions round the tank hatches, the accommodation ladder, davits, rails and rigging.
 */
export const americanTanker: ShipRecord = {
  name: 'American tanker',
  asOf: 'USS Kaweah, as armed for the war',
  planLengthFt: 446,
  hull: [[0, 0], [0.07, 0.68], [0.2, 1.17], [0.5, 1.81], [1, 2.4], [1.6, 2.92], [2.5, 3.52], [3.5, 4.03], [4.5, 4.39], [6, 4.8], [8, 5.17], [10, 5.42], [12, 5.6], [15, 5.83], [18, 6], [22, 6.16], [25, 6.26], [28, 6.35], [31, 6.42], [35, 6.5], [45, 6.59], [52, 6.6], [57, 6.59], [62, 6.55], [66, 6.49], [70, 6.42], [74, 6.38], [77, 6.32], [80, 6.22], [83, 6.04], [86, 5.79], [88, 5.6], [90, 5.35], [91.5, 5.12], [93, 4.81], [94, 4.52], [95, 4.14], [96, 3.65], [97, 3], [98, 2.18], [99, 1.27], [99.5, 0.8], [99.85, 0.4], [100, 0]],
  hullZ: 10,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 10, z: DECK, hull: { from: 29, to: 90, inset: 0.14 } },
    { kind: 'deck', id: 'poop', surface: 'steel', z0: 10, z: POOP, hull: { from: 0, to: 29.4, inset: 0.14 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 10, z: FORECASTLE, hull: { from: 89.3, to: 100, inset: 0.14 } },
    // The stern gun, with the capstans and bitts abaft the house.
    { kind: 'gun', x: 3.3, y: 0, r: 0.72, dir: 180, length: 3.1, z: 23 },
    { kind: 'block', circle: [5.4, 2.1, 0.36], z0: POOP, z: POOP + 3.4, colour: 'upperLight', mirror: true },
    ...mooringBitts([[4.15, 3]], POOP),
    // The boat deck over the poop house, the 3-inch guns on their sponsons at its after corners.
    { kind: 'block', half: [[7.65, 0], [7.65, 4.95], [10, 5.24], [12, 5.42], [15, 5.65], [18, 5.82], [22, 5.98], [25, 6.08], [29.45, 6.2], [29.45, 0]], z0: POOP, z: BOATS, colour: 'steel', receives: true },
    { kind: 'block', poly: [[7.65, 2.3], ...curve([[7.45, 2.4], [7.08, 3.1], [7.12, 4.1], [7.5, 4.8]]), ...curve([[8.3, 5.2], [9.3, 5.22], [10.2, 4.7], [10.7, 3.9], [10.72, 3.1]]), [10.3, 2.3]], z0: BOATS, z: BOATS + 3.5, colour: 'upper', wall: 0.13, receives: true, mirror: true },
    { kind: 'gun', x: 9, y: 3.45, r: 0.5, dir: 180, length: 2.3, z: 31, mirror: true },
    { kind: 'block', rect: [11.05, 11.45, 2.15, 2.65], z0: BOATS, z: BOATS + 3, colour: 'upper', mirror: true },
    ...vents([[12.95, 1.8]], BOATS, 13),
    ...skylight(13.35, 15.9, 1.02, BOATS, 3),
    { kind: 'block', rect: [12.35, 13.15, -1, 1], z0: BOATS, z: BOATS + 3, colour: 'upper' },
    coveredBoat(13.4, 19.85, -4.28, 1.95, 28, 32.5),
    coveredBoat(12.95, 21.2, 4.15, 2.05, 28, 32.5),
    // The 20 mm platform on its house over the machinery hatch, its ready service boxes in the middle.
    { kind: 'block', half: [[15.45, 0], [15.45, 1.5], ...curve([[15.5, 1.85], [15.85, 2.25], [16.4, 2.48]]), ...curve([[19, 3.22], [19.7, 3.18], [20.2, 2.75], [20.4, 1.9]]), [20.45, 0]], z0: BOATS + 6, z: 38, colour: 'upper', wall: 0.13, receives: true },
    { kind: 'block', rect: [18.15, 19.95, 0.06, 0.92], z0: 38, z: 40.5, colour: 'upperLight', mirror: true },
    light(16.7, 1.3, 42, 150),
    light(19.15, 2.12, 42, 60),
    { kind: 'funnel', circle: [21.5, 0, 1.02], z: 59, blackTop: true },
    { kind: 'block', rect: [20.5, 21.5, 1.48, 2.05], z0: BOATS, z: BOATS + 3, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [23.4, 24, 0.2, 1.3], z0: BOATS, z: BOATS + 3, colour: 'upperLight', mirror: true },
    ...vents([[23.25, 1.8], [24.15, 1.7]], BOATS, 10),
    { kind: 'block', rect: [24.6, 28.85, -2.15, 2.15], z0: BOATS, z: BOATS + 3.2, colour: 'upper', receives: true },
    { kind: 'block', rect: [24.8, 26, -1.3, 1.3], z0: BOATS + 3.2, z: BOATS + 4.2, colour: 'upperLight' },
    { kind: 'tub', x: 27.95, y: 0, r: 0.72, z0: BOATS + 3.2, z: 34 },
    { kind: 'block', rect: [29.45, 32.65, -2.4, 2.4], z0: DECK, z: 27.5, colour: 'upper', receives: true },
    // The tank deck: hatches either side of the flying bridge and out at the sides, masts, winches, and the bridge itself.
    ...[34.8, 38.85, 45, 51.1, 57.8].flatMap((x) => tankPair(x, 1.25)),
    ...[68.2, 72.1, 82.6].flatMap((x) => tankPair(x, 1.2, 0.64)),
    ...[34.8, 46.95, 56.4, 72.15, 80.3].map((x): Part => ({ kind: 'block', rect: [x - 0.66, x + 0.66, 3.75, 4.75], z0: DECK, z: DECK + 1.8, colour: 'steel', mirror: true })),
    ...catwalk(32.65, 58.8, DECK, POOP, -0.35, 0.5),
    { kind: 'block', poly: [[67.4, -0.4], [76.5, -0.4], [82, -2.62], [89.4, -2.75], [89.4, -1.95], [82.2, -1.85], [77, 0.35], [67.4, 0.35]], z0: POOP - 1, z: POOP, colour: 'upperLight' },
    mast(46, 89, 52),
    ...mastWinch(47.35),
    { kind: 'jib', from: [45.6, 0.55], to: [36.6, 0.8], z: 23, width: 0.24, light: true },
    { kind: 'jib', from: [46.4, 0.55], to: [55.6, 0.8], z: 23, width: 0.24, light: true },
    { kind: 'block', rect: [54.3, 55.5, 0.5, 1.6], z0: DECK, z: DECK + 4, colour: 'upper' },
    ...vents([[56.9, 1.55]], DECK, 8),
    mast(79.3, 91, 55),
    ...mastWinch(80.8),
    { kind: 'jib', from: [79.6, 0.4], to: [88.9, 2.6], z: 24, width: 0.26, light: true },
    { kind: 'jib', from: [79.6, -0.4], to: [85, -1.2], z: 24, width: 0.26, light: true },
    ...mooringBitts([[34.4, 6], [51.2, 5.95], [70.1, 5.55], [84.7, 5.3]], DECK, 0.5),
    ...vents([[79.05, 3.65], [84.3, 3.65]], DECK, 7),
    // The 3-inch guns forward of the bridge, on platforms at her sides.
    { kind: 'block', poly: [[72.45, 2.3], [76, 2.3], [76, 4.4], ...curve([[75.95, 4.7], [75.6, 5.55], [74.9, 6.12]]), ...curve([[73.6, 6.12], [72.85, 5.55], [72.5, 4.7]])], z0: DECK, z: 23.5, colour: 'upper', wall: 0.13, receives: true, mirror: true },
    { kind: 'gun', x: 74.2, y: 4.62, r: 0.5, dir: 0, length: 2.3, z: 26.5, mirror: true },
    // The bridge: the bridge deck with its whaleboats, the navigating bridge and its wings, and the pilot house top.
    { kind: 'block', half: [[59.25, 0], [59.25, 3.6], [58.7, 3.95], [58.7, 6.2], [67.4, 6.1], [67.4, 0]], z0: DECK, z: 24.5, colour: 'steel', receives: true },
    coveredBoat(59.55, 65.1, 5.15, 1.62, 26, 30.5, { sharp: true, mirror: true }),
    { kind: 'block', rect: [60.5, 67.3, -1.78, 1.78], z0: 24.5, z: 32.5, colour: 'upper', receives: true },
    { kind: 'block', half: [[60.9, 0], [60.9, 1.8], [65.6, 1.8], [65.6, 3.35], [66.2, 3.35], [66.2, 6.15], [67.5, 6.15], [67.5, 0]], z0: 31.5, z: 36, colour: 'upper', wall: 0.13, receives: true },
    { kind: 'block', rect: [63.4, 67.4, -1.74, 1.74], z0: 32.5, z: 41, colour: 'upper', receives: true },
    { kind: 'block', rect: [63.25, 65.1, -1.72, 0.38], z0: 40.5, z: 43.5, colour: 'upperLight', wall: 0.13, receives: true },
    { kind: 'block', half: [[65.05, 0], [65.05, 3.4], ...curve([[65.08, 3.65], [65.4, 4.25], [66.3, 4.6], [67.2, 4.25], [67.55, 3.65]]), [67.58, 3.4], [67.58, 0]], z0: 40.5, z: 43.5, colour: 'upperLight', wall: 0.13, receives: true },
    light(66.3, 3.45, 48, 60),
    { kind: 'block', circle: [66.4, 0, 0.24], z0: 43.5, z: 47, colour: 'upper' },
    { kind: 'mast', x: 59.55, y: 0, legs: [], z: 68, platform: 0.4, platformZ: 66 },
    // The dry cargo hatch, the house at the forecastle's break, and the forward 5-inch gun on its round platform.
    ...cargoHatch(85.4, 87.3, 1.8, DECK),
    { kind: 'block', rect: [87.65, 89.4, -1.8, 1.8], z0: DECK, z: 28, colour: 'upper', receives: true },
    { kind: 'block', half: [[87.65, 0], [87.65, 1.85], [89.6, 1.85], ...curve([[89.65, 1.85], [90.3, 2.32], [91.9, 2.82], [93.6, 2.25], [94.7, 0]])], z0: 27.5, z: 32, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'gun', x: 91.9, y: 0, r: 0.72, dir: 0, length: 4, z: 34.5 },
    light(89.95, 3.3, 27.5, 45),
    // On the forecastle: ventilators, bitts and the capstans.
    ...mooringBitts([[93.2, 4.15]], FORECASTLE, 0.5),
    { kind: 'block', rect: [96.9, 97.5, 0.95, 1.6], z0: FORECASTLE, z: FORECASTLE + 4, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [97.9, 0.45, 0.3], z0: FORECASTLE, z: FORECASTLE + 3.4, colour: 'upperLight', mirror: true },
  ],
}
