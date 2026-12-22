import type { Part, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The Tribal class destroyer as the Australian ships were finished, from the general arrangement "as fitted" of HMCS
 * Haida, her sister of the same wartime group (Vickers-Armstrongs, High Walker Yard, October 1943;
 * `art/plans/README.md`), at a quarter of an inch to the foot: her upper deck, and laid over it by the guns' centres,
 * her bow and the break of the forecastle, the forecastle deck, the after deckhouse's top, the signal deck, the bridge
 * and the pom-pom's and Oerlikons' platforms; and her profile for every height. No waterline is drawn on it: she is
 * floated so that her upper deck stands ten feet clear, eleven and a half feet of draught. Everything on her is read
 * off the plans over a grid of hundredths of her length and laid back over them.
 *
 * Three twin 4.7-inch mountings, a twin 4-inch in X position and one bank of four tubes. Arunta and Warramunga had
 * single light guns and no lattice mast until their later refits, which isn't drawn. Shell racks, ladders, davits and
 * rails, too small to draw, are left out.
 */
const FT = 377.5
const { bitts, boat, float, multiple, tubes, twin47 } = fittings(FT)

/** Her upper deck, the after deckhouse's top, forecastle deck, signal deck and bridge, feet above the waterline. */
const UPPER = 10
const AFTER = 18
const FORECASTLE = 17.7
const SIGNAL = 25.2
const BRIDGE = 33.2

/** The twin Oerlikon in its power mounting. */
const oerlikon = (x: number, y: number, z: number, dir: 0 | 180): Part[] => multiple(x, y, z - 1.5, dir, 2, { mirror: true, lengthFt: 4.6, widthFt: 5, depthFt: 5 })

export const tribalClass: ShipRecord = {
  name: 'Tribal class',
  asOf: 'Haida as fitted, 1943',
  planLengthFt: FT,
  hull: [
    [0, 0.6], [0.08, 0.95], [0.25, 1.25], [0.5, 1.48], [1, 1.84], [1.5, 2.13], [2, 2.38], [3, 2.78], [4, 3.07], [5, 3.28], [6, 3.45], [8, 3.71], [10, 3.89], [12, 4.03], [15, 4.19], [18, 4.31],
    [21, 4.42], [25, 4.53], [30, 4.64], [35, 4.73], [40, 4.79], [45, 4.81], [50, 4.8], [55, 4.77], [60, 4.72], [65, 4.65], [70, 4.54], [75, 4.37], [78, 4.22], [81, 4.02],
    [84, 3.78], [86, 3.6], [88, 3.38], [90, 3.1], [92, 2.72], [94, 2.24], [95, 1.96], [96, 1.65], [97, 1.31], [98, 0.93], [99, 0.5], [99.6, 0.22], [100, 0],
  ],
  hullZ: UPPER - 1,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 8, z: UPPER, hull: { from: 0, to: 59.8, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 8, z: FORECASTLE, hull: { from: 59.6, to: 88, inset: 0.1 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 8, z: FORECASTLE + 1.5, hull: { from: 87.9, to: 99.95, inset: 0.1 } },
    // The depth charge rail over the stern with six charges, the sloping platform before it and the smoke canister.
    { kind: 'block', rect: [0, 2.6, -0.32, 0.38], z0: UPPER, z: UPPER + 1, colour: 'steel' },
    ...[0.35, 0.78, 1.21, 1.64, 2.07, 2.5].map((x): Part => ({ kind: 'block', rect: [x - 0.17, x + 0.17, -0.27, 0.33], z0: UPPER, z: UPPER + 2.8, colour: 'upperLight' })),
    { kind: 'block', rect: [2.7, 4, -0.3, 0.3], z0: UPPER, z: UPPER + 1.6, colour: 'steel' },
    { kind: 'block', circle: [3.45, 1.35, 0.46], z0: UPPER, z: UPPER + 4, colour: 'upper' },
    { kind: 'block', rect: [4.35, 5.1, -0.95, -0.2], z0: UPPER, z: UPPER + 1.8, colour: 'upper' },
    { kind: 'block', rect: [5.6, 5.9, -1.5, -0.6], z0: UPPER, z: UPPER + 3.4, colour: 'upper' },
    { kind: 'block', rect: [4.6, 4.95, 0.65, 1.5], z0: UPPER, z: UPPER + 3.4, colour: 'upper' },
    ...bitts(8, 3.3, UPPER, { lengthFt: 4, mirror: true }),
    // No. 4 gun, on its round plating, and the after deckhouse with the blast hood over its after end.
    { kind: 'block', circle: [9.7, 0, 2.05], z0: UPPER, z: UPPER + 0.4, colour: 'steel', receives: true },
    ...twin47(9.7, UPPER + 0.4, 180),
    {
      kind: 'block', half: [[14.35, 0], [14.35, 1.95], [17.2, 3.02], [26.5, 3.02], [30.6, 1.62], [34.1, 1.55], [34.2, 0]], z0: UPPER, z: AFTER - 0.8, colour: 'upper',
    },
    { kind: 'block', half: [[11.15, 0], [11.15, 1.98], ...curve([[11.15, 1.98], [12, 2.4], [13, 2.52], [13.9, 2.25], [14.5, 1.95]], 3), [14.5, 0]], z0: AFTER - 1, z: AFTER + 1.6, colour: 'steel', receives: true },
    {
      kind: 'deck', id: 'after', surface: 'steel', z0: AFTER - 1, z: AFTER,
      half: [
        [14.4, 0], [14.4, 1.95], [17.2, 3.02], ...curve([[17.2, 3.02], [18.2, 3.45], [19.4, 3.6], [20.4, 3.45], [21.2, 3.08]], 4), [26.9, 3.08], [28.6, 2.42], [30.6, 2.42], [31.6, 3.95], [33, 3.95],
        [35, 1.9], ...curve([[35, 1.9], [35.85, 1], [36.3, 0.5], [36.45, 0]], 3),
      ],
    },
    // The twin 4-inch high-angle mounting, trained aft.
    {
      kind: 'turret', dir: 180, half: [[17.75, 0], [17.75, 1.05], [19.45, 1.63], [19.9, 1.6], [19.95, 0]], barbette: [19.3, 1.1], barrels: [-0.24, 0.24], muzzle: 16.15,
      z0: AFTER, barbetteZ: AFTER + 1.2, z: AFTER + 8, barrelZ: AFTER + 6, barrelWidth: 0.24, hoods: [],
    },
    { kind: 'block', rect: [20.05, 20.35, 0.55, 1.2], z0: AFTER + 2, z: AFTER + 5, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [13.5, 14.5, -0.75, 0.75], z0: AFTER, z: AFTER + 4, colour: 'upper' },
    { kind: 'block', circle: [15.6, 1.95, 0.26], z0: AFTER, z: AFTER + 3, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [24.3, 25.2, 1.6, 2.15], z0: AFTER, z: AFTER + 3.6, colour: 'upper', mirror: true },
    { kind: 'block', rect: [24, 25.6, -0.22, 0.2], z0: AFTER, z: AFTER + 3, colour: 'upper' },
    ...float(22.25, 4, AFTER + 1.4, 10, 5.4, { mirror: true }),
    ...float(32.3, 4.4, AFTER, 9.8, 1.5, { mirror: true }),
    // The four-barrelled pom-pom on its platform over the gun crews' space, its ready-use locker forward.
    { kind: 'block', rect: [26.5, 29.2, -1.4, 1.35], z0: AFTER, z: 25, colour: 'upper' },
    { kind: 'block', half: [[24.4, 0], [24.4, 0.98], [26.1, 2.45], [30, 2.45], [30.85, 1.65], [30.85, 0]], z0: 24.4, z: 25.8, colour: 'steel', receives: true, wall: 3 },
    { kind: 'block', half: [[26.25, 0], [26.25, 1.35], [26.4, 1.46], [28.1, 1.46], ...curve([[28.1, 1.46], [28.6, 1.1], [28.85, 0.6], [28.92, 0]], 3)], z0: 25.8, z: 27.2, colour: 'steel', receives: true },
    ...multiple(27.2, 0, 26.4, 180, 4, { lengthFt: 5, widthFt: 6.4, depthFt: 6.5 }),
    { kind: 'block', rect: [30, 30.8, -1.6, -0.1], z0: 25.8, z: 29.4, colour: 'upper' },
    // The twin Oerlikons winged out abaft the lattice mast, the after steering position and the searchlight.
    ...oerlikon(32.45, 2.8, AFTER, 0),
    { kind: 'block', poly: [[30.75, 2.52], [31.65, 3.9], [33, 3.9], [34.9, 1.95], [34.8, 1.85], [32.95, 3.75], [31.72, 3.75], [30.88, 2.45]], z0: AFTER, z: AFTER + 3.4, colour: 'upper', mirror: true },
    { kind: 'block', rect: [30.45, 30.95, 1.55, 2.1], z0: AFTER, z: AFTER + 3, colour: 'upper', mirror: true },
    ...[31.2, 32.1].map((x): Part => ({ kind: 'block', rect: [x - 0.1, x + 0.1, 0.35, 0.55], z0: AFTER, z: 36, colour: 'upperLight', mirror: true })),
    { kind: 'block', rect: [31.1, 32.2, -0.5, 0.5], z0: AFTER, z: AFTER + 2, colour: 'steel' },
    { kind: 'mast', x: 31.65, y: 0, legs: [], z: 65, platform: 0.55, platformZ: 63 },
    { kind: 'block', rect: [32.85, 33.4, -0.5, 0.5], z0: AFTER, z: AFTER + 4, colour: 'upperLight' },
    { kind: 'searchlight', x: 35.4, y: 0, r: 0.52, z: AFTER + 7 },
    // The depth charge throwers with their charges.
    { kind: 'block', circle: [29, 3.55, 0.36], z0: UPPER, z: UPPER + 3.6, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [27.95, 28.6, 2.95, 3.35], z0: UPPER, z: UPPER + 1.8, colour: 'upper', mirror: true },
    { kind: 'block', rect: [27.95, 28.6, 3.8, 4.2], z0: UPPER, z: UPPER + 1.8, colour: 'upper', mirror: true },
    // The engine room skylight and the four torpedo tubes over it, trained forward, with their loading davit.
    { kind: 'block', rect: [34.1, 41.1, -1.45, 1.45], z0: UPPER, z: UPPER + 2.4, colour: 'steel' },
    ...tubes(34.55, 41.3, UPPER + 2.4, 4, 180, { pivot: 37.95 }),
    { kind: 'block', circle: [40.65, -4.2, 0.36], z0: UPPER, z: UPPER + 8, colour: 'upperLight' },
    { kind: 'jib', from: [40.65, -4.2], to: [39.4, -2.75], z: UPPER + 9.5, width: 0.22 },
    // The after funnel, its casing and the tanks round it, the dinghy to port and the motor cutter to starboard.
    { kind: 'block', half: [[41.2, 0], [41.2, 1.35], [46.9, 1.35], [46.9, 0]], z0: UPPER, z: UPPER + 1.4, colour: 'steel' },
    { kind: 'block', half: [[42.1, 0], ...curve([[42.1, 0], [42.4, 0.45], [43.4, 0.85], [44.4, 0.98], [45.1, 0.7], [45.4, 0]], 3)], z0: UPPER, z: 17, colour: 'upper' },
    { kind: 'funnel', oval: [42.15, 44.65, -0.84, 0.84], z: 39, grating: true, blackTop: true },
    { kind: 'block', circle: [41.75, 0.97, 0.33], z0: UPPER, z: UPPER + 4, colour: 'upper', mirror: true },
    ...boat(44.6, -2.05, UPPER + 1.6, 15.5, 5.4),
    ...boat(44.35, 3.55, UPPER + 5, 25, 7.4),
    // The boiler room vents between the funnels, and the Oerlikon platform on its pillars over them.
    { kind: 'block', rect: [48, 50.9, -1.4, 1.4], z0: UPPER, z: 16.6, colour: 'upper' },
    { kind: 'block', half: [[48, 0], [48, 3.55], [48.75, 4.42], [50.2, 4.42], [51.75, 1], [51.75, 0]], z0: 16.6, z: 18, colour: 'steel', receives: true, wall: 3 },
    { kind: 'block', rect: [51.6, 53, -0.95, 0.95], z0: UPPER, z: 24.5, colour: 'upper' },
    ...oerlikon(49.35, 3.2, 18, 0),
    { kind: 'block', rect: [49.6, 50.55, -0.8, 0.8], z0: 18, z: 21, colour: 'upper' },
    ...[-1.3, -0.4, 0.35, 1.2, 1.95].map((y): Part => ({ kind: 'block', rect: [48.1, 48.45, y - 0.26, y + 0.26], z0: 18, z: 21, colour: 'upper' })),
    ...bitts(50.5, 4.1, UPPER, { lengthFt: 3.4, mirror: true }),
    // The fore funnel on its casing in the deckhouse, the motor boat to port and the whaler to starboard.
    { kind: 'block', half: [[51, 0], [51.2, 1.65], [59.7, 1.7], [59.7, 0]], z0: UPPER, z: 17, colour: 'upper' },
    { kind: 'block', half: [[53, 0], ...curve([[53, 0], [53.4, 0.5], [55, 1.02], [56.4, 1.1], [57.3, 0.7], [57.6, 0]], 3)], z0: 17, z: 20, colour: 'upper' },
    { kind: 'funnel', oval: [53.1, 56.55, -1.12, 1.12], z: 40, grating: true, blackTop: true },
    ...boat(54.2, -3.95, UPPER + 5, 25, 7.4),
    ...boat(54.7, 3.5, UPPER + 5, 27, 6),
    // The type 285 radar office at the mast's foot, and the tripod foremast.
    { kind: 'block', poly: [[57.95, -1.65], [60.5, -1.65], [60.5, 1.62], [57.95, 1.62]], z0: 17, z: FORECASTLE + 0.4, colour: 'steel', receives: true },
    { kind: 'block', rect: [58, 59.6, -1.6, 0.45], z0: 17.5, z: 26, colour: 'upper' },
    { kind: 'mast', x: 59.7, y: 0, legs: [[56.9, 1.75], [56.9, -1.75]], z: 89, platform: 0.42, platformZ: 64 },
    // The forward superstructure, and the signal deck over it out to No. 2 gun and its blast screen.
    { kind: 'block', half: [[60.5, 0], [60.5, 3.02], [77, 3.02], [79.35, 1.4], [79.35, 0]], z0: FORECASTLE, z: SIGNAL - 0.8, colour: 'upper' },
    {
      kind: 'deck', id: 'signal', surface: 'steel', z0: SIGNAL - 1.4, z: SIGNAL,
      half: [
        [58.85, 0], [58.85, 1.65], [61.15, 4.25], [64.1, 4.25], [64.1, 2.98], [72.2, 2.98], ...curve([[72.2, 2.98], [73.2, 3.48], [74.4, 3.68], [75.5, 3.5], [76.6, 3]], 4),
        [77.2, 2.95], [78.05, 2.4], [80.5, 2.15], [81.3, 1.75], [81.6, 1.6], [81.6, 0],
      ],
    },
    { kind: 'block', poly: [[59.05, 1.95], [61.15, 4.25], [64.05, 4.25], [64.05, 4.1], [61.22, 4.1], [59.2, 1.85]], z0: SIGNAL, z: SIGNAL + 3.4, colour: 'upper', mirror: true },
    { kind: 'block', rect: [57.25, 57.65, -1.6, 1.4], z0: SIGNAL - 1.5, z: SIGNAL + 3, colour: 'upper' },
    { kind: 'block', rect: [57.2, 58.9, -1.6, 0.9], z0: SIGNAL - 1.5, z: SIGNAL, colour: 'steel', receives: true },
    { kind: 'block', poly: [[79.3, 1.3], [81.55, 1.5], [81.55, 1.62], [79.3, 1.42]], z0: SIGNAL, z: SIGNAL + 3.2, colour: 'upper', mirror: true },
    { kind: 'block', rect: [79.2, 79.32, -1.42, 1.42], z0: SIGNAL, z: SIGNAL + 3.2, colour: 'upper' },
    ...oerlikon(62.55, 3.55, SIGNAL, 180),
    ...float(65.5, 3.85, SIGNAL, 9.8, 5.2, { mirror: true }),
    { kind: 'block', rect: [64.4, 66.6, 2.45, 2.85], z0: SIGNAL, z: SIGNAL + 3, colour: 'upper', mirror: true },
    { kind: 'block', rect: [67.95, 68.6, 2.4, 2.85], z0: SIGNAL, z: SIGNAL + 3, colour: 'upper', mirror: true },
    // The radar office, signal house, chart house and wheelhouse.
    { kind: 'block', rect: [59.8, 61.45, -0.95, 0.95], z0: SIGNAL, z: BRIDGE - 0.8, colour: 'upper' },
    { kind: 'block', half: [[61.4, 0], [61.4, 1.9], [68.05, 1.9], [69.72, 0.68], [69.78, 0]], z0: SIGNAL, z: BRIDGE - 0.8, colour: 'upper' },
    // The open bridge, with the rangefinder director at its after end and the signalling projectors in its wings.
    {
      kind: 'block',
      half: [...curve([[59.95, 0], [60.08, 0.7], [60.35, 1.2], [60.62, 1.52]], 3), [60.62, 2.2], [60.85, 2.42], [62.9, 2.42], ...curve([[62.9, 2.42], [63.35, 2.3], [63.6, 1.95]], 3), [68.05, 1.95], [69.72, 0.68], [69.78, 0]],
      z0: BRIDGE - 1.4, z: BRIDGE, colour: 'steel', receives: true, wall: 3.6,
    },
    { kind: 'block', poly: [[64.5, 1.92], [64.5, 3.1], [64.7, 3.25], [66.5, 3.12], [66.8, 2.9], [66.95, 2.5], [66.95, 1.92]], z0: BRIDGE - 1.4, z: BRIDGE, colour: 'steel', receives: true, wall: 3.4, mirror: true },
    { kind: 'searchlight', x: 65.3, y: 2.62, r: 0.36, z: BRIDGE + 4, mirror: true },
    { kind: 'block', half: [[68, 0], [68, 1.95], [69.72, 0.68], [69.78, 0]], z0: BRIDGE - 1, z: BRIDGE + 2.4, colour: 'upper' },
    { kind: 'block', rect: [64.25, 64.8, -0.62, 0.02], z0: BRIDGE, z: BRIDGE + 4, colour: 'upper' },
    { kind: 'block', circle: [66.65, 0, 0.24], z0: BRIDGE + 0.6, z: BRIDGE + 4.6, colour: 'upperLight' },
    { kind: 'block', circle: [67.4, 0, 0.14], z0: BRIDGE + 0.6, z: BRIDGE + 4.6, colour: 'upperLight' },
    { kind: 'block', circle: [62.8, 2.05, 0.3], z0: BRIDGE, z: BRIDGE + 4, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [61.98, 0, 0.6], z0: BRIDGE, z: 42, colour: 'upper' },
    { kind: 'block', circle: [61.98, 0, 1], z0: 40.6, z: 42, colour: 'steel', receives: true },
    { kind: 'block', circle: [61.98, 0, 0.66], z0: 42, z: 45.4, colour: 'upperLight' },
    { kind: 'block', rect: [61.8, 62.15, -1.6, 1.6], z0: 43, z: 45, colour: 'upperLight' },
    // No. 2 and No. 1 guns with their ready-use lockers.
    ...twin47(74.4, SIGNAL, 0),
    ...[-1.22, 1.2].map((y): Part => ({ kind: 'block', rect: [77.6, 78.3, y - 0.22, y + 0.22], z0: SIGNAL, z: SIGNAL + 3.4, colour: 'upper' })),
    { kind: 'block', rect: [77.65, 78, -0.75, 0.8], z0: SIGNAL, z: SIGNAL + 2.6, colour: 'upper' },
    ...twin47(82.85, FORECASTLE, 0),
    ...[-0.42, 0.45].map((y): Part => ({ kind: 'block', rect: [86.75, 87.3, y - 0.2, y + 0.2], z0: FORECASTLE, z: FORECASTLE + 3.4, colour: 'upper' })),
    ...bitts(60.3, 4.3, FORECASTLE, { lengthFt: 3.4, mirror: true }),
    ...float(71.3, 3.3, FORECASTLE, 9.8, 1.5, { mirror: true }),
    // The breakwater, capstans and cables over the chequered plates to the hawse pipes.
    { kind: 'block', poly: [[85.65, 3.6], [85.9, 3.6], [87.95, 1.4], [87.95, 0], [87.55, 0], [87.55, 1.35]], z0: FORECASTLE, z: FORECASTLE + 4, colour: 'upper', mirror: true },
    ...bitts(88.4, 2.95, FORECASTLE + 1.5, { lengthFt: 3.4, mirror: true }),
    { kind: 'block', circle: [89.95, 0.88, 0.42], z0: FORECASTLE + 1.5, z: FORECASTLE + 6, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [89.6, 90.3, -0.6, 0.6], z0: FORECASTLE + 1.5, z: FORECASTLE + 3.4, colour: 'steel' },
    { kind: 'block', rect: [91.45, 94.7, 0.35, 1.55], z0: FORECASTLE + 1, z: FORECASTLE + 1.8, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', circle: [92.75, 0, 0.16], z0: FORECASTLE + 1.5, z: FORECASTLE + 4, colour: 'upperLight' },
    { kind: 'block', circle: [93.25, 0, 0.16], z0: FORECASTLE + 1.5, z: FORECASTLE + 4, colour: 'upperLight' },
    ...[-1, 1].flatMap((s): Part[] => [
      { kind: 'chain', on: 'bow', points: [[90.4, s * 0.95], [93.2, s * 1.2]] },
      { kind: 'chain', on: 'bow', points: [[93.4, s * 1.2], [95.7, s * 0.85]] },
    ]),
  ],
}
