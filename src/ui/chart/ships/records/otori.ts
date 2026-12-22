import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { coveredBoat, fittings, LINOLEUM } from './fittings.ts'

/** One edge of the trough that brings the spare torpedoes to the tubes. */
const rail = (points: Point[]): Part[] => points.slice(1).map((to, i): Part => ({ kind: 'line', on: 'linoleumAft', points: [points[i]!, to] }))

/** A single 12 cm in the closed, round-cornered shield of the later torpedo boats, turning at x. */
function closedGun(x: number, dir: 0 | 180, deck: number): Part {
  const s = dir === 0 ? 1 : -1
  const half: Point[] = [[x - s * 1.65, 0], ...curve([[x - s * 1.65, 1.2], [x - s * 1.58, 1.46], [x - s * 1.32, 1.54]]), ...curve([[x + s * 0.72, 1.54], [x + s * 1.02, 1.42], [x + s * 1.1, 1.12]]), [x + s * 1.1, 0]]
  return { kind: 'turret', dir, half: dir === 0 ? half : half.reverse(), barbette: [x, 0.98], barrels: [0], muzzle: x + s * 5.05, z0: deck, barbetteZ: deck + 1.5, z: deck + 8, barrelZ: deck + 5.6, barrelWidth: 0.32 }
}

/**
 * The Otori class of torpedo boats, from the Navy Technical Department's general arrangement of the class at 1/200
 * (`art/plans/README.md`): three single 12 cm guns in closed shields, one triple torpedo tube, a single 40 mm on the
 * platform over its breech, and paravanes and depth charges over the stern. The hull is the plan's outline by
 * `scripts/tracePlan.ts`, evened between her two sides; what stands on her is read off the plan over a grid of
 * hundredths of her length, as simple shapes, and its height off the inboard profile on the same sheet.
 */
