import type { ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { coveredBoat, fittings, LINOLEUM, shieldGun } from './fittings.ts'

/**
 * The Minekaze class, from the Navy Technical Department's general arrangement of the class, 1/192
 * (`art/plans/README.md`): four single 12 cm on the centre line, three twin torpedo tubes, one of them in the well
 * between the forecastle and the bridge. Her hull is the plan's outline by `scripts/tracePlan.ts`, evened between
 * her two sides; everything on her is read off the plan over a grid of hundredths of her length, as simple shapes,
 * and its height off the profile on the same sheet. The deck's edge is drawn: her side falls out below it to her
 * beam of 29 feet 3 inches.
 */
const FT = 336.5

export const minekaze: ShipRecord = {
  name: 'Minekaze class',
  asOf: 'as in the plan of about 1935',
  planLengthFt: FT,
  hull: [[0, 0], [0.25, 0.92], [0.5, 1.25], [1, 1.67], [2, 2.15], [3, 2.47], [4, 2.69], [5, 2.84], [7, 3.04], [10, 3.27], [14, 3.52], [18, 3.71], [22, 3.84], [26, 3.92], [32, 3.99], [40, 4.03], [50, 4.02], [57, 3.97], [64, 3.87], [70, 3.68], [75, 3.47], [78, 3.38], [80, 3.36], [80.5, 3.42], [81, 3.95], [81.5, 4.0], [84, 3.88], [87, 3.6], [90, 3.2], [92, 2.85], [94, 2.4], [95.5, 1.98], [97, 1.46], [98, 1.05], [99, 0.58], [99.5, 0.32], [100, 0]],
  hullZ: 9.5,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 9.5, z: 10, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'linoleumAft', surface: 'linoleum', z0: 10, z: 10.1, hull: { from: 10.5, to: 26.5, inset: 0.4 }, offPlan: LINOLEUM },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 10, z: 17.2, hull: { from: 81, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'linoleumFore', surface: 'linoleum', z0: 17.2, z: 17.3, hull: { from: 81.2, to: 85.4, inset: 0.4 }, offPlan: LINOLEUM },

    // The charge and mine rails over her stern, the winch and hatches forward of them.
    { kind: 'block', rect: [0.9, 9.5, 1.15, 2], z0: 10, z: 12.4, colour: 'steel', mirror: true },
    { kind: 'block', rect: [10.4, 11.5, 0.2, 0.9], z0: 10, z: 12, colour: 'steel' },
    { kind: 'block', rect: [12.7, 13.3, -2, -0.2], z0: 10, z: 12.6, colour: 'upper' },

    // The after gun house: No. 4 on its round platform, its wings out to the side, the machine gun stand forward.
    { kind: 'block', id: 'gunHouse4', half: [[14.8, 0], ...curve([[14.8, 1.1], [15.9, 1.25], [16.6, 1.8], [18.2, 2.4], [19.9, 1.8], [20.6, 1.25], [21.2, 1.05]]), [21.2, 0]], z0: 10, z: 17.3, colour: 'steel', receives: true },
    { kind: 'block', rect: [17.2, 19.7, 2.2, 3.55], z0: 16.5, z: 17.3, colour: 'steel', mirror: true, receives: true },
    shieldGun(18.2, 180, 17.3, FT),
    { kind: 'block', circle: [21, 0, 1.05], z0: 17.3, z: 24.4, colour: 'upper', receives: true },
    { kind: 'gun', x: 21, y: 0, r: 0.25, dir: 180, length: 0.9, z: 26.5 },
    ...fittings(FT).tubes(21.4, 28.4, 10, 2, 0),
    { kind: 'mast', x: 28.6, y: 0, legs: [], z: 63, platform: 0.3, platformZ: 59 },

    // The searchlight's stand between the after tubes, a boat each side of it.
    { kind: 'block', half: [[28.9, 0], [28.9, 1.75], [31.4, 1.75], [31.4, 0]], z0: 10, z: 18.8, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 30.3, y: 0, r: 0.75, z: 25.5 },
    coveredBoat(27.5, 33.6, -3.12, 1.45, 11.5, 15.8),
    coveredBoat(27.5, 33.6, 3.12, 1.45, 11.5, 15.8),
    ...fittings(FT).tubes(33.7, 40.7, 10, 2, 0),
    // The rails that serve the tubes, along her port side.
    { kind: 'track', on: 'upper', from: 34.5, to: 62, y: -2.3 },

    // The casing over her boiler rooms, No. 3 and No. 2 guns on their round platforms, wings to the side.
    { kind: 'block', rect: [44.2, 61.9, -1.35, 1.35], z0: 10, z: 11.6, colour: 'upper', receives: true },
    { kind: 'block', id: 'gunHouse3', circle: [41.7, 0, 2.4], z0: 10, z: 17.3, colour: 'steel', receives: true },
    { kind: 'block', rect: [41, 42.4, 2.2, 3.85], z0: 16.5, z: 17.3, colour: 'steel', mirror: true, receives: true },
    shieldGun(41.6, 180, 17.3, FT),
    { kind: 'block', rect: [44.3, 46.6, -1.35, 1.35], z0: 11.6, z: 17, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [47.4, 50.7, -1.12, 1.12], z: 32.4, blackTop: true },
    { kind: 'tub', x: 52.4, y: 0, r: 1.3, z0: 11.6, z: 19.6 },
    { kind: 'gun', x: 52.4, y: 0, r: 0.25, dir: 0, length: 0.9, z: 22.5 },
    { kind: 'block', id: 'gunHouse2', circle: [56.5, 0, 2.4], z0: 10, z: 17.3, colour: 'steel', receives: true },
    { kind: 'block', rect: [55.8, 57.2, 2.2, 3.85], z0: 16.5, z: 17.3, colour: 'steel', mirror: true, receives: true },
    shieldGun(56.6, 0, 17.3, FT),
    { kind: 'block', oval: [61.6, 65.6, -1.35, 1.35], z0: 10, z: 13.5, colour: 'upper' },
    { kind: 'funnel', capsule: [61.9, 65.1, -1.08, 1.08], z: 32.6, blackTop: true },

    // The cutters, and the bridge: its house, the chart house and the round-fronted compass bridge under canvas.
    coveredBoat(63.8, 69.8, -2.72, 1.75, 11.5, 15.8),
    coveredBoat(63.8, 69.8, 2.72, 1.75, 11.5, 15.8),
    { kind: 'block', id: 'bridge1', half: [[66, 0], [66, 1.6], [70.2, 1.6], [70.3, 3.55], [70.9, 3.05], [71.6, 2.7], [72.4, 2.5], [72.4, 0]], z0: 10, z: 17, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[66.7, 0], [66.7, 1.35], [70.4, 1.35], ...curve([[70.4, 2.75], [72, 2.5], [73, 1.75], [73.55, 0.85], [73.7, 0]])], z0: 17, z: 24, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[69.6, 0], ...curve([[69.6, 1.75], [71.4, 1.9], [72.5, 1.45], [73.05, 0.75], [73.2, 0]])], z0: 24, z: 30.5, colour: 'upperLight', wall: 0.12, receives: true },
    { kind: 'tub', x: 68.6, y: 0, r: 0.98, z0: 24, z: 33 },
    { kind: 'searchlight', x: 68.6, y: 0, r: 0.65, z: 36.5 },
    { kind: 'mast', x: 67.2, y: 0, legs: [], z: 74, platform: 0.35, platformZ: 52 },

    // The tubes in the well, and the first gun on the forecastle behind its curved breakwater.
    ...fittings(FT).tubes(74.4, 81, 10, 2, 0),
    shieldGun(83.2, 0, 17.2, FT),
    { kind: 'block', half: [...curve([[86.45, 0], [86.3, 0.8], [85.65, 1.95], [84.65, 2.95], [83.6, 3.65]]), ...curve([[83.75, 3.8], [84.85, 3.1], [85.9, 2.05], [86.58, 0.85], [86.72, 0]])], z0: 17.2, z: 19.8, colour: 'upperLight' },
    { kind: 'block', circle: [90.4, 0, 0.35], z0: 17.2, z: 20, colour: 'upper' },
    { kind: 'chain', on: 'forecastle', points: [[90.7, 0.25], [96.4, 0.85]] },
    { kind: 'chain', on: 'forecastle', points: [[90.7, -0.25], [96.4, -0.85]] },
  ],
}
