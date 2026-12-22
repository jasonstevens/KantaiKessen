import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

/** A mine rail along both sides of her through a few points. */
const rail = (...points: Point[]): Part[] =>
  points.slice(1).flatMap((to, i): Part[] => [1, -1].map((s): Part => ({ kind: 'line', on: 'upper', points: [[points[i]![0], points[i]![1] * s], [to[0], to[1] * s]] })))

/** Half the after gun's platform, round about the gun and drawn in to the mast. */
const GUN_PLATFORM: Point[] = [...curve([[24.65, 0], [24.95, 1.2], [25.75, 2.05], [27, 2.35], [28.1, 2.1]]), [30.65, 1.3], [32.75, 1.25], [32.75, 0]]

/**
 * The Hatsutaka class of net and mine layers, as the third of them, Wakataka (ship No. 102), from the Navy Technical
 * Department's general arrangement at 1/200 (`art/plans/README.md`): two single 8 cm high-angle guns and two twin
 * 13 mm, with six mine rails a side down an open deck to a square stern. The sheet draws the shelter deck and the
 * forecastle apart from the upper deck, and they are laid over it at their stations for the plan her picture is traced
 * from. The hull is that plan's outline by `scripts/tracePlan.ts`, evened between her two sides; what stands on her is
 * read off it over a grid of hundredths of her length, as simple shapes, and its height off the inboard profile.
 *
 * Hatsutaka and Aotaka carried twin 40 mm guns where Wakataka had the 8 cm, on a very similar hull: the same sheet's
 * series has Hatsutaka's plan of June 1939. The sheet doesn't say how the decks were finished, so they are bare steel.
 */
