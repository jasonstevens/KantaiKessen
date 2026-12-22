import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The J, K and N class destroyers, from the plans "as fitted" of HMAS Nepal (National Archives of Australia,
 * MP551/1, 177/A1, 177/A2 and 177/A5, public domain, from the Internet Archive's copy; `art/plans/README.md`), at a
 * quarter of an inch to the foot: her upper deck, and laid over it by the guns' centres, her ends and the break of the
 * forecastle, the forecastle deck, the signal deck, the bridge and the after platforms; and her profile, on its drawn
 * waterline, for every height. Her side is followed along the plan's own line, column by column; everything on her is
 * read off the plans over a grid of hundredths of her length and laid back over them.
 *
 * Nepal has the fit of the first half of the war: one bank of five tubes, a 4-inch high-angle gun in place of the
 * other, single Oerlikons and a pole foremast on struts. The N class repeated the J class, so Jupiter takes her record.
 * Ladders, davits, shell racks, vents and rails, too small to draw, are left out.
 */
const FT = 356.5
const u = 100 / FT
const { bitts, boat, float, light, multiple, tubes } = fittings(FT)

/** Her upper deck, forecastle deck and signal deck, the compass platform and the after gun's platform, feet above the waterline. */
const UPPER = 9.8
const FORECASTLE = 17
const SIGNAL = 24.3
const BRIDGE = 32.5
const AFTER = 17

/** A twin 4.7-inch mounting in its open-backed shield, by its pivot, with the loading platform behind it. */
function twin47(x: number, z: number, dir: 0 | 180): Part[] {
  const way = dir === 0 ? 1 : -1
  const at = (points: Point[]): Point[] => {
    const placed = points.map(([a, y]): Point => [x + way * a, y])
    return way === 1 ? placed : placed.reverse()
  }
  const [from, to] = way === 1 ? [x - 2.05, x - 0.95] : [x + 0.95, x + 2.05]
  return [
    { kind: 'block', rect: [from!, to!, -0.88, 0.88], z0: z + 1.5, z: z + 4.5, colour: 'steel', receives: true, wall: 1 },
    {
      kind: 'turret', dir, half: at([[-1, 0], [-1, 1.88], [0, 1.88], [1.4, 1.62], [1.4, 0.72], [1.4, 0]]), barbette: [x, 1.07], barrels: [-0.44, 0.44], muzzle: x + way * 4.2,
      z0: z, barbetteZ: z + 1.5, z: z + 9, barrelZ: z + 5.4, barrelWidth: 0.9 * u, hoods: [],
    },
  ]
}

export const nClass: ShipRecord = {
  name: 'J, K and N classes',
  asOf: 'Nepal as fitted, 1942',
  planLengthFt: FT,
  hull: [
    [0, 0.4], [0.08, 1], [0.25, 1.52], [0.5, 1.81], [1, 2.2], [1.5, 2.48], [2, 2.72], [3, 3.1], [4, 3.39], [5, 3.63], [6, 3.81], [8, 4.1], [10, 4.32],
    [12, 4.49], [15, 4.64], [18, 4.72], [21, 4.77], [25, 4.82], [30, 4.89], [35, 4.97], [40, 5.03], [45, 5.07], [50, 5.08], [55, 5.04], [60, 4.94],
    [65, 4.83], [70, 4.72], [75, 4.62], [78, 4.54], [81, 4.43], [84, 4.28], [86, 4.15], [88, 3.97], [90, 3.71], [92, 3.36], [94, 2.9], [95, 2.58],
    [96, 2.21], [97, 1.8], [98, 1.34], [99, 0.81], [99.6, 0.42], [100, 0],
  ],
  hullZ: UPPER - 1,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 8, z: UPPER, hull: { from: 0, to: 62.8, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 8, z: FORECASTLE, hull: { from: 62.65, to: 87, inset: 0.1 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 8, z: FORECASTLE + 2, hull: { from: 86.9, to: 99.95, inset: 0.1 } },
    // The depth charge rail over the stern, the paravanes on each quarter with their floats, and the smoke canister.
    { kind: 'block', rect: [-0.2, 2.1, -0.5, 0.62], z0: UPPER, z: UPPER + 1, colour: 'steel' },
    ...[0.1, 0.55, 1, 1.45, 1.9].map((x): Part => ({ kind: 'block', rect: [x - 0.18, x + 0.18, -0.42, 0.54], z0: UPPER, z: UPPER + 2.8, colour: 'upperLight' })),
    { kind: 'block', poly: [[2.05, 1.9], [2.35, 1.6], [4.05, 2.65], [4.35, 2.6], [4.5, 3], [4.15, 3.2], [3.75, 3.1]], z0: UPPER, z: UPPER + 2.4, colour: 'upperLight', mirror: true },
    { kind: 'block', poly: [[1.45, 2.05], [2.1, 1.75], [2.5, 2.45], [1.85, 2.8]], z0: UPPER, z: UPPER + 1.6, colour: 'upper', mirror: true },
    { kind: 'block', circle: [4.8, -0.5, 0.3], z0: UPPER, z: UPPER + 3, colour: 'upperLight' },
    { kind: 'block', circle: [5.75, -0.45, 0.3], z0: UPPER, z: UPPER + 3, colour: 'upperLight' },
    { kind: 'block', circle: [7, 0, 0.44], z0: UPPER, z: UPPER + 4, colour: 'upper' },
    ...light(6, 2.65, UPPER, 180, { mirror: true, barrelFt: 5 }),
    ...bitts(7.65, 3.75, UPPER, { lengthFt: 4, mirror: true }),
    // The paravane winches' seats, the gun crew's shelter and the after house, with No. 3 gun's platform over it.
    { kind: 'block', poly: [[7.85, 0.68], [9, 0.85], [8.8, 2.5], [7.7, 2.4]], z0: UPPER, z: UPPER + 2.2, colour: 'steel', mirror: true },
    { kind: 'block', rect: [8.2, 9.85, -0.6, 0.62], z0: UPPER, z: 16.2, colour: 'upper' },
    { kind: 'block', half: [[9.8, 0], [9.8, 1], [10.9, 2.52], [18.5, 2.55], [20.4, 2.4], [20.85, 2.1], [20.85, 0]], z0: UPPER, z: AFTER - 0.8, colour: 'upper' },
    ...[11.95, 13.05, 14.2, 15.3].map((x): Part => ({ kind: 'block', rect: [x - 0.4, x + 0.4, 2.65, 3.1], z0: UPPER, z: UPPER + 1.8, colour: 'upperLight', mirror: true })),
    {
      kind: 'deck', id: 'gun3', surface: 'steel', z0: AFTER - 1, z: AFTER,
      half: [[9.8, 0], [9.8, 0.65], [10.85, 2.5], ...curve([[10.85, 2.5], [12.2, 3.18], [13.4, 3.72], [14.6, 3.92], [15.7, 3.75], [16.7, 3.25], [17.55, 2.52]], 4), [20.5, 2.32], [20.85, 2.05], [20.85, 0]],
    },
    ...twin47(14.6, AFTER, 180),
    ...float(18.25, 3.72, AFTER + 1, 10, 5, { mirror: true }),
    { kind: 'block', rect: [18.55, 20.25, -1.85, -1.42], z0: AFTER, z: AFTER + 2.6, colour: 'upper' },
    { kind: 'block', rect: [18.5, 20.7, 1.35, 1.87], z0: AFTER, z: AFTER + 3, colour: 'upperLight' },
    { kind: 'block', rect: [19.3, 20.4, -0.85, -0.35], z0: AFTER, z: AFTER + 3, colour: 'upperLight' },
    { kind: 'block', rect: [19.2, 20.3, -0.1, 0.9], z0: AFTER, z: AFTER + 4, colour: 'upper' },
    ...[-1.1, 0.95].map((y): Part => ({ kind: 'block', rect: [18.15, 18.95, y - 0.2, y + 0.2], z0: AFTER, z: AFTER + 3.6, colour: 'upper' })),
    ...[1.45, -2].map((y): Part => ({ kind: 'block', poly: [[10.4, y - 0.05], [11.15, y - 0.35], [11.3, y + 0.1], [10.55, y + 0.4]], z0: AFTER, z: AFTER + 3.6, colour: 'upper' })),
    // The depth charge throwers with their charges, and the wardroom hatch's canopy.
    { kind: 'block', circle: [22.95, 2.12, 0.36], z0: UPPER, z: UPPER + 3.6, colour: 'upperLight', mirror: true },
    ...[1.6, 2.1, 2.62].map((y): Part => ({ kind: 'block', rect: [21.25, 22, y - 0.2, y + 0.2], z0: UPPER, z: UPPER + 1.8, colour: 'upper', mirror: true })),
    { kind: 'block', rect: [22.85, 24.35, -0.42, 0.45], z0: UPPER, z: UPPER + 5, colour: 'upper' },
    // The 4-inch high-angle gun in the after tubes' place, on its working circle, with its four lockers.
    { kind: 'block', poly: Array.from({ length: 60 }, (_, i): Point => [29.15 + 3.38 * Math.cos(i * Math.PI / 30), 0.05 + 3.38 * Math.sin(i * Math.PI / 30)]), z0: UPPER, z: UPPER + 0.5, colour: 'steel', receives: true },
    { kind: 'block', circle: [29.15, 0.05, 1], z0: UPPER, z: UPPER + 2.5, colour: 'steel' },
    { kind: 'block', rect: [28.4, 30.5, -0.24, 0.26], z0: UPPER + 2.5, z: UPPER + 7, colour: 'upper' },
    { kind: 'block', rect: [26.3, 28.6, -0.12, 0.14], z0: UPPER + 5, z: UPPER + 6.2, colour: 'upperLight' },
    ...([[25.8, 1.35, 1], [32.25, 1.65, -1]] as const).map(([x, y, way]): Part => ({
      kind: 'block', poly: [[x - 0.5, y - way * 0.45], [x + 0.05, y - way * 0.65], [x + 0.5, y + way * 0.45], [x - 0.05, y + way * 0.65]], z0: UPPER, z: UPPER + 4, colour: 'upper', mirror: true,
    })),
    // The searchlight platform on its house, the two Oerlikon platforms winged out from it, and the mainmast.
    { kind: 'block', rect: [33.3, 35.9, -1.35, 1.45], z0: UPPER, z: 19, colour: 'upper' },
    {
      kind: 'block',
      half: [[32.2, 0], ...curve([[32.2, 0], [32.32, 0.5], [32.6, 0.85]], 3), [33.45, 1.38], [35.75, 1.4], [36.4, 0.35], [36.45, 0]],
      z0: 19, z: 22.6, colour: 'upper', receives: true, wall: 3,
    },
    {
      kind: 'block',
      poly: [[33.8, 1.4], [33.8, 1.95], [34.85, 3.92], [36.65, 3.92], ...curve([[36.65, 3.92], [36.95, 3.55], [37.08, 3], [36.95, 2.45], [36.7, 2.1]], 3), [35.9, 1.4]],
      z0: 18.6, z: 20, colour: 'steel', receives: true, wall: 2.4, mirror: true,
    },
    ...light(35.75, 2.96, 18.6, 180, { mirror: true, barrelFt: 5 }),
    { kind: 'searchlight', x: 33.35, y: 0, r: 0.58, z: 27.5 },
    { kind: 'block', rect: [35.35, 36.2, -0.36, 0.36], z0: 19.6, z: 24, colour: 'upperLight' },
    { kind: 'mast', x: 32.4, y: 0, legs: [], z: 43, platform: 0.22, platformZ: 38.5 },
    ...float(35.75, 4.45, UPPER, 9.6, 2.2, { mirror: true }),
    // The five torpedo tubes, trained fore and aft, and the deckhouse and boiler room vents forward of them.
    ...tubes(36.7, 43.85, UPPER + 1, 5, 0, { pivot: 40.2 }),
    { kind: 'block', half: [[43.3, 0], [43.3, 1.5], [44.75, 1.5], [46, 2.4], [48.2, 2.4], [48.6, 2], [50.8, 2], [50.8, 0]], z0: UPPER, z: 11.4, colour: 'steel' },
    { kind: 'block', rect: [46, 47.7, -1.45, 1.5], z0: UPPER, z: 17.5, colour: 'upper' },
    { kind: 'block', rect: [48.55, 50.2, -1.1, 1.15], z0: UPPER, z: 17.5, colour: 'upper' },
    ...boat(47.6, -2.5, UPPER + 1, 16, 5.6),
    ...boat(47.2, 4, UPPER + 5, 25, 7.2),
    // The pom-pom's platform on pillars, the gun in its shield with its crew's shelter and lockers before it.
    { kind: 'block', half: [[43.1, 0], [43.1, 1.5], [45, 1.5], [45.95, 2.55], [48.2, 2.55], [48.6, 2.12], [50.85, 2.12], [50.85, 0]], z0: 18, z: 19.4, colour: 'steel', receives: true, wall: 2.6 },
    { kind: 'block', poly: [[46.15, -1.4], [48, -1.4], ...curve([[48, -1.4], [48.5, -1.05], [48.8, -0.5], [48.85, 0], [48.8, 0.5], [48.5, 1.05], [48, 1.4]], 3), [46.15, 1.4]], z0: 18, z: 21, colour: 'steel', receives: true, wall: 2 },
    ...multiple(46.9, 0, 19.6, 180, 4, { lengthFt: 5.5, widthFt: 8, depthFt: 6.5 }),
    { kind: 'block', rect: [49.85, 50.8, -0.8, 0.35], z0: 19.4, z: 24.6, colour: 'upper' },
    { kind: 'block', rect: [49.9, 50.9, 0.42, 1.82], z0: 19.4, z: 22.6, colour: 'upper' },
    // The funnel on its casing, raked aft.
    { kind: 'block', half: [[50.85, 0], [50.95, 0.4], [52, 0.47], ...curve([[52, 0.47], [53, 0.95], [54, 1.3], [54.9, 1.4], [55.7, 1.15], [56.15, 0.6], [56.25, 0]], 3)], z0: UPPER, z: 17, colour: 'upper' },
    { kind: 'funnel', oval: [50.65, 54.9, -1.32, 1.32], z: 40, grating: true, blackTop: true },
    // The whaler to starboard and the motor cutter to port in their davits.
    ...boat(57.4, 3.95, UPPER + 5, 27, 6.2),
    ...boat(57.7, -3.9, UPPER + 5, 25, 7.2),
    // The galley and boiler room vents abaft the forecastle's break, the radar office on them, and the foremast.
    { kind: 'block', rect: [57.4, 62.7, -1.5, 1.5], z0: UPPER, z: 17.4, colour: 'upper' },
    { kind: 'deck', id: 'break', surface: 'steel', z0: 16, z: FORECASTLE + 0.6, poly: [[58.5, 0.8], [58.5, -1.95], [60.5, -1.95], [60.5, -2.45], [61, -2.45], [61, -3.05], [62.7, -3.05], [62.7, 3.05], [61, 3.05], [61, 1.5], [58.5, 1.5]] },
    { kind: 'block', poly: [[56.25, -1.65], [58.55, -1.65], [58.55, 0.75], [58, 0.75], [58, 1.2], [56.25, 1.2]], z0: 17.4, z: 24.8, colour: 'upper' },
    { kind: 'block', rect: [59.75, 62.7, -1.5, 1.5], z0: FORECASTLE, z: SIGNAL - 0.8, colour: 'upper' },
    { kind: 'mast', x: 58.95, y: 0, legs: [[55.55, 1.85], [55.55, -1.8]], z: 88, platform: 0.4, platformZ: 64 },
    // The forward superstructure, and the signal deck over it out to No. 2 gun's zareba.
    { kind: 'block', half: [[62.7, 0], [62.7, 1.98], [66.45, 3.08], [77.8, 3.08], [79.65, 1.75], [79.65, 0]], z0: FORECASTLE, z: SIGNAL - 0.8, colour: 'upper' },
    {
      kind: 'deck', id: 'signal', surface: 'steel', z0: SIGNAL - 1.4, z: SIGNAL,
      half: [
        [59.45, 0], [59.45, 2.25], [61.5, 3.08], [72.8, 3.08], ...curve([[72.8, 3.08], [73.8, 3.65], [75.1, 3.92], [76.2, 3.8], [77.5, 3.5]], 4),
        [80.6, 2.68], ...curve([[80.6, 2.68], [81.4, 2.35], [81.9, 1.98]], 3), [81.9, 0],
      ],
    },
    { kind: 'block', poly: [[78.9, 1.3], [78.9, 1.45], [81.75, 1.98], [81.75, 1.84]], z0: SIGNAL, z: SIGNAL + 3.4, colour: 'upper', mirror: true },
    { kind: 'block', poly: [[61.5, 3], [62.2, 4.68], [64.15, 4.68], [64.9, 3]], z0: SIGNAL - 1.4, z: SIGNAL + 1, colour: 'steel', receives: true, wall: 3, mirror: true },
    ...light(63.15, 3.82, SIGNAL + 0.5, 0, { mirror: true, barrelFt: 5 }),
    ...float(67.7, 3.88, SIGNAL + 0.5, 10, 5, { mirror: true }),
    { kind: 'block', rect: [59.1, 59.45, -2.15, 2.25], z0: SIGNAL - 1, z: SIGNAL + 3.4, colour: 'upper' },
    // The radar office, the captain's sea cabin and chart house, and the wheelhouse.
    { kind: 'block', rect: [60.3, 61.95, -0.8, 0.95], z0: SIGNAL, z: BRIDGE - 0.6, colour: 'upper' },
    { kind: 'block', half: [[61.95, 0], [61.95, 1.98], [68.4, 1.98], [70.05, 0.75], [70.12, 0]], z0: SIGNAL, z: BRIDGE - 1, colour: 'upper' },
    // The bridge: the rangefinder and director control tower at its after end, the signalling wings, and the wheelhouse's roof.
    {
      kind: 'block',
      half: [...curve([[60.15, 0], [60.15, 1.4], [60.3, 1.82], [60.7, 1.98]], 3), [68.3, 1.98], [70, 0.68], [70.05, 0]],
      z0: BRIDGE - 1.6, z: BRIDGE, colour: 'steel', receives: true, wall: 3.4,
    },
    { kind: 'block', poly: [[63.95, 1.95], [63.95, 2.75], [64.3, 3.28], [64.8, 3.42], [66.2, 3.42], [66.7, 3.1], [66.8, 2.6], [66.8, 1.95]], z0: BRIDGE - 1.6, z: BRIDGE, colour: 'steel', receives: true, wall: 3.2, mirror: true },
    { kind: 'searchlight', x: 64.95, y: 2.7, r: 0.38, z: BRIDGE + 4, mirror: true },
    { kind: 'block', half: [[68.25, 0], [68.25, 1.98], [70, 0.68], [70.05, 0]], z0: BRIDGE - 1, z: BRIDGE + 1.8, colour: 'upper' },
    { kind: 'block', rect: [64.5, 65.25, -0.72, -0.02], z0: BRIDGE, z: BRIDGE + 5, colour: 'upper' },
    { kind: 'block', rect: [66.35, 66.8, -1.8, -0.95], z0: BRIDGE, z: BRIDGE + 4, colour: 'upper' },
    { kind: 'block', circle: [67.6, 0, 0.2], z0: BRIDGE, z: BRIDGE + 4.6, colour: 'upperLight' },
    { kind: 'block', circle: [62.1, 1.5, 0.45], z0: BRIDGE, z: BRIDGE + 2.6, colour: 'steel', mirror: true },
    { kind: 'block', rect: [61.65, 62.55, 1.5, 1.72], z0: BRIDGE + 2, z: BRIDGE + 4, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [63.15, 0, 0.88], z0: BRIDGE, z: 41, colour: 'upperLight' },
    { kind: 'block', half: [[62.4, 0], [62.4, 0.7], [63.6, 0.7], [64, 0.35], [64, 0]], z0: 41, z: 43.2, colour: 'upper' },
    { kind: 'block', circle: [60.92, 0, 0.42], z0: BRIDGE, z: 37, colour: 'upper' },
    { kind: 'block', circle: [60.92, 0, 0.88], z0: 37, z: 41.6, colour: 'upper', receives: true },
    { kind: 'block', rect: [60.55, 61.35, -0.5, 0.5], z0: 41, z: 45, colour: 'upperLight' },
    { kind: 'block', rect: [60.8, 61.1, -1.75, 1.75], z0: 42, z: 44, colour: 'upperLight' },
    // No. 2 gun, and No. 1 on the forecastle, with their ready-use lockers.
    ...[-0.88, 0.8].map((y): Part => ({ kind: 'block', rect: [78.2, 79.05, y - 0.22, y + 0.22], z0: SIGNAL, z: SIGNAL + 3.6, colour: 'upper' })),
    ...twin47(75.2, SIGNAL, 0),
    ...[-1.05, 1.02].map((y): Part => ({ kind: 'block', rect: [87, 87.85, y - 0.25, y + 0.25], z0: FORECASTLE, z: FORECASTLE + 3.6, colour: 'upper' })),
    ...twin47(83.05, FORECASTLE, 0),
    ...bitts(65.25, 4.45, FORECASTLE, { lengthFt: 3.4, mirror: true }),
    // The breakwater, the capstans on their bed, and the cables by the chain pipes to the hawse pipes.
    { kind: 'block', poly: [[85.95, 4.1], [86.2, 4.1], [88.45, 1.45], [88.45, 0], [87.95, 0], [87.95, 1.45]], z0: FORECASTLE, z: FORECASTLE + 4, colour: 'upper', mirror: true },
    { kind: 'block', rect: [89.2, 91.65, -1.48, 1.45], z0: FORECASTLE + 1, z: FORECASTLE + 2.6, colour: 'steel', receives: true },
    { kind: 'block', circle: [90.58, 0.85, 0.4], z0: FORECASTLE + 2, z: FORECASTLE + 6, colour: 'upperLight', mirror: true },
    ...bitts(89.35, 3.35, FORECASTLE + 2, { lengthFt: 3.4, mirror: true }),
    { kind: 'block', circle: [93.95, 0, 0.17], z0: FORECASTLE + 2, z: FORECASTLE + 4.4, colour: 'upperLight' },
    { kind: 'block', circle: [94.5, 0, 0.17], z0: FORECASTLE + 2, z: FORECASTLE + 4.4, colour: 'upperLight' },
    { kind: 'chain', on: 'bow', points: [[91.1, 1.1], [93.3, 1.5]] },
    { kind: 'chain', on: 'bow', points: [[91.1, -1.1], [93.3, -1.5]] },
    { kind: 'chain', on: 'bow', points: [[93.5, 1.45], [96.6, 0.92]] },
    { kind: 'chain', on: 'bow', points: [[93.5, -1.45], [96.6, -0.92]] },
  ],
}
