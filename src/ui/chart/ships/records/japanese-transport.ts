import type { ShipRecord } from '../record.ts'
import { derricks, cargoHatch, kingPosts, mast, vents, winches, windlass } from './cargo.ts'
import { coveredBoat } from './fittings.ts'

/**
 * The Japanese transports, drawn as the Kamogawa Maru class (Kamogawa, Keiyo, Shinko, Tamagawa, Yamagiri, Yamazuki,
 * Yodogawa and Zenyo Maru, 1935-39), from ONI 208-J's plan and side view of them (`art/plans/README.md`). Her hull is
 * the plan's outline by `scripts/tracePlan.ts`, run smooth past the forecastle's break. Her decks' breaks, mast houses,
 * bridge, funnel, mast and king posts are read off the plan over a grid of hundredths of her length. The plan leaves
 * out her hatches, winches and boats: the hatches lie where the side view's derricks reach, as the photograph of
 * Yamazuki Maru from the air on the same page has them, the boats at the side view's davits. Heights are the side
 * view's, at the plan's scale. No gun is drawn: neither shows one.
 */
export const japaneseTransport: ShipRecord = {
  name: 'Japanese transport',
  asOf: 'the Kamogawa Maru class, as in the manual of 1945',
  planLengthFt: 456,
  hull: [[0, 0], [0.15, 0.75], [0.5, 1.6], [1, 2.3], [2, 3.03], [3.5, 3.72], [5, 4.27], [7, 4.83], [9, 5.22], [11.2, 5.57], [14, 5.92], [17, 6.14], [20, 6.22], [45, 6.24], [68, 6.24], [74, 6.18], [79, 5.94], [84, 5.55], [88, 5.18], [90.3, 4.96], [92.5, 4.56], [94.5, 3.95], [96, 3.3], [97.5, 2.38], [98.8, 1.25], [100, 0]],
  hullZ: 13,
  parts: [
    { kind: 'deck', id: 'poop', surface: 'steel', z0: 13, z: 20, hull: { from: 0, to: 11.3, inset: 0.1 } },
    { kind: 'deck', id: 'wellAft', surface: 'steel', z0: 10, z: 13, hull: { from: 11.3, to: 30.9, inset: 0.12 } },
    { kind: 'deck', id: 'bridgeDeck', surface: 'steel', z0: 13, z: 21, hull: { from: 30.9, to: 67.7, inset: 0.1 } },
    { kind: 'deck', id: 'wellFore', surface: 'steel', z0: 10, z: 15, hull: { from: 67.7, to: 90.3, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 13, z: 24, hull: { from: 90.3, to: 100, inset: 0.1 } },
    ...cargoHatch(12.8, 18.6, 2.2, 13),
    ...cargoHatch(23.4, 29.6, 2.3, 13),
    ...cargoHatch(35.2, 40.4, 2.3, 21),
    ...cargoHatch(59.6, 65.8, 2.3, 21),
    ...cargoHatch(69.8, 75.6, 2.3, 15),
    ...cargoHatch(83.4, 88.7, 2.1, 15),
    // The mast houses: the foremast's with its platform wide over it, the after one with her ventilators.
    { kind: 'block', rect: [77, 81.8, -2.3, 2.3], z0: 15, z: 19, colour: 'upper' },
    { kind: 'block', id: 'mastPlatform', rect: [76.3, 82.3, -2.8, 2.8], z0: 19, z: 21.5, colour: 'upperLight', receives: true },
    { kind: 'block', id: 'ventHouse', rect: [19.7, 22.1, -2.35, 2.35], z0: 13, z: 17, colour: 'upper', receives: true },
    // The house: lower tiers to the ship's side, the bridge with its wings over them across the fore end.
    { kind: 'block', half: [[41.3, 0], [41.3, 1.8], [42.2, 3], [42.2, 6.1], [44, 6.1], [44, 0]], z0: 21, z: 27.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'house', half: [[42.9, 0], [42.9, 2], [43.6, 2], [43.6, 6.12], [57.1, 6.12], [57.8, 2], [57.9, 0]], z0: 21, z: 32, colour: 'upper', receives: true },
    { kind: 'block', id: 'boatDeckHouse', rect: [44.4, 52.2, -3.2, 3.2], z0: 32, z: 38, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridgeHouse', rect: [52, 56.2, -4.2, 4.2], z0: 32, z: 43.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge', half: [[56, 0], [56, 6.6], [57.2, 6.6], [57.8, 2.2], [57.9, 0]], z0: 32, z: 46, colour: 'upper', wall: 0.16, receives: true },
    { kind: 'block', id: 'wheelhouse', half: [[52.6, 0], [52.6, 2], [57.1, 2], [57.6, 1], [57.7, 0]], z0: 43.5, z: 48.5, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [54.7, 56.4, -1, 1], z0: 48.5, z: 51, colour: 'upperLight' },
    { kind: 'funnel', oval: [47.8, 51.5, -1.5, 1.5], z: 56, blackTop: true },
    { kind: 'block', rect: [44.8, 46.8, -1.3, 1.3], z0: 38, z: 40.6, colour: 'upperLight' },
    coveredBoat(43.5, 48, 5.25, 1.7, 32, 38.4, { sharp: true, mirror: true }),
    coveredBoat(49.4, 53.1, 5.35, 1.4, 32, 38, { sharp: true, mirror: true }),
    ...vents([[43.3, 2.6], [47.2, 2.3]], 38, 7),
    { kind: 'mast', x: 43.4, y: 0, legs: [], z: 55, platform: 0.12, platformZ: 54 },
    // Mast, king posts, winches, ventilators and derricks.
    mast(33.4, 105, 73),
    mast(79.4, 105, 72),
    ...kingPosts(8.7, 1.95, 20, 60),
    ...kingPosts(67.3, 1.95, 21, 60),
    ...winches(9.9, [2.9], 20),
    ...winches(32, [1.4], 21),
    ...winches(34.3, [1.4, 2.7], 21),
    ...winches(20.4, [1.1], 17),
    ...winches(66.6, [1.2, 3], 21),
    ...winches(77.4, [1.1, 2.2], 21.5),
    ...winches(81.2, [1.1, 2.2], 21.5),
    ...vents([[21.5, 1.9]], 17, 9),
    ...vents([[33.9, 3.9], [58.6, 4]], 21, 8),
    ...vents([[68.4, 3.6], [89.6, 3.1]], 15, 9),
    ...vents([[80.3, 2.4]], 21.5, 14),
    ...derricks(9, 19.3, 1.6, 1.9, 26),
    ...derricks(33, 22.8, 0.7, 1.8, 27),
    ...derricks(33.8, 41, 0.7, 1.6, 29),
    ...derricks(66.9, 58.9, 1.6, 1.8, 29),
    ...derricks(79, 67.9, 0.7, 1.7, 31),
    ...derricks(79.8, 89.9, 0.7, 1.6, 29),
    { kind: 'block', rect: [5.7, 7, -0.9, 0.9], z0: 20, z: 22.5, colour: 'upper' },
    ...winches(3.2, [0.9], 20),
    ...windlass(94, 'forecastle', 24, [97.6, 1.5]),
    { kind: 'dots', on: 'forecastle', at: [[92, 3.3], [92, -3.3], [96.2, 2.2], [96.2, -2.2]], r: 0.22 },
    { kind: 'dots', on: 'poop', at: [[2.4, 2.4], [2.4, -2.4], [6.4, 3.8], [6.4, -3.8]], r: 0.22 },
  ],
}
