import type { OffPlan, Part, ShipRecord } from '../record.ts'
import { anchors, box, director, ESCORT_FT, escortHull, forty, offPlan, racks, round, throwers, twenty, whaleboat } from './escortParts.ts'
import { fittings } from './fittings.ts'

/**
 * The Rudderow class destroyer escorts, from USS Rudderow's Booklet of General Plans (Bethlehem's sheets of 1943, in a
 * later issue; public domain, from the Internet Archive's copy; `art/plans/README.md`): her main deck, and laid over it
 * by the frames her superstructure deck and navigating bridge; and her outboard profile for every height. Everything
 * on her is read off the sheets over a grid of hundredths of her length and laid back over them.
 *
 * The issue is from after her torpedo tubes and 20 mm guns had been taken out. They are put back where the John C.
 * Butler class, armed alike on the same hull and the same shape of superstructure deck, carried them (`offPlan`),
 * all but the raised pair beside the stack, whose platform her deck has no place for. Left
 * out: rails, ladders, small vents, hose racks and the sheer of the deck, which is drawn in two levels.
 */
const { bitts, float, house5, light, tubes, winch } = fittings(ESCORT_FT)

const MAIN = 10.5
const BOW = 17
const HOUSE = 18.3
const BRIDGE = 26.8

const added: OffPlan = {
  plan: 'added', what: 'torpedo tubes and 20 mm guns',
  source: 'the John C. Butler class\'s Booklet of General Plans of 1944, armed alike on the same hull and superstructure deck: her triple tubes and eight of her ten 20 mm where that class carried them (the fit by class is from src/data/classes/rudderow.json)',
}

