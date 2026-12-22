import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The Australian liners taken up as armed merchant cruisers, from the general arrangement of HMAS Manoora's conversion
 * (National Archives of Australia, MP551/1, 120/65M/1 and 120/65M/2, public domain, from the Internet Archive's copy;
 * `art/plans/README.md`), at a sixteenth of an inch to the foot: her shelter deck, and laid over it by her ends and the
 * houses and hatches the decks share, her bridge and forecastle decks, docking bridge, promenade and boat decks, the
 * tops of her houses and the navigating bridge; and her profile, on its drawn waterline, for every height. Everything on
 * her is read off the plans over a grid of hundredths of her length and laid back over them.
 *
 * The plan is a scheme of conversion: its aircraft and "fixed or revolving catapult" are left out but for the
 * catapult's round seat, and the crane is kept. Two of her seven 6-inch guns stand under the promenade deck amidships, out
 * of sight from above.
 *
 * The data groups three liners in this class. The drawing is Manoora; Kanimbla takes it for want of a plan of her own, and
 * so does Westralia, whose own plan (MP551/1, 120/135) shows a different ship and wants a class to hang on.
 */
const FT = 482
const u = 100 / FT
const { bitts, boat, multiple, winch } = fittings(FT)

/** Her shelter deck, bridge deck, promenade deck, boat deck, navigating bridge and wheelhouse top, feet above the waterline. */
const SHELTER = 17.5
const FORECASTLE = 28.5
const AFTER = 24.5
const DOCKING = 34.5
const PROMENADE = 33
const BOAT = 41
const HOUSE = 50
const BRIDGE = 52
const TOP = 59.5

const disc = (x: number, y: number, r: number): Point[] => Array.from({ length: 48 }, (_, i): Point => [x + r * Math.cos(i * Math.PI / 24), y + r * Math.sin(i * Math.PI / 24)])
/** Points given in feet ahead of and to starboard of a pivot, turned to a bearing. */
const turned = (x: number, y: number, dir: number, points: Point[]): Point[] => {
  const c = Math.cos(dir * Math.PI / 180)
  const s = Math.sin(dir * Math.PI / 180)
  return points.map(([a, b]): Point => [x + (a * c - b * s) * u, y + (a * s + b * c) * u])
}
/** A 6-inch gun in its open-backed shield, as the plan draws it, trained to a bearing. */
const gun6 = (x: number, y: number, z: number, dir: number): Part[] => [
  { kind: 'block', circle: [x, y, 3.6 * u], z0: z, z: z + 1.4, colour: 'steel' },
  { kind: 'block', poly: turned(x, y, dir, [[-6.6, -1.4], [-4, -1.4], [-4, 1.4], [-6.6, 1.4]]), z0: z + 3, z: z + 5.6, colour: 'upperLight' },
  { kind: 'block', poly: turned(x, y, dir, [[4, -0.7], [17, -0.42], [17, 0.42], [4, 0.7]]), z0: z + 4, z: z + 5.6, colour: 'upperLight' },
  { kind: 'block', poly: turned(x, y, dir, [[-3.6, -3.9], [-1, -4.2], [3.4, -2.6], [4.6, -1.2], [4.6, 1.2], [3.4, 2.6], [-1, 4.2], [-3.6, 3.9]]), z0: z + 1.4, z: z + 8.4, colour: 'upper' },
]
/** A 4-inch high-angle gun, open on its pedestal. */
const gun4 = (x: number, y: number, z: number, dir: number): Part[] => [
  { kind: 'block', circle: [x, y, 3.4 * u], z0: z, z: z + 1.4, colour: 'steel' },
  { kind: 'block', poly: turned(x, y, dir, [[-3, -3], [2, -3], [2, 3], [-3, 3]]), z0: z + 1.4, z: z + 5, colour: 'upper' },
  { kind: 'block', poly: turned(x, y, dir, [[-5, -0.7], [3, -0.7], [3, 0.7], [-5, 0.7]]), z0: z + 5, z: z + 7, colour: 'upperLight' },
  { kind: 'block', poly: turned(x, y, dir, [[3, -0.38], [13, -0.3], [13, 0.3], [3, 0.38]]), z0: z + 5.4, z: z + 6.6, colour: 'upperLight' },
]
const vent = (x: number, y: number, z: number, r = 0.26): Part => ({ kind: 'block', circle: [x, y, r], z0: z, z: z + 6, colour: 'upperLight', mirror: true })

