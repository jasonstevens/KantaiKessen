import type { Part, Point, ShipRecord } from '../record.ts'
import { mooringBitts, catwalk, kingPosts, mast, tubOerlikon, tankLids, vents, windlass } from './cargo.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

/** The two breaks and the deck between them, in feet above the waterline. */
const [DECK, RAISED, FORECASTLE] = [10, 19.3, 21.5]

/** The curved front of a deck, from her side at `x` to the centre line `sweep` further forward. */
const front = (x: number, y: number, sweep: number): Point[] => curve([[x, y], [x + sweep * 0.58, y * 0.62], [x + sweep * 0.92, y * 0.27], [x + sweep, 0]])

/** One of her life rafts, tilted on its launching skids at her side. */
const raft = (x0: number, x1: number, y0: number, y1: number): Part => ({ kind: 'block', rect: [x0, x1, y0, y1], z0: DECK, z: DECK + 7, colour: 'boat' })

/** A mast winch, its shaft carried out to a warping head at either side. */
const mastWinch = (x: number): Part[] => [
  { kind: 'block', rect: [x - 0.5, x + 0.5, -0.5, 0.5], z0: DECK, z: DECK + 4, colour: 'upper' },
  { kind: 'block', rect: [x - 0.09, x + 0.09, -3.3, 3.3], z0: DECK + 2, z: DECK + 2.8, colour: 'upperLight' },
  { kind: 'block', rect: [x - 0.24, x + 0.24, 2.85, 3.4], z0: DECK, z: DECK + 3.4, colour: 'upper', mirror: true },
]

/**
 * The T2-SE-A2 tanker, from the general arrangement her builder drew (Marinship, July 1944, hulls 1822 to 1829;
 * `art/plans/README.md`), which has every deck and every gun platform in plan as well as the side view. The decks are
 * laid together at their frames for the plan her picture is traced from, so each part here is where it draws it: her
 * tank lids, king posts and mast winches on the upper deck, the boats, the two houses with their tops, and her guns, a
 * 5-inch aft, a 3-inch on the forecastle and eight 20 mm in tubs. Heights are the side view's, 7.83 pixels to the foot.
 *
 * The tanks' lids to starboard of the centre line have no fellows to port on the plan, and have none here. Left out:
 * the accommodation ladder over her side, the pipes under the flying bridge, davits, rails and rigging.
 */
