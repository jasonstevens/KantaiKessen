import type { Part, ShipRecord } from '../record.ts'
import { derricks, cargoHatch, kingPosts, mast, vents, winches, windlass } from './cargo.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

/** The house at a mast's or king posts' foot, a winch at each corner. */
const mastHouse = (x: number, half: number, deck: number): Part[] => [
  { kind: 'block', rect: [x - 0.85, x + 0.85, -half, half], z0: deck, z: deck + 5, colour: 'upper', receives: true },
  ...winches(x - 1.6, [2.1], deck),
  ...winches(x + 1.6, [2.1], deck),
]

/**
 * The fast cargo liners taken up as armed merchant cruisers, as the Kasii Maru class (Kasii, Kinugasa, Kiyosumi and
 * Kongo Maru, 1934-36, with Kagu Maru), from ONI 208-J's plan and side view of them (`art/plans/README.md`). Her hull
 * is the plan's outline by `scripts/tracePlan.ts`, run smooth past the forecastle's break and the docking bridge. Her
 * house, bridge, funnel, masts and king posts are read off the plan over a grid of hundredths of her length; the plan
 * leaves her deck gear out, so her boats, winches, ventilators and hatches are off the photograph of Kasii Maru from
 * overhead on the same page. Heights are the side view's, at the plan's scale.
 *
 * She is drawn as a merchant ship: the page says she could mount 5 or 6 inch guns and shows none, and no source found
 * says where a cruiser of the class carried hers, so none is drawn.
 */
export const kongoMaru: ShipRecord = {
  name: 'Kongo Maru',
  asOf: 'the Kasii Maru class, as built',
  planLengthFt: 477,
  hull: [[0, 0], [0.06, 0.55], [0.2, 1.0], [0.5, 1.52], [1, 1.98], [1.6, 2.41], [2.3, 2.84], [3.2, 3.28], [4.5, 3.8], [6, 4.31], [8, 4.84], [10, 5.25], [13, 5.72], [17, 6.13], [20, 6.35], [25, 6.53], [30, 6.56], [50, 6.56], [65, 6.53], [70, 6.42], [75, 6.13], [80, 5.7], [84, 5.22], [87, 4.8], [90, 4.42], [92, 4.16], [94, 3.73], [95.5, 3.24], [97, 2.52], [98, 1.93], [98.8, 1.38], [99.3, 0.98], [99.7, 0.58], [99.9, 0.28], [100, 0]],
  hullZ: 16.4,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 16.4, z: 17, hull: { from: 0, to: 90.2, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 16.4, z: 26, hull: { from: 90.2, to: 100, inset: 0.1 } },

    // Aft: the poop house with the docking bridge across it.
    { kind: 'block', half: [[0.3, 0], ...curve([[0.35, 0.7], [0.55, 1.2], [0.95, 1.65]]), [4.3, 1.65], [4.5, 1.92], [7.05, 1.92], [7.05, 0]], z0: 17, z: 24.4, colour: 'upper', receives: true },
    { kind: 'block', capsule: [2.35, 3.32, -4.35, 4.35], z0: 22, z: 25.4, colour: 'upperLight', receives: true },
    ...vents([[4.8, 1.15], [6.6, 1.15]], 24.4, 7),
    ...vents([[10.8, 2.6]], 17, 6),

    // The after hatches, the mainmast and the after king posts, each on its house.
    ...cargoHatch(9.4, 15.6, 2.2, 17, 3, 'boat'),
    ...cargoHatch(21.4, 28.6, 2.3, 17, 3, 'boat'),
    ...cargoHatch(34.4, 39.4, 2.3, 17, 3, 'boat'),
    ...mastHouse(18.6, 1.7, 17),
    ...mastHouse(31.8, 2.75, 17),
    mast(18.6, 113, 73),
    ...kingPosts(31.8, 2.65, 17, 64),
    ...derricks(18.1, 7.4, 1.4, 1.7, 26),
    ...derricks(19.1, 29.8, 1.4, 2.1, 24),
    ...derricks(31.3, 22.4, 2.5, 1.7, 25),
    ...derricks(32.3, 40, 2.5, 4.4, 23),
    ...vents([[19.2, 3.7], [32.6, 3.7]], 17, 13),

    // The house amidships to her sides, cut in at the after end for her boats; the engine casing and funnel.
    { kind: 'block', rect: [40.65, 59.4, -6.45, 6.45], z0: 17, z: 29, colour: 'steel', receives: true },
    { kind: 'block', half: [[40.65, 0], [40.65, 3.95], [48.75, 3.95], [48.75, 6.42], [59.4, 6.42], [59.4, 0]], z0: 29, z: 37, colour: 'steel', receives: true },
    coveredBoat(41.8, 47.8, 5.3, 1.8, 30.5, 35.5, { sharp: true, mirror: true }),
    coveredBoat(52.4, 56, -5.35, 1.4, 38.5, 42.5),
    { kind: 'block', rect: [42.2, 43.7, 0.3, 1.5], z0: 37, z: 42, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [45, 48.4, -1.3, 1.3], z0: 37, z: 42, colour: 'upper', receives: true },
    ...[45.4, 46.55, 47.7].map((x): Part => ({ kind: 'block', rect: [x - 0.42, x + 0.42, 0.15, 1.1], z0: 42, z: 43, colour: 'upperLight', mirror: true })),
    { kind: 'block', rect: [48.4, 53, -2, 2], z0: 37, z: 43.5, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [48.9, 52.4, -1.26, 1.26], z: 62.5, blackTop: true },
    ...vents([[41.4, 3], [44.9, 2.1], [46.6, 2.1], [48.2, 2.6]], 37, 13),
    ...vents([[53.2, 1.6], [53.6, 3.3]], 37, 15),

    // The bridge, stepped out to her sides forward.
    { kind: 'block', half: [[54.2, 0], [54.2, 2.95], [56.35, 2.95], [56.35, 4.4], [58.1, 4.4], [58.1, 0]], z0: 37, z: 44.5, colour: 'upper', receives: true },
    { kind: 'block', half: [[58, 0], [58, 6.5], [59.35, 6.5], ...curve([[59.35, 6.5], [59.6, 4.4], [59.78, 2.1], [59.82, 0]])], z0: 17, z: 45, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'block', rect: [55.2, 58.9, -1.9, 1.9], z0: 44.5, z: 48, colour: 'upperLight', receives: true },

    // The fore deck, its king posts and the foremast.
    ...cargoHatch(61, 65.4, 2.3, 17, 3, 'boat'),
    ...cargoHatch(71.2, 78.6, 2.3, 17, 3, 'boat'),
    ...cargoHatch(84.2, 89, 2.1, 17, 3, 'boat'),
    ...mastHouse(68.1, 2.75, 17),
    ...mastHouse(81.6, 1.7, 17),
    ...kingPosts(68.1, 2.65, 17, 64),
    mast(81.6, 113, 73),
    ...derricks(67.6, 60.4, 2.5, 4.2, 23),
    ...derricks(68.6, 77.8, 2.5, 1.8, 24),
    ...derricks(81.1, 70.4, 1.4, 2.1, 25),
    ...derricks(82.1, 90.4, 1.4, 0.7, 29),
    ...vents([[60.4, 3.9], [68.9, 3.7], [82, 3.6]], 17, 14),

    // The forecastle.
    ...vents([[91, 1.6]], 26, 7),
    ...windlass(94.4, 'forecastle', 26, [97.6, 1.3]),
    { kind: 'dots', on: 'forecastle', at: [[92.4, 3.1], [92.9, 3], [92.4, -3.1], [92.9, -3]], r: 0.2 },
  ],
}
