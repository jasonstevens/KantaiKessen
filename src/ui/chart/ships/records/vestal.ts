import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * USS Vestal, the repair ship, from her Booklet of General Plans of 1936 (public domain, from the Internet Archive's
 * copy; `art/plans/README.md`): her main deck, and laid over it by the frames her upper deck, forecastle deck, bridge,
 * flying bridge, pilot house top and the top of the after deck house; and her outboard profile, on its drawn waterline,
 * for every height. Everything on her is read off the sheets over a grid of hundredths of her length and laid back over
 * them.
 *
 * She stands as in the booklet, close to how she lay outboard of Arizona. The boat on the optical workshop's roof is
 * only on the side view, so its place across her is judged. Left out: her booms, gangways, ladders, stanchions and the
 * light guns added in the war.
 */
const FT = 465.5
const { bitts, boat, openMount, winch } = fittings(FT)

const MAIN = 21
const UPPER = 32
const FORECASTLE = 32
const BRIDGE = 37.5
const FLYING = 44
const TOP = 51.4
const AFTER = 32
const FIVE = { calibreIn: 5, barrelFt: 17, baseFt: 2.5 }

const round = (x: number, y: number, z: number, r = 0.25, high = 2.6): Part => ({ kind: 'block', circle: [x, y, r], z0: z, z: z + high, colour: 'upperLight' })
const box = (rect: [number, number, number, number], z0: number, z: number, colour: 'deck' | 'steel' | 'upper' = 'upper'): Part => ({ kind: 'block', rect, z0, z, colour })
/** A cowl ventilator: its trunk, and its mouth turned to one end. */
const cowl = (x: number, y: number, z: number, r: number, high: number, way: 1 | -1 = 1): Part[] => [
  { kind: 'block', circle: [x, y, r], z0: z, z: z + high, colour: 'upperLight' },
  { kind: 'block', circle: [x + way * r * 0.55, y, r * 0.72], z0: z + high - 1, z: z + high + 0.4, colour: 'steel' },
]
/** A hatch with its covers' raised lights in rows, as the booklet draws them. */
const lights = (x0: number, x1: number, half: number, z: number, along: number, across: number): Part[] => [
  box([x0, x1, -half, half], z, z + 2.6),
  ...Array.from({ length: along * across }, (_, i): Part => ({
    kind: 'block', circle: [x0 + (x1 - x0) * (Math.floor(i / across) + 0.5) / along, -half + 2 * half * ((i % across) + 0.5) / across, 0.17], z0: z + 2.6, z: z + 3.1, colour: 'steel',
  })),
]

