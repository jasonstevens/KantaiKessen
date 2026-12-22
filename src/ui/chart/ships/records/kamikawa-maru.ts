import type { OffPlan, Part, ShipRecord } from '../record.ts'
import { derricks, cargoHatch, kingPosts, mast, vents, winches, windlass } from './cargo.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

const CONVERTED: OffPlan = {
  plan: 'added',
  source: 'ONI 208-J (Revised), printed page 73: the photograph "Kamikawa Maru after conversion", from her port side, with a gun on a platform on the forecastle and another over the stern, a seaplane before the bridge and one abaft it, and the after pair of king posts gone; how far out from her middle each stands is judged',
}

/** The winch house between a pair of king posts, a winch on each side of it. */
const winchHouse = (x: number, deck: number): Part[] => [
  { kind: 'block', rect: [x - 0.6, x + 0.6, -2.1, 2.1], z0: deck, z: deck + 6, colour: 'upper', receives: true },
  ...winches(x - 1.3, [1.7], deck),
  ...winches(x + 1.3, [1.7], deck),
]

/** A 14 cm gun on its platform over the deck, trained fore or aft. */
const platformGun = (x: number, dir: 0 | 180, deck: number): Part[] => [
  { kind: 'block', circle: [x, 0, 1.75], z0: deck, z: deck + 5, colour: 'steel', receives: true, offPlan: { ...CONVERTED, what: 'its gun platform' } },
  { kind: 'gun', x, y: 0, r: 0.62, dir, length: 3.6, z: deck + 10, offPlan: { ...CONVERTED, what: 'its gun' } },
]

/**
 * The merchant ships fitted out as seaplane tenders, as Kamikawa Maru and her sisters (Kimikawa, Kiyokawa, Hirokawa
 * and Kunikawa Maru, 1937-40), from ONI 208-J's plan and side view of the class (`art/plans/README.md`). Her hull is
 * the plan's outline by `scripts/tracePlan.ts`, run smooth past the forecastle's break and the docking bridge. Her
 * bridge, funnel, masts and king posts are read off the plan over a grid of hundredths of her length; the plan leaves
 * her deck gear out, so her boats, winch houses and hatches are off the photograph of Kamikawa Maru from overhead
 * before her conversion, on the same page. Heights are the side view's, at the plan's scale.
 *
 * The plan is of the ships as built. What the conversion changed is off the page's photograph of her afterwards, and
 * marked. No plan of her catapults or of how her deck was laid for the aircraft was found, so neither is drawn.
 */
