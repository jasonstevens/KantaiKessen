import type { Part, ShipRecord } from '../record.ts'
import { catwalk, derricks, cargoHatch, mast, skylight, tankLids, vents, windlass } from './cargo.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

/** Cargo pipes along the tank deck, a pair just off the centre line, with their crossings to the loading valves. */
const pipes = (from: number, to: number, deck: number, crossings: readonly number[]): Part[] => [
  ...[0.35, 0.95].map((y): Part => ({ kind: 'block', rect: [from, to, y - 0.1, y + 0.1], z0: deck + 0.6, z: deck + 1.6, colour: 'upperLight' })),
  ...crossings.map((x): Part => ({ kind: 'block', rect: [x - 0.09, x + 0.09, -4.6, 4.6], z0: deck + 0.4, z: deck + 1.4, colour: 'upper' })),
]

/**
 * The fast tankers the Combined Fleet took up as its oilers, as the Genyo Maru class (Genyo, Itukusima, Kenyo, Kokuyo,
 * Nitiei and Toei Maru, 1937-38), from ONI 208-J's plan and side view of them (`art/plans/README.md`). Her hull is the
 * plan's outline by `scripts/tracePlan.ts`, run smooth past the breaks of the forecastle. Her poop house, bridge,
 * funnel, masts and flying bridge are read off the plan over a grid of hundredths of her length; the plan leaves her
 * deck gear out, so her boats, tank lids, pipes and fore hatch are off the photograph of Itukusima Maru from overhead
 * on the same page. Heights are the side view's, at the plan's scale.
 *
 * The page's plan is a mirror image: it has the flying bridge to starboard, and the page's three photographs, from
 * overhead and from each side, all have it to port. It is turned back here.
 *
 * Guns: none is drawn. The page says "probably armed with 5-inch guns on forecastle and poop", and shows none. The
 * fleet's other fast tankers in the class (Nippon, Toho, Kyokuto, Akebono and Sinkoku Maru) are not on this page and
 * are drawn as her.
 */
