import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The Vulcan class repair ship, from the Historic American Engineering Record's drawings of USS Vulcan as she was in
 * 1941, traced in 2009 from her design's general arrangements (HAER VA-129, public domain, from the Internet Archive's
 * copy; `art/plans/README.md`): her main deck, and laid over it by her ends, the deck's joints and the side view, her
 * upper deck, superstructure deck, bridge and top of house; and her outboard profile for every height, floated at her
 * full load draught. Everything on her is read off the plans over a grid of hundredths of her length and laid back over
 * them.
 *
 * The light guns are the war's. The plan's eight 0.50-inch machine guns stand as 20 mm guns, and the photograph of
 * Vulcan leaving Norfolk in June 1943 (80-G-K-14776) gives the 40 mm in tubs beside the fore funnel, with 20 mm above
 * them in the place of the plan's searchlight towers. The after pair of 40 mm, before the after gun, is placed by
 * judgement. The patrol plane the plan stows on her deck is left out.
 */
const FT = 529.3
const { bitts, boat, float, house5, light, multiple } = fittings(FT)

/** Her main deck aft, upper deck, superstructure deck, bridge deck and top of house, feet above the waterline. */
const MAIN = 21.5
const UPPER = 30.5
const SUPER = 39
const BRIDGE = 49
const TOP = 58
const disc = (x: number, y: number, r: number): Point[] => Array.from({ length: 40 }, (_, i): Point => [x + r * Math.cos(i * Math.PI / 20), y + r * Math.sin(i * Math.PI / 20)])
/** A round gun tub on a platform. */
const tub = (x: number, y: number, r: number, z: number, mirror = true): Part => ({ kind: 'block', poly: disc(x, y, r), z0: z - 1, z: z + 0.6, colour: 'steel', receives: true, wall: 3.2, mirror })

