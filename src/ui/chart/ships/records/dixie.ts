import type { Part, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The Dixie class of destroyer tender, from the general plans of USS Yosemite (AD-19; US Navy, BuShips no.
 * AD19-S0103-63960; `art/plans/README.md`), at an eighth of an inch to the foot: the main, upper and superstructure
 * decks (sheets 4, 7 and 6) read over a grid of hundredths of her length, and her outboard profile (sheet 3) for the
 * heights. Yosemite's own sheet of her bridges isn't with them, so the bridge deck and the pilot house's top are her
 * sister Prairie's (sheet 5 of her booklet, 1968).
 *
 * Those plans are of the ships after their refits of the 1960s, when a helicopter deck and its hangar took the place of
 * the after guns. She is drawn as she was in July 1944, and what had changed is put back from two photographs of
 * Yosemite that year (NH 124515, from the air on her port bow, and 19-LCM-AD19-4) and one of Prairie from astern in
 * 1956: four 5-inch in houses, two forward and two aft, the light guns' tubs, the radar's tower and the bigger boats.
 */
const FT = 530.5
const { bitts, boat, float, house5, light, multiple, winch } = fittings(FT)
const MAIN = 23
const UPPER = 31.5
const SUPER = 39.5
const BRIDGE = 48
const TOP = 56.5
const REFIT = { plan: 'differs', source: 'USS Yosemite (AD-19), 23 July 1944, NH 124515', drawn: 'as rebuilt with a helicopter deck and hangar' } as const

/** A light mount in a splinter-shielded tub on its support. */
function tub(x: number, y: number, r: number, z0: number, z: number): Part {
  return { kind: 'block', circle: [x, y, r], z0, z, colour: 'steel', receives: true, wall: 3.6, mirror: true }
}

export const dixie: ShipRecord = {
  name: 'Dixie class',
  asOf: 'Yosemite in July 1944',
  planLengthFt: FT,
  hull: curve([
    [0, 0], [0.12, 0.9], [0.5, 1.72], [1.2, 2.5], [2.2, 3.16], [3.5, 3.76], [5, 4.27], [7.5, 4.9], [10, 5.38], [13, 5.76], [17, 6.12], [21, 6.38], [26, 6.6], [32, 6.76], [40, 6.86], [50, 6.86],
    [56, 6.76], [62, 6.58], [68, 6.28], [74, 5.88], [79, 5.44], [83, 4.94], [87, 4.28], [90, 3.68], [93, 2.92], [95.5, 2.14], [97.5, 1.4], [99, 0.68], [99.75, 0.2], [100, 0],
  ], 3),
  hullZ: 22,
  parts: [
    { kind: 'deck', id: 'main', surface: 'steel', z0: 20, z: MAIN, hull: { from: 0, to: 60, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 20, z: UPPER + 1.5, hull: { from: 74.5, to: 100, inset: 0.12 } },
    // Astern, on the main deck: the bitts, the capstans and the lockers abaft the house.
    ...bitts(2.6, 2.4, MAIN, { mirror: true }),
    { kind: 'block', rect: [4.55, 5.5, -2.5, 2.4], z0: MAIN, z: UPPER - 1, colour: 'upper' },
    { kind: 'block', half: [[5.4, 0], [5.4, 1.7], [9, 3.6], [11, 4.2], [16, 4.65], [75, 4.75], [75, 0]], z0: MAIN, z: UPPER - 1, colour: 'upper' },
    // The upper deck, out to her sides, with No. 4 gun on its rounded after end.
    {
      kind: 'block', z0: UPPER - 1.2, z: UPPER, colour: 'steel', receives: true,
      half: [...curve([[4.3, 0], [4.45, 1.4], [4.95, 2.6], [5.9, 3.62], [7.2, 4.4], [9, 4.98]]), ...curve([[10, 5.24], [13, 5.62], [17, 5.98], [21, 6.24], [26, 6.46], [32, 6.62], [40, 6.72], [50, 6.72], [56, 6.62], [62, 6.44], [68, 6.14], [75, 5.68]]), [75, 0]],
      offPlan: { ...REFIT, what: 'Her upper deck ran out rounded under No. 4 gun; the plan has the helicopter deck over it.' },
    },
    { ...house5(8.9, UPPER, 180), offPlan: { ...REFIT, what: 'No. 4 5-inch mount, taken out for the helicopter deck.' } } as Part,
    ...bitts(13.2, 5.05, UPPER, { mirror: true }),
    {
      kind: 'block', z0: UPPER, z: 43.4, colour: 'upper', receives: true,
      half: [...curve([[11.1, 0], [11.25, 1.05], [11.75, 1.95], [12.6, 2.55], [13.7, 2.8]]), [18.6, 2.8], [18.6, 0]],
      offPlan: { ...REFIT, what: 'The house that carried No. 3 gun and the after director; the hangar stands there on the plan.' },
    },
    { ...house5(14.4, 43.4, 180), offPlan: { ...REFIT, what: 'No. 3 5-inch mount, over No. 4.' } } as Part,
    { kind: 'tub', x: 17.45, y: 0, r: 0.72, z0: 43.4, z: 53.5, offPlan: { ...REFIT, what: 'The after gun director.' } },
    // The superstructure deck, its house and the boats' stowage between the funnels and abaft them.
    { kind: 'block', half: [[17.8, 0], [17.8, 4.7], [24.5, 4.75], [75, 4.75], [75, 0]], z0: UPPER, z: SUPER - 1, colour: 'upper' },
    {
      kind: 'block', z0: SUPER - 1.2, z: SUPER, colour: 'steel', receives: true,
      half: [
        [17.6, 0], [17.6, 5.98], ...curve([[17.6, 5.98], [21, 6.26], [26, 6.5], [32, 6.68], [40, 6.78], [50, 6.78], [56, 6.7], [62, 6.54], [68, 6.26], [75, 5.94]]),
        ...curve([[75.35, 5.92], [75.9, 5.72], [76.32, 5.3], [76.52, 4.7]]), [76.55, 2.78], ...curve([[80, 2.78], [81.15, 2.52], [82.05, 1.86], [82.62, 0.96], [82.8, 0]]),
      ],
    },
    { kind: 'block', half: [[75, 0], [75, 2.4], [80, 2.4], [81.6, 1.6], [82.2, 0]], z0: UPPER, z: SUPER - 0.8, colour: 'upper' },
    tubPart(19, 5.35, 0.85, 'A 20 mm at the after corner of the superstructure deck.'),
    ...light(19, 5.35, SUPER + 1, 90, { barrelFt: 6, mirror: true }),
    tubPart(24.4, 5.2, 1.4, 'A 40 mm in its tub abaft the crane.'),
    ...multiple(24.4, 5.2, SUPER + 1, 180, 2, { mirror: true }),
    ...boat(21.2, -2.75, SUPER + 1.6, 35, 9.4, { square: true }),
    ...boat(21.2, 2.75, SUPER + 1.6, 35, 9.4, { square: true }),
    { kind: 'block', rect: [25, 28.9, -0.42, 0.46], z0: SUPER, z: SUPER + 3, colour: 'steel' },
    { kind: 'block', rect: [21.95, 23.05, -0.5, 0.55], z0: SUPER, z: SUPER + 3, colour: 'steel' },
    // The two cranes on their machinery towers, their jibs stowed aft and inboard, and the mainmast between them.
    { kind: 'block', circle: [29.75, 5.12, 1.55], z0: SUPER, z: 60, colour: 'upper', mirror: true },
    { kind: 'block', circle: [29.75, 5.12, 1.22], z0: 60, z: 61, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', circle: [29.75, 5.12, 0.5], z0: 61, z: 88, colour: 'upperLight', mirror: true },
    { kind: 'jib', from: [28.5, 4.55], to: [20.4, 1.75], z: 53, width: 0.7 },
    { kind: 'jib', from: [28.5, -4.55], to: [20.4, -1.75], z: 53, width: 0.7 },
    { kind: 'mast', x: 29.95, y: 0, legs: [[32.35, -1.15], [32.35, 1.15]], z: 125, platform: 0.5, platformZ: 88 },
    { kind: 'block', rect: [32.25, 33.45, 3.2, 4.85], z0: SUPER, z: SUPER + 7.5, colour: 'upper', mirror: true },
    { kind: 'funnel', circle: [34.9, 0, 1.28], z: 79, grating: false },
    { kind: 'block', rect: [35.85, 36.8, -0.78, 0.78], z0: SUPER, z: SUPER + 7, colour: 'upper' },
    { kind: 'block', rect: [37.1, 40.15, -1.18, 1.18], z0: SUPER, z: SUPER + 3.4, colour: 'steel', receives: true },
    ...[37.85, 39.5].map((x): Part => ({ kind: 'block', rect: [x - 0.45, x + 0.45, 0.25, 0.98], z0: SUPER + 3.4, z: SUPER + 4.4, colour: 'upperLight', mirror: true })),
    ...winch(40.9, 0, SUPER, 2.4, 5.4),
    ...boat(38.4, -5.2, SUPER + 1.6, 50, 12.6, { square: true, mirror: true }),
    ...boat(38, -5.15, SUPER + 5, 26, 7, { mirror: true }),
    ...boat(38.4, 2.65, SUPER + 1.6, 40, 11.6, { square: true, mirror: true }),
    // Between the boats and the fore funnel: the 40 mm on their raised platforms and the directors beside them.
    { kind: 'block', circle: [44.9, 2.05, 1.2], z0: SUPER, z: 52, colour: 'steel', receives: true, wall: 3.6, mirror: true, offPlan: { ...REFIT, what: 'A 40 mm in a raised tub abaft the fore funnel.' } },
    ...multiple(44.9, 2.05, 52, 180, 2, { mirror: true }),
    { kind: 'tub', x: 44.9, y: 4.05, r: 0.72, z0: SUPER, z: 49, mirror: true, offPlan: { ...REFIT, what: 'The director beside each 40 mm tub.' } },
    ...boat(47.9, 5.45, SUPER + 3, 26, 7.2, { mirror: true }),
    ...float(53.4, 6.1, SUPER, 11, 5, { mirror: true }),
    // The house under the bridge, its top level with the bridge deck, the fore funnel in its casing, and the 40 mm abreast.
    {
      kind: 'block', z0: SUPER, z: BRIDGE, colour: 'upper', receives: true,
      half: [[46.4, 0], [46.4, 4.12], [70.4, 4.12], ...curve([[70.4, 4.12], [71.6, 3.86], [72.6, 3.32], [73.5, 2.38], [74.1, 1.2], [74.25, 0]])],
    },
    { kind: 'block', rect: [46.9, 49.75, -0.95, 0.95], z0: BRIDGE, z: 55, colour: 'upper' },
    { kind: 'funnel', circle: [47.85, 0, 1.28], z: 79, grating: false },
    ...[51.2, 53.4].map((x): Part => ({ kind: 'block', rect: [x - 0.45, x + 0.45, 1.3, 2.4], z0: BRIDGE, z: BRIDGE + 3, colour: 'upperLight', mirror: true })),
    tub(57.9, 5.35, 1.3, SUPER, 46.5),
    ...multiple(57.9, 5.35, 46.5, 0, 2, { mirror: true }),
    { kind: 'block', circle: [56.6, 6.45, 0.2], z0: SUPER, z: 62, colour: 'upperLight', mirror: true },
    // The radar's lattice tower with its two searchlights, and the lights on the house's after corners.
    { kind: 'mast', x: 57.85, y: 0, legs: [[56.6, -1.15], [56.6, 1.15], [59.1, -1.15], [59.1, 1.15]], z: 98, platform: 0.4, platformZ: 88 },
    { kind: 'block', circle: [57.85, 0, 1.3], z0: 74, z: 75.4, colour: 'steel', receives: true, wall: 3.6, offPlan: { ...REFIT, what: 'The platform on the tower, carrying two searchlights under the radar.' } },
    { kind: 'searchlight', x: 57.75, y: 0.68, r: 0.42, z: 81, mirror: true },
    { kind: 'searchlight', x: 59.6, y: 3.35, r: 0.46, z: 54, mirror: true },
    // The bridge deck and its wings, the pilot house, the forward director and the lights and mast on its top.
    {
      kind: 'block', z0: BRIDGE - 1.2, z: BRIDGE, colour: 'steel', receives: true, wall: 3.6,
      half: [
        [66.2, 0], [66.2, 5.3], ...curve([[66.2, 5.3], [66.32, 5.9], [66.72, 6.42], [67.2, 6.55], [68.35, 6.55], [68.9, 6.32], [69.6, 5.68], [71.3, 4.1], [72.6, 3.42], [73.4, 2.7], [73.95, 1.86], [74.25, 0.96], [74.35, 0]]),
      ],
    },
    { kind: 'block', half: [[61.3, 0], [61.3, 2.45], [71, 2.45], [71, 3.05], [72.9, 3.05], ...curve([[72.9, 3.05], [73.55, 2.2], [74, 1.15], [74.1, 0]])], z0: BRIDGE, z: TOP, colour: 'upper', receives: true, wall: 2.6 },
    { kind: 'mast', x: 64.6, y: 0, legs: [], z: 135, platform: 0.5, platformZ: 100 },
    { kind: 'searchlight', x: 63.4, y: 2.75, r: 0.52, z: 64, mirror: true },
    { kind: 'block', rect: [67.05, 68.35, -1.05, 1.1], z0: TOP, z: TOP + 6, colour: 'upper' },
    { kind: 'tub', x: 69.9, y: 0, r: 1, z0: TOP, z: 68 },
    { kind: 'tub', x: 69, y: 2.6, r: 0.6, z0: BRIDGE, z: 65, mirror: true, offPlan: { ...REFIT, what: 'A light gun director on each side of the forward 5-inch one.' } },
    ...light(72.6, 1.9, TOP, 90, { barrelFt: 6, mirror: true }),
    // Forward: the 20 mm at the corners of the superstructure deck, No. 2 gun on its rounded end, and No. 1.
    tubPart(75.4, 4.6, 1.15, 'A 40 mm at the forward corner of the superstructure deck.', SUPER + 3),
    ...multiple(75.4, 4.6, SUPER + 3, 0, 2, { mirror: true }),
    { ...house5(80, SUPER, 0), offPlan: { ...REFIT, what: 'No. 2 5-inch mount, over No. 1.' } } as Part,
    house5(86.9, UPPER + 1.5, 0),
    { kind: 'block', rect: [77.9, 79.6, 3.35, 4.3], z0: UPPER + 1.5, z: UPPER + 6, colour: 'upper' },
    { kind: 'block', rect: [76.2, 77.4, 3.2, 3.9], z0: UPPER + 1.5, z: UPPER + 7, colour: 'upper' },
    ...bitts(78.6, 5, UPPER + 1.5, { mirror: true }),
    ...bitts(85.9, 4.1, UPPER + 1.5, { mirror: true }),
    ...bitts(92.4, 2.7, UPPER + 3, { mirror: true }),
    { kind: 'block', circle: [90.15, 0.68, 0.46], z0: UPPER + 1.5, z: UPPER + 6, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [89.55, 1.62, 0.24], z0: UPPER + 1.5, z: UPPER + 4, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [91.3, 3.35, 0.42], z0: UPPER + 1.5, z: UPPER + 4, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'forecastle', points: [[90.2, -0.68], [95.4, -1]] },
    { kind: 'chain', on: 'forecastle', points: [[90.2, 0.68], [95.4, 1]] },
    { kind: 'block', rect: [94, 95.5, -0.24, 0.24], z0: UPPER + 1.5, z: UPPER + 3, colour: 'upperLight' },
  ],
}

function tubPart(x: number, y: number, r: number, what: string, z = SUPER + 1): Part {
  return { ...tub(x, y, r, SUPER - 1, z), offPlan: { ...REFIT, what } } as Part
}
