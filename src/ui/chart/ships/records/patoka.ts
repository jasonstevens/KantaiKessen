import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The Patoka class of oiler, from the booklet of general plans of USS Rapidan (AO-16; US Navy, BuShips no.
 * AO16-S0103-377880, about 1945; `art/plans/README.md`), at a sixteenth of an inch to the foot: the main deck (sheet
 * 7), the poop, cargo, upper and forecastle decks (sheet 6) and the boat deck, bridges and gun platforms (sheet 5),
 * read over a grid of hundredths of her length, and her outboard profile (sheet 3) for the heights and for where the
 * bridge's levels stand over one another. Her hull is the poop's, the main deck's and the forecastle's edges as one
 * smooth curve.
 *
 * She is drawn as in 1945: a 5-inch gun at each end, four 3-inch and the 20 mm on the platforms built over her poop,
 * bridge and forecastle. The hoses, davits, stanchions, ladders, vents and rigging are left out.
 */
const FT = 477.83
const { bitts, boat, light, openMount, winch } = fittings(FT)
const POOP = 19
const MAIN = 12
const CARGO = 17.5
const BOAT = 27
const FORE = 24
const TOP = 45

/** An oil-tight hatch to one of her tanks. */
function hatch(x: number, y: number): Part {
  return { kind: 'block', rect: [x - 0.76, x + 0.76, y - 0.72, y + 0.72], z0: MAIN, z: MAIN + 2.4, colour: 'steel', mirror: true }
}

const round = (points: Point[]): Point[] => curve(points)