export const vulcan: ShipRecord = {
  name: 'Vulcan class',
  asOf: 'Vulcan, 1941, with the light guns of 1943',
  planLengthFt: FT,
  hull: [
    [0, 0.35], [0.08, 0.75], [0.25, 1.16], [0.5, 1.5], [1, 1.97], [1.5, 2.37], [2, 2.7], [3, 3.28], [4, 3.74], [5, 4.09], [6, 4.38], [8, 4.85], [10, 5.23], [12, 5.53], [15, 5.87],
    [18, 6.11], [21, 6.31], [25, 6.52], [30, 6.7], [35, 6.8], [40, 6.84], [45, 6.85], [50, 6.84], [55, 6.82], [60, 6.77], [65, 6.63], [70, 6.35], [75, 5.96], [78, 5.66],
    [81, 5.27], [84, 4.82], [86, 4.51], [88, 4.21], [90, 3.92], [92, 3.55], [94, 3.08], [95, 2.8], [96, 2.47], [97, 2.05], [98, 1.52], [99, 0.88], [99.6, 0.42], [100, 0],
  ],
  hullZ: MAIN - 1,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 18, z: MAIN, hull: { from: 0, to: 10.2, inset: 0.12 } },
    // The towing engine in its well on the fantail, with the bitts and chocks round it.
    { kind: 'block', rect: [3.7, 6.2, -1.1, 1.1], z0: MAIN, z: MAIN + 0.6, colour: 'steel', receives: true },
    { kind: 'block', rect: [4.15, 5.45, -0.55, 0.55], z0: MAIN, z: MAIN + 3.6, colour: 'upper' },
    { kind: 'block', rect: [5.45, 5.75, -1, 1], z0: MAIN, z: MAIN + 4.4, colour: 'upperLight' },
    { kind: 'block', rect: [1.6, 2.4, -0.98, -0.28], z0: MAIN, z: MAIN + 2.6, colour: 'upper' },
    { kind: 'block', poly: [[2, 1.85], [2.3, 1.55], [3.35, 2.25], [3.05, 2.72]], z0: MAIN, z: MAIN + 1.2, colour: 'steel', mirror: true },
    { kind: 'block', circle: [2.4, 2, 0.2], z0: MAIN, z: MAIN + 3.4, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [2.95, 2.37, 0.2], z0: MAIN, z: MAIN + 3.4, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [3.18, 1.12, 0.15], z0: MAIN, z: MAIN + 2.4, colour: 'upperLight', mirror: true },
    // The upper deck, from its after edge to the forecastle, planked as far as the breakwater and steel before it.
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 18, z: UPPER, hull: { from: 6.2, to: 78, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 18, z: UPPER + 2.4, hull: { from: 77.9, to: 89.25, inset: 0.12 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 18, z: UPPER + 3.8, hull: { from: 89.2, to: 99.95, inset: 0.12 } },
    house5(8.05, UPPER, 180),
    { kind: 'block', half: [[10.75, 0], [10.75, 1.3], [13.1, 4.35], [26, 5.2], [57.6, 5.45], [58.6, 5.4], [66, 5.1], [71, 4.7], [77.1, 4], [77.1, 2.88], [80.2, 2.88], [81.75, 1.3], [81.75, 0]], z0: UPPER, z: SUPER - 0.8, colour: 'upper' },
    // The superstructure deck, with the after gun's end squared off and No. 2 gun's end run forward.
    {
      kind: 'deck', id: 'super', surface: 'planking', z0: SUPER - 1, z: SUPER,
      half: [
        [10.75, 0], [10.75, 1.2], [14.2, 5.72], [18, 6.02], [22, 6.28], [26.5, 6.5], [32, 6.68], [38, 6.76], [48, 6.8], [58, 6.76], [64, 6.62], [70, 6.28], ...curve([[74.5, 5.92], [75.8, 5.72], [76.75, 5.15], [77.05, 4.4]], 4),
        [77.05, 2.72], [79.75, 2.72], [81.8, 1.3], [81.8, 0],
      ],
    },
    house5(13.4, SUPER, 180),
    { kind: 'block', rect: [17.75, 19.25, -0.68, 0.68], z0: SUPER, z: SUPER + 3, colour: 'upper' },
    { kind: 'block', rect: [19.85, 20.85, -0.45, 0.45], z0: SUPER, z: SUPER + 7, colour: 'upper' },
    { kind: 'mast', x: 22.1, y: 0, legs: [], z: 118, platform: 0.2, platformZ: 100 },
    { kind: 'block', circle: [21.4, 0, 0.62], z0: 55, z: 57, colour: 'steel', receives: true },
    { kind: 'searchlight', x: 21.4, y: 0, r: 0.36, z: 61 },
    { kind: 'block', rect: [23.45, 25.7, -0.72, 0.72], z0: SUPER, z: SUPER + 8, colour: 'upper' },
    ...float(24.1, -5.05, SUPER, 10, 5.6), ...float(24.1, 5.05, SUPER, 10, 5.6),
    ...[2.1].flatMap((y): Part[] => [tub(19.7, y, 0.8, SUPER), ...light(19.7, y, SUPER, 180, { mirror: true })]),
    ...[4].flatMap((y): Part[] => [tub(21.7, y, 1.1, SUPER), ...multiple(21.7, y, SUPER, 180, 2, { lengthFt: 6, widthFt: 6, depthFt: 6, mirror: true })]),
    // The boats: two 35-foot boats outside, two 50-foot launches with 40-foot launches in them, and those forward of the cranes.
    ...boat(29.4, 5.3, SUPER + 3, 35, 9.4, { mirror: true, square: true }),
    ...boat(29.8, 2.6, SUPER + 1, 50, 13, { mirror: true, square: true }),
    ...boat(29.4, 2.6, SUPER + 5, 40, 11, { mirror: true, square: true }),
    ...boat(40.2, 2.65, SUPER + 1, 30, 8.4),
    ...boat(44.2, 5.35, SUPER + 1, 35, 9),
    ...boat(50.4, 7.1, SUPER - 3, 26, 7, { mirror: true }),
    { kind: 'block', rect: [30.4, 34.5, -0.58, 0.58], z0: SUPER, z: SUPER + 1.6, colour: 'upper' },
    { kind: 'block', rect: [35, 36.85, -1.88, -1.25], z0: SUPER, z: SUPER + 1.6, colour: 'upper' },
    { kind: 'block', rect: [38.4, 39.3, -0.78, 0.78], z0: SUPER, z: SUPER + 4, colour: 'upper' },
    { kind: 'block', rect: [40.75, 44.55, -0.92, 0.95], z0: SUPER, z: SUPER + 1.6, colour: 'upper' },
    { kind: 'block', rect: [44.9, 47, -5.05, -3], z0: SUPER, z: SUPER + 3, colour: 'upper' },
    { kind: 'block', rect: [44.9, 47, 2.35, 4.4], z0: SUPER, z: SUPER + 3, colour: 'upper' },
    { kind: 'block', rect: [53.4, 54.9, -5.45, -4.65], z0: SUPER, z: SUPER + 3, colour: 'upper' },
    // The after funnel, and the two king posts with their cranes stowed forward.
    { kind: 'block', capsule: [35.6, 38.15, -0.82, 0.82], z0: SUPER, z: SUPER + 3, colour: 'upper' },
    { kind: 'funnel', oval: [35.25, 37.85, -0.72, 0.72], z: 78, grating: true, blackTop: true },
    { kind: 'block', circle: [38, 4.95, 1.58], z0: 50, z: 53, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', circle: [38, 4.95, 0.52], z0: SUPER, z: 84, colour: 'upperLight', mirror: true },
    { kind: 'jib', from: [38, -5.45], to: [52.4, -6.4], z: 62, width: 0.42 },
    { kind: 'jib', from: [38, -4.7], to: [48.6, -5.9], z: 62, width: 0.42 },
    { kind: 'jib', from: [38, 4.7], to: [48.6, 3.4], z: 62, width: 0.42 },
    { kind: 'jib', from: [38, 5.4], to: [48.6, 4], z: 62, width: 0.42 },
    // The shops under the bridge, and the bridge deck over them, run out to its wings.
    { kind: 'block', half: [[58.25, 0], [58.25, 5.45], [65, 5.2], [70.5, 4.85], ...curve([[70.5, 4.85], [73, 4.1], [74.6, 2.7], [75.3, 1.3], [75.5, 0]], 4)], z0: SUPER, z: BRIDGE - 0.8, colour: 'upper' },
    {
      kind: 'deck', id: 'bridge', surface: 'planking', z0: BRIDGE - 1, z: BRIDGE,
      half: [[57.6, 0], [57.6, 4.55], [58.25, 5.35], [63.6, 5.27], [67.45, 5.1], [67.45, 6.32], [68.5, 6.32], [71.3, 4.85], ...curve([[71.3, 4.85], [72.7, 4.45], [73.9, 3.6], [74.75, 2.3], [75.25, 1], [75.35, 0]], 4)],
    },
    { kind: 'block', poly: [[67.45, 6.32], [68.5, 6.32], [71.3, 4.85], [71.3, 4.7], [68.5, 6.12], [67.45, 6.12]], z0: BRIDGE, z: BRIDGE + 4.2, colour: 'upper', mirror: true },
    { kind: 'block', half: [[58.15, 0], [58.15, 2.85], [71.3, 2.85], [72.95, 3.5], ...curve([[72.95, 3.5], [74, 3.35], [74.75, 2.3], [75.25, 1], [75.35, 0]], 4)], z0: BRIDGE, z: TOP - 0.8, colour: 'upper' },
    { kind: 'searchlight', x: 68.85, y: 5.25, r: 0.32, z: BRIDGE + 6, mirror: true },
    { kind: 'block', circle: [68.05, 5.95, 0.2], z0: BRIDGE, z: BRIDGE + 5, colour: 'upperLight', mirror: true },
    // The 40 mm in tubs on the bridge deck beside the funnel.
    tub(61.4, 4.5, 1.15, BRIDGE + 1),
    ...multiple(61.4, 4.5, BRIDGE + 1, 0, 2, { lengthFt: 6, widthFt: 6, depthFt: 6, mirror: true }),
    // The top of the house, with the fore funnel, 20 mm on their raised seats, the foremast, the director, and the rangefinder.
    {
      kind: 'deck', id: 'top', surface: 'planking', z0: TOP - 1, z: TOP,
      half: [[58.25, 0], [58.25, 2.75], [71.25, 2.75], [71.25, 4.45], [71.4, 4.6], ...curve([[72.1, 4.6], [73.1, 4.05], [74.1, 3], [74.95, 1.55], [75.25, 0]], 5)],
    },
    { kind: 'block', half: [[57.95, 0], [57.95, 0.55], [58.6, 0.85], [59.9, 0.85], ...curve([[59.9, 0.85], [60.45, 0.6], [60.7, 0]], 3)], z0: BRIDGE, z: TOP + 3, colour: 'upper' },
    { kind: 'funnel', oval: [57.7, 60.4, -0.72, 0.72], z: 82, grating: true, blackTop: true },
    { kind: 'block', poly: disc(61.9, 1.75, 0.85), z0: TOP, z: TOP + 5.6, colour: 'steel', receives: true, wall: 3.2, mirror: true },
    ...light(61.9, 1.75, TOP + 5, 90),
    ...light(61.9, -1.75, TOP + 5, 270),
    { kind: 'mast', x: 65.1, y: 0, legs: [], z: 140, platform: 0.52, platformZ: 98 },
    { kind: 'block', circle: [66.6, 0, 0.18], z0: TOP, z: TOP + 5, colour: 'upperLight' },
    { kind: 'block', circle: [70, 0, 0.95], z0: TOP, z: TOP + 9.6, colour: 'upper' },
    { kind: 'block', half: [[69.25, 0], [69.25, 0.6], [69.6, 0.88], [70.45, 0.88], [70.95, 0.55], [70.95, 0]], z0: TOP + 9, z: TOP + 15, colour: 'upperLight' },
    { kind: 'block', rect: [69.7, 70.1, -1.6, 1.6], z0: TOP + 11, z: TOP + 13, colour: 'upperLight' },
    { kind: 'block', circle: [72.6, 0, 0.18], z0: TOP, z: TOP + 5, colour: 'upperLight' },
    { kind: 'block', circle: [74.35, 0, 0.24], z0: TOP, z: TOP + 4.4, colour: 'upper' },
    { kind: 'block', rect: [74.24, 74.46, -0.85, 0.85], z0: TOP + 4, z: TOP + 5.4, colour: 'upperLight' },
    ...[[71.9, 3.85], [73.6, 2.5]].flatMap(([x, y]) => light(x!, y!, TOP, 20, { mirror: true })),
    // No. 2 gun at the superstructure deck's end, the cranes, paravanes and No. 1 gun on the forecastle.
    house5(79.55, SUPER, 0),
    { kind: 'block', circle: [81.25, 3.08, 0.42], z0: UPPER, z: UPPER + 8, colour: 'upper', mirror: true },
    { kind: 'jib', from: [81.25, 3.08], to: [77.6, 3.85], z: UPPER + 12, width: 0.24, },
    { kind: 'jib', from: [81.25, -3.08], to: [77.6, -3.85], z: UPPER + 12, width: 0.24 },
    { kind: 'block', rect: [82.5, 83.3, -1.35, 0.05], z0: UPPER, z: UPPER + 6, colour: 'upper' },
    { kind: 'block', capsule: [83, 84.7, 2.28, 2.62], z0: UPPER, z: UPPER + 4.6, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [84.55, 85, 1.92, 2.98], z0: UPPER, z: UPPER + 5, colour: 'upperLight', mirror: true },
    house5(87, UPPER + 2.4, 0),
    ...bitts(80.5, 5.05, UPPER + 2.4, { mirror: true }),
    ...bitts(86.45, 4.2, UPPER + 2.4, { mirror: true }),
    { kind: 'block', half: [[89.15, 0], [89.15, 3.95], [89.35, 3.95], [89.35, 0]], z0: UPPER, z: UPPER + 6.6, colour: 'upper' },
    // The windlass's wildcats and capstans, and the cables to the hawse pipes.
    { kind: 'block', poly: [[89.95, 0.3], [91.4, 0.36], [91.35, 0.72], [90.9, 1.02], [90.1, 1.02], [89.7, 0.66]], z0: UPPER + 3.6, z: UPPER + 5, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', circle: [90.3, 0.64, 0.36], z0: UPPER + 4, z: UPPER + 7.4, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [90.02, 1.37, 0.3], z0: UPPER + 3.6, z: UPPER + 7, colour: 'upperLight', mirror: true },
    ...bitts(91.25, 3.42, UPPER + 3.8, { lengthFt: 5.4, mirror: true }),
    ...[94.2, 95.05].map((x): Part => ({ kind: 'block', rect: [x - 0.3, x + 0.3, -0.24, 0.24], z0: UPPER + 3.6, z: UPPER + 5.4, colour: 'upper' })),
    { kind: 'chain', on: 'bow', points: [[91.1, 0.66], [94.8, 1.02]] },
    { kind: 'chain', on: 'bow', points: [[91.1, -0.66], [94.8, -1.02]] },
    { kind: 'block', poly: [[94.6, 0.88], [95.2, 0.86], [96.2, 1.12], [96.3, 1.3], [95.6, 1.32], [94.6, 1.16]], z0: UPPER + 3.6, z: UPPER + 5, colour: 'upperLight', mirror: true },
  ],
}
