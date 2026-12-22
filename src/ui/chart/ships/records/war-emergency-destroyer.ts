import type { Part, ShipRecord } from '../record.ts'
import { fittings } from './fittings.ts'

/**
 * The War Emergency Programme destroyers, from the general arrangement "as fitted" of HMS Quality (Swan Hunter,
 * National Archives of Australia MP611/1, 199/D1 and 199/D2, public domain, from the Internet Archive's copy;
 * `art/plans/README.md`): her upper deck, forecastle deck, signal deck, bridge and gun platforms, each drawn apart on
 * one sheet at a quarter of an inch to the foot and laid over one another here by their guns' centres, her ends and
 * the break of the forecastle; and her profile, on its drawn waterline, for every height. Her side is followed along
 * the plan's own line, column by column; everything on her is read off the plans over a grid of hundredths of her
 * length and laid back over them. Ladders, davits, shell racks, vents and rails, too small to draw, are left out.
 *
 * Quality stands for the whole class: the Q to W flotillas had one hull and one arrangement, four single 4.7-inch guns
 * and eight torpedo tubes. The flotillas from S on had the Tribals' raised bow, their light guns abaft the funnel
 * moved about and a lattice foremast, which are not drawn.
 */
const FT = 358.75
const { boat, float, light, multiple, shielded, tubes } = fittings(FT)

/** Her upper deck, forecastle deck and signal deck, and the top of the after house, feet above the waterline. */
const UPPER = 11.3
const FORECASTLE = 19
const SIGNAL = 26
const AFTER_HOUSE = 18.8
/** The single 4.7-inch gun's shield on its mounting, as the plans draw it. */
const GUN = { front: 2.4, back: 4.2, half: 4.6, muzzle: 15.4 }

