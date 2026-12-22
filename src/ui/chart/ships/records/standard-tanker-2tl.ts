import type { Part, ShipRecord } from '../record.ts'
import { TANK_LIDS, catwalk, mast, tankLids, vents, windlass } from './cargo.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

/**
 * The type 2TL wartime standard tanker, from the plan and side view of the "Type TL (Modified)" in Supplement 3 of ONI
 * 208-J, 1945 (`art/plans/README.md`). Her hull is the plan's outline by `scripts/tracePlan.ts`, straight-sided at bow
 * and stern as these ships were built, and drawn out aft almost to a point. Her poop house, funnel, boats, flying
 * bridge (to port of the centre line), bridge and gun platforms are read off the plan over a grid of hundredths of her
 * length, and every height off the side view. The guns themselves the plan leaves off, and so does the record.
 */
export const standardTanker2TL: ShipRecord = {
  name: 'Type 2TL wartime standard tanker',
  asOf: 'as in the manual of 1945',
  planLengthFt: 517,
  hull: [[0, 1.55], [2.5, 2.27], [5, 3], [7.5, 3.72], [10, 4.42], [12.5, 5.08], [15, 5.62], [18, 6.08], [21, 6.32], [25, 6.45], [30, 6.47], [79, 6.47], [82, 6.33], [85, 6], [88, 5.35], [90, 4.72], [93, 3.32], [96, 1.9], [100, 0]],
  hullZ: 11,
  parts: [
    { kind: 'deck', id: 'poop', surface: 'steel', z0: 11, z: 20, hull: { from: 0, to: 27.9, inset: 0.1 } },
    { kind: 'deck', id: 'tanks', surface: 'steel', z0: 9, z: 12, hull: { from: 27.9, to: 89.9, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 11, z: 24.5, hull: { from: 89.8, to: 100, inset: 0.1 } },
    // The poop house: narrow round the boilers, to her sides under the boats; the gun's platform and the docking bridge aft.
    { kind: 'block', id: 'poopHouse', half: [[8.4, 0], [8.4, 1.25], [9.7, 2.05], [18.9, 2.05], [18.9, 6.02], [21.5, 6.25], [26.2, 6.35], [26.25, 4.4], ...curve([[26.45, 3.4], [26.75, 2.3], [26.95, 1.1], [27, 0]])], z0: 20, z: 27.6, colour: 'upper', receives: true },
    { kind: 'block', id: 'gunPlatform', half: [[8.35, 0], [8.35, 1.3], [9.65, 2.15], [11.3, 2.15], [11.3, 0]], z0: 27.6, z: 32.4, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'block', capsule: [10.3, 11.3, -5.45, 5.45], z0: 28.5, z: 32, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [13.6, 18.2, -1, 1], z0: 27.6, z: 31, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [14.75, 17.25, -0.95, 0.95], z: 59, blackTop: true },
    { kind: 'block', rect: [21.9, 24.8, -1.3, 1.3], z0: 27.6, z: 30, colour: 'upperLight' },
    { kind: 'block', rect: [17, 18.4, 3.05, 4.9], z0: 20, z: 22.5, colour: 'steel', mirror: true },
    coveredBoat(19.9, 25.1, 5, 1.7, 27.6, 33.6, { sharp: true, mirror: true }),
    ...vents([[13.6, 1.45], [17.4, 1.45], [21.7, 1.7], [25, 1.7]], 27.6, 11),
    // The flying bridge, off to port, and the two small houses by it.
    ...catwalk(27.9, 60.9, 12, 18.6, -2.32, 0.38),
    { kind: 'block', rect: [28.6, 30.2, -4.15, -2.85], z0: 12, z: 18.6, colour: 'upper' },
    { kind: 'block', rect: [54.5, 56.5, -1.85, 0], z0: 12, z: 18.6, colour: 'upper' },
    { kind: 'block', circle: [55.6, -0.9, 0.24], z0: 18.6, z: 26, colour: 'upperLight' },
    mast(28.2, 72, 55),
    mast(60.4, 72, 57),
    { kind: 'jib', from: [60.1, 0.1], to: [52.2, 1.8], z: 22, width: 0.24, light: true },
    // The bridge, one plain block of steel, and forward the platform for her other gun.
    { kind: 'block', id: 'bridgeHouse', rect: [60.9, 68.7, -4.5, 4.5], z0: 12, z: 28.6, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge', rect: [67.6, 68.75, -6.5, 6.5], z0: 21, z: 31.5, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'block', id: 'wheelhouse', rect: [62.4, 68.7, -2.6, 2.6], z0: 28.6, z: 37.2, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [91.6, 0, 0.9], z0: 24, z: 30, colour: 'upper' },
    { kind: 'block', id: 'forePlatform', circle: [91.6, 0, 1.75], z0: 30, z: 33.4, colour: 'upper', wall: 0.14, receives: true },
    ...tankLids([33, 37, 41, 45, 49, 53, 57], 4.1, 12).map((lid): Part => ({ ...lid, offPlan: TANK_LIDS })),
    ...tankLids([72, 76, 80, 84], 3.1, 12.5).map((lid): Part => ({ ...lid, offPlan: TANK_LIDS })),
    ...windlass(95, 'forecastle', 25.5, [97.4, 0.7]).slice(0, 1),
    { kind: 'dots', on: 'poop', at: [[3, 1.6], [3, -1.6], [6.5, 2.6], [6.5, -2.6]], r: 0.2 },
  ],
}
