import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The V and W class destroyers with 4-inch guns, from the general arrangement "as fitted" of HMS Vampire (National
 * Archives of Australia, MP551/1, 131/1/1, public domain, from the Internet Archive's copy; `art/plans/README.md`), at
 * a quarter of an inch to the foot: her upper deck, and laid over it by the guns' supports, her ends and the side view,
 * the forecastle deck, No. 2 gun's platform with the lower bridge, the upper bridge, and the after platforms; and her
 * profile, on its drawn waterline, for every height. Everything on her is read off the plans over a grid of hundredths
 * of her length and laid back over them.
 *
 * The sheet was kept up with her: red notes on it take out her after tubes for a 12-pounder and shorten her masts, with
 * no date or drawing, so she stands here as inked, with both sets of tubes. The pair of 2-pounders she carried isn't
 * placed on it and is left out, as are ladders, davits, shell racks and rails.
 */
const FT = 312
const { bitts, boat, float, openMount, tubes, winch } = fittings(FT)

/** Her upper deck, forecastle deck, the forward gun platform and lower bridge, and the upper bridge, feet above the waterline. */
const UPPER = 9
const FORECASTLE = 16.2
const PLATFORM = 24
const BRIDGE = 32.5
/** The after gun's, the searchlight's and the high-angle gun's platforms. */
const AFTER = 17
const SEARCHLIGHT = 15.6
const HIGH = 15.2
const GUN = { calibreIn: 4, barrelFt: 14, baseFt: 2.6 }

/** A mushroom vent or a round hatch. */
const round = (x: number, y: number, z: number, r = 0.27, high = 2.6): Part => ({ kind: 'block', circle: [x, y, r], z0: z, z: z + high, colour: 'upperLight' })
const disc = (x: number, y: number, r: number): Point[] => Array.from({ length: 60 }, (_, i): Point => [x + r * Math.cos(i * Math.PI / 30), y + r * Math.sin(i * Math.PI / 30)])

export const vAndWClass: ShipRecord = {
  name: 'V and W classes',
  asOf: 'Vampire as fitted',
  planLengthFt: FT,
  hull: [
    [0, 0.3], [0.08, 0.6], [0.25, 0.92], [0.5, 1.22], [1, 1.66], [1.5, 1.98], [2, 2.24], [3, 2.63], [4, 2.92], [5, 3.12], [6, 3.27], [8, 3.47], [10, 3.62], [12, 3.76], [15, 3.97],
    [18, 4.13], [21, 4.25], [25, 4.37], [30, 4.46], [35, 4.52], [40, 4.55], [45, 4.56], [50, 4.55], [55, 4.53], [60, 4.51], [64, 4.51], [66, 4.61], [67.2, 4.71], [70, 4.7], [75, 4.59],
    [78, 4.48], [81, 4.33], [84, 4.11], [86, 3.94], [88, 3.72], [90, 3.42], [92, 3.02], [94, 2.5], [95, 2.19], [96, 1.83], [97, 1.43], [98, 1], [99, 0.52], [99.6, 0.22], [100, 0],
  ],
  hullZ: UPPER - 1,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 7, z: UPPER, hull: { from: 0, to: 67.2, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 7, z: FORECASTLE, hull: { from: 67.1, to: 86.6, inset: 0.1 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 7, z: FORECASTLE + 2, hull: { from: 86.5, to: 99.9, inset: 0.1 } },
    // The propeller guards, the depth charges in their chutes on each quarter, the capstan and hatches.
    { kind: 'block', poly: [[3.5, 2.75], [4.3, 3.35], [4.9, 3.62], [5.4, 3.6], [6.5, 3.3], [6.5, 2.9]], z0: 5, z: 7, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', poly: [[0.75, 1.35], [1.15, 0.95], [1.65, 1.5], [1.3, 1.85]], z0: UPPER, z: UPPER + 2.4, colour: 'upper', mirror: true },
    { kind: 'block', poly: [[1.65, 2.05], [2.4, 1.75], [2.6, 2.15], [1.9, 2.5]], z0: UPPER, z: UPPER + 2.4, colour: 'upper', mirror: true },
    { kind: 'block', rect: [1.5, 1.95, -1.2, -0.7], z0: UPPER, z: UPPER + 3, colour: 'upper' },
    { kind: 'block', rect: [1.5, 1.95, 0.8, 1.3], z0: UPPER, z: UPPER + 3, colour: 'upper' },
    ...bitts(5.4, 2.85, UPPER, { lengthFt: 4, mirror: true }),
    { kind: 'block', rect: [5.4, 6.5, -2, -0.9], z0: UPPER, z: UPPER + 2, colour: 'upper' },
    round(5.95, -1.4, UPPER, 0.42, 2.6), round(4, -1.45, UPPER), round(6.85, 3, UPPER), round(6.85, -3, UPPER), round(11.25, 2.65, UPPER), round(11.25, -2.65, UPPER),
    { kind: 'block', rect: [6.55, 7.55, -0.55, 0.52], z0: UPPER, z: UPPER + 2, colour: 'upper' },
    // No. 4 gun on the quarterdeck, trained aft.
    ...openMount(9.35, 0, UPPER, 180, GUN),
    ...[-0.85, 0.85].map((y): Part => ({ kind: 'block', rect: [12.45, 12.9, y - 0.3, y + 0.3], z0: UPPER, z: UPPER + 3.4, colour: 'upper' })),
    round(13.3, 0, UPPER, 0.42, 2.6), round(13.6, 1.9, UPPER, 0.22, 6), round(13.6, -1.9, UPPER, 0.22, 6),
    // The after house, and No. 3 gun's platform over it with its blast screen aft.
    { kind: 'block', half: [[13.8, 0], [13.8, 1.75], [20, 1.75], [21.7, 1.1], [21.7, 0]], z0: UPPER, z: AFTER - 0.8, colour: 'upper' },
    { kind: 'block', half: [[9.75, 0], [9.75, 1.15], [16, 2.72], [16, 0]], z0: AFTER - 0.8, z: AFTER - 0.2, colour: 'steel', receives: true },
    {
      kind: 'deck', id: 'gun3', surface: 'steel', z0: AFTER - 1, z: AFTER,
      half: [[13.9, 0], [13.9, 2], ...curve([[13.9, 2], [15.4, 2.68], [16.6, 3.12], [17.7, 3.28], [18.8, 3.12], [19.8, 2.6], [20.6, 1.95], [21.3, 1.3]], 4), [21.8, 1], [21.8, 0]],
    },
    ...openMount(17.7, 0, AFTER, 180, GUN),
    ...[-0.4, 0.45].map((y): Part => ({ kind: 'block', rect: [14.5, 14.95, y - 0.28, y + 0.28], z0: AFTER, z: AFTER + 3.4, colour: 'upper' })),
    { kind: 'block', rect: [21.7, 22.3, -1.2, -0.1], z0: AFTER, z: AFTER + 4, colour: 'upper' },
    { kind: 'block', rect: [21.7, 22.3, 0.1, 1.25], z0: AFTER, z: AFTER + 4, colour: 'upper' },
    round(15.2, 2.35, UPPER), round(17.4, -2.9, UPPER), round(19.1, -2.95, UPPER), round(20.2, -2.9, UPPER), round(15.2, -3.4, UPPER),
    { kind: 'mast', x: 22.1, y: 0, legs: [], z: 52, platform: 0.18, platformZ: 46 },
    { kind: 'block', rect: [21.5, 22.3, 1.75, 2.45], z0: UPPER, z: UPPER + 2.4, colour: 'upper' },
    { kind: 'block', rect: [22.45, 24.35, -1.65, -1], z0: UPPER, z: UPPER + 2.4, colour: 'upper' },
    { kind: 'block', rect: [22.45, 24.35, 1, 1.65], z0: UPPER, z: UPPER + 2.4, colour: 'upper' },
    round(24.8, -0.6, UPPER), round(24.8, 1.55, UPPER), round(28.05, -1.7, UPPER, 0.36, 2), round(28.05, 1.7, UPPER, 0.36, 2),
    // The two sets of three torpedo tubes, and between them the after steering position with the searchlight.
    ...tubes(22.9, 29.4, UPPER + 1, 3, 180, { pivot: 26.6 }),
    ...tubes(36.4, 42.9, UPPER + 1, 3, 0, { pivot: 38.9 }),
    { kind: 'block', rect: [29.3, 43.9, -1.45, 1.4], z0: UPPER, z: UPPER + 0.7, colour: 'steel', receives: true },
    { kind: 'block', rect: [31.4, 32, -1.2, 1.2], z0: UPPER, z: SEARCHLIGHT - 0.4, colour: 'upper' },
    { kind: 'block', rect: [32.9, 35, -1.1, 0.9], z0: UPPER, z: SEARCHLIGHT - 0.4, colour: 'upper' },
    { kind: 'block', half: [...curve([[30.25, 0], [30.42, 0.7], [30.95, 1.2], [31.6, 1.35]], 4), ...curve([[34.2, 1.35], [34.85, 1.2], [35.35, 0.7], [35.5, 0]], 4)], z0: SEARCHLIGHT - 1.2, z: SEARCHLIGHT, colour: 'steel', receives: true, wall: 3.2 },
    { kind: 'searchlight', x: 31.7, y: 0, r: 0.55, z: 27 },
    { kind: 'block', rect: [33.3, 33.75, -0.45, 0.45], z0: SEARCHLIGHT, z: SEARCHLIGHT + 1, colour: 'steel' },
    { kind: 'block', circle: [34.55, 0, 0.32], z0: SEARCHLIGHT, z: SEARCHLIGHT + 5, colour: 'upperLight' },
    ...float(32.1, -1.6, UPPER + 2, 5, 1.6),
    ...float(34.55, 1.62, UPPER + 2, 5, 1.6),
    // The torpedo davits.
    { kind: 'block', circle: [35.35, -3.82, 0.36], z0: UPPER, z: UPPER + 1, colour: 'steel' },
    { kind: 'jib', from: [35.35, -3.82], to: [36.4, -3.4], z: UPPER + 9, width: 0.2 },
    { kind: 'block', circle: [30.1, 3.72, 0.36], z0: UPPER, z: UPPER + 1, colour: 'steel' },
    { kind: 'jib', from: [30.1, 3.72], to: [29.2, 3.2], z: UPPER + 9, width: 0.2 },
    // The engine room's skylights and vents, the exhaust, and the fan casings.
    ...[[41.2, -0.75], [41.2, 0.75], [42.4, -0.75], [42.4, 0.75]].map(([x, y]): Part => ({ kind: 'block', rect: [x! - 0.42, x! + 0.42, y! - 0.45, y! + 0.45], z0: UPPER, z: UPPER + 2.2, colour: 'upper' })),
    ...[[43.4, -0.9], [43.4, 0.9], [45.3, -0.9], [45.3, 0.9]].map(([x, y]) => round(x!, y!, UPPER, 0.38, 7)),
    { kind: 'block', rect: [43.95, 44.85, -1, 0.95], z0: UPPER, z: UPPER + 5, colour: 'upper' },
    { kind: 'block', rect: [43.75, 45, 1.05, 1.6], z0: UPPER, z: UPPER + 3.4, colour: 'upper' },
    ...bitts(47.15, 4.05, UPPER, { lengthFt: 3.6, mirror: true }),
    ...[-0.68, 0.68].map((y): Part => ({ kind: 'block', rect: [45.75, 47.55, y - 0.62, y + 0.62], z0: UPPER, z: 14, colour: 'upper' })),
    ...winch(48.6, -1.8, UPPER, 2.6, 3),
    // The 3-inch high-angle gun on its round platform.
    { kind: 'block', circle: [48.3, 0, 0.8], z0: UPPER, z: HIGH - 1, colour: 'upper' },
    { kind: 'block', rect: [45.6, 48, -1.25, 1.25], z0: HIGH - 1.2, z: HIGH, colour: 'steel', receives: true, wall: 3 },
    { kind: 'block', poly: disc(48.28, 0.03, 2.13), z0: HIGH - 1.2, z: HIGH, colour: 'steel', receives: true, wall: 3 },
    ...openMount(48.35, 0, HIGH, 180, { calibreIn: 3, barrelFt: 9.2, baseFt: 2.4 }),
    ...[-0.95, 0.95].map((y): Part => ({ kind: 'block', rect: [45.75, 46.6, y - 0.18, y + 0.18], z0: HIGH, z: HIGH + 2.6, colour: 'upper' })),
    ...[-1, 1].map((s): Part => ({ kind: 'block', poly: [[48.6, s * 1.62], [49.35, s * 1.4], [49.45, s * 1.7], [48.7, s * 1.92]], z0: HIGH, z: HIGH + 2.6, colour: 'upper' })),
    // The after funnel, round, and the thin fore funnel, each on its casing, with their steam pipes.
    { kind: 'block', poly: disc(52.7, 0, 1.75), z0: UPPER, z: UPPER + 4, colour: 'upper' },
    { kind: 'block', half: [[53, 0], [53, 1.35], [54.2, 1.1], ...curve([[54.2, 1.1], [54.7, 0.7], [54.85, 0]], 3)], z0: UPPER, z: 19, colour: 'upper' },
    { kind: 'funnel', circle: [52.6, 0, 1.33], z: 29.5, grating: true },
    round(50.65, 0, UPPER, 0.26, 12), round(56.05, 0, UPPER, 0.25, 7),
    { kind: 'block', rect: [55.4, 56.5, -1.25, -0.75], z0: UPPER, z: UPPER + 3, colour: 'upper' },
    { kind: 'block', rect: [55.4, 56.5, 0.75, 1.25], z0: UPPER, z: UPPER + 3, colour: 'upper' },
    { kind: 'block', rect: [57.4, 58, -0.65, 0.65], z0: UPPER, z: UPPER + 5, colour: 'upper' },
    { kind: 'block', half: [[58.6, 0], [58.6, 1.3], [59, 0.95], [61.9, 0.95], [61.9, 0]], z0: UPPER, z: 13.6, colour: 'upper' },
    round(59.7, 0, 13, 0.38, 2), round(61.1, 0, 13, 0.38, 2),
    { kind: 'block', half: [...curve([[61.75, 0], [61.85, 0.9], [62.3, 1.5], [62.9, 1.68], [63.6, 1.62], [64.6, 1.3], [65.1, 0.7], [65.2, 0]], 4)], z0: UPPER, z: UPPER + 4, colour: 'upper' },
    { kind: 'block', half: [[63, 0], [63, 1.2], ...curve([[64, 1.2], [64.55, 0.9], [64.75, 0.45], [64.8, 0]], 3)], z0: UPPER, z: 17, colour: 'upper' },
    { kind: 'funnel', oval: [62.12, 63.72, -1.28, 1.28], z: 40, grating: true },
    round(65.45, 0, UPPER, 0.24, 8),
    // The motor boat to starboard abreast the after funnel, and the two whalers in their davits.
    ...boat(53.3, 3.75, UPPER + 4.5, 20, 6),
    ...boat(61.1, -3.6, UPPER + 5, 25, 5.8),
    ...boat(61.1, 3.8, UPPER + 5, 27, 6),
    // The foremast through the forecastle's break, and the bridge structure on the forecastle deck.
    { kind: 'mast', x: 67, y: 0, legs: [[65.9, 1.1], [65.9, -1.1]], z: 82, platform: 0.45, platformZ: 57 },
    { kind: 'block', rect: [67.9, 70.95, -1.55, 1.6], z0: FORECASTLE, z: PLATFORM - 0.6, colour: 'upper' },
    { kind: 'block', rect: [70.9, 73.6, -1.2, 1.25], z0: FORECASTLE, z: PLATFORM - 0.6, colour: 'upper' },
    { kind: 'block', rect: [69.6, 70.95, 1.55, 1.95], z0: FORECASTLE, z: FORECASTLE + 4.6, colour: 'upperLight', mirror: true },
    { kind: 'block', half: [[73.5, 0], [73.5, 2.6], [77.45, 2.6], [80.2, 0.75], ...curve([[80.2, 0.75], [80.5, 0.4], [80.6, 0]], 3)], z0: FORECASTLE, z: PLATFORM - 0.6, colour: 'upper' },
    ...[[76, 2.9], [76, -2.9], [77, -2.9]].map(([x, y]): Part => ({ kind: 'block', rect: [x! - 0.3, x! + 0.3, y! - 0.2, y! + 0.2], z0: FORECASTLE, z: FORECASTLE + 3.4, colour: 'upper' })),
    round(69.8, 3.6, FORECASTLE), round(79.45, 3.8, FORECASTLE), round(79.45, -3.75, FORECASTLE), round(72.65, 3.05, FORECASTLE, 0.25, 2),
    // The lower bridge with its signalling wings, and No. 2 gun's platform forward of it with its blast screen.
    {
      kind: 'block',
      half: [[67.7, 0], [67.7, 2.7], [67.95, 2.8], ...curve([[67.95, 3.6], [68.15, 4.25], [68.75, 4.62], [69.5, 4.55]], 4), [73.5, 2.35], [73.5, 0]],
      z0: PLATFORM - 1.2, z: PLATFORM, colour: 'steel', receives: true, wall: 3.4,
    },
    { kind: 'searchlight', x: 68.85, y: 3.85, r: 0.36, z: PLATFORM + 5, mirror: true },
    { kind: 'block', half: [[80, 0], [77.5, 0], [77.5, 3.05], [82.95, 1.1], [82.95, 0]], z0: PLATFORM - 0.6, z: PLATFORM + 0.4, colour: 'steel', receives: true },
    {
      kind: 'deck', id: 'gun2', surface: 'steel', z0: PLATFORM - 1.2, z: PLATFORM + 0.6,
      half: [[73.45, 0], [73.45, 2.75], ...curve([[73.45, 2.75], [73.8, 3.02], [74.8, 3.25], [75.9, 3.38], [76.8, 3.32], [77.8, 2.98], [79, 2.4], [80, 1.9], [80.8, 1.25]], 4), [80.8, 0]],
    },
    ...openMount(76.72, 0, PLATFORM + 0.6, 0, GUN),
    ...[-1.35, 1.35].map((y): Part => ({ kind: 'block', rect: [73.7, 74.2, y - 0.3, y + 0.3], z0: PLATFORM, z: PLATFORM + 3.8, colour: 'upper' })),
    ...[-0.42, 0.42].map((y): Part => ({ kind: 'block', rect: [79.15, 79.65, y - 0.28, y + 0.28], z0: PLATFORM, z: PLATFORM + 3.8, colour: 'upper' })),
    ...[-2.25, 2.25].map((y): Part => ({ kind: 'block', rect: [73.6, 74.5, y - 0.36, y + 0.36], z0: PLATFORM, z: PLATFORM + 2.4, colour: 'upper' })),
    // The chart house and steering shelter, and the open bridge over them.
    { kind: 'block', rect: [67.65, 70.8, -2, 2], z0: PLATFORM, z: BRIDGE - 0.8, colour: 'upper' },
    { kind: 'block', half: [[70.7, 0], [70.7, 1.45], [73.4, 1.1], [73.4, 0]], z0: PLATFORM, z: BRIDGE - 0.8, colour: 'upper' },
    { kind: 'block', half: [[67.25, 0], [67.25, 1.9], [67.4, 2], [71.45, 2], [73.7, 1.1], [73.7, 0]], z0: BRIDGE - 1, z: BRIDGE, colour: 'steel', receives: true, wall: 3.8 },
    { kind: 'block', circle: [68.65, 0, 0.4], z0: BRIDGE, z: BRIDGE + 5, colour: 'upper' },
    { kind: 'block', rect: [68.5, 68.8, -0.95, 0.95], z0: BRIDGE + 4.6, z: BRIDGE + 6, colour: 'upperLight' },
    { kind: 'block', circle: [70.05, 0, 0.42], z0: BRIDGE, z: BRIDGE + 5, colour: 'upperLight' },
    { kind: 'block', poly: disc(72.95, 0, 0.6), z0: BRIDGE, z: BRIDGE + 1, colour: 'steel' },
    { kind: 'block', circle: [72.95, 0, 0.27], z0: BRIDGE, z: BRIDGE + 5.4, colour: 'upperLight' },
    { kind: 'block', poly: [[71.35, -1.45], [72.2, -1.2], [72, -0.72], [71.2, -1]], z0: BRIDGE, z: BRIDGE + 3.4, colour: 'upper' },
    { kind: 'block', rect: [70.75, 71.9, 2.2, 2.45], z0: BRIDGE - 2, z: BRIDGE + 1.6, colour: 'upper', mirror: true },
    // No. 1 gun, the breakwater line across her, the capstan on its bed, and the cables to the hawse pipes.
    ...openMount(83.7, 0, FORECASTLE + 0.6, 0, GUN),
    { kind: 'block', poly: disc(88.95, 0.05, 0.66), z0: FORECASTLE + 1.6, z: FORECASTLE + 2.6, colour: 'steel', receives: true },
    { kind: 'block', circle: [88.95, 0.05, 0.36], z0: FORECASTLE + 2, z: FORECASTLE + 5.4, colour: 'upperLight' },
    ...bitts(90.4, 3.12, FORECASTLE + 2, { lengthFt: 2.8, mirror: true }),
    { kind: 'block', circle: [92.35, 0.05, 0.3], z0: FORECASTLE + 2, z: FORECASTLE + 4.6, colour: 'upperLight' },
    ...[-1, 1].map((s): Part => ({ kind: 'block', poly: [[93.25, s * 1.3], [93.9, s * 1.15], [94.05, s * 1.6], [93.4, s * 1.8]], z0: FORECASTLE + 2, z: FORECASTLE + 3.8, colour: 'upper' })),
    round(95.2, 1.8, FORECASTLE + 2, 0.2, 2), round(95.2, -1.8, FORECASTLE + 2, 0.2, 2),
    { kind: 'chain', on: 'bow', points: [[89.6, 0.45], [93.4, 1.45]] },
    { kind: 'chain', on: 'bow', points: [[89.6, -0.45], [93.4, -1.45]] },
    { kind: 'chain', on: 'bow', points: [[93.9, 1.4], [96, 1.05]] },
    { kind: 'chain', on: 'bow', points: [[93.9, -1.4], [96, -1.05]] },
    { kind: 'block', capsule: [95.85, 97.35, 0.85, 1.35], z0: FORECASTLE + 2, z: FORECASTLE + 2.8, colour: 'upperLight', mirror: true },
  ],
}