export const vestal: ShipRecord = {
  name: 'Vestal',
  asOf: 'Vestal as in 1936',
  planLengthFt: FT,
  hull: [
    ...curve([[0, 0], [0.05, 0.75], [0.25, 1.5], [0.9, 1.92], [2, 2.55], [3, 3.05], [4.5, 3.62], [6, 4.1], [8, 4.6], [10, 5], [12, 5.32], [15, 5.68], [18, 5.92], [21, 6.1], [25, 6.27], [30, 6.38], [36, 6.42], [48, 6.42], [58, 6.4], [65, 6.28], [70, 6.08], [75, 5.78], [78, 5.5], [81, 5.15], [84, 4.74], [87, 4.28], [90, 3.76], [92.7, 3.17], [95, 2.52], [97, 1.85], [98.5, 1.2], [99.4, 0.64], [99.85, 0.25], [100, 0]], 4),
  ],
  hullZ: MAIN - 1,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 20, z: MAIN, hull: { from: 0, to: 75, inset: 0.12 } },
    // The poop: anchors, the towing bitts, the capstan and towing engine, and the 5-inch guns with their pointers' platforms.
    { kind: 'block', poly: [[0.5, 1.35], [1, 1.5], [1.9, 1.72], [2.25, 2.1], [2.05, 2.35], [1.6, 2], [0.9, 1.75], [0.45, 1.6]], z0: MAIN, z: MAIN + 1.4, colour: 'steel', mirror: true },
    box([1.8, 2.3, -1.2, -0.85], MAIN, MAIN + 2.4), { kind: 'block', poly: [[2.95, 2.05], [3.5, 2.2], [3.35, 2.75], [2.8, 2.6]], z0: MAIN, z: MAIN + 2.6, colour: 'upper' },
    box([4.2, 5, -0.55, 0.55], MAIN, MAIN + 0.6, 'steel'), ...[-0.62, 0.62].map((y): Part => round(5.1, y, MAIN, 0.17, 4)), box([4.9, 5.3, -0.62, 0.62], MAIN + 1.4, MAIN + 2.4),
    box([5.8, 6.2, -0.2, 0.2], MAIN, MAIN + 1.4),
    { kind: 'block', circle: [8.35, 0, 0.3], z0: MAIN, z: MAIN + 3.4, colour: 'upperLight' },
    { kind: 'block', poly: [[5.5, 2.85], [7.2, 3.2], [7.1, 3.75], [5.38, 3.4]], z0: MAIN, z: MAIN + 2.8, colour: 'upper' },
    { kind: 'block', poly: [[9, 4.55], [9, 5.1], [9.35, 5.4], [10.5, 5.4], [10.7, 5.1], [10.7, 4.95]], z0: MAIN - 1, z: MAIN, colour: 'steel', receives: true, mirror: true },
    ...[-3.7, 3.72].flatMap(y => openMount(8.65, y, MAIN, 180, FIVE)),
    box([9.2, 10.5, -0.58, 0.58], MAIN, MAIN + 2.8), box([9.2, 10.5, 0.68, 1.2], MAIN, MAIN + 2.8),
    { kind: 'block', circle: [11.2, -1.95, 0.32], z0: MAIN, z: MAIN + 7, colour: 'upperLight' },
    ...winch(12.2, 0, MAIN, 7.4, 8.4),
    // The after deck house and the platform on it, round at its after end: the 3-inch gun, the rangefinder, the chests and vents.
    box([13.6, 18.1, -1.75, 1.72], MAIN, AFTER - 1),
    {
      kind: 'block', z0: AFTER - 1, z: AFTER, colour: 'steel', receives: true, wall: 3,
      poly: [...curve([[11.5, 0.55], [11, 0.48], [10.72, 0.2], [10.68, 0], [10.72, -0.2], [11, -0.5], [11.4, -0.6]], 4), [13.1, -1.62], [13.5, -1.7], [18.1, -1.7], [18.1, 1.7], [13.4, 1.7], [12.4, 1.25], [12.1, 0.6]],
    },
    { kind: 'block', circle: [11.25, 0, 0.18], z0: AFTER, z: AFTER + 5, colour: 'upperLight' },
    ...openMount(13.95, 0, AFTER, 180, { calibreIn: 3, barrelFt: 12.6, baseFt: 2.6 }),
    { kind: 'block', poly: [[12.35, -1.22], [13.2, -1.58], [13.38, -1.2], [12.55, -0.84]], z0: AFTER, z: AFTER + 2.6, colour: 'upper' },
    ...[-1.2, 1.2].map((y): Part => box([14.5, 15.8, y - 0.4, y + 0.4], AFTER, AFTER + 2.8)),
    box([13.35, 14.15, 1.05, 1.5], AFTER, AFTER + 2.6),
    { kind: 'block', half: [[16, 0], [16, 1], [16.4, 1], [16.6, 0.6], [17.8, 0.6], [17.8, 0]], z0: AFTER, z: AFTER + 3.6, colour: 'upper' },
    ...[-1.12, 1.12].map((y): Part => ({ kind: 'block', circle: [17.5, y, 0.34], z0: AFTER, z: 50, colour: 'upperLight' })),
    box([18, 18.55, -0.62, 0.62], AFTER, AFTER + 2, 'deck'),
    // The 35-foot motor boats either side, the shops' hatches, the radio house and the after hold's hatches.
    ...boat(16.6, -3.95, MAIN + 2.4, 34, 9, { square: true }), ...boat(16.6, 3.98, MAIN + 2.4, 34, 9, { square: true }),
    ...lights(18.25, 19.95, 1.65, MAIN, 2, 6),
    box([20.05, 23.1, -1.75, 1.75], MAIN, 29.5), box([20.05, 20.4, -1.75, 1.75], 29.5, 30.2, 'steel'),
    ...[20.7, 21.6, 22.5].flatMap((x): Part[] => [round(x, -0.75, 29.5, 0.16, 1.6)]),
    ...lights(23.2, 26.55, 1.72, MAIN, 5, 6), ...lights(27.85, 31.05, 1.72, MAIN, 4, 6),
    box([28.6, 29.6, -2.35, -1.8], MAIN, MAIN + 3),
    { kind: 'mast', x: 27.4, y: 0, legs: [], z: 158, platform: 0.7, platformZ: 126 },
    ...[-2.62, 2.62].flatMap(y => winch(26.8, y, MAIN, 7, 5)),
    ...[20.7, 29.8].map((x): Part => ({ kind: 'block', rect: [x, x + 1.25, 3.15, 4.4], z0: MAIN, z: MAIN + 1.4, colour: 'steel', mirror: true })),
    { kind: 'block', circle: [21.5, -3.25, 0.38], z0: MAIN, z: MAIN + 3, colour: 'upperLight' },
    ...[-3.6, 3.55].flatMap(y => cowl(32.55, y, MAIN, 0.32, 14, -1)),
    round(20.25, -4.35, MAIN, 0.2, 5), round(20.3, 3.95, MAIN, 0.24, 5),
    ...[[17.2, 5.02], [21.65, 5.55], [65.3, 5.85]].flatMap(([x, y]) => bitts(x!, y!, MAIN, { lengthFt: 4, mirror: true })),
    // The upper deck over the long midship house, as wide as the ship.
    { kind: 'deck', id: 'upperdeck', surface: 'planking', z0: 19, z: UPPER, hull: { from: 32.95, to: 61.4, inset: 0.02 } },
    // To port the offices, shops and vegetable locker, to starboard the optical workshop with a boat on its roof.
    { kind: 'block', poly: [[32.95, -6.3], [50.05, -6.35], [50.05, -3.9], [45.5, -3.9], [45.5, -3.95], [40.2, -3.95], [40.2, -3.25], [32.95, -3.25]], z0: UPPER, z: 39.4, colour: 'upper', receives: true },
    ...[36.2, 42.9, 46.2].map((x): Part => box([x - 0.03, x + 0.03, -6.2, -3.95], 39.4, 39.9, 'steel')),
    { kind: 'block', rect: [33.05, 40.1, 3.35, 6.1], z0: UPPER, z: 35, colour: 'upper', receives: true },
    ...boat(37.2, 4.75, 35, 33, 8.4, { square: true }),
    box([33.05, 39.15, -2.12, 2.12], UPPER, 39.4), box([35.7, 37.2, -1, 0.75], 39.4, 40.6, 'steel'),
    ...lights(39.25, 41.85, 1.2, UPPER, 6, 4),
    { kind: 'block', poly: [[41.3, -2.72], [48.35, -2.72], [48.35, 2.65], [41.3, 2.65]], z0: UPPER, z: 39.6, colour: 'upper', receives: true },
    box([44.1, 45.3, -0.9, 0.9], 39.6, 42, 'steel'), ...[44.2, 48.05].flatMap(x => [-2.2, 0, 2.15].flatMap(y => cowl(x, y, 39.6, 0.3, 6))),
    { kind: 'block', rect: [40.7, 42.05, 3.95, 5.25], z0: UPPER, z: UPPER + 2.4, colour: 'upper' },
    ...cowl(43.75, 3.95, UPPER, 0.32, 10),
    // The funnel on its casing, with the great ventilators at its ends.
    { kind: 'block', rect: [48.7, 54.75, -1.45, 1.45], z0: UPPER, z: 39.4, colour: 'upper', receives: true },
    ...Array.from({ length: 6 }, (_, i): Part => box([48.8, 49.8, -0.6 + i * 0.2, -0.5 + i * 0.2], 39.4, 39.9, 'steel')),
    ...[-1, 1].flatMap(y => cowl(49.25, y, 39.4, 0.45, 11, -1)),
    { kind: 'block', circle: [51.75, 0, 1.22], z0: 39.4, z: 41, colour: 'upper' },
    { kind: 'funnel', circle: [51.75, 0, 1.1], z: 72, blackTop: true },
    ...[-1.02, 0, 1.02].flatMap(y => cowl(54.2, y, 39.4, 0.38, y === 0 ? 12 : 22)),
    ...winch(53.55, -2.32, UPPER, 5.6, 4.4), ...winch(54.15, 2.38, UPPER, 5.6, 4.4),
    box([52.2, 53.5, 1.5, 2.25], UPPER, 39, 'upper'),
    ...[-4.7, 4.65].flatMap(y => boat(53.75, y, UPPER + 5, 29, 7)),
    ...[50.9, 56.7].flatMap((x): Part[] => [-5.3, 5.3].map((y): Part => ({ kind: 'jib', from: [x, y], to: [x + 0.25, y * 0.9], z: UPPER + 12, width: 0.16 }))),
    // The captain's cabin, and above it the bridge with a cabin at each end of its wings, the flying bridge and the pilot house.
    box([55.35, 61.4, -1.85, 1.85], UPPER, BRIDGE - 0.6),
    box([57.4, 58.7, -6.4, -5.85], UPPER, UPPER + 5),
    { kind: 'block', poly: pad([55.1, 61.2, -1.98, 1.98], 0.4), z0: BRIDGE - 0.8, z: BRIDGE, colour: 'steel', receives: true, wall: 3 },
    { kind: 'block', rect: [57.05, 58.35, 2.65, 5.95], z0: BRIDGE - 0.8, z: FLYING - 0.8, colour: 'upper', mirror: true },
    box([55.2, 60.6, -1.22, 1.22], BRIDGE, FLYING - 0.6),
    {
      kind: 'block', z0: FLYING - 0.8, z: FLYING, colour: 'steel', receives: true, wall: 3.4,
      half: [[55.2, 0], [55.2, 1.25], [57.12, 1.25], [57.12, 5.8], [57.24, 5.92], [58.32, 5.92], [58.44, 5.8], [58.44, 2.72], [60.65, 1.25], [60.72, 0]],
    },
    ...[-5.7, 5.75].map((y): Part => round(57.75, y, FLYING, 0.13, 4)),
    ...[-3.6, 3.65].map((y): Part => ({ kind: 'searchlight', x: 58.45, y, r: 0.17, z: FLYING + 5 })),
    box([55.2, 57.15, -0.85, 0.85], FLYING, TOP - 0.6), box([58.4, 60.6, -1.22, 1.22], FLYING, TOP - 0.6),
    {
      kind: 'block', z0: TOP - 0.6, z: TOP, colour: 'steel', receives: true, wall: 3.2,
      half: [[55.35, 0], [55.35, 1.28], [57.35, 1.28], [57.35, 3.42], [58.68, 3.42], [58.68, 2.72], [60.95, 1.28], [60.95, 0]],
    },
    ...[-2.78, 2.75].map((y): Part => box([57.75, 58.2, y - 0.36, y + 0.36], TOP, TOP + 3.6)),
    round(59.28, -1.72, TOP, 0.22, 4), round(57.6, -0.85, TOP, 0.13, 4),
    { kind: 'block', rect: [57, 57.22, -0.36, 0.36], z0: TOP + 1, z: TOP + 5, colour: 'upperLight' },
    round(60.55, 0, TOP, 0.17, 4),
    // The well before the bridge: the fore hold's hatches, and the companion hatches.
    box([61.65, 62.6, -1.05, 1.1], MAIN, MAIN + 6),
    ...lights(62.75, 65.4, 1.75, MAIN, 4, 6),
    { kind: 'block', rect: [66.6, 67.9, 3.15, 4.4], z0: MAIN, z: MAIN + 1.4, colour: 'steel', mirror: true },
    // The forecastle deck over the serving room, its after part short of her sides, with the gasoline stowage beside it.
    { kind: 'block', rect: [68.6, 74.4, -4.4, 4.4], z0: MAIN, z: FORECASTLE - 1, colour: 'upper' },
    { kind: 'deck', id: 'well', surface: 'planking', z0: FORECASTLE - 1, z: FORECASTLE, poly: [[68.5, -4.35], [74.5, -4.35], [74.5, 4.35], [68.5, 4.35]] },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 19, z: FORECASTLE, hull: { from: 74.4, to: 99.9, inset: 0.16 } },
    { kind: 'block', rect: [68.55, 71.2, 4.4, 5.9], z0: FORECASTLE - 1, z: FORECASTLE + 1, colour: 'deck', mirror: true },
    ...[69.4, 70.3].map((x): Part => ({ kind: 'block', rect: [x, x + 0.08, 4.4, 5.9], z0: FORECASTLE + 1, z: FORECASTLE + 1.5, colour: 'steel', mirror: true })),
    { kind: 'mast', x: 72.05, y: 0, legs: [], z: 158, platform: 0.7, platformZ: 126 },
    round(72.05, 0.52, FORECASTLE, 0.17, 6), box([70.1, 70.8, -0.5, 0.5], FORECASTLE, FORECASTLE + 3.4),
    ...winch(72.7, -2.45, FORECASTLE, 5.4, 6.6), ...winch(71.25, 2.42, FORECASTLE, 5.4, 6.6),
    ...[-2.25, 2.3].flatMap(y => cowl(77.35, y, FORECASTLE, 0.34, 7)),
    // The paravanes on deck.
    ...[-4.6, 4.5].flatMap((y): Part[] => [{ kind: 'block', capsule: [74.7, 76.9, y - 0.2, y + 0.2], z0: FORECASTLE + 0.6, z: FORECASTLE + 2.6, colour: 'upperLight' }, box([75.1, 75.35, y - 0.62, y + 0.62], FORECASTLE + 1, FORECASTLE + 1.6, 'steel')]),
    ...lights(80.95, 82.85, 1.75, FORECASTLE, 3, 6),
    // The house under the rangefinder's platform.
    box([82.95, 85.4, -1.18, 1.18], FORECASTLE, 39.6), { kind: 'block', rect: [82.9, 85.5, -1.25, 1.25], z0: 39.4, z: 40, colour: 'steel', receives: true, wall: 3 },
    round(84.3, 0, 40, 0.3, 4), box([84.15, 84.4, -1.3, 1.3], 43, 44.6), round(85.8, 0, FORECASTLE, 0.3, 2.4), ...cowl(85.85, -0.6, FORECASTLE, 0.24, 7),
    ...[-3.42, 3.38].flatMap(y => openMount(87.45, y, FORECASTLE, 0, FIVE)),
    { kind: 'block', poly: [[85.2, 4.4], [85.35, 5.2], [86.8, 5], [87.1, 4.1]], z0: FORECASTLE - 1, z: FORECASTLE, colour: 'steel', receives: true, mirror: true },
    ...lights(88.1, 90, 0.85, FORECASTLE, 4, 3),
    ...[-1.15, 1.15].map((y): Part => box([88.4, 89.6, y - 0.18, y + 0.18], FORECASTLE, FORECASTLE + 2.6)),
    ...bitts(90.9, 1.35, FORECASTLE, { lengthFt: 5.4, mirror: true }), ...bitts(89.6, 3.6, FORECASTLE, { lengthFt: 4, mirror: true }), ...bitts(95.1, 2.05, FORECASTLE, { lengthFt: 4, mirror: true }), ...bitts(78.3, 5.05, FORECASTLE, { lengthFt: 4.6, mirror: true }),
    // The windlass, the cables and the hawse pipes.
    { kind: 'block', half: [[92, 0], [92, 0.78], [92.3, 0.78], [92.3, 1.05], [94, 1.05], [94, 0]], z0: FORECASTLE, z: FORECASTLE + 1, colour: 'steel' },
    { kind: 'block', capsule: [92.75, 93.35, -1, 1], z0: FORECASTLE + 1, z: FORECASTLE + 4, colour: 'upperLight' },
    ...[-1.12, 1.12].map((y): Part => round(93.65, y, FORECASTLE, 0.26, 4)),
    ...[-0.7, 0.7].flatMap((y): Part[] => [{ kind: 'chain', on: 'forecastle', points: [[94, y * 0.8], [96.2, y]] }, { kind: 'block', capsule: [96.2, 97.2, y - 0.3, y + 0.3], z0: FORECASTLE, z: FORECASTLE + 0.6, colour: 'steel' }]),
    round(98.7, 0.35, FORECASTLE, 0.18, 1.6),
  ],
}

/** A platform with rounded corners. */
function pad([x0, x1, y0, y1]: [number, number, number, number], r: number): Point[] {
  return ([[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]] as const)
    .flatMap(([x, y, q]) => Array.from({ length: 8 }, (_, i): Point => [x + r * Math.cos((q + i / 7) * Math.PI / 2), y + r * Math.sin((q + i / 7) * Math.PI / 2)]))
}
