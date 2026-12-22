import type { Part, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The Fulton class of submarine tender, from the general plans of USS Orion (AS-18; US Navy, BuShips no.
 * AS18-845-394599, corrected into the 1980s; `art/plans/README.md`), at a sixteenth of an inch to the foot: the main and
 * upper decks, the superstructure deck and the bridges (plates 5 to 7), read over a grid of hundredths of her length,
 * and her outboard profile for the heights.
 *
 * Those plans are of the ship with workshops built over the places of her after guns. She is drawn as the class was in
 * the war, and what had changed is put back from photographs: Sperry on her broadside, 24 July 1942 (NH 107759), for
 * where the after guns, the decks under them and the boats stood; Fulton from above her bow, 30 June 1944
 * (80-G-410711), for the bridge, the light guns and the forward 5-inch; and Fulton from overhead about 1960, for the
 * cranes and boats.
 */
const FT = 529.5
const { bitts, boat, float, house5, light, multiple, winch } = fittings(FT)
const MAIN = 23
const UPPER = 31.5
const SUPER = 40
const BRIDGE = 48.5
const TOP = 57
const BOW = 33
const SPERRY = { plan: 'differs', source: 'USS Sperry (AS-12), 24 July 1942, NH 107759', drawn: 'with workshops built over the after decks' } as const
const FULTON = { plan: 'added', source: 'USS Fulton (AS-11), 30 June 1944, 80-G-410711' } as const

export const fulton: ShipRecord = {
  name: 'Fulton class',
  asOf: 'Fulton in June 1944',
  planLengthFt: FT,
  hull: curve([
    [0, 0], [0.12, 0.9], [0.5, 1.72], [1.2, 2.5], [2.2, 3.14], [3.5, 3.72], [5, 4.22], [7.5, 4.86], [10, 5.34], [13, 5.74], [17, 6.12], [21, 6.4], [26, 6.62], [32, 6.78], [40, 6.88], [50, 6.88],
    [56, 6.78], [62, 6.62], [68, 6.34], [74, 5.98], [79, 5.55], [83, 5.06], [87, 4.42], [90, 3.84], [93, 3.08], [95.5, 2.3], [97.5, 1.5], [99, 0.72], [99.75, 0.22], [100, 0],
  ], 3),
  hullZ: 22,
  parts: [
    { kind: 'deck', id: 'main', surface: 'steel', z0: 20, z: MAIN, hull: { from: 0, to: 60, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 20, z: BOW, hull: { from: 75, to: 100, inset: 0.12 } },
    // Astern, on the main deck.
    ...bitts(3.4, 2.75, MAIN, { mirror: true }),
    { kind: 'block', circle: [1.7, 0.85, 0.4], z0: MAIN, z: MAIN + 4, colour: 'upperLight' },
    { kind: 'block', rect: [3.7, 5.6, -0.62, 0.7], z0: MAIN, z: MAIN + 5, colour: 'upper' },
    { kind: 'block', half: [[6.6, 0], [6.6, 3.3], [11, 3.95], [16, 4.5], [24, 5.2], [75, 5.2], [75, 0]], z0: MAIN, z: UPPER - 1, colour: 'upper' },
    // The upper deck, out to her sides, with No. 4 gun on its after end.
    {
      kind: 'block', z0: UPPER - 1.2, z: UPPER, colour: 'steel', receives: true,
      half: [...curve([[5.6, 0], [5.68, 1.5], [6, 2.85], [6.6, 3.78], [7.5, 4.4], [9, 4.9]]), ...curve([[10, 5.16], [13, 5.6], [17, 5.98], [21, 6.26], [26, 6.48], [32, 6.64], [40, 6.74], [50, 6.74], [56, 6.64], [62, 6.48], [68, 6.2], [75.5, 5.72]]), [75.5, 0]],
      offPlan: { ...SPERRY, what: 'The after end of the upper deck, open under No. 4 gun.' },
    },
    { ...house5(8.6, UPPER, 180), offPlan: { ...SPERRY, what: 'No. 4 5-inch mount.' } } as Part,
    ...bitts(13.4, 5.05, UPPER, { mirror: true }),
    // The superstructure deck, carried aft under No. 3 gun over a house.
    { kind: 'block', half: [[11.2, 0], [11.2, 2.4], [12.6, 3.7], [24, 5.2], [76, 5.2], [76, 0]], z0: UPPER, z: SUPER - 1, colour: 'upper' },
    {
      kind: 'block', z0: SUPER - 1.2, z: SUPER, colour: 'steel', receives: true,
      half: [
        ...curve([[10.8, 0], [10.9, 1.3], [11.25, 2.5], [11.9, 3.5], [12.9, 4.25], [14.2, 4.8]]), ...curve([[15, 5.05], [17, 5.5], [21, 6.02], [26, 6.36], [32, 6.62], [40, 6.76], [50, 6.76], [56, 6.68], [62, 6.54], [68, 6.28], [75, 5.94]]),
        ...curve([[75.4, 5.92], [75.95, 5.7], [76.34, 5.28], [76.5, 4.7]]), [76.55, 2.78], ...curve([[79.6, 2.78], [80.85, 2.52], [81.85, 1.86], [82.45, 0.96], [82.65, 0]]),
      ],
      offPlan: { ...SPERRY, what: 'The after end of the superstructure deck, open round No. 3 gun; workshops stand on it on the plan.' },
    },
    { ...house5(14.2, SUPER, 180), offPlan: { ...SPERRY, what: 'No. 3 5-inch mount.' } } as Part,
    // The cranes on their towers, the boats abaft them, the mainmast and the hatches and house round it.
    { ...boat(22.4, -3.95, SUPER + 2, 40, 11.4, { square: true })[0]!, offPlan: { ...SPERRY, what: 'The boats abaft the cranes, further aft than on the plan.' } } as Part,
    ...boat(22.4, -3.95, SUPER + 2, 40, 11.4, { square: true }).slice(1),
    ...boat(22.4, 3.95, SUPER + 2, 40, 11.4, { square: true }),
    ...boat(22.6, -3.95, SUPER + 5.2, 26, 7, {}),
    ...boat(22.6, 3.95, SUPER + 5.2, 26, 7, {}),
    { kind: 'block', rect: [21.6, 22.8, -0.58, 0.58], z0: SUPER, z: SUPER + 3, colour: 'steel' },
    { kind: 'block', rect: [25.65, 27.85, -0.9, 0.85], z0: SUPER, z: SUPER + 2.4, colour: 'steel' },
    { kind: 'block', circle: [29.3, 5.12, 1.55], z0: SUPER, z: 66, colour: 'upper', mirror: true },
    { kind: 'block', circle: [29.3, 5.12, 1.24], z0: 66, z: 67, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', circle: [29.3, 5.12, 0.52], z0: 67, z: 90, colour: 'upperLight', mirror: true },
    { kind: 'jib', from: [30.5, 4.7], to: [39, 1.9], z: 56, width: 0.7 },
    { kind: 'jib', from: [30.5, -4.7], to: [39, -1.9], z: 56, width: 0.7 },
    { kind: 'mast', x: 29.4, y: 0, legs: [[31.4, -1.6], [31.4, 1.6]], z: 125, platform: 0.5, platformZ: 90 },
    { kind: 'block', rect: [30.15, 33.15, -2, 1.1], z0: SUPER, z: SUPER + 7.5, colour: 'upper' },
    { kind: 'block', rect: [31.95, 33.1, 1.32, 1.95], z0: SUPER, z: SUPER + 2.4, colour: 'steel' },
    // Between the funnels: the launches outboard, the motor boats inboard of them, and the boat shop with its light guns.
    { kind: 'funnel', oval: [33.75, 36.65, -0.84, 0.84], z: 70, grating: false },
    { kind: 'block', rect: [37.8, 41, -1.15, 0], z0: SUPER, z: SUPER + 3, colour: 'steel' },
    { kind: 'block', circle: [37.4, -0.95, 0.3], z0: SUPER, z: SUPER + 6, colour: 'upperLight' },
    ...boat(38.2, -5.15, SUPER + 1.6, 50, 12.6, { square: true, mirror: true }),
    ...boat(38.2, -5.1, SUPER + 5, 26, 7, { mirror: true }),
    ...boat(37.6, 2.65, SUPER + 1.6, 36, 10.4, { square: true, mirror: true }),
    { kind: 'block', rect: [41.75, 45.15, -3.7, 3.75], z0: SUPER, z: BRIDGE, colour: 'upper', receives: true },
    { kind: 'block', circle: [43.45, 2.3, 1.25], z0: BRIDGE - 1, z: BRIDGE + 1, colour: 'steel', receives: true, wall: 3.6, mirror: true, offPlan: { ...FULTON, what: 'A 40 mm in its tub on each side of the boat shop, about where the photographs show a mount.' } },
    ...multiple(43.45, 2.3, BRIDGE + 1, 180, 2, { mirror: true }),
    { kind: 'funnel', oval: [46.75, 49.65, -0.84, 0.84], z: 70, grating: false },
    { kind: 'block', rect: [47.3, 48.9, -1.35, 1.35], z0: SUPER, z: SUPER + 7, colour: 'upper' },
    ...boat(48.1, 5.65, SUPER + 3, 26, 7.2, { mirror: true }),
    { kind: 'block', rect: [51.5, 55.8, -0.6, 0.6], z0: SUPER, z: SUPER + 2.4, colour: 'steel' },
    ...winch(53.4, 4.1, SUPER, 7.5, 8.4, { mirror: true }),
    { kind: 'block', circle: [55.95, 3.98, 0.3], z0: SUPER, z: 74, colour: 'upperLight', mirror: true },
    ...float(52.2, 6, SUPER, 11, 5, { mirror: true }),
    // The house under the bridge, the towers of the radar and the searchlights on it.
    {
      kind: 'block', z0: SUPER, z: BRIDGE, colour: 'upper', receives: true,
      half: [[56.1, 0], [56.1, 4.05], [70.4, 4.05], ...curve([[70.4, 4.05], [71.6, 3.8], [72.6, 3.26], [73.5, 2.32], [74.1, 1.18], [74.25, 0]])],
    },
    { kind: 'block', rect: [57, 59.2, -1.7, 1.7], z0: BRIDGE, z: BRIDGE + 7.5, colour: 'upper', offPlan: { ...SPERRY, what: 'The house under the radar towers.' } },
    { kind: 'mast', x: 57.6, y: 0, legs: [[56.9, -0.85], [56.9, 0.85], [58.3, -0.85], [58.3, 0.85]], z: 98, platform: 0.4, platformZ: 90 },
    { kind: 'block', circle: [57.6, 0, 1], z0: 82, z: 83.4, colour: 'steel', receives: true, wall: 3.6, offPlan: { ...SPERRY, what: 'The taller radar tower.' } },
    { kind: 'block', circle: [59.4, 0, 0.85], z0: 70, z: 71.4, colour: 'steel', receives: true, wall: 3.6, offPlan: { ...SPERRY, what: 'The lower tower before it.' } },
    { kind: 'searchlight', x: 59.4, y: 0, r: 0.45, z: 77 },
    { kind: 'searchlight', x: 60.7, y: 2.9, r: 0.5, z: 57, mirror: true },
    { kind: 'block', rect: [62.5, 63.4, 1, 2.4], z0: BRIDGE, z: BRIDGE + 5, colour: 'upperLight', mirror: true },
    // The bridge deck and its wings, the pilot house, the director, the foremast and the light guns before and beside it.
    {
      kind: 'block', z0: BRIDGE - 1.2, z: BRIDGE, colour: 'steel', receives: true, wall: 3.6,
      half: [[65.45, 0], [65.45, 6.42], [68.1, 6.42], ...curve([[68.1, 6.42], [69.9, 4.72], [71.4, 3.96], [72.6, 3.3], [73.4, 2.52], [73.95, 1.6], [74.2, 0.8], [74.28, 0]])],
    },
    { kind: 'block', half: [[60, 0], [60, 2.9], [63.6, 2.9], [63.6, 2.45], [71, 2.45], [71, 2.95], [72.7, 2.95], ...curve([[72.7, 2.95], [73.4, 2.1], [73.9, 1.05], [74.05, 0]])], z0: BRIDGE, z: TOP, colour: 'upper', receives: true, wall: 2.6 },
    { kind: 'mast', x: 64.3, y: 0, legs: [], z: 138, platform: 0.5, platformZ: 98 },
    { kind: 'block', rect: [62.2, 63.6, -0.9, 0.9], z0: TOP, z: TOP + 8, colour: 'upper' },
    { kind: 'tub', x: 69.7, y: 0, r: 1, z0: TOP, z: 73, offPlan: { ...FULTON, what: 'The forward 5-inch director.' } },
    { kind: 'tub', x: 68.4, y: 1.75, r: 0.55, z0: TOP, z: 64, mirror: true, offPlan: { ...FULTON, what: 'A light gun director on each side of it.' } },
    { kind: 'searchlight', x: 67.4, y: 4.9, r: 0.46, z: 55, mirror: true },
    ...light(72.3, 1.75, TOP, 90, { barrelFt: 6, mirror: true }),
    { kind: 'block', circle: [75, 0, 1.15], z0: BRIDGE - 1.4, z: BRIDGE - 0.2, colour: 'steel', receives: true, wall: 3.6, offPlan: { ...SPERRY, what: 'The tub of the light guns before the pilot house.' } },
    ...light(75.1, 0.5, BRIDGE - 0.2, 20, { barrelFt: 6, mirror: true }),
    { kind: 'block', rect: [73, 76.1, 3.95, 5.75], z0: SUPER, z: SUPER + 1, colour: 'steel', receives: true, wall: 3.6, mirror: true, offPlan: { ...FULTON, what: 'The light guns in their screens at the forward corners of the superstructure deck.' } },
    ...multiple(74.5, 4.85, SUPER + 1, 0, 2, { mirror: true }),
    ...light(60.5, 5.8, SUPER, 90, { barrelFt: 6, mirror: true }),
    // Forward: No. 2 gun on the superstructure deck's rounded end, No. 1 below it, and the forecastle's gear.
    { ...house5(79.6, SUPER, 0), offPlan: { ...FULTON, what: 'No. 2 5-inch mount.' } } as Part,
    { ...house5(86.7, BOW, 0), offPlan: { ...FULTON, what: 'No. 1 5-inch mount.' } } as Part,
    { kind: 'block', circle: [81.45, 3.52, 0.86], z0: BOW, z: BOW + 2.4, colour: 'steel', mirror: true },
    { kind: 'block', circle: [81.45, 3.52, 0.3], z0: BOW + 2.4, z: BOW + 11, colour: 'upperLight', mirror: true },
    { kind: 'jib', from: [81.45, 3.52], to: [87.4, 3.1], z: BOW + 12, width: 0.36 },
    { kind: 'jib', from: [81.45, -3.52], to: [87.4, -3.1], z: BOW + 12, width: 0.36 },
    { kind: 'block', rect: [76.75, 78.05, 2.85, 4.1], z0: BOW, z: BOW + 6, colour: 'upper' },
    { kind: 'block', rect: [82.75, 84, -0.72, 0.72], z0: BOW, z: BOW + 6, colour: 'upper' },
    { kind: 'block', circle: [77.6, -4.22, 0.27], z0: BOW, z: BOW + 4, colour: 'upperLight' },
    ...bitts(79.2, 5.18, BOW, { mirror: true }),
    ...bitts(86.35, 4.18, BOW, { mirror: true }),
    ...bitts(92.95, 2.82, BOW + 1.5, { mirror: true }),
    { kind: 'block', circle: [90.35, 0.68, 0.4], z0: BOW, z: BOW + 5, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [90.4, 1.5, 0.36], z0: BOW, z: BOW + 5, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'forecastle', points: [[90.9, -0.68], [95, -1]] },
    { kind: 'chain', on: 'forecastle', points: [[90.9, 0.68], [95, 1]] },
    { kind: 'block', circle: [97, 0, 0.9], z0: BOW, z: BOW + 3, colour: 'steel', receives: true, wall: 3.4 },
    ...light(96.95, 0.36, BOW + 3, 0, { barrelFt: 6, mirror: true }),
  ],
}
