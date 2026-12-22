import type { Part, ShipRecord } from '../record.ts'
import { derricks, cargoHatch, kingPosts, vents, winches, windlass } from './cargo.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

/** The upper deck, and the long bridge deck raised on it. */
const UPPER = 18.5
const BRIDGE_DECK = 26

/** A goalpost mast: two posts and the bridge between their heads, with a topmast on the bridge if it has one. */
const goalpost = (x: number, y: number, deck: number, top: number, topmast?: number): Part[] => [
  ...kingPosts(x, y, deck, top),
  ...(topmast ? [{ kind: 'mast', x, y: 0, legs: [], z: topmast, platform: 0.28, platformZ: top } satisfies Part] : []),
]

/** The low platform at a goalpost mast's foot with its winches. */
const mastHouse = (x: number, from: number, to: number, half: number): Part[] => [
  { kind: 'block', rect: [from, to, -half, half], z0: UPPER, z: 22.5, colour: 'upper', receives: true },
  ...winches(x - 1.35, [0.9], 22.5),
  ...winches(x + 1.35, [0.9], 22.5),
]

/**
 * The armed merchant cruisers of the Hokoku Maru class (Hokoku, Aikoku and Gokoku Maru), fast cargo liners
 * built in 1939-41, from the line plan of the Aikoku Maru class in ONI 222-J's war loss section of June 1945, with
 * their heights and boats off ONI 208-J's side view of the class and its deck gear off that page's photograph of
 * Hokoku Maru (`art/plans/README.md`). Her hull is the plan's outline by `scripts/tracePlan.ts`, run smooth past the
 * forecastle's two breaks. The plan leaves the hatches out; they stand where her derricks reach.
 *
 * She is drawn as a liner: the manuals give her 5.5 or 6 inch guns and seaplanes and draw neither, and no source
 * found says where they stood, so none is drawn.
 */