export const otori: ShipRecord = {
  name: 'Otori class',
  asOf: 'as in the plan, about 1937',
  planLengthFt: 290.4,
  hull: [[0, 0], [0.06, 0.55], [0.2, 0.98], [0.5, 1.37], [1, 1.75], [1.6, 2.02], [2.3, 2.24], [3.2, 2.49], [4.2, 2.77], [5.2, 3.02], [6.5, 3.28], [8, 3.49], [10, 3.7], [13, 3.98], [17, 4.24], [20, 4.38], [24, 4.52], [28, 4.65], [32, 4.73], [38, 4.77], [44, 4.77], [50, 4.77], [56, 4.75], [62, 4.63], [66, 4.52], [70, 4.36], [75, 4.13], [80, 3.87], [84, 3.6], [88, 3.24], [91, 2.86], [93, 2.53], [95, 2.14], [96.5, 1.8], [97.5, 1.53], [98.3, 1.27], [99, 1.0], [99.5, 0.73], [99.8, 0.47], [99.95, 0.21], [100, 0]],
  hullZ: 7.3,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 7.3, z: 7.8, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'linoleumAft', surface: 'linoleum', z0: 7.8, z: 7.9, hull: { from: 15, to: 65.3, inset: 0.4 }, offPlan: LINOLEUM },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 7.8, z: 14.1, hull: { from: 66.2, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'linoleumFore', surface: 'linoleum', z0: 14.1, z: 14.2, hull: { from: 66.5, to: 88.5, inset: 0.4 }, offPlan: LINOLEUM },

    // Over the stern: depth charge racks at each quarter, the paravanes crossed on deck and the davits that swing them.
    { kind: 'block', poly: [[2.05, 1.95], [2.35, 1.6], [3.3, 1.85], [3.1, 2.25]], z0: 7.8, z: 10.2, colour: 'upperLight', mirror: true },
    { kind: 'block', poly: [[3.35, 2.4], [3.6, 1.9], [5.75, 2.42], [5.55, 3]], z0: 7.8, z: 10.6, colour: 'upper', mirror: true },
    { kind: 'block', circle: [6.7, 3.1, 0.78], z0: 7.3, z: 8.6, colour: 'steel', mirror: true, receives: true },
    { kind: 'block', circle: [6.7, 3.1, 0.32], z0: 8.6, z: 14.6, colour: 'upperLight', mirror: true },
    { kind: 'jib', from: [6.7, 3.1], to: [8.5, 1.6], z: 15.2, width: 0.24, light: true },
    { kind: 'jib', from: [6.7, -3.1], to: [8.5, -1.6], z: 15.2, width: 0.24, light: true },
    { kind: 'block', poly: [[7.8, 0.35], [8.3, 0.1], [8.75, 0.5], [9.5, 2], [10.2, 3.2], [9.8, 3.45], [9.05, 2.4], [8.05, 0.95]], z0: 7.8, z: 10.6, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [9.7, 10.6, 0.15, 1], z0: 7.8, z: 11, colour: 'upper', mirror: true },
    { kind: 'block', rect: [11.95, 13.1, -1.65, 1.65], z0: 7.8, z: 11.8, colour: 'upper' },
    { kind: 'block', rect: [13.2, 14, 0.55, 1.15], z0: 7.8, z: 11.6, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [15.55, 15.95, -0.75, 0.75], z0: 7.8, z: 9.6, colour: 'upper' },

    // No. 3 gun, the after house with its notch for the torpedo trough, No. 2 gun.
    closedGun(21.3, 180, 7.8),
    ...rail([[27.9, -2.9], [30.6, -3.45], [34.6, -3.45], [40.6, -1.55]]),
    ...rail([[28.3, -2.4], [31, -2.75], [34.4, -2.75], [40.6, -0.95]]),
    ...rail([[30.6, -3.1], [47.6, -3.1]]),
    { kind: 'block', poly: [[25.75, -1.6], [25.95, -1.85], [27.1, -1.85], ...curve([[27.35, -1.75], [27.7, -1.15], [28.6, -0.7]]), [29.9, -0.7], [29.9, 1.55], [29.65, 1.82], [25.95, 1.82], [25.75, 1.6]], z0: 7.8, z: 13.6, colour: 'steel', receives: true },
    { kind: 'block', rect: [26.4, 27.1, -0.52, 0.52], z0: 13.6, z: 17.5, colour: 'upperLight' },
    { kind: 'mast', x: 28.6, y: 0, legs: [[29.7, 0.95], [29.7, -0.55]], z: 38, platform: 0.25, platformZ: 33 },
    closedGun(35.4, 180, 7.8),

    // The triple tube trained aft in its shield, the 40 mm's platform over its breech, and the searchlight's.
    ...fittings(290.4).tubes(40.3, 49, 7.8, 3, 180),
    { kind: 'block', half: [[41.65, 0], [41.65, 1.45], ...curve([[41.7, 1.7], [42.6, 1.98], [43.8, 2.2]]), ...curve([[45, 2.2], [45.3, 2], [45.75, 1.4]]), [45.8, 0]], z0: 9.4, z: 14.2, colour: 'upper' },
    { kind: 'block', rect: [49.7, 52, -0.85, 0.85], z0: 7.8, z: 14.6, colour: 'upper' },
    { kind: 'block', half: [...curve([[48.05, 0], [48.3, 0.95], [48.95, 1.6], [49.8, 1.8], [50.6, 1.6], [51.3, 1.12]]), ...curve([[51.6, 1.1], [52.5, 1.33], [53.4, 0.95], [53.75, 0]])], z0: 14.6, z: 15.4, colour: 'steel', receives: true },
    { kind: 'mount', rect: [49.25, 50.05, -0.3, 0.3], dir: 0, barrels: [[50, 0]], length: 1, z: 20 },
    { kind: 'searchlight', x: 52.55, y: 0, r: 0.58, z: 21.6 },

    // The boiler casing with its trunked funnel, and the boats: a dinghy, two cutters and the motor launch.
    { kind: 'block', half: [[53, 0], [53, 0.85], [56, 0.95], [56, 0]], z0: 7.8, z: 11.6, colour: 'upper' },
    { kind: 'block', half: [...curve([[55.85, 0], [56.05, 1], [56.8, 1.9], [57.9, 2.3]]), ...curve([[60, 2.3], [61, 1.95], [61.75, 1], [61.95, 0]])], z0: 7.8, z: 12.6, colour: 'upper', receives: true },
    { kind: 'block', half: [[61.7, 0], [61.7, 1.05], [65, 1.05], ...curve([[65, 1.05], [66.2, 1.25], [67.4, 1.6]]), [68, 1.65], [68, 0]], z0: 7.8, z: 12.6, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [56.3, 60.6, -0.97, 0.97], z: 27.5, blackTop: true },
    coveredBoat(50.7, 57.4, -3.68, 1.75, 9.3, 13.3),
    coveredBoat(48, 54.6, 3.38, 2.25, 9.3, 14),
    coveredBoat(58.5, 65, -3.2, 2.3, 9.8, 14.4),
    coveredBoat(58.7, 65.2, 3.1, 2.25, 9.8, 14.4),
    { kind: 'block', circle: [47.6, -4.35, 0.32], z0: 7.8, z: 15, colour: 'upperLight' },
    { kind: 'jib', from: [47.6, -4.35], to: [46.9, -3.15], z: 15.5, width: 0.2, light: true },

    // The bridge: the wings of the forecastle's break, the house, the compass bridge and the 3 m rangefinder.
    { kind: 'block', half: [[66.15, 0], [66.15, 2.95], [66.7, 2.75], [67.3, 2.5], [68.25, 2.05], [68.25, 0]], z0: 14.1, z: 15.2, colour: 'steel', receives: true },
    { kind: 'block', half: [[66.7, 0], [66.7, 1.15], [69, 1.75], [73.5, 1.9], [74.5, 0.95], [74.5, 0]], z0: 14.1, z: 20.5, colour: 'upper' },
    { kind: 'block', half: [[66.7, 0], [66.7, 1.15], [69, 1.75], [70.3, 1.95], [71, 2.38], [72.4, 2.38], [74.2, 1.6], [75.05, 0.85], [75.05, 0]], z0: 20.5, z: 26.6, colour: 'upperLight', wall: 0.12, receives: true },
    { kind: 'block', half: [[68.8, 0], [68.8, 0.85], [69.4, 1.22], [70.7, 1.22], [72.1, 0.45], [72.1, 0]], z0: 20.5, z: 29.5, colour: 'upper', receives: true },
    { kind: 'block', circle: [69.5, 0, 0.66], z0: 29.5, z: 30.6, colour: 'steel' },
    { kind: 'block', capsule: [69.34, 69.66, -1.85, 1.85], z0: 30.6, z: 33, colour: 'upperLight' },
    { kind: 'block', circle: [69.5, 0, 0.36], z0: 30.6, z: 33.8, colour: 'upperLight' },
    { kind: 'mast', x: 65, y: 0, legs: [[64.3, 0.85], [64.3, -0.85], [67.1, 0]], z: 62, platform: 0.3, platformZ: 47 },

    // The forecastle: No. 1 gun, the capstan and cables.
    closedGun(84.7, 0, 14.1),
    { kind: 'block', circle: [90.2, 0, 0.36], z0: 14.1, z: 16.8, colour: 'upper' },
    { kind: 'block', circle: [91.9, 0, 0.22], z0: 14.1, z: 15.4, colour: 'upperLight' },
    { kind: 'chain', on: 'forecastle', points: [[90.6, 0.1], [95.7, 0.6]] },
    { kind: 'chain', on: 'forecastle', points: [[90.6, -0.1], [95.7, -0.6]] },
    { kind: 'block', capsule: [95.5, 97.15, 0.28, 1.02], z0: 14.1, z: 15.1, colour: 'steel', mirror: true },
  ],
}
