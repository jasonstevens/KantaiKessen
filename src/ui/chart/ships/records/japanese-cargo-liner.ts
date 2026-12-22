import type { ShipRecord } from '../record.ts'
import { derricks, cargoHatch, kingPosts, mast, vents, winches, windlass } from './cargo.ts'
import { coveredBoat } from './fittings.ts'

/**
 * The Japanese cargo liners, drawn as Nippon Yusen's six Nagara Maru class (Nagara, Nako, Naruto, Nojima, Noshiro and
 * Noto Maru, 1934-35), from ONI 208-J's plan and side view of them (`art/plans/README.md`). Her hull is the plan's
 * outline by `scripts/tracePlan.ts`, run smooth past the breaks of her decks, where the plan draws a notch and the
 * photograph has none. Her decks' breaks, bridge, funnel, masts and king posts are read off the plan over a grid of
 * hundredths of her length. The plan leaves her cargo gear out: her six hatches, winches, ventilators and boats are
 * off the photograph from straight overhead on the same page, laid to the plan's stations by her masts and breaks,
 * and the hatches amidships and boats check with the side view. Heights are the side view's, at the plan's scale. No
 * gun is drawn: neither shows one, and what each ship was given is not recorded here.
 */
export const japaneseCargoLiner: ShipRecord = {
  name: 'Japanese cargo liner',
  asOf: 'the Nagara Maru class, as in the manual of 1945',
  planLengthFt: 470,
  hull: [[0, 0], [0.2, 0.9], [0.6, 1.75], [1.2, 2.55], [2, 3.34], [3, 3.95], [4, 4.38], [5.5, 4.8], [7, 5.08], [9, 5.33], [11, 5.55], [14, 5.86], [17, 6.18], [20, 6.42], [24, 6.55], [30, 6.6], [45, 6.62], [60, 6.62], [68, 6.58], [74, 6.32], [80, 5.92], [85, 5.5], [90, 5.03], [93, 4.35], [95, 3.72], [97, 2.8], [98.5, 1.82], [99.3, 1.18], [99.8, 0.65], [100, 0]],
  hullZ: 15,
  parts: [
    { kind: 'deck', id: 'poop', surface: 'steel', z0: 15, z: 23, hull: { from: 0, to: 8.9, inset: 0.1 } },
    { kind: 'deck', id: 'wellAft', surface: 'steel', z0: 13, z: 15.5, hull: { from: 8.9, to: 30.8, inset: 0.12 } },
    { kind: 'deck', id: 'bridgeDeck', surface: 'steel', z0: 15, z: 22, hull: { from: 30.8, to: 68.2, inset: 0.1 } },
    { kind: 'deck', id: 'wellFore', surface: 'steel', z0: 13, z: 17, hull: { from: 68.2, to: 89.8, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 15, z: 28, hull: { from: 89.8, to: 100, inset: 0.1 } },
    // Her six hatches.
    ...cargoHatch(10.6, 15.6, 2.15, 15.5),
    ...cargoHatch(20.6, 29, 2.3, 15.5),
    ...cargoHatch(32.8, 37.9, 2.45, 22),
    ...cargoHatch(58.4, 65.6, 2.45, 22),
    ...cargoHatch(71.2, 79, 2.45, 17),
    ...cargoHatch(84.6, 89, 2.2, 17),
    // The house: its long lower tiers to the ship's side, the bridge and its wings across her fore end, the wheelhouse.
    { kind: 'block', id: 'house', half: [[39, 0], [39, 4.3], [39.4, 4.3], [39.4, 6.42], [55.3, 6.42], [56.25, 2], [56.35, 0]], z0: 22, z: 38, colour: 'upper', receives: true },
    { kind: 'block', id: 'boatDeckHouse', rect: [40.2, 47.6, -3.6, 3.6], z0: 38, z: 44, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridgeHouse', rect: [49.4, 54.3, -4.3, 4.3], z0: 38, z: 47, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge', half: [[54.1, 0], [54.1, 6.75], [55.2, 6.75], [56.2, 2.2], [56.3, 0]], z0: 38, z: 50, colour: 'upper', wall: 0.16, receives: true },
    { kind: 'block', id: 'wheelhouse', half: [[50.9, 0], [50.9, 2.3], [55.4, 2.3], [55.9, 1.1], [56, 0]], z0: 47, z: 55, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [52.2, 55.2, -1.4, 1.4], z0: 55, z: 57.2, colour: 'upperLight' },
    { kind: 'funnel', oval: [41.7, 45.6, -1.5, 1.5], z: 67, blackTop: true },
    { kind: 'block', rect: [46.1, 47.4, -2.9, -1.2], z0: 44, z: 47, colour: 'upperLight' },
    { kind: 'block', rect: [46.4, 47.3, 0.5, 2.1], z0: 44, z: 46.5, colour: 'upperLight' },
    ...vents([[48.5, 2.4], [48.5, 4.6]], 38, 13),
    ...vents([[40.7, 3.1]], 44, 7),
    coveredBoat(40.4, 46.9, 5.5, 1.75, 38, 43.5, { sharp: true, mirror: true }),
    // Her masts and king posts, and the winches and ventilators at their feet.
    mast(17.3, 110, 80),
    mast(81.6, 115, 80),
    ...kingPosts(30.3, 3.15, 15.5, 71),
    ...kingPosts(57, 3.2, 22, 71),
    ...kingPosts(68.4, 3.2, 17, 73),
    ...winches(16.4, [1.5], 15.5),
    ...winches(18.6, [0.9, 2.4], 15.5),
    ...winches(31.6, [1.4], 22),
    ...winches(66.6, [0.8, 2.3], 22),
    ...winches(69.8, [1.5], 17),
    ...winches(80.2, [1.4, 2.8], 17),
    ...winches(83.2, [1.4, 2.8], 17),
    ...vents([[17.4, 3.6], [29.9, 1.4], [81.6, 4.1], [69.6, 3.3]], 15.5, 14),
    ...vents([[8, 2.2], [31.4, 4.3], [58, 4.2], [67.2, 4.2], [90.4, 1.9]], 23, 6),
    // Her derricks, lowered over the hatches they work.
    ...derricks(16.9, 7.8, 0.7, 1.7, 26),
    ...derricks(17.7, 28, 0.7, 2.2, 23),
    ...derricks(30, 19.6, 2.9, 2, 24),
    ...derricks(30.7, 38.4, 2.9, 1.3, 30),
    ...derricks(57.4, 66.8, 2.9, 3.6, 30),
    ...derricks(68, 58, 2.9, 3.5, 31),
    ...derricks(68.8, 78.4, 2.9, 2.4, 25),
    ...derricks(81.2, 71, 0.7, 1.8, 27),
    ...derricks(82, 91.2, 0.7, 1.6, 31),
    // On the poop, the steering house and a skylight; on the forecastle, the windlass.
    { kind: 'block', rect: [3.2, 5.4, -1.1, 1.1], z0: 23, z: 25.6, colour: 'upper' },
    { kind: 'block', rect: [7.1, 8.3, -2.6, 2.6], z0: 23, z: 27, colour: 'upper' },
    ...winches(6.3, [1.2], 23),
    ...windlass(94, 'forecastle', 28, [97.6, 1.7]),
    { kind: 'dots', on: 'forecastle', at: [[92, 3.4], [92, -3.4], [96.4, 2.5], [96.4, -2.5]], r: 0.22 },
  ],
}