export const warEmergencyDestroyer: ShipRecord = {
  name: 'War Emergency Programme destroyer',
  asOf: 'Quality as fitted (Q to W classes)',
  planLengthFt: FT,
  hull: [
    [0, 1.7], [0.1, 2.15], [0.3, 2.45], [0.6, 2.68], [1, 2.84], [1.5, 2.98], [2, 3.1], [3, 3.31], [4, 3.5], [5, 3.65], [6, 3.78],
    [8, 3.97], [10, 4.14], [12, 4.28], [15, 4.45], [18, 4.56], [21, 4.63], [25, 4.7], [30, 4.77], [35, 4.84], [40, 4.91],
    [45, 4.95], [50, 4.94], [55, 4.88], [60, 4.82], [65, 4.77], [70, 4.7], [75, 4.59], [78, 4.5], [81, 4.38], [84, 4.25],
    [86, 4.13], [88, 3.96], [90, 3.73], [92, 3.42], [94, 2.96], [95, 2.69], [96, 2.38], [97, 2.02], [98, 1.55], [99, 0.92], [99.6, 0.42], [100, 0],
  ],
  hullZ: UPPER - 1,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 9, z: UPPER, hull: { from: 0, to: 63.1, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 9, z: FORECASTLE, hull: { from: 63, to: 86.6, inset: 0.1 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 9, z: FORECASTLE + 2, hull: { from: 86.5, to: 99.95, inset: 0.1 } },
    // The depth charge rails over the stern: the pair along her port quarter and centre line, and the charges stowed to starboard.
    { kind: 'block', rect: [0.1, 2.6, -1.95, -1.25], z0: UPPER, z: UPPER + 2.6, colour: 'upperLight' },
    { kind: 'block', rect: [-0.5, 2.5, -0.38, 0.38], z0: UPPER, z: UPPER + 2.6, colour: 'upperLight' },
    { kind: 'block', poly: [[0.95, 1.9], [2.35, 2.3], [2.15, 2.95], [0.75, 2.5]], z0: UPPER, z: UPPER + 2, colour: 'upperLight' },
    // The smoke apparatus's acid container and its hatch.
    { kind: 'block', circle: [6, 0.5, 0.5], z0: UPPER, z: UPPER + 4, colour: 'upper' },
    { kind: 'block', rect: [5, 5.8, -0.95, -0.2], z0: UPPER, z: UPPER + 2, colour: 'upper' },
    shielded(9.1, UPPER, 180, GUN),
    // The paravane winches' seats, and the depth charge throwers with their charges, two each side.
    { kind: 'block', poly: [[11.5, -3.95], [12.9, -4.05], [12.75, -2.25], [11.35, -2.2]], z0: UPPER, z: UPPER + 1.5, colour: 'steel' },
    { kind: 'block', poly: [[11.35, 2.25], [12.75, 2.25], [12.9, 4.05], [11.2, 3.95]], z0: UPPER, z: UPPER + 1.5, colour: 'steel' },
    ...[15.95, 19.35].flatMap((x): Part[] => [
      { kind: 'block', circle: [x, 3.65, 0.42], z0: UPPER, z: UPPER + 3.4, colour: 'upperLight', mirror: true },
      { kind: 'block', rect: [x - 1.5, x - 0.75, 3.15, 4.1], z0: UPPER, z: UPPER + 1.8, colour: 'upper', mirror: true },
    ]),
    { kind: 'block', rect: [20.4, 21.5, 3.45, 4.15], z0: UPPER, z: UPPER + 1.8, colour: 'upper', mirror: true },
    // The after house, and the gun platform over it that carries No. 3 gun, its sides swelled out round the gun.
    { kind: 'block', half: [[13.1, 0], [13.1, 1.65], [15, 2.5], [23.9, 2.5], [24.6, 1.6], [24.6, 0]], z0: UPPER, z: AFTER_HOUSE - 0.5, colour: 'upper' },
    {
      kind: 'deck', id: 'gun3', surface: 'steel', z0: AFTER_HOUSE - 1, z: AFTER_HOUSE,
      half: [[10.3, 0], [10.35, 1.45], [10.7, 1.85], [15.5, 2.65], [17, 3.02], [18.8, 3.2], [20, 2.98], [20.9, 2.6], [23.8, 2.52], [24.6, 1.6], [24.6, 0]],
    },
    ...float(13.95, -0.65, AFTER_HOUSE + 2, 10, 5.4, { across: true }),
    { kind: 'block', rect: [23, 23.9, -1.45, -0.9], z0: AFTER_HOUSE, z: AFTER_HOUSE + 4, colour: 'upper', mirror: true },
    { kind: 'block', rect: [23.1, 23.6, -0.8, 0.85], z0: AFTER_HOUSE, z: AFTER_HOUSE + 3, colour: 'upper' },
    { kind: 'block', circle: [15.7, 2.1, 0.32], z0: AFTER_HOUSE, z: AFTER_HOUSE + 4, colour: 'upperLight' },
    shielded(18.75, AFTER_HOUSE, 180, GUN),
    // The after bank of tubes, its mouths aft, and the torpedo davits.
    ...tubes(25.9, 32.7, UPPER + 1, 4, 180, { pivot: 29.1 }),
    { kind: 'jib', from: [26.6, 4.05], to: [27.6, 2.4], z: UPPER + 9, width: 0.2 },
    { kind: 'jib', from: [43.1, -4.3], to: [42.1, -2.8], z: UPPER + 9, width: 0.2 },
    // The searchlight and Oerlikon platforms on their house and pillars: four single 20 mm round the 44-inch
    // light and the after steering position, the mainmast at the back.
    { kind: 'block', rect: [33.5, 36.1, -1.4, 1.4], z0: UPPER, z: 19.5, colour: 'upper' },
    { kind: 'block', half: [[32.5, 0], [32.6, 0.5], [33.6, 1.35], [36.3, 1.4], [36.95, 0]], z0: 19.5, z: 22.5, colour: 'upper', receives: true },
    { kind: 'block', poly: [[32.35, 2.85], [33.6, 1.4], [36.3, 1.4], [37.6, 3.1], [37.65, 3.6], [37.4, 4.05], [33.95, 4.05]], z0: 18.5, z: 20.5, colour: 'steel', receives: true, mirror: true },
    ...light(33.9, 3, 20.5, 180, { mirror: true, barrelFt: 5 }),
    ...light(36.2, 3.5, 20.5, 0, { mirror: true, barrelFt: 5 }),
    { kind: 'tub', x: 33.9, y: 3, r: 0.98, z0: 20.5, z: 22.5, mirror: true },
    { kind: 'tub', x: 36.2, y: 3.5, r: 0.98, z0: 20.5, z: 22.5, mirror: true },
    { kind: 'searchlight', x: 33.6, y: 0, r: 0.95, z: 27.5 },
    { kind: 'mast', x: 32.6, y: 0, legs: [], z: 42, platform: 0.22, platformZ: 38 },
    ...float(35.7, 4.55, UPPER, 9.5, 2.2, { mirror: true }),
    // The forward bank of tubes, its mouths aft, and the engine room skylight.
    ...tubes(36.8, 43.7, UPPER + 1, 4, 180, { pivot: 40.3 }),
    { kind: 'block', rect: [44, 47.7, -1.4, 1.4], z0: UPPER, z: 17, colour: 'upper' },
    { kind: 'block', rect: [47.7, 50.6, -1.15, 1.15], z0: UPPER, z: 17, colour: 'upper' },
    // The pom-pom's platform on pillars over the boiler room vents, and the 16-foot dinghy and 25-foot motor cutter.
    { kind: 'block', half: [[44.9, 0], [44.9, 1.15], [46.3, 2.5], [48.6, 2.5], [49, 2.1], [51.2, 2.1], [51.2, 0]], z0: 18.8, z: 20.2, colour: 'steel', receives: true },
    { kind: 'tub', x: 47.4, y: 0, r: 1.95, z0: 20.2, z: 22.2 },
    ...multiple(47.4, 0, 21.5, 0, 4, { lengthFt: 5.5, widthFt: 8, depthFt: 6 }),
    { kind: 'block', rect: [49.9, 51, -1.6, 1.8], z0: 20.2, z: 23.6, colour: 'upper' },
    ...boat(48.3, -2.45, UPPER + 1, 16, 5.6),
    ...boat(47.8, 3.95, UPPER + 5.5, 25, 7),
    // The funnel, on its casing.
    { kind: 'block', half: [[51.4, 0], [51.8, 0.5], [53, 1.1], [54.5, 1.4], [55.8, 1.2], [56.5, 0.5], [56.6, 0]], z0: UPPER, z: 16, colour: 'upper' },
    { kind: 'funnel', oval: [51.3, 55.2, -1.25, 1.25], z: 39.5, grating: true, blackTop: true },
    // The 27-foot whalers in their davits.
    ...boat(57.6, 3.95, UPPER + 5.5, 27, 6.2, { mirror: true }),
    // The galley house abaft the forecastle's break, the radar office on it and the platform out to the break.
    { kind: 'block', half: [[56.6, 0], [56.6, 1.95], [59.4, 2.2], [61.4, 2.8], [63.1, 2.8], [63.1, 0]], z0: UPPER, z: 20.4, colour: 'upper', id: 'galley', receives: true },
    { kind: 'block', rect: [57.1, 58.8, -1.7, 0.9], z0: 20.4, z: 27.5, colour: 'upper' },
    ...float(57.9, 0.75, 27.5, 9.8, 5, { across: true }),
    // The tripod foremast with its crow's nest.
    { kind: 'mast', x: 57.7, y: 0, legs: [[55.6, 1.85], [55.6, -1.85]], z: 90, platform: 0.45, platformZ: 65 },
    ...float(64.4, 4.35, FORECASTLE + 1, 9.5, 2.2, { mirror: true }),
    // The forward superstructure on the forecastle deck, and the signal deck over it from the mast to No. 2 gun.
    { kind: 'block', half: [[61.2, 0], [61.2, 1.6], [63, 1.9], [66.4, 3.05], [77.4, 3.05], [79.9, 1.75], [79.9, 0]], z0: FORECASTLE, z: SIGNAL - 1, colour: 'upper' },
    {
      kind: 'deck', id: 'signal', surface: 'steel', z0: SIGNAL - 1.5, z: SIGNAL,
      half: [[59.1, 0], [59.1, 1.4], [61.3, 3.05], [73.8, 3.05], [75.1, 3.22], [76.4, 3.05], [77.6, 3.02], [80.4, 2.35], [81.3, 1.75], [81.8, 0.95], [82, 0]],
    },
    // The bridge wings' Oerlikons on their sponsons.
    { kind: 'block', poly: [[61.4, 3], [61.4, 4], [61.9, 4.75], [62.7, 5.05], [63.5, 5.05], [64.3, 4.75], [64.8, 4], [64.8, 3]], z0: SIGNAL - 1.5, z: SIGNAL + 1, colour: 'steel', receives: true, mirror: true },
    { kind: 'tub', x: 63.1, y: 3.9, r: 1.02, z0: SIGNAL + 1, z: SIGNAL + 4, mirror: true },
    ...light(63.1, 3.9, SIGNAL + 1, 0, { mirror: true, barrelFt: 5 }),
    // The chart house, radar office and wheelhouse, the lookouts' platform, and the open bridge with its wings.
    { kind: 'block', half: [[59.4, 0], [59.4, 1], [61.9, 1], [61.9, 1.95], [68.4, 1.95], [70, 0.6], [70, 0]], z0: SIGNAL, z: 34, colour: 'upper' },
    { kind: 'block', half: [[61.1, 0], [61.1, 2], [61.4, 2.3], [63.1, 2.3], [63.5, 2], [63.5, 0]], z0: 33, z: 35, colour: 'steel', receives: true },
    { kind: 'block', half: [[63.5, 0], [63.5, 2.05], [68.35, 2.05], [70.05, 0.75], [70.2, 0]], z0: 34, z: 36, colour: 'steel', receives: true, wall: 3 },
    { kind: 'block', poly: [[64.6, 2], [64.6, 3.5], [67.1, 3.28], [67.35, 3], [67.35, 2]], z0: 32.5, z: 34.5, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', rect: [66.6, 67.9, -0.7, 0.7], z0: 36, z: 37.2, colour: 'upper' },
    { kind: 'searchlight', x: 65.4, y: 2.75, r: 0.42, z: 36.5, mirror: true },
    // The director control tower, and the rangefinder director on its pedestal abaft it.
    { kind: 'block', circle: [63.25, 0, 0.82], z0: 35, z: 44, colour: 'upperLight' },
    { kind: 'block', circle: [61.1, 0, 1.4], z0: 41.5, z: 44, colour: 'upper', receives: true },
    { kind: 'block', circle: [61.1, 0, 0.72], z0: 44, z: 48.5, colour: 'upperLight' },
    { kind: 'block', rect: [60.75, 61.35, -1.05, 1.05], z0: 46, z: 47.5, colour: 'upper' },
    // No. 2 and No. 1 guns, their ready-use lockers.
    { kind: 'block', rect: [78.2, 79.1, 0.1, 0.6], z0: SIGNAL, z: SIGNAL + 3.5, colour: 'upper', mirror: true },
    shielded(75.1, SIGNAL, 0, GUN),
    { kind: 'block', rect: [86.7, 87.6, 0.1, 0.5], z0: FORECASTLE, z: FORECASTLE + 3.5, colour: 'upper', mirror: true },
    shielded(83.2, FORECASTLE, 0, GUN),
    // The breakwater, the capstans and the cables to the hawse pipes.
    { kind: 'block', poly: [[86.35, 4], [86.65, 4], [88.5, 1.6], [88.2, 1.6]], z0: FORECASTLE, z: FORECASTLE + 4, colour: 'upper', mirror: true },
    { kind: 'block', circle: [90.95, 0.95, 0.4], z0: FORECASTLE, z: FORECASTLE + 5, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'bow', points: [[91.5, 1.1], [96.3, 0.75]] },
    { kind: 'chain', on: 'bow', points: [[91.5, -1.1], [96.3, -0.75]] },
  ],
}
