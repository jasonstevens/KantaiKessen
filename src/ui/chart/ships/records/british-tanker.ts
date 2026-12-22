import type { Part, Point, ShipRecord } from '../record.ts'
import { mooringBitts, catwalk, mast, skylight, vents, windlass } from './cargo.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

/** The tank deck, the poop, the boat deck and the forecastle, in feet above the waterline. */
const [DECK, POOP, BOATS, FORECASTLE] = [8, 17, 24.5, 22]

/** The square lids of her tanks: a row down either side, and one to port of the centre line. */
const LIDS: Point[] = [
  ...[28.1, 34.7, 41.3, 50, 65.95, 72.5, 79, 83.3].flatMap((x): Point[] => [[x, -3.75], [x, 3.75]]),
  ...[26, 32.5, 39.1, 48.1, 65.9, 70.4, 76.8, 85.5].map((x): Point => [x, -1.1]),
]

/** A deck winch at a mast, its shaft carried out to a warping head at either side. */
const mastWinch = (x: number): Part[] => [
  { kind: 'block', rect: [x - 0.55, x + 0.55, -0.55, 0.55], z0: DECK, z: DECK + 4, colour: 'upper' },
  { kind: 'block', rect: [x - 0.1, x + 0.1, -2.2, 2.2], z0: DECK + 2, z: DECK + 2.8, colour: 'upperLight' },
  { kind: 'block', rect: [x - 0.26, x + 0.26, 1.85, 2.35], z0: DECK, z: DECK + 3.4, colour: 'upper', mirror: true },
]

/** A pump room's entrance house, with the two derrick posts beside it that serve as its ventilators. */
const pumpRoom = (x: number): Part[] => [
  { kind: 'block', rect: [x, x + 1.75, -1.45, 1.62], z0: DECK, z: 15.5, colour: 'upper', receives: true },
  { kind: 'block', rect: [x + 0.25, x + 1.5, 0.5, 1.4], z0: 15.5, z: 17, colour: 'upperLight' },
  { kind: 'block', rect: [x + 0.25, x + 1.5, -1.25, -0.4], z0: 15.5, z: 17, colour: 'upperLight' },
  { kind: 'block', circle: [x + 0.4, 2.1, 0.3], z0: DECK, z: 29, colour: 'upperLight' },
  { kind: 'block', circle: [x + 0.45, -1.95, 0.3], z0: DECK, z: 29, colour: 'upperLight' },
]

/**
 * The British ocean tanker, from the general arrangement of the Anglo-Saxon Petroleum Company's Daronia (R. & W.
 * Hawthorn, Leslie & Co., yard number 617, launched in December 1938; `art/plans/README.md`), a motor tanker of the
 * Royal Dutch Shell's "Triple Twelve" type: 460 feet between perpendiculars and 59 broad, her engines aft and her
 * bridge amidships. The sheet has every deck in plan, laid at its frames for the plan her picture is traced
 * from; heights are its side view's, 7.46 pixels to the foot.
 *
 * The sheet is of 1938 and draws no guns, so none are drawn. Her boat deck is not the same on both sides, and is drawn
 * as it is. Left out: the pipes and valves on the tank deck, the spare propeller and anchor stowed there, the awning
 * spars, davits, rails and rigging.
 */
