import type { Part, Point, ShipRecord } from '../record.ts'
import { mooringBitts, cargoHatch, posts, skylight, winches } from './cargo.ts'
import { curve } from './curve.ts'

/** Her main deck aft and forward, the boat deck amidships, the forecastle, and the decks of the bridge house, in feet above the waterline. */
const [AFTER, FORWARD, BOATS, FORECASTLE, CABIN, BRIDGE, TOP] = [21, 18, 25, 27, 33, 41, 49]

/** A landing craft's outline along a unit length, stern to ramp, by half her width: the counter rounded, the ramp square. */
const CRAFT: readonly Point[] = [[0.02, 0.62], [0.05, 0.86], [0.12, 0.96], [0.3, 1], [0.6, 0.98], [0.86, 0.86], [0.93, 0.8], [0.93, 0.62], [1, 0.62]]

/** The side of her well, from the engine house to the ramp, on the same scheme. */
const WALL: readonly Point[] = [[0.24, 0.99], [0.3, 1], [0.6, 0.98], [0.86, 0.86], [0.93, 0.8]]

/**
 * A landing craft lying along the ship at `y`, or athwart her about the station `y` when `athwart` gives the side her
 * ramp is on: her hull, the open well within it, the engine house aft and the ramp at its end.
 */
function craft(from: number, to: number, y: number, width: number, z0: number, z: number, athwart = false): Part[] {
  const at = (t: number, w: number): Point => {
    const along = from + (to - from) * t
    const across = y + (width / 2) * w
    return athwart ? [across, along] : [along, across]
  }
  const ring = (points: readonly Point[]): Point[] => [...points.map(([t, w]) => at(t, w)), ...points.map(([t, w]) => at(t, -w)).reverse()]
  return [
    { kind: 'block', poly: ring([[0, 0.3], ...CRAFT]), z0, z: z - 5, colour: 'steel', receives: true },
    ...[1, -1].map((side): Part => ({ kind: 'block', poly: [...WALL.map(([t, w]) => at(t, side * w)), ...WALL.map(([t, w]) => at(t, side * (w - 0.17))).reverse()], z0: z - 5, z, colour: 'upperLight' })),
    { kind: 'block', poly: ring([[0, 0.3], [0.02, 0.62], [0.05, 0.86], [0.12, 0.96], [0.26, 0.99]]), z0: z - 5, z, colour: 'upperLight', receives: true },
    { kind: 'block', poly: ring([[0.12, 0.42], [0.22, 0.42]]), z0: z, z: z + 1.5, colour: 'upper' },
    { kind: 'block', poly: ring([[0.93, 0.66], [1, 0.62]]), z0: z - 5, z, colour: 'upperLight' },
  ]
}

/** Landing craft in the davits on both sides, at each pair of stations: two nested inboard and one slung outside her. */
const inDavits = (from: number, to: number, inner: number, outer: number): Part[] => [
  ...[1, -1].flatMap((side) => [...craft(from, to, side * inner, 2.3, BOATS + 1, 43), ...craft(from, to, side * outer, 2.3, 24, 32)]),
  ...[from - 0.35, to + 0.25].map((x): Part => ({ kind: 'block', rect: [x - 0.13, x + 0.13, inner - 1.3, outer + 0.2], z0: 42, z: 45, colour: 'upper', mirror: true })),
]

/** A 20 mm in its round splinter-walled tub, the same to port, trained out from the ship. */
const oerlikon = (x: number, y: number, z0: number, dir: number): Part[] => [
  { kind: 'tub', x, y, r: 1.1, z0, z: z0 + 3.5, mirror: true },
  { kind: 'gun', x, y, r: 0.24, dir, length: 1.1, z: z0 + 4.4, mirror: true },
]

/** A twin 40 mm in its tub, the same to port. */
const twinBofors = (x: number, y: number, r: number, z0: number, dir: 0 | 180): Part[] => {
  const muzzle = dir ? x - 0.5 : x + 0.5
  return [
    { kind: 'tub', x, y, r, z0, z: z0 + 4, mirror: true },
    { kind: 'mount', rect: [x - 0.5, x + 0.5, y - 0.5, y + 0.5], dir, barrels: [[muzzle, y - 0.14], [muzzle, y + 0.14]], length: 1.6, z: z0 + 8, mirror: true },
  ]
}

/** A gun director in its own small tub. */
const director = (x: number, y: number, z0: number, r = 0.66): Part[] => [
  { kind: 'tub', x, y, r, z0, z: z0 + 5, ...(y ? { mirror: true } : {}) },
  { kind: 'block', circle: [x, y, 0.24], z0, z: z0 + 6.5, colour: 'upperLight', ...(y ? { mirror: true } : {}) },
]

