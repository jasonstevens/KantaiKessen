import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { coveredBoat, fittings, LINOLEUM, shieldGun } from './fittings.ts'

/**
 * The Chidori class of torpedo boats, from the Navy Technical Department's general arrangement of the class at 1/200
 * (`art/plans/README.md`), which shows them as rebuilt after Tomozuru capsized and as they went to war: three
 * single 12 cm guns, one twin torpedo tube, and paravanes and depth charges over the stern. The hull is the plan's
 * outline by `scripts/tracePlan.ts`, evened between her two sides; what stands on her is read off the plan over a grid
 * of hundredths of her length, as simple shapes, and its height off the inboard profile on the same sheet.
 */
const FT = 269

/** One edge of the trough that brings the spare torpedoes to the tubes. */
const rail = (points: Point[]): Part[] => points.slice(1).map((to, i): Part => ({ kind: 'line', on: 'linoleumAft', points: [points[i]!, to] }))

export const chidori: ShipRecord = {
  name: 'Chidori class',
  asOf: 'as rebuilt with single 12 cm guns',
  planLengthFt: FT,
  hull: [[0, 0], [0.05, 0.6], [0.2, 1.15], [0.5, 1.6], [1, 2.06], [1.6, 2.42], [2.3, 2.71], [3.2, 2.97], [4.2, 3.18], [5.5, 3.38], [7, 3.56], [10, 3.78], [13, 3.94], [17, 4.09], [20, 4.2], [24, 4.33], [28, 4.44], [32, 4.52], [38, 4.57], [44, 4.58], [50, 4.53], [56, 4.45], [62, 4.32], [65, 4.26], [70, 4.17], [75, 4.02], [80, 3.76], [84, 3.42], [88, 3.01], [91, 2.63], [93, 2.32], [95, 1.96], [96.5, 1.65], [97.5, 1.41], [98.3, 1.19], [99, 0.95], [99.5, 0.7], [99.8, 0.45], [99.95, 0.2], [100, 0]],
  hullZ: 7.6,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 7.6, z: 8, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'linoleumAft', surface: 'linoleum', z0: 8, z: 8.1, hull: { from: 14, to: 64, inset: 0.4 }, offPlan: LINOLEUM },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 8, z: 14.3, hull: { from: 65.2, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'linoleumFore', surface: 'linoleum', z0: 14.3, z: 14.4, hull: { from: 65.5, to: 87, inset: 0.4 }, offPlan: LINOLEUM },

    // Over the stern: depth charge racks at each quarter, the paravanes crossed on deck and the davits that swing them.
    { kind: 'block', poly: [[2.15, 2.15], [2.45, 1.4], [4.65, 2.05], [4.4, 2.85]], z0: 8, z: 11.2, colour: 'upper', mirror: true },
    { kind: 'block', poly: [[1.05, 1.5], [1.45, 0.98], [2, 1.35], [1.65, 1.92]], z0: 8, z: 10, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [5.35, 3.05, 0.78], z0: 7.6, z: 8.8, colour: 'steel', mirror: true, receives: true },
    { kind: 'block', circle: [5.35, 3.05, 0.32], z0: 8.8, z: 12, colour: 'upperLight', mirror: true },
    { kind: 'jib', from: [5.35, 3.05], to: [7.6, 1.35], z: 12.5, width: 0.24, light: true },
    { kind: 'jib', from: [5.35, -3.05], to: [7.6, -1.35], z: 12.5, width: 0.24, light: true },
    { kind: 'block', poly: [[6.75, 0.42], [7.25, 0.15], [7.75, 0.55], [8.6, 1.9], [9.15, 2.95], [8.85, 3.1], [8.15, 2.15], [7, 0.95]], z0: 8, z: 10.8, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [10, 10.6, 2.6, 3.15], z0: 8, z: 10.8, colour: 'upper', mirror: true },
    { kind: 'block', capsule: [10.05, 10.5, 1.75, 2.6], z0: 9, z: 11, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [10.85, 11.75, 2.15, 3.5], z0: 8, z: 11, colour: 'upper', mirror: true },
    { kind: 'block', rect: [12.05, 12.9, 2.55, 3.15], z0: 8, z: 9.6, colour: 'steel', mirror: true },
    { kind: 'block', rect: [11.8, 13.3, -1.42, 1.42], z0: 8, z: 9.4, colour: 'upper' },
    { kind: 'block', capsule: [12.1, 13, -1.2, 1.2], z0: 9.4, z: 12, colour: 'upperLight' },

    // No. 3 gun, the after house with the rangefinder's stand, No. 2 gun, and the rails that bring up the torpedoes.
    shieldGun(20.3, 180, 8, FT),
    ...rail([[24.6, -1.3], [26.6, -2.75], [28, -3.1], [35.8, -3.1], [40.6, -0.95]]),
    ...rail([[24.4, -1.9], [26.4, -3.35], [28, -3.7], [44.4, -3.7], [47.4, -3.25]]),
    { kind: 'block', half: [[25.8, 0], [25.8, 1.2], [26.45, 1.3], [26.45, 2.05], [27, 2.5], [30.3, 2.5], [30.65, 2.15], [30.65, 0]], z0: 8, z: 14.3, colour: 'steel', receives: true },
    { kind: 'block', rect: [27, 27.95, -0.55, 0.55], z0: 14.3, z: 18.8, colour: 'upperLight' },
    { kind: 'mast', x: 29.2, y: 0, legs: [[30.3, 1], [30.3, -1]], z: 36, platform: 0.25, platformZ: 32 },
    shieldGun(35.9, 180, 8, FT),

    // The twin tube trained aft under its shield, the machine guns' platform over its breech, and the searchlight's.
    ...fittings(FT).tubes(40.2, 48.6, 8, 2, 180),
    { kind: 'block', half: [[43.4, 0], ...curve([[43.4, 1.1], [43.9, 1.5], [44.6, 1.65]]), [46.3, 1.55], [46.3, 0]], z0: 9.6, z: 13.2, colour: 'upper' },
    { kind: 'block', rect: [49.6, 51.2, -0.95, 0.95], z0: 8, z: 15.6, colour: 'upper' },
    { kind: 'block', half: [...curve([[48.1, 0], [48.35, 0.95], [49.1, 1.48], [49.8, 1.55]]), ...curve([[50.4, 1.5], [51.8, 1.72], [53.1, 1.2], [53.7, 0]])], z0: 14.6, z: 15.4, colour: 'steel', receives: true },
    { kind: 'tub', x: 49.65, y: 0, r: 1.52, z0: 15.4, z: 18.4 },
    { kind: 'mount', rect: [49.3, 50.3, -0.38, 0.38], dir: 0, barrels: [[50.2, -0.16], [50.2, 0.16]], length: 1.1, z: 20.5 },
    { kind: 'searchlight', x: 52.4, y: 0, r: 0.62, z: 20.8 },

    // The boiler casing with the trunked funnel, paravanes each side of it, and the boats.
    { kind: 'block', half: [...curve([[52.7, 0], [53, 1.05], [53.9, 1.75], [54.9, 1.95]]), [58.9, 1.95], ...curve([[59, 1.95], [60, 1.6], [60.65, 0.9], [60.85, 0]])], z0: 8, z: 12, colour: 'upper', receives: true },
    { kind: 'block', half: [[60.6, 0], [60.6, 1.08], [62.4, 1.08], ...curve([[62.4, 1.08], [63.6, 1.35], [64.8, 1.62]]), [66.2, 1.7], [66.2, 0]], z0: 8, z: 12, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [55.8, 58.75, -0.8, 0.8], z: 27.5, blackTop: true },
    { kind: 'block', poly: [...curve([[54.4, 1.55], [55.6, 1.32], [56, 1.28]]), ...curve([[57.9, 1.28], [58.3, 1.35], [58.45, 1.55], [58.3, 1.76], [57.9, 1.84]]), ...curve([[56, 1.84], [55.6, 1.78], [54.4, 1.55]])], z0: 12, z: 14.2, colour: 'upperLight', mirror: true },
    coveredBoat(48.9, 56.9, -3.35, 1.65, 9.5, 13.5),
    coveredBoat(48.3, 55.4, 3.4, 2.05, 9.5, 14.5),
    coveredBoat(58.95, 66.05, -2.95, 2.3, 10, 14.5),
    coveredBoat(58.95, 66.05, 2.95, 2.3, 10, 14.5),
    { kind: 'block', circle: [48, -4, 0.3], z0: 8, z: 16, colour: 'upperLight' },
    { kind: 'jib', from: [48, -4], to: [47.2, -2.7], z: 16.5, width: 0.2, light: true },
    { kind: 'block', circle: [16, -3.95, 0.25], z0: 8, z: 14, colour: 'upperLight' },
    { kind: 'jib', from: [16, -3.95], to: [15.3, -3.1], z: 14.5, width: 0.2, light: true },

    // The bridge on the forecastle: its house, the compass bridge with its angled front, and the 2 m rangefinder.
    { kind: 'block', half: [[65.3, 0], [65.3, 1.65], [67.9, 1.95], [72.6, 1.9], [73.4, 0.85], [73.4, 0]], z0: 14.3, z: 20.7, colour: 'upper' },
    { kind: 'block', half: [[67.1, 0], [67.1, 1.9], [68.2, 2.32], [70, 2.67], [72.3, 2.1], [73.8, 0.85], [73.8, 0]], z0: 20.7, z: 26.6, colour: 'upperLight', wall: 0.12, receives: true },
    { kind: 'block', half: [[66.4, 0], [66.4, 1.33], [69.6, 1.33], [70.5, 0.72], [70.5, 0]], z0: 20.7, z: 30.2, colour: 'upper', receives: true },
    { kind: 'block', circle: [67.75, 0, 0.88], z0: 30.2, z: 31.4, colour: 'steel' },
    { kind: 'block', capsule: [67.58, 67.92, -1.5, 1.5], z0: 31.4, z: 34, colour: 'upperLight' },
    { kind: 'block', circle: [67.75, 0, 0.38], z0: 31.4, z: 35, colour: 'upperLight' },
    { kind: 'mast', x: 65.1, y: 0, legs: [[64.6, 1.05], [64.6, -1.05], [66.7, 0]], z: 61, platform: 0.3, platformZ: 45 },

    // The forecastle: the ammunition hoist, No. 1 gun, the capstan and cables.
    { kind: 'block', rect: [77.2, 77.6, -0.95, 0.95], z0: 14.3, z: 16, colour: 'upper' },
    shieldGun(83.1, 0, 14.6, FT),
    { kind: 'block', circle: [88.35, 0, 0.5], z0: 14.3, z: 17.3, colour: 'upper' },
    { kind: 'block', circle: [90.7, 0, 0.24], z0: 14.3, z: 15.8, colour: 'upperLight' },
    { kind: 'chain', on: 'forecastle', points: [[88.8, 0.1], [93.5, 0.5]] },
    { kind: 'chain', on: 'forecastle', points: [[88.8, -0.1], [93.5, -0.5]] },
    { kind: 'block', capsule: [93.4, 95.05, 0.16, 0.84], z0: 14.3, z: 15.3, colour: 'steel', mirror: true },
  ],
}
