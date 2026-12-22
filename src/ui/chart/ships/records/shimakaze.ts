import type { OffPlan, Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { coveredBoat, fittings, LINOLEUM } from './fittings.ts'

const FT = 423.3

/** The gear that works her anchors, which her plan leaves out. */
const ANCHORS: OffPlan = {
  plan: 'added',
  what: 'its anchor gear',
  source: "the Kagero class's plan by the same department (`kagero-ndl-1945.png`), whose forecastle has the capstan and the cables here; hers doesn't draw them",
}
const BRIDGE: OffPlan = {
  plan: 'added',
  source: "the profile on her own sheet, which gives its height and its length; the sheet has no plan of the bridge's upper levels, so its breadth follows the Kagero class's plan (`kagero-ndl-1945.png`)",
}

/** One of her quintuple tubes: the bank trained aft under its shield, from the muzzles at x. */
const quintuple = (x: number): Part[] => [
  ...fittings(FT).tubes(x, x + 6.7, 9.8, 5, 180, { boreIn: 24 }),
  { kind: 'block', half: [[x + 0.75, 0], [x + 0.75, 1.25], [x + 1.3, 1.65], ...curve([[x + 1.95, 1.95], [x + 2.3, 2.02], [x + 2.7, 2.03]]), [x + 4.1, 2.03], ...curve([[x + 4.3, 2], [x + 4.55, 1.8], [x + 4.6, 1.5]]), [x + 4.6, 0]], z0: 11.4, z: 18.4, colour: 'upper' },
]

/** Her twin 12.7 cm house trained ahead: its tapered back at x, its square front 4.55 on. */
const HOUSE: Point[] = [[0, 0], [0, 0.95], [0.12, 1.15], [1.75, 1.76], [4.1, 1.8], ...curve([[4.1, 1.8], [4.42, 1.66], [4.55, 1.32]]), [4.55, 0]]
const turret = (x: number, dir: 0 | 180, deck: number): Part => {
  const half = HOUSE.map(([a, h]): Point => [dir === 0 ? x + a : x - a, h])
  const s = dir === 0 ? 1 : -1
  return { kind: 'turret', dir, half: dir === 0 ? half : half.reverse(), barbette: [x + s * 2.5, 1.45], barrels: [-0.4, 0.4], muzzle: x + s * 6.85, z0: deck, barbetteZ: deck + 1.6, z: deck + 9, barrelZ: deck + 6, barrelWidth: 0.2 }
}

/** The rails that bring the spare torpedoes along her side, the same to starboard from abreast of the after tubes. */
const rails = (points: Point[]): Part[] => points.slice(1).map((to, i): Part => ({ kind: 'line', on: 'linoleumAft', points: [points[i]!, to] }))

/**
 * Shimakaze, from the Navy Technical Department's general arrangement of ship No. 125 at 1/200 (`art/plans/README.md`):
 * three twin 12.7 cm, and the three quintuple torpedo tubes that no other destroyer had. The sheet draws the forecastle
 * deck and what stands above the upper deck in a row of their own, which is laid over the upper deck at the same
 * stations for the plan her picture is traced from. The hull is that plan's outline by `scripts/tracePlan.ts`, evened
 * between her two sides; what stands on her is read off the plan over a grid of hundredths of her length, as simple
 * shapes, and its height off the inboard profile on the same sheet.
 */
export const shimakaze: ShipRecord = {
  name: 'Shimakaze',
  asOf: 'as designed, with two triple 25 mm',
  planLengthFt: FT,
  hull: [[0, 0], [0.04, 0.42], [0.2, 0.74], [0.5, 1.03], [1, 1.33], [1.6, 1.62], [2.3, 1.92], [3.2, 2.21], [4, 2.44], [5, 2.7], [6, 2.9], [8, 3.2], [10, 3.45], [13, 3.72], [17, 3.99], [20, 4.1], [24, 4.21], [28, 4.27], [32, 4.31], [38, 4.33], [44, 4.33], [50, 4.31], [56, 4.26], [62, 4.12], [66, 4.0], [70, 3.9], [75, 3.8], [80, 3.6], [84, 3.33], [88, 2.95], [91, 2.63], [93, 2.36], [95, 2.05], [96.5, 1.75], [97.5, 1.49], [98.4, 1.22], [99, 0.98], [99.5, 0.72], [99.8, 0.46], [99.95, 0.21], [100, 0]],
  hullZ: 9.4,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 9.4, z: 9.8, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'linoleumAft', surface: 'linoleum', z0: 9.8, z: 9.9, hull: { from: 10.5, to: 66, inset: 0.4 }, offPlan: LINOLEUM },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 9.8, z: 17.2, hull: { from: 67.25, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'linoleumFore', surface: 'linoleum', z0: 17.2, z: 17.3, hull: { from: 67.6, to: 86, inset: 0.4 }, offPlan: LINOLEUM },

    // Aft: the depth charge loading rack and thrower, No. 3 mount, and No. 2 over the after house with the mainmast.
    { kind: 'block', rect: [8.15, 8.95, -1.25, 1.42], z0: 9.8, z: 12.8, colour: 'upper' },
    { kind: 'block', rect: [9.1, 9.4, -0.35, 0.4], z0: 9.8, z: 12.6, colour: 'upperLight' },
    turret(19.95, 180, 9.8),
    { kind: 'block', half: [[20.55, 0], [20.55, 0.98], [21.6, 1.7], ...curve([[21.6, 1.7], [22.2, 2], [22.9, 2.12]]), [26.9, 2.12], ...curve([[26.9, 2.12], [28.05, 1.65], [28.6, 0.95], [28.72, 0]])], z0: 9.8, z: 17, colour: 'steel', receives: true },
    turret(26.25, 180, 17),
    { kind: 'block', rect: [27.4, 28.35, -0.6, 0.6], z0: 17, z: 24, colour: 'upper', receives: true },
    { kind: 'mast', x: 27.75, y: 0, legs: [[27.4, 0.5], [27.4, -0.5], [28.6, 0]], z: 49, platform: 0.25, platformZ: 45.6 },

    // The three quintuple tubes, the searchlight's stand and the direction finder between the after two.
    ...rails([[15.6, -2.35], [20.6, -3.3], [57, -3.3]]),
    ...rails([[15.6, -1.75], [20.8, -2.65], [57, -2.65]]),
    ...rails([[25, 3.35], [57, 3.35]]),
    ...rails([[25, 2.75], [57, 2.75]]),
    ...quintuple(29.65),
    { kind: 'block', rect: [36.7, 38.3, -0.75, 0.75], z0: 9.8, z: 17, colour: 'upper', receives: true },
    { kind: 'block', half: [...curve([[35.95, 0], [36.2, 0.72], [36.95, 1.2]]), [38, 1.2], ...curve([[38, 1.2], [38.25, 1.05], [38.35, 0.75]]), [38.35, 0]], z0: 23, z: 23.8, colour: 'steel', receives: true },
    { kind: 'searchlight', x: 36.9, y: 0, r: 0.6, z: 30.8 },
    { kind: 'block', circle: [38.2, 0, 0.34], z0: 23.8, z: 34, colour: 'upperLight' },
    ...quintuple(39.25),

    // The bandstand abreast the after funnel: a triple 25 mm each side, the 2 m rangefinder between them.
    { kind: 'block', rect: [46, 48.4, -0.95, 0.95], z0: 9.8, z: 20.4, colour: 'upper' },
    { kind: 'block', circle: [47.2, 2.4, 0.5], z0: 9.8, z: 20.4, colour: 'upper', mirror: true },
    { kind: 'block', half: [[45.82, 0], [45.82, 2.35], ...curve([[45.82, 2.35], [46.2, 3.35], [47.2, 3.76], [48.2, 3.35], [48.6, 2.35]]), [48.6, 1.85], [50.1, 1.1], [50.6, 0.7], [50.6, 0]], z0: 20.4, z: 21, colour: 'steel', receives: true },
    { kind: 'tub', x: 47.2, y: 2.4, r: 1.36, z0: 21, z: 24 },
    { kind: 'tub', x: 47.2, y: -2.4, r: 1.36, z0: 21, z: 24 },
    { kind: 'mount', rect: [46.8, 47.6, 2.05, 2.75], dir: 0, barrels: [[47.5, 2.18], [47.5, 2.4], [47.5, 2.62]], length: 1.15, z: 28.8, mirror: true },
    { kind: 'block', capsule: [46.95, 47.3, -0.8, 0.8], z0: 21, z: 26.4, colour: 'upperLight' },
    { kind: 'block', half: [[48.2, 0], [48.2, 0.95], [50, 0.95], ...curve([[50, 0.95], [50.9, 1.25], [51.8, 1.72]]), [53.4, 1.75], [53.4, 0]], z0: 9.8, z: 11, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [48.35, 50.7, -0.82, 0.82], z: 33.4, grating: true },
    ...quintuple(51.9),

    // The fore funnel, its uptakes and air intakes, and the two motor boats.
    { kind: 'block', half: [[56.3, 0], [56.3, 1.72], [58.2, 1.72], [59.2, 1.3], [65, 1.1], [65, 0]], z0: 9.8, z: 11, colour: 'upper', receives: true },
    { kind: 'block', half: [...curve([[58.6, 0], [58.85, 0.9], [59.35, 1.35], [60, 1.55]]), ...curve([[60, 1.55], [60.8, 1.35], [61.3, 1.08]]), [63.2, 1.02], [64.3, 0.9], [64.3, 0]], z0: 11, z: 20, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [59.6, 62.9, -0.95, 0.95], z: 38, grating: true },
    coveredBoat(58.55, 64.15, -3.1, 1.6, 11.4, 16),
    coveredBoat(57.85, 64.75, 3.25, 1.85, 11.4, 17),

    // The bridge: the galley under its after end, the house, the levels above it and the director on top.
    { kind: 'block', half: [[64.85, 0], [64.85, 1.75], [65.15, 2.08], [68.2, 2.08], [68.9, 1.65], [68.9, 0]], z0: 9.8, z: 17.2, colour: 'steel', receives: true },
    { kind: 'block', half: [[68.1, 0], ...curve([[68.1, 0.5], [68.25, 1.15], [68.9, 1.65]]), [72.9, 1.72], ...curve([[72.9, 1.72], [73.4, 1.55], [73.6, 1.1]]), [73.6, 0]], z0: 17.2, z: 23.8, colour: 'upper', receives: true },
    { kind: 'block', half: [[68.1, 0], [68.1, 1.1], [69.4, 1.6], [72.9, 1.72], ...curve([[72.9, 1.72], [73.25, 1.5], [73.4, 1]]), [73.4, 0]], z0: 23.8, z: 30.4, colour: 'upper', receives: true, offPlan: BRIDGE },
    { kind: 'block', half: [[68.1, 0], [68.1, 1], [69.8, 1.55], [71.9, 1.66], ...curve([[71.9, 1.66], [72.55, 1.4], [72.8, 0.8], [72.85, 0]])], z0: 30.4, z: 36.6, colour: 'upperLight', receives: true, offPlan: BRIDGE },
    { kind: 'block', half: [[68.1, 0], [68.1, 0.85], [69.5, 0.95], [70.1, 0.55], [70.1, 0]], z0: 36.6, z: 43.2, colour: 'upper', receives: true, offPlan: BRIDGE },
    { kind: 'block', capsule: [68.45, 68.95, -1.1, 1.1], z0: 43.2, z: 45.8, colour: 'upperLight', offPlan: BRIDGE },
    { kind: 'mast', x: 65.4, y: 0, legs: [[64.7, 1], [64.7, -1], [67.4, 0]], z: 71, platform: 0.3, platformZ: 57 },
    coveredBoat(67, 72.2, 3.05, 1.55, 18.4, 22.4, { mirror: true }),

    // The forecastle: No. 1 mount, the capstan and cables.
    turret(78.35, 0, 17.4),
    { kind: 'block', circle: [91, 0, 0.42], z0: 17.2, z: 20, colour: 'upper', offPlan: ANCHORS },
    { kind: 'chain', on: 'forecastle', points: [[91.3, 0.3], [96.6, 0.75]], offPlan: ANCHORS },
    { kind: 'chain', on: 'forecastle', points: [[91.3, -0.3], [96.6, -0.75]], offPlan: ANCHORS },
  ],
}
