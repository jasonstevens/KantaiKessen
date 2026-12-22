import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The Dutch Admiralen class destroyers, from the builder's rigging plan of Banckert and Van Nes (Burgerhout, Rotterdam,
 * at 1 to 50; Nationaal Archief, 4.MST, 1861, public domain; `art/plans/README.md`), which shows the whole ship from
 * above and from the side. Everything on her is read off it over a grid of hundredths of her length and laid back over
 * it, and every height is read off the side view on its drawn waterline.
 *
 * She stands as completed, with the seaplane's platform over the after tubes but no seaplane on it. The eight ships came
 * in two groups whose light guns differed; this is the second group's fit, with one 75 mm between the funnels and four
 * 40 mm on the deck beside it. Left out: rails, awning stanchions, ladders, the derrick's tackle and the spare
 * torpedoes on their trolleys.
 */
const FT = 322
const { bitts, boat, float, light, openMount, shielded, tubes, winch } = fittings(FT)

const UPPER = 8.6
const FORECASTLE = 15.6
const AFTER = 16
const PLANE = 19
const MIDSHIPS = 16
const LIGHTS = 19.4
const PLATFORM = 23
const BRIDGE = 34.2
const SHIELD = { front: 3.6, back: 2.4, half: 3.6, muzzle: 17, heightFt: 7.4 }

const round = (x: number, y: number, z: number, r = 0.25, high = 2.6): Part => ({ kind: 'block', circle: [x, y, r], z0: z, z: z + high, colour: 'upperLight' })
const box = (rect: [number, number, number, number], z0: number, z: number, colour: 'deck' | 'steel' | 'upper' = 'upper'): Part => ({ kind: 'block', rect, z0, z, colour })
const disc = (x: number, y: number, r: number): Point[] => Array.from({ length: 60 }, (_, i): Point => [x + r * Math.cos(i * Math.PI / 30), y + r * Math.sin(i * Math.PI / 30)])
/** A platform with rounded corners. */
const pad = ([x0, x1, y0, y1]: [number, number, number, number], r: number): Point[] => ([[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]] as const)
  .flatMap(([x, y, q]) => Array.from({ length: 8 }, (_, i): Point => [x + r * Math.cos((q + i / 7) * Math.PI / 2), y + r * Math.sin((q + i / 7) * Math.PI / 2)]))

