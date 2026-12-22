import type { ShipRecord } from '../record.ts'
import { derricks, cargoHatch, mast, vents, winches, windlass } from './cargo.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

/**
 * The Japanese small freighters, drawn as the standard type D ship, the Amakasu Maru No. 1 class, about forty of which
 * were built before the war and more in it, from the plan and side view in Supplement 3 of ONI 208-J, 1945
 * (`art/plans/README.md`). Her hull is the plan's outline by `scripts/tracePlan.ts`, run smooth past the forecastle's
 * break. Her two hatches, bridge, engine house, funnel, boats, winches and derricks are read off the plan over a grid
 * of hundredths of her length, and every height off the side view.
 */
export const japaneseSmallFreighter: ShipRecord = {
  name: 'Japanese small freighter',
  asOf: 'the type D standard ship, as in the manual of 1945',
  planLengthFt: 295,
  hull: [[0, 0], [0.15, 1.05], [0.5, 1.95], [1, 2.7], [2, 3.76], [3, 4.5], [4, 5.07], [6, 5.98], [8, 6.52], [10, 6.83], [13, 7.1], [17, 7.27], [22, 7.4], [30, 7.45], [76, 7.45], [80, 7.28], [84, 6.92], [87, 6.5], [89.5, 6.08], [92, 5.45], [94, 4.7], [96, 3.58], [97.6, 2.36], [98.8, 1.22], [100, 0]],
  hullZ: 11,
  parts: [
    { kind: 'deck', id: 'poop', surface: 'steel', z0: 11, z: 16.5, hull: { from: 0, to: 34.5, inset: 0.12 } },
    { kind: 'deck', id: 'well', surface: 'steel', z0: 9, z: 11.7, hull: { from: 34.5, to: 88.9, inset: 0.14 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 11, z: 20, hull: { from: 88.8, to: 100, inset: 0.12 } },
    { kind: 'block', half: [...curve([[86.8, 0], [86.85, 1.5], [87.3, 2.4], [88, 2.95], [88.9, 3.1]]), [88.9, 0]], z0: 11.7, z: 20, colour: 'steel', receives: true },
    // The long hatch between the houses and the short one forward.
    ...cargoHatch(35.3, 63.9, 4.25, 11.7),
    ...cargoHatch(77.2, 86.3, 4.25, 13),
    { kind: 'block', rect: [64.2, 66.5, -1.75, 1.85], z0: 11.7, z: 18.7, colour: 'upper' },
    // The engine house: the boat deck rounded over the stern, the casing and funnel, the bunker hatches either side.
    { kind: 'block', id: 'boatDeck', half: [...curve([[6.6, 0], [6.75, 0.85], [7.2, 1.5], [8, 1.95]]), ...curve([[8, 6.25], [11, 6.75], [15, 7.05], [22.2, 7.28]]), [22.2, 2.35], [28.2, 2.35], [28.2, 0]], z0: 16.5, z: 25.6, colour: 'upper', receives: true },
    { kind: 'block', rect: [23.4, 27.7, 3.5, 6.05], z0: 16.5, z: 19, colour: 'steel', mirror: true },
    { kind: 'funnel', circle: [24.2, 0, 1.75], z: 55, blackTop: true },
    { kind: 'block', rect: [14, 17.9, -1.4, 1.4], z0: 25.6, z: 27.8, colour: 'upperLight' },
    coveredBoat(10.5, 19.3, 4.75, 2.25, 25.6, 30.6, { sharp: true, mirror: true }),
    ...vents([[18.8, 1.1], [19.8, 1.9], [27.8, 1.6]], 25.6, 12),
    { kind: 'block', rect: [20, 21.1, 5.6, 6.7], z0: 25.6, z: 29, colour: 'upper' },
    // The bridge: its lower house to her sides, the cabins, the wheelhouse and wings; her one boat there is to port.
    { kind: 'block', id: 'bridgeHouse', rect: [67, 76.8, -7.3, 7.3], z0: 11.7, z: 17.6, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridgeMid', half: [[70.9, 0], [70.9, 4.1], [76.8, 4.1], [76.8, 0]], z0: 17.6, z: 27.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge', half: [[75.4, 0], [75.4, 7.42], [76.8, 7.42], [76.8, 0]], z0: 17.6, z: 30.5, colour: 'upper', wall: 0.2, receives: true },
    { kind: 'block', id: 'wheelhouse', half: [[70.9, 0], [70.9, 2.25], [73.1, 2.25], [73.1, 4.05], [76.7, 4.05], [76.7, 0]], z0: 27.5, z: 35, colour: 'upperLight', receives: true },
    coveredBoat(69.7, 74.9, -6.3, 1.45, 17.6, 22.6, { sharp: true }),
    // Masts, winches and derricks.
    mast(31.9, 80, 61.5),
    mast(89.4, 80, 61.5),
    { kind: 'block', circle: [70.45, 2.45, 0.36], z0: 17.6, z: 61, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [70.2, 70.7, -2.45, 2.45], z0: 57, z: 60.5, colour: 'upperLight' },
    { kind: 'mast', x: 70.45, y: 0, legs: [], z: 78, platform: 0.2, platformZ: 61 },
    ...winches(30.5, [1.8], 16.5),
    ...winches(33.4, [2.1], 16.5),
    ...vents([[32, 2.5]], 16.5, 13),
    ...winches(68.4, [2.9], 17.6),
    ...winches(87.4, [1.25], 20),
    ...derricks(32.3, 49.4, 1.3, 5.05, 25),
    ...derricks(31.5, 20.8, 1.3, 5.85, 28),
    ...derricks(70.1, 53, 2.45, 3.9, 28),
    ...derricks(89, 77.7, 0.75, 1.7, 28),
    ...windlass(92.6, 'forecastle', 20, [97, 1.6]),
    { kind: 'dots', on: 'forecastle', at: [[90.6, 4.6], [90.6, -4.6], [95.6, 2.7], [95.6, -2.7]], r: 0.24 },
    { kind: 'dots', on: 'poop', at: [[2.6, 2.6], [2.6, -2.6], [5, 4], [5, -4]], r: 0.24 },
  ],
}