export const kanimbla: ShipRecord = {
  name: 'Kanimbla class',
  asOf: 'Manoora, plan of conversion to an armed merchant cruiser',
  planLengthFt: FT,
  hull: [
    [0, 0.4], [0.08, 0.85], [0.25, 1.38], [0.5, 1.88], [1, 2.5], [1.5, 2.98], [2, 3.36], [3, 3.93], [4, 4.34], [5, 4.65], [6, 4.91], [8, 5.34], [10, 5.68], [12, 5.95], [15, 6.27],
    [18, 6.51], [21, 6.67], [25, 6.78], [30, 6.84], [35, 6.86], [40, 6.86], [45, 6.86], [50, 6.86], [55, 6.86], [60, 6.85], [65, 6.84], [70, 6.8], [74, 6.69], [77, 6.5], [80, 6.36], [81.8, 6.37],
    [84, 6.12], [86, 5.75], [88, 5.29], [90, 4.77], [92, 4.18], [94, 3.51], [95, 3.13], [96, 2.68], [97, 2.14], [98, 1.51], [98.8, 0.98], [99.4, 0.6], [99.8, 0.3], [100, 0],
  ],
  hullZ: SHELTER - 1,
  parts: [
    { kind: 'deck', id: 'shelter', surface: 'planking', z0: 14, z: SHELTER, hull: { from: 0, to: 82, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 14, z: FORECASTLE, hull: { from: 81.77, to: 99.9, inset: 0.15 } },
    // The rounded stern under the after deck, with its bitts, chocks and depth charge chutes.
    ...bitts(2.8, 2.45, SHELTER, { lengthFt: 5, mirror: true }),
    { kind: 'block', poly: [[0.38, 1.4], [0.6, 1.25], [1.25, 2.3], [1, 2.45]], z0: SHELTER, z: SHELTER + 3, colour: 'steel', mirror: true },
    // The bridge deck carried aft over the shelter deck, and the docking bridge's house on it.
    {
      kind: 'deck', id: 'after', surface: 'planking', z0: 16, z: AFTER,
      half: [...curve([[1.35, 0], [1.42, 1], [1.72, 2.1], [2.35, 3.2], [3.4, 4.05]], 4), [5, 4.55], [8, 5.24], [12, 5.85], [16, 6.24], [18, 6.38], [18, 0]],
    },
    { kind: 'block', half: [...curve([[2.75, 0], [2.88, 1.2], [3.25, 2.2], [3.8, 2.8]], 4), [6.5, 3.4], [12.15, 4], [12.15, 0]], z0: AFTER, z: DOCKING - 0.8, colour: 'upper' },
    {
      kind: 'deck', id: 'docking', surface: 'planking', z0: DOCKING - 1, z: DOCKING,
      half: [...curve([[2.58, 0], [2.7, 1.1], [3.02, 2.05], [3.5, 2.72]], 4), [4.17, 2.92], [4.17, 5.05], [5.05, 5.22], [5.05, 3.12], [7, 3.52], [9.5, 3.85], [12.2, 3.98], [12.2, 0]],
    },
    ...gun6(9.86, 0, DOCKING, 180),
    { kind: 'block', rect: [4.2, 4.85, -0.8, 0.2], z0: DOCKING, z: DOCKING + 1.8, colour: 'upper' },
    { kind: 'block', rect: [6.7, 7.35, 0.65, 1.7], z0: DOCKING, z: DOCKING + 1.8, colour: 'upper' },
    { kind: 'block', rect: [7.2, 8.3, -2.4, -1.88], z0: DOCKING, z: DOCKING + 1.8, colour: 'upper' },
    { kind: 'block', rect: [11.75, 12.05, 2.25, 3.65], z0: DOCKING, z: DOCKING + 3.4, colour: 'upper', mirror: true },
    // The aircraft crane on No. 5 hatch's trunk, its jib stowed over the port side.
    { kind: 'block', rect: [12.6, 16.35, -1.55, 1.6], z0: AFTER, z: AFTER + 3, colour: 'upper' },
    { kind: 'block', poly: [[12.75, -0.25], [14.4, -1.1], [15.15, 0.15], [13.4, 1.1]], z0: AFTER + 3, z: 42, colour: 'upper' },
    { kind: 'block', poly: disc(13.9, 0, 0.75), z0: 42, z: 45, colour: 'upperLight' },
    { kind: 'jib', from: [13.9, -0.3], to: [24.5, -5.4], z: 48, width: 0.5 },
    // The promenade deck, open aft, with the catapult's round seat and No. 4 hatch; its houses are under the boat deck.
    {
      kind: 'deck', id: 'promenade', surface: 'planking', z0: 16, z: PROMENADE,
      half: [[17, 0], [17, 6.35], [20, 6.52], [25, 6.68], [30, 6.76], [50, 6.78], [70, 6.72], [75.1, 6.55], ...curve([[75.1, 6.55], [75.6, 4.4], [75.95, 2.2], [76.05, 0]], 3)],
    },
    { kind: 'block', poly: disc(23.05, 0, 2.45), z0: PROMENADE, z: PROMENADE + 2.6, colour: 'steel', receives: true },
    { kind: 'block', rect: [24.2, 28.5, -1.55, 1.55], z0: PROMENADE, z: PROMENADE + 3, colour: 'upper' },
    { kind: 'block', rect: [17.4, 18.65, 5.6, 6.25], z0: PROMENADE, z: PROMENADE + 3, colour: 'upper', mirror: true },
    // The boat deck: the after winches, the engineers' house with the after 4-inch gun, and the boats along it.
    {
      kind: 'deck', id: 'boat', surface: 'planking', z0: PROMENADE + 0.5, z: BOAT,
      half: [[30, 0], [30, 6.72], [50, 6.76], [70, 6.7], [75.05, 6.52], ...curve([[75.05, 6.52], [75.6, 4.4], [75.98, 2.2], [76.1, 0]], 3)],
    },
    ...winch(30.95, 3.1, BOAT, 5, 6, { mirror: true }),
    { kind: 'block', rect: [32.6, 43.05, -4.75, 4.75], z0: BOAT, z: HOUSE, colour: 'upper', receives: true },
    { kind: 'block', circle: [32.65, 2.68, 0.22], z0: HOUSE, z: HOUSE + 9, colour: 'upperLight', mirror: true },
    { kind: 'block', poly: disc(35.1, 0, 2.48), z0: HOUSE, z: HOUSE + 0.5, colour: 'steel', receives: true },
    ...gun4(35.1, 0, HOUSE, 180),
    { kind: 'block', rect: [35.2, 37.95, 3.45, 4.7], z0: HOUSE, z: HOUSE + 1.8, colour: 'upperLight', mirror: true },
    ...[-0.9, 0.95].map((y): Part => ({ kind: 'block', rect: [38.1, 39.6, y - 0.55, y + 0.55], z0: HOUSE, z: HOUSE + 4.6, colour: 'upper' })),
    { kind: 'block', poly: [[39.35, 2.1], [40.3, 2.45], [40.15, 2.9], [39.2, 2.55]], z0: HOUSE, z: HOUSE + 4, colour: 'upper', mirror: true },
    { kind: 'mast', x: 40.75, y: 0, legs: [], z: 130, platform: 0.3, platformZ: 96 },
    { kind: 'jib', from: [40.9, 1.3], to: [46.8, 1.7], z: 60, width: 0.3 },
    { kind: 'jib', from: [40.9, -1.3], to: [46.8, -1.7], z: 60, width: 0.3 },
    ...boat(33.2, 6.05, BOAT + 4, 30, 10.2, { mirror: true }),
    ...boat(40.2, 6.05, BOAT + 4, 30, 10.2, { mirror: true }),
    // The motor casing with its vents, the pom-poms at the boat deck's sides, and the funnel with the light guns' platforms.
    { kind: 'block', rect: [43, 45.85, -2.5, 2.5], z0: BOAT, z: 47.5, colour: 'upper' },
    vent(43.75, 1.35, 47.5, 0.42), vent(45.1, 1.35, 47.5, 0.3),
    { kind: 'block', half: [[45.8, 0], [45.8, 1.8], [50, 1.8], [50, 2.45], [54.2, 2.45], [54.2, 0]], z0: BOAT, z: 47.5, colour: 'upper' },
    { kind: 'block', rect: [46, 47.25, -1.65, 1.65], z0: 47.5, z: 49.4, colour: 'upperLight' },
    { kind: 'block', poly: disc(47.4, 4.95, 1.6), z0: BOAT, z: BOAT + 0.6, colour: 'steel', receives: true, wall: 3, mirror: true },
    ...multiple(47.4, 4.95, BOAT + 0.6, 0, 4, { lengthFt: 5, widthFt: 9, depthFt: 7, mirror: true }),
    { kind: 'block', poly: disc(50.85, 2.95, 1.05), z0: 47, z: 48.4, colour: 'steel', receives: true, wall: 3, mirror: true },
    ...multiple(50.85, 2.95, 48.4, 0, 4, { lengthFt: 3, widthFt: 4, depthFt: 4, mirror: true }),
    { kind: 'block', capsule: [47.9, 54.05, -1.72, 1.72], z0: BOAT, z: 50.4, colour: 'upper' },
    { kind: 'funnel', oval: [47.65, 53.3, -1.58, 1.58], z: 71, grating: true, blackTop: true },
    { kind: 'block', half: [[54.1, 0], [54.1, 1.02], ...curve([[55.4, 1.02], [56.1, 0.75], [56.4, 0]], 4)], z0: BOAT, z: 50.5, colour: 'steel', receives: true, wall: 3 },
    { kind: 'block', circle: [55.35, 0, 0.3], z0: 50.5, z: 56, colour: 'upperLight' },
    { kind: 'block', rect: [55.22, 55.48, -0.85, 0.85], z0: 56, z: 57, colour: 'upperLight' },
    // The two 4-inch guns amidships, and No. 3 hatch's trunk with its winches.
    { kind: 'block', poly: disc(58.25, 4.2, 2.35), z0: BOAT, z: BOAT + 0.5, colour: 'steel', receives: true, mirror: true },
    ...gun4(58.25, 4.2, BOAT, 0), ...gun4(58.25, -4.2, BOAT, 0),
    { kind: 'block', rect: [63.6, 67.4, -1.6, 1.6], z0: BOAT, z: BOAT + 3, colour: 'upper' },
    ...winch(66.4, 4.25, BOAT, 5, 6.4, { mirror: true }),
    // The captain's house, the navigating bridge over it with its two boats, and the wheelhouse.
    { kind: 'block', half: [[68.4, 0], [68.4, 4.6], [74.1, 4.6], ...curve([[74.1, 4.6], [74.6, 2.9], [74.88, 1.4], [74.95, 0]], 3)], z0: BOAT, z: BRIDGE - 0.8, colour: 'upper' },
    {
      kind: 'deck', id: 'bridge', surface: 'planking', z0: BRIDGE - 1, z: BRIDGE,
      half: [[65.8, 0], [65.8, 1.7], [66.35, 1.75], [66.8, 2.6], [66.8, 4.55], [73.4, 4.55], [73.4, 5.25], [72.9, 5.25], [72.9, 7.3], [74.05, 7.3], ...curve([[74.05, 7.3], [74.6, 5.4], [75, 3.4], [75.24, 1.7], [75.3, 0]], 3)],
    },
    ...boat(69.6, 5.95, BRIDGE - 1, 27, 9, { mirror: true }),
    { kind: 'block', circle: [66.8, 4.55, 0.24], z0: BOAT, z: BRIDGE + 14, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [66.85, 67.85, -1, 1], z0: BRIDGE, z: BRIDGE + 4, colour: 'upper' },
    { kind: 'block', rect: [69.1, 70, 3, 4.4], z0: BRIDGE, z: BRIDGE + 4, colour: 'upper', mirror: true },
    { kind: 'searchlight', x: 73.75, y: 6.2, r: 0.32, z: BRIDGE + 5, mirror: true },
    { kind: 'block', half: [[69.6, 0], [69.6, 1.72], [75.2, 1.72], [75.25, 0]], z0: BRIDGE, z: TOP - 0.6, colour: 'upper' },
    // The top of the wheelhouse and the platform abaft it: the director, the rangefinder and two searchlights.
    { kind: 'block', half: [[66.55, 0], [66.95, 1], [66.95, 4.5], [68.75, 4.5], [69.6, 1.72], [69.6, 0]], z0: TOP - 1, z: TOP, colour: 'steel', receives: true, wall: 3 },
    { kind: 'block', rect: [69.6, 75.2, -1.72, 1.72], z0: TOP - 0.8, z: TOP + 0.2, colour: 'steel', receives: true, wall: 3 },
    { kind: 'block', circle: [66.65, 0, 0.55], z0: BRIDGE, z: 67, colour: 'upper' },
    { kind: 'block', circle: [66.65, 0, 0.46], z0: 67, z: 69, colour: 'upperLight' },
    { kind: 'block', rect: [68, 68.85, -1.82, 1.82], z0: TOP, z: TOP + 4, colour: 'upper' },
    { kind: 'block', circle: [68.7, 0, 0.36], z0: TOP + 4, z: 67, colour: 'upper' },
    { kind: 'block', rect: [68.55, 68.85, -1.2, 1.2], z0: 66.6, z: 68, colour: 'upperLight' },
    { kind: 'searchlight', x: 67.9, y: 3.72, r: 0.42, z: TOP + 5.6, mirror: true },
    { kind: 'block', circle: [72.25, 0, 0.26], z0: TOP, z: TOP + 5, colour: 'upperLight' },
    { kind: 'block', circle: [70.85, 0, 0.2], z0: TOP, z: TOP + 8, colour: 'upperLight' },
    // The well before the bridge: No. 2 hatch, its winches, and a pair of 6-inch guns at her sides.
    { kind: 'block', rect: [76.15, 81.25, -1.68, 1.68], z0: SHELTER, z: SHELTER + 4, colour: 'upper' },
    vent(75.8, 4.6, SHELTER),
    ...winch(76.7, 2.85, SHELTER, 5.4, 6, { mirror: true }),
    ...gun6(79, -5.5, SHELTER, -14), ...gun6(79, 5.5, SHELTER, 14),
    // The forecastle: the winches about the mast house, No. 1 hatch between two 6-inch guns, the breakwater and the windlass.
    ...winch(82.6, 1.75, FORECASTLE, 5, 7, { mirror: true }),
    ...winch(85.6, 1.75, FORECASTLE, 5, 7, { mirror: true }),
    { kind: 'block', half: [[83.8, 0], [83.8, 1.85], [84.95, 1.85], [85.5, 1], [85.5, 0]], z0: FORECASTLE, z: FORECASTLE + 7.6, colour: 'upper' },
    { kind: 'mast', x: 84.55, y: 0, legs: [], z: 124, platform: 0.4, platformZ: 92 },
    { kind: 'jib', from: [84.1, 1.4], to: [77.2, 1.7], z: 44, width: 0.26 },
    { kind: 'jib', from: [84.1, -1.4], to: [77.2, -1.7], z: 44, width: 0.26 },
    { kind: 'block', rect: [86.5, 89.7, -1.28, 1.28], z0: FORECASTLE, z: FORECASTLE + 3.4, colour: 'upper' },
    ...gun6(86.65, -4.85, FORECASTLE, 0), ...gun6(86.65, 4.85, FORECASTLE, 0),
    { kind: 'block', poly: [[89.05, 3.62], [89.25, 3.62], [89.95, 1.3], [89.72, 1.3]], z0: FORECASTLE, z: FORECASTLE + 3.6, colour: 'upper', mirror: true },
    { kind: 'block', rect: [89.8, 90.45, -1.22, 0.5], z0: FORECASTLE, z: FORECASTLE + 4, colour: 'upper' },
    { kind: 'block', half: [[91, 0], [91, 0.3], [91.7, 0.95], [93, 0.95], [93.2, 0.5], [93.2, 0]], z0: FORECASTLE, z: FORECASTLE + 4, colour: 'upper' },
    { kind: 'block', rect: [92.5, 92.95, 0.95, 1.42], z0: FORECASTLE, z: FORECASTLE + 4, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [93.95, 94.8, -0.45, 0.45], z0: FORECASTLE, z: FORECASTLE + 2.4, colour: 'upper' },
    { kind: 'chain', on: 'forecastle', points: [[93.1, 0.62], [96.4, 1.25]] },
    { kind: 'chain', on: 'forecastle', points: [[93.1, -0.62], [96.4, -1.25]] },
  ],
}
