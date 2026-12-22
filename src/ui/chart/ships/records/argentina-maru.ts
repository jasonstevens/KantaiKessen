import type { Part, ShipRecord } from '../record.ts'
import { derricks, cargoHatch, kingPosts, mast, vents, winches, windlass } from './cargo.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

/** The upper deck, and the long deck raised on it amidships. */
const UPPER = 30.5
const BRIDGE_DECK = 36

/** The curved house from side to side at each mast's foot, a boat on it each side and the winches round the mast. */
const mastHouse = (x: number, from: number, to: number, bow: 1 | -1): Part[] => {
  const middle = (from + to) / 2
  return [
    { kind: 'block', half: [[from, 0], ...curve([[from, 0.4], [from + 0.3, 2], [from + 0.95, 4.2]]), [from + 0.95, 6.2], [to - 0.95, 6.2], ...curve([[to - 0.95, 4.2], [to - 0.3, 2], [to, 0.4]]), [to, 0]], z0: UPPER, z: 36.4, colour: 'upper', receives: true },
    coveredBoat(middle - 2.1, middle + 2.1, 5.35, 1.35, 37, 41, { sharp: true, mirror: true, bow }),
    ...winches(x - 1.45, [1.2, 2.9], 36.4),
    ...winches(x + 1.45, [1.2, 2.9], 36.4),
    { kind: 'block', rect: [x - 0.6, x + 0.6, -0.9, 0.9], z0: 36.4, z: 41, colour: 'upperLight' },
  ]
}

/**
 * The liner Argentina Maru, before she was rebuilt as the escort carrier Kaiyo, from ONI 208-J's plan and side view of her and Brazil Maru (`art/plans/README.md`). Her hull is the plan's outline by
 * `scripts/tracePlan.ts`. Her decks, bridge, funnel, masts and king posts are read off the plan over a grid of
 * hundredths of her length, the boats off the side view; the plan leaves the deck gear out, so her hatches stand
 * where her derricks reach and the page's photograph from overhead shows them. Heights are the side view's, at the
 * plan's scale. She is drawn as a liner: no source found says what guns she had as a transport.
 */
