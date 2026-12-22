import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './fittings.ts'

/** The rails the floats and wings came forward on, both sides of the catapult: points along each, outer and inner. */
const RAILS: Point[][] = [
  [[59.3, -2.5], [77.3, -2.3], [80, -1.15], [83.7, -1.05]],
  [[59.3, -1.98], [77.2, -1.75], [79.7, -0.68], [83.7, -0.58]],
  [[61.1, 2.2], [76.7, 1.45], [79.1, 0.62], [82.3, 0.62]],
  [[61.1, 2.72], [77, 2], [79.3, 1.22], [82.3, 1.22]],
]

/** A triple 25 mm mount on the hangar's top, laid fore or aft as the plan draws it. */
function triple(x: number, dir: 0 | 180): Part {
  const muzzle = dir === 0 ? x + 0.55 : x - 0.55
  return { kind: 'mount', rect: [x - 0.55, x + 0.55, -0.45, 0.45], dir, barrels: [[muzzle, -0.28], [muzzle, 0], [muzzle, 0.28]], length: 1.15, z: 19.4 }
}

/**
 * The I-400 class aircraft-carrying submarines, from the outboard profile and deck plan of I-400 in the US Naval
 * Technical Mission to Japan's report S-01-7 of January 1946 (`art/plans/README.md`). Her hull is the plan's outline
 * by `scripts/tracePlan.ts`; her casing, hangar, tower (which stands to port of the hangar), catapult, float rails and
 * guns are read off the plan over a grid of hundredths of her length, with heights from the side view at its scale.
 * The crane and the wireless mast are drawn lying in the slots the plan gives them.
 */