export const t2Tanker: ShipRecord = {
  name: 'T2 tanker',
  asOf: 'the T2-SE-A2 as built, summer 1944',
  planLengthFt: 523.5,
  hull: [[0, 0], [0.15, 0.42], [0.5, 0.81], [1, 1.45], [1.5, 1.95], [2, 2.34], [3, 2.97], [4, 3.5], [5, 3.97], [6, 4.36], [8, 4.92], [10, 5.29], [13, 5.71], [16, 6.02], [20, 6.26], [23, 6.38], [27, 6.42], [35, 6.45], [50, 6.45], [65, 6.45], [70, 6.44], [74, 6.37], [77, 6.2], [80, 5.88], [83, 5.45], [85, 5.17], [87, 4.88], [89, 4.59], [91, 4.25], [93, 3.83], [95, 3.33], [96, 2.96], [97, 2.54], [98, 2.03], [99, 1.36], [99.5, 0.9], [99.85, 0.45], [100, 0]],
  hullZ: 8,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 8, z: DECK, hull: { from: 23, to: 89.5, inset: 0.08 } },
    { kind: 'deck', id: 'poop', surface: 'steel', z0: 8, z: RAISED, hull: { from: 0, to: 23.1, inset: 0.08 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 8, z: FORECASTLE, hull: { from: 88.9, to: 100, inset: 0.08 } },
    // The poop front, and the pump room's house before it with its two skylights.
    { kind: 'block', half: [[22.6, 0], [22.6, 6.3], ...front(23.1, 6.3, 0.85)], z0: DECK, z: RAISED, colour: 'steel', receives: true },
    { kind: 'block', rect: [23.6, 26, -1.92, 1.92], z0: DECK, z: RAISED, colour: 'steel', receives: true },
    { kind: 'block', rect: [24.6, 25.8, 0.75, 1.75], z0: RAISED, z: RAISED + 1.6, colour: 'upperLight', mirror: true },
    // The 5-inch gun's platform over the stern, its bitts and winch beneath it out of sight.
    { kind: 'block', half: [...curve([[0.38, 0], [0.62, 1.1], [1.35, 1.98], [2.9, 2.5]]), [6.4, 2.5], [6.4, 0]], z0: RAISED, z: 28, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'gun', x: 2.9, y: 0, r: 0.75, dir: 180, length: 2.9, z: 32 },
    ...mooringBitts([[4.95, 3.45]], RAISED),
    // The boat deck, the full breadth of the ship, and the casing's top with the funnel and the engine room skylight.
    { kind: 'block', half: [[6.45, 0], [6.45, 4.42], [8, 4.86], [10, 5.23], [13, 5.65], [16, 5.96], [20, 6.2], ...front(23.2, 6.32, 0.75)], z0: RAISED, z: 26.5, colour: 'steel', receives: true },
    { kind: 'block', half: [[8, 0], [8, 2.92], [16.3, 2.92], [16.6, 1.78], [21.25, 1.78], [21.25, 0]], z0: 26.5, z: 33.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [16.4, 21.15, 1.7, 3.3], z0: 26.5, z: 33.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [17.45, 20.45, -1.03, 0.95], z0: 33.5, z: 36, colour: 'upperLight' },
    { kind: 'block', rect: [18.87, 19.03, -1.03, 0.95], z0: 36, z: 36.6, colour: 'upper' },
    { kind: 'block', rect: [12.55, 13.4, 1.6, 2.05], z0: 33.5, z: 34.6, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [13.95, 14.9, 1.6, 2.05], z0: 33.5, z: 34.6, colour: 'upperLight', mirror: true },
    { kind: 'funnel', oval: [11.95, 15.55, -0.9, 0.9], z: 58, blackTop: true },
    ...[17.25, 17.7, 18.15, 18.6, 19.05, 19.5, 19.95, 20.4].map((x): Part => ({ kind: 'block', circle: [x, -2.4, 0.2], z0: 26.5, z: 29.5, colour: 'upperLight' })),
    { kind: 'block', circle: [21.75, 1.5, 0.42], z0: 26.5, z: 36, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [7, -0.75, 0.36], z0: 26.5, z: 34, colour: 'upperLight' },
    coveredBoat(12, 16.2, 5.0, 1.2, 28, 32, { sharp: true, mirror: true }),
    coveredBoat(18.1, 22.3, 5.42, 1.2, 28, 32, { sharp: true, mirror: true }),
    ...tubOerlikon(8, 2.95, 33.5),
    ...tubOerlikon(22.6, 2.8, 35),
    // The tank deck: lids, king posts, masts and their winches, rafts, bitts, and the flying bridge from house to house.
    ...tankLids([24.35, 27.5, 34.45, 41.45, 48.5, 55.7, 66.1, 73.2, 77.9], 4.38, DECK, 0.36),
    ...tankLids([82.4], 2.2, DECK, 0.36),
    ...[28.95, 35.95, 43, 49.95, 56.35, 65.75, 70.75, 75.9].map((x): Part => ({ kind: 'block', circle: [x, 1.42, 0.36], z0: DECK, z: DECK + 2.6, colour: 'upper' })),
    ...kingPosts(25.55, 3.15, DECK, 34),
    { kind: 'jib', from: [25.7, 3.15], to: [30, 5.3], z: 30, width: 0.24, light: true },
    { kind: 'jib', from: [25.7, -3.15], to: [30, -5.3], z: 30, width: 0.24, light: true },
    ...kingPosts(50.9, 3.35, DECK, 35),
    ...[1, -1].flatMap((side): Part[] => [
      { kind: 'jib', from: [50.7, side * 3.4], to: [47.7, side * 5.9], z: 31, width: 0.24, light: true },
      { kind: 'jib', from: [51.1, side * 3.4], to: [54.7, side * 5.7], z: 31, width: 0.24, light: true },
    ]),
    ...mastWinch(38.25),
    mast(39.3, 92, 40),
    { kind: 'block', rect: [45, 45.85, -0.45, 0.45], z0: DECK, z: DECK + 4, colour: 'upper' },
    ...mastWinch(80.75),
    mast(79.4, 90, 40),
    { kind: 'jib', from: [79.7, 0.35], to: [87.3, 1.9], z: 24, width: 0.26, light: true },
    { kind: 'jib', from: [79.7, -0.35], to: [87.3, -1.9], z: 24, width: 0.26, light: true },
    raft(31, 32.4, 4.85, 6.3), raft(31, 32.4, -6.3, -4.85), raft(33.25, 34.7, 4.85, 6.3), raft(70.4, 71.85, 4.85, 6.3), raft(70.4, 71.85, -6.3, -4.85),
    ...mooringBitts([[36, 5.72], [44.45, 5.72], [69.7, 5.72], [83.4, 4.25]], DECK),
    ...vents([[36.45, 3.2], [44.9, 3.28], [70.75, 3.4]], DECK, 5),
    ...catwalk(26, 57.4, DECK, RAISED, -0.55, 0.42),
    ...catwalk(65, 88.9, DECK, RAISED, -0.55, 0.42),
    // The bridge: its deck and the upper bridge deck over it the full breadth, the house, the wings and the top.
    { kind: 'block', half: [[57.4, 0], [57.4, 6.38], ...front(64, 6.38, 1.15)], z0: DECK, z: 25.5, colour: 'steel', receives: true },
    { kind: 'block', half: [[58.9, 0], [58.9, 2.5], [64.3, 2.5], [64.55, 0]], z0: 25.5, z: 33, colour: 'upper', receives: true },
    coveredBoat(58.35, 62.6, 5.62, 1.2, 27, 31, { sharp: true, mirror: true }),
    { kind: 'block', half: [[58.6, 0], [58.6, 2.5], [63.6, 2.5], [63.6, 6.3], ...front(64.55, 6.3, 0.6)], z0: 32, z: 36.5, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'block', half: [[59, 0], [59, 2.52], [62.4, 2.52], [62.4, 5.1], ...front(64.5, 5.2, 0.7)], z0: 33, z: 40, colour: 'upperLight', receives: true },
    ...tubOerlikon(58.8, 4.3, 38.5),
    ...tubOerlikon(63.75, 4.3, 40),
    { kind: 'block', rect: [61.4, 62.4, -0.42, 0.42], z0: 40, z: 44, colour: 'upper' },
    { kind: 'searchlight', x: 63.6, y: -0.95, r: 0.26, z: 45 },
    mast(59.45, 77, 60),
    // The dry cargo hatch and the lockers before the forecastle.
    { kind: 'block', rect: [85.45, 87.75, -1.6, 1.4], z0: DECK, z: DECK + 3, colour: 'steel' },
    { kind: 'block', rect: [85.61, 87.59, -1.44, 1.24], z0: DECK + 3, z: DECK + 3.6, colour: 'deck' },
    { kind: 'block', rect: [84.2, 84.95, -1.6, 1.45], z0: DECK, z: DECK + 7, colour: 'upper' },
    ...vents([[84.65, 3.1], [85.45, 3.2]], DECK, 8),
    // The 3-inch gun's platform on the forecastle, the windlass and bitts.
    { kind: 'block', half: [[88.6, 0], [88.6, 1.22], [89.8, 1.22], ...curve([[89.8, 1.24], [90.85, 1.63], [92.05, 1.15], [92.5, 0]])], z0: FORECASTLE, z: 30, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'gun', x: 90.85, y: 0, r: 0.6, dir: 0, length: 2.3, z: 33 },
    ...windlass(93.6, 'forecastle', FORECASTLE, [97.1, 0.5]),
    ...mooringBitts([[91.2, 3.25], [96.1, 1.35]], FORECASTLE, 0.55),
  ],
}