export const kamikawaMaru: ShipRecord = {
  name: 'Kamikawa Maru class',
  asOf: 'Kamikawa Maru, after conversion to a seaplane tender',
  planLengthFt: 508,
  hull: [[0, 0], [0.06, 0.55], [0.2, 1.02], [0.5, 1.54], [1, 2.1], [1.6, 2.58], [2.3, 2.98], [3.2, 3.38], [4.5, 3.83], [6, 4.26], [8, 4.69], [10, 5.03], [13, 5.43], [17, 5.76], [20, 5.94], [25, 6.13], [30, 6.19], [50, 6.19], [69, 6.18], [75, 5.97], [80, 5.63], [84, 5.25], [87, 4.92], [90, 4.55], [92, 4.25], [94, 3.86], [95.5, 3.44], [97, 2.82], [98, 2.25], [98.8, 1.65], [99.3, 1.19], [99.7, 0.72], [99.9, 0.36], [100, 0]],
  hullZ: 17,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 17, z: 17.6, hull: { from: 0, to: 90.4, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 17, z: 28, hull: { from: 90.4, to: 100, inset: 0.1 } },

    // Aft: the poop house, the docking bridge out over her sides, and the after gun.
    { kind: 'block', half: [[0.35, 0], [0.35, 0.85], [2.7, 2.2], [3.3, 1.95], ...curve([[6.6, 1.95], [6.85, 1.85], [6.95, 1.6]]), [6.95, 0]], z0: 17.6, z: 27.5, colour: 'upper', receives: true },
    { kind: 'block', capsule: [2.68, 3.42, -4, 4], z0: 26, z: 28.6, colour: 'upperLight', receives: true },
    ...platformGun(4.2, 180, 27.5),
    ...vents([[6.4, 1.3]], 27.5, 6),

    // The after hatches, the mainmast and its posts; the hatch before them is where a seaplane stands.
    ...cargoHatch(9, 15.8, 2.2, 17.6, 3, 'boat'),
    ...cargoHatch(20.6, 29.6, 2.3, 17.6, 3, 'boat'),
    ...cargoHatch(33, 39.4, 2.3, 17.6, 3, 'boat'),
    ...winchHouse(18, 17.6),
    ...kingPosts(18, 2.35, 17.6, 65),
    mast(18, 111, 65),
    ...derricks(17.6, 8, 2.2, 1.2, 29),
    ...derricks(18.4, 29.2, 2.2, 2, 24),
    ...vents([[19.4, 3.4]], 17.6, 13),
    { kind: 'aircraft', spanM: 11, at: [[25.6, 0], [35.6, 0]], z: 28, offPlan: { ...CONVERTED, what: 'seaplane (Mitsubishi F1M)' } },

    // The house amidships to her sides, the boat deck over it with her boats, the funnel on its casing.
    { kind: 'block', half: [...curve([[40.65, 0], [40.7, 5.3], [40.82, 5.75], [41.2, 6.02]]), [58.3, 6.1], [58.3, 0]], z0: 17.6, z: 31, colour: 'steel', receives: true },
    { kind: 'block', rect: [42.6, 48.8, -2.9, 2.9], z0: 31, z: 36, colour: 'upper', receives: true },
    { kind: 'block', rect: [48.8, 54.8, -1.95, 1.95], z0: 31, z: 36.6, colour: 'upper', receives: true },
    { kind: 'block', rect: [44.6, 47, -1.15, 1.15], z0: 36, z: 40, colour: 'upperLight', receives: true },
    { kind: 'funnel', oval: [49.3, 53.55, -1.42, 1.42], z: 57.5, blackTop: true },
    ...vents([[45.6, 2.2], [47.5, 2.2]], 36, 13),
    ...vents([[51.6, 2.6], [54.1, 2.7]], 31, 16),
    ...vents([[41.3, 1.6], [42, 4.2]], 31, 8),
    coveredBoat(42.3, 47.6, 4.9, 1.75, 32.5, 37.5, { sharp: true, mirror: true }),
    coveredBoat(49.6, 52.6, -4.9, 1.4, 32.5, 36.5),

    // The bridge: its house, the navigating bridge across the ship, and the wheelhouse.
    { kind: 'block', half: [[54.75, 0], [54.75, 2.98], [58.3, 2.98], [58.3, 0]], z0: 31, z: 39.6, colour: 'upper', receives: true },
    { kind: 'block', half: [[58.2, 0], [58.2, 6.14], [59.4, 6.14], ...curve([[59.4, 6.14], [60, 4.3], [60.4, 2.1], [60.52, 0]])], z0: 17.6, z: 40, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'block', half: [[55.8, 0], [55.8, 2.36], [59.8, 2.36], [60.2, 1.2], [60.2, 0]], z0: 39.6, z: 45.5, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [57.6, 59.7, -1.35, 1.35], z0: 45.5, z: 49, colour: 'upperLight' },

    // The fore deck: three hatches, the king posts and the foremast, a seaplane between them.
    ...cargoHatch(61.8, 67.4, 2.3, 17.6, 3, 'boat'),
    ...cargoHatch(71.4, 79, 2.3, 17.6, 3, 'boat'),
    ...cargoHatch(83.6, 89.4, 2.1, 17.6, 3, 'boat'),
    ...winchHouse(69.2, 17.6),
    ...winchHouse(81.2, 17.6),
    ...kingPosts(69.2, 2.45, 17.6, 62),
    ...kingPosts(81.2, 2.45, 17.6, 65),
    mast(81.2, 111, 65),
    ...derricks(68.8, 61, 2.3, 3.4, 25),
    ...derricks(69.6, 80.2, 2.3, 2.9, 24),
    ...derricks(81.6, 90.2, 2.3, 1.4, 32),
    ...vents([[60.9, 3.6], [70.4, 3.6], [82.5, 3.6]], 17.6, 14),
    { kind: 'aircraft', spanM: 11, at: [[75.4, 0]], z: 28, offPlan: { ...CONVERTED, what: 'seaplane (Mitsubishi F1M)' } },

    // The forecastle: the gun, the windlass and cables.
    ...platformGun(92.8, 0, 28),
    ...windlass(96, 'forecastle', 28, [98.4, 1]),
    { kind: 'dots', on: 'forecastle', at: [[94.6, 3], [95.1, 2.85], [94.6, -3], [95.1, -2.85]], r: 0.2 },
  ],
}