export const argentinaMaru: ShipRecord = {
  name: 'Argentina Maru',
  asOf: 'as built, before her conversion to a carrier',
  planLengthFt: 545,
  hull: [[0, 0], [0.08, 0.6], [0.25, 1.12], [0.5, 1.6], [1, 2.28], [2, 3.24], [4, 4.36], [7, 5.3], [10, 5.82], [13, 6.2], [16, 6.4], [20, 6.45], [30, 6.5], [50, 6.52], [70, 6.52], [75, 6.5], [80, 6.4], [84, 6.08], [87, 5.64], [90, 5], [92, 4.42], [94, 3.68], [96, 2.79], [98, 1.68], [99, 1.03], [99.5, 0.67], [99.8, 0.42], [99.95, 0.22], [100, 0]],
  hullZ: 29,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 29, z: UPPER, hull: { from: 0, to: 96.9, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 29, z: 36, hull: { from: 96.7, to: 100, inset: 0.1 } },

    // Aft: the awning deck over the poop with a boat each side of it, the after hatches and the mainmast.
    { kind: 'block', rect: [3.4, 10, -2.9, 2.9], z0: UPPER, z: 34, colour: 'upper', receives: true },
    { kind: 'block', rect: [5.2, 8.6, -1.5, 1.5], z0: 34, z: 34.8, colour: 'boat' },
    coveredBoat(5.2, 9.9, 3.95, 1.4, 31.5, 35.5, { sharp: true, mirror: true }),
    ...cargoHatch(10.7, 13.1, 1.9, UPPER, 3, 'boat'),
    ...mastHouse(16.4, 13.65, 19.35, 1),
    mast(16.4, 137, 103),
    ...derricks(15.9, 6, 1.1, 1.7, 40),
    ...derricks(16.9, 23.6, 1.1, 1.6, 41),
    ...cargoHatch(19.9, 23.7, 2.2, UPPER, 3, 'boat'),
    ...kingPosts(24.5, 3.15, UPPER, 77),

    // The two decks amidships from side to side, rounded forward.
    { kind: 'block', half: [[25.05, 0], [25.05, 6.38], [68.6, 6.4], ...curve([[68.6, 6.4], [69.7, 5.9], [70.15, 4.9], [70.4, 2.6], [70.5, 0]])], z0: UPPER, z: BRIDGE_DECK, colour: 'steel', receives: true },
    ...cargoHatch(26.4, 29.6, 2.1, BRIDGE_DECK, 3, 'boat'),
    ...derricks(25, 31, 3, 1.7, 45),
    { kind: 'block', half: [...curve([[30.45, 0], [30.6, 2.8], [31, 5], [31.45, 6], [32.4, 6.38]]), [66.9, 6.4], ...curve([[66.9, 6.4], [68, 5.9], [68.4, 4.7], [68.7, 2.4], [68.8, 0]])], z0: BRIDGE_DECK, z: 43.5, colour: 'steel', receives: true },

    // The boat deck: four boats a side, the long house with the engine room's casing, and the funnel.
    ...[[32.4, 37.2, 45], [39.1, 44.4, 45], [46.5, 51.7, 45], [53.5, 59, 51]].map(([x0, x1, z]): Part => coveredBoat(x0!, x1!, 5.25, 1.7, z!, z! + 4.6, { sharp: true, mirror: true })),
    { kind: 'block', rect: [33.8, 60.4, -3.45, 3.45], z0: 43.5, z: 55, colour: 'upper', receives: true },
    { kind: 'block', rect: [45.55, 60.4, -3.45, 3.45], z0: 55, z: 58.4, colour: 'upper', receives: true },
    { kind: 'block', rect: [36.6, 45.55, -2.08, 2.08], z0: 55, z: 64, colour: 'upper', receives: true },
    { kind: 'block', rect: [37.4, 39.6, -1.2, 1.2], z0: 64, z: 67.5, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [41, 44.6, -1.1, 1.1], z0: 64, z: 65.2, colour: 'boat' },
    ...vents([[38.2, 1.7], [46.7, 1.6], [54.4, 2.4]], 58.4, 14),
    { kind: 'block', rect: [46.2, 47.6, -1.1, 1.1], z0: 58.4, z: 65, colour: 'upperLight' },
    { kind: 'funnel', half: [...curve([[47.25, 0], [47.45, 0.65], [48.2, 1.32], [49.4, 1.88], [50.6, 2.14], [51.6, 1.98], [52.4, 1.5], [52.9, 0.8], [53.05, 0]])], z: 83, blackTop: true },
    { kind: 'block', rect: [53.6, 55.4, -1.6, 1.6], z0: 58.4, z: 64.5, colour: 'upper' },

    // The bridge, its wings out past her sides, with the wheelhouse and the captain's bridge aft of it.
    { kind: 'block', half: [[60.2, 0], [60.2, 5.7], ...curve([[60.2, 5.7], [60.4, 6.15], [60.95, 6.38]]), [65.2, 6.4], ...curve([[65.2, 6.4], [66.4, 5.8], [66.8, 4.5], [67.1, 2.2], [67.15, 0]])], z0: 43.5, z: 55, colour: 'upper', receives: true },
    { kind: 'block', half: [[60.4, 0], [60.4, 4.6], [66.2, 4.6], [66.8, 2.2], [66.85, 0]], z0: 55, z: 61, colour: 'upper', receives: true },
    { kind: 'block', rect: [57.6, 62.9, -1.95, 1.95], z0: 58.4, z: 67, colour: 'upper', receives: true },
    { kind: 'block', half: [[62.7, 0], [62.7, 7.15], [63.7, 7.15], ...curve([[63.7, 6.4], [64.9, 4.3], [65.75, 2.2], [66.1, 0]])], z0: 60, z: 67.4, colour: 'upperLight', wall: 0.14, receives: true },
    { kind: 'block', rect: [62.1, 64.4, -1.2, 1.2], z0: 67, z: 72, colour: 'upper', receives: true },

    // The fore deck: the king posts and the foremast with their hatches, the low house forward, the windlass.
    ...kingPosts(70.95, 3.15, UPPER, 77),
    ...cargoHatch(72.2, 77.3, 2.2, UPPER, 3, 'boat'),
    ...derricks(71.4, 78, 3, 1.7, 40),
    ...mastHouse(80.7, 77.95, 84.1, 1),
    mast(80.7, 137, 103),
    ...derricks(80.2, 71.6, 1.1, 1.5, 43),
    ...derricks(81.2, 91.8, 1.1, 1.1, 42),
    { kind: 'block', half: [[84.35, 0], [84.35, 5.75], ...curve([[84.35, 5.75], [85.7, 4.95], [86.9, 3.4], [87.55, 1.6], [87.75, 0]])], z0: UPPER, z: 33.6, colour: 'steel', receives: true },
    ...cargoHatch(85, 87, 1.6, 33.6, 2, 'boat'),
    ...cargoHatch(89, 92.2, 1.6, UPPER, 3, 'boat'),
    ...vents([[88.5, 2.6]], UPPER, 9),
    ...windlass(94.6, 'upper', UPPER, [96.5, 1.1]),
    { kind: 'dots', on: 'upper', at: [[93.4, 3.2], [93.9, 3], [93.4, -3.2], [93.9, -3]], r: 0.2 },
  ],
}
