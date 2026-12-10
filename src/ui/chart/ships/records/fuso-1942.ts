import type { ShipRecord } from '../record.ts'

/**
 * The Fuso class's fit until January 1944 (`FITS` in `index.ts`; `fuso.ts` draws her as in October 1944, with the
 * light guns added in 1943-44). Fuso and Yamashiro, from the shaded plan and side view on Fuso's sheet in ONI 41-42 of December 1942
 * (`art/plans/README.md`). Her hull is the plan's own outline by `scripts/tracePlan.ts`; her six twin turrets,
 * the casemate guns along her sides, pagoda, funnel and after tower are read off it over a grid of hundredths
 * of her length. The sheet still shows the catapult on her third turret, where it stood until 1940. Her boats,
 * light guns and rigging are left out. Heights are from the side view's scale.
 */
export const fuso1942: ShipRecord = {
  name: 'Fuso class',
  asOf: "until January 1944, as on the Office of Naval Intelligence's sheet of December 1942",
  planLengthFt: 673,
  hull: [[0, 0], [1, 1.3], [3, 2.2], [6, 3.2], [10, 4.2], [15, 5.2], [20, 6], [25, 6.6], [30, 7], [35, 7.4], [45, 7.7], [50, 7.7], [55, 7.5], [60, 7.2], [66, 6.6], [72, 5.8], [78, 4.8], [84, 3.9], [89, 3.6], [92, 2.8], [95, 1.9], [98, 0.8], [100, 0]],
  hullZ: 16,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 16, z: 20, hull: { from: 0, to: 100, inset: 0.15 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 20, z: 27, hull: { from: 26, to: 100, inset: 0.15 } },
    { kind: 'chain', on: 'forecastle', points: [[84.5, -1.2], [96, -1.5]] },
    { kind: 'chain', on: 'forecastle', points: [[84.5, 1.2], [96, 1.5]] },
    // The main battery: six twin 14-inch turrets, two aft, two amidships either side of the funnel, two forward.
    { kind: 'turret', dir: 180, half: [[16.9, 1.2], [17.8, 2], [20.6, 2], [22.1, 1.2], [22.1, 0]], barbette: [20, 1.9], barrels: [-0.55, 0.55], muzzle: 11.7, z0: 20, barbetteZ: 24, z: 33, barrelZ: 29 },
    { kind: 'turret', dir: 180, half: [[23.2, 1.2], [24.1, 2], [26, 2], [27, 1.2], [27, 0]], barbette: [25.6, 1.9], barrels: [-0.55, 0.55], muzzle: 18, z0: 27, barbetteZ: 36, z: 45, barrelZ: 41 },
    { kind: 'turret', dir: 180, half: [[35.6, 1.2], [36.5, 2], [39, 2], [40.4, 1.2], [40.4, 0]], barbette: [38.4, 1.9], barrels: [-0.55, 0.55], muzzle: 30.4, z0: 27, barbetteZ: 31, z: 40, barrelZ: 36 },
    { kind: 'turret', dir: 0, half: [[49.6, 0], [49.6, 1.2], [51, 2], [54.4, 2], [55.3, 1.2]], barbette: [51.6, 1.9], barrels: [-0.55, 0.55], muzzle: 60.5, z0: 27, barbetteZ: 31, z: 40, barrelZ: 36 },
    { kind: 'catapult', x0: 49, x1: 57.6, y: 0, width: 0.9, z: 44 },
    { kind: 'turret', dir: 0, half: [[73.2, 0], [73.2, 1.2], [74.6, 2], [77.9, 2], [78.8, 1.2]], barbette: [75.2, 1.9], barrels: [-0.55, 0.55], muzzle: 84, z0: 27, barbetteZ: 30, z: 39, barrelZ: 35 },
    { kind: 'turret', dir: 0, half: [[67.5, 0], [67.5, 1.2], [68.8, 2], [71.4, 2], [72.3, 1.2]], barbette: [69.4, 1.9], barrels: [-0.55, 0.55], muzzle: 77.5, z0: 27, barbetteZ: 40, z: 49, barrelZ: 45 },
    // The 6-inch guns in their casemates along the forecastle deck's sides.
    { kind: 'casemate', x: 30.5, y: 6.5, dir: 120, length: 2, r: 0.45, z0: 21, z: 26, mirror: true },
    { kind: 'casemate', x: 35.5, y: 6.9, dir: 120, length: 2, r: 0.45, z0: 21, z: 26, mirror: true },
    { kind: 'casemate', x: 45.5, y: 7.2, dir: 120, length: 2, r: 0.45, z0: 21, z: 26, mirror: true },
    { kind: 'casemate', x: 52.5, y: 7.1, dir: 60, length: 2, r: 0.45, z0: 21, z: 26, mirror: true },
    { kind: 'casemate', x: 59, y: 6.8, dir: 60, length: 2, r: 0.45, z0: 21, z: 26, mirror: true },
    { kind: 'casemate', x: 65, y: 6.2, dir: 60, length: 2, r: 0.45, z0: 21, z: 26, mirror: true },
    { kind: 'casemate', x: 71.5, y: 5.4, dir: 60, length: 2, r: 0.45, z0: 21, z: 26, mirror: true },
    { kind: 'casemate', x: 76.5, y: 4.6, dir: 60, length: 2, r: 0.45, z0: 21, z: 26, mirror: true },
    // The after tower with the mainmast and its 5-inch mounts, the funnel between its searchlight
    // platforms, and the pagoda with the forward 5-inch mounts beside it.
    { kind: 'block', id: 'afterTower', half: [[26.8, 0], [26.8, 1.6], [28, 2.2], [30.4, 2.2], [31.5, 1.2], [31.5, 0]], z0: 27, z: 56, colour: 'upper', receives: true },
    { kind: 'block', circle: [29.4, 0, 1.2], z0: 56, z: 84, colour: 'upperLight' },
    { kind: 'mast', x: 29.8, y: 0, legs: [], z: 150, platform: 0.4, platformZ: 96 },
    { kind: 'mount', rect: [27.9, 29.5, 2.2, 3.6], dir: 90, barrels: [[28.4, 3.6], [29, 3.6]], length: 1.3, z: 50, mirror: true },
    { kind: 'block', id: 'funnelBase', rect: [41.2, 47.6, -1.7, 1.7], z0: 27, z: 44, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [42.4, 45.2, -1, 1], z: 80, grating: true },
    { kind: 'searchlight', x: 41.6, y: 1.2, r: 0.4, z: 58, mirror: true },
    { kind: 'searchlight', x: 46.4, y: 1.2, r: 0.4, z: 58, mirror: true },
    { kind: 'block', id: 'pagoda1', half: [[58.4, 0], [58.4, 1.8], [61, 2.4], [64.4, 2.2], [66.8, 1.2], [66.8, 0]], z0: 27, z: 60, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda2', half: [[59.6, 0], [59.6, 1.5], [63.6, 1.6], [65, 0.9], [65, 0]], z0: 60, z: 105, colour: 'upper', receives: true },
    { kind: 'block', circle: [62, 0, 1.2], z0: 105, z: 138, colour: 'upperLight' },
    { kind: 'mast', x: 61.4, y: 0, legs: [], z: 152, platform: 0.4, platformZ: 142 },
    { kind: 'mount', rect: [61.6, 63.2, 2.6, 4], dir: 90, barrels: [[62.1, 4], [62.7, 4]], length: 1.3, z: 54, mirror: true },
  ],
}