export const rudderow: ShipRecord = {
  name: 'Rudderow class',
  asOf: 'as completed in 1944',
  planLengthFt: ESCORT_FT,
  hull: escortHull,
  hullZ: 6,
  parts: [
    { kind: 'deck', id: 'main', surface: 'steel', z0: 6, z: MAIN, hull: { from: 0, to: 80.7, inset: 0.1 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 6, z: BOW, hull: { from: 80.6, to: 99.9, inset: 0.1 } },
    // The quarterdeck: the depth charge racks, the smoke generator, and the stern pair of 20 mm.
    ...racks(0.9, 6.2, 2.35, 0.48, MAIN),
    { kind: 'block', capsule: [0.6, 1.6, 0.3, 0.95], z0: MAIN, z: MAIN + 2.4, colour: 'upperLight' }, box([4.1, 5.2, 1.15, 1.6], MAIN, MAIN + 2.6), round(6.75, -0.4, MAIN, 0.27, 2.4),
    ...offPlan(added, [
      { kind: 'block', z0: MAIN, z: MAIN + 0.6, colour: 'steel', receives: true, wall: 3.8, half: [[7.7, 0], [7.7, 1.7], [8.2, 2.6], [8.9, 3.2], [9.8, 3.42], [10.8, 3.32], [11.8, 3.32], [11.8, 0]] },
      ...light(9.8, 1.65, MAIN + 0.6, 180, { barrelFt: 7, mirror: true }),
    ]),
    ...bitts(7.5, 3.95, MAIN, { lengthFt: 2.6, mirror: true }), ...bitts(22.25, 5, MAIN, { lengthFt: 2.6, mirror: true }), ...bitts(47, 5.2, MAIN, { lengthFt: 2.6, mirror: true }),
    // No. 2 5-inch gun, the towing pad and the loading machine.
    house5(17.07, MAIN, 180), box([13.1, 14.4, -0.42, 0.42], MAIN, MAIN + 1.4, 'steel'),
    ...winch(20.1, -3.8, MAIN, 3.4, 2.6),
    { kind: 'block', poly: [[21.5, 2.7], [21.3, 1.4], [21.7, -1.2], [22.3, -1.6], [22.3, -2.9], [23.3, -2.9], [23.3, -1.6], [23.9, -1.2], [24.3, 1.4], [24.1, 2.7]], z0: MAIN, z: MAIN + 3.4, colour: 'upper' },
    ...throwers([25.95, 29, 32, 34.45], 4.42, [0.12, 1.55], [4.72, 5.5], MAIN),
    ...float(41.15, 5.32, MAIN + 4, 8.6, 2.6, { mirror: true }),
    ...winch(43.8, -3.75, MAIN, 3, 2.8), ...winch(40.7, 3.7, MAIN, 3, 2.8),
    // The after house and the superstructure deck on it, with the twin 40 mm and its director.
    {
      kind: 'block', z0: MAIN, z: HOUSE, colour: 'upper', receives: true,
      poly: [[25.3, -2.6], [46.4, -2.6], [46.4, -3.2], [49.8, -3.2], [49.8, -1.6], [57, -1.6], [57, 2.68], [50.6, 2.68], [50.6, 3.65], [44.1, 3.65], [44.1, 2.68], [25.3, 2.68]],
    },
    ...[-2.98, 3.05].map((y): Part => box([29.1, 32.45, y - 0.34, y + 0.34], HOUSE - 2, HOUSE + 1.4, 'deck')),
    ...forty(28.05, 2.28, HOUSE, 3.8, 180),
    ...director(33.85, 0, 0.97, HOUSE + 3),
    { kind: 'mast', x: 35.8, y: 0, legs: [[34.9, -0.55], [34.9, 0.6]], z: 31, platform: 0.14, platformZ: 28 },
    ...offPlan(added, [
      ...tubes(37.4, 46, HOUSE, 3, 180, { pivot: 40.3 }),
      ...[-3.9, 3.9].flatMap((y) => twenty(48.1, y, 1.62, HOUSE, 3.6, 180)),
    ]),
    box([46.35, 47.4, -0.9, 0.9], HOUSE, HOUSE + 3), round(47.4, -1.65, HOUSE, 0.26, 3), round(47.4, 1.65, HOUSE, 0.26, 3),
    // The stack on its uptakes, raked, wider fore and aft than across.
    { kind: 'block', half: [[49.4, 0], [49.4, 0.8], [53.6, 0.95], [57.8, 0.95], [57.8, 0]], z0: HOUSE, z: HOUSE + 4, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [50.5, 52.9, -0.86, 0.9], z: 35.5, blackTop: true },
    box([53.55, 53.75, -1.6, 2.66], HOUSE, HOUSE + 0.5, 'steel'), ...[54.4, 55.4].map((x): Part => box([x, x + 0.7, -0.55, 0.55], HOUSE + 4, HOUSE + 5, 'steel')),
    box([56.95, 57.75, 1.9, 3.1], HOUSE, HOUSE + 3.4),
    // The whaleboat to port on its davits.
    ...whaleboat(55.3, -4.05, MAIN + 9, -9),
    ...[52.4, 59.2].flatMap((x): Part[] => [{ kind: 'block', circle: [x, -4.95, 0.32], z0: MAIN, z: MAIN + 12, colour: 'steel' }, { kind: 'jib', from: [x, -4.95], to: [x + (x < 57 ? 0.8 : -1), -4.2], z: MAIN + 15, width: 0.18 }]),
    // The bridge: its house on the main deck, the superstructure deck's wings with the life floats, and the house on it.
    { kind: 'block', half: [[57, 0], [57, 3.3], [64, 3.3], [66.2, 3.92], [76.2, 3.75], [76.2, 0]], z0: MAIN, z: HOUSE + 0.4, colour: 'upper', receives: true },
    { kind: 'block', half: [[63.3, 0], [63.3, 4.95], [65, 4.95], [65.8, 4.25], [73.15, 4.25], [73.15, 0]], z0: HOUSE + 0.4, z: HOUSE + 1.4, colour: 'steel', receives: true, wall: 3.4 },
    ...offPlan(added, [69.4, 71.6].flatMap((x) => light(x, 3.55, HOUSE + 1.4, 30, { barrelFt: 7, mirror: true }))),
    ...float(65.95, 4.72, HOUSE + 2.6, 8.8, 3.4, { mirror: true }),
    box([73.15, 76.45, -3.42, -2.75], HOUSE - 1, HOUSE + 1.8, 'deck'), box([73.15, 76.45, 2.8, 3.5], HOUSE - 1, HOUSE + 1.8, 'deck'),
    ...forty(74.85, 2.28, HOUSE + 2, 3.8, 0),
    { kind: 'block', half: [[57.9, 0], [57.9, 3.25], [65.8, 3.25], [66.8, 2.2], [71.5, 2.2], [71.5, 0]], z0: HOUSE, z: BRIDGE - 0.8, colour: 'upper' },
    // The navigating bridge, open aft with the 5-inch director and the lookouts, and the pilot house ahead of it.
    {
      kind: 'block', z0: BRIDGE - 0.8, z: BRIDGE, colour: 'steel', receives: true, wall: 3.6,
      half: [[57.8, 0], [57.8, 3], [58.1, 3.28], [61.1, 3.28], [61.2, 3.9], [61.7, 4.42], [62.6, 4.5], [64, 4.2], [64.6, 3.75], [64.75, 3.28], [67.4, 3.28], [68.3, 2.52], [70.4, 2.52], [71.7, 1.2], [71.7, 0]],
    },
    ...[-1.95, 1.95].map((y): Part => box([57, 57.75, y - 1.15, y + 1.15], BRIDGE - 1, BRIDGE + 2.6, 'deck')),
    ...[-3.45, 3.45].flatMap((y): Part[] => [round(62, y, BRIDGE, 0.26, 4), round(63.85, y, BRIDGE, 0.26, 4)]),
    ...[-4.6, 4.6].map((y): Part => ({ kind: 'searchlight', x: 62.65, y, r: 0.26, z: BRIDGE + 5 })),
    { kind: 'tub', x: 60.3, y: 2.1, r: 0.88, z0: BRIDGE, z: BRIDGE + 6, mirror: true }, { kind: 'block', circle: [60.3, 2.1, 0.24], z0: BRIDGE + 2, z: BRIDGE + 6, colour: 'upperLight', mirror: true },
    { kind: 'block', capsule: [58.3, 62.2, -1, 1], z0: BRIDGE, z: BRIDGE + 2.5, colour: 'upper', receives: true },
    { kind: 'block', circle: [59.1, 0, 0.5], z0: BRIDGE + 2.5, z: BRIDGE + 8.4, colour: 'upper' }, box([58.98, 59.22, -0.95, 0.95], BRIDGE + 7, BRIDGE + 9, 'steel'),
    round(61, 0, BRIDGE + 2.5, 0.3, 5), round(62.85, 0, BRIDGE, 0.24, 4.6),
    { kind: 'block', half: [[64.75, 0], [64.75, 2.48], [67.1, 2.48], [69, 1], [69, 0]], z0: BRIDGE, z: BRIDGE + 7, colour: 'upper', receives: true },
    box([65.9, 67, 0.7, 1.7], BRIDGE + 7, BRIDGE + 7.8, 'steel'), round(66.3, -2.7, BRIDGE, 0.14, 12), round(68.1, 0, BRIDGE + 7, 0.2, 5),
    box([69.4, 70, -1.6, 1.6], BRIDGE, BRIDGE + 2.4, 'deck'),
    ...director(71.35, 0, 1, BRIDGE + 1),
    { kind: 'mast', x: 57.6, y: 0, legs: [], z: 98, platform: 0.3, platformZ: 76 }, { kind: 'block', rect: [55.55, 55.7, -1.9, 1.9], z0: BRIDGE + 1, z: BRIDGE + 1.6, colour: 'steel' },
    // Before the bridge: the ready lockers, the Hedgehog and the breakwater, then No. 1 5-inch gun and the forecastle.
    ...[-2.4, 2.45].flatMap((y): Part[] => [-0.72, 0, 0.72].map((d): Part => box([76.3, 77.6, y + d - 0.32, y + d + 0.32], MAIN + 2, MAIN + 5.4))),
    { kind: 'block', rect: [77.8, 79.3, -0.92, 0.92], z0: MAIN, z: MAIN + 5, colour: 'steel', receives: true },
    ...Array.from({ length: 24 }, (_, i): Part => ({ kind: 'block', circle: [77.95 + (i % 6) * 0.24, -0.6 + Math.floor(i / 6) * 0.4, 0.085], z0: MAIN + 5, z: MAIN + 7.6, colour: 'upperLight' })),
    round(80, 0, MAIN + 3, 0.32, 4),
    { kind: 'block', poly: [[78.8, 3.5], [80.6, 2], [80.6, 0], [80.75, 0], [80.75, 2.12], [78.9, 3.68]], z0: MAIN, z: BOW + 2.6, colour: 'steel', mirror: true },
    house5(84.65, BOW, 0),
    ...bitts(77.7, 4.4, MAIN + 3, { lengthFt: 4, mirror: true }), ...bitts(89.9, 3.1, BOW, { lengthFt: 3.2, mirror: true }),
    box([88.75, 89.4, -0.35, 0.35], BOW, BOW + 3.6), round(91.15, 0, BOW, 0.38, 3.6), round(91.9, 0.72, BOW, 0.34, 1.4), round(91.9, -0.72, BOW, 0.34, 1.4),
    { kind: 'chain', on: 'bow', points: [[92.2, 0.8], [94.1, 1.4]] }, { kind: 'chain', on: 'bow', points: [[92.2, -0.8], [94.1, -1.4]] },
    ...anchors([94.1, 1.4], [96.5, 1.98], BOW),
  ],
}