export const kawasakiTanker: ShipRecord = {
  name: 'Kawasaki-type tanker',
  asOf: 'the Genyo Maru class, as in the manual of 1945',
  planLengthFt: 525,
  hull: [[0, 0], [0.08, 0.7], [0.25, 1.2], [0.5, 1.6], [1, 2.16], [1.6, 2.66], [2.3, 3.06], [3.2, 3.49], [4.5, 4.0], [6, 4.45], [8, 4.95], [10, 5.3], [13, 5.65], [17, 5.97], [21, 6.12], [26, 6.18], [35, 6.2], [68, 6.2], [74, 6.16], [79, 6.03], [83, 5.76], [86, 5.42], [89, 4.97], [91.2, 4.55], [93, 4.14], [95, 3.55], [96.5, 3.02], [97.7, 2.46], [98.6, 1.9], [99.2, 1.4], [99.6, 0.97], [99.85, 0.58], [100, 0]],
  hullZ: 9,
  parts: [
    { kind: 'deck', id: 'poop', surface: 'steel', z0: 9, z: 20, hull: { from: 0, to: 34.8, inset: 0.1 } },
    { kind: 'deck', id: 'tanksAft', surface: 'steel', z0: 6, z: 9.6, hull: { from: 34.8, to: 61, inset: 0.12 } },
    { kind: 'deck', id: 'bridgeDeck', surface: 'steel', z0: 9, z: 21, hull: { from: 61, to: 69.4, inset: 0.1 } },
    { kind: 'deck', id: 'tanksFore', surface: 'steel', z0: 6, z: 10, hull: { from: 69.4, to: 91.1, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 9, z: 23, hull: { from: 91.1, to: 100, inset: 0.1 } },

    // The poop house with the boat deck across it, the engine casing under the funnel, the skylight and her boats.
    { kind: 'block', half: [...curve([[11.7, 0], [11.72, 1.75], [12.1, 2.1]]), [31.3, 2.1], [31.3, 0]], z0: 20, z: 26, colour: 'upper', receives: true },
    { kind: 'block', half: [[17.5, 0], [17.5, 5.85], [28.6, 6.05], [28.6, 0]], z0: 25.2, z: 26, colour: 'steel', receives: true },
    { kind: 'block', rect: [14.65, 27.55, -2.1, 2.1], z0: 26, z: 32.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [27.55, 30.2, -1.6, 1.6], z0: 26, z: 35, colour: 'upper', receives: true },
    ...skylight(20, 24.3, 1.35, 32.5, 4),
    { kind: 'block', rect: [25.05, 27.05, -1.2, 1.2], z0: 32.5, z: 39, colour: 'upperLight', receives: true },
    { kind: 'funnel', circle: [17.2, 0, 1.5], z: 56, blackTop: true },
    coveredBoat(18.3, 24.2, 4.75, 1.6, 27.5, 32.5, { sharp: true, mirror: true }),
    coveredBoat(25, 28.5, 4.75, 1.35, 27.5, 32, { sharp: true, mirror: true }),
    ...vents([[20.4, 1.75], [23.9, 1.75]], 32.5, 11),
    ...vents([[18.8, 2.7], [16.5, 2.7], [13.2, 1.5]], 26, 13),
    ...vents([[11, 1.4], [6.4, 1.2]], 20, 6),
    { kind: 'block', circle: [12.5, -3.65, 0.32], z0: 20, z: 53, colour: 'upperLight' },
    { kind: 'jib', from: [12.2, -3.65], to: [4.8, -1.2], z: 28, width: 0.24, light: true },
    { kind: 'block', rect: [7.7, 9.3, -1, 1], z0: 20, z: 23, colour: 'upper' },
    { kind: 'dots', on: 'poop', at: [[3.2, 2.6], [3.9, 2.9], [3.2, -2.6], [3.9, -2.9]], r: 0.2 },

    // The tank deck aft: the flying bridge down her port side, pipes and tank lids, the pair of derrick posts.
    ...pipes(35, 60.8, 9.6, [37.2, 43.2, 48, 57.5]),
    ...tankLids([38.8, 42, 45.4, 48.8, 52.2, 55.6, 58.8], 3.75, 9.6),
    ...catwalk(34.8, 61, 9.6, 17.4, -2.7, 0.3),
    { kind: 'block', circle: [53.1, 1.55, 0.3], z0: 9.6, z: 49, colour: 'upperLight', mirror: true },
    ...derricks(53.5, 60.6, 1.55, 1.7, 21),
    ...vents([[58.2, 1.75]], 9.6, 16),
    mast(33.7, 94, 65),
    ...derricks(34.1, 42.8, 0.6, 1, 22),
    ...derricks(33.3, 24.9, 0.6, 2.4, 42),

    // The bridge: the house across the ship, its solid front to her sides, and the wheelhouse over it.
    { kind: 'block', half: [[62.45, 0], [62.45, 5.9], [67.7, 5.95], [67.7, 0]], z0: 21, z: 28.5, colour: 'steel', receives: true },
    { kind: 'block', rect: [63.3, 67.7, -2.7, 2.7], z0: 28.5, z: 39, colour: 'upper', receives: true },
    { kind: 'block', half: [[67.6, 0], [67.6, 6.12], [68.6, 6.12], ...curve([[68.6, 6.12], [69.05, 4.2], [69.33, 2], [69.42, 0]])], z0: 21, z: 40, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'block', half: [[64.6, 0], [64.6, 2], [67.6, 2], [67.6, 2.6], [69.1, 2.6], [69.25, 1.4], [69.25, 0]], z0: 39, z: 44.5, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [67.55, 69.05, -1.5, 1.5], z0: 44.5, z: 47.5, colour: 'upperLight' },

    // The tank deck forward, the dry cargo hatch, and the forecastle.
    ...pipes(69.6, 83, 10, [71.4, 75.4, 80.6]),
    ...tankLids([73.4, 77, 79.2, 82.4], 3.75, 10),
    ...catwalk(69.4, 91.1, 10, 18.6, -2.5, 0.3),
    ...cargoHatch(84.4, 88.4, 1.35, 10, 6),
    mast(77.6, 94, 60),
    ...derricks(78, 89.6, 0.6, 0.9, 23),
    ...vents([[82, 1.7]], 10, 18),
    ...vents([[92, 1.7]], 23, 8),
    ...windlass(94.6, 'forecastle', 23, [97.9, 1.5]),
    { kind: 'dots', on: 'forecastle', at: [[92.9, 3.2], [93.5, 3], [92.9, -3.2], [93.5, -3]], r: 0.2 },
  ],
}