export const admiralen: ShipRecord = {
  name: 'Admiralen class',
  asOf: 'Banckert as completed',
  planLengthFt: FT,
  hull: [
    ...curve([[0, 0], [0.1, 0.45], [0.4, 0.95], [1, 1.52], [1.9, 2.08], [3, 2.55], [4.5, 2.98], [6, 3.32], [8, 3.6], [11, 3.83], [15, 4.01], [20, 4.14], [26, 4.23], [32, 4.3], [40, 4.35], [50, 4.35], [58, 4.3], [66.2, 4.25]], 4),
    [66.7, 4.25], [67.2, 4.42],
    ...curve([[67.2, 4.42], [72, 4.42], [76, 4.37], [80, 4.28], [84, 4.09], [87, 3.85], [90, 3.48], [92.5, 3.04], [94.7, 2.5], [96.5, 1.85], [98, 1.13], [99.2, 0.45], [100, 0]], 4),
  ],
  hullZ: UPPER - 1,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 7, z: UPPER, hull: { from: 0, to: 67.4, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 7, z: FORECASTLE, hull: { from: 67.2, to: 84.8, inset: 0.1 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 7, z: FORECASTLE + 1.4, hull: { from: 84.7, to: 99.9, inset: 0.1 } },
    // The quarterdeck: chutes on the round of the stern, the capstan, hatches, bitts and No. 4 gun.
    { kind: 'block', poly: [[1.15, 0.45], [1.4, 0.4], [1.62, 0.98], [1.38, 1.06]], z0: UPPER, z: UPPER + 1.6, colour: 'upper', mirror: true },
    { kind: 'block', poly: [[2.8, 2.35], [3.35, 2.6], [3.45, 2.42], [2.95, 2.18]], z0: UPPER, z: UPPER + 1.6, colour: 'upper', mirror: true },
    box([3.45, 4.1, -0.28, 0.33], UPPER, UPPER + 2.4),
    round(2.3, -0.42, UPPER, 0.28, 2), round(5.1, -0.4, UPPER), round(5.2, 1.03, UPPER), round(8.8, 1.3, UPPER),
    box([5.95, 6.95, -1.78, -0.78], UPPER, UPPER + 1.8), round(6.45, -1.28, UPPER + 1.8, 0.34, 0.6),
    ...bitts(5.4, -2.08, UPPER, { lengthFt: 3 }), ...bitts(6.45, 2.1, UPPER, { lengthFt: 3 }),
    shielded(10.2, UPPER, 180, SHIELD),
    round(16.35, -3.4, UPPER, 0.25, 6), round(16.3, 3.48, UPPER, 0.25, 6),
    // The after house, No. 3 gun's platform on it with its screen running aft, and the depth charge throwers abreast it.
    { kind: 'block', half: [[14.9, 0], [14.9, 2.08], [21.8, 2.08], [22.1, 1.8], [22.1, 0]], z0: UPPER, z: AFTER - 0.8, colour: 'upper' },
    { kind: 'block', half: [[10.85, 0], [10.85, 1.08], [16.7, 3.2], [16.7, 0]], z0: AFTER - 0.6, z: AFTER - 0.1, colour: 'steel', receives: true },
    {
      kind: 'deck', id: 'gun3', surface: 'steel', z0: AFTER - 1, z: AFTER,
      half: [[14.6, 0], [14.6, 1.6], ...curve([[14.6, 1.6], [15.7, 2.46], [16.8, 3.26], [17.7, 3.56], [18.6, 3.62], [19.5, 3.42], [20.6, 2.95], [21.6, 2.46], [22.6, 2.02]], 4), [22.1, 1.8], [22.1, 0]],
    },
    ...openMount(18.7, 0, AFTER, 180, { calibreIn: 4.7, barrelFt: 19, baseFt: 3 }),
    ...[-0.72, 0.72].map((y): Part => box([19, 19.4, y - 0.2, y + 0.2], AFTER, AFTER + 2.4)),
    ...[-3.7, 3.76].flatMap((y): Part[] => [box([19.6, 20.3, y - 0.24, y + 0.24], UPPER, UPPER + 1.6), { kind: 'block', circle: [20.45, y, 0.19], z0: UPPER, z: UPPER + 3.4, colour: 'upperLight' }]),
    // The two sets of triple tubes, the after one under the seaplane's platform, with the winch and the derrick that served it.
    ...tubes(22.7, 30.6, UPPER + 1.2, 3, 180, { pivot: 27.3 }),
    ...winch(23.2, 1.75, UPPER, 3.4, 2.4),
    { kind: 'block', rect: [22.1, 31.2, -1.5, 1.5], z0: PLANE - 1, z: PLANE, colour: 'steel', receives: true },
    ...[-1.42, 1.42].map((y): Part => box([22.4, 31.2, y - 0.08, y + 0.08], PLANE, PLANE + 0.8, 'steel')),
    ...tubes(35.1, 43, UPPER + 1.2, 3, 0, { pivot: 38.3 }),
    { kind: 'block', rect: [35.2, 42.3, -1.9, 1.95], z0: UPPER, z: UPPER + 0.7, colour: 'steel', receives: true },
    ...[-1.55, 1.75].map((y): Part => box([36, 37.9, y - 0.13, y + 0.13], UPPER + 1, UPPER + 6)),
    ...[-1.55, 1.75].map((y): Part => box([27.7, 29.6, y - 0.13, y + 0.13], UPPER + 1, UPPER + 6)),
    // The after control platform on its house, the mainmast through it, and the rangefinder and vents.
    box([32.2, 34.4, -1.2, 1.3], UPPER, PLANE - 1),
    {
      kind: 'block', z0: PLANE - 1, z: PLANE, colour: 'steel', receives: true, wall: 3.4,
      half: [...curve([[31.15, 0], [31.16, 1.1], [31.4, 1.8], [32, 2.18], [32.8, 2.23]], 4), [33.75, 2.22], [34.6, 1.45], ...curve([[34.6, 1.45], [34.95, 0.95], [35.15, 0.45], [35.2, 0]], 4)],
    },
    { kind: 'mast', x: 32.95, y: 0.05, legs: [], z: 74, platform: 0.2, platformZ: 70 },
    { kind: 'jib', from: [32.6, 0], to: [28.1, -2.55], z: PLANE + 6, width: 0.3 },
    { kind: 'block', circle: [32, 1.1, 0.24], z0: PLANE, z: PLANE + 4, colour: 'upper' },
    box([30.7, 33.4, 1, 1.2], PLANE + 4, PLANE + 5.4),
    ...[-0.93, 1.05].map((y): Part => ({ kind: 'block', circle: [33.95, y, 0.28], z0: PLANE, z: PLANE + 5.4, colour: 'upperLight' })),
    // The boat inboard to port, the torpedo davits, and depth charges in their racks either side.
    ...boat(35.15, -2.9, UPPER + 3, 13.8, 4.4, { aft: true, square: true }),
    { kind: 'block', circle: [33.6, -3.87, 0.33], z0: UPPER, z: UPPER + 7, colour: 'steel' },
    { kind: 'jib', from: [33.6, -3.87], to: [33.6, -5], z: UPPER + 7, width: 0.2 },
    { kind: 'block', circle: [33.55, 4.02, 0.33], z0: UPPER, z: UPPER + 7, colour: 'steel' },
    { kind: 'jib', from: [33.55, 4.02], to: [32.1, 4.02], z: UPPER + 7, width: 0.2 },
    { kind: 'block', poly: [[31.4, -3.05], [31.7, -3.6], [33.9, -2.5], [33.6, -1.95]], z0: UPPER, z: UPPER + 1.6, colour: 'upper' },
    { kind: 'block', poly: [[31.85, 2.5], [32.05, 1.95], [34.3, 2.9], [34.05, 3.45]], z0: UPPER, z: UPPER + 1.6, colour: 'upper' },
    round(40.35, -1.4, UPPER, 0.2, 5), round(40.4, 1.8, UPPER, 0.2, 5), round(41.65, 1, UPPER, 0.36, 9),
    ...winch(43.6, -3.2, UPPER, 2.6, 2.2),
    // The after funnel and the fore funnel, raked, on their casings, with the floats against them.
    { kind: 'block', half: curve([[43.35, 0.05], [43.5, 0.6], [43.95, 1], [44.8, 1.1], [46, 1.1], [46.75, 0.95], [47.25, 0.55], [47.4, 0]], 4), z0: UPPER, z: UPPER + 7, colour: 'upper' },
    { kind: 'funnel', oval: [43.75, 46.5, -0.95, 1.2], z: 33.6, grating: true },
    ...float(45.35, -1.42, UPPER + 5, 11.5, 1.6), ...float(45.35, 1.62, UPPER + 5, 11.5, 1.6),
    { kind: 'block', half: curve([[56.9, 0.05], [57.05, 0.6], [57.6, 1.05], [58.6, 1.15], [60, 1.15], [60.8, 0.95], [61.2, 0.5], [61.3, 0]], 4), z0: UPPER, z: UPPER + 7, colour: 'upper' },
    { kind: 'funnel', oval: [57.3, 59.95, -0.95, 1.25], z: 39.2, grating: true },
    // Between the funnels: a searchlight platform across her at each end, one light to each side, and the 75 mm gun's round platform.
    ...[47.55, 54.55].map((x): Part => box([x + 0.4, x + 1, -1.4, 1.6], UPPER, LIGHTS - 1)),
    { kind: 'block', poly: pad([47.3, 49.1, -3.08, 3.3], 0.42), z0: LIGHTS - 1, z: LIGHTS, colour: 'steel', receives: true, wall: 3 },
    { kind: 'searchlight', x: 48.15, y: 2.35, r: 0.52, z: LIGHTS + 5 },
    { kind: 'block', poly: pad([54.3, 56.1, -3.05, 3.42], 0.42), z0: LIGHTS - 1, z: LIGHTS, colour: 'steel', receives: true, wall: 3 },
    { kind: 'searchlight', x: 55.15, y: -2.05, r: 0.52, z: LIGHTS + 5 },
    box([49.6, 53.7, -1.2, 1.5], UPPER, MIDSHIPS - 1),
    { kind: 'block', poly: disc(51.75, 0.12, 2.42), z0: MIDSHIPS - 1, z: MIDSHIPS, colour: 'steel', receives: true, wall: 3.2 },
    ...openMount(51.7, 0.12, MIDSHIPS, 180, { calibreIn: 3, barrelFt: 11, baseFt: 2.8 }),
    ...[-0.62, 0.86].map((y): Part => box([51.05, 51.45, y - 0.18, y + 0.18], MIDSHIPS, MIDSHIPS + 2.4)),
    // The four 40 mm on the deck, two to a side.
    ...[45.9, 50.6].flatMap((x): Part[] => [-3.34, 3.58].flatMap((y): Part[] => [...light(x, y, UPPER, 0, { barrelFt: 6.4 }), round(x - 0.3, y - 0.5, UPPER, 0.14, 3), round(x - 0.3, y + 0.5, UPPER, 0.14, 3)])),
    ...bitts(47.15, -3.95, UPPER, { lengthFt: 2.6 }), ...bitts(47.15, 4.3, UPPER, { lengthFt: 2.6 }),
    { kind: 'block', circle: [56.55, -3.4, 0.3], z0: UPPER, z: UPPER + 4, colour: 'upperLight' },
    { kind: 'block', circle: [56.5, 3.95, 0.3], z0: UPPER, z: UPPER + 4, colour: 'upperLight' },
    // The boats under their davits.
    ...boat(60.45, -3.12, UPPER + 7, 23, 5.6, { square: true }), ...boat(60.4, 3.4, UPPER + 7, 23, 5.6, { square: true }),
    // The house at the break of the forecastle, and the depth charge gear and bitts abreast it.
    { kind: 'block', half: [[62.1, 0], [62.1, 1.35], [64.9, 1.86], [67.4, 1.86], [67.4, 0]], z0: UPPER, z: 18.4, colour: 'upper', receives: true },
    box([63, 64.6, -0.55, 0.72], 18.4, 19.4, 'steel'),
    round(62.4, 0.08, 18.4, 0.17, 8),
    ...[-3.6, 4.05].flatMap((y): Part[] => [box([65.15, 65.95, y - 0.25, y + 0.25], UPPER, UPPER + 1.6), round(65, y, UPPER, 0.18, 3.4)]),
    { kind: 'mast', x: 66.95, y: 0.08, legs: [[65.6, -1.7], [65.6, 1.85]], z: 96, platform: 0.3, platformZ: 52 },
    // The bridge: its house and wings, No. 2 gun's platform before it, the wheelhouse, and the upper bridge.
    { kind: 'block', half: [[68.2, 0], [68.2, 2.05], [74.3, 2.05], [75.4, 2.15], [79.2, 2.15], [81.4, 1], [81.4, 0]], z0: FORECASTLE, z: PLATFORM - 0.8, colour: 'upper' },
    { kind: 'block', half: [[69.1, 0], [69.1, 4.3], [71, 4.35], [74.3, 2.75], [74.3, 0]], z0: PLATFORM + 2.8, z: PLATFORM + 3.8, colour: 'steel', receives: true, wall: 3.2 },
    ...[-3.35, 3.7].map((y): Part => ({ kind: 'block', circle: [69.8, y, 0.32], z0: PLATFORM + 3.8, z: PLATFORM + 7.4, colour: 'upperLight' })),
    ...[-3.9, 4.08].map((y): Part => ({ kind: 'searchlight', x: 70.4, y, r: 0.24, z: PLATFORM + 7 })),
    {
      kind: 'deck', id: 'gun2', surface: 'steel', z0: PLATFORM - 1, z: PLATFORM,
      half: [[74.2, 0], [74.2, 2.1], ...curve([[74.2, 2.1], [75.2, 2.62], [76.4, 3.22], [77.4, 3.58], [78.3, 3.68], [79.3, 3.52], [80.3, 3.02], [81.6, 2.02]], 4), [81.6, 0]],
    },
    { kind: 'block', half: [[80.6, 0], [80.6, 2.8], [84.6, 1.05], [84.6, 0]], z0: PLATFORM - 0.8, z: PLATFORM - 0.2, colour: 'steel', receives: true },
    ...openMount(78.1, 0.03, PLATFORM, 0, { calibreIn: 4.7, barrelFt: 19, baseFt: 3 }),
    ...[-0.72, 0.78].map((y): Part => box([77, 77.45, y - 0.2, y + 0.2], PLATFORM, PLATFORM + 2.4)),
    { kind: 'block', half: [[68.6, 0], [68.6, 2.05], [73.9, 2.05], [74.3, 1.6], [74.3, 0]], z0: PLATFORM + 3, z: BRIDGE - 1, colour: 'upper' },
    {
      kind: 'block', z0: BRIDGE - 1, z: BRIDGE, colour: 'steel', receives: true, wall: 3.6,
      half: [[67.85, 0], [67.85, 1.85], [68.1, 2.1], [73.9, 2.2], ...curve([[73.9, 2.2], [74.35, 2.05], [74.75, 1.45], [75, 0.75], [75.1, 0]], 4)],
    },
    { kind: 'block', poly: pad([67.45, 71.3, -1.02, 1.14], 1.07), z0: BRIDGE, z: BRIDGE + 5, colour: 'steel', receives: true, wall: 3 },
    { kind: 'searchlight', x: 68.25, y: 0.1, r: 0.36, z: BRIDGE + 9 },
    round(69.25, 0.06, BRIDGE + 5, 0.18, 3.4), { kind: 'block', circle: [70.35, 0.06, 0.32], z0: BRIDGE + 5, z: BRIDGE + 10, colour: 'upperLight' },
    round(71.75, -1.62, BRIDGE, 0.26, 4), round(71.75, 1.8, BRIDGE, 0.26, 4),
    { kind: 'block', half: [[75, 0], [75, 0.82], [73.7, 0.82], ...curve([[73.7, 0.82], [73.35, 0.62], [73.12, 0.3], [73.08, 0]], 3)], z0: BRIDGE, z: BRIDGE + 3.4, colour: 'steel', receives: true, wall: 1.6 },
    { kind: 'block', circle: [73.95, 0.03, 0.3], z0: BRIDGE + 3.4, z: BRIDGE + 5.6, colour: 'upper' },
    { kind: 'block', poly: [[72.4, -0.36], [72.42, -0.14], [75.3, 0.38], [75.3, 0.16]], z0: BRIDGE + 5.6, z: BRIDGE + 6.8, colour: 'upperLight' },
    // The forecastle: No. 1 gun before the screen, the breakwater, the capstans, the cables and the anchors on their beds.
    shielded(85.1, FORECASTLE + 1, 0, SHIELD),
    box([84.6, 84.75, -4, 4], FORECASTLE, FORECASTLE + 3, 'steel'),
    ...bitts(82.4, -3.88, FORECASTLE, { lengthFt: 2.8 }), ...bitts(82.3, 3.96, FORECASTLE, { lengthFt: 2.8 }),
    ...[-0.88, 0.92].flatMap((y): Part[] => [
      { kind: 'block', circle: [90.35, y, 0.3], z0: FORECASTLE + 1.4, z: FORECASTLE + 4.4, colour: 'upperLight' },
      { kind: 'chain', on: 'bow', points: [[90.6, y], [94.6, y]] },
      box([94.4, 95.3, y - 0.18, y + 0.18], FORECASTLE + 1.4, FORECASTLE + 3.2),
      { kind: 'block', poly: pad([95.75, 97.55, y - 0.4, y + 0.36], 0.37), z0: FORECASTLE + 1.4, z: FORECASTLE + 1.9, colour: 'steel', receives: true },
      box([96, 97.2, y - 0.07, y + 0.05], FORECASTLE + 1.9, FORECASTLE + 2.6),
    ]),
    ...[-1.45, 1.5].map((y): Part => box([93.95, 94.55, y - 0.2, y + 0.2], FORECASTLE + 1.4, FORECASTLE + 3.4)),
    round(93.15, 0.02, FORECASTLE + 1.4, 0.24, 2.4),
    ...bitts(90.75, -3.12, FORECASTLE + 1.4, { lengthFt: 2.8 }), ...bitts(90.7, 3.18, FORECASTLE + 1.4, { lengthFt: 2.8 }),
    round(77.2, -4.03, FORECASTLE, 0.2, 5), round(77.15, 4.22, FORECASTLE, 0.2, 5),
  ],
}
