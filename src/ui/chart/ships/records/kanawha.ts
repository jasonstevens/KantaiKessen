import type { Part, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The Kanawha class of oiler, from the general plans of USS Cuyama (AO-3; US Navy, corrected to suit the ship in 1944;
 * `art/plans/README.md`), at a sixteenth of an inch to the foot: the main deck (sheet 5) and the poop, forecastle,
 * superstructure, bridges and gun platforms (sheet 4), read over a grid of hundredths of her length, and her outboard
 * profile (sheet 2) for the heights and for where each gun platform and level of the bridge stands. Her hull is the
 * poop's, the main deck's and the forecastle's edges as one smooth curve.
 *
 * She is drawn as in 1944, with a 5-inch gun on a platform at each end. The hoses, davits, stanchions, ladders, small
 * vents and rigging are left out.
 */
const FT = 475.6
const { bitts, boat, float, light, multiple, openMount, winch } = fittings(FT)
const POOP = 20.5
const MAIN = 11
const BOAT = 27
const WALK = 18
const FORE = 24.5
const BRIDGE = 22
const SKY = 43

/** A hatch in her main deck, by its half length and half breadth. */
function hatch(x: number, y: number, along = 0.55, across = 0.52): Part {
  return { kind: 'block', rect: [x - along, x + along, y - across, y + across], z0: MAIN, z: MAIN + 2.4, colour: 'steel', mirror: true }
}

/** A cowl ventilator, or one with a mushroom top. */
function vent(x: number, y: number, z: number, r = 0.24, tall = 4): Part {
  return { kind: 'block', circle: [x, y, r], z0: z, z: z + tall, colour: 'upperLight' }
}

export const kanawha: ShipRecord = {
  name: 'Kanawha class',
  asOf: 'Cuyama in 1944',
  planLengthFt: FT,
  hull: curve([
    [0, 0], [0.12, 0.8], [0.5, 1.6], [1.3, 2.55], [2.5, 3.3], [4.2, 4], [6.5, 4.5], [9.5, 4.86], [13, 5.16], [17, 5.42], [21, 5.61], [25, 5.74], [30, 5.82], [40, 5.86], [60, 5.86], [70, 5.82],
    [75, 5.7], [79, 5.5], [83, 5.24], [86, 5], [88.5, 4.72], [91, 4.3], [93.5, 3.62], [95.5, 2.92], [97.3, 2.02], [98.7, 1.12], [99.6, 0.36], [100, 0],
  ], 3),
  hullZ: 10,
  parts: [
    { kind: 'deck', id: 'main', surface: 'steel', z0: 9, z: MAIN, hull: { from: 24.8, to: 88, inset: 0.1 } },
    { kind: 'deck', id: 'poop', surface: 'steel', z0: 9, z: POOP, hull: { from: 0, to: 25.3, inset: 0.12 } },
    {
      kind: 'deck', id: 'forecastle', surface: 'steel', z0: 9, z: FORE,
      half: [
        [87.5, 0], [87.5, 1.7], ...curve([[87.5, 1.7], [87.3, 2.25], [87.04, 2.8], [87, 3.5], [87, 4.3], [87.18, 4.68], [87.6, 4.8]]),
        ...curve([[88.5, 4.68], [91, 4.24], [93.5, 3.55], [95.5, 2.85], [97.3, 1.95], [98.7, 1.06], [99.6, 0.32], [99.85, 0]]),
      ],
    },
    // The poop: the 20 mm in their sponsons, the capstan and bitts, and the platform of the after 5-inch over them.
    { kind: 'block', circle: [4.2, 3.94, 1.28], z0: 15, z: POOP + 1, colour: 'steel', receives: true, wall: 3, mirror: true },
    ...light(4.2, 3.94, POOP + 1, 90, { barrelFt: 6, mirror: true }),
    ...bitts(8.75, 4.33, POOP, { mirror: true }),
    ...bitts(23.95, 5.22, POOP, { mirror: true }),
    { kind: 'block', rect: [2.6, 6.2, -1, 1], z0: POOP, z: 28.6, colour: 'upper' },
    {
      kind: 'block', z0: 28.6, z: 29.8, colour: 'steel', receives: true, wall: 3.4,
      half: [...curve([[1.1, 0], [1.3, 1.02], [1.86, 1.84], [2.7, 2.4], [3.72, 2.6], [4.74, 2.4], [5.5, 1.88], [5.92, 1.28]]), [7.3, 1.28], [7.3, 0]],
    },
    ...openMount(3.72, 0, 29.8, 180, { calibreIn: 5, barrelFt: 17, baseFt: 4.6 }),
    { kind: 'block', rect: [6.45, 7.25, 0.62, 1.15], z0: 29.8, z: 33, colour: 'upper', mirror: true },
    { kind: 'tub', x: 6.75, y: 0, r: 0.53, z0: 29.8, z: 39.5 },
    vent(6.95, 2.83, POOP, 0.27, 9), vent(6.95, -2.8, POOP, 0.27, 9),
    // The deck house and the boat deck over it: 40 mm mounts aft, the 20 mm platform, hatches, boats and rafts.
    { kind: 'block', half: [[7.9, 0], [7.9, 3.45], [16, 4.15], [24.5, 4.35], [24.5, 0]], z0: POOP - 3, z: BOAT - 1, colour: 'upper' },
    { kind: 'block', half: [[7.25, 0], [7.25, 4.6], ...curve([[7.25, 4.6], [11, 4.98], [15, 5.26], [20, 5.5], [25.3, 5.62]]), [25.3, 0]], z0: BOAT - 1.2, z: BOAT, colour: 'steel', receives: true },
    { kind: 'block', circle: [8.95, 3.24, 1.7], z0: BOAT, z: BOAT + 1, colour: 'steel', receives: true, wall: 3.4, mirror: true },
    ...multiple(8.95, 3.24, BOAT + 1, 180, 2, { mirror: true }),
    { kind: 'tub', x: 10.55, y: 1.6, r: 0.55, z0: BOAT, z: 37.5, mirror: true },
    ...[8.8, 12.15, 15.3].map((x, i): Part => ({ kind: 'block', capsule: [x - 1.02, x + 1.02, 4.86 + i * 0.25, 5.14 + i * 0.25], z0: BOAT + 0.5, z: BOAT + 5.5, colour: 'upperLight', mirror: true })),
    { kind: 'block', rect: [11.1, 11.85, 3.55, 4.35], z0: BOAT, z: BOAT + 3.5, colour: 'upper', mirror: true },
    { kind: 'block', rect: [11.3, 13, -0.75, 0.75], z0: BOAT, z: 36, colour: 'upper' },
    { kind: 'block', half: [...curve([[10.9, 1.5], [11.02, 2.06], [11.4, 2.48], [12.05, 2.65], [12.7, 2.48], [13.08, 2.06], [13.2, 1.5]]), [13.2, 0], [10.9, 0]], z0: 35.5, z: 36.5, colour: 'steel', receives: true, wall: 3.4 },
    ...light(12.05, 1.55, 36.5, 90, { barrelFt: 6, mirror: true }),
    { kind: 'block', rect: [13.45, 15.6, 0.28, 1.95], z0: BOAT, z: 34, colour: 'steel', mirror: true },
    ...[14.2, 14.9].map((x): Part => ({ kind: 'block', rect: [x - 0.03, x + 0.03, 0.28, 1.95], z0: 34, z: 34.5, colour: 'upperLight', mirror: true })),
    { kind: 'block', circle: [15.25, 0, 0.36], z0: BOAT, z: 37.5, colour: 'upperLight' },
    { kind: 'block', rect: [16.1, 16.65, -0.55, 0.45], z0: BOAT, z: BOAT + 3.5, colour: 'upper' },
    { kind: 'block', rect: [19.4, 23.2, -1.3, 1.3], z0: BOAT, z: 31, colour: 'steel', receives: true },
    ...[20, 20.93, 21.86, 22.75].map((x): Part => ({ kind: 'block', rect: [x - 0.38, x + 0.38, 0.22, 1.12], z0: 31, z: 32, colour: 'upperLight', mirror: true })),
    vent(19.75, 0, 31, 0.32, 8), vent(22.85, 0, 31, 0.32, 8),
    ...[[17.7, -1.62], [17.65, 1.6], [15.5, -2.4], [15.55, 2.45], [19.65, -2.12], [21.8, -2.12], [19.7, 2.12], [21.8, 2.12]].map(([x, y]) => vent(x!, y!, BOAT, 0.27, 6)),
    ...boat(20.5, -4.4, BOAT + 1.6, 27, 7.4),
    ...boat(20.5, 4.6, BOAT + 1.6, 27, 7.4),
    { kind: 'block', rect: [24.1, 24.6, 2.6, 4.4], z0: BOAT, z: BOAT + 2.4, colour: 'upperLight' },
    { kind: 'block', rect: [16.95, 17.55, 3.4, 4], z0: BOAT, z: BOAT + 2, colour: 'upperLight' },
    // The gangway round her funnel, over the uptake's house, and the radio shack before it.
    { kind: 'block', rect: [24.8, 31.55, -1.45, 1.45], z0: MAIN, z: WALK + 1, colour: 'upper' },
    { kind: 'block', half: [[25.3, 0], [25.3, 2.5], [30, 2.78], [33.4, 2.9], [33.4, 0]], z0: WALK - 0.6, z: WALK + 0.6, colour: 'steel', receives: true },
    { kind: 'block', circle: [28.6, 0, 1.42], z0: WALK, z: WALK + 2.4, colour: 'steel' },
    { kind: 'block', rect: [25.5, 26.85, -1.2, 1.2], z0: WALK, z: 23.5, colour: 'upper' },
    { kind: 'funnel', oval: [27.62, 29.58, -0.86, 0.86], z: 62, grating: false },
    vent(28.55, -1.95, WALK, 0.33, 12), vent(28.55, 1.95, WALK, 0.33, 12),
    { kind: 'block', rect: [30.05, 32.65, -2.32, 2.3], z0: WALK, z: 27.5, colour: 'upper' },
    vent(31.2, 0, 27.5, 0.3, 2.5),
    { kind: 'block', rect: [33.3, 39, -0.34, 0.34], z0: WALK - 0.6, z: WALK + 0.6, colour: 'steel' },
    // Her main deck abaft the bridge: hatches, bitts, winches and vents, and the mainmast.
    hatch(30.95, 3.4, 0.68, 0.43), hatch(34.2, 1.2), hatch(37.55, 3.4, 0.74, 0.43),
    ...[[25.55, -4.15], [25.55, 4.25], [31.85, -4.35], [32.35, -3.45], [32.3, 3.45], [31.85, 4.2], [38.7, 3.45], [38.7, -3.5]].map(([x, y]) => vent(x!, y!, MAIN)),
    { kind: 'block', rect: [26.95, 28.35, 3.6, 4.45], z0: MAIN, z: MAIN + 5, colour: 'upper' },
    ...bitts(35.95, 5.05, MAIN, { mirror: true }),
    ...bitts(53.5, 5, MAIN, { mirror: true }),
    ...bitts(75.7, 4.95, MAIN + 1, { mirror: true }),
    ...winch(35.55, 2.95, MAIN, 7, 9, { mirror: true }),
    { kind: 'mast', x: 35.93, y: 0, legs: [], z: 94, platform: 0.55, platformZ: 76 },
    { kind: 'jib', from: [36.2, 0], to: [40.7, 0], z: 40, width: 0.34 },
    // The boat stowage on its trestle, with the sailing launch and motor boat, and the fenders' and booms' racks.
    { kind: 'block', rect: [38.9, 47.45, -4.15, 4.1], z0: WALK - 0.8, z: WALK + 0.4, colour: 'steel', receives: true },
    ...[41.5, 44.75].map((x): Part => ({ kind: 'block', rect: [x - 0.05, x + 0.05, -4.15, 4.1], z0: WALK + 0.4, z: WALK + 1.4, colour: 'upperLight' })),
    ...boat(43.2, -4.05, WALK + 1, 40, 10.6, { square: true }),
    ...boat(43.7, -1.45, WALK + 1, 35, 9, { square: true }),
    { kind: 'block', rect: [39.05, 40.3, 2.35, 3.05], z0: WALK, z: WALK + 3, colour: 'upper' },
    { kind: 'block', capsule: [44.6, 48.4, 2.76, 2.92], z0: WALK + 0.4, z: WALK + 1.6, colour: 'upperLight' },
    { kind: 'block', capsule: [44.6, 48.4, 3.02, 3.18], z0: WALK + 0.4, z: WALK + 1.6, colour: 'upperLight' },
    // The gun platform's deck and the 40 mm in their tubs at her sides, with their directors.
    { kind: 'block', half: [[47.45, 0], [47.45, 1.65], [53.45, 1.65], [53.45, 4.15], [60.1, 4.15], [60.1, 0]], z0: WALK - 0.8, z: WALK + 0.4, colour: 'steel', receives: true },
    { kind: 'block', rect: [51.4, 52.3, 1.6, 2.8], z0: WALK - 0.8, z: WALK + 0.4, colour: 'steel', mirror: true },
    { kind: 'block', circle: [51.7, 4.2, 1.7], z0: MAIN, z: WALK - 0.4, colour: 'steel', receives: true, wall: 4, mirror: true },
    ...multiple(51.7, 4.2, WALK - 0.4, 180, 2, { mirror: true }),
    { kind: 'tub', x: 53, y: 2.45, r: 0.5, z0: WALK - 0.6, z: 26.5, mirror: true },
    { kind: 'block', rect: [49.35, 51.35, 1.65, 1.85], z0: WALK, z: WALK + 3, colour: 'upper', mirror: true },
    { kind: 'block', rect: [52, 52.55, 1.45, 1.85], z0: WALK, z: WALK + 3, colour: 'upper', mirror: true },
    ...float(58.4, 5.38, MAIN + 2, 9.2, 3, { mirror: true }),
    // Amidships: the raised deck across her, the captain's house on it, the bridges and the sky lookout platform.
    { kind: 'block', rect: [60.05, 64.95, -5.84, 5.84], z0: MAIN - 1, z: BRIDGE, colour: 'steel', receives: true },
    { kind: 'block', rect: [61.7, 64.28, -5.12, 5.12], z0: BRIDGE, z: 38.5, colour: 'upper' },
    { kind: 'block', rect: [60.1, 61.7, -1.4, 1.4], z0: BRIDGE, z: 26.5, colour: 'upper' },
    { kind: 'block', rect: [60.8, 61.5, 2.3, 5], z0: 30, z: 34, colour: 'steel', mirror: true },
    { kind: 'block', rect: [61.42, 64.42, -5.25, 5.25], z0: 30, z: 31.2, colour: 'steel', receives: true, wall: 3.6 },
    { kind: 'block', rect: [61.75, 62.3, 5.2, 6.2], z0: 30, z: 34, colour: 'steel', mirror: true },
    { kind: 'block', rect: [61.45, 64.2, -2.28, 2.3], z0: 31, z: 40, colour: 'upper' },
    { kind: 'block', half: [[61.4, 0], [61.4, 2.4], [64.3, 2.4], [64.3, 0]], z0: SKY - 1.2, z: SKY, colour: 'steel', receives: true },
    { kind: 'block', capsule: [60.2, 65.17, 2.3, 4.7], z0: SKY - 1.2, z: SKY, colour: 'steel', receives: true, wall: 3.5, mirror: true },
    ...[61.35, 64.08].flatMap(x => light(x, 3.5, SKY, 90, { barrelFt: 6, mirror: true })),
    { kind: 'block', capsule: [61.55, 62.95, -0.68, 0.68], z0: SKY, z: SKY + 4, colour: 'upper' },
    { kind: 'block', rect: [62.1, 62.4, -2.3, 2.3], z0: SKY + 4, z: SKY + 6, colour: 'upperLight' },
    { kind: 'block', rect: [62.4, 63.4, 0.85, 1.15], z0: SKY, z: SKY + 3, colour: 'upper' },
    { kind: 'block', rect: [61.4, 62.4, -1.15, -0.86], z0: SKY, z: SKY + 3, colour: 'upper' },
    { kind: 'searchlight', x: 63.85, y: -1.47, r: 0.36, z: SKY + 6 },
    { kind: 'searchlight', x: 64.02, y: -0.66, r: 0.22, z: SKY + 5 },
    // Before the bridge: the boats on their trestle, the catwalk, the hatches, winches and paravanes, the foremast.
    { kind: 'block', rect: [64.25, 64.9, -5.7, 5.7], z0: WALK + 0.6, z: WALK + 1.6, colour: 'steel' },
    { kind: 'block', rect: [64.9, 72.95, -2.75, 2.7], z0: WALK, z: WALK + 1, colour: 'steel', receives: true },
    ...[67.75, 70.2].map((x): Part => ({ kind: 'block', rect: [x - 0.05, x + 0.05, -2.75, 2.7], z0: WALK + 1, z: WALK + 2, colour: 'upperLight' })),
    ...boat(69, -1.42, WALK + 2, 40, 11, { square: true }),
    ...boat(69.2, 2.6, WALK + 2, 36, 9.4, { square: true }),
    { kind: 'block', rect: [64.9, 87.6, 0.42, 1.02], z0: WALK + 0.4, z: WALK + 2, colour: 'steel' },
    { kind: 'block', capsule: [69.8, 72, 3.93, 4.32], z0: MAIN + 1, z: MAIN + 4, colour: 'upperLight', mirror: true },
    hatch(68.5, 3.5), hatch(73.9, 3.5), hatch(76.9, 1.2), hatch(81.6, 1.72, 0.7, 0.74),
    { kind: 'block', rect: [73.95, 75.35, -1.8, -1.05], z0: MAIN, z: MAIN + 4.5, colour: 'upper' },
    { kind: 'block', rect: [73.95, 75.35, 1.05, 1.8], z0: MAIN, z: MAIN + 4.5, colour: 'upper' },
    ...winch(75.75, 3.4, MAIN + 1, 7, 9, { mirror: true }),
    ...winch(79, 3.45, MAIN + 1, 8, 8, { mirror: true }),
    ...[[72.4, 3.5], [72.4, -3.6], [77.2, 3.55], [77.2, -3.55], [78.7, -1.25], [78.7, 1.1], [83.7, -3.5], [83.7, -2.05], [83.7, 2.05]].map(([x, y]) => vent(x!, y!, MAIN)),
    { kind: 'block', circle: [84.4, 1.1, 0.42], z0: MAIN, z: MAIN + 5, colour: 'upper' },
    { kind: 'block', rect: [86.35, 87.5, -1.1, 0.35], z0: MAIN, z: MAIN + 4, colour: 'steel' },
    { kind: 'mast', x: 75.4, y: 0, legs: [], z: 94, platform: 0.55, platformZ: 76 },
    { kind: 'jib', from: [75.1, 0], to: [70, 0], z: 40, width: 0.34 },
    { kind: 'jib', from: [75.7, 0], to: [81.8, 0], z: 40, width: 0.34 },
    ...float(85.75, 3.98, MAIN + 2, 9.2, 3),
    { kind: 'block', circle: [86.73, 2.98, 0.17], z0: MAIN, z: 36, colour: 'upperLight', mirror: true },
    // The forecastle: 20 mm at its corners, bitts, chain, and the platform of the forward 5-inch over the windlass.
    ...light(89.85, 3.62, FORE, 90, { barrelFt: 6, mirror: true }),
    { kind: 'block', rect: [88.3, 88.65, 3.05, 4], z0: FORE, z: FORE + 3.5, colour: 'upper', mirror: true },
    ...bitts(95.25, 2.38, FORE, { mirror: true }),
    ...bitts(96.35, 0, FORE),
    { kind: 'chain', on: 'forecastle', points: [[92, -0.72], [96.4, -0.72]] },
    { kind: 'chain', on: 'forecastle', points: [[92, 0.72], [96.4, 0.72]] },
    vent(93.3, 0, FORE, 0.2, 1.5), vent(94.5, 0, FORE, 0.18, 3),
    { kind: 'block', rect: [88.9, 91.8, -1.35, 1.35], z0: FORE, z: 30.6, colour: 'upper' },
    {
      kind: 'block', z0: 30.6, z: 31.8, colour: 'steel', receives: true, wall: 3.4,
      half: [[87.02, 0], [87.02, 1.32], [88.38, 1.32], ...curve([[88.38, 1.32], [88.84, 1.9], [89.6, 2.42], [90.6, 2.62], [91.64, 2.42], [92.48, 1.84], [93.02, 1.02], [93.2, 0]])],
    },
    ...openMount(90.6, 0, 31.8, 0, { calibreIn: 5, barrelFt: 17, baseFt: 4.6 }),
    { kind: 'tub', x: 87.55, y: 0, r: 0.53, z0: 31.8, z: 41.5 },
    { kind: 'block', rect: [87.05, 87.75, 0.78, 1.28], z0: 31.8, z: 35, colour: 'upper', mirror: true },
  ],
}
