import type { Part, ShipRecord } from '../record.ts'
import { anchors, box, director, ESCORT_FT, escortHull, forty, racks, round, throwers, twenty, whaleboat } from './escortParts.ts'
import { fittings } from './fittings.ts'

/**
 * The John C. Butler class destroyer escorts, from the Bureau of Ships' Booklet of General Plans for DE-339 to 372 of
 * 1944 (public domain, from the Internet Archive's copy; `art/plans/README.md`): their main deck, and laid over it by
 * the frames their superstructure deck and bridges; and their outboard profile, on its drawn waterline, for every
 * height. Everything on them is read off the sheets over a grid of hundredths of their length and laid back over them.
 *
 * They stand with the twin 40 mm aft that the booklet says every ship had until quadruple mounts came, and with the
 * open bridge of the first ships. Left out: rails, ladders, vents under a foot across, hose racks and the sheer of the
 * deck, which is drawn in two levels.
 */
const { bitts, float, house5, tubes, winch } = fittings(ESCORT_FT)

const MAIN = 10.5
const BOW = 17
const HOUSE = 18.3
const BRIDGE = 27.6

export const johnCButler: ShipRecord = {
  name: 'John C. Butler class',
  asOf: 'as completed in 1944',
  planLengthFt: ESCORT_FT,
  hull: escortHull,
  hullZ: 6,
  parts: [
    { kind: 'deck', id: 'main', surface: 'steel', z0: 6, z: MAIN, hull: { from: 0, to: 80.6, inset: 0.1 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 6, z: BOW, hull: { from: 80.4, to: 99.9, inset: 0.1 } },
    // The quarterdeck: the depth charge racks, the smoke generators, vents and the towing pad.
    ...racks(0.9, 6.1, 2.2, 0.5, MAIN),
    { kind: 'block', capsule: [0.7, 2.2, 0.35, 0.72], z0: MAIN, z: MAIN + 2, colour: 'upperLight' },
    { kind: 'block', capsule: [0.7, 2.2, 0.82, 1.19], z0: MAIN, z: MAIN + 2, colour: 'upperLight' },
    round(1.9, -1.05, MAIN, 0.42, 3), round(2.95, -1.05, MAIN, 0.45, 3), round(2.95, 0.85, MAIN, 0.34, 3), round(4.1, 0.85, MAIN, 0.46, 3),
    { kind: 'block', poly: [[4.85, -0.35], [5.2, -0.52], [5.75, -0.52], [6.1, -0.35], [6.1, 0.1], [5.75, 0.3], [5.2, 0.3], [4.85, 0.1]], z0: MAIN, z: MAIN + 1, colour: 'steel' },
    round(6.9, -0.45, MAIN, 0.26, 3),
    ...bitts(6.95, 3.78, MAIN, { lengthFt: 2.6, mirror: true }),
    // The two 20 mm on the stern within one shield, and their lockers.
    {
      kind: 'block', z0: MAIN, z: MAIN + 0.6, colour: 'steel', receives: true, wall: 3.8,
      half: [[7.5, 0], [7.5, 1.7], [8, 2.6], [8.7, 3.2], [9.6, 3.42], [10.6, 3.32], [11.95, 3.32], [11.95, 0.75], [11.5, 0.55], [11.5, 0]],
    },
    ...[-1.65, 1.65].flatMap((y): Part[] => [...fittings(ESCORT_FT).light(9.6, y, MAIN + 0.6, 180, { barrelFt: 7 }), box([7.6, 8.2, y - 0.75, y + 0.75], MAIN + 0.6, MAIN + 3.4), box([11.25, 11.8, y * 1.35 - 0.7, y * 1.35 + 0.7], MAIN + 0.6, MAIN + 3.4)]),
    // No. 2 5-inch gun, and the loading machine beside it for drill.
    house5(16.97, MAIN, 180),
    { kind: 'block', poly: [[21.7, 2.75], [21.5, 1.4], [21.85, -1.2], [22.35, -1.55], [22.35, -2.85], [23.95, -2.85], [23.95, -1.55], [24.35, -1.2], [24.6, 1.4], [24.4, 2.75]], z0: MAIN, z: MAIN + 3.4, colour: 'upper' },
    ...bitts(22.6, 4.9, MAIN, { lengthFt: 2.6, mirror: true }),
    // The depth charge throwers and the after life rafts.
    ...throwers([25.75, 28.55, 31.45, 34.3], 4.28, [0.12, 1.55], [4.62, 5.42], MAIN),
    ...float(38.05, 4.92, MAIN + 5, 8.4, 4, { mirror: true }),
    // The after house, wider under the after pair of 20 mm, and the superstructure deck on it.
    {
      kind: 'block', z0: MAIN, z: HOUSE, colour: 'upper', receives: true,
      poly: [[25.45, -2.68], [46.5, -2.68], [46.5, -4.4], [49.7, -4.4], [49.7, -1.9], [58.6, -1.9], [58.6, 3.35], [49.7, 3.35], [49.7, 4.4], [46.5, 4.4], [46.5, 4.12], [45.3, 4.12], [45.3, 2.72], [41.8, 2.72], [41.8, 4.1], [40.3, 4.1], [40.3, 2.72], [25.45, 2.72]],
    },
    ...[-3, 3.05].map((y): Part => box([26.6, 30.5, y - 0.26, y + 0.26], HOUSE - 2, HOUSE + 1.4, 'deck')),
    ...forty(28.6, 2.55, HOUSE, 3.8, 180),
    box([31, 32, 2.05, 2.5], HOUSE, HOUSE + 2.6), box([33.4, 36, 2.1, 2.5], HOUSE, HOUSE + 2.6), round(31.15, 0.1, HOUSE, 0.24, 2.4),
    round(32.45, 0, HOUSE, 0.22, 5),
    ...director(34.3, 0, 0.88, HOUSE + 3),
    { kind: 'mast', x: 36.35, y: 0, legs: [], z: 38, platform: 0.16, platformZ: 30 },
    { kind: 'jib', from: [36.05, -2.3], to: [33.1, -2.9], z: HOUSE + 8, width: 0.22 },
    { kind: 'block', circle: [36.05, -2.3, 0.3], z0: HOUSE, z: HOUSE + 8, colour: 'upper' },
    // The triple torpedo tubes, trained aft.
    ...tubes(38, 46.6, HOUSE, 3, 180, { pivot: 40.9 }),
    box([46.9, 47.9, -0.9, 0.9], HOUSE, HOUSE + 3.4), box([48.1, 49.75, -0.9, 0.95], HOUSE, HOUSE + 5), box([48, 50, 1.1, 1.55], HOUSE, HOUSE + 3), round(47.25, -1.8, HOUSE, 0.24, 3), round(47.25, 1.8, HOUSE, 0.24, 3),
    // The stack on its uptakes, between the two pairs of 20 mm, the forward pair a level higher.
    { kind: 'block', half: [[49.8, 0], [49.8, 0.55], [50.2, 0.95], [53.2, 0.95], [53.8, 0.65], [58.6, 0.65], [58.6, 0]], z0: HOUSE, z: HOUSE + 5, colour: 'upper', receives: true },
    { kind: 'funnel', circle: [51.75, 0, 0.92], z: 35, blackTop: true },
    ...[-4.1, 4.1].flatMap((y) => twenty(48.2, y, 1.66, HOUSE, 3.6, 180)),
    { kind: 'block', circle: [51.3, -2.65, 1.2], z0: MAIN, z: HOUSE + 5, colour: 'upper' }, { kind: 'block', circle: [51.3, 3, 1.2], z0: MAIN, z: HOUSE + 5, colour: 'upper' },
    ...twenty(51.3, -2.65, 1.62, HOUSE + 5.6, 3.6, 270), ...twenty(51.3, 3.35, 1.62, HOUSE + 5.6, 3.6, 90),
    // The whaleboat to port on its davits, inboard, and the net and vegetable racks.
    box([54.6, 58.3, -2.8, -2], HOUSE, HOUSE + 2.4, 'deck'), box([55.2, 58.3, 2.35, 3.3], HOUSE, HOUSE + 3, 'deck'), box([55.1, 59, 3.42, 4.05], HOUSE - 2, HOUSE + 1, 'deck'),
    ...whaleboat(56.9, -4.4, MAIN + 10, -11),
    ...[53.9, 61.35].flatMap((x): Part[] => [{ kind: 'block', circle: [x, -5.15, 0.32], z0: MAIN, z: MAIN + 12, colour: 'steel' }, { kind: 'jib', from: [x, -5.15], to: [x + (x < 57 ? 0.8 : -1), -4.5], z: MAIN + 15, width: 0.18 }]),
    ...bitts(43.9, 5.3, MAIN, { lengthFt: 2.6, mirror: true }),
    // The bridge: its house on the main deck, and the superstructure deck with its wings for four 20 mm and No. 1 40 mm.
    { kind: 'block', half: [[58.6, 0], [58.6, 3.35], [62.4, 3.35], [62.4, 3.9], [76.4, 3.6], [76.4, 0]], z0: MAIN, z: HOUSE + 0.4, colour: 'upper', receives: true },
    {
      kind: 'block', z0: HOUSE + 0.4, z: HOUSE + 1.4, colour: 'steel', receives: true, wall: 3.6,
      half: [[63.4, 0], [63.4, 5.42], [65.1, 5.42], [66.3, 4.42], [67.8, 4.42], [68.25, 5.28], [71.7, 5.16], [72.5, 4.95], [73.1, 4.5], [73.35, 3.85], [73.3, 3.45], [74.1, 3.28], [74.1, 0]],
    },
    { kind: 'block', rect: [74.2, 76.7, 1.8, 3.42], z0: HOUSE + 0.4, z: HOUSE + 1.4, colour: 'steel', receives: true, wall: 1.2, mirror: true },
    ...[-4.35, 4.35].flatMap((y): Part[] => [69.6, 71.75].flatMap((x) => fittings(ESCORT_FT).light(x, y, HOUSE + 1.4, y < 0 ? 330 : 30, { barrelFt: 7 }))),
    ...forty(75.3, 2.58, HOUSE + 2, 3.8, 0),
    ...float(75.55, 4.25, HOUSE + 1, 8.4, 4, { mirror: true }),
    ...[-2.7, 2.75].map((y): Part => ({ kind: 'block', poly: [[72.6, y - 0.15], [73.05, y + (y < 0 ? 0.6 : -0.6)], [74.05, y + (y < 0 ? -0.25 : 0.25)], [73.6, y + (y < 0 ? -0.95 : 0.95)]], z0: HOUSE + 1.4, z: HOUSE + 4.4, colour: 'upper' })),
    { kind: 'block', half: [[58.5, 0], [58.5, 3.25], [67.9, 3.25], [68.7, 2.45], [70, 2.45], [72.1, 1.55], [72.1, 0]], z0: HOUSE, z: BRIDGE - 0.8, colour: 'upper' },
    // The open bridge, its sponsons with the searchlights and lookouts, the director station, and the pilot house ahead of it.
    {
      kind: 'block', z0: BRIDGE - 0.8, z: BRIDGE, colour: 'steel', receives: true, wall: 3.6,
      half: [[58.25, 0], [58.25, 3], [58.55, 3.28], [61.85, 3.28], [61.85, 3.7], [62.3, 4.15], [64.6, 4.15], [65.1, 3.7], [65.1, 3.28], [66, 3.28], [68, 3.1], [71.95, 1.7], [71.95, 0]],
    },
    ...[-2.3, 2.3].map((y): Part => box([57.2, 58.2, y - 0.9, y + 0.9], BRIDGE - 1, BRIDGE + 2.6, 'deck')),
    ...[-3.55, 3.55].map((y): Part => ({ kind: 'searchlight', x: 62.7, y, r: 0.42, z: BRIDGE + 6 })),
    ...[-3.45, 3.45].map((y): Part => round(64.2, y, BRIDGE, 0.26, 4)), ...[-1.95, 1.95].map((y): Part => round(60.7, y, BRIDGE, 0.26, 4)),
    { kind: 'block', capsule: [59.3, 62.2, -0.85, 0.85], z0: BRIDGE, z: BRIDGE + 3.6, colour: 'upper', receives: true, wall: 3 },
    { kind: 'block', circle: [59.95, 0, 0.36], z0: BRIDGE + 3.6, z: BRIDGE + 9, colour: 'upperLight' }, round(63.45, 0, BRIDGE, 0.24, 4.6),
    { kind: 'block', half: [[64.9, 0], [64.9, 2.4], [68, 2.4], [70.1, 1.15], [70.1, 0]], z0: BRIDGE, z: BRIDGE + 7.4, colour: 'upper', receives: true },
    box([65.2, 66.8, -2.1, -0.9], BRIDGE + 7.4, BRIDGE + 8.2, 'steel'), round(68, 0, BRIDGE + 7.4, 0.24, 3.4),
    ...director(71.75, 0, 0.95, BRIDGE + 1),
    { kind: 'mast', x: 58.2, y: 0, legs: [], z: 100, platform: 0.3, platformZ: 78 },
    // Before the bridge: the ready lockers, the Hedgehog and the breakwater, then No. 1 5-inch gun and the forecastle.
    ...[-2.75, 2.75].map((y): Part => box([76.5, 77.7, y - 0.68, y + 0.68], MAIN, MAIN + 6)),
    { kind: 'block', half: [[77.4, 0], [77.4, 0.62], [77.8, 0.9], [79.4, 0.9], [79.8, 0.62], [79.8, 0]], z0: MAIN, z: MAIN + 4.4, colour: 'steel', receives: true },
    ...Array.from({ length: 24 }, (_, i): Part => ({ kind: 'block', circle: [77.85 + (i % 6) * 0.3, -0.52 + Math.floor(i / 6) * 0.35, 0.09], z0: MAIN + 4.4, z: MAIN + 7, colour: 'upperLight' })),
    { kind: 'block', poly: [[78.95, 3.6], [80.45, 2.6], [80.45, 0], [80.6, 0], [80.6, 2.72], [79.05, 3.78]], z0: MAIN, z: BOW + 2.6, colour: 'steel', mirror: true },
    house5(85.12, BOW, 0),
    ...bitts(79.7, 4.12, MAIN + 3, { lengthFt: 2.6, mirror: true }), ...bitts(90.5, 2.72, BOW, { lengthFt: 2.6, mirror: true }),
    ...winch(89.3, 0, BOW, 6, 3.6), round(91.45, 0, BOW, 0.42, 3.6), round(92.2, 0.75, BOW, 0.36, 1.4), round(92.2, -0.75, BOW, 0.36, 1.4),
    { kind: 'chain', on: 'bow', points: [[92.4, 0.85], [94, 1.35]] }, { kind: 'chain', on: 'bow', points: [[92.4, -0.85], [94, -1.35]] },
    ...anchors([94, 1.35], [96.35, 1.95], BOW),
  ],
}