export const hokokuMaru: ShipRecord = {
  name: 'Hokoku Maru',
  asOf: 'the Aikoku Maru class, as built',
  planLengthFt: 527,
  hull: [[0, 0], [0.06, 0.55], [0.25, 1.1], [0.5, 1.5], [1, 2.02], [2, 2.75], [4, 3.72], [7, 4.52], [10, 5.05], [15, 5.64], [20, 6.02], [25, 6.2], [30, 6.24], [50, 6.24], [68, 6.24], [75, 6.1], [80, 5.68], [84, 5.2], [87, 4.8], [90, 4.35], [92, 3.93], [94, 3.38], [96, 2.62], [98, 1.51], [99, 0.79], [99.5, 0.4], [99.8, 0.17], [100, 0]],
  hullZ: 18,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 18, z: UPPER, hull: { from: 11, to: 87.6, inset: 0.12 } },
    { kind: 'deck', id: 'poop', surface: 'steel', z0: 18, z: 23.4, hull: { from: 0, to: 12, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 18, z: 25, hull: { from: 87.3, to: 94.2, inset: 0.1 } },
    { kind: 'deck', id: 'stem', surface: 'steel', z0: 18, z: 29.5, hull: { from: 94, to: 100, inset: 0.08 } },

    // The poop house with a boat each side, the after hatches and the two after goalpost masts.
    { kind: 'block', rect: [7.15, 11.2, -1.55, 1.55], z0: 23.4, z: 32, colour: 'upper', receives: true },
    { kind: 'block', rect: [8, 10, -0.8, 0.8], z0: 32, z: 33, colour: 'boat' },
    coveredBoat(4.6, 9.7, 2.75, 1.35, 26, 31, { sharp: true, mirror: true }),
    { kind: 'dots', on: 'poop', at: [[2.2, 1.5], [2.7, 1.7], [2.2, -1.5], [2.7, -1.7]], r: 0.2 },
    ...mastHouse(16.7, 14.75, 19.5, 3.2),
    ...goalpost(16.7, 2.4, 22.5, 75, 107),
    ...derricks(16.3, 10, 2.3, 1.4, 32),
    ...derricks(17.1, 24.8, 2.3, 1.5, 33),
    ...cargoHatch(12.5, 14.4, 1.8, UPPER, 3, 'boat'),
    ...cargoHatch(20.4, 26.7, 2.3, UPPER, 3, 'boat'),
    { kind: 'block', half: [[27.85, 0], [27.85, 6.1], [67.3, 6.12], ...curve([[67.3, 6.12], [68.7, 5.6], [70, 4.85], [70.9, 3.4], [71.35, 1.7], [71.5, 0]])], z0: UPPER, z: BRIDGE_DECK, colour: 'steel', receives: true },
    ...goalpost(28.7, 2.8, BRIDGE_DECK, 79),
    ...winches(29.9, [1.3], BRIDGE_DECK),
    ...derricks(28.3, 20.6, 2.6, 1.6, 34),
    ...derricks(29.1, 36.4, 2.6, 1.6, 33),
    ...cargoHatch(31.2, 37.4, 2.3, BRIDGE_DECK, 3, 'boat'),

    // The passenger decks amidships from side to side, rounded forward.
    { kind: 'block', half: [[38.4, 0], [38.4, 6.1], [62.2, 6.1], ...curve([[62.2, 6.1], [63.6, 5.4], [64.6, 4], [65.15, 2], [65.3, 0]])], z0: BRIDGE_DECK, z: 32.5, colour: 'steel', receives: true },
    { kind: 'block', half: [[40.25, 0], [40.25, 6.1], [60, 6.1], ...curve([[60, 6.1], [61, 5], [61.7, 3.2], [62.05, 1.5], [62.1, 0]])], z0: 32.5, z: 39, colour: 'steel', receives: true },
    ...[[40.6, 45.1], [46.6, 51.2], [52.4, 57]].map(([x0, x1]): Part => coveredBoat(x0!, x1!, 4.95, 1.65, 41, 45.8, { sharp: true, mirror: true })),
    { kind: 'block', rect: [43.3, 59.4, -3.65, 3.65], z0: 39, z: 48, colour: 'upper', receives: true },
    { kind: 'block', rect: [46.7, 49.1, -1.5, 1.5], z0: 48, z: 51.4, colour: 'upperLight', receives: true },
    ...vents([[48.2, 2.3], [55, 2.4]], 48, 12),
    { kind: 'block', circle: [44.1, 0, 0.42], z0: 48, z: 57, colour: 'upperLight' },
    { kind: 'funnel', half: curve([[49.25, 0], [49.7, 0.55], [50.6, 1.05], [51.8, 1.36], [52.7, 1.3], [53.45, 0.95], [53.85, 0.5], [54, 0]]), z: 71, blackTop: true },

    // The bridge, its wings out past her sides.
    { kind: 'block', half: [[57.6, 0], [57.6, 2.25], [59.4, 2.25], [59.4, 3.65], [60.9, 3.65], [61.6, 2], [61.8, 0]], z0: 39, z: 50, colour: 'upper', receives: true },
    { kind: 'block', half: [[59.3, 0], [59.3, 6.55], [60.25, 6.55], ...curve([[60.25, 6.3], [61.2, 4.4], [61.85, 2.2], [62.05, 0]])], z0: 46, z: 55, colour: 'upperLight', wall: 0.14, receives: true },
    { kind: 'block', rect: [57.6, 60.4, -1.9, 1.9], z0: 50, z: 55.4, colour: 'upper', receives: true },

    // The fore deck: the fore goalpost on the bridge deck, the foremast on its house, the hatches and windlass.
    ...cargoHatch(65.7, 67.9, 1.7, BRIDGE_DECK, 3, 'boat'),
    ...goalpost(68.9, 2.8, BRIDGE_DECK, 79),
    ...winches(70.1, [1.1], BRIDGE_DECK),
    ...vents([[69.8, 3.3]], BRIDGE_DECK, 7),
    ...derricks(68.5, 62.6, 2.6, 1.9, 36),
    ...derricks(69.3, 78, 2.6, 1.6, 34),
    ...cargoHatch(72.3, 78, 2.3, UPPER, 3, 'boat'),
    ...mastHouse(81.1, 78.75, 83.4, 3.1),
    ...goalpost(81.1, 2.4, 22.5, 75, 109),
    ...derricks(80.7, 71.8, 2.3, 1.6, 32),
    ...derricks(81.5, 90.2, 2.3, 1.1, 32),
    ...vents([[81.8, 3]], 22.5, 17),
    ...cargoHatch(84, 86.6, 1.8, UPPER, 3, 'boat'),
    ...vents([[86.9, 3]], UPPER, 13),
    ...cargoHatch(88.4, 91, 1.4, 25, 3, 'boat'),
    ...windlass(93, 'forecastle', 25, [94, 0.8]),
    { kind: 'dots', on: 'forecastle', at: [[91.6, 2.9], [92.1, 2.8], [91.6, -2.9], [92.1, -2.8]], r: 0.2 },
  ],
}