export const britishTanker: ShipRecord = {
  name: 'British tanker',
  asOf: 'Daronia, as completed in February 1939',
  planLengthFt: 486,
  hull: [[0, 0], [0.1, 0.78], [0.3, 1.33], [0.7, 1.98], [1.2, 2.5], [2, 3.05], [3, 3.49], [4, 3.81], [5, 4.05], [6.5, 4.34], [8, 4.59], [10, 4.89], [12, 5.13], [15, 5.42], [18, 5.64], [21, 5.82], [23, 5.93], [26, 6.04], [30, 6.09], [45, 6.12], [60, 6.13], [70, 6.12], [76, 6.11], [80, 6.06], [84, 5.92], [87, 5.71], [89, 5.51], [90, 5.39], [91, 5.24], [92, 5.04], [93, 4.77], [94, 4.43], [95, 4.02], [96, 3.51], [97, 2.87], [98, 2.11], [99, 1.24], [99.5, 0.75], [99.85, 0.37], [100, 0]],
  hullZ: 7,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 7, z: DECK, hull: { from: 22, to: 90, inset: 0.1 } },
    { kind: 'deck', id: 'poop', surface: 'steel', z0: 7, z: POOP, hull: { from: 0, to: 22.9, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 7, z: FORECASTLE, hull: { from: 89.35, to: 100, inset: 0.1 } },
    { kind: 'block', half: [[22.4, 0], [22.4, 5.82], [22.85, 5.85], ...curve([[22.85, 5.85], [23.4, 3.4], [23.65, 0]])], z0: DECK, z: POOP, colour: 'steel', receives: true },
    { kind: 'block', rect: [23.3, 25, -1.35, 1.25], z0: DECK, z: 15.5, colour: 'steel', receives: true },
    { kind: 'block', rect: [23.75, 24.7, 0.35, 1.05], z0: 15.5, z: 17, colour: 'upperLight', mirror: true },
    // On the poop: the steering gear's skylight, the after winch and the bitts.
    { kind: 'block', rect: [2.6, 3.2, -0.42, 0.42], z0: POOP, z: POOP + 2.4, colour: 'upperLight' },
    { kind: 'block', rect: [4.05, 4.95, -0.5, 0.5], z0: POOP, z: POOP + 4, colour: 'upper' },
    { kind: 'block', rect: [4.4, 4.6, -2.3, 2.3], z0: POOP + 2, z: POOP + 2.8, colour: 'upperLight' },
    ...mooringBitts([[5.85, 3.5]], POOP),
    ...vents([[1.95, 1.75]], POOP, 7),
    // The engine casing and the boat deck round it, further aft to starboard than to port.
    { kind: 'block', half: [[5.75, 0], [5.75, 1.35], [6.6, 1.35], [6.6, 2.08], [19.45, 2.08], [19.45, 0]], z0: POOP, z: BOATS, colour: 'steel', receives: true },
    { kind: 'block', poly: [[6.65, 2], [6.65, 4.2], [8, 4.46], [10, 4.76], [12, 5], [15, 5.29], [17.6, 5.48], [17.6, 2]], z0: POOP + 6, z: BOATS, colour: 'steel', receives: true },
    { kind: 'block', poly: [[9.95, -2], [9.95, -4.76], [12, -5], [15.75, -5.35], [15.75, -3], [17.6, -3], [17.6, -2]], z0: POOP + 6, z: BOATS, colour: 'steel', receives: true },
    { kind: 'block', rect: [7.35, 8.05, -4.2, -2], z0: POOP + 6, z: BOATS, colour: 'upper' },
    { kind: 'block', half: [[18.45, 0], [18.45, 4.5], [18.85, 4.88], [22.2, 4.88], ...curve([[22.25, 4.7], [22.65, 2.6], [22.8, 0]])], z0: POOP, z: BOATS, colour: 'steel', receives: true },
    { kind: 'funnel', circle: [10.8, 0, 1.36], z: 48, blackTop: true },
    ...skylight(13.1, 19.25, 1.42, BOATS, 7),
    { kind: 'block', rect: [8.35, 8.85, 0.85, 1.85], z0: BOATS, z: BOATS + 2.4, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [10.1, 11.55, 1.45, 2], z0: BOATS, z: BOATS + 4, colour: 'upper', mirror: true },
    { kind: 'block', rect: [12.1, 12.6, 0.4, 1.15], z0: BOATS, z: BOATS + 4, colour: 'upper', mirror: true },
    ...vents([[12.45, 1.72], [18.7, 1.72]], BOATS, 10),
    { kind: 'block', rect: [20.75, 21.75, -0.55, 0.55], z0: BOATS, z: BOATS + 3, colour: 'upperLight' },
    coveredBoat(10.3, 15.55, -4.3, 1.45, 26, 31, { sharp: true }),
    coveredBoat(12.45, 17.45, 4.6, 1.45, 26, 31, { sharp: true }),
    coveredBoat(8.45, 12.15, 3.95, 1.05, 26, 29.5),
    // The tank deck: tank lids, masts and winches, pump rooms with their derricks, bitts, and the flying bridge.
    ...LIDS.flatMap(([x, y]): Part[] => [
      { kind: 'block', rect: [x - 0.55, x + 0.55, y - 0.44, y + 0.44], z0: DECK, z: DECK + 2.2, colour: 'steel' },
      { kind: 'block', circle: [x - 0.24, y + 0.12, 0.15], z0: DECK + 2.2, z: DECK + 3, colour: 'upperLight' },
    ]),
    ...catwalk(23.7, 54.8, DECK, 15.5, 1.62, 0.32),
    ...catwalk(65, 89.4, DECK, 16.5, 0.72, 0.36),
    ...pumpRoom(44.85),
    ...pumpRoom(67.25),
    { kind: 'jib', from: [45.1, -1.95], to: [38.6, 0.3], z: 19, width: 0.24, light: true },
    { kind: 'jib', from: [45.05, 2.1], to: [38, 1.15], z: 19, width: 0.24, light: true },
    { kind: 'jib', from: [67.9, -1.95], to: [73.65, 0.2], z: 19, width: 0.24, light: true },
    { kind: 'jib', from: [67.85, 2.1], to: [73.45, 1.35], z: 19, width: 0.24, light: true },
    ...mastWinch(40.4),
    mast(36, 100, 57),
    ...mastWinch(84.3),
    mast(82.2, 102, 58),
    { kind: 'jib', from: [81.8, -0.1], to: [71, -0.15], z: 24.5, width: 0.26, light: true },
    ...mooringBitts([[26.95, 5.1], [48.5, 5.2], [70.4, 5.1], [86.8, 4.62]], DECK),
    ...vents([[25.1, 2.65], [31.5, 3.55], [38.4, 2.65], [75.9, 3.7], [82.5, 3.8]], DECK, 6),
    // The bridge: the bridge deck, the upper bridge with its boats, the navigating bridge, and the wheelhouse top.
    { kind: 'block', half: [[54.65, 0], [54.65, 6.02], [64.3, 6.02], ...curve([[64.35, 5.95], [65, 3.2], [65.25, 0]])], z0: DECK, z: 22, colour: 'steel', receives: true },
    { kind: 'block', half: [[55.85, 0], [55.85, 2.85], [63.8, 2.85], [64, 2.4], [64.1, 0]], z0: 22, z: 29, colour: 'upper', receives: true },
    coveredBoat(56.05, 60.95, 5.1, 1.48, 23.5, 28.5, { sharp: true, mirror: true }),
    { kind: 'block', half: [[55.1, 0], [55.1, 3.98], [62.95, 3.98], [62.95, 5.9], [63.75, 5.9], ...curve([[63.8, 5.8], [64.4, 3], [64.6, 0]])], z0: 28, z: 32.5, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'block', half: [[55.45, 0], [55.45, 2.42], [63.55, 2.42], ...curve([[63.6, 2.35], [64.05, 1.2], [64.2, 0]])], z0: 29, z: 37, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [55.6, 56.9, -0.65, 0.65], z0: 37, z: 41, colour: 'upper' },
    { kind: 'tub', x: 63.25, y: 0, r: 0.55, z0: 37, z: 40.5 },
    { kind: 'block', circle: [61.65, 0, 0.22], z0: 37, z: 44, colour: 'upper' },
    // The forecastle: the dry cargo hatch, the windlass, its ventilators and bitts.
    { kind: 'block', rect: [91.1, 92.9, -1.12, 1.1], z0: FORECASTLE, z: FORECASTLE + 2.6, colour: 'steel' },
    { kind: 'block', rect: [91.25, 92.75, -0.97, 0.95], z0: FORECASTLE + 2.6, z: FORECASTLE + 3.2, colour: 'deck' },
    ...windlass(95.45, 'forecastle', FORECASTLE, [98.6, 0.6]),
    { kind: 'block', rect: [97.15, 97.95, 0.28, 0.88], z0: FORECASTLE, z: FORECASTLE + 5, colour: 'upperLight', mirror: true },
    ...mooringBitts([[91, 3.72], [94.25, 1.9]], FORECASTLE),
  ],
}
