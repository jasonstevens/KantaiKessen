import type { Part, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { coveredBoat, fittings, LINOLEUM, shieldGun } from './fittings.ts'

/**
 * The Kamikaze class of 1922, from the Navy Technical Department's general arrangement of the class, 1/192
 * (`art/plans/README.md`): the Minekazes' successors, their two after guns back to back on one deckhouse and their
 * after tubes together. Her hull is the plan's outline by `scripts/tracePlan.ts`, evened between her two sides;
 * everything on her is read off the plan over a grid of hundredths of her length, as simple shapes, and its height
 * off the profile on the same sheet. The deck's edge is drawn, her side falling out below it to her beam of 30 feet.
 */
const FT = 336.5

export const kamikaze: ShipRecord = {
  name: 'Kamikaze class',
  asOf: 'as in the plan of about 1935',
  planLengthFt: FT,
  hull: [[0, 0], [0.25, 1.05], [0.5, 1.42], [1, 1.86], [2, 2.34], [3, 2.62], [5, 2.91], [8, 3.15], [12, 3.4], [16, 3.61], [20, 3.78], [25, 3.93], [30, 4.04], [35, 4.11], [40, 4.14], [50, 4.13], [57, 4.06], [62, 3.97], [68, 3.8], [73, 3.6], [77, 3.46], [79.5, 3.42], [80.8, 3.47], [81.5, 3.8], [82, 3.94], [84, 3.92], [87, 3.7], [90, 3.29], [92, 2.93], [94, 2.45], [95.5, 2.02], [97, 1.48], [98, 1.06], [99, 0.58], [99.5, 0.32], [100, 0]],
  hullZ: 8.5,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 8.5, z: 9, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'linoleumAft', surface: 'linoleum', z0: 9, z: 9.1, hull: { from: 13.3, to: 26.5, inset: 0.4 }, offPlan: LINOLEUM },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 9, z: 16.4, hull: { from: 82, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'linoleumFore', surface: 'linoleum', z0: 16.4, z: 16.5, hull: { from: 82.1, to: 86.5, inset: 0.4 }, offPlan: LINOLEUM },

    // Her stern: charge rails and mine rails over it, a thrower a side with its loading rack forward.
    { kind: 'block', rect: [0.9, 10.6, 1.75, 2.05], z0: 9, z: 11, colour: 'steel', mirror: true },
    { kind: 'block', rect: [0.4, 10.6, 0.95, 1.2], z0: 9, z: 10.2, colour: 'steel', mirror: true },
    { kind: 'block', circle: [5, 2.32, 0.5], z0: 9, z: 12.5, colour: 'upper', mirror: true },
    { kind: 'block', rect: [11.1, 12.9, 1, 2.3], z0: 9, z: 11.6, colour: 'upper', mirror: true },

    // The after deckhouse, a gun at each end of it, the after mast and the radio house between them.
    { kind: 'block', id: 'gunHouse', half: [...curve([[14.05, 0], [14.3, 1.25], [15.05, 2.15], [16.4, 2.6], [17.6, 2.25], [18.8, 1.15]]), ...curve([[21, 1.15], [22.1, 2.25], [23.3, 2.6], [24.3, 2.4], [25.1, 2.2], [25.8, 2.35], [26.2, 1.6], [26.25, 0]])], z0: 9, z: 15.3, colour: 'steel', receives: true },
    shieldGun(16.4, 180, 15.3, FT),
    shieldGun(23.2, 0, 15.3, FT),
    { kind: 'block', half: [[18.7, 0], [18.7, 0.85], [21.4, 0.85], [21.4, 0]], z0: 15.3, z: 20.8, colour: 'upper', receives: true },
    { kind: 'mast', x: 20.3, y: 0, legs: [], z: 52, platform: 0.3, platformZ: 47 },
    ...fittings(FT).tubes(26.8, 33.4, 9, 2, 0),
    ...fittings(FT).tubes(35.4, 42, 9, 2, 0),
    { kind: 'track', on: 'upper', from: 33.5, to: 63, y: -2.35 },

    // The searchlight's house, the boats beside it, the after funnel and its casing.
    { kind: 'block', half: [[42.3, 0], [42.3, 1.6], [42.6, 1.9], [44, 1.9], [46.3, 0.4], [46.3, 0]], z0: 9, z: 15.2, colour: 'upper', receives: true },
    { kind: 'tub', x: 43.4, y: 0, r: 0.95, z0: 15.2, z: 16.6 },
    { kind: 'searchlight', x: 43.4, y: 0, r: 0.72, z: 21 },
    coveredBoat(43.5, 49.5, -3.32, 1.4, 10.5, 14.8),
    coveredBoat(43.5, 49.5, 3.32, 1.4, 10.5, 14.8),
    { kind: 'block', rect: [47.2, 55.6, -1.1, 1.1], z0: 9, z: 10.4, colour: 'upper', receives: true },
    { kind: 'block', oval: [48.2, 53, -1.2, 1.2], z0: 9, z: 13.5, colour: 'upper' },
    { kind: 'funnel', capsule: [48.6, 51.8, -1.05, 1.05], z: 31.5, blackTop: true },
    { kind: 'block', rect: [53.6, 55.7, -1.15, 1.15], z0: 10.4, z: 15, colour: 'upper' },

    // No. 2 gun on its round platform between the funnels.
    { kind: 'block', id: 'gunHouse2', half: [[55.5, 0], ...curve([[55.5, 1.2], [56.45, 2.15], [57.9, 2.5], [59.3, 2.15], [60.3, 1.2]]), [60.3, 0]], z0: 9, z: 15.2, colour: 'steel', receives: true },
    shieldGun(57.8, 0, 15.2, FT),
    { kind: 'block', rect: [60.3, 66.1, -1.15, 1.15], z0: 9, z: 10.4, colour: 'upper', receives: true },
    { kind: 'block', oval: [61.6, 66.1, -1.15, 1.15], z0: 9, z: 13.5, colour: 'upper' },
    { kind: 'funnel', capsule: [61.9, 65, -1.05, 1.05], z: 31.8, blackTop: true },

    // The cutters; the bridge, narrowing to a flat front, its wings with a machine gun each, the searchlight over it.
    coveredBoat(64.3, 70.1, -2.8, 1.85, 10.5, 14.8),
    coveredBoat(64.3, 70.1, 2.8, 1.85, 10.5, 14.8),
    { kind: 'block', id: 'bridge1', half: [[66.9, 0], [66.9, 1.55], [69.9, 1.65], [70.1, 3.5], [71.7, 2.75], [73.3, 1.4], [73.3, 0]], z0: 9, z: 15.2, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[67.1, 0], [67.1, 1.2], [69.9, 1.5], [70.2, 2.75], [71.7, 2.6], [73.9, 0.9], [73.9, 0]], z0: 15.2, z: 21.8, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[69.2, 0], [69.2, 1.6], [71.5, 1.9], [73.4, 0.75], [73.4, 0]], z0: 21.8, z: 27.8, colour: 'upperLight', wall: 0.12, receives: true },
    { kind: 'gun', x: 71, y: 2.85, r: 0.25, dir: 0, length: 0.9, z: 18.4, mirror: true },
    { kind: 'tub', x: 69.7, y: 0, r: 1.15, z0: 27.8, z: 30 },
    { kind: 'searchlight', x: 69.7, y: 0, r: 0.55, z: 32 },
    { kind: 'mast', x: 68.1, y: 0, legs: [], z: 65, platform: 0.35, platformZ: 50 },

    ...fittings(FT).tubes(74.9, 81.6, 9, 2, 0),
    shieldGun(83.6, 0, 16.4, FT),
    { kind: 'block', circle: [90.4, 0, 0.35], z0: 16.4, z: 19.2, colour: 'upper' },
    { kind: 'chain', on: 'forecastle', points: [[90.7, 0.25], [96.4, 0.85]] },
    { kind: 'chain', on: 'forecastle', points: [[90.7, -0.25], [96.4, -0.85]] },
  ] satisfies Part[],
}
