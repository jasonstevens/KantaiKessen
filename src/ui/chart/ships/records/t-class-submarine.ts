import type { Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { deckGun, hatch, lightGun, periscope } from './submarineParts.ts'

/**
 * The British T class submarine, from the as-fitted sheets of HM Submarines Turpin and Thermopylae (Chatham Dockyard,
 * 3 November 1944; `art/plans/README.md`): "Plan of Outer Hull, Superstructure and Bridge" (M.C.D. 10987) and the
 * starboard profile (M.C.D. 10985), both at a quarter of an inch to the foot. The sheet draws her outer hull, the
 * casing on it and the bridge over that as three plans one above another on the same stations; her hull is the first,
 * followed column by column, and the casing, the gun platform, the bridge, the Oerlikon's bandstand and the hatches are
 * read off the others over a grid of hundredths of her length. The profile has no waterline: hers is set 14 feet above
 * the keel, her surface draught, and heights are read from there. She is as the class was completed from 1944. The
 * forward hydroplanes, which folded, the stern planes' guards and the small gratings are left out.
 */
const FT = 273.5
const AFT = 5.6
const MID = 7.4
const GUN = 10
const BRIDGE = 12.8

/** The casing's edge abaft the bridge and round it, the same on both sides, then its two sides forward: to port it swells over the torpedo hatch's gear and again over the anchor. */
const MIDDLE: Point[] = [
  [17.4, 0.6], [25.8, 1.3], [27.3, 2.62], [30, 2.36], [34, 1.94], [36.5, 1.6], [38.5, 1.46], [42.6, 1.46], [43.1, 1.68], [48, 1.7], [54, 1.55], [60, 1.2], [64.5, 0.98],
]
const STEM: Point[] = [[95.8, 1.14], [96.3, 0.9], [98, 0.42], [99.9, 0]]
const STARBOARD: Point[] = [...MIDDLE, [68, 0.95], [72, 0.98], [80, 1.02], [87, 1.1], [92.5, 1.14], ...STEM]
const PORT: Point[] = [...MIDDLE, [66, 0.95], [72.8, 1.44], [74.6, 1.48], [75.2, 1.4], [76.3, 1.02], [80, 1.02], [87, 1.1], [88.3, 1.48], [90.4, 1.48], [92.8, 1.14], ...STEM]

export const tClassSubmarine: ShipRecord = {
  name: 'T class submarine',
  asOf: 'Turpin as completed, November 1944',
  planLengthFt: FT,
  hull: [
    [0, 0.42], [0.4, 0.5], [1.5, 0.8], [3, 1.08], [5, 1.3], [6.5, 1.46], [8, 1.62], [10, 1.84], [12, 2.05], [15, 2.31], [18, 2.53], [21, 2.75], [25, 3.18], [30, 3.8], [35, 4.36],
    [40, 4.67], [45, 4.79], [50, 4.81], [55, 4.76], [60, 4.62], [65, 4.38], [70, 4.02], [75, 3.58], [78, 3.26], [81, 2.9], [84, 2.48], [88, 1.94], [90, 1.68], [92, 1.38], [94, 1.07], [95, 0.9], [96, 0.7],
    [97, 0.51], [98, 0.34], [99, 0.17], [100, 0],
  ],
  hullZ: 3,
  parts: [
    // The casing: narrow aft over the stern tube, wide over the pair of tubes abaft the bridge, then forward to her stem.
    { kind: 'deck', id: 'casingAft', surface: 'steel', z0: 2.5, z: AFT, half: [[2.25, 0], [2.32, 0.22], [2.55, 0.42], [2.95, 0.58], [3.5, 0.66], [17.4, 0.67], [25.8, 1.32], [25.8, 0]] },
    { kind: 'deck', id: 'casing', surface: 'steel', z0: 2.5, z: MID, poly: [...STARBOARD, ...PORT.map(([x, y]): Point => [x, -y]).reverse()] },
    // The hinged gratings along her, a little proud.
    { kind: 'block', rect: [11.3, 20.8, -0.4, 0.4], z0: AFT, z: AFT + 0.5, colour: 'deck' },
    { kind: 'block', rect: [27.9, 33, -0.25, 0.25], z0: MID, z: MID + 0.5, colour: 'deck' },
    { kind: 'block', half: [[33, 0], [33, 0.75], [34.6, 1.02], [38.4, 0.75], [38.4, 0]], z0: MID, z: MID + 0.5, colour: 'deck' },
    { kind: 'block', half: [[38.4, 0], [38.4, 0.75], [42.8, 0.45], [42.8, 0]], z0: MID, z: MID + 0.4, colour: 'deck' },
    { kind: 'block', rect: [66.4, 75.1, -0.5, 0.5], z0: MID, z: MID + 0.5, colour: 'deck' },
    { kind: 'block', rect: [81, 86, -0.9, 0.9], z0: MID, z: MID + 0.4, colour: 'deck' },
    ...hatch(80.2, 0, 0.55, MID + 0.2),
    ...hatch(3, 0, 0.42, AFT),
    { kind: 'block', circle: [81.65, 0, 0.32], z0: MID, z: MID + 1.6, colour: 'upperLight' },
    { kind: 'block', circle: [33.05, 0.82, 0.36], z0: MID, z: MID + 2.6, colour: 'upper' },
    { kind: 'block', circle: [27.2, 0, 0.27], z0: MID, z: MID + 4, colour: 'upperLight' },
    { kind: 'block', circle: [88.9, -1, 0.32], z0: MID, z: MID + 0.8, colour: 'upperLight' },
    ...[77.4, 78, 78.65].map((x) => ({ kind: 'block' as const, circle: [x, 0, 0.13] as [number, number, number], z0: MID, z: MID + 1.2, colour: 'upperLight' as const })),
    // The 4-inch gun on its platform before the bridge, screened at its sides.
    {
      kind: 'block', id: 'gunPlatform', z0: MID, z: GUN, colour: 'steel', receives: true, wall: 2.6,
      half: curve([[51.6, 0], [51.65, 0.9], [52, 1.22], [53, 1.27], [56.4, 1.22], [57.6, 1.02], [58.3, 0.6], [58.55, 0]]),
    },
    ...deckGun({ x: 57.1, z: GUN, dir: 0, barrelFt: 11, planLengthFt: FT }),
    // The gun's crew's hatches abaft it.
    { kind: 'block', circle: [52.65, -0.44, 0.38], z0: GUN, z: GUN + 0.8, colour: 'upperLight' },
    { kind: 'block', circle: [52.65, 0.44, 0.38], z0: GUN, z: GUN + 0.8, colour: 'upperLight' },
    // The bridge: its floor, screened round, wider forward and tapering aft to the Oerlikon's bandstand.
    {
      kind: 'block', id: 'bridge', z0: MID, z: BRIDGE, colour: 'upper', receives: true, wall: 3.6,
      half: curve([[44.4, 0], [44.45, 0.5], [45.5, 0.68], [47, 1], [48.5, 1.33], [49.8, 1.55], [50.8, 1.5], [51.6, 1.2], [52.15, 0.6], [52.3, 0]]),
    },
    { kind: 'block', half: curve([[47.5, 0], [47.55, 0.4], [48, 0.65], [48.7, 0.6], [49, 0.42], [49.7, 0.3], [49.95, 0]]), z0: BRIDGE, z: BRIDGE + 2.2, colour: 'steel' },
    { kind: 'block', circle: [48.4, 0, 0.36], z0: BRIDGE + 2.2, z: BRIDGE + 2.8, colour: 'upperLight' },
    { kind: 'block', half: curve([[46.4, 0], [46.7, 0.2], [47.1, 0.27], [47.4, 0]]), z0: BRIDGE, z: 22.5, colour: 'upperLight' },
    { kind: 'block', half: curve([[49.1, 0], [49.3, 0.22], [49.7, 0.25], [49.95, 0]]), z0: BRIDGE, z: 22.5, colour: 'upperLight' },
    { kind: 'block', rect: [45.6, 46.1, -0.3, 0.3], z0: BRIDGE, z: BRIDGE + 1.5, colour: 'upperLight' },
    { kind: 'block', circle: [51.55, 0, 0.22], z0: BRIDGE, z: BRIDGE + 4, colour: 'upperLight' },
    periscope(46.95, 27),
    periscope(49.6, 27),
    periscope(50.65, 24.5),
    periscope(45.75, 21),
    { kind: 'tub', x: 44.05, y: 0, r: 1.18, z0: 11.4, z: 14.6 },
    lightGun(44.05, 0, 11.6, 180, FT),
  ],
}