/** The sky lookouts' chairs, a pair either side of a gun platform. */
const lookouts = (x0: number, x1: number, y: number, z0: number): Part => ({ kind: 'block', capsule: [x0, x1, y - 0.55, y + 0.55], z0, z: z0 + 3.5, colour: 'upper', wall: 0.12, mirror: true })

/**
 * The attack transport as the war's Victory-hulled ships were built, from the US Navy's booklet of general plans of
 * USS Gosper (APA-170) of the Haskell class, January 1944 (`art/plans/README.md`): 455 feet long and 62 broad. Each of
 * her decks above the main deck has a drawing of its own, laid together at their frames for the plan her picture is
 * traced from; heights are the outboard profile's.
 *
 * Her boats are where the plan stows them: two tank lighters with smaller craft inside them abaft the house, landing
 * craft in the davits, on hatches 1 and 4, and slung outside her sides. Left out: life rafts and floats, paravanes,
 * the derricks (housed upright), cargo nets, ladders, rails and rigging.
 */
export const attackTransport: ShipRecord = {
  name: 'Attack transport',
  asOf: 'Haskell class, 1944',
  planLengthFt: 455,
  hull: [[0, 0], [0.06, 0.6], [0.2, 1.1], [0.5, 1.66], [1, 2.18], [1.6, 2.68], [2.3, 3.15], [3.2, 3.65], [4.5, 4.23], [6, 4.71], [8, 5.19], [10, 5.58], [12, 5.88], [14, 6.13], [17, 6.42], [20, 6.61], [23, 6.73], [26, 6.81], [30, 6.87], [45, 6.88], [60, 6.88], [70, 6.86], [73, 6.83], [76, 6.79], [79, 6.73], [81, 6.65], [83, 6.48], [85, 6.22], [87, 5.92], [89, 5.58], [91, 5.18], [93, 4.62], [95, 3.88], [96.5, 3.14], [98, 2.2], [99, 1.4], [99.5, 0.87], [99.85, 0.4], [100, 0]],
  hullZ: 17,
  parts: [
    { kind: 'deck', id: 'after', surface: 'steel', z0: 17, z: AFTER, hull: { from: 0, to: 24, inset: 0.14 } },
    { kind: 'deck', id: 'forward', surface: 'steel', z0: 17, z: FORWARD, hull: { from: 70, to: 80, inset: 0.14 } },
    { kind: 'deck', id: 'boats', surface: 'steel', z0: 17, z: BOATS, hull: { from: 23.2, to: 70.8, inset: 0.14 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 17, z: FORECASTLE, hull: { from: 79.4, to: 100, inset: 0.16 } },
    // The 5-inch gun right aft, the capstans, and the house with the after 40 mm guns over it.
    { kind: 'gun', x: 2.75, y: 0, r: 0.75, dir: 180, length: 2.7, z: 27 },
    { kind: 'block', circle: [5.25, 2, 0.36], z0: AFTER, z: AFTER + 3.4, colour: 'upperLight', mirror: true },
    ...mooringBitts([[4.1, 3.15], [21.3, 5.95]], AFTER, 0.6),
    { kind: 'block', rect: [6.6, 12, -2.4, 2.4], z0: AFTER, z: 29, colour: 'upper' },
    { kind: 'block', half: [[6.45, 0], [6.45, 0.7], [7.2, 0.7], [7.2, 3.4], [10.45, 3.4], [10.45, 2.6], [12.1, 2.6], [12.1, 0]], z0: 28, z: 30, colour: 'steel', receives: true },
    ...twinBofors(8.85, 3.7, 1.7, 30, 180),
    lookouts(7.4, 9.6, 1.2, 30),
    ...director(11.3, 1.85, 30),
    // The two tank lighters athwart her on hatch 5, a smaller landing craft inside each.
    ...cargoHatch(12.45, 19.75, 2.42, AFTER),
    ...craft(-5.5, 5.95, 14.3, 2.95, AFTER + 5, 34, true),
    ...craft(-4.4, 5.3, 14.3, 2.1, 34, 40, true),
    ...craft(-5.5, 5.95, 17.7, 2.95, AFTER + 5, 34, true),
    ...craft(-4.4, 5.3, 17.7, 2.1, 34, 40, true),
    ...winches(21.4, [3.6], AFTER),
    ...winches(20.85, [0.98], AFTER),
    // The after mast on its house, and the 20 mm guns at the corners of the boat deck.
    { kind: 'block', rect: [23.1, 24.45, -2.5, 2.5], z0: AFTER, z: 34, colour: 'upper', receives: true },
    { kind: 'block', circle: [23.8, 0, 0.48], z0: 34, z: 66, colour: 'upperLight' },
    { kind: 'mast', x: 23.8, y: 0, legs: [], z: 101, platform: 0.6, platformZ: 96 },
    ...oerlikon(24.5, 5.6, BOATS, 120),
    ...winches(25.95, [1.55], BOATS),
    // Hatch 4 with four landing craft on it, and two more outboard on either side.
    ...cargoHatch(29, 34.2, 2.4, BOATS),
    ...[1, -1].flatMap((side) => [
      ...craft(27.9, 35.7, side * 2.05, 2.25, BOATS + 4, 35),
      ...craft(26.2, 34.2, side * 4.6, 2.25, BOATS + 1, 33),
      ...craft(26.2, 34.2, side * 7.05, 2.25, BOATS + 1, 33),
    ]),
    ...winches(36.25, [4.55], BOATS),
    ...posts([[38.5, 4]], BOATS, 66, 0.4),
    { kind: 'block', circle: [38.5, 4, 0.5], z0: 66, z: 68, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [37.3, 39.7, -1.35, 1.35], z0: BOATS, z: CABIN, colour: 'upper' },
    ...inDavits(42, 49.9, 5.95, 8.75),
    // The bridge house: the officers' deck, the cabin deck and the bridge deck, each on the last.
    { kind: 'block', rect: [39.7, 54.2, -4.4, 4.4], z0: BOATS, z: CABIN - 1, colour: 'upper' },
    { kind: 'block', half: [[39.65, 0], [39.65, 4.42], [50.8, 4.42], [50.8, 5], [55, 5], [55, 0]], z0: CABIN - 1, z: CABIN, colour: 'steel', receives: true },
    { kind: 'block', rect: [40.4, 51, -3.75, 3.75], z0: CABIN, z: BRIDGE - 1, colour: 'upper' },
    { kind: 'block', rect: [51.6, 54.2, -3.75, 3.75], z0: CABIN, z: BRIDGE - 1, colour: 'upper' },
    { kind: 'block', half: [[40.35, 0], [40.35, 3.6], [38.9, 5.2], [38.85, 5.7], [41.05, 5.7], [41.1, 3.85], [46.3, 3.85], [46.3, 4.35], [52.9, 4.35], [52.9, 6.75], [54.95, 6.75], [54.95, 0]], z0: BRIDGE - 1, z: BRIDGE, colour: 'steel', receives: true },
    { kind: 'block', poly: [[52.9, 4.6], [52.9, 6.8], [54.98, 6.8], [54.98, 4.6]], z0: BRIDGE, z: BRIDGE + 3.5, colour: 'upper', wall: 0.13, receives: true, mirror: true },
    ...oerlikon(39.95, 5.72, BRIDGE, 120),
    { kind: 'block', rect: [41.3, 43, -1.4, 1.4], z0: BRIDGE, z: 47, colour: 'upper' },
    ...skylight(43.65, 46.3, 1.5, BRIDGE + 4, 3),
    { kind: 'block', rect: [47.2, 50.3, -3.7, 3.7], z0: BRIDGE, z: TOP - 1, colour: 'upper' },
    { kind: 'block', rect: [50.3, 54.35, -2.2, 2.2], z0: BRIDGE, z: TOP - 1, colour: 'upper' },
    // The top of the house, with the funnel, its searchlights, the rangefinder and four 20 mm guns.
    { kind: 'block', half: [[45.65, 0], [45.65, 1.4], [47.15, 1.4], [47.15, 3.1], [47.7, 3.1], [47.7, 3.75], [51.9, 3.75], [52.6, 5], [54.9, 4.4], [54.9, 0]], z0: TOP - 1.5, z: TOP, colour: 'steel', receives: true },
    lookouts(47.75, 50, 3.2, TOP),
    { kind: 'funnel', circle: [49.05, 0, 1.2], z: 65, blackTop: true },
    { kind: 'block', rect: [48.3, 49.75, 1.25, 2.75], z0: 55, z: 57, colour: 'upper', mirror: true },
    { kind: 'searchlight', x: 48.95, y: 2.12, r: 0.4, z: 62, mirror: true },
    { kind: 'block', rect: [50.45, 51.3, -0.85, 0.85], z0: TOP, z: TOP + 6, colour: 'upper' },
    { kind: 'block', circle: [53.25, 0, 0.7], z0: TOP, z: 58, colour: 'upper' },
    { kind: 'block', rect: [53.1, 53.4, -0.95, 0.95], z0: 58, z: 60, colour: 'upperLight' },
    ...oerlikon(53.2, 5.72, TOP - 1, 90),
    ...oerlikon(54.35, 3.9, TOP, 45),
    // Forward of the bridge: the davits, the ventilating fans, hatches 3 and 2 with their winches.
    ...inDavits(55.45, 63.4, 5.7, 8.4),
    ...winches(57.15, [3.45], BOATS),
    { kind: 'block', rect: [55.6, 57.3, -0.95, 0.75], z0: BOATS, z: BOATS + 7, colour: 'upper' },
    { kind: 'block', capsule: [57.6, 59.3, 1.1, 1.85], z0: BOATS, z: BOATS + 4, colour: 'upperLight', mirror: true },
    ...cargoHatch(59.75, 61.45, 0.9, BOATS),
    ...cargoHatch(62.75, 66.1, 2.48, BOATS),
    { kind: 'block', rect: [66.95, 68.2, 1.7, 3.95], z0: BOATS, z: BOATS + 3, colour: 'upper', mirror: true },
    { kind: 'block', rect: [67.3, 67.8, 1.55, 4.15], z0: BOATS + 3, z: BOATS + 5, colour: 'upperLight', mirror: true },
    // The foremast through its gun platform, which runs from side to side of her.
    { kind: 'block', rect: [69.2, 70.8, -2.5, 2.5], z0: BOATS, z: 32, colour: 'upper' },
    { kind: 'block', half: [[69.3, 0], [69.3, 2.5], [68.75, 5.2], [70.8, 5.2], [70.75, 2.5], [70.75, 0]], z0: 32, z: 34, colour: 'steel', receives: true },
    ...oerlikon(69.75, 5.72, 32.5, 60),
    { kind: 'block', circle: [70, 0, 0.48], z0: 34, z: 65, colour: 'upperLight' },
    { kind: 'mast', x: 70, y: 0, legs: [], z: 109, platform: 0.6, platformZ: 104 },
    // The forward well: winches, and four landing craft stowed in pairs athwart her over hatch 1.
    { kind: 'block', rect: [71.65, 72.85, 0.4, 2.8], z0: FORWARD, z: FORWARD + 3, colour: 'upper', mirror: true },
    { kind: 'block', rect: [72, 72.5, 0.2, 3], z0: FORWARD + 3, z: FORWARD + 5, colour: 'upperLight', mirror: true },
    ...mooringBitts([[73.3, 6.15]], FORWARD, 0.65),
    ...cargoHatch(74, 77.95, 1.3, FORWARD),
    ...craft(4.05, -3.8, 74.45, 2.3, FORWARD + 4, 35, true),
    ...craft(4.05, -3.8, 77.45, 2.3, FORWARD + 4, 35, true),
    // The forecastle: king posts, winches and the forward pair of twin 40 mm guns with their directors.
    ...posts([[79.95, 3.95]], FORWARD, 66, 0.36),
    { kind: 'block', circle: [79.95, 3.95, 0.46], z0: 66, z: 71, colour: 'upperLight', mirror: true },
    ...twinBofors(81.75, 4.92, 1.65, FORECASTLE, 0),
    ...winches(81.45, [1.75], FORECASTLE),
    { kind: 'block', rect: [81.35, 82.25, -0.05, 0.85], z0: FORECASTLE, z: FORECASTLE + 3, colour: 'upper' },
    ...director(83.85, 2.72, FORECASTLE),
    { kind: 'block', rect: [87.35, 88.1, 2.75, 3.6], z0: FORECASTLE, z: FORECASTLE + 4, colour: 'upperLight', mirror: true },
    // The house on it, with the quadruple 40 mm in its tub, its director and lookouts.
    { kind: 'block', rect: [87.2, 91.1, -2.1, 2.1], z0: FORECASTLE, z: 35, colour: 'upper' },
    { kind: 'block', half: [[87.1, 0], [87.1, 2.15], [90.55, 2.15], [90.55, 2.85], [92.45, 2.85], [92.45, 1.95], ...curve([[93.2, 1.7], [94.4, 2], [96, 1.3], [96.4, 0]])], z0: 34, z: 36, colour: 'steel', receives: true },
    lookouts(87.25, 89.6, 1.55, 36),
    ...director(90.85, 0, 36, 0.68),
    { kind: 'tub', x: 94.4, y: 0, r: 2.05, z0: 35, z: 40 },
    { kind: 'mount', rect: [93.75, 95.05, -0.75, 0.75], dir: 0, barrels: [[95.05, -0.42], [95.05, -0.16], [95.05, 0.16], [95.05, 0.42]], length: 1.5, z: 43 },
    { kind: 'block', rect: [97.5, 98.05, -0.3, 0.3], z0: FORECASTLE, z: FORECASTLE + 2, colour: 'upper' },
  ],
}
