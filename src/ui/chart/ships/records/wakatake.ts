import type { ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { coveredBoat, fittings, LINOLEUM, shieldGun } from './fittings.ts'

/**
 * The Wakatake class second-class destroyer, from the Navy Technical Department's general arrangement of the class,
 * 1/192 (`art/plans/README.md`): three single 12 cm and two twin torpedo tubes. Her hull is the plan's outline by
 * `scripts/tracePlan.ts`, evened between her two sides; everything on her is read off the plan over a grid of
 * hundredths of her length, as simple shapes, and its height off the profile on the same sheet.
 */
const FT = 290

export const wakatake: ShipRecord = {
  name: 'Wakatake class',
  asOf: 'as in the plan of 1937',
  planLengthFt: FT,
  hull: [[0, 0], [0.25, 0.85], [0.5, 1.2], [1, 1.68], [1.5, 2.02], [2, 2.27], [3, 2.62], [4, 2.84], [5, 2.98], [7, 3.17], [10, 3.39], [14, 3.62], [18, 3.8], [23, 3.95], [28, 4.05], [34, 4.13], [42, 4.18], [50, 4.17], [57, 4.09], [63, 3.99], [69, 3.84], [74, 3.62], [78, 3.44], [80.5, 3.37], [81.4, 3.45], [81.8, 3.84], [82.4, 3.83], [84, 3.72], [87, 3.44], [90, 3.05], [92, 2.7], [94, 2.26], [95.5, 1.86], [97, 1.35], [98, 0.95], [99, 0.51], [99.5, 0.27], [100, 0]],
  hullZ: 7.8,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 7.8, z: 8.2, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'linoleumAft', surface: 'linoleum', z0: 8.2, z: 8.3, hull: { from: 10, to: 30, inset: 0.45 }, offPlan: LINOLEUM },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 8.2, z: 16.8, hull: { from: 81.8, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'linoleumFore', surface: 'linoleum', z0: 16.8, z: 16.9, hull: { from: 82, to: 88, inset: 0.4 }, offPlan: LINOLEUM },

    // Her stern: the charge rails over it, a thrower to port and one to starboard forward of it, their racks.
    { kind: 'block', rect: [1.1, 9, 1.15, 1.6], z0: 8.2, z: 10.4, colour: 'steel', mirror: true },
    { kind: 'block', circle: [5.2, -2.28, 0.62], z0: 8.2, z: 11.6, colour: 'upper' },
    { kind: 'block', circle: [7.65, 2.5, 0.62], z0: 8.2, z: 11.6, colour: 'upper' },
    { kind: 'block', rect: [12.7, 14.1, -2.6, -1.1], z0: 8.2, z: 10.8, colour: 'upper' },
    { kind: 'block', rect: [12.7, 14.1, 1.1, 2.6], z0: 8.2, z: 10.8, colour: 'upper' },

    // The after gun on its deckhouse, the mast at the house's fore end, and the after tubes.
    { kind: 'block', id: 'gunHouse3', half: [[21.55, 0], ...curve([[21.55, 1.6], [21.95, 2.3], [22.8, 2.85], [23.9, 3], [24.9, 2.65], [25.7, 1.95], [26.4, 1.5], [27.4, 1.4], [28.05, 0.85], [28.3, 0]])], z0: 8.2, z: 14.6, colour: 'steel', receives: true },
    shieldGun(24, 180, 14.6, FT),
    { kind: 'mast', x: 28.1, y: 0, legs: [], z: 51, platform: 0.35, platformZ: 47 },
    ...fittings(FT).tubes(30.2, 37.8, 8.2, 2, 0),
    // The rails that serve the tubes, along her port side.
    { kind: 'track', on: 'upper', from: 24, to: 34, y: -2.6 },
    { kind: 'track', on: 'upper', from: 44.2, to: 66, y: -2.55 },

    // The engine room skylight, the searchlight's platform across the deckhouse, boats, and the thin after funnel.
    { kind: 'block', rect: [38.3, 41.3, -1.1, 1.1], z0: 8.2, z: 11, colour: 'steel' },
    { kind: 'block', rect: [42.4, 49.8, -1.12, 1.12], z0: 8.2, z: 14.4, colour: 'upper', receives: true },
    { kind: 'block', half: [[42.1, 0], [42.1, 1.6], [42.5, 2], [43.6, 2], [44, 1.6], [44, 0]], z0: 14.4, z: 16.8, colour: 'upperLight', receives: true },
    { kind: 'searchlight', x: 43.1, y: 0, r: 0.8, z: 22.5 },
    coveredBoat(38.1, 45.1, -3.3, 1.7, 9.6, 14),
    coveredBoat(38.1, 45.1, 3.3, 1.7, 9.6, 14),
    { kind: 'funnel', circle: [47.4, 0, 0.95], z: 28.4, blackTop: true },

    // The second gun on its long platform, and the fore funnel over its casing.
    { kind: 'block', rect: [56, 65, -1.2, 1.2], z0: 8.2, z: 10.2, colour: 'upper', receives: true },
    { kind: 'block', id: 'gunHouse2', half: [[49.7, 0], ...curve([[49.7, 1.6], [50.3, 2.4], [51.4, 2.87]]), [54.8, 2.87], [56.5, 1.3], [56.5, 0]], z0: 8.2, z: 15, colour: 'steel', receives: true },
    shieldGun(52.4, 0, 15, FT),
    { kind: 'funnel', oval: [58.6, 62.3, -1.12, 1.12], z: 30.5, blackTop: true },
    coveredBoat(61.3, 67.3, -2.95, 1.75, 9.6, 14),
    coveredBoat(61.3, 67.3, 2.95, 1.75, 9.6, 14),

    // The bridge: its house, the wheelhouse with its wings, and the compass bridge narrowing to its front.
    { kind: 'block', id: 'bridge1', half: [[64.8, 0], [64.8, 1.15], [66.4, 1.3], [68.8, 2.2], [69, 3.75], [70.8, 2.9], [72.8, 1.5], [72.8, 0]], z0: 8.2, z: 15.9, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[67.3, 0], [67.3, 0.75], [67.8, 0.75], [67.8, 1.55], [68.9, 1.65], [69, 2.75], [70.8, 2.75], [73.4, 1], [73.4, 0]], z0: 15.9, z: 22, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[67.6, 0], [67.6, 1], [69, 1.6], [71, 2], [73.2, 0.9], [73.2, 0]], z0: 22, z: 27.8, colour: 'upperLight', wall: 0.14, receives: true },
    { kind: 'block', circle: [68.4, 0, 0.6], z0: 22, z: 32, colour: 'upper' },
    { kind: 'block', rect: [69.75, 70.15, -0.85, 0.85], z0: 27.8, z: 31.5, colour: 'upperLight' },
    { kind: 'gun', x: 70.8, y: 2.95, r: 0.28, dir: 0, length: 1, z: 18.8, mirror: true },
    { kind: 'mast', x: 64.9, y: 0, legs: [], z: 65, platform: 0.35, platformZ: 50 },

    // The tubes in the well, and the first gun on the forecastle.
    ...fittings(FT).tubes(73.7, 80.7, 8.2, 2, 0),
    shieldGun(85.4, 0, 16.8, FT),
    { kind: 'block', circle: [91, 0, 0.38], z0: 16.8, z: 19.6, colour: 'upper' },
    { kind: 'chain', on: 'forecastle', points: [[91.3, 0.25], [96.4, 0.8]] },
    { kind: 'chain', on: 'forecastle', points: [[91.3, -0.25], [96.4, -0.8]] },
  ],
}
