import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The Grimsby class sloop as the Australian ships were built, from the plans "as fitted" of HMAS Yarra (Cockatoo
 * Island, February 1936; National Archives of Australia, MP611/1, 129/Y1 and 129/Y2, public domain, from the Internet
 * Archive's copy; `art/plans/README.md`), at a quarter of an inch to the foot: her upper deck, the forecastle deck
 * carried aft over it, the signal deck and the bridge, laid over one another by her ends and the house under them; and
 * her profile, on its drawn waterline, for every height. Everything on her is read off the plans over a grid of
 * hundredths of her length and laid back over them.
 *
 * Yarra kept her three single 4-inch guns until she was sunk in March 1942. Swan and Warrego, a year or two later,
 * carried twin 4-inch mountings by then, which are not drawn, nor is the quadruple 0.5-inch machine gun, which this plan
 * of peacetime doesn't place. The saluting guns it does draw are left out.
 */
const FT = 266.25
const { bitts, boat, float, openMount, winch } = fittings(FT)

/** Her upper deck, forecastle deck, signal deck and bridge, feet above the waterline. */
const UPPER = 8.4
const FORECASTLE = 15.2
const SIGNAL = 22.6
const BRIDGE = 30
const GUN = { calibreIn: 4, barrelFt: 11.2, baseFt: 3.3 }

/** An engine room skylight's or a vent's square hatch. */
const hatch = (x: number, y: number): Part => ({ kind: 'block', rect: [x - 0.5, x + 0.5, y - 0.42, y + 0.42], z0: FORECASTLE, z: FORECASTLE + 4, colour: 'upperLight' })
/** A cowl ventilator. */
const vent = (x: number, y: number, z: number, r = 0.32): Part => ({ kind: 'block', circle: [x, y, r], z0: FORECASTLE, z, colour: 'upperLight' })

export const grimsby: ShipRecord = {
  name: 'Grimsby class',
  asOf: 'Yarra as fitted, 1936',
  planLengthFt: FT,
  hull: [
    [0, 1.2], [0.08, 1.75], [0.25, 2.2], [0.5, 2.58], [1, 3.04], [1.5, 3.37], [2, 3.6], [3, 3.88], [4, 4.09], [5, 4.26], [6, 4.41], [8, 4.66], [10, 4.87], [12, 5.05], [15, 5.28], [18, 5.48],
    [21, 5.65], [25, 5.85], [30, 6.05], [35, 6.2], [40, 6.28], [45, 6.29], [50, 6.28], [55, 6.27], [60, 6.24], [65, 6.17], [70, 6.03], [75, 5.8], [78, 5.61], [81, 5.36],
    [84, 5.04], [86, 4.75], [88, 4.41], [90, 3.99], [92, 3.48], [94, 2.85], [95, 2.48], [96, 2.06], [97, 1.59], [98, 1.08], [99, 0.55], [99.6, 0.24], [100, 0],
  ],
  hullZ: UPPER - 1,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 6, z: UPPER, hull: { from: 0, to: 41, inset: 0.15 } },
    // The after house under the forecastle deck, and that deck carried aft over it, widening to her side amidships.
    { kind: 'block', half: [[19.4, 0], [19.4, 3.25], [40.8, 3.25], [40.8, 0]], z0: UPPER, z: FORECASTLE - 0.8, colour: 'upper' },
    {
      kind: 'deck', id: 'after', surface: 'planking', z0: FORECASTLE - 1, z: FORECASTLE,
      half: [[19.2, 0], [19.2, 3.1], [19.45, 3.32], [22.4, 3.32], [23.1, 3.72], [25.8, 3.72], [26.7, 3.32], [30.7, 3.32], [40.9, 6.18], [41.1, 6.18], [41.1, 0]],
    },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 6, z: FORECASTLE, hull: { from: 41, to: 88.6, inset: 0.15 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 6, z: FORECASTLE + 1.6, hull: { from: 88.5, to: 99.9, inset: 0.15 } },
    // The minesweeping floats and davits on the quarterdeck, the winch, and the towing hook at the deck's end.
    { kind: 'block', poly: curve([[2.6, 2.95], [3.4, 2.62], [5, 2.5], [6.6, 2.62], [8.2, 3.02], [6.6, 3.42], [5, 3.5], [3.4, 3.35], [2.6, 2.95]], 4).slice(0, -1), z0: UPPER, z: UPPER + 3.4, colour: 'upperLight', mirror: true },
    { kind: 'block', poly: [[2.85, 3.5], [5, 3.95], [4.85, 4.2], [2.75, 3.72]], z0: UPPER, z: UPPER + 2.4, colour: 'upper', mirror: true },
    { kind: 'block', circle: [2.3, 1.62, 0.42], z0: UPPER, z: UPPER + 7, colour: 'upperLight', mirror: true },
    { kind: 'jib', from: [2.3, 1.62], to: [-0.5, 1.62], z: UPPER + 9.6, width: 0.24 },
    { kind: 'jib', from: [2.3, -1.62], to: [-0.5, -1.62], z: UPPER + 9.6, width: 0.24 },
    ...bitts(9.4, 3.2, UPPER, { lengthFt: 4, mirror: true }),
    { kind: 'block', rect: [8.95, 9.75, -1.5, -0.95], z0: UPPER, z: UPPER + 2, colour: 'upper' },
    { kind: 'block', rect: [8.95, 9.75, 0.75, 1.3], z0: UPPER, z: UPPER + 2, colour: 'upper' },
    ...winch(13.7, 0, UPPER, 7, 13),
    { kind: 'block', rect: [14.9, 15.7, -1.1, 1.1], z0: UPPER, z: UPPER + 3, colour: 'upper' },
    { kind: 'block', rect: [17.05, 18.35, -0.4, 0.55], z0: UPPER, z: UPPER + 2.6, colour: 'upper' },
    { kind: 'block', half: [...curve([[17.5, 0], [17.65, 0.4], [18.1, 0.7], [19.2, 0.75]], 3), [19.2, 0]], z0: FORECASTLE - 1, z: FORECASTLE, colour: 'steel' },
    ...bitts(30.3, 5.4, UPPER, { lengthFt: 4, mirror: true }),
    // The after 4-inch gun, trained aft, with the skylight abaft it and its locker forward.
    { kind: 'block', rect: [19.95, 20.75, -0.52, 0.55], z0: FORECASTLE, z: FORECASTLE + 2, colour: 'upper' },
    ...openMount(24.75, 0, FORECASTLE, 180, GUN),
    { kind: 'block', rect: [29.95, 31.45, -1.75, -0.62], z0: FORECASTLE, z: FORECASTLE + 4, colour: 'upper' },
    { kind: 'block', rect: [29.2, 29.95, 0.3, 1], z0: FORECASTLE, z: FORECASTLE + 2, colour: 'upper' },
    // The mainmast, and the engine room's skylights and vents.
    { kind: 'mast', x: 32.35, y: 0, legs: [], z: 55, platform: 0.18, platformZ: 50 },
    { kind: 'block', rect: [32.4, 39, -2.25, 1.25], z0: FORECASTLE, z: FORECASTLE + 0.8, colour: 'steel', receives: true },
    ...[-0.55].flatMap((y): Part[] => [34, 35.3, 36.6].map(x => hatch(x, y))),
    ...[0.65, -1.75].map(y => hatch(36.2, y)),
    { kind: 'block', rect: [32.55, 33.4, -2.2, -0.9], z0: FORECASTLE, z: FORECASTLE + 3, colour: 'upper' },
    vent(34.8, -1.8, FORECASTLE + 13), vent(34.75, 0.7, FORECASTLE + 13),
    { kind: 'block', circle: [37.35, 0.02, 0.22], z0: FORECASTLE, z: FORECASTLE + 17, colour: 'upper' },
    { kind: 'block', rect: [38, 38.7, -1.2, 0.55], z0: FORECASTLE, z: FORECASTLE + 3, colour: 'upper' },
    { kind: 'block', rect: [40.1, 40.9, -0.35, 0.9], z0: FORECASTLE, z: FORECASTLE + 1.6, colour: 'upper' },
    { kind: 'block', rect: [41, 45.4, -2.3, 1.3], z0: FORECASTLE, z: FORECASTLE + 0.8, colour: 'steel', receives: true },
    ...[41.75, 43, 44.15].map(x => hatch(x, -0.55)),
    ...[0.65, -1.75].map(y => hatch(41.9, y)),
    vent(43.4, -1.8, FORECASTLE + 9), vent(43.35, 0.7, FORECASTLE + 9),
    // The searchlight on its tower over the boiler room vent, with the lockers under it.
    { kind: 'block', rect: [44.75, 47.6, -2.3, -1.05], z0: FORECASTLE, z: FORECASTLE + 4, colour: 'upper' },
    { kind: 'block', rect: [45.3, 47.85, -1.05, 1.15], z0: FORECASTLE, z: 21, colour: 'upper' },
    { kind: 'block', circle: [46.55, 0, 1.2], z0: 24.6, z: 28, colour: 'steel', receives: true, wall: 3 },
    { kind: 'searchlight', x: 46.55, y: 0, r: 0.62, z: 32 },
    { kind: 'block', rect: [45.5, 47.7, 1.3, 1.95], z0: FORECASTLE, z: FORECASTLE + 3, colour: 'upper' },
    // The motor boat to starboard and the life float to port, and the whalers abreast the funnel.
    ...boat(45.1, 4.3, FORECASTLE + 1.5, 25, 7),
    ...float(47.9, -4.95, FORECASTLE + 0.5, 10, 5),
    ...boat(55.7, 4.75, FORECASTLE + 3.6, 27, 6.4, { mirror: true }),
    { kind: 'block', rect: [49.85, 50.8, -1.25, 0.05], z0: FORECASTLE, z: FORECASTLE + 1.8, colour: 'upper' },
    ...[[40.95, -5.05], [39.95, -5.05], [50.1, -4.35], [54.6, -2.65], [50.7, 1.55], [54.6, 2.65], [50, 3.75]].map(([x, y]) => vent(x!, y!, FORECASTLE + 6, 0.27)),
    // The funnel on its casing, the galley skylights and vents.
    { kind: 'block', rect: [50.95, 55.4, -2.2, 2.2], z0: FORECASTLE, z: FORECASTLE + 1, colour: 'steel', receives: true },
    { kind: 'block', capsule: [51, 55.15, -1.32, 1.32], z0: FORECASTLE, z: 19.6, colour: 'upper' },
    { kind: 'funnel', oval: [50.65, 53.75, -1.18, 1.18], z: 40.5, grating: true },
    { kind: 'block', rect: [55.45, 56.5, -1.15, 1.15], z0: FORECASTLE, z: FORECASTLE + 3, colour: 'upper' },
    { kind: 'block', rect: [53, 54.9, -2.2, -1.55], z0: FORECASTLE, z: FORECASTLE + 3, colour: 'upper' },
    { kind: 'block', rect: [56.4, 57, 1.35, 2.1], z0: FORECASTLE, z: FORECASTLE + 6, colour: 'upper' },
    // The pole foremast with its crow's nest, and the cabins under the signal deck.
    { kind: 'mast', x: 58.35, y: 0, legs: [], z: 68, platform: 0.42, platformZ: 60 },
    { kind: 'block', rect: [58.2, 58.7, -2.15, -1.55], z0: FORECASTLE, z: 27, colour: 'upperLight' },
    { kind: 'block', rect: [59.3, 60.8, -2.5, -1.7], z0: FORECASTLE, z: FORECASTLE + 5, colour: 'upper' },
    { kind: 'block', half: [[60.75, 0], [60.75, 3.36], [74.7, 3.36], ...curve([[74.7, 3.36], [75.05, 3.2], [75.2, 2.9]], 2), [75.2, 0]], z0: FORECASTLE, z: SIGNAL - 0.8, colour: 'upper' },
    ...[-1, 1].map((s): Part => ({ kind: 'jib', from: [65.4, s * 3.75], to: [72.1, s * 3.75], z: 23, width: 0.26 })),
    {
      kind: 'deck', id: 'signal', surface: 'planking', z0: SIGNAL - 1.2, z: SIGNAL,
      half: [[59.6, 0], [59.6, 3.36], [72.3, 3.36], ...curve([[72.3, 3.36], [73.1, 3.62], [73.9, 3.7], [74.9, 3.58], [75.9, 3.24]], 4), [77.45, 1.2], [77.45, 0]],
    },
    // The blast screen over No. 1 gun, sloping up forward of the signal deck.
    { kind: 'block', half: [[77.4, 0], [77.4, 1.25], [75.95, 3.2], [81.3, 2.45], ...curve([[81.3, 2.45], [81.85, 2.2], [82.05, 1.7]], 3), [82.05, 0]], z0: SIGNAL + 1.4, z: SIGNAL + 2.4, colour: 'steel', receives: true },
    // The chart house and wheelhouse, the lockers and skylight before them, and No. 2 gun.
    { kind: 'block', half: [[60.55, 0], [60.55, 1.7], [63.4, 1.7], [65.2, 2.05], [67.2, 2.05], [67.2, 0]], z0: SIGNAL, z: BRIDGE - 0.6, colour: 'upper' },
    { kind: 'block', rect: [68.3, 69.9, -2.32, -0.98], z0: SIGNAL, z: SIGNAL + 4, colour: 'upper' },
    { kind: 'block', rect: [68, 69.7, 1.02, 1.98], z0: SIGNAL, z: SIGNAL + 4, colour: 'upper' },
    { kind: 'block', rect: [69.1, 69.95, -0.78, 0.78], z0: SIGNAL, z: SIGNAL + 2.4, colour: 'upperLight' },
    { kind: 'block', rect: [59.65, 60.7, 3.4, 3.85], z0: SIGNAL - 1, z: SIGNAL + 3, colour: 'upper', mirror: true },
    { kind: 'searchlight', x: 62.35, y: 3.35, r: 0.32, z: SIGNAL + 5, mirror: true },
    ...openMount(73.9, 0, SIGNAL, 0, GUN),
    // The open bridge with its lookouts' wings, the director and the rangefinder on their platforms.
    { kind: 'block', half: [[59.8, 0], [59.8, 2.05], [67.95, 2.05], [67.95, 0]], z0: BRIDGE - 0.8, z: BRIDGE, colour: 'steel', receives: true, wall: 3.6 },
    { kind: 'block', poly: [[60.2, 1.95], ...curve([[60.2, 2.1], [60.35, 2.5], [60.85, 2.72], [61.4, 2.52], [61.68, 2.05]], 4), [61.7, 1.95]], z0: BRIDGE - 0.8, z: BRIDGE, colour: 'steel', receives: true, wall: 3.6, mirror: true },
    { kind: 'block', rect: [66.35, 67.85, -2.62, -1.5], z0: BRIDGE - 0.8, z: BRIDGE + 4, colour: 'upper' },
    { kind: 'block', capsule: [65.35, 67.4, -0.72, 0.72], z0: BRIDGE, z: BRIDGE + 0.8, colour: 'steel' },
    { kind: 'block', circle: [67, 0, 0.3], z0: BRIDGE, z: BRIDGE + 6, colour: 'upperLight' },
    { kind: 'block', rect: [63.55, 64.35, -1.25, -0.35], z0: BRIDGE, z: BRIDGE + 1, colour: 'steel' },
    { kind: 'block', rect: [63.55, 64.35, -0.22, 0.32], z0: BRIDGE, z: BRIDGE + 5, colour: 'upper' },
    { kind: 'block', circle: [62.27, 0, 0.92], z0: BRIDGE, z: BRIDGE + 2.2, colour: 'steel', receives: true },
    { kind: 'block', circle: [62.27, 0, 0.36], z0: BRIDGE, z: BRIDGE + 7.5, colour: 'upperLight' },
    { kind: 'block', circle: [60.45, 0, 0.5], z0: BRIDGE, z: 36, colour: 'upper' },
    { kind: 'block', circle: [60.45, 0, 1.1], z0: 34.6, z: 36, colour: 'steel', receives: true, wall: 2.6 },
    { kind: 'block', circle: [60.45, 0, 0.42], z0: 36, z: 39.4, colour: 'upperLight' },
    { kind: 'block', rect: [58.7, 62.2, -0.13, 0.13], z0: 39, z: 40, colour: 'upperLight' },
    // No. 1 gun, its lockers and hatches, and the breakwater before it.
    { kind: 'block', rect: [75.65, 76.6, -0.68, 0.6], z0: FORECASTLE, z: FORECASTLE + 1.8, colour: 'upper' },
    { kind: 'block', rect: [75.85, 77.2, 1.1, 2.6], z0: FORECASTLE, z: FORECASTLE + 4, colour: 'upper' },
    ...openMount(82.8, 0, FORECASTLE, 0, GUN),
    ...bitts(78, 4.95, FORECASTLE, { lengthFt: 3.6, mirror: true }),
    vent(77, 5.1, FORECASTLE + 4, 0.28), vent(77, -5.1, FORECASTLE + 4, 0.28), vent(83.8, 4.2, FORECASTLE + 4, 0.34), vent(83.8, -4.2, FORECASTLE + 4, 0.34),
    ...[-1, 1].map((s): Part => ({ kind: 'block', rect: [82.2, 82.9, s * 4.25 - 0.3, s * 4.25 + 0.3], z0: FORECASTLE, z: FORECASTLE + 2.4, colour: 'upper' })),
    { kind: 'block', poly: [[83.8, 4.98], [84.05, 4.98], [86.95, 1.5], [86.95, 0], [86.65, 0], [86.65, 1.4]] as Point[], z0: FORECASTLE, z: FORECASTLE + 3.6, colour: 'upper', mirror: true },
    // The windlass, and the cables over their steel strips to the hawse pipes.
    { kind: 'block', half: [[88.35, 0], [88.35, 1.65], [90.35, 1.42], [90.6, 0.8], [90.6, 0]], z0: FORECASTLE + 1, z: FORECASTLE + 2.4, colour: 'steel', receives: true },
    { kind: 'block', rect: [89, 90.1, -1, 1], z0: FORECASTLE + 2, z: FORECASTLE + 5.4, colour: 'upper' },
    { kind: 'block', rect: [89.25, 89.95, 1, 1.62], z0: FORECASTLE + 2, z: FORECASTLE + 5, colour: 'upperLight', mirror: true },
    ...bitts(89.8, 3.42, FORECASTLE + 1.6, { lengthFt: 3.8, mirror: true }),
    { kind: 'chain', on: 'bow', points: [[90.6, 0.76], [95.3, 0.76]] },
    { kind: 'chain', on: 'bow', points: [[90.6, -0.76], [95.3, -0.76]] },
    { kind: 'block', capsule: [95.05, 96.3, 0.42, 1.1], z0: FORECASTLE + 1.5, z: FORECASTLE + 2.4, colour: 'upperLight', mirror: true },
  ],
}
