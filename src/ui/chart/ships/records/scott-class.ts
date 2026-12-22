import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The Scott class destroyer leader, from "Profile, upper and forecastle decks (as fitted)" of HMS Stuart (National
 * Archives of Australia, MP551/1, 130/1, public domain, from the Internet Archive's copy; `art/plans/README.md`): her
 * upper deck, and laid over it by the guns' supports, her ends and the side view, the forecastle deck, No. 2 gun's
 * platform with the lower bridge, the upper bridge and the after gun platform; and her profile, floated at 12 feet, for
 * the heights. She stands as inked, with five 4.7-inch, the 3-inch and both sets of triple tubes; the 2-pounders aren't
 * placed on the sheet and are left out, as are ladders, davits, shell racks and rails.
 */
const FT = 332.5
const { bitts, boat, float, light, openMount, shielded, tubes, winch } = fittings(FT)

const UPPER = 8.6
const FORECASTLE = 16
const PLATFORM = 24
const CABIN = 31.5
const BRIDGE = 33
const AFTER = 16
const HIGH = 16.6
const MIDSHIPS = 14.4
const GUN = { front: 5.4, back: 2.6, half: 4, muzzle: 15.5, heightFt: 7.6 }

const round = (x: number, y: number, z: number, r = 0.27, high = 2.6): Part => ({ kind: 'block', circle: [x, y, r], z0: z, z: z + high, colour: 'upperLight' })
const box = (rect: [number, number, number, number], z0: number, z: number, colour: 'deck' | 'steel' | 'upper' = 'upper', mirror = false): Part => ({ kind: 'block', rect, z0, z, colour, mirror })
const disc = (x: number, y: number, r: number): Point[] => Array.from({ length: 60 }, (_, i): Point => [x + r * Math.cos(i * Math.PI / 30), y + r * Math.sin(i * Math.PI / 30)])

export const scottClass: ShipRecord = {
  name: 'Scott class',
  asOf: 'Stuart as fitted',
  planLengthFt: FT,
  hull: [
    ...curve([[0, 0], [0.08, 0.55], [0.4, 1.15], [1, 1.8], [2, 2.5], [3.2, 3.02], [5, 3.45], [8, 3.8], [12, 4.02], [17, 4.18], [25, 4.3], [35, 4.38], [48, 4.43], [58, 4.4], [66.4, 4.3]], 4),
    ...curve([[66.4, 4.3], [67, 4.42], [67.6, 4.62], [68.3, 4.7], [71, 4.7], [75, 4.62], [79, 4.46], [83, 4.22], [86.5, 3.9], [89.5, 3.5], [92.2, 2.98], [94.6, 2.34], [96.6, 1.68], [98.2, 1.02], [99.4, 0.4], [100, 0]], 4).slice(1),
  ],
  hullZ: UPPER - 1,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 7, z: UPPER, hull: { from: 0, to: 68, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 7, z: FORECASTLE, hull: { from: 67.9, to: 87.7, inset: 0.1 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 7, z: FORECASTLE + 2, hull: { from: 87.6, to: 99.9, inset: 0.1 } },
    // The quarterdeck: propeller guards, depth charge chutes, the capstan, hatches and No. 5 gun.
    { kind: 'block', poly: [[3.4, 3], [4, 3.7], [4.6, 3.9], [5.1, 3.85], [6.7, 3.45], [6.7, 3.1]], z0: 4.6, z: 6.6, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', poly: [[0.6, 1.25], [1, 0.95], [1.45, 1.45], [1, 1.75]], z0: UPPER, z: UPPER + 2.4, colour: 'upper', mirror: true },
    { kind: 'block', poly: [[1.4, 1.95], [2.1, 1.65], [2.35, 2.05], [1.7, 2.35]], z0: UPPER, z: UPPER + 2.4, colour: 'upper', mirror: true },
    ...bitts(6.1, 3, UPPER, { lengthFt: 4, mirror: true }),
    box([1.1, 2.7, -0.55, 0.55], UPPER, UPPER + 2, 'steel'),
    box([3.2, 5, -0.4, 0.35], UPPER, UPPER + 2.4),
    round(5.65, -1.35, UPPER, 0.44), round(6.65, 0, UPPER, 0.4, 2.4), round(3.25, -1.5, UPPER, 0.18), round(7, 2.2, UPPER, 0.2), round(7, -2.2, UPPER, 0.2),
    shielded(10.4, UPPER, 180, GUN),
    ...bitts(12.3, 3.55, UPPER, { lengthFt: 4, mirror: true }),
    // The after house and No. 4 gun's platform on it, its blast screen running aft.
    { kind: 'block', half: [[13.2, 0], [13.2, 1.1], [15.2, 2.15], [16.2, 2.35], [20.7, 2.15], [20.7, 0]], z0: UPPER, z: AFTER - 0.8, colour: 'upper' },
    { kind: 'block', half: [[10.5, 0], [10.5, 0.85], [15.2, 2.65], [15.2, 0]], z0: AFTER - 0.8, z: AFTER - 0.2, colour: 'steel', receives: true },
    {
      kind: 'deck', id: 'gun4', surface: 'steel', z0: AFTER - 1, z: AFTER,
      half: [[14, 0], ...curve([[14, 1.3], [14.4, 1.95], [15.2, 2.62], [16.1, 2.98], [16.9, 3.02], [17.8, 2.78], [18.5, 2.32], [18.9, 2]], 4), [20.2, 2], [20.2, 0]],
    },
    shielded(16.6, AFTER, 180, GUN),
    ...[-0.95, 0.85].map((y): Part => box([19.65, 20.05, y - 0.2, y + 0.2], AFTER, AFTER + 2.6)),
    round(19.7, 0, AFTER, 0.34, 3.4),
    round(14.75, -1.95, UPPER, 0.24), round(14.75, 1.95, UPPER, 0.24), round(16.9, 2.7, UPPER, 0.22), round(16.9, -2.7, UPPER, 0.22), round(19.6, 2.65, UPPER, 0.24), round(18.6, -2.75, UPPER, 0.24),
    { kind: 'mast', x: 20.6, y: 0, legs: [], z: 57, platform: 0.18, platformZ: 40 },
    // The depth charge throwers in their recesses in the bulwark, with their charges.
    ...[-3.42, 3.42].flatMap((y): Part[] => [box([21.35, 23.3, y - 0.55, y + 0.55], UPPER, UPPER + 0.7, 'steel'), { kind: 'block', circle: [22.1, y, 0.24], z0: UPPER, z: UPPER + 4, colour: 'upperLight' }, box([22.55, 23.1, y - 0.42, y + 0.42], UPPER, UPPER + 2.6)]),
    round(22.8, -3.95, UPPER, 0.2), round(23.8, -3.9, UPPER, 0.22), round(23.8, 3.7, UPPER, 0.22),
    // The two sets of triple tubes, with the after lobby and the searchlight's tower between them.
    box([21, 22.4, -0.95, 0.95], UPPER, UPPER + 6.4),
    ...tubes(22.7, 29.1, UPPER + 1, 3, 180, { pivot: 25.55 }),
    ...tubes(31.8, 38.2, UPPER + 1, 3, 0, { pivot: 34.3 }),
    { kind: 'block', half: curve([[29, 0], [29.05, 0.5], [29.35, 0.85], [29.85, 0.98], [30.35, 0.85], [30.65, 0.5], [30.7, 0]]), z0: UPPER, z: 21, colour: 'steel', receives: true, wall: 3 },
    { kind: 'searchlight', x: 29.85, y: 0, r: 0.52, z: 27 },
    ...[-1.1, 1.1].map((y): Part => box([28.3, 28.9, y - 0.22, y + 0.22], UPPER, UPPER + 3)),
    round(26.4, -1.7, UPPER, 0.32, 3.4), round(26.4, 1.7, UPPER, 0.32, 3.4), round(28.2, 1.7, UPPER, 0.32, 3.4),
    { kind: 'block', circle: [30.35, -3.72, 0.36], z0: UPPER, z: UPPER + 1, colour: 'steel' },
    { kind: 'jib', from: [30.35, -3.72], to: [31.6, -3.35], z: UPPER + 9, width: 0.2 },
    { kind: 'block', circle: [28.75, 3.5, 0.34], z0: UPPER, z: UPPER + 1, colour: 'steel' },
    { kind: 'jib', from: [28.75, 3.5], to: [27.6, 3.2], z: UPPER + 9, width: 0.2 },
    // The engine room's skylights, and the 3-inch high-angle gun on its round bandstand.
    ...[[36.6, -0.7], [36.6, 0.7]].map(([x, y]): Part => box([x! - 0.45, x! + 0.45, y! - 0.4, y! + 0.4], UPPER, UPPER + 2.2)),
    { kind: 'block', poly: disc(39.45, 0, 1.3), z0: UPPER, z: HIGH - 1, colour: 'upper' },
    { kind: 'block', poly: disc(39.45, 0, 2.03), z0: HIGH - 1.2, z: HIGH, colour: 'steel', receives: true, wall: 3 },
    ...openMount(39.45, 0, HIGH, 180, { calibreIn: 3, barrelFt: 9.2, baseFt: 2.4 }),
    ...[[37.9, -0.75], [37.9, 0.75], [40.95, -0.75], [40.95, 0.75]].map(([x, y]): Part => box([x! - 0.16, x! + 0.16, y! - 0.34, y! + 0.34], HIGH, HIGH + 2.6)),
    // The after steering position's house, the vents either side of it, and the boats.
    ...[-0.85, 0.85].map((y): Part => ({ kind: 'block', circle: [43.4, y, 0.38], z0: UPPER, z: UPPER + 8, colour: 'upperLight' })),
    { kind: 'block', half: [[43.85, 0], [43.85, 1.38], [45.8, 1.38], [46.05, 0.95], [46.1, 0]], z0: UPPER, z: 18, colour: 'upper', receives: true, wall: 2.4 },
    round(44.8, 0, 18, 0.32, 3.4),
    box([41.6, 42.8, -0.95, 0.95], UPPER, UPPER + 3),
    ...winch(47.2, 0, UPPER, 5, 4.5),
    ...boat(46.1, -3.55, UPPER + 6, 27, 6.4, { aft: false }),
    ...boat(43.4, 3.55, UPPER + 6, 25, 6),
    ...boat(48.7, 3.55, UPPER + 6, 16, 5.4),
    ...bitts(40, 3.95, UPPER, { lengthFt: 3.6, mirror: true }),
    // The two funnels on their casings, the after one raked, with the ventilators and the floats between them.
    { kind: 'block', half: [[47.9, 0], [47.9, 1.32], [51.6, 1.32], [52.4, 0.9], [52.4, 0]], z0: UPPER, z: UPPER + 4, colour: 'upper' },
    { kind: 'funnel', circle: [49.75, 0, 1.28], z: 38, grating: true },
    box([51.05, 52.5, -0.16, 0.16], UPPER + 4, UPPER + 8),
    { kind: 'block', half: curve([[52.6, 0], [52.65, 0.65], [52.95, 0.92], [53.6, 0.92], [53.95, 0.65], [54, 0]]), z0: UPPER, z: UPPER + 5, colour: 'upper' },
    ...float(53.3, 0, UPPER + 5, 5, 3.4),
    ...float(54.5, 0, UPPER + 2, 9, 1.9, { across: true }),
    box([50.5, 53.8, -3.1, -2.4], UPPER, UPPER + 2, 'deck'),
    box([61.3, 65.4, 2.95, 3.55], UPPER, UPPER + 2, 'deck'),
    // No. 3 gun on its platform between the funnels.
    { kind: 'block', half: [[55.3, 0], [55.3, 1.2], [60.6, 1.2], [60.6, 0]], z0: UPPER, z: MIDSHIPS - 1, colour: 'upper' },
    { kind: 'block', half: [[54.9, 0], [54.9, 1.62], [56.1, 2.98], [59.6, 2.98], [60.8, 1.42], [60.9, 0]], z0: MIDSHIPS - 1, z: MIDSHIPS, colour: 'steel', receives: true, wall: 2 },
    shielded(57.9, MIDSHIPS, 180, GUN),
    ...[-1.72, 1.6].map((y): Part => ({ kind: 'block', circle: [57.7, y, 0.32], z0: MIDSHIPS, z: MIDSHIPS + 2.6, colour: 'upperLight' })),
    { kind: 'block', half: [[61.7, 0], [61.7, 1.3], [65, 1.35], [66.2, 1.2], [66.2, 0]], z0: UPPER, z: UPPER + 4, colour: 'upper' },
    { kind: 'funnel', circle: [63.8, 0, 1.28], z: 38, grating: true },
    ...float(64.4, 1.75, UPPER + 2, 9, 1.8, { mirror: true }),
    round(62.1, 0, UPPER + 4, 0.24, 6), round(66.6, 1, UPPER + 2, 0.26, 7), round(62.6, -3.75, UPPER, 0.22), round(62.6, 3.75, UPPER, 0.22), round(63.4, -3.75, UPPER, 0.2), round(63.4, 3.75, UPPER, 0.2),
    { kind: 'mast', x: 66.9, y: 0, legs: [[68.2, -3], [68.2, 3]], z: 98, platform: 0.3, platformZ: 62 },
    // The bridge: the house on the forecastle deck, the lower bridge with its wings and No. 2 gun's platform, the captain's cabin and the upper bridge.
    { kind: 'block', half: [[68.8, 0], [68.8, 1.95], [73.7, 1.95], [73.7, 2.6], [78.6, 2.6], [81.6, 1.02], [81.6, 0]], z0: FORECASTLE, z: PLATFORM - 0.8, colour: 'upper' },
    {
      kind: 'block', z0: PLATFORM - 1, z: PLATFORM, colour: 'steel', receives: true, wall: 3.2,
      half: [
        [68.6, 0], [68.95, 1.8], [68.95, 4.05], ...curve([[68.95, 4.05], [69.05, 4.4], [69.35, 4.58], [70.75, 4.58]], 4), [74.05, 2.36], [75.3, 2.55], ...curve([[75.3, 2.55], [76.6, 2.84], [77.8, 2.98], [78.7, 2.86], [79.45, 2.5]], 4), [79.45, 0],
      ],
    },
    { kind: 'block', half: [[79.4, 0], [79.4, 2.5], [84.1, 0.95], [84.1, 0]], z0: PLATFORM - 1, z: PLATFORM - 0.4, colour: 'steel', receives: true },
    ...[-1.55, 1.55].map((y): Part => box([74.25, 75.15, y - 0.38, y + 0.38], PLATFORM, PLATFORM + 3.4)),
    ...[-0.55, 0.6].map((y): Part => box([74.2, 74.5, y - 0.25, y + 0.25], PLATFORM, PLATFORM + 3)),
    shielded(77.85, PLATFORM, 0, GUN),
    ...[-3.92, 3.92].map((y): Part => ({ kind: 'searchlight', x: 70, y, r: 0.4, z: PLATFORM + 6 })),
    { kind: 'block', rect: [68.45, 74, -1.86, 1.86], z0: PLATFORM, z: CABIN, colour: 'upper' },
    {
      kind: 'block', z0: CABIN, z: BRIDGE, colour: 'steel', receives: true, wall: 3.6,
      half: [[68.15, 0], [68.15, 0.95], ...curve([[68.15, 0.95], [67.86, 1.18], [67.9, 1.55], [68.25, 1.85]], 3), [74.3, 1.85], [74.3, 1.15], ...curve([[74.3, 1.15], [74.6, 0.7], [74.75, 0.3], [74.78, 0]], 3)],
    },
    { kind: 'block', circle: [69.9, 0, 0.36], z0: BRIDGE, z: BRIDGE + 5, colour: 'upper' },
    { kind: 'block', rect: [69.8, 70, -1.3, 1.3], z0: BRIDGE + 5, z: BRIDGE + 6, colour: 'upperLight' },
    { kind: 'tub', x: 71.45, y: 0, r: 0.6, z0: BRIDGE, z: BRIDGE + 5.6 },
    { kind: 'block', rect: [72.65, 73.25, -0.32, 0.32], z0: BRIDGE, z: BRIDGE + 4, colour: 'upperLight' },
    round(71.9, -1.5, BRIDGE, 0.22, 4), round(71.9, 1.5, BRIDGE, 0.22, 4),
    ...[-2.1, 2.1].map((y): Part => ({ kind: 'searchlight', x: 68.65, y, r: 0.26, z: BRIDGE + 4 })),
    ...light(68.45, 1.2, BRIDGE, 160, { barrelFt: 4 }), ...light(68.45, -1.2, BRIDGE, 200, { barrelFt: 4 }),
    // The forecastle: No. 1 gun, the breakwater, the capstan, the cables and the bitts.
    shielded(84.95, FORECASTLE, 0, GUN),
    { kind: 'block', poly: [[87.55, 0], [87.55, 3.72], [87.72, 3.72], [87.72, 0.8], [87.3, 0.7], [87.3, 0]], z0: FORECASTLE, z: FORECASTLE + 4, colour: 'steel', mirror: true },
    { kind: 'block', circle: [90.35, 0, 0.36], z0: FORECASTLE + 2, z: FORECASTLE + 5, colour: 'upperLight' },
    { kind: 'chain', on: 'bow', points: [[90.6, -0.25], [96.4, -0.95]] },
    { kind: 'chain', on: 'bow', points: [[90.6, 0.25], [96.4, 0.95]] },
    ...[-1.42, 1.42].map((y): Part => box([94.3, 95, y - 0.24, y + 0.24], FORECASTLE + 2, FORECASTLE + 3.6)),
    round(93, 0, FORECASTLE + 2, 0.24, 2.4),
    ...bitts(90.7, 3, FORECASTLE + 2, { lengthFt: 4, mirror: true }),
    ...bitts(82.2, 3.95, FORECASTLE, { lengthFt: 4, mirror: true }),
    round(79.6, -3.4, FORECASTLE, 0.22), round(79.6, 3.4, FORECASTLE, 0.22), round(76.8, -3.75, FORECASTLE, 0.24),
  ],
}