export const i400: ShipRecord = {
  name: 'I-400',
  asOf: 'as surrendered, August 1945',
  planLengthFt: 400.3,
  hull: [[0, 0], [0.5, 0.14], [1, 0.26], [2, 0.49], [4, 0.91], [7, 1.55], [10, 2.17], [15, 3.06], [20, 3.8], [25, 4.35], [30, 4.7], [35, 4.88], [40, 4.95], [45, 4.96], [50, 4.9], [55, 4.75], [60, 4.43], [65, 4.01], [70, 3.45], [75, 3], [80, 2.43], [85, 1.85], [90, 1.25], [94, 0.78], [97, 0.43], [98.5, 0.27], [99.4, 0.15], [99.8, 0.07], [100, 0]],
  hullZ: 2.5,
  parts: [
    // The casing, the line the plan draws inside her hull until the two meet forward.
    { kind: 'deck', id: 'casing', surface: 'steel', z0: 2.5, z: 7.6, half: curve([[4, 0], [7, 0.55], [10, 1.13], [15, 2.05], [20, 2.85], [25, 3.4], [30, 3.77], [35, 3.99], [40, 4.08], [45, 4.1], [50, 4.09], [55, 4.05], [60, 3.92], [65, 3.7], [70, 3.36], [75, 2.91], [80, 2.34], [85, 1.76], [90, 1.17], [94, 0.7], [97, 0.36], [98.5, 0.2], [99.6, 0]]) },
    ...RAILS.flatMap((rail): Part[] => rail.slice(1).map((to, i): Part => ({ kind: 'jib', from: rail[i]!, to, z: 8, width: 0.1, light: true, casts: false }))),
    { kind: 'dots', on: 'casing', at: [[17.65, 0], [38.3, -2.25], [38.3, 2.25], [68.5, 0.95], [76.75, -1.1]], r: 0.4 },
    { kind: 'dots', on: 'casing', at: [[13.3, 0], [96.9, 0]], r: 0.24 },
    { kind: 'dots', on: 'casing', at: [[6.8, 0.5], [6.8, -0.5]], r: 0.18 },
    // The wireless mast and the aircraft crane, each lying in its slot to port.
    { kind: 'jib', from: [17.7, -2.1], to: [28.3, -3.22], z: 8.6, width: 0.2, light: true },
    { kind: 'jib', from: [72.6, -2.76], to: [59, -3.22], z: 9, width: 0.42, light: true },

    // The hangar, tapered aft and closed forward by its door, and the gun deck over it.
    { kind: 'block', id: 'hangar', half: [[29.6, 0], ...curve([[32.2, 1.38], [32.9, 1.58], [33.8, 1.63]]), [57.9, 1.63], [57.9, 0]], z0: 7.6, z: 14, colour: 'steel', receives: true },
    { kind: 'block', half: [[57.9, 0], [57.9, 1.65], [58.4, 1.65], [59.6, 0]], z0: 7.6, z: 13.6, colour: 'upper' },
    { kind: 'block', id: 'gunDeck', poly: [
      [31, 0], ...curve([[31.6, 0.9], [32.6, 1.5], [33.7, 1.63], [34.6, 1.45], [35.2, 1.05], [35.9, 0.95]]), ...curve([[40.4, 0.95], [41.2, 1.05], [41.9, 1.48], [42.9, 1.6], [43.8, 1.3], [44.8, 0.65], [46, 0.3], [47.6, 0.15]]), ...curve([[52.6, 0.15], [54, 0.35], [55, 0.85], [55.8, 1.45], [56.6, 1.58], [57.5, 1.2], [57.95, 0]]),
      ...curve([[57.95, 0], [57.5, -1.2], [56.8, -1.55], [55, -1.6]]), ...curve([[46, -1.6], [45, -1.25], [44.1, -1.25], [43.3, -1.58], [42.3, -1.58], [41.5, -1.1], [40.9, -0.68], [40.2, -0.65]]), ...curve([[36, -0.65], [35.3, -0.8], [34.6, -1.45], [33.7, -1.63], [32.6, -1.5], [31.6, -0.9], [31, 0]]),
    ], z0: 14, z: 16.4, colour: 'upper', receives: true },
    triple(34.1, 180),
    triple(42.7, 180),
    triple(56.5, 0),
    ...([[32.1, -0.8], [35.5, -0.4], [40.8, -0.35], [44.6, -0.9], [45.3, -0.85]] as const).map(([x, y]): Part => ({ kind: 'block', circle: [x, y, 0.22], z0: 16.4, z: 18.4, colour: 'upperLight' })),
    { kind: 'block', rect: [58, 58.35, -1.75, 1.65], z0: 13.6, z: 17.5, colour: 'upperLight' },

    // The tower to port of the hangar: the gun platform aft, the bridge, and the shears with the periscopes and radar.
    { kind: 'block', id: 'tower', poly: [...curve([[47.4, -0.72], [46.4, -0.98], [46, -1.7], [46.4, -2.42], [47.4, -2.68]]), ...curve([[53.9, -2.68], [54.8, -2.42], [55.1, -1.7], [54.8, -1], [53.9, -0.76]])], z0: 7.6, z: 20.2, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge', poly: [[48.3, -0.76], [48.3, -2.68], ...curve([[53.9, -2.68], [54.8, -2.42], [55.1, -1.7], [54.8, -1], [53.9, -0.76]])], z0: 20.2, z: 23, colour: 'upperLight', wall: 0.14, receives: true },
    { kind: 'block', capsule: [49, 52.7, -2.1, -1.32], z0: 20.2, z: 28, colour: 'upper', receives: true },
    ...[49.6, 50.5, 51.2, 52.1].map((x): Part => ({ kind: 'block', circle: [x, -1.71, 0.23], z0: 28, z: 31, colour: 'upperLight' })),
    { kind: 'block', circle: [48.65, -1.71, 0.34], z0: 20.2, z: 34, colour: 'upperLight' },
    { kind: 'block', circle: [53.1, -1.71, 0.3], z0: 20.2, z: 27, colour: 'upperLight' },
    { kind: 'gun', x: 47.2, y: -1.7, r: 0.3, dir: 180, length: 1.4, z: 23.4 },
    { kind: 'block', rect: [48.45, 48.8, -0.72, 1.95], z0: 16.4, z: 18.4, colour: 'upper' },
    { kind: 'block', rect: [48.15, 49.05, 1.72, 2], z0: 7.6, z: 18.8, colour: 'upper' },

    // The 14 cm gun, laid aft, and the catapult.
    { kind: 'block', circle: [22.55, 0, 0.62], z0: 7.6, z: 8.8, colour: 'steel' },
    { kind: 'gun', x: 22.6, y: 0, r: 0.52, dir: 180, length: 2.9, z: 12.6 },
    { kind: 'catapult', x0: 60.9, x1: 96.2, y: 0, width: 0.82, z: 11 },
    { kind: 'mast', x: 11.8, y: -0.85, legs: [], z: 17, platform: 0.1, platformZ: 16 },
  ],
}
