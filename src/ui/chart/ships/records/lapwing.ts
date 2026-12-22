import type { ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The Lapwing class of minesweeper as fitted as a small seaplane tender, from the booklet of general plans of USS
 * Sandpiper (AVP-9; US Navy, about 1937; `art/plans/README.md`), blueprints at an eighth of an inch to the foot: her
 * main deck (sheet 6), with the superstructure deck and the pilot house (sheet 5) laid over it, in register by the
 * masts and the frames all three sheets draw, and her outboard profile (sheet 3) for the heights, on its waterline.
 * Her hull is the main deck's edge followed by the plan's pixels and drawn as a smooth curve. The gasoline tanks and
 * the great after boom are the tender's; a sweeper of the class carried her winch and sweep gear there. The bridge
 * house is set over the superstructure deck by its front, which the profile draws flush with the captain's cabin
 * under it. The boats' davits, the ladders, the awnings and the small lockers are left out.
 */
const FT = 187.8
const { bitts, boat, light, winch } = fittings(FT)
const MAIN = 7.6
const FORE = 12.5
const UPPER = 18
const GUNS = 20.5

export const lapwing: ShipRecord = {
  name: 'Lapwing class',
  asOf: 'Sandpiper as a seaplane tender, about 1937',
  planLengthFt: FT,
  hull: curve([
    [0, 0], [0.12, 1.15], [0.6, 2.32], [1.5, 3.33], [2.7, 4.12], [4.5, 4.98], [7, 5.82], [10, 6.63], [14, 7.38], [18, 7.92], [23, 8.4], [30, 8.8], [38, 8.98], [46, 9], [54, 8.95], [60, 8.8],
    [66, 8.47], [71, 7.98], [76, 7.28], [81, 6.33], [86, 5.05], [91, 3.4], [95, 1.93], [98, 0.76], [99.5, 0.2], [100, 0],
  ], 3),
  hullZ: 7,
  parts: [
    // The planked main deck inside her bulwark, higher forward of the house where she rises to the bow.
    { kind: 'deck', id: 'main', surface: 'planking', z0: 6, z: MAIN, hull: { from: 0.55, to: 74, inset: 0.5 } },
    { kind: 'deck', id: 'fore', surface: 'planking', z0: 6, z: FORE, hull: { from: 73.9, to: 98.6, inset: 0.5 } },
    // Aft: scuttles, vents, the after hatch and the capstan.
    { kind: 'block', circle: [2.85, 0, 0.55], z0: MAIN, z: MAIN + 0.5, colour: 'steel' },
    { kind: 'block', circle: [5, -3.42, 0.55], z0: MAIN, z: MAIN + 0.5, colour: 'steel' },
    { kind: 'block', circle: [17.5, -5.4, 0.55], z0: MAIN, z: MAIN + 0.5, colour: 'steel' },
    { kind: 'block', circle: [7, 4.8, 0.32], z0: MAIN, z: MAIN + 3.5, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [12.3, 15.95, -1.1, 1.1], z0: MAIN, z: MAIN + 2, colour: 'steel' },
    { kind: 'block', circle: [17.2, 0, 0.85], z0: MAIN, z: MAIN + 1, colour: 'steel' },
    { kind: 'block', circle: [17.2, 0, 0.48], z0: MAIN, z: MAIN + 3.4, colour: 'upperLight' },
    { kind: 'block', poly: [[14.65, -6.75], [16.95, -7.05], [17.5, -3.95], [15.15, -3.6]], z0: MAIN, z: MAIN + 2.6, colour: 'upper' },
    { kind: 'block', poly: [[15.4, 3.5], [17.65, 3.85], [17.05, 6.95], [14.85, 6.65]], z0: MAIN, z: MAIN + 2.6, colour: 'upper' },
    ...bitts(18.1, 7.42, MAIN, { lengthFt: 4.2, mirror: true }),
    ...bitts(38.9, -8.4, MAIN, { lengthFt: 4.2 }),
    ...bitts(40.4, 8.4, MAIN, { lengthFt: 4.2 }),
    ...bitts(59.4, 8.3, MAIN, { lengthFt: 4.2, mirror: true }),
    // The gasoline tanks for the aircraft she tended.
    { kind: 'block', rect: [19.1, 23.9, 0.12, 5.25], z0: MAIN, z: 15.6, colour: 'upper', mirror: true },
    // The superstructure deck, broken amidships by the ladders to the main deck, and its gun platform, wider and higher.
    {
      kind: 'deck', id: 'upper', surface: 'planking', z0: MAIN, z: UPPER,
      half: [
        [23.35, 0], [23.35, 4.2], [24.15, 4.95], ...curve([[26, 5.2], [30, 5.55], [35, 5.85], [40, 6], [45, 6.08], [51.05, 6.1]], 3), [51.05, 3.4], [52.65, 3.4],
        ...curve([[52.65, 6.1], [57, 6], [62, 5.75], [67, 5.4], [71.2, 5.05]], 3), [71.2, 0],
      ],
    },
    {
      kind: 'block', id: 'guns', z0: 14, z: GUNS, colour: 'steel', receives: true, wall: 1.6,
      half: [[70.9, 0], [70.9, 6.1], [71.25, 6.6], [72, 6.88], ...curve([[73, 6.78], [75, 6.35], [77, 5.55], [78.5, 4.35], [79.5, 2.75], [79.95, 1.3], [80.05, 0]])],
    },
    { kind: 'block', rect: [27.7, 30.8, -6.4, -5.55], z0: UPPER, z: UPPER + 3, colour: 'upper' },
    { kind: 'block', rect: [28.4, 31.8, 5.75, 6.6], z0: UPPER, z: UPPER + 3, colour: 'upper' },
    ...winch(26.5, -2.55, UPPER, 6, 6),
    ...winch(30.9, 3, UPPER, 6, 6),
    { kind: 'block', rect: [32.55, 33.4, 2.2, 3.75], z0: UPPER, z: UPPER + 2, colour: 'steel' },
    { kind: 'block', circle: [29.4, -1.1, 0.42], z0: UPPER, z: UPPER + 6, colour: 'upperLight' },
    // The motor launches either side and the motor whaleboat between them on its house.
    { kind: 'block', rect: [35.3, 46.9, -1.9, 1.9], z0: UPPER, z: UPPER + 2.2, colour: 'upper' },
    ...boat(40.4, 0, UPPER + 2.2, 26, 6.6),
    ...boat(42.35, 5.15, UPPER + 0.6, 30, 10.3, { square: true, mirror: true }),
    { kind: 'block', rect: [47.75, 49.85, -2.6, 2.6], z0: UPPER, z: UPPER + 6.5, colour: 'upper' },
    // The casing round her funnel, the lighting plant abaft it, and the boiler room ventilators' cowls.
    { kind: 'block', rect: [51.3, 58.7, -1.65, 1.65], z0: UPPER - 0.5, z: UPPER + 3.4, colour: 'upper', receives: true },
    { kind: 'block', rect: [51.55, 52.6, -1.1, 1.1], z0: UPPER, z: UPPER + 6.5, colour: 'upperLight' },
    { kind: 'funnel', circle: [54.65, 0, 1.35], z: 44, grating: false },
    { kind: 'block', poly: [[54.3, 3.85], [54.85, 3.85], [56.1, 3.5], [56.1, 5.65], [54.85, 5.3], [54.3, 5.3], [53.9, 4.58]], z0: UPPER, z: UPPER + 7, colour: 'upperLight', mirror: true },
    // The captain's cabin and radio room, and over them the pilot house, the gravity tank's platform and the wings.
    { kind: 'block', half: [[59.05, 0], [59.05, 3.55], [70.6, 3.55], [71.75, 2.05], [71.75, 0]], z0: UPPER, z: 28, colour: 'upper', receives: true },
    { kind: 'block', rect: [58.95, 64.1, -3.8, 3.75], z0: 27, z: 28.6, colour: 'steel', receives: true },
    { kind: 'block', rect: [59.3, 63.8, -5.05, -3.8], z0: 26, z: 30, colour: 'upper' },
    { kind: 'block', rect: [61.1, 63.85, 3.75, 4.9], z0: 26, z: 30, colour: 'upper' },
    { kind: 'block', rect: [59.9, 61.85, -1.85, 1.85], z0: 28.6, z: 32, colour: 'upperLight' },
    { kind: 'block', half: [[64, 0], [64, 3.75], [70.4, 3.75], [71.65, 2.1], [71.65, 0]], z0: 28, z: 37.4, colour: 'upper', receives: true, wall: 2.6 },
    { kind: 'block', rect: [66, 68.25, 3.75, 5.55], z0: 27.6, z: 28.6, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', circle: [67.1, 4.65, 0.34], z0: 28.6, z: 33, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [70.35, 0, 0.36], z0: 37.4, z: 41.5, colour: 'upperLight' },
    { kind: 'searchlight', x: 65.1, y: 0, r: 0.55, z: 42 },
    // The two 3-inch anti-aircraft guns, abreast on their platform, and the lighter gun's place left to them.
    ...[-4.1, 4.15].flatMap(y => light(75.45, y, GUNS, 0, { barrelFt: 9.3 })),
    ...[-4.1, 4.15].map(y => ({ kind: 'block' as const, circle: [75.45, y, 0.95] as [number, number, number], z0: GUNS, z: GUNS + 1, colour: 'steel' as const })),
    ...[-4.1, 4.15].map(y => ({ kind: 'block' as const, rect: [74, 75.9, y - 0.28, y + 0.28] as [number, number, number, number], z0: GUNS + 3.4, z: GUNS + 5.6, colour: 'upperLight' as const })),
    // Forward: the hatch, the anchor windlass, its chain pipes and the vent.
    { kind: 'block', rect: [83.3, 85.6, -0.85, 0.85], z0: FORE, z: FORE + 2.6, colour: 'steel' },
    ...winch(90.1, 0, FORE, 6.2, 5.2),
    { kind: 'block', rect: [87.2, 88.7, -0.55, 0.55], z0: FORE, z: FORE + 2.6, colour: 'upper' },
    { kind: 'block', circle: [90.1, -3, 0.36], z0: FORE, z: FORE + 3.5, colour: 'upperLight' },
    { kind: 'chain', on: 'fore', points: [[91.8, -0.7], [96.6, -0.75]] },
    { kind: 'chain', on: 'fore', points: [[91.8, 0.7], [96.6, 0.75]] },
    ...bitts(80.7, 5.95, FORE, { lengthFt: 4.2, mirror: true }),
    // Her masts, their searchlight platforms, and the main mast's booms: the long one over her stern, the short forward.
    { kind: 'mast', x: 30.3, y: 0, legs: [], z: 73, platform: 0.75, platformZ: 40 },
    { kind: 'jib', from: [30.1, 0], to: [9.6, 0], z: 40, width: 0.55 },
    { kind: 'jib', from: [30.6, 0], to: [43.4, 0], z: 33, width: 0.5 },
    { kind: 'searchlight', x: 28.8, y: 0, r: 0.62, z: 42 },
    { kind: 'mast', x: 79.05, y: 0, legs: [], z: 73, platform: 0.7, platformZ: 40 },
    { kind: 'searchlight', x: 80.5, y: 0, r: 0.62, z: 42 },
  ],
}