export const patoka: ShipRecord = {
  name: 'Patoka class',
  asOf: 'Rapidan in 1945',
  planLengthFt: FT,
  hull: curve([
    [0, 0], [0.1, 0.8], [0.5, 1.68], [1.2, 2.42], [2.2, 3.12], [3.6, 3.78], [5.5, 4.4], [8, 4.97], [11, 5.46], [15, 5.87], [20, 6.17], [25, 6.35], [30, 6.42], [40, 6.43], [60, 6.43], [73, 6.43],
    [78, 6.36], [82, 6.2], [86, 5.92], [89.5, 5.52], [92, 5.08], [94, 4.42], [96, 3.42], [97.6, 2.36], [98.8, 1.3], [99.6, 0.46], [100, 0],
  ], 3),
  hullZ: 11,
  parts: [
    { kind: 'deck', id: 'main', surface: 'steel', z0: 10, z: MAIN, hull: { from: 29, to: 90, inset: 0.1 } },
    { kind: 'deck', id: 'poop', surface: 'steel', z0: 10, z: POOP, hull: { from: 0, to: 29.4, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 10, z: FORE, hull: { from: 89.2, to: 100, inset: 0.12 } },
    // The poop: the after 5-inch gun, the capstans, bitts and boxes round it, and the house under the boat deck.
    ...openMount(3.5, 0, POOP + 1, 180, { calibreIn: 5, barrelFt: 17, baseFt: 4.5 }),
    { kind: 'block', circle: [5.3, 2.12, 0.42], z0: POOP, z: POOP + 3.6, colour: 'upperLight', mirror: true },
    ...bitts(4.05, 2.92, POOP, { mirror: true }),
    { kind: 'block', poly: [[5.75, -4.35], [6.75, -4.6], [6.95, -3.65], [5.95, -3.4]], z0: POOP, z: POOP + 4, colour: 'upper' },
    { kind: 'block', poly: [[5.75, 4.4], [6.75, 4.65], [6.95, 3.75], [5.95, 3.5]], z0: POOP, z: POOP + 4, colour: 'upper' },
    { kind: 'block', poly: [[4.6, 4.15], [5.35, 4.35], [5.5, 3.75], [4.75, 3.55]], z0: POOP, z: POOP + 4, colour: 'upper' },
    { kind: 'block', half: [[7.2, 0], [7.2, 4.6], [10.6, 4.85], [29.3, 4.85], [29.3, 0]], z0: POOP, z: BOAT - 1, colour: 'upper' },
    { kind: 'block', half: [[8, 0], [8, 4.93], ...round([[8, 4.93], [11, 5.42], [15, 5.83], [20, 6.13], [25, 6.27], [29.85, 6.3]]), [29.85, 0]], z0: BOAT - 1.2, z: BOAT, colour: 'steel', receives: true },
    // The boat deck: the after 3-inch guns on their platforms, the vents' cowls, the 20 mm platform on its stanchions.
    {
      kind: 'block', mirror: true, z0: BOAT - 0.5, z: BOAT + 1.6, colour: 'steel', receives: true, wall: 0.8,
      poly: [[8.1, 1.95], ...round([[8.1, 1.95], [7.65, 2.6], [7.48, 3.6], [7.7, 4.45], [8.4, 5.02], [9.4, 5.22], [10.5, 5.05], [11.05, 4.4], [11.2, 3.6]]), [11.2, 1.95]],
    },
    ...openMount(9.75, -3.62, BOAT + 1.6, 180, { calibreIn: 3, barrelFt: 12, baseFt: 3 }),
    ...openMount(9.75, 3.62, BOAT + 1.6, 180, { calibreIn: 3, barrelFt: 12, baseFt: 3 }),
    { kind: 'block', circle: [7.55, 1.62, 0.42], z0: POOP, z: 36, colour: 'upperLight', mirror: true },
    ...[[13.35, -1.9], [23.5, -1.92], [23.55, 1.68], [22.6, 1.5], [25.3, -2.55], [25.2, 2.6], [28.1, 2.75]].map(([x, y]): Part => ({ kind: 'block', circle: [x!, y!, 0.26], z0: BOAT, z: BOAT + 3.4, colour: 'upperLight' })),
    ...[[20.05, -1.5], [20.05, -0.62], [24.05, -0.92], [24.05, 0.66]].map(([x, y]): Part => ({ kind: 'block', capsule: [x! - 0.27, x! + 0.27, y! - 0.4, y! + 0.4], z0: BOAT, z: BOAT + 3, colour: 'upperLight' })),
    ...[[21.3, -1.82], [21.1, 1.6]].map(([x, y]): Part => ({ kind: 'block', capsule: [x! - 0.45, x! + 0.45, y! - 0.25, y! + 0.25], z0: BOAT, z: BOAT + 3, colour: 'upperLight' })),
    { kind: 'block', rect: [16.9, 18.95, -1, 0.95], z0: BOAT, z: BOAT + 9, colour: 'upper' },
    { kind: 'block', rect: [12.5, 16.5, -1.1, 1.1], z0: BOAT, z: BOAT + 6, colour: 'upper' },
    ...boat(17.45, -3.78, BOAT + 1, 30, 9, { square: true }),
    ...boat(17.2, 4.05, BOAT + 1, 40, 10, { square: true }),
    ...boat(25.95, -5.2, BOAT + 1, 26, 7.5, { square: true }),
    { kind: 'block', rect: [22.4, 22.95, -4.4, -3.65], z0: BOAT, z: BOAT + 3, colour: 'upper' },
    { kind: 'block', rect: [20.75, 21.65, -5.85, -5.45], z0: BOAT, z: BOAT + 3, colour: 'upper' },
    { kind: 'block', half: [[10.8, 0], ...round([[10.8, 0], [10.8, 1.6], [11.12, 2.42], [11.95, 2.76]]), ...round([[18.2, 2.76], [19, 2.42], [19.32, 1.6], [19.32, 0]])], z0: 36.5, z: 38, colour: 'steel', receives: true, wall: 3.5 },
    { kind: 'tub', x: 10.95, y: 0, r: 0.48, z0: 38, z: 44 },
    ...[12.2, 17.75].flatMap(x => light(x, 1.4, 38, 90, { barrelFt: 6, mirror: true })),
    { kind: 'block', rect: [13.45, 13.9, 0.05, 0.85], z0: 38, z: 41.5, colour: 'upper', mirror: true },
    { kind: 'block', rect: [16.05, 16.45, 0.05, 0.85], z0: 38, z: 41.5, colour: 'upper', mirror: true },
    // The boiler hatch, her funnel, the after hatch with its rail, and the radio house at the break of the poop.
    { kind: 'funnel', circle: [21.85, 0, 1.03], z: 62, grating: false },
    { kind: 'block', rect: [24.8, 29.35, -2.05, 2.05], z0: BOAT, z: BOAT + 3, colour: 'steel', receives: true },
    { kind: 'block', rect: [25.1, 25.8, -1.2, -0.45], z0: BOAT + 3, z: BOAT + 5.4, colour: 'upperLight' },
    { kind: 'block', rect: [25.1, 27.4, 0.82, 1.08], z0: BOAT + 3, z: BOAT + 5.6, colour: 'upperLight' },
    { kind: 'block', rect: [29.6, 32.95, -2.5, 2.35], z0: POOP - 2, z: 37.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [30.95, 32.9, -1.2, 0.55], z0: 37.5, z: 39.5, colour: 'upperLight' },
    // Her tanks' deck, the hatches and bitts on it, and the cargo deck standing over it abaft the main mast.
    ...[30.5, 50.7, 58.15, 68.1, 72.25, 78.1, 82.7].map(x => hatch(x, 1.33)),
    ...[47.15, 56.3, 72].map(x => hatch(x, 4.05)),
    hatch(80.5, 5.02),
    ...[33.6, 51.25, 70].flatMap(x => bitts(x, 5.62, MAIN, { mirror: true })),
    { kind: 'deck', id: 'cargo', surface: 'steel', z0: CARGO - 1.2, z: CARGO, half: [[29.6, 0], [29.6, 4.85], [30.1, 4.85], [31.4, 3.3], [33.05, 3.3], [33.75, 4.77], [46.1, 4.77], [46.1, 0]] },
    ...[41.2, 34.8].map((x): Part => ({ kind: 'block', rect: [x - 0.5, x + 0.5, 3.7, 4.5], z0: CARGO, z: CARGO + 0.5, colour: 'steel', mirror: true })),
    { kind: 'block', rect: [45.95, 59.1, -0.86, 0.4], z0: CARGO - 0.8, z: CARGO, colour: 'steel' },
    { kind: 'block', rect: [54.3, 55.7, -1.75, 1.75], z0: MAIN, z: MAIN + 7, colour: 'upper' },
    { kind: 'block', poly: [[52, 2.6], [52, 3.35], [53.4, 4.3], [54.25, 4.3], [54.25, 2.6]], z0: MAIN, z: MAIN + 4.5, colour: 'steel', mirror: true },
    ...winch(53.75, 2.95, MAIN + 4.5, 3.6, 4.4, { mirror: true }),
    // Life rafts in their racks abreast both masts, the masts, and the booms over the hoses.
    { kind: 'block', capsule: [45, 46.9, 5.9, 6.35], z0: MAIN + 5, z: 25.5, colour: 'upperLight', mirror: true },
    { kind: 'block', capsule: [78.35, 80.2, 5.75, 6.2], z0: MAIN + 5, z: 27.5, colour: 'upperLight', mirror: true },
    ...winch(47.55, 0, MAIN, 6, 14),
    { kind: 'mast', x: 46.1, y: 0, legs: [[48.4, -2.2], [48.4, 2.2]], z: 88, platform: 0.55, platformZ: 57 },
    { kind: 'jib', from: [45.7, 0], to: [38.8, 0], z: 46, width: 0.36 },
    ...winch(81.3, 0, MAIN, 6, 15),
    ...winch(81.2, 3.25, MAIN, 7, 7, { mirror: true }),
    { kind: 'mast', x: 79.35, y: 0, legs: [[81.4, -2.1], [81.4, 2.1]], z: 91, platform: 0.55, platformZ: 58 },
    { kind: 'jib', from: [79.7, 0], to: [86.6, 0], z: 46, width: 0.36 },
    { kind: 'block', rect: [85.45, 87.35, -1.92, 1.75], z0: MAIN, z: MAIN + 3.2, colour: 'steel' },
    // Amidships: the bridge deck over the officers' house, its whaleboats, the pilot house and the bridge's wings.
    { kind: 'block', rect: [59, 67.1, -6.3, 6.3], z0: MAIN, z: 18.5, colour: 'steel', receives: true },
    { kind: 'block', rect: [60.1, 66.45, -4.55, 4.3], z0: 18.5, z: 26, colour: 'upper' },
    { kind: 'block', half: [[59.65, 0], [59.65, 3.7], [59, 4.4], [59, 6.3], [67.5, 6.3], [67.5, 0]], z0: 25.8, z: BOAT, colour: 'steel', receives: true },
    ...boat(62.95, 5.35, BOAT + 1.5, 26, 7.4, { mirror: true }),
    ...[60.2, 64.55].map((x): Part => ({ kind: 'block', rect: [x - 0.55, x + 0.55, 3.95, 4.4], z0: BOAT, z: BOAT + 2.6, colour: 'upper', mirror: true })),
    { kind: 'block', rect: [61.1, 67.4, -1.65, 1.65], z0: BOAT, z: 36, colour: 'upper' },
    { kind: 'block', rect: [66.35, 67.5, 1.65, 2.9], z0: BOAT, z: 34.5, colour: 'upper' },
    { kind: 'block', rect: [63.25, 66.45, -3.72, -1.7], z0: 34.8, z: 36, colour: 'steel', receives: true },
    { kind: 'block', rect: [66.38, 67.62, -7.55, 7.55], z0: 34.8, z: 38.8, colour: 'steel', receives: true, wall: 0.8 },
    { kind: 'block', circle: [67, 6.95, 0.2], z0: 38, z: 42, colour: 'upperLight', mirror: true },
    {
      kind: 'block', z0: 36, z: TOP, colour: 'upper', receives: true, wall: 0.8,
      half: [[60.9, 0], [60.9, 1.8], [65.1, 1.8], [65.1, 3.6], ...round([[65.1, 3.6], [66.8, 3.92], [67.5, 3.72], [67.85, 3.1], [67.8, 2.4], [67.6, 1.8]]), [67.6, 0]],
    },
    { kind: 'block', rect: [59.65, 60.8, -1.22, 1.22], z0: 42, z: 47, colour: 'upperLight' },
    { kind: 'block', circle: [62.1, 0, 0.42], z0: TOP, z: 53, colour: 'upperLight' },
    { kind: 'block', rect: [61.3, 62.05, 0.55, 1.5], z0: TOP, z: TOP + 4, colour: 'upper' },
    { kind: 'searchlight', x: 64.9, y: -0.72, r: 0.42, z: 51 },
    { kind: 'searchlight', x: 65.6, y: 0.98, r: 0.42, z: 51 },
    { kind: 'tub', x: 67.05, y: 0, r: 0.55, z0: TOP, z: 49.5 },
    ...light(66.5, 2.55, TOP, 90, { barrelFt: 6, mirror: true }),
    // The radar's lattice tower abaft the pilot house.
    { kind: 'mast', x: 60.2, y: 0, legs: [[59.4, -2.5], [59.4, 2.5]], z: 72, platform: 0.75, platformZ: 57 },
    // The catwalk to the forecastle, and off it the platforms of the forward 3-inch guns.
    { kind: 'block', poly: [[67, -0.86], [76.75, -0.86], [82.2, -3.12], [89.4, -3.34], [89.4, -2.15], [82.4, -2.02], [76.9, 0.42], [67, 0.42]], z0: CARGO - 0.8, z: CARGO + 1, colour: 'steel' },
    { kind: 'block', rect: [73.62, 74.62, -4, 4], z0: CARGO - 0.6, z: CARGO + 1.2, colour: 'steel' },
    { kind: 'block', circle: [74.05, 4.82, 1.8], z0: MAIN, z: 21.5, colour: 'steel', receives: true, wall: 3, mirror: true },
    ...openMount(74.1, -4.82, 21.5, 0, { calibreIn: 3, barrelFt: 12, baseFt: 3 }),
    ...openMount(74.1, 4.82, 21.5, 0, { calibreIn: 3, barrelFt: 12, baseFt: 3 }),
    // The forecastle: windlass, bitts and chain pipes, and the platform of the forward 5-inch and 20 mm guns over it.
    ...winch(94.8, 0, FORE, 8, 10),
    ...bitts(93.15, 4.1, FORE, { mirror: true }),
    ...bitts(91.35, 1.35, FORE, { mirror: true }),
    { kind: 'block', circle: [94, 2.65, 0.24], z0: FORE, z: FORE + 3, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'forecastle', points: [[95.7, -0.62], [98.4, -0.62]] },
    { kind: 'chain', on: 'forecastle', points: [[95.7, 0.62], [98.4, 0.62]] },
    { kind: 'block', rect: [91.1, 92.9, -0.95, 0.95], z0: FORE, z: 35, colour: 'upper' },
    {
      kind: 'block', z0: 34.5, z: 36, colour: 'steel', receives: true, wall: 2.8,
      half: [[87.6, 0], [87.6, 2.45], ...round([[87.6, 2.45], [87.88, 3.3], [88.35, 3.98], [89.05, 4.25], [89.72, 3.98], [90, 3.35], [90.2, 2.45]]), ...round([[91.7, 2.45], [92.65, 2.26], [93.45, 1.72], [94, 0.9], [94.15, 0]])],
    },
    { kind: 'tub', x: 88.35, y: 0, r: 0.66, z0: 36, z: 42 },
    ...light(89.05, 3.25, 36, 90, { barrelFt: 6, mirror: true }),
    { kind: 'block', rect: [88.55, 89.4, 0.45, 0.9], z0: 36, z: 39, colour: 'upper' },
    ...openMount(91.75, 0, 36, 0, { calibreIn: 5, barrelFt: 17, baseFt: 4 }),
  ],
}