export const hatsutaka: ShipRecord = {
  name: 'Hatsutaka class',
  asOf: 'Wakataka, as in the plan numbered in 1941',
  planLengthFt: 298.6,
  hull: [[0, 0], [0, 4.3], [0.06, 4.72], [0.2, 5.18], [0.45, 5.56], [0.8, 5.76], [1.3, 5.82], [4, 5.87], [8, 5.92], [13, 5.99], [17, 6.05], [22, 6.12], [28, 6.2], [34, 6.27], [40, 6.33], [46, 6.37], [51, 6.38], [55, 6.33], [58, 6.26], [61, 6.16], [64, 6.02], [67, 5.84], [70, 5.62], [73, 5.38], [76, 5.13], [80, 4.76], [84, 4.31], [87, 3.9], [90, 3.44], [92, 3.12], [94, 2.75], [95.5, 2.45], [97, 2.13], [98, 1.88], [98.7, 1.66], [99.2, 1.42], [99.6, 1.12], [99.85, 0.75], [99.97, 0.35], [100, 0]],
  hullZ: 10.4,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 10.4, z: 10.8, hull: { from: 0, to: 100, inset: 0.1 } },
    ...rail([0.2, 1.53], [45.5, 2.2]),
    ...rail([0.2, 2.22], [45.5, 2.83]),
    ...rail([0.2, 2.82], [45.5, 3.42]),
    ...rail([0.2, 3.6], [45.5, 4.28]),
    ...rail([0.2, 4.24], [45.5, 4.84]),
    ...rail([0.2, 4.87], [45.5, 5.5]),
    ...rail([54, 3.3], [58.5, 2.75], [63.5, 2.12]),
    ...rail([54, 4.1], [59, 3.5], [63.5, 3.06], [68, 2.97]),
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 10.8, z: 17.2, hull: { from: 68.35, to: 100, inset: 0.1 } },

    // The mine-laying control post on its stand over the stern, and the depth charge thrower with its loading racks.
    { kind: 'block', rect: [0.1, 3.4, -0.8, 0.8], z0: 15.4, z: 19.2, colour: 'upper' },
    { kind: 'block', rect: [10, 13.35, -1.9, 1.9], z0: 14.6, z: 15.4, colour: 'steel', receives: true },
    { kind: 'block', rect: [10.4, 13, -0.75, 0.75], z0: 10.8, z: 14.6, colour: 'upper' },
    { kind: 'block', rect: [11, 11.65, -1.8, 1.7], z0: 15.4, z: 18, colour: 'upper' },
    { kind: 'block', rect: [11.85, 12.75, -0.35, 0.35], z0: 15.4, z: 18, colour: 'upperLight' },
    { kind: 'block', capsule: [12.1, 12.5, -1.15, 1.15], z0: 16.6, z: 18.4, colour: 'upperLight' },

    // The after gun on its rounded platform, the reel and ventilator behind it, the wireless house and mainmast.
    { kind: 'block', rect: [25.6, 32.7, -1.2, 1.2], z0: 10.8, z: 16.4, colour: 'upper' },
    { kind: 'block', half: GUN_PLATFORM, z0: 16.4, z: 17, colour: 'steel', receives: true },
    { kind: 'gun', x: 27, y: 0, r: 0.62, dir: 180, length: 3.1, z: 21 },
    { kind: 'block', rect: [27.6, 28.2, -0.28, 0.28], z0: 19.6, z: 22, colour: 'upperLight' },
    { kind: 'block', capsule: [31.4, 32, -1.15, 1.15], z0: 17, z: 19.6, colour: 'upperLight' },
    { kind: 'block', circle: [30.9, 0, 0.42], z0: 17, z: 22.6, colour: 'upperLight' },
    { kind: 'block', rect: [32.75, 37, -1.2, 0.55], z0: 10.8, z: 17, colour: 'upper', receives: true },
    { kind: 'block', capsule: [36.25, 38.1, -1.38, -0.5], z0: 10.8, z: 20.5, colour: 'upperLight' },
    { kind: 'mast', x: 33.6, y: -0.3, legs: [[32.9, -1.05], [32.9, 0.45], [34.45, -0.3]], z: 49, platform: 0.28, platformZ: 45 },

    // The engine room's skylight, the after steering position with its 1.5 m rangefinder.
    { kind: 'block', rect: [39.75, 42.35, -0.65, 1.25], z0: 10.8, z: 13.8, colour: 'upper', receives: true },
    { kind: 'block', rect: [40, 42.1, -0.35, 0.2], z0: 13.8, z: 14.4, colour: 'upperLight' },
    { kind: 'block', rect: [40, 42.1, 0.4, 0.95], z0: 13.8, z: 14.4, colour: 'upperLight' },
    { kind: 'block', rect: [42.35, 45.8, -0.85, 1.35], z0: 10.8, z: 17, colour: 'upper', receives: true },
    { kind: 'tub', x: 44.75, y: 0, r: 0.95, z0: 17, z: 20.2 },
    { kind: 'block', capsule: [44.58, 44.92, -0.8, 0.8], z0: 20.4, z: 22.4, colour: 'upperLight' },

    // The shelter deck amidships: paravanes in their racks, a cutter each side, the searchlight, and the 13 mm guns
    // on the bridge from side to side forward of it.
    { kind: 'block', rect: [47, 53.6, -0.95, 0.95], z0: 10.8, z: 16.4, colour: 'upper' },
    { kind: 'block', half: [[45.6, 0], [45.6, 4.2], [46.2, 5.4], [46.75, 6], [47.2, 6.2], [53.4, 6.2], [54.55, 4.2], [54.2, 3.6], [53.6, 3], [53.6, 0]], z0: 16.4, z: 17, colour: 'steel', receives: true },
    { kind: 'block', poly: [[45.75, 3.1], [48.1, 2.05], [48.7, 4.2], [46.3, 5.15]], z0: 17, z: 18, colour: 'upper', mirror: true },
    { kind: 'block', poly: [[45.6, 3.75], [48.55, 2.55], [48.7, 3.05], [45.78, 4.25]], z0: 18, z: 20, colour: 'upperLight', mirror: true },
    { kind: 'block', poly: [[45.85, 4.55], [48.75, 3.4], [48.9, 3.9], [46, 5.05]], z0: 18, z: 20, colour: 'upperLight', mirror: true },
    coveredBoat(48.6, 54.6, 4.95, 2.15, 18, 22.4, { mirror: true }),
    { kind: 'mast', x: 48.2, y: 0, legs: [[47.8, 0.5], [47.8, -0.5], [48.8, 0]], z: 31, platform: 0.2, platformZ: 28 },
    { kind: 'block', circle: [50.75, 0, 1.45], z0: 17, z: 20.6, colour: 'upper', receives: true },
    { kind: 'block', rect: [49.25, 52.15, 1.55, 2.95], z0: 17, z: 20.6, colour: 'upper', mirror: true },
    { kind: 'searchlight', x: 50.75, y: 0, r: 0.66, z: 27 },
    { kind: 'block', half: [[53.6, 0], [53.6, 1.4], ...curve([[53.55, 1.6], [53.35, 2.4], [53.55, 3.1]]), [54.9, 3.2], [55, 1.2], [55, 0]], z0: 19.6, z: 20.4, colour: 'steel', receives: true },
    { kind: 'block', circle: [54.85, 2.5, 0.5], z0: 10.8, z: 19.6, colour: 'upper', mirror: true },
    { kind: 'tub', x: 54.85, y: 2.5, r: 1.48, z0: 19.8, z: 22.6 },
    { kind: 'tub', x: 54.85, y: -2.5, r: 1.48, z0: 19.8, z: 22.6 },
    { kind: 'mount', rect: [54.45, 55.25, 2.2, 2.8], dir: 0, barrels: [[55.2, 2.36], [55.2, 2.64]], length: 1.2, z: 27.4, mirror: true },

    // The three uptakes drawn together into one funnel, a launch each side.
    { kind: 'block', capsule: [55.3, 63.9, -0.95, 0.95], z0: 10.8, z: 12.4, colour: 'upper', receives: true },
    { kind: 'block', capsule: [55.5, 62.7, -0.9, 0.9], z0: 12.4, z: 15.6, colour: 'upper', receives: true },
    { kind: 'block', capsule: [55.8, 61.3, -0.88, 0.88], z0: 15.6, z: 19.4, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [56.1, 59.75, -0.86, 0.86], z: 33.5, blackTop: true },
    coveredBoat(54.5, 62.45, 4.95, 2.4, 12.4, 17.4, { mirror: true }),
    { kind: 'block', rect: [56.4, 57.3, 1.85, 2.5], z0: 10.8, z: 13.6, colour: 'upperLight', mirror: true },

    // The bridge: the galley under it, the wireless and chart house, the compass bridge's roof and the rangefinder.
    { kind: 'block', rect: [65, 68.4, -1.85, 1.85], z0: 10.8, z: 17.2, colour: 'upper' },
    { kind: 'block', half: [[65.1, 0], [65.1, 1.65], [65.45, 2.02], [70, 2.02], [73.6, 2.02], [74.4, 1.2], [74.4, 0]], z0: 17.2, z: 24.2, colour: 'upper', receives: true },
    { kind: 'block', half: [[69.6, 0], [69.6, 1.6], [70.7, 2.35], ...curve([[70.9, 2.5], [71.45, 2.72], [72.1, 2.68]]), ...curve([[73.6, 2.15], [74.6, 1.65], [75.15, 0.95], [75.32, 0]])], z0: 24.2, z: 30.4, colour: 'upperLight', receives: true },
    { kind: 'block', half: [[67.75, 0], [67.75, 1.2], [70.4, 1.2], ...curve([[70.4, 1.2], [71.2, 0.95], [71.6, 0.45], [71.68, 0]])], z0: 24.2, z: 31, colour: 'upper', receives: true },
    { kind: 'tub', x: 69.1, y: 0, r: 1.12, z0: 31, z: 34.4 },
    { kind: 'block', capsule: [68.9, 69.3, -1.05, 1.05], z0: 34.6, z: 36.8, colour: 'upperLight' },
    { kind: 'mast', x: 64.4, y: 0, legs: [[67.3, 0.9], [67.3, -0.9]], z: 73, platform: 0.3, platformZ: 63 },

    // The forecastle: the forward gun, the capstan and stopper, the cables, and the roller at the stem for her nets.
    { kind: 'gun', x: 81.7, y: 0, r: 0.62, dir: 0, length: 3.1, z: 21.4 },
    { kind: 'block', rect: [80.5, 81.1, -0.28, 0.28], z0: 20, z: 22.4, colour: 'upperLight' },
    { kind: 'block', circle: [88.65, 0, 0.42], z0: 17.2, z: 20.2, colour: 'upper' },
    { kind: 'block', circle: [91.35, 0, 0.3], z0: 17.2, z: 18.8, colour: 'upperLight' },
    { kind: 'chain', on: 'forecastle', points: [[89.1, 0.08], [94.2, 0.85]] },
    { kind: 'chain', on: 'forecastle', points: [[89.1, -0.08], [94.2, -0.85]] },
    { kind: 'block', poly: [...curve([[93.95, 0.72], [94.6, 0.6], [95.4, 0.85], [95.95, 1.35]]), ...curve([[95.95, 1.35], [95.3, 1.6], [94.4, 1.35], [93.95, 0.72]])], z0: 17.2, z: 18, colour: 'steel', mirror: true },
    { kind: 'block', poly: [[92.05, 2.1], [92.35, 2.12], [92.2, 3.02], [91.9, 3.08]], z0: 17.2, z: 18.8, colour: 'upperLight', mirror: true },
    { kind: 'block', half: [[99.45, 0], [99.45, 1], [99.7, 0.95], [100, 0.45], [100.05, 0]], z0: 17.2, z: 19, colour: 'upper' },
  ],
}
